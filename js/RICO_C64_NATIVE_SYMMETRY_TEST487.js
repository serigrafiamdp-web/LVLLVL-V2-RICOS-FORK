/* TEST487 — Native PETSCII H/V/HV symmetry. Never allocate new glyphs.
 * Standard 8x8 C64 text only. Preserve character/color/bank rules elsewhere. */
(function(root){
'use strict';
if(root.RICO_TEST487_SYMMETRY||typeof Grid2d==='undefined'||typeof C64CharROM==='undefined')return;
var ROM=C64CharROM, maps=[];
function textCode(id,bank){
 var b=id&127;
 return (b>=1&&b<=26)||(bank===1&&b>=65&&b<=90)||(b>=48&&b<=57);
}
function reverse(v){v=((v&0x55)<<1)|((v>>1)&0x55);v=((v&0x33)<<2)|((v>>2)&0x33);return ((v&15)<<4)|((v>>4)&15);}
function reflect(rows,h,v){return rows.map(function(_,y){var b=rows[v?7-y:y];return h?reverse(b):b;});}
function romRows(bank,id){return ROM.slice(bank*2048+id*8,bank*2048+id*8+8);}
function key(rows){return rows&&rows.join(',');}
for(var bank=0;bank<2;bank++){
 var index=new Map();
 for(var id=0;id<256;id++){
  if(textCode(id,bank))continue;
  var k=key(romRows(bank,id)),list=index.get(k);
  if(!list){list=[];index.set(k,list);}list.push(id);
 }
 maps.push(index);
}
function rows(ts,id){
 if(!Number.isInteger(id)||id<0||id>=256)return null;
 var t=ts.tileData&&ts.tileData[id],b=t&&t.data&&t.data[0];
 if(!b||b.length!==64||(t.props&&t.props.animated)||t.data.length!==1)return null;
 var out=[];
 for(var y=0;y<8;y++){var n=0;for(var x=0;x<8;x++){var p=b[y*8+x];if(p!==0&&p!==1&&p!==false&&p!==true)return null;n=(n<<1)|Number(p);}out.push(n);}
 return out;
}
function font(ts){
 if(!ts||ts.getTileWidth()!==8||ts.getTileHeight()!==8||ts.getTileCount()!==256)return -1;
 // Identify the normal/shifted C64 alphabet without relying on the display name
 // (project JSON may rename the tileset). Do not treat another 8x8 font as PETSCII.
 for(var b=0;b<2;b++){
  var ids=[1,2,3,7,13,19,26],valid=ids.every(function(i){return key(rows(ts,i))===key(romRows(b,i));});
  if(valid)return b;
 }
 return -1;
}
function context(layer){
 if(!layer||layer.getType()!=='grid'||!/^(textmode|c64standard)$/.test(layer.getScreenMode())||
    layer.getBlockModeEnabled()||(layer.getColorPerMode&&layer.getColorPerMode()!=='cell')||
    !layer.editor||!layer.editor.graphic||layer.editor.graphic.getType()==='sprite')return null;
 var ts=layer.getTileSet(),b=font(ts);
 if(b<0)return null;
 // Group animators can replace glyphs after the static index was captured.
 var rec=ts.getDocRecord&&ts.getDocRecord(),groups=rec&&rec.data&&rec.data.ricoGroupAnimationsV1;
 if(groups&&Object.keys(groups).some(function(k){var v=groups[k];return Array.isArray(v)?v.length>0:!!v;}))return null;
 return {ts:ts,bank:b};
}
function resolve(c,id,h,v){
 if(!Number.isInteger(id)||id<0||id>=256||textCode(id,c.bank))return null;
 var source=rows(c.ts,id);
 if(!source)return null;
 var target=key(reflect(source,h,v));
 // Native ROM aliases (including inverse glyphs) are candidates only when
 // the active index still contains the exact 64-pixel bitmap.
 if(key(source)===target)return id;
 var candidates=maps[c.bank].get(target)||[];
 // Prefer the same normal/inverse half, then the lowest native screen code.
 var ordered=candidates.slice().sort(function(a,b){return ((a^id)&128)-((b^id)&128)||a-b;});
 for(var i=0;i<ordered.length;i++)if(key(rows(c.ts,ordered[i]))===target)return ordered[i];
 return null;
}
function rotated(a){return !!(Number(a.rx)||Number(a.ry)||Number(a.rz));}
function norm(c,a){
 if(!a||rotated(a)||(!a.fh&&!a.fv))return null;
 return resolve(c,a.t,!!a.fh,!!a.fv);
}
var oldMirror=Grid2d.prototype.setMirrorCells;
Grid2d.prototype.setMirrorCells=function(layer,args){
 var tools=this.editor&&this.editor.tools&&this.editor.tools.drawTools;
 if(!tools||(!tools.mirrorH&&!tools.mirrorV)||!tools.drawCharacter||!args||rotated(args))return oldMirror.apply(this,arguments);
 var c=context(layer);
 if(!c||!Number.isInteger(args.t)||args.t<0||args.t>=256)return oldMirror.apply(this,arguments);
 var x=args.x,y=args.y,w=layer.getGridWidth(),h=layer.getGridHeight(),mx=2*tools.mirrorHX-x-1,my=2*tools.mirrorVY-y-1;
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=w||y>=h)return;
 var hx=tools.mirrorH&&Number.isInteger(mx)&&mx>=0&&mx<w&&mx!==x,vy=tools.mirrorV&&Number.isInteger(my)&&my>=0&&my<h&&my!==y;
 var canFlip=!!(layer.getHasTileFlip&&layer.getHasTileFlip()),fh=canFlip&&!!args.fh,fv=canFlip&&!!args.fv;
 function put(tx,ty,hh,vv){
  var t=resolve(c,args.t,fh!==hh,fv!==vv);
  // No matching graphic: repeat the unreflected glyph; no virtual mirror
  // is allowed to create a screen/export mismatch for letters or symbols.
  layer.setCell(Object.assign({},args,{x:tx,y:ty,t:t===null?args.t:t,fh:0,fv:0}));
 }
 // The native caller has painted the source already.
 if(fh||fv){var base=norm(c,args);if(base!==null)layer.setCell(Object.assign({},args,{t:base,fh:0,fv:0}));}
 if(hx)put(mx,y,true,false);
 if(vy)put(x,my,false,true);
 if(hx&&vy)put(mx,my,true,true);
};

// Existing projects may already contain editor-only flip flags. Resolve only
// exact native equivalents before any C64 PRG export entry point reads them.
// The conversion is lossless and undoable, and also covers asynchronous SID
// exporters and routers that read raw frame arrays instead of layer.getCell.
function migrate(layer){
 var c=context(layer);
 if(!c||!layer.getHasTileFlip||!layer.getHasTileFlip()||!Array.isArray(layer.frames))return 0;
 var edits=[];
 layer.frames.forEach(function(f,fi){if(!f||!f.data)return;f.data.forEach(function(row,y){if(!row)return;row.forEach(function(a,x){var t=norm(c,a);if(t!==null)edits.push({a:a,t:t,x:x,y:y,frame:fi});});});});
 if(!edits.length)return 0;
 var ed=layer.editor,hist=ed.history,record=hist&&hist.startEntry&&hist.addAction&&hist.endEntry;
 if(record)hist.startEntry('Native PETSCII symmetry (lossless)');
 edits.forEach(function(e){
  var a=e.a;
  if(record)hist.addAction('setCell',{x:e.x,y:e.y,z:0,frame:e.frame,layerRef:layer.layerRef,oldCharacter:a.t,newCharacter:e.t,oldColor:a.fc,newColor:a.fc,oldBgColor:a.bc,newBgColor:a.bc,oldFh:a.fh,newFh:0,oldFv:a.fv,newFv:0,oldRz:a.rz,newRz:a.rz,oldRx:a.rx,newRx:a.rx,oldRy:a.ry,newRy:a.ry});
  a.t=e.t;a.fh=0;a.fv=0;
 });
 if(record)hist.endEntry();
 if(ed.modified)ed.modified();
 if(ed.graphic.invalidateAllCells)ed.graphic.invalidateAllCells();
 if(ed.graphic.redraw)ed.graphic.redraw();
 console.info('[TEST487] Native symmetry: '+edits.length+' existing cells converted without changing glyph pixels.');
 return edits.length;
}
function projectArgs(c,args){
 if(!args||!Array.isArray(args.frames))return args;
 var changed=false;
 var fs=args.frames.map(function(f){
  var m=f&&f.frameData;if(!m||!Array.isArray(m.data))return f;
  var frameChanged=false;
  var d=m.data.map(function(row){
   if(!Array.isArray(row))return row;
   return row.map(function(a){var t=norm(c,a);if(t===null)return a;frameChanged=true;return Object.assign({},a,{t:t,fh:0,fv:0});});
  });
  if(!frameChanged)return f;
  changed=true;return Object.assign({},f,{frameData:Object.assign({},m,{data:d})});
 });
 return changed?Object.assign({},args,{frames:fs}):args;
}
function hook(K,name,objectArgs){
 if(!K||!K.prototype||typeof K.prototype[name]!=='function')return;
 var prev=K.prototype[name];
 K.prototype[name]=function(){
  var ed=this.editor,l=ed&&ed.layers&&ed.layers.getSelectedLayerObject(),c=context(l);
  if(!c)return prev.apply(this,arguments);
  // Do not reinterpret flags when tile flip is disabled in the layer.
  if(!l.getHasTileFlip||!l.getHasTileFlip())return prev.apply(this,arguments);
  migrate(l);
  if(objectArgs&&arguments[0]){var a=Array.prototype.slice.call(arguments);a[0]=projectArgs(c,a[0]);return prev.apply(this,a);}
  return prev.apply(this,arguments);
 };
}
if(typeof ExportC64Dialog!=='undefined')hook(ExportC64Dialog,'saveAs',false);
if(typeof ExportC64!=='undefined')hook(ExportC64,'doExport',true);
if(typeof ToPRGAdv!=='undefined')hook(ToPRGAdv,'createPRG',true);
root.RICO_TEST487_SYMMETRY={font:font,context:context,resolve:resolve,reflect:reflect,migrate:migrate,projectArgs:projectArgs,textCode:textCode};
})(window);
