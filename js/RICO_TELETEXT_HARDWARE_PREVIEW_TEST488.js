/* TEST490 — Teletext Level 1 strict hardware preview; free mode remains optional. */
(function(root){
'use strict';
var exp=root.RICO_TELETEXT_EXPORT473,tt=root.RICO_TEST468_TELETEXT,view=root.RICO_TEST472_VIEW;
if(!exp||!tt||!view||typeof GridView2d==='undefined'||root.RICO_TEST488_HARDWARE)return;
var W=40,H=25,CW=12,CH=20,DELAY=80,states=new WeakMap();
var COLORS=[[0,0,0],[255,0,0],[0,255,0],[255,255,0],[0,0,255],[255,0,255],[0,255,255],[255,255,255]];
var masks=exp.masks.map(function(s){
 var a=[];for(var i=0;i<s.length;i++){var n=parseInt(s[i],16);for(var b=3;b>=0;b--)a.push((n>>b)&1);}return a;
});
var blank=new Uint8Array(CW*CH);
function bits(mode,code){
 if(code<32)return blank;
 if(mode&&code<64)return masks[96+code-32];
 if(mode&&code>=96)return masks[128+code-96];
 return masks[code-32]||blank;
}
function decodeRow(bytes){
 var fg=7,bg=0,mode=0,flash=false,dh=false,hasDouble=false,out=[];
 for(var x=0;x<W;x++){
  var code=bytes[x]&127;
  // Spacing attributes: these four take effect on their own cell.
  if(code===0x09)flash=false;
  if(code===0x0c)dh=false;
  if(code===0x1c)bg=0;
  if(code===0x1d)bg=fg;
  out.push({code:code,mask:bits(mode,code),fg:fg,bg:bg,flash:flash,part:dh?1:0,control:code<32});
  // Set-after attributes take effect at the following column.
  if(code>=1&&code<=7){mode=0;fg=code;}
  if(code>=0x11&&code<=0x17){mode=1;fg=code-0x10;}
  if(code===0x08)flash=true;
  if(code===0x0d){dh=true;hasDouble=true;}
 }
 return {cells:out,double:hasDouble};
}
function decodePage(page){
 var rows=[];
 for(var y=0;y<H;y++){
  var row=decodeRow(page[y]);rows[y]=row.cells;
  if(row.double&&y+1<H){
   rows[++y]=row.cells.map(function(c){
    // Next row is consumed across the page. Only double-height columns
    // reproduce bottom halves; normal columns retain their upper BG.
    return {code:null,mask:c.part===1?c.mask:blank,fg:c.fg,bg:c.bg,flash:c.flash,part:c.part===1?2:0,control:false};
   });
  }
 }
 return rows;
}
function raster(rows,hidden,data){
 var width=W*CW;
 for(var y=0;y<H;y++)for(var x=0;x<W;x++){
  var c=rows[y][x],fg=COLORS[c.fg],bg=COLORS[c.bg];
  for(var py=0;py<CH;py++){
   var by=c.part===1?Math.floor(py/2):c.part===2?10+Math.floor(py/2):py;
   for(var px=0;px<CW;px++){
    var a=(c.mask[by*CW+px]&&!(hidden&&c.flash))?fg:bg;
    var i=((y*CH+py)*width+x*CW+px)*4;
    data[i]=a[0];data[i+1]=a[1];data[i+2]=a[2];data[i+3]=255;
   }
  }
 }
 return data;
}
function rowKey(cells,strict){
 return (strict?'D':'N')+cells.map(function(c){
  return c?c.mask+':'+c.fg+c.bg+(c.flash?1:0)+(c.double?1:0):'-';
 }).join('|');
}
function cachedEncoder(){
 var map=new Map(),stats={hits:0,misses:0};
 function encode(cells,strict){
  var k=rowKey(cells,strict);
  if(map.has(k)){var r=map.get(k);map.delete(k);map.set(k,r);stats.hits++;return r;}
  var r=exp.encodeRow(cells,strict);stats.misses++;map.set(k,r);
  if(map.size>128)map.delete(map.keys().next().value);
  return r;
 }
 encode.stats=stats;return encode;
}
function getState(ed){
 var s=states.get(ed);
 if(!s){s={strict:true,hardware:true,codes:true,format:'tti',next:0,cache:cachedEncoder(),result:null,error:'',status:'',pageKey:'',canvases:null};states.set(ed,s);}
 return s;
}
function active(ed){return view.active(ed);}
function now(){return root.performance&&root.performance.now?root.performance.now():Date.now();}
function draftReader(ed,tool){
 var d=ed.tools&&ed.tools.drawTools,sh=d&&d.shapes,sel=d&&d.select;
 if(!sh)return {};
 if(sel&&sel.isInPasteMove&&sel.isInPasteMove())return {suspend:true};
 if(d.pixelSelect&&d.pixelSelect.isInPasteMove&&d.pixelSelect.isInPasteMove())return {suspend:true};
 var isPen=tool==='ricobezier'||tool==='ricocurveedit',shape=!!sh.shape;
 if(!shape&&!isPen)return {};
 // For native character stamping with mirrors, the preview grid may not
 // contain the eventual mirrored cells. Preserve the native ghost until
 // mouseup instead of simulating the wrong artwork.
 if(shape&&(d.mirrorH||d.mirrorV)&&!sh._rico479State&&!sh._ricoPairLayer)return {suspend:true};
 if(!sh.grid||!sh.grid.some(function(row){return row&&row.some(function(c){return c&&Number.isInteger(c.t);});}))return {};
 return {draft:true,reader:function(l,x,y,f){
  var old=l.getCell({x:x,y:y,frame:f}),c=sh.grid[y]&&sh.grid[y][x];
  if(!c||!Number.isInteger(c.t)||(!isPen&&c.t===ed.tileSetManager.blankCharacter))return old;
  if(sel&&sel.isActive&&sel.isActive()&&sel.inSelection&&!sel.inSelection(x,y,0))return old;
  return Object.assign({},old,c);
 }};
}
function compute(ed,s,draft,force){
 var l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),f=ed.graphic.getCurrentFrame();
 var contextChanged=s.layer!==l||s.ts!==ts||s.frame!==f||s.lastFormat!==s.format||s.draft!==!!draft.draft;
 if(!force&&!contextChanged&&now()<s.next)return s.result;
 s.next=now()+DELAY;s.layer=l;s.ts=ts;s.frame=f;s.lastFormat=s.format;s.draft=!!draft.draft;
 try{
  var diagnostics=[],src=exp.readFrame(ed,draft.reader,diagnostics),enc=exp.encodeScreen(src,s.format,s.cache,diagnostics);
  var offset=s.format==='tti'&&src.height<H?1:0;
  var controls=[],diff=enc.difference.slice(),count=0;
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
   var code=enc.page[y][x];if(code>=32)continue;count++;
   if(y-offset>=0&&y-offset<src.height&&x<src.width)controls.push({x:x,y:y-offset,code:code});
  }
  var pageKey=enc.page.map(function(r){return Array.from(r).join(',');}).join('|');
  if(pageKey!==s.pageKey||!s.rows){s.rows=decodePage(enc.page);s.pageKey=pageKey;s.canvases=null;}
  s.result={src:src,enc:enc,offset:offset,controls:controls,difference:diff,count:count,rows:s.rows,invalidRows:enc.invalidRows||{},diagnostics:diagnostics};
  s.error='';return s.result;
 }catch(e){
  s.error=String(e&&e.message||e);s.result=null;return null;
 }
}
function canvases(s){
 if(s.canvases)return s.canvases;
 s.canvases=[false,true].map(function(hidden){
  var c=document.createElement('canvas');c.width=W*CW;c.height=H*CH;
  var ctx=c.getContext('2d'),a=ctx.createImageData(c.width,c.height);
  raster(s.rows,hidden,a.data);ctx.putImageData(a,0,0);return c;
 });
 return s.canvases;
}
function controlsHTML(suffix){
 return '<div id="ricoTT488'+suffix+'" style="display:none;flex:0 0 auto;align-items:center;gap:7px;white-space:nowrap;margin:0 8px" title="Teletext Level 1 export simulation">'+
 '<label class="cb-container" title="Allow only exactly representable Teletext Level 1 artwork">Strict <input type="checkbox" id="ricoTTStrict490'+suffix+'" class="checkbox"/><span class="checkmark"></span></label>'+
 '<label class="cb-container" title="Show the real output of the selected Teletext export format">HW Preview <input type="checkbox" id="ricoTTHardware488'+suffix+'" class="checkbox"/><span class="checkmark"></span></label>'+
 '<label class="cb-container" title="Amber: spacing control; red: artwork or FLASH could not be reproduced">Codes <input type="checkbox" id="ricoTTCodes488'+suffix+'" class="checkbox"/><span class="checkmark"></span></label>'+
 '<select id="ricoTTFormat488'+suffix+'" title="TTI reserves row 0 for the broadcast header. RAW BIN uses all 25 rows." style="display:none;font-size:11px;max-width:66px"><option value="tti">TTI</option><option value="bin">BIN</option></select>'+
 '<span id="ricoTTStatus488'+suffix+'" role="button" tabindex="0" style="font-size:11px;max-width:79px;overflow:hidden;text-overflow:ellipsis;display:none;cursor:help"></span></div>';
}
if(typeof g_htmlCache!=='undefined'){
 var p='html/textMode/toolSettings.html',m='html/textMode/toolSettingsMobile.html';
 if(g_htmlCache[p])g_htmlCache[p]=g_htmlCache[p].replace(/(<div id="toolSettingsCurrentTileHolder"[^>]*>[\s\S]*?<\/div>)/,'$1'+controlsHTML(''));
 if(g_htmlCache[m])g_htmlCache[m]=g_htmlCache[m].replace(/(<div[^>]*id="drawToolSettingsMobile"[^>]*>)/,'$1'+controlsHTML('Mobile'));
}
function sync(ed,s){
 if(typeof document==='undefined')return;
 var on=active(ed);
 ['', 'Mobile'].forEach(function(k){
  var wrap=document.getElementById('ricoTT488'+k),a=document.getElementById('ricoTTHardware488'+k),b=document.getElementById('ricoTTCodes488'+k),f=document.getElementById('ricoTTFormat488'+k),st=document.getElementById('ricoTTStatus488'+k);
  if(!wrap)return;
  var strict=document.getElementById('ricoTTStrict490'+k);if(strict)strict.checked=s.strict;
  wrap.style.display=on?'inline-flex':'none';a.checked=s.hardware;a.disabled=s.strict;b.checked=s.codes;f.value=s.format;
  f.style.display=s.hardware||s.codes?'':'none';
  st.style.display=s.hardware||s.codes?'':'none';
  if(st.textContent!==s.status)st.textContent=s.status;
  var title=s.message||'Teletext Level 1. Amber = control code; red = export mismatch.';
  if(st.title!==title)st.title=title;
  st.style.color=s.error||s.warning?'#ff9c61':'#a6a6a6';
 });
}
function report(s,r,draft){
 if(draft.suspend){s.status='Draft';s.message='Native tool preview; hardware preview updates when the operation is committed.';s.warning=false;return;}
 if(!r){s.status='! Error';s.message=s.error+'\nClick for details.';s.warning=true;return;}
 var n=r.difference.length,header=r.enc.skippedHeader,bad=Object.keys(r.invalidRows).map(Number).sort(function(a,b){return a-b;});
 s.status=bad.length?'! Row '+(bad[0]+1)+(bad.length>1?'+':''):n||header?'! '+(n+(header?1:0)):r.count+' ctrl';
 s.warning=!!(bad.length||n||header);
 s.message=r.count+' spacing control code(s); '+n+' differing cell(s).'+
 (bad.length?'\nCannot export row(s) '+bad.map(function(y){return y+1;}).join(', ')+'. Red outlined rows are '+(s.strict?'hidden in Strict mode until corrected.':'showing original artwork, not hardware output.')+' All other rows remain simulated.\n'+
  r.diagnostics.slice(0,6).map(function(d){return d.message;}).join('\n')+
  (r.diagnostics.length>6?'\n'+(r.diagnostics.length-6)+' more issue(s).':''):'')+
 (header?'\nTTI omits the artwork in the first row (broadcast header).':'')+
 (r.offset?'\nTTI reserves header row; artwork starts at page row 1.':'')+
 (draft.draft?'\nDraft: simulated from the active tool preview.':'')+
 (n?'\nFirst differing cells: '+r.difference.slice(0,8).map(function(d){return '('+(d.y+1)+','+(d.x+1)+')';}).join(' '):'');
}
function drawValid(ctx,r,c,x,y,scale){
 // Leave the actual free editor visible only on unencodable rows. Never
 // paint a blank placeholder as if it were accurate hardware output.
 var w=r.src.width*CW,h=CH,from=0;
 for(var i=0;i<=r.src.height;i++){
  if(i===r.src.height||r.invalidRows[i]){
   if(i>from)ctx.drawImage(c,0,(from+r.offset)*h,w,(i-from)*h,x,y+from*h*scale,w*scale,(i-from)*h*scale);
   from=i+1;
  }
 }
}
function drawInvalid(ctx,r,x,y,scale){
 var w=CW*scale,h=CH*scale;
 ctx.strokeStyle='#ff5362';ctx.lineWidth=2;
 Object.keys(r.invalidRows).forEach(function(key){
  var n=Number(key);if(n<0||n>=r.src.height)return;
  ctx.setLineDash([5,3]);ctx.strokeRect(x+1,y+n*h+1,Math.max(0,r.src.width*w-2),Math.max(0,h-2));ctx.setLineDash([]);
 });
 r.diagnostics.forEach(function(d){
  if(!Number.isInteger(d.x)||!Number.isInteger(d.y)||d.x<0||d.x>=r.src.width||d.y<0||d.y>=r.src.height)return;
  ctx.strokeRect(x+d.x*w+1,y+d.y*h+1,Math.max(0,w-2),Math.max(0,h-2));
 });
}
function drawCodes(ctx,r,s,x,y,scale){
 var w=CW*scale,h=CH*scale;
 function box(c,color,code){
  if(c.x<0||c.x>=r.src.width||c.y<0||c.y>=r.src.height)return;
  var px=x+c.x*w,py=y+c.y*h;
  ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,Math.max(0,w-1),Math.max(0,h-1));
  if(code!==undefined&&w>=12&&h>=14){
   var label=code.toString(16).toUpperCase().padStart(2,'0');
   ctx.font=Math.min(10,Math.floor(w*.52))+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='rgba(0,0,0,0.8)';ctx.fillRect(px+1,py+1,w-2,Math.min(12,h-2));
   ctx.fillStyle=color;ctx.fillText(label,px+w/2,py+Math.min(12,h-2)/2+1);
  }
 }
 for(var i=0;i<r.controls.length;i++)box(r.controls[i],'#ffbf48',r.controls[i].code);
 for(var i=0;i<r.difference.length;i++)box(r.difference[i],'#ff5362');
 if(s.format==='tti'&&!r.offset){
  ctx.strokeStyle='#b5b5b5';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.strokeRect(x+.5,y+.5,r.src.width*w-1,h-1);ctx.setLineDash([]);
  if(h>=14){ctx.fillStyle='#b5b5b5';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('TTI HEADER — not exported',x+r.src.width*w/2,y+h/2);}
 }
}
function cursor(v,x,y,scale,r){
 var ed=v.editor,g=ed.grid&&ed.grid.grid2d,p=g&&g.cursor&&g.cursor.position,o=g&&g.cursor&&g.cursor.offset;
 if(!p||!g.getCursorEnabled||!g.getCursorEnabled()||v.getCursorVisible&&!v.getCursorVisible())return;
 var tx=p.x+(o?o.x:0),ty=p.y+(o?o.y:0);if(!Number.isInteger(tx)||!Number.isInteger(ty)||tx<0||ty<0||tx>=r.src.width||ty>=r.src.height)return;
 var cw=ed.currentTile&&ed.currentTile.getCursorWidth?ed.currentTile.getCursorWidth():1,ch=ed.currentTile&&ed.currentTile.getCursorHeight?ed.currentTile.getCursorHeight():1;
 v.context.strokeStyle='#ddd';v.context.lineWidth=1;
 v.context.strokeRect(x+tx*CW*scale+.5,y+ty*CH*scale+.5,Math.max(1,Math.min(cw||1,r.src.width-tx)*CW*scale-1),Math.max(1,Math.min(ch||1,r.src.height-ty)*CH*scale-1));
}
var proto=GridView2d.prototype,oldGrid=proto.drawGrid,oldDraw=proto.draw;
proto.draw=function(){
 this._rico488Tool=this.editor&&this.editor.tools&&this.editor.tools.drawTools.tool;
 try{return oldDraw.apply(this,arguments);}finally{this._rico488Tool=null;}
};
proto.drawGrid=function(x,y,w,h){
 var ed=this.editor;if(!ed)return oldGrid.apply(this,arguments);var s=getState(ed);
 if(ed.gridView2d&&ed.gridView2d!==this)return oldGrid.apply(this,arguments);
 if(!active(ed)||(!s.hardware&&!s.codes)){sync(ed,s);return oldGrid.apply(this,arguments);}
 var draft=draftReader(ed,this._rico488Tool||ed.tools.drawTools.tool);
 if(s.strict&&draft.suspend)draft={};
 var r=draft.suspend?null:compute(ed,s,draft,false);
 var blockedDraft=false;
 if(s.strict&&draft.draft&&(!r||r.difference.length||r.enc.skippedHeader||Object.keys(r.invalidRows).length)){
  draft={};r=compute(ed,s,draft,true);blockedDraft=true;
 }
 report(s,r,draft);
 if(s.strict&&blockedDraft){s.status='Blocked draft';s.message='This drawing would require unavailable control-code cells. No invalid preview is shown.\n'+s.message;s.warning=true;}
 if(s.strict&&s.rejectedUntil>Date.now()){s.status='Not painted';s.message=s.rejectedMessage+'\n'+s.message;s.warning=true;}
 sync(ed,s);
 if(s.strict&&!r&&this.context&&this.displayScale>0){this.context.save();this.context.fillStyle='#000';this.context.fillRect(x,y,w*this.displayScale,h*this.displayScale);this.context.restore();}
 if(r&&this.context&&this.displayScale>0){
  var ctx=this.context,scale=this.displayScale;
  ctx.save();
  try{
   ctx.beginPath();ctx.rect(x,y,w*scale,h*scale);ctx.clip();
   if(s.hardware){
    var hidden=view.phase(now()),c=canvases(s)[hidden];
    ctx.imageSmoothingEnabled=false;
    if(s.strict){
     var ww=r.src.width*CW,hh=r.src.height*CH;
     ctx.drawImage(c,0,r.offset*CH,ww,hh,x,y,ww*scale,hh*scale);
     ctx.fillStyle='#000';
     Object.keys(r.invalidRows).forEach(function(row){ctx.fillRect(x,y+Number(row)*CH*scale,ww*scale,CH*scale);});
     r.difference.forEach(function(d){ctx.fillRect(x+d.x*CW*scale,y+d.y*CH*scale,CW*scale,CH*scale);});
    }else drawValid(ctx,r,c,x,y,scale);
    if(!draft.draft)cursor(this,x,y,scale,r);
   }
   if(s.codes)drawCodes(ctx,r,s,x,y,scale);
   if(Object.keys(r.invalidRows).length)drawInvalid(ctx,r,x,y,scale);
  }finally{ctx.restore();ctx.beginPath();}
 }
 return oldGrid.apply(this,arguments);
};
function change(ed,prop,value){
 var s=getState(ed);if(prop==='hardware'&&s.strict&&!value)return; s[prop]=value;if(s.strict)s.hardware=true;if(prop==='strict'&&!value)s.hardware=false;s.rejectedUntil=0;s.next=0;s.error='';s.status='';s.message='';
 if(ed.graphic&&ed.graphic.redraw)ed.graphic.redraw();sync(ed,s);
}
if(typeof document!=='undefined'){
function showDetails(e){
 var t=e.target,ed=root.g_app&&root.g_app.textModeEditor;
 if(!t||!/^ricoTTStatus488(?:Mobile)?$/.test(t.id)||!ed||!active(ed))return;
 if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
 if(e.stopPropagation)e.stopPropagation();if(e.preventDefault)e.preventDefault();
 var s=getState(ed);if(s.message&&root.alert)root.alert(s.message);
}
document.addEventListener('click',showDetails);document.addEventListener('keydown',showDetails,true);
document.addEventListener('change',function(e){
 var t=e.target,id=t&&t.id,ed=root.g_app&&root.g_app.textModeEditor;
 if(!ed||!active(ed)||!id)return;
 if(/^ricoTTStrict490(?:Mobile)?$/.test(id))change(ed,'strict',!!t.checked);
 if(/^ricoTTHardware488(?:Mobile)?$/.test(id))change(ed,'hardware',!!t.checked);
 if(/^ricoTTCodes488(?:Mobile)?$/.test(id))change(ed,'codes',!!t.checked);
 if(/^ricoTTFormat488(?:Mobile)?$/.test(id))change(ed,'format',t.value==='bin'?'bin':'tti');
});
}
root.RICO_TEST488_HARDWARE={decodeRow:decodeRow,decodePage:decodePage,raster:raster,cachedEncoder:cachedEncoder,compute:compute,draftReader:draftReader,state:getState,change:change,controlsHTML:controlsHTML,drawValid:drawValid,report:report};
console.info('[TEST490] Teletext hardware preview defaults to strict.');
})(window);
