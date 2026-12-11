(function(){
'use strict';
if(typeof Frames==='undefined'||typeof Graphic==='undefined'||typeof TileSet==='undefined'){console.error('[RICO TEST79 UI] dependencies missing');return;}
var FIELD='ricoMapScrollV1', DEF=6, DEF_PIX=1, PAL_TICK_MS=20, activeFrames58=null, previewLoop58=false, stepping79=false;
var pause79={paused:false,rawStart:0,offset:0,frozen:0};
var autoFit177=null;
var OPTS=[['','No'],['left','Scroll Left'],['right','Scroll Right'],['up','Scroll Up'],['down','Scroll Down'],['diag-up-left','Diagonal Up Left'],['diag-up-right','Diagonal Up Right'],['diag-down-left','Diagonal Down Left'],['diag-down-right','Diagonal Down Right'],['pingpong-left','Ping Pong Left'],['pingpong-right','Ping Pong Right'],['pingpong-up','Ping Pong Up'],['pingpong-down','Ping Pong Down'],['move-left','Move Out Left'],['move-right','Move Out Right'],['move-up','Move Out Up'],['move-down','Move Out Down'],['movein-left','Move In Left'],['movein-right','Move In Right'],['movein-up','Move In Up'],['movein-down','Move In Down']];
function rawTick79(){var ms=0;try{if(typeof getTimestamp==='function')ms=getTimestamp();else if(typeof performance!=='undefined'&&performance.now)ms=performance.now();else ms=Date.now();}catch(e){ms=Date.now();}return Math.floor(ms/PAL_TICK_MS);}
function tick(){var r=rawTick79();return pause79.paused?pause79.frozen:(r-pause79.offset);}
function updatePause79(){var b=$('#ricoMapScrollPause79');if(b.length)b.text(pause79.paused?'PLAY':'PAUSE');}
function setPaused79(v){v=!!v;if(v===pause79.paused){updatePause79();return;}var r=rawTick79();if(v){pause79.frozen=r-pause79.offset;pause79.rawStart=r;pause79.paused=true;}else{pause79.offset+=Math.max(0,r-pause79.rawStart);pause79.paused=false;}updatePause79();try{var g=graphicOf(activeFrames58);if(g)g.redraw({allCells:true});}catch(e){}}
function cfgClean(c){c=c||{};var t=c.type||'',ok=false;for(var i=0;i<OPTS.length;i++)if(OPTS[i][0]===t)ok=true;if(!ok)t='';var n=parseInt(c.ticksPerStep,10);if(isNaN(n)||n<1)n=DEF;if(n>255)n=255;var px=parseInt(c.pixelsPerStep,10);if(isNaN(px)||px<1)px=DEF_PIX;if(px>8)px=8;return{version:4,type:t,ticksPerStep:n,pixelsPerStep:px,diagonalEdgeMask:c.diagonalEdgeMask!==false};}
function frameObj(g,n){if(!g||!g.frames)return null;if(typeof n==='undefined')n=g.getCurrentFrame();return n>=0&&n<g.frames.length?g.frames[n]:null;}
function getCfg(g,n){var f=frameObj(g,n);return f&&f[FIELD]?cfgClean(f[FIELD]):cfgClean(null);}function winCfg(g,n){try{if(window.RICO_TEST75_WINDOW_DIMENSION&&window.RICO_TEST75_WINDOW_DIMENSION.getConfig)return window.RICO_TEST75_WINDOW_DIMENSION.getConfig(g,n);if(window.RICO_TEST67_WINDOW_DIMENSION&&window.RICO_TEST67_WINDOW_DIMENSION.getConfig)return window.RICO_TEST67_WINDOW_DIMENSION.getConfig(g,n);}catch(e){}var w=40,h=25;try{w=g.getGridWidth();h=g.getGridHeight();}catch(e2){}return{x:0,y:0,width:w,height:h};}function scrollAreaCfg(g,n){try{if(window.RICO_TEST75_WINDOW_DIMENSION&&window.RICO_TEST75_WINDOW_DIMENSION.getScrollArea)return window.RICO_TEST75_WINDOW_DIMENSION.getScrollArea(g,n);}catch(e){}var w=40,h=25;try{w=g.getGridWidth();h=g.getGridHeight();}catch(e2){}return{x:0,y:0,width:w,height:h};}
function reset(g,n){if(!g)return;g.__ricoMap37={frame:typeof n==='number'?n:g.getCurrentFrame(),start:tick(),phase:-1};}
function setCfg(g,n,c){var f=frameObj(g,n);if(!f)return;f[FIELD]=cfgClean(c);reset(g,n);try{g.invalidateAllCells();g.redraw({allCells:true});}catch(e){}}
function phase(g,n,c,now){var s=g.__ricoMap37;if(!s||s.frame!==n||now<s.start){reset(g,n);s=g.__ricoMap37;}return Math.floor(Math.max(0,now-s.start)/c.ticksPerStep);}
function ping(p,size){if(size<=1)return 0;var cyc=size*2-2;p=((p%cyc)+cyc)%cyc;return p<size?p:cyc-p;}
function bgCSS(g,n){try{var pm=g&&g.editor&&g.editor.colorPaletteManager, pal=pm&&pm.getCurrentColorPalette?pm.getCurrentColorPalette():null, ci=g&&g.getBackgroundColor?g.getBackgroundColor(n):0;if((typeof ci!=='number'||ci<0))ci=0;if(pal&&pal.getHexString){var h=pal.getHexString(ci);if(h!==false&&typeof h!=='undefined'&&h!==null)return '#'+h;}}catch(e){}return '#000000';}
function diagonalBorderCSS197(g,n){
  try {
    var ed=g&&g.editor,layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject?ed.layers.getSelectedLayerObject():null;
    var p=layer&&layer.getColorPalette&&layer.getColorPalette();
    if(p&&layer.getBorderColor){var hex=p.getHexString(layer.getBorderColor());if(hex!==false&&hex!==null&&hex!==undefined)return '#'+hex;}
  }catch(e){}
  return bgCSS(g,n);
}
function options(v){var h='';for(var i=0;i<OPTS.length;i++)h+='<option value="'+OPTS[i][0]+'"'+(OPTS[i][0]===v?' selected':'')+'>'+OPTS[i][1]+'</option>';return h;}
function removeTicksWord(){var e=document.getElementById('frameDuration');if(!e||e.__rico37)return;e.__rico37=true;e.title='Frame Duration (ticks)';for(var n=e.nextSibling;n;n=n.nextSibling){if(n.nodeType===3&&/ticks/i.test(n.nodeValue||'')){n.nodeValue=(n.nodeValue||'').replace(/\s*ticks\s*/i,' ');break;}if(n.nodeType===1&&n.classList&&n.classList.contains('frameControlSeparator'))break;}}
function graphicOf(fc){return fc&&fc.editor?fc.editor.graphic:null;}
function drawNativeBorder58(g,n,ctx,canvas,ox,oy,nw,nh,sc){try{var ed=g&&g.editor;if(!ed||!ed.grid||!ed.grid.border||!ed.grid.border.visible||(g.getType&&g.getType()==='sprite'))return;var vw=nw*sc,vh=nh*sc;if(!(ox>0||oy>0||ox+vw<canvas.width||oy+vh<canvas.height))return;var layer=ed.layers&&ed.layers.getSelectedLayerObject?ed.layers.getSelectedLayerObject():null;if(!layer||typeof layer.getBorderColor==='undefined'||!layer.getColorPalette)return;var pal=layer.getColorPalette(),bc=layer.getBorderColor();if(!pal||bc===ed.colorPaletteManager.noColor)return;var hex=pal.getHexString(bc);if(hex===false||typeof hex==='undefined'||hex===null)return;var bw=32*sc;ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#'+hex;if(ox+bw>0)ctx.fillRect(ox-bw,oy-2,bw,vh+4);if(ox+vw<canvas.width)ctx.fillRect(ox+vw,oy-2,bw,vh+4);if(oy+bw>0)ctx.fillRect(ox-bw,oy-bw,(nw+64)*sc,bw);ctx.fillRect(ox-bw,oy+vh,(nw+64)*sc,bw);ctx.restore();}catch(e){console.error('[RICO TEST79 UI] border preview failed',e);}}
function previewPump58(){try{var fc=activeFrames58,g=graphicOf(fc);if(g&&g.frames&&g.frames.length){var n=g.getCurrentFrame(),cfg=getCfg(g,n);if(cfg.type){var p=phase(g,n,cfg,tick()),s=g.__ricoMap37;if(s&&s.phase!==p){s.phase=p;g.redraw({allCells:true});}paintHeld441(g);}else stopHeld441();}else stopHeld441();}catch(e){stopHeld441();console.error('[RICO TEST79 UI] preview pump failed',e);}if(typeof requestAnimationFrame==='function')requestAnimationFrame(previewPump58);}
function startPreviewPump58(){if(previewLoop58||typeof requestAnimationFrame!=='function')return;previewLoop58=true;requestAnimationFrame(previewPump58);}
function refreshButton(fc){var b=$('#ricoMapScrollButton37');if(!b.length)return;var g=graphicOf(fc);if(!g)return;var c=getCfg(g,g.getCurrentFrame());b.text('MAP SCROLL'+(c.type?' · ON':''));b.css('font-weight',c.type?'bold':'');b.attr('title',c.type?(c.type+' · '+c.ticksPerStep+' ticks/step · '+c.pixelsPerStep+' px/step'):'Map Scroll settings for this frame');}
function readDialogCfg79(){var n=parseInt($('#ricoMapScrollTicks37').val(),10);if(isNaN(n)||n<1)n=DEF;if(n>255)n=255;var px=parseInt($('#ricoMapScrollPixels37').val(),10);if(isNaN(px)||px<1)px=DEF_PIX;if(px>8)px=8;return{type:$('#ricoMapScrollType37').val()||'',ticksPerStep:n,pixelsPerStep:px,diagonalEdgeMask:$('#ricoMapDiagonalEdgeMask197').prop('checked')!==false};}
function saveDialogFrame79(fc){var g=graphicOf(fc);if(!g)return;var n=g.getCurrentFrame();setCfg(g,n,readDialogCfg79());
  if(autoFit177&&autoFit177.frame===n){var api=window.RICO_TEST75_WINDOW_DIMENSION;if(api&&api.setScrollArea)api.setScrollArea(g,n,autoFit177.rect);autoFit177=null;}
  refreshButton(fc);
}
function loadDialogFrame79(fc){var g=graphicOf(fc);if(!g)return;$('#ricoMapAutoFitStatus177').text('Auto Fit detecta los caracteres exteriores del frame. Guardar con OK.').css('color','#aaa');var n=g.getCurrentFrame(),count=g.getFrameCount?g.getFrameCount():(g.frames?g.frames.length:1),cfg=getCfg(g,n),f=frameObj(g,n);$('#ricoMapScrollType37').html(options(cfg.type)).val(cfg.type);$('#ricoMapScrollTicks37').val(cfg.ticksPerStep);$('#ricoMapScrollPixels37').val(cfg.pixelsPerStep);$('#ricoMapDiagonalEdgeMask197').prop('checked',cfg.diagonalEdgeMask!==false);$('#ricoMapDiagonalEdgeRow197').toggle(/^diag-/.test(cfg.type));$('#ricoMapScrollFrame79').text('Frame '+(n+1)+' / '+count);$('#ricoMapScrollPrev79').css('opacity',n<=0?0.35:1);$('#ricoMapScrollNext79').css('opacity',n>=count-1?0.35:1);$('#ricoMapScrollInfo37').text('Frame Duration: '+(f&&f.duration?f.duration:'?')+' ticks · '+cfg.pixelsPerStep+' px every '+cfg.ticksPerStep+' tick'+(cfg.ticksPerStep===1?'':'s')+(pause79.paused?' · GLOBAL PAUSE':''));updatePause79();}
function autoFitScroll177(fc){
  var g=graphicOf(fc),api=window.RICO_TEST177_ART_FIT;
  if(!g||!api)return;
  var editor=g.editor;
  if(!editor||!editor.layers||!editor.layers.getSelectedLayerObject)editor=typeof g_app!=='undefined'&&g_app?g_app.textModeEditor:null;
  var v=api.scan(editor,g.getCurrentFrame(),'scroll');
  if(!v.ok){$('#ricoMapAutoFitStatus177').text(v.error).css('color','#e8ae68');return;}
  autoFit177={frame:g.getCurrentFrame(),rect:v.rect};
  var r=v.rect;
  $('#ricoMapAutoFitStatus177').text('Scroll Area '+r.width+'×'+r.height+' (X'+r.x+', Y'+r.y+') lista; pulsa OK para guardar.'+(v.warning?' '+v.warning:'')).css('color',v.warning?'#e8ae68':'#9cddaa');
}
function stepDialogFrame79(fc,delta){var g=graphicOf(fc);if(!g)return;var n=g.getCurrentFrame(),count=g.getFrameCount?g.getFrameCount():(g.frames?g.frames.length:1),target=n+delta;if(target<0||target>=count)return;saveDialogFrame79(fc);stepping79=true;try{fc.gotoFrame(target);}finally{stepping79=false;}loadDialogFrame79(fc);}

function ensureDialog(fc){
  if(UI.get&&UI.get('ricoMapScrollDialog37'))return;
  var d=UI.create('UI.Dialog',{id:'ricoMapScrollDialog37',title:"Rico's Map Scroll — EXPERIMENTAL",width:470,height:490});
  var html='<div style="padding:14px 18px">';
  html+='<div id="ricoMapScrollExperimentalNotice445" style="margin-bottom:12px;padding:8px 10px;border-left:3px solid #d5a45c;background:rgba(213,164,92,0.10);color:inherit;font-size:12px;line-height:1.4"><b>Experimental feature.</b> Some exports using Map Scroll may fail or differ from the editor preview. Save your project and test the exported result in VICE.</div>';
  html+='<div style="display:flex;justify-content:center;align-items:center;gap:8px;margin-bottom:14px"><div class="ui-button" id="ricoMapScrollPrev79" style="min-width:30px;text-align:center">&lt;</div><div id="ricoMapScrollFrame79" style="min-width:100px;text-align:center;font-weight:bold">Frame</div><div class="ui-button" id="ricoMapScrollNext79" style="min-width:30px;text-align:center">&gt;</div><div class="ui-button" id="ricoMapScrollPause79" style="min-width:66px;text-align:center;margin-left:10px">PAUSE</div></div>';
  html+='<div style="margin-bottom:14px"><label style="display:inline-block;width:125px">Map Scroll:</label><select id="ricoMapScrollType37" style="width:230px">'+options('')+'</select></div>';
  html+='<div style="margin-bottom:10px"><label style="display:inline-block;width:125px">Ticks / Step:</label><input id="ricoMapScrollTicks37" class="number integer" type="number" min="1" max="255" value="6" style="width:70px"></div>';
  html+='<div><label style="display:inline-block;width:125px">Pixels / Step:</label><input id="ricoMapScrollPixels37" class="number integer" type="number" min="1" max="8" value="1" style="width:70px"> <span style="color:#aaa;font-size:11px">1–8 px</span></div>';
  html+='<div id="ricoMapDiagonalEdgeRow197" style="margin-top:10px;color:#aaa;font-size:11px"><label><input type="checkbox" id="ricoMapDiagonalEdgeMask197" checked> Clean borders 38×24 (experimental, switch OFF for full 40×25)</label></div>';
  html+='<div style="margin-top:13px;text-align:center"><div id="ricoMapAutoFit177" class="ui-button">Auto Fit Scroll Area to Art</div></div>';
  html+='<div id="ricoMapAutoFitStatus177" style="margin-top:7px;text-align:center;color:#aaa;font-size:11px;min-height:16px">Auto Fit detecta los caracteres exteriores del frame. Guardar con OK.</div>';
  html+='<div id="ricoMapScrollInfo37" style="margin-top:12px;color:#aaa;font-size:11px"></div>';
  html+='<div style="margin-top:10px;color:#888;font-size:11px">&lt; &gt; saves the current frame before changing. PAUSE / PLAY freezes every MAP SCROLL preview without changing its configuration.</div></div>';
  d.add(UI.create('UI.HTMLPanel',{html:html}));
  var ok=UI.create('UI.Button',{text:'OK',color:'primary'});d.addButton(ok);ok.on('click',function(){saveDialogFrame79(fc);UI.closeDialog();});
  var ca=UI.create('UI.Button',{text:'Cancel',color:'secondary'});d.addButton(ca);ca.on('click',function(){autoFit177=null;UI.closeDialog();});
  setTimeout(function(){$('#ricoMapScrollType37').on('change.rico197',function(){$('#ricoMapDiagonalEdgeRow197').toggle(/^diag-/.test($(this).val()));});$('#ricoMapScrollPrev79').on('click',function(){stepDialogFrame79(fc,-1);});$('#ricoMapScrollNext79').on('click',function(){stepDialogFrame79(fc,1);});$('#ricoMapScrollPause79').on('click',function(){setPaused79(!pause79.paused);loadDialogFrame79(fc);});$('#ricoMapAutoFit177').on('click',function(){autoFitScroll177(fc);});},0);
}
function openDialog(fc){var g=graphicOf(fc);if(!g)return;autoFit177=null;activeFrames58=fc;ensureDialog(fc);UI.showDialog('ricoMapScrollDialog37');setTimeout(function(){loadDialogFrame79(fc);},0);}
function install(fc){activeFrames58=fc;startPreviewPump58();if($('#ricoMapScrollButton37').length){refreshButton(fc);return;}var d=$('#frameDuration');if(!d.length)return;removeTicksWord();var b=$('<div class="ui-button" id="ricoMapScrollButton37" style="margin-left:8px;vertical-align:middle">MAP SCROLL</div>');d.after(b);b.on('click.rico37',function(){openDialog(fc);});refreshButton(fc);}
var oldInit=Frames.prototype.initEvents;Frames.prototype.initEvents=function(){var r=oldInit.apply(this,arguments);install(this);return r;};
var oldGoto=Frames.prototype.gotoFrame;Frames.prototype.gotoFrame=function(n){var open=!stepping79&&$('#ricoMapScrollDialog37').is(':visible')&&activeFrames58===this;if(open)saveDialogFrame79(this);var r=oldGoto.apply(this,arguments),g=graphicOf(this);if(g)reset(g,g.getCurrentFrame());refreshButton(this);if(open)setTimeout((function(fc){return function(){loadDialogFrame79(fc);};})(this),0);return r;};
var oldInsert=Graphic.prototype.insertFrame;Graphic.prototype.insertFrame=function(){var n=oldInsert.apply(this,arguments);if(n>=0&&n<this.frames.length&&!this.frames[n][FIELD])this.frames[n][FIELD]=cfgClean(null);return n;};
var oldDup=Graphic.prototype.duplicateFrame;Graphic.prototype.duplicateFrame=function(n){var src=typeof n==='undefined'?this.currentFrame:parseInt(n,10),c=getCfg(this,src),r=oldDup.apply(this,arguments);if(r>=0&&r<this.frames.length)this.frames[r][FIELD]=cfgClean(c);return r;};
/* TEST439 — the editor pencil is a UI overlay, not map pixels.
 * Suppress only the native cursor call into the scrolling source canvas;
 * replay once on the editor backbuffer after the map has been composited.
 * No changes to mouse-to-cell, brush writes, scroll phase or exporters.
 */
function drawSource439(g,render,inner,outer){
  var view=g.editor&&g.editor.gridView2d;
  var native=view&&view.drawCursor;
  if(!view||typeof native!=='function'||outer.context!==view.backBufferContext||
      outer.canvas!==view.backBufferCanvas||outer.graphicOnly){
    render.call(g,inner);
    return null;
  }
  var deferred=false,own=Object.prototype.hasOwnProperty.call(view,'drawCursor');
  view.drawCursor=function(args){
    if(args&&args.context===inner.context){deferred=true;return;}
    return native.apply(this,arguments);
  };
  try{render.call(g,inner);}
  finally{if(own)view.drawCursor=native;else delete view.drawCursor;}
  return deferred?{view:view,native:native}:null;
}
/* TEST440 — hit-test against the exact last composited scroll image. */
function recordScroll440(g,outer,m){
  var view=g.editor&&g.editor.gridView2d;
  if(!view||outer.context!==view.backBufferContext||outer.canvas!==view.backBufferCanvas||outer.graphicOnly)return;
  m.graphic=g;m.frame=g.getCurrentFrame();m.layer=g.editor.layers.getSelectedLayerObject();
  view.__rico440ScrollHit=m;
}
function activeHit440(view){
  var m=view.__rico440ScrollHit,g=view.editor&&view.editor.graphic;
  if(!m||m.graphic!==g||m.frame!==g.getCurrentFrame()||m.layer!==view.editor.layers.getSelectedLayerObject()||
      m.scale!==view.displayScale||!getCfg(g,m.frame).type)return null;
  return m;
}
function pencilTool440(view){
  var t=view.editor&&view.editor.tools&&view.editor.tools.drawTools;
  return t&&(t.tool==='pen'||t.tool==='block'||t.tool==='erase'||t.tool==='eyedropper'||t.tool==='charpixel');
}
function sourceAxis440(pixel,origin,size,wrap){
  var d=pixel-origin;
  if(wrap){
    // Match the actual three copies rendered by TEST79/83, not infinite tiling.
    if(d< -size||d>=2*size)return null;
    d=((d%size)+size)%size;
  }
  return d>=0&&d<size?d:null;
}
function cellAt440(m,x,y){
  if(x<m.clipX||y<m.clipY||x>=m.clipX+m.clipW||y>=m.clipY+m.clipH)return false;
  var u=sourceAxis440(x,m.drawX,m.surfaceW,m.wrapX);
  var v=sourceAxis440(y,m.drawY,m.surfaceH,m.wrapY);
  if(u===null||v===null)return false;
  var px=m.areaX+u*m.areaW/m.surfaceW,py=m.areaY+v*m.areaH/m.surfaceH;
  var cx=Math.floor(px/m.cellW),cy=Math.floor(py/m.cellH);
  if(cx<0||cy<0||cx>=m.cols||cy>=m.rows)return false;
  return {x:cx,y:cy,z:0,pixelX:Math.floor(px-cx*m.cellW),pixelY:Math.floor(py-cy*m.cellH),
    localX:px-cx*m.cellW,localY:py-cy*m.cellH};
}
/* TEST460 — Char Pixel shares the compositor's inverse transform, including subcells. */
function charTool460(v){var t=v.editor&&v.editor.tools&&v.editor.tools.drawTools;return t&&t.tool==='charpixel'?t.pixelCharacterDraw:null;}
function quadrant460(m,c,hp,vp){
  if(!c||!(hp>0)||!(vp>0))return false;
  var x=Math.min(hp-1,Math.floor(c.pixelX*hp/m.cellW));
  var y=m.cellH===20&&vp===3?(c.pixelY<6?0:c.pixelY<14?1:2):Math.min(vp-1,Math.floor(c.pixelY*vp/m.cellH));
  return {x:x,y:y,z:0};
}
function charKey460(v,m,c){var t=charTool460(v),q=t&&quadrant460(m,c,t.hPixels,t.vPixels);return q?c.x+':'+c.y+':'+q.x+':'+q.y+':'+t.mode:null;}
if(typeof GridView2d!=='undefined'){
  var nativeXY440=GridView2d.prototype.xyToCell;
  GridView2d.prototype.xyToCell=function(x,y,getPixel){
    var m=activeHit440(this);
    if(!m||!pencilTool440(this)){
      this.__rico440Pointer=null;
      return nativeXY440.apply(this,arguments);
    }
    this.__rico440Pointer={x:x,y:y};
    var cell=cellAt440(m,x,y);
    if(!cell)return false;
    var f=this.foundCell||(this.foundCell={});
    f.x=cell.x;f.y=cell.y;f.z=0;
    if(getPixel){f.pixelX=cell.pixelX;f.pixelY=cell.pixelY;}
    return f;
  };
  var nativeCharXY460=GridView2d.prototype.xyToCharPixel;
  GridView2d.prototype.xyToCharPixel=function(x,y,hp,vp){
    var m=activeHit440(this);
    if(!m||!charTool460(this))return nativeCharXY460.apply(this,arguments);
    this.__rico440Pointer={x:x,y:y};
    return quadrant460(m,cellAt440(m,x,y),hp,vp);
  };
  if(typeof PixelCharacterDraw!=='undefined'){
    var nativeUpdateCursor460=PixelCharacterDraw.prototype.updateCursor;
    PixelCharacterDraw.prototype.updateCursor=function(v,x,y){
      var m=activeHit440(v);
      if(!m||!charTool460(v))return nativeUpdateCursor460.apply(this,arguments);
      v.__rico440Pointer={x:x,y:y};
      var c=cellAt440(m,x,y),key=charKey460(v,m,c);
      if(!key){v.__rico460CursorKey=null;v.editor.grid.setCursorEnabled(false);return;}
      // Native preview only when its source cell and quadrant still match the displayed map.
      v.__rico460CursorKey=key;
      return nativeUpdateCursor460.apply(this,arguments);
    };
  }
  // Do not connect opposite map edges with an accidental long line when
  // the running scroll wraps during a continuous pencil stroke.
  var nativeLine440=GridView2d.prototype.drawLineWithCursor;
  GridView2d.prototype.drawLineWithCursor=function(fx,fy,tx,ty,z){
    var m=activeHit440(this),p=this.__rico440Pointer;
    if(m&&p&&pencilTool440(this)&&isFinite(fx)&&isFinite(fy)&&isFinite(tx)&&isFinite(ty)&&
       ((m.wrapX&&Math.abs(tx-fx)>m.areaW/m.cellW/2)||(m.wrapY&&Math.abs(ty-fy)>m.areaH/m.cellH/2))){
      var ed=this.editor,grid=ed.grid.grid2d;
      grid.setCursor(tx,ty,0,ed.currentTile.color,ed.currentTile.bgColor);
      grid.setCursorEnabled(true);grid.setCursorCells({update:false});
      this.draw();return;
    }
    return nativeLine440.apply(this,arguments);
  };
}

/* TEST441 — paint while the physical left button stays down.
 * The preview pump samples the most recently rendered map, without fake
 * mouse-down events or extra history entries. Native toolMove owns writes.
 */
var held441=null;
function stopHeld441(view){
  if(held441&&(!view||held441.view===view))held441=null;
}
function paintTool441(view){
  var t=view.editor&&view.editor.tools&&view.editor.tools.drawTools;
  return t&&(t.tool==='pen'||t.tool==='block'||t.tool==='charpixel');
}
function plain441(e){return e&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey;}
function down441(view){
  return !!(view.mouseIsDown&&!view.leftMouseUp&&(view.buttons&UI.LEFTMOUSEBUTTON)&&
    !(view.buttons&(UI.RIGHTMOUSEBUTTON||2))&&!(view.buttons&(UI.MIDDLEMOUSEBUTTON||4))&&
    !view.pan&&!view.hScroll&&!view.vScroll&&!view.mouseDownOnHControl&&!view.mouseDownOnVControl);
}
function paintHeld441(g){
  var h=held441;
  if(!h)return;
  var v=h.view,m=activeHit440(v);
  if(h.graphic!==g||!m||m.frame!==h.frame||m.layer!==h.layer||
      !paintTool441(v)||!down441(v)||h.tool!==v.editor.tools.drawTools.tool){stopHeld441(v);return;}
  if(pause79.paused)return;
  var c=cellAt440(m,h.x,h.y);
  v.__rico440Pointer={x:h.x,y:h.y};
  if(charTool460(v)){
    var key=charKey460(v,m,c);
    if(key===h.charKey)return;
    h.charKey=key;
    if(!key){v.__rico460CursorKey=null;v.editor.grid.setCursorEnabled(false);return;}
    // Reuse the native Char Pixel stroke, including Draw/Erase, mirrors and Undo.
    // Do not interpolate across wrap seams; sample the actual passing quadrant.
    nativeMove441.call(v,c,h.x,h.y,{altKey:false,ctrlKey:false,metaKey:false,shiftKey:false});
    return;
  }
  if(!c){
    if(v.lastCursorX!==false||v.lastCursorY!==false)
      nativeMove441.call(v,false,h.x,h.y,{altKey:false,ctrlKey:false,metaKey:false,shiftKey:false});
    return;
  }
  if(v.lastCursorX===c.x&&v.lastCursorY===c.y)return;
  // Reuse the open native stroke (including seam protection and mirrors).
  var found=v.foundCell||(v.foundCell={});
  found.x=c.x;found.y=c.y;found.z=0;
  nativeMove441.call(v,found,h.x,h.y,{altKey:false,ctrlKey:false,metaKey:false,shiftKey:false});
}
var nativeMove441=null;
if(typeof GridView2d!=='undefined'){
  var nativeStart441=GridView2d.prototype.toolStart;
  nativeMove441=GridView2d.prototype.toolMove;
  var nativeEnd441=GridView2d.prototype.toolEnd;
  var nativeLeave441=GridView2d.prototype.mouseLeave;
  GridView2d.prototype.toolStart=function(cell,x,y,event){
    stopHeld441();
    var m=activeHit440(this),eligible=m&&cell&&paintTool441(this)&&down441(this)&&plain441(event);
    var r=nativeStart441.apply(this,arguments);
    if(eligible&&down441(this))
      held441={view:this,graphic:m.graphic,frame:m.frame,layer:m.layer,x:x,y:y,tool:this.editor.tools.drawTools.tool,charKey:charKey460(this,m,cellAt440(m,x,y))};
    return r;
  };
  GridView2d.prototype.toolMove=function(cell,x,y,event){
    if(held441&&held441.view===this){
      if(!down441(this)||!paintTool441(this)||!plain441(event)||held441.tool!==this.editor.tools.drawTools.tool)stopHeld441(this);
      else{held441.x=x;held441.y=y;var m=activeHit440(this);if(m&&charTool460(this))held441.charKey=charKey460(this,m,cellAt440(m,x,y));}
    }
    return nativeMove441.apply(this,arguments);
  };
  GridView2d.prototype.toolEnd=function(){
    stopHeld441(this);
    return nativeEnd441.apply(this,arguments);
  };
  GridView2d.prototype.mouseLeave=function(){
    stopHeld441(this);
    if(charTool460(this)){this.__rico440Pointer=null;this.__rico460CursorKey=null;}
    return nativeLeave441.apply(this,arguments);
  };
  if(window.addEventListener){
    window.addEventListener('mouseup',function(e){if(e.button===0||!(e.buttons&1))stopHeld441();},true);
    window.addEventListener('blur',function(){stopHeld441();});
    window.addEventListener('pointercancel',function(){stopHeld441();},true);
    window.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.key==='Escape')stopHeld441();},true);
  }
}

function drawFixedCursor439(g,deferred,outer,x,y,w,h){
  if(!deferred||!(w>0)||!(h>0))return;
  var view=deferred.view,ctx=outer.context,sc=outer.scale===undefined?1:outer.scale;
  var layer=g.editor.layers.getSelectedLayerObject();
  if(!layer||layer.getType()!=='grid'||!(sc>0))return;
  // Same stationary coordinate origin as native GridView2d.xyToCell.
  // Use full layer metrics even when TEST83 exposes a smaller camera height.
  var originX=Math.floor(view.width/2-layer.getWidth()*sc/2-view.camera.position.x*sc);
  var originY=Math.floor(view.height/2-layer.getHeight()*sc/2+view.camera.position.y*sc);
  // Native cursor now stores a SOURCE cell. Keep its preview attached to
  // the stationary mouse grid by translating only the overlay origin.
  var m=activeHit440(view),p=view.__rico440Pointer;
  var char=charTool460(view),target=null,q=null,stale=false;
  if(m&&char){
    if(!p)return;
    target=cellAt440(m,p.x,p.y);q=quadrant460(m,target,char.hPixels,char.vPixels);
    if(!q)return;
    // A Char Pixel preview must align to the MOVING character cell, not the
    // stationary grid used by the pencil. The physical pointer stays fixed.
    var pos460=g.editor.grid.grid2d.cursor.position;
    originX=p.x-target.localX*m.surfaceW/m.areaW-pos460.x*m.cellW*sc;
    originY=p.y-target.localY*m.surfaceH/m.areaH-pos460.y*m.cellH*sc;
    stale=view.__rico460CursorKey!==charKey460(view,m,target)||pos460.x!==target.x||pos460.y!==target.y;
  }else if(m&&p&&pencilTool440(view)){
    if(!cellAt440(m,p.x,p.y))return;
    var pos=g.editor.grid.grid2d.cursor.position;
    var cw=layer.getCellWidth()*sc,ch=layer.getCellHeight()*sc;
    if(cw>0&&ch>0){
      originX+= (Math.floor((p.x-originX)/cw)-pos.x)*cw;
      originY+= (Math.floor((p.y-originY)/ch)-pos.y)*ch;
    }
  }
  ctx.save();
  try{
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(!stale)deferred.native.call(view,{context:ctx,offsetX:originX,offsetY:originY,scale:sc});
    if(q){
      // Exact quadrant outline, even while the mouse is stationary and the
      // native glyph preview has not yet been refreshed by a mouse event.
      var sx=m.surfaceW/m.areaW,sy=m.surfaceH/m.areaH;
      var qw=m.cellW/char.hPixels,qh=m.cellH/char.vPixels;
      var qy=q.y*qh;
      if(m.cellH===20&&char.vPixels===3){qy=[0,6,14][q.y];qh=[6,8,6][q.y];}
      var bx=p.x-target.localX*sx+q.x*qw*sx,by=p.y-target.localY*sy+qy*sy;
      var bw=qw*sx,bh=qh*sy;
      if(bw>1&&bh>1){ctx.lineWidth=1;ctx.strokeStyle='#000';ctx.strokeRect(bx+.5,by+.5,bw-1,bh-1);if(bw>3&&bh>3){ctx.strokeStyle='#fff';ctx.strokeRect(bx+1.5,by+1.5,bw-3,bh-3);}}
    }
  }finally{ctx.restore();}
}
window.RICO_TEST439_FIXED_PENCIL={drawSource:drawSource439,drawOverlay:drawFixedCursor439,recordHit:recordScroll440,cellAt:cellAt440};

var oldDraw=Graphic.prototype.drawFrame;
Graphic.prototype.drawFrame=function(a){
  a=a||{};
  var n=typeof a.frame!=='undefined'?parseInt(a.frame,10):this.getCurrentFrame(),cfg=getCfg(this,n);
  if(!cfg.type||n!==this.getCurrentFrame()||a.updateLayerCanvas===false||a.__ricoMap37)return oldDraw.apply(this,arguments);
  if(!a.canvas||!a.context)return oldDraw.apply(this,arguments);

  var sc=typeof a.scale!=='undefined'?a.scale:1;
  var fullW=this.getGraphicWidth(),fullH=this.getGraphicHeight();
  var gridW=40,gridH=25;
  try{gridW=this.getGridWidth();gridH=this.getGridHeight();}catch(e){}
  var cellW=fullW/Math.max(1,gridW),cellH=fullH/Math.max(1,gridH);
  var wc=winCfg(this,n),ac=scrollAreaCfg(this,n);
  var viewX=wc.x*cellW,viewY=wc.y*cellH,viewW=Math.max(1,wc.width*cellW),viewH=Math.max(1,wc.height*cellH);
  var areaX=ac.x*cellW,areaY=ac.y*cellH,areaW=Math.max(1,ac.width*cellW),areaH=Math.max(1,ac.height*cellH);
  var areaMW=Math.max(1,Math.round(areaW*sc)),areaMH=Math.max(1,Math.round(areaH*sc));

  if(!this.__ricoMapScrollAreaSurface75)this.__ricoMapScrollAreaSurface75=document.createElement('canvas');
  var s=this.__ricoMapScrollAreaSurface75;s.width=areaMW;s.height=areaMH;
  var sx=UI.getContextNoSmoothing?UI.getContextNoSmoothing(s):s.getContext('2d');
  sx.clearRect(0,0,areaMW,areaMH);
  var inner={};for(var k in a)if(a.hasOwnProperty(k))inner[k]=a[k];
  inner.__ricoMap37=true;inner.canvas=s;inner.context=sx;inner.frame=n;
  inner.srcX=areaX;inner.srcY=areaY;inner.srcWidth=areaW;inner.srcHeight=areaH;
  inner.dstX=0;inner.dstY=0;inner.drawAtX=0;inner.drawAtY=0;
  inner.dstWidth=areaMW;inner.dstHeight=areaMH;inner.scale=sc;inner.allCells=true;inner.drawPreviousFrame=false;
  var pencil439=drawSource439(this,oldDraw,inner,a);

  var baseOx,baseOy;
  if(typeof a.drawAtX!=='undefined'){baseOx=a.drawAtX;baseOy=a.drawAtY;}
  else{baseOx=(a.dstX||0)-(a.srcX||0)*sc;baseOy=(a.dstY||0)-(a.srcY||0)*sc;}
  var clipX=baseOx+viewX*sc,clipY=baseOy+viewY*sc,clipW=viewW*sc,clipH=viewH*sc;
  var areaOx=baseOx+areaX*sc,areaOy=baseOy+areaY*sc;

  var p=phase(this,n,cfg,tick()),dist=p*cfg.pixelsPerStep,dxs=0,dys=0,wrapX=false,wrapY=false;
  switch(cfg.type){
    case'diag-up-left':dxs=-(dist%areaW);dys=-(dist%areaH);wrapX=wrapY=true;break;
    case'diag-up-right':dxs=dist%areaW;dys=-(dist%areaH);wrapX=wrapY=true;break;
    case'diag-down-left':dxs=-(dist%areaW);dys=dist%areaH;wrapX=wrapY=true;break;
    case'diag-down-right':dxs=dist%areaW;dys=dist%areaH;wrapX=wrapY=true;break;
    case'left':dxs=-(dist%areaW);wrapX=true;break;
    case'right':dxs=dist%areaW;wrapX=true;break;
    case'up':dys=-(dist%areaH);wrapY=true;break;
    case'down':dys=dist%areaH;wrapY=true;break;
    case'pingpong-left':dxs=-ping(dist,areaW);break;
    case'pingpong-right':dxs=ping(dist,areaW);break;
    case'pingpong-up':dys=-ping(dist,areaH);break;
    case'pingpong-down':dys=ping(dist,areaH);break;
    case'move-left':dxs=-Math.min(dist,Math.max(0,areaW-1));break;
    case'move-right':dxs=Math.min(dist,Math.max(0,areaW-1));break;
    case'move-up':dys=-Math.min(dist,Math.max(0,areaH-1));break;
    case'move-down':dys=Math.min(dist,Math.max(0,areaH-1));break;
    case'movein-left':dxs=Math.max(0,areaW-1)-Math.min(dist,Math.max(0,areaW-1));break;
    case'movein-right':dxs=-Math.max(0,areaW-1)+Math.min(dist,Math.max(0,areaW-1));break;
    case'movein-up':dys=Math.max(0,areaH-1)-Math.min(dist,Math.max(0,areaH-1));break;
    case'movein-down':dys=-Math.max(0,areaH-1)+Math.min(dist,Math.max(0,areaH-1));break;
  }
  var dx=dxs*sc,dy=dys*sc,ctx=a.context;
  ctx.save();ctx.beginPath();ctx.rect(clipX,clipY,clipW,clipH);ctx.clip();
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=bgCSS(this,n);ctx.fillRect(clipX,clipY,clipW,clipH);
  if(wrapX&&wrapY){
    for(var ry=-1;ry<=1;ry++)for(var rx=-1;rx<=1;rx++)
      ctx.drawImage(s,areaOx+dx+rx*areaMW,areaOy+dy+ry*areaMH);
  }
  else if(wrapX){ctx.drawImage(s,areaOx+dx-areaMW,areaOy);ctx.drawImage(s,areaOx+dx,areaOy);ctx.drawImage(s,areaOx+dx+areaMW,areaOy);}
  else if(wrapY){ctx.drawImage(s,areaOx,areaOy+dy-areaMH);ctx.drawImage(s,areaOx,areaOy+dy);ctx.drawImage(s,areaOx,areaOy+dy+areaMH);}
  else{ctx.drawImage(s,areaOx+dx,areaOy+dy);}
  // Match the VIC-II experimental 38-column / 24-row edge mask.
  // The underlying 40x25 map remains unchanged and can be restored via checkbox.
  if(/^diag-/.test(cfg.type)&&cfg.diagonalEdgeMask){
    var stripX=Math.min(8*sc,clipW/3),stripY=Math.min(4*sc,clipH/3);
    ctx.fillStyle=diagonalBorderCSS197(this,n);
    ctx.fillRect(clipX,clipY,stripX,clipH);
    ctx.fillRect(clipX+clipW-stripX,clipY,stripX,clipH);
    ctx.fillRect(clipX,clipY,clipW,stripY);
    ctx.fillRect(clipX,clipY+clipH-stripY,clipW,stripY);
  }
  ctx.restore();
  drawNativeBorder58(this,n,ctx,a.canvas,clipX,clipY,viewW,viewH,sc);
  var insetX439=0,insetY439=0;
  if(/^diag-/.test(cfg.type)&&cfg.diagonalEdgeMask){
    insetX439=Math.min(8*sc,clipW/3);insetY439=Math.min(4*sc,clipH/3);
  }
  recordScroll440(this,a,{clipX:clipX+insetX439,clipY:clipY+insetY439,clipW:clipW-2*insetX439,clipH:clipH-2*insetY439,
    drawX:areaOx+dx,drawY:areaOy+dy,surfaceW:areaMW,surfaceH:areaMH,areaX:areaX,areaY:areaY,areaW:areaW,areaH:areaH,
    cellW:cellW,cellH:cellH,cols:gridW,rows:gridH,scale:sc,wrapX:wrapX,wrapY:wrapY});
  drawFixedCursor439(this,pencil439,a,clipX+insetX439,clipY+insetY439,
    clipW-2*insetX439,clipH-2*insetY439);
};
var oldUpdate=TileSet.prototype.update;TileSet.prototype.update=function(t){var r=oldUpdate.apply(this,arguments);try{var g=this.editor&&this.editor.graphic;if(g&&g.frames&&g.frames.length){var n=g.getCurrentFrame(),c=getCfg(g,n);if(c.type){var p=phase(g,n,c,tick()),s=g.__ricoMap37;if(s&&s.phase!==p){s.phase=p;g.redraw({allCells:true});return true;}}}}catch(e){console.error('[RICO TEST79 UI] update failed',e);}return r;};
window.RICO_TEST79_MAP_SCROLL={getConfig:getCfg,setConfig:setCfg,field:FIELD,moveOut:true,moveIn:true,previewPalHz:50,zoomSynced:true,borderPreserved:true,windowIsViewport:true,scrollAreaIsSource:true,frameNavigation:true,setPaused:setPaused79,isPaused:function(){return pause79.paused;}};
window.RICO_TEST75_MAP_SCROLL=window.RICO_TEST79_MAP_SCROLL;
window.RICO_TEST71_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST69_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST67_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST65_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST59_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST58_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST57_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST56_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
window.RICO_TEST37_MAP_SCROLL=window.RICO_TEST75_MAP_SCROLL;
console.log("[RICO TEST196 UI] Four diagonal Map Scroll directions, independent X/Y wrapping, same Ticks/Step and Pixels/Step.");
})();
/* TEST461 — Char Pixel: materialize mirrored 2x2 patterns as real C64 screen codes. */
(function(){
'use strict';
if(typeof PixelCharacterDraw==='undefined'||window.RICO_CHAR_PIXEL_ROM_MIRROR)return;
var codes=[32,126,124,226,123,97,255,236,108,127,225,251,98,252,254,160];
function flipH(m){return ((m&5)<<1)|((m&10)>>1);}
function flipV(m){return ((m&3)<<2)|((m&12)>>2);}
function context(tool,view){
  var ed=tool.editor,l=ed.layers.getSelectedLayerObject();
  if(view.view!=='2d front'||!l||l.getType()!=='grid'||! /^(textmode|c64standard)$/.test(l.getScreenMode())||l.getBlockModeEnabled()||tool.hPixels!==2||tool.vPixels!==2)return null;
  var ts=l.getTileSet();
  if(ts!==tool.tileSet||ts.getTileWidth()!==8||ts.getTileHeight()!==8||ts.getTileCount()<256)return null;
  // Only use this path when the active charset actually contains the native patterns.
  for(var m=0;m<16;m++)if(tool.characterToNumber(codes[m])!==m)return null;
  return l;
}
function write(tool,l,x,y,z,px,py,color,erase){
  var ed=tool.editor,d=ed.tools.drawTools,w=l.getGridWidth(),h=l.getGridHeight();
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=w||y<0||y>=h||!Number.isInteger(px)||!Number.isInteger(py)||px<0||px>1||py<0||py>1)return;
  var cell=l.getCell({x:x,y:y});if(!cell)return;
  var m=tool.characterToNumber(cell.t);
  if(!Number.isInteger(m)||m<0||m>15)m=0;
  if(ed.graphic.getHasTileFlip()){if(cell.fh)m=flipH(m);if(cell.fv)m=flipV(m);}
  if(!erase&&(cell.fc!==color||(ed.frames.hasCharRotation&&(cell.rx!==0||cell.ry!==0))))m=0;
  var bit=1<<(py*2+px);m=erase?(m&~bit):(m|bit);
  if(erase)color=cell.fc;
  var mx=2*d.mirrorHX-x-1,my=2*d.mirrorVY-y-1;
  var hx=d.mirrorH&&Number.isInteger(mx)&&mx>=0&&mx<w&&mx!==x;
  var vy=d.mirrorV&&Number.isInteger(my)&&my>=0&&my<h&&my!==y;
  function put(tx,ty,mask){l.setCell({x:tx,y:ty,z:z,t:codes[mask],fc:color,fh:0,fv:0,rx:0,ry:0,rz:0});}
  put(x,y,m);
  if(hx)put(mx,y,flipH(m));
  if(vy)put(x,my,flipV(m));
  if(hx&&vy)put(mx,my,flipV(flipH(m)));
  ed.graphic.redraw();
}
var proto=PixelCharacterDraw.prototype,oldSet=proto.setPixel,oldRemove=proto.removePixel;
proto.setPixel=function(view,color,x,y,z,px,py,pz){var l=context(this,view);if(!l)return oldSet.apply(this,arguments);return write(this,l,x,y,z,px,py,color,false);};
proto.removePixel=function(view,x,y,z,px,py,pz){var l=context(this,view);if(!l)return oldRemove.apply(this,arguments);return write(this,l,x,y,z,px,py,0,true);};
window.RICO_CHAR_PIXEL_ROM_MIRROR={codes:codes.slice(),flipH:flipH,flipV:flipV};
})();
