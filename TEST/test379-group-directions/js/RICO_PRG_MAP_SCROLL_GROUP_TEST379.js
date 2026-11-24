(function(){
'use strict';
if(typeof ToPRGAdv==='undefined'){console.error('[RICO TEST77] ToPRGAdv missing');return;}

var MAX_FRAMES=32;
var TYPE_CODE={'':0,'up':1,'down':2,'left':3,'right':4,'pingpong-left':5,'pingpong-right':6,'pingpong-up':7,'pingpong-down':8,'move-left':9,'move-right':10,'move-up':11,'move-down':12,'movein-left':13,'movein-right':14,'movein-up':15,'movein-down':16};

function hex(v,width){return (v>>>0).toString(16).padStart(width||2,'0');}
function clamp(v,a,b,d){v=parseInt(v,10);return isNaN(v)?d:Math.max(a,Math.min(b,v));}
function colorIndex(v,d){v=parseInt(v,10);return isNaN(v)||v<0?d:(v&15);}
function frameCount(editor){try{return editor.graphic.getFrameCount();}catch(e){return editor.graphic.frames?editor.graphic.frames.length:0;}}
function getCfg(editor,n){
  try{
    if(window.RICO_TEST57_MAP_SCROLL&&window.RICO_TEST57_MAP_SCROLL.getConfig){
      return window.RICO_TEST57_MAP_SCROLL.getConfig(editor.graphic,n);
    }
    if(window.RICO_TEST56_MAP_SCROLL&&window.RICO_TEST56_MAP_SCROLL.getConfig){
      return window.RICO_TEST56_MAP_SCROLL.getConfig(editor.graphic,n);
    }
    if(window.RICO_TEST37_MAP_SCROLL&&window.RICO_TEST37_MAP_SCROLL.getConfig){
      return window.RICO_TEST37_MAP_SCROLL.getConfig(editor.graphic,n);
    }
    var f=editor.graphic.frames&&editor.graphic.frames[n];
    return (f&&f.ricoMapScrollV1)||{type:'',ticksPerStep:6,pixelsPerStep:1};
  }catch(e){return {type:'',ticksPerStep:6,pixelsPerStep:1};}
}
function getWindowCfg(editor,n){
  try{
    if(window.RICO_TEST75_WINDOW_DIMENSION&&window.RICO_TEST75_WINDOW_DIMENSION.getConfig)return window.RICO_TEST75_WINDOW_DIMENSION.getConfig(editor.graphic,n);
    if(window.RICO_TEST68_WINDOW_DIMENSION&&window.RICO_TEST68_WINDOW_DIMENSION.getConfig)return window.RICO_TEST68_WINDOW_DIMENSION.getConfig(editor.graphic,n);
    if(window.RICO_TEST67_WINDOW_DIMENSION&&window.RICO_TEST67_WINDOW_DIMENSION.getConfig)return window.RICO_TEST67_WINDOW_DIMENSION.getConfig(editor.graphic,n);
  }catch(e){}
  return{x:0,y:0,width:40,height:25};
}
function getScrollAreaCfg(editor,n){
  try{
    if(window.RICO_TEST75_WINDOW_DIMENSION&&window.RICO_TEST75_WINDOW_DIMENSION.getScrollArea)return window.RICO_TEST75_WINDOW_DIMENSION.getScrollArea(editor.graphic,n);
  }catch(e){}
  return{x:0,y:0,width:40,height:25};
}
function getTileSet(editor){
  try{
    var l=editor.layers.getSelectedLayerObject();
    if(l&&l.getType&&l.getType()==='grid'&&l.getTileSet)return l.getTileSet();
    return editor.tileSetManager.getCurrentTileSet();
  }catch(e){return null;}
}
function getBank2(ts){
  try{
    var r=ts.getDocRecord&&ts.getDocRecord();
    var d=r&&r.data&&r.data.ricoCharsetBank2;
    if(d&&d.tileData&&d.tileData.length>=256)return d.tileData;
  }catch(e){}
  return null;
}
function pixels(tile){return tile&&tile.data&&tile.data.length?tile.data[0]:null;}
function charsetBytes(data,fallback){
  var o=new Uint8Array(2048);
  for(var c=0;c<256;c++){
    var p=pixels(data&&data[c])||pixels(fallback&&fallback[c]);
    if(!p)continue;
    for(var y=0;y<8;y++){
      var b=0;
      for(var x=0;x<8;x++)if(p[y*8+x])b|=1<<(7-x);
      o[c*8+y]=b;
    }
  }
  return o;
}
function dominantColor(layer,frame){
  var h=[];for(var i=0;i<16;i++)h[i]=0;
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
    try{var c=layer.getCell({x:x,y:y,frame:frame}),fc=colorIndex(c&&c.fc,14);h[fc]++;}catch(e){}
  }
  var best=14,n=-1;for(var j=0;j<16;j++)if(h[j]>n){n=h[j];best=j;}
  return best;
}
function bytesLine(a){var s=[];for(var i=0;i<a.length;i++)s.push('$'+('0'+(a[i]&255).toString(16)).slice(-2));return '!byte '+s.join(',');}
function emitBytes(out,a){for(var i=0;i<a.length;i+=16)out.push(bytesLine(Array.prototype.slice.call(a,i,i+16)));}
function emitNumericTable(out,label,a){out.push(label);for(var i=0;i<a.length;i+=16)out.push(bytesLine(a.slice(i,i+16)));}
function screenData(layer,frame,offset){
  var out=new Uint8Array(1000),p=0;
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
    var t=0;
    try{var c=layer.getCell({x:x+(offset||0),y:y,frame:frame});t=parseInt(c&&c.t,10);if(isNaN(t)||t<0||t>255)t=0;}catch(e){t=0;}
    out[p++]=t&255;
  }
  return out;
}
// TEST129: export original per-cell C64 foreground color, not the most common one.
function colorData(layer,frame,offset){
  var out=new Uint8Array(1000),p=0;
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
    var color=14;
    try{var c=layer.getCell({x:x+(offset||0),y:y,frame:frame});color=colorIndex(c&&c.fc,14);}catch(e){}
    out[p++]=color;
  }
  return out;
}
// TEST140: A custom tileset can legitimately fill all 256 character indices.
// Reuse existing *truly empty* glyphs (in both banks), even if referenced on
// screen; never erase a glyph that is visible in the user's artwork.
// A one-frame cardinal SCROLL wraps existing artwork and NEVER exposes a new
// background cell, so it needs no dedicated blank code at all.
// TEST140: preserve TEST138's exact reservation when a free glyph exists.
// If all 256 codes are in use, a true blank glyph can still be reused safely.
// For a one-frame cardinal *wrap* no blank pixels are ever exposed: the
// staging buffer is not displayed, so no glyph must be sacrificed.
function chooseBlankChar(frames,bank1,bank2,animated,groupCodes){
  var used=new Uint8Array(256);
  for(var f=0;f<frames.length;f++)for(var i=0;i<frames[f].screen.length;i++)used[frames[f].screen[i]&255]=1;
  for(var a=0;a<animated.length;a++)used[animated[a].charCode&255]=1;
  // A Group Animate member is not a spare glyph even when not placed on screen.
  for(var gc=0;gc<(groupCodes||[]).length;gc++)used[groupCodes[gc]&255]=1;
  // Preserve the historical TEST138 path byte-for-byte for every project
  // that could already export: reserve the highest truly unused code.
  for(var c=255;c>=0;c--)if(!used[c]){
    for(var y=0;y<8;y++){bank1[c*8+y]=0;bank2[c*8+y]=0;}
    return c;
  }
  // All codes are occupied. An existing blank code needs no reservation
  // and can be used even if already drawn on screen (it is already empty).
  var animatedCode=new Uint8Array(256);
  for(var a=0;a<animated.length;a++)animatedCode[animated[a].charCode&255]=1;
  for(var gc=0;gc<(groupCodes||[]).length;gc++)animatedCode[groupCodes[gc]&255]=1;
  for(var n=255;n>=0;n--){
    if(animatedCode[n])continue;
    var isEmpty=true;
    for(var r=0;r<8;r++)if(bank1[n*8+r]!==0||bank2[n*8+r]!==0){isEmpty=false;break;}
    if(isEmpty)return n;
  }
  // One-frame cyclic UP/DOWN/LEFT/RIGHT does not display an exposed blank
  // or the temporary blank-stage screen. Use a placeholder unmodified.
  if(frames.length===1 && frames[0].typeCode>=1 && frames[0].typeCode<=4){
    return 255;
  }
  // TEST143: no Map Scroll and only Character Animation NORMAL: there is
  // no exposed blank area, so ALL 256 glyph codes can remain occupied.
  if(frames.length===1 && frames[0].typeCode===0){
    return 255;
  }
  // Ping Pong / Move In / Move Out with truly exposed background still
  // require at least one nonanimated glyph with zero bitmap in both banks.
  throw new Error('No hay codigo libre ni caracter vacio para el fondo expuesto. En Ping Pong/Move In/Out reserva un glyph vacio en BANK 1 y BANK 2 (sin animacion); para Scroll circular de 1 frame no hace falta.');
}
// TEST128: exact LVLLVL/JAMES character-animation metadata: getAnimatedType() and
// getTileProperties().ticksPerFrame. Each entry uses the stock player's
// [ticks, counter, character offset, animation type] semantics. No invented
// frames, inversion, diagnostic effects, or remapping of character numbers.
function collectNativeAnimations(ts, switchMode){
  var result=[], types={left:0,right:1,up:2,down:3,blink:4};
  if(!ts||typeof ts.getAnimatedType!=='function'||typeof ts.getTileProperties!=='function')return result;
  // TEST172: both banks have independent native animation settings. Read
  // actual BANK 1 and BANK 2 tile.props without changing the editor's
  // selected bank, frame, or preview. This path is ONLY used by Switch Bank;
  // all legacy projects keep the original collector below, byte for byte.
  if(switchMode){
    var rec=ts.getDocRecord&&ts.getDocRecord();
    var store=rec&&rec.data&&rec.data.ricoCharsetBank2;
    if(!store||!store.tileData||store.tileData.length<256)
      throw new Error('TEST172: Switch Bank necesita BANK 1 y BANK 2 disponibles.');
    for(var bank=1;bank<=2;bank++){
      var tiles=bank===1?ts.tileData:store.tileData;
      for(var code=0;code<256;code++){
        var props=tiles&&tiles[code]&&tiles[code].props||{},type=props.animated;
        if(type===false||type===null||typeof type==='undefined'||type==='')continue;
        // The C64 native bitmap engine supports left, right, up, down and
        // blink. Do not silently mis-export pingpong/frames as left motion.
        if(!Object.prototype.hasOwnProperty.call(types,type))
          throw new Error('TEST172: animacion individual '+type+' del BANK '+bank+
            ' no tiene rutina PRG nativa para Switch Bank.');
        result.push({charCode:code,ticks:clamp(props.ticksPerFrame,1,255,1),type:types[type],bank:bank});
      }
    }
    return result;
  }
  for(var c=0;c<256;c++){
    var t=ts.getAnimatedType(c);
    if(t===false||t===null||typeof t==='undefined'||t==='')continue;
    var props=ts.getTileProperties(c)||{};
    var ticks=clamp(props.ticksPerFrame,1,255,1);
    // The stock player maps unrecognized enabled types to horizontal-left.
    result.push({charCode:c,ticks:ticks,type:Object.prototype.hasOwnProperty.call(types,t)?types[t]:0});
  }
  return result;
}
// TEST155: Group Animate Scroll Up across TWO full columns of EIGHT tiles.
// A 16x64 px area uses one circular 64-row scroll. Animation tables in RAM
// duplicate each 64-row *column* just once, not 64 complete 128-byte frames.
// Other layouts/directions fail explicitly. No changes to the original exporter
// without Group Animate.
function readGroup155(ts,frames,nativeAnimations){
  var rec=ts && ts.getDocRecord && ts.getDocRecord();
  var store=rec && rec.data && rec.data.ricoGroupAnimationsV1;
  var groups=[];
  if(store){
    (store.bank1||[]).forEach(function(g){groups.push({bank:1,group:g});});
    (store.bank2||[]).forEach(function(g){groups.push({bank:2,group:g});});
  }
  if(!groups.length)return null;
  // TEST376: UP groups on one bank with equal height and tick clock can
  // be packed side-by-side: each source column wraps independently.
  if(groups.length>1){
    var first=groups[0],g0=first.group,total=0,all=[],ok=g0.type==='up';
    for(var n=0;n<groups.length&&ok;n++){
      var part=groups[n],gr=part.group,w=Number(gr.widthTiles),h=Number(gr.heightTiles);
      if(part.bank!==first.bank||gr.type!=='up'||h!==Number(g0.heightTiles)||
         Number(gr.ticksPerFrame)!==Number(g0.ticksPerFrame)||
         !Number.isInteger(w)||w<1||!Array.isArray(gr.cells)||gr.cells.length!==w*h){ok=false;break;}
      for(var j=0;j<gr.cells.length;j++){var cell=gr.cells[j];
        all.push({x:Number(cell.x)+total,y:Number(cell.y),tile:Number(cell.tile)});}
      total+=w;
    }
    if(!ok||total*Number(g0.heightTiles)>256)
      throw new Error('Group Animate: diferentes BANK/alturas/direcciones/velocidades necesitan clocks independientes. No se ha eliminado ningun grupo.');
    groups=[{bank:first.bank,group:{type:'up',widthTiles:total,
      heightTiles:Number(g0.heightTiles),ticksPerFrame:Number(g0.ticksPerFrame),cells:all}}];
  }
  var one=groups[0],g=one.group,bank=one.bank;
  // TEST375: allow Map Scroll screen animation alongside Group charset work.
  // Both use independent runtime IRQ routines. Do not suppress native animations.

  // TEST164: no arbitrary width, height or tick whitelist. The compact
  // runtime supports any rectangular UP group made of distinct C64 codes.
  var width=Number(g.widthTiles),height=Number(g.heightTiles);
  var ticks164=Number(g.ticksPerFrame);
  // TEST171 bank switch selects the charset pointer in $D018; unlike Scroll Up,
  // it never modifies any charset bytes. Group geometry is only UI metadata.
  if(g.type === 'switch-bank') {
    var switchTicks = Number(g.ticksPerFrame);
    if(!Number.isInteger(switchTicks) || switchTicks<1 || switchTicks>255)
      throw new Error('TEST171: ticks de cambio entre BANK 1 y BANK 2 deben ser 1..255.');
    return {bank:bank,switchBank:true,ticksPerFrame:switchTicks,ids:(g.cells||[]).map(function(c){return Number(c.tile);})};
  }
  // TEST379: existing TEST186/247 PRG group worker covers the remaining
  // cardinal, Ping Pong and Ondas directions. Legacy UP stays unchanged.
  if(g.type!=='up'){
    if(!/^(left|right|down|pingpong-(left|right|up|down)|ondas-(left|right|up|down))$/.test(g.type))
      throw new Error('Group Animate: '+g.type+' has no defined C64 movement.');
    if(!window.RICO_TEST247_STANDALONE||!window.RICO_TEST247_STANDALONE.readGroup||
       !window.RICO_TEST186_HORIZONTAL||!window.RICO_TEST186_HORIZONTAL.groupASM)
      throw new Error('Group Animate: direction worker has not loaded.');
    var parsed=window.RICO_TEST247_STANDALONE.readGroup(ts,{
      groups:[{bank:bank,g:g}],store:(rec&&rec.data)||{},config:store
    });
    return {bank:bank,external379:parsed,ids:Object.keys(parsed.codes).map(Number),originalType:g.type};
  }
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>256||width>256||height>32||!g.cells||g.cells.length!==width*height)
    throw new Error('TEST164: el grupo debe ser un rectangulo con hasta 256 caracteres distintos (sin huecos).');
  if(!Number.isInteger(ticks164)||ticks164<1||ticks164>255)
    throw new Error('TEST164: Ticks/Frame debe estar entre 1 y 255.');
  var codes=Array.from({length:width},function(){return []; }),occupied={},ids={};
  for(var i=0;i<g.cells.length;i++){
    var cell=g.cells[i],x=Number(cell.x),y=Number(cell.y),id=Number(cell.tile);
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=width||y<0||y>=height||!Number.isInteger(id)||id<0||id>255||ids[id]||occupied[x+','+y])
      throw new Error('TEST161: cada posicion requiere indice de caracter diferente.');
    ids[id]=true;occupied[x+','+y]=true;codes[x][y]=id;
  }
  for(var xx=0;xx<width;xx++)for(var yy=0;yy<height;yy++)if(typeof codes[xx][yy]==='undefined')
    throw new Error('TEST164: falta una posicion dentro del grupo '+width+'x'+height+'.');
  var bankTiles=bank===1?ts.tileData:(rec&&rec.data&&rec.data.ricoCharsetBank2&&rec.data.ricoCharsetBank2.tileData);
  if(!bankTiles)throw new Error('TEST155: no se encontro el banco de caracteres del grupo.');
  var protectedCells=Array.from({length:width},function(){return []; }),protect=store.animateEmptyCharacters!==true;
  for(var cx=0;cx<width;cx++)for(var cy=0;cy<height;cy++){
    var tile=bankTiles[codes[cx][cy]],pixels=tile&&tile.data&&tile.data[0];
    if(!pixels||pixels.length!==64)throw new Error('TEST155: faltan los pixeles originales de un caracter del grupo.');
    var empty=true;for(var pp=0;pp<64;pp++)if(pixels[pp]){empty=false;break;}
    protectedCells[cx][cy]=protect&&empty;
  }
  return {bank:bank,widthTiles:width,heightTiles:height,ticksPerFrame:ticks164,codes:codes,protectedCells:protectedCells,hasProtected:protectedCells.some(function(col){return col.some(Boolean);}),ids:Object.keys(ids).map(function(v){return Number(v);})};
}
function hasGroups155(ts){
  try{var r=ts.getDocRecord(),v=r&&r.data&&r.data.ricoGroupAnimationsV1;return !!(v&&((v.bank1&&v.bank1.length)||(v.bank2&&v.bank2.length)));}catch(e){return false;}
}

function packNativeECM(layer,frames,b1,b2,offsets,animations,group){
 if(animations.length||group)throw Error('ECM con Group/Character Animate requiere compositor integrado; no se exporta incorrectamente.');
 var used=new Uint8Array(256),codeMap=new Int16Array(256),assigned=new Uint8Array(64),cells=[];
 var i,f,x,y,cell,code,g,slot,pal,bg,screen;
 for(i=0;i<256;i++)codeMap[i]=-1;
 for(f=0;f<frames.length;f++){
   var frameCells=[];cells.push(frameCells);
   for(y=0;y<25;y++)for(x=0;x<40;x++){
     cell=layer.getCell({frame:f,x:x+offsets[f],y:y})||{};
     code=Number(cell.t);
     if(!Number.isInteger(code)||code<0||code>255)throw Error('ECM: glifo inválido F'+(f+1)+' '+code);
     if(layer.getScreenMode&&layer.getScreenMode()==='c64ecm')code&=63;
     used[code]=1;frameCells.push({cell:cell,code:code});
   }
 }
 var num=0;for(i=0;i<256;i++)if(used[i])num++;
 if(num>64)throw Error('ECM: '+num+' caracteres usados, máximo 64');
 for(i=0;i<64;i++)if(used[i]){codeMap[i]=i;assigned[i]=1;}
 for(i=64;i<256;i++)if(used[i]){for(g=0;g<64&&assigned[g];g++);if(g>=64)throw Error('ECM: glyph slots exhausted.');codeMap[i]=g;assigned[g]=1;}
 var out1=new Uint8Array(b1),out2=new Uint8Array(b2);
 for(i=0;i<256;i++)if(used[i]&&codeMap[i]!==i)for(y=0;y<8;y++){
   out1[8*codeMap[i]+y]=b1[8*i+y];out2[8*codeMap[i]+y]=b2[8*i+y];
 }
 var blank=-1;for(i=63;i>=0;i--)if(!assigned[i]){blank=i;break;}
 if(blank<0)for(i=0;i<64;i++){var empty=true;for(y=0;y<8;y++)if(out1[8*i+y]||out2[8*i+y])empty=false;if(empty){blank=i;break;}}
 if(blank<0)throw Error('ECM: no hay glifo vacío para transiciones de scroll.');
 for(y=0;y<8;y++){out1[blank*8+y]=0;out2[blank*8+y]=0;}
 for(f=0;f<frames.length;f++){
   bg=frames[f].bg;pal=[bg];screen=new Uint8Array(1000);
   for(i=0;i<1000;i++){
     cell=cells[f][i].cell;
     var raw=cell.bc,v=Number(raw);
     if(raw===undefined||raw===null||raw===false||!Number.isInteger(v)||v<0||v>15)v=bg;
     if(layer.getScreenMode&&layer.getScreenMode()==='c64ecm'&&Number(cell.t)>=64&&v>=0&&v<4&&layer.getC64ECMColor)v=Number(layer.getC64ECMColor(v,f));
     slot=pal.indexOf(v);
     if(slot<0){if(pal.length>=4)throw Error('ECM: frame '+(f+1)+' necesita más de 4 fondos.');slot=pal.length;pal.push(v);}
     screen[i]=(codeMap[cells[f][i].code]&63)|(slot<<6);
   }
   while(pal.length<4)pal.push(bg);
   frames[f].screen=screen;frames[f].ecmColors=pal;
 }
 for(i=1;i<4;i++){out1.set(out1.subarray(0,512),i*512);out2.set(out2.subarray(0,512),i*512);}
 return{bank1:out1,bank2:out2,blank:blank};
}

function collect(self,args){
  var ed=self.editor,fc=frameCount(ed),layer=ed.layers.getSelectedLayerObject(),ts=getTileSet(ed),frames=[],hasScroll=false,offsets=[];
  var wide=ed.graphic.getGridWidth()>40&&ed.graphic.getGridHeight()===25;
  var ecm=(layer.getScreenMode&&layer.getScreenMode()==='c64ecm')||(args&&args.mode==='extended');
  var b2=getBank2(ts),bank1=charsetBytes(ts.tileData,ts.tileData),bank2=b2?charsetBytes(b2,ts.tileData):bank1;
  // TEST172: choose bank-aware extraction only for an active switch group.
  // Keep all non-switch projects byte-identical to TEST171.
  var rec172=ts&&ts.getDocRecord&&ts.getDocRecord(), stored172=rec172&&rec172.data&&rec172.data.ricoGroupAnimationsV1;
  var switchMode172=!!(stored172&&[...(stored172.bank1||[]),...(stored172.bank2||[])].some(function(g){return g.type==='switch-bank';}));
  var nativeAnimations=collectNativeAnimations(ts,switchMode172);
  for(var i=0;i<fc;i++){
    var c=getCfg(ed,i),type=(c&&c.type)||'';
    if(typeof TYPE_CODE[type]==='undefined')throw new Error('TEST75 no reconoce '+type+'.');
    if(type)hasScroll=true;
    var duration=12;try{duration=ed.graphic.getFrameDuration(i);}catch(e){var f=ed.graphic.frames&&ed.graphic.frames[i];duration=f&&f.duration;}
    duration=clamp(duration,1,1024,12);
    var bg=0,br=0;try{bg=colorIndex(layer.getBackgroundColor(i),0);}catch(e){}
    try{br=colorIndex(layer.getBorderColor(i),bg);}catch(e){br=bg;}
    var bank=1;try{bank=parseInt(ed.graphic.frames[i].charsetBank,10)===2?2:1;}catch(e){}
    var win=getWindowCfg(ed,i),offset=wide?clamp(win&&win.x,0,ed.graphic.getGridWidth()-40,0):0;
    offsets.push(offset);
    var wx=wide?0:clamp(win&&win.x,0,39,0),wy=clamp(win&&win.y,0,24,0);
    var ww=clamp(win&&win.width,1,40-wx,40-wx),wh=clamp(win&&win.height,1,25-wy,25-wy);
    var area=getScrollAreaCfg(ed,i),ax=wide?0:clamp(area&&area.x,0,39,0),ay=clamp(area&&area.y,0,24,0);
    var aw=wide?40:clamp(area&&area.width,1,40-ax,40-ax),ah=clamp(area&&area.height,1,25-ay,25-ay);
    frames.push({
      type:type,typeCode:TYPE_CODE[type],duration:duration,
      ticks:clamp(c&&c.ticksPerStep,1,255,6),pixels:clamp(c&&c.pixelsPerStep,1,8,1),
      bg:bg,border:br,fg:dominantColor(layer,i),bank:bank,screen:screenData(layer,i,offset),colors:colorData(layer,i,offset),
      window:{x:wx,y:wy,width:ww,height:wh},
      scrollArea:{x:ax,y:ay,width:aw,height:ah}
    });
  }
  var group155=readGroup155(ts,frames,nativeAnimations);
  var group379=group155&&group155.external379||null;
  var blankChar;
  if(ecm){
    var converted=packNativeECM(layer,frames,bank1,bank2,offsets,nativeAnimations,group155||group379);
    bank1=converted.bank1;bank2=converted.bank2;blankChar=converted.blank;
  }else blankChar=chooseBlankChar(frames,bank1,bank2,nativeAnimations,group155?group155.ids:[]);
  if(group379)group155=null;
  return {editor:ed,layer:layer,tileSet:ts,frames:frames,bank1:bank1,bank2:bank2,hasScroll:hasScroll,blankChar:blankChar,nativeAnimations:nativeAnimations,group155:group155,group379:group379,ecm:ecm,sidRequested:!!(args&&(args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))};
}
function supports(self,args){
  var ed=self.editor;if(!ed)return false;
  var fc=frameCount(ed);if(fc<1||fc>MAX_FRAMES)return false;
  var l=ed.layers&&ed.layers.getSelectedLayerObject?ed.layers.getSelectedLayerObject():null;
  if(!l||!l.getType||l.getType()!=='grid')return false;
  var ts=getTileSet(ed);if(!ts||ts.getTileWidth()!=8||ts.getTileHeight()!=8)return false;
  var w=args&&args.gridWidth?parseInt(args.gridWidth,10):40,h=args&&args.gridHeight?parseInt(args.gridHeight,10):25;
  if(w!==40||h!==25){
 var valid=ed.graphic.getGridHeight()===25&&ed.graphic.getGridWidth()>40&&
  l.getScreenMode&&l.getScreenMode()==='c64ecm'&&
  ed.graphic.frames.every(function(f){var t=f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type||'';
   return !t||t==='up'||t==='down'||t==='pingpong-up'||t==='pingpong-down'||
    t==='move-up'||t==='move-down'||t==='movein-up'||t==='movein-down';});
 if(!valid)return false;
}
  var any=false,anyPing=false,anyMove=false;
  for(var i=0;i<fc;i++){var c=getCfg(ed,i),t=(c&&c.type)||'';if(t)any=true;if(t.indexOf('pingpong-')===0)anyPing=true;if(t.indexOf('move-')===0||t.indexOf('movein-')===0)anyMove=true;if(typeof TYPE_CODE[t]==='undefined')return false;}
  // TEST77: single-frame wrap scrolls must also use the modern Window + Scroll Area runtime.
  // TEST143: Character Animation NORMAL is valid WITHOUT Map Scroll.
  // Keep multi-frame no-scroll projects on their former exporter until tested.
  // Group Animate data is not inspected or changed here.
  return any || hasGroups155(ts) || (fc===1 && collectNativeAnimations(ts).length>0);
}
function buildSource(d,options){
  options=options||{};
  var f=d.frames,out=[];
  // Calling buildSource directly in tests may not provide hasScroll: derive
  // the runtime mode from frame metadata as an additional guard.
  var hasRealScroll=!!d.hasScroll||f.some(function(frame){return frame.typeCode!==0;});
  // TEST141: Native C64 character animation is a CPU IRQ job, not a VIC
  // hardware feature. Running 256 selected glyphs in both banks scans as many
  // as 512 records EVERY IRQ even when the 40x25 scene uses only a few.
  // Build the runtime workset from actual screen-code use, PER BANK across
  // ALL exported frames. Preserve editable tiles and their animation metadata.
  // Never skip a visible blinking glyph, even when its original pixels are zero.
  var usedBankMask=new Uint8Array(256);
  var switchNative172=!!(d.group155&&d.group155.switchBank);
  for(var vf=0;vf<f.length;vf++){
    // Both charsets are shown alternately, so both must keep animating.
    var screen=f[vf].screen, mask=switchNative172?3:((f[vf].bank===2)?2:1);
    for(var vi=0;vi<screen.length;vi++)usedBankMask[screen[vi]&255]|=mask;
  }
  var emittedAnimations=[], skippedEmptyRows=0;
  for(var ai=0;ai<d.nativeAnimations.length;ai++){
    var anim=d.nativeAnimations[ai],cc=anim.charCode&255, used=usedBankMask[cc];
    if(switchNative172 && anim.bank) used&=1<<(anim.bank-1);
    if(!used)continue;
    var bankMask=0;
    if(hasRealScroll){
      // TEST138 SCUMM scroll: preserve the entire previously approved workset.
      for(var bank=0;bank<2;bank++)if(used&(1<<bank)){
        var bytes=bank?d.bank2:d.bank1, visible=anim.type===4;
        for(var y=0;y<8&&!visible;y++)if(bytes[cc*8+y])visible=true;
        if(visible)bankMask|=1<<bank;
        else skippedEmptyRows++;
      }
    }else{
      // TEST147 no-scroll: a glyph is still animated even if its SHAPE
      // conceals the movement. Never classify it as inactive by pixels.
      // This also keeps 0..255 contiguous, so all can use the fast UP loop.
      bankMask=used;
    }
    if(bankMask)emittedAnimations.push({charCode:cc,ticks:anim.ticks,type:anim.type,runtimeBankMask:bankMask});
  }
  // TEST142: Fast horizontal/blink animation for contiguous glyphs that
  // share type AND tick interval within one bank. One shared counter is
  // equivalent to their initially identical independent counters.
  // TEST143: UP/DOWN can use direct 8x8 vertical loops, but ONLY in
  // no-Map-Scroll mode. Never alter the proven TEST138 gear path.
  // Only 8+ consecutive characters qualify; isolated/mixed entries stay in
  // the unmodified native animation path. Keep all editor metadata untouched.
  var animFastGroups=[], maskedAnimations=emittedAnimations.map(function(an){
    return Object.assign({},an);
  });
  for(var groupBank=0;groupBank<2;groupBank++){
    var bMask=1<<groupBank,byCode=new Array(256);
    for(var ji=0;ji<maskedAnimations.length;ji++){
      if(maskedAnimations[ji].runtimeBankMask&bMask)byCode[maskedAnimations[ji].charCode]=ji;
    }
    for(var gi=0;gi<256;){
      var index=byCode[gi];
      if(index===undefined){gi++;continue;}
      var candidate=maskedAnimations[index];
      if(candidate.type!==0&&candidate.type!==1&&candidate.type!==4 && !(!hasRealScroll&&(candidate.type===2||candidate.type===3))){gi++;continue;}
      var stop=gi+1;
      while(stop<256){
        var next=byCode[stop];
        if(next===undefined)break;
        var other=maskedAnimations[next];
        if(other.type!==candidate.type||other.ticks!==candidate.ticks)break;
        stop++;
      }
      if(!options.disableFastGroups && stop-gi>=8 && animFastGroups.length<3){
        animFastGroups.push({bank:groupBank+1,start:gi,count:stop-gi,ticks:candidate.ticks,type:candidate.type});
        for(var cg=gi;cg<stop;cg++)maskedAnimations[byCode[cg]].runtimeBankMask&=~bMask;
      }
      gi=stop;
    }
  }
  maskedAnimations=maskedAnimations.filter(function(an){return an.runtimeBankMask!==0;});
  var allAnimatedCodes=emittedAnimations.map(function(an){return an.charCode&255;});
  // Only emitted 6502 records are compacted. Group phases/counters are data
  // in code below $3000, so frame_color pointers still follow ONLY records.
  d=Object.assign({},d,{nativeAnimations:maskedAnimations,fastGroups:animFastGroups});
  var hasAnyAnim=(maskedAnimations.length>0||animFastGroups.length>0);
  // TEST164: only the exact legacy TEST155 2x8 1T and protected groups need immutable sources.
  if(d.group155 && !d.group155.switchBank && ((d.group155.widthTiles===2&&d.group155.heightTiles===8&&d.group155.ticksPerFrame===1)||d.group155.hasProtected)){
    var grp155=d.group155,buf155=(grp155.bank===2?d.bank2:d.bank1);
    grp155.columns=Array.from({length:grp155.widthTiles},function(){return []; });
    for(var cx155=0;cx155<grp155.widthTiles;cx155++)for(var cy155=0;cy155<grp155.heightTiles;cy155++){
      var code155=grp155.codes[cx155][cy155];
      for(var ry155=0;ry155<8;ry155++)grp155.columns[cx155].push(buf155[code155*8+ry155]);
    }
  }

  // TEST136: compile a single-pass color scan ONLY for the isolated 1T/1px
  // one-frame cardinal-scroll path. No added overhead in slower PASS modes.
  // TEST374: 1-frame still image, BANK 1, 33x25 rightward cyclic scroll.
  // Opt in only for the exact 8 pixels / 1 tick configuration, never other modes.
  var fastImage374=(f.length===1 && f[0].typeCode===4 && f[0].ticks===1 &&
    f[0].pixels===8 && f[0].bank===1 && f[0].window &&
    f[0].window.x===3 && f[0].window.y===0 && f[0].window.width===33 &&
    f[0].window.height===25 && f[0].scrollArea &&
    f[0].scrollArea.x===3 && f[0].scrollArea.y===0 &&
    f[0].scrollArea.width===33 && f[0].scrollArea.height===25 &&
    f[0].screen && f[0].screen.length===1000 &&
    f[0].colors && f[0].colors.length===1000 &&
    (!d.nativeAnimations||d.nativeAnimations.length===0));
  // Group scroll stays enabled but leaves the raster IRQ time for glyph work.
  var groupCells376=d.group155&&!d.group155.switchBank?
    d.group155.widthTiles*d.group155.heightTiles:0;
  var budget376=fastImage374?(groupCells376?
    Math.max(64,Math.min(112,144-Math.max(0,groupCells376-8)*4)):144):40;
  var fastColorOnePass=((f.length===1 && f[0].ticks===1 &&
    f[0].pixels===1 && f[0].typeCode>=1 && f[0].typeCode<=4) || fastImage374);
  // TEST426: Restore the *existing* direct Color RAM compositor, broadly for
  // normal one-frame C64 Standard/Text scrolls, all 16 cardinal/move/pingpong
  // types and 2..8 pixels per tick. The old sparse 40-color IRQ queue forces
  // several frame stalls on dense 40x25 artwork, regardless of direction.
  // Keep 1px fast-prefetch, ECM, multiframe, SID, Group, native animated
  // characters, and 2-bank effects on their previously tested paths.
  var sid426=window.RICO_TEST207_ORIGINAL_SID,
      sidState426=sid426&&sid426.getState&&sid426.getState(),
      sidActive426=!!(sidState426&&sidState426.enabled);
  var fastColor426=(d.editor && d.editor.graphic &&
    d.editor.graphic.getGridWidth && d.editor.graphic.getGridHeight &&
    d.editor.graphic.getGridWidth()===40 &&
    d.editor.graphic.getGridHeight()===25 &&
    f.length===1 && f[0].typeCode>=1 &&
    f[0].typeCode<=16 && f[0].pixels>=2 && f[0].pixels<=8 &&
    f[0].bank===1 && !d.ecm && !sidActive426 &&
    !d.sidRequested && d.layer && d.layer.getScreenMode &&
    (d.layer.getScreenMode()==='c64standard'||d.layer.getScreenMode()==='textmode') &&
    !d.group155 && !d.group379 && !d.nativeAnimations.length &&
    !d.fastGroups.length &&
    f[0].screen && f[0].colors && f[0].screen.length===1000 &&
    f[0].colors.length===1000);
  if(fastColor426){
    window.RICO_TEST426_SCROLL_ROUTE={engine:'TEST379 / direct Color RAM',
      effect:f[0].type, pixels:f[0].pixels,ticks:f[0].ticks,
      mode:d.layer.getScreenMode(),frames:1,color:'full-color 4-page copy',
      stage:'VERIFIED ASM / VICE pending'};
    if(window.console&&console.info)
      console.info('[RICO TEST426] direct Color RAM renderer:',window.RICO_TEST426_SCROLL_ROUTE);
  }
  if(fastImage374){
    window.RICO_TEST374_IMAGE_SCROLL.builds++;
    window.RICO_TEST374_IMAGE_SCROLL.last={frames:1,direction:'right',pixels:8,ticks:1,
      window:'3,0 33x25',scrollArea:'3,0 33x25',colorBudget:budget376,
      groupAnimate:!!d.group155,groupCells:groupCells376,
      colorScan:'one-pass',artworkPreserved:true};
  }
  // A uniformly tiled 40x25 screen with uniform color is periodic every 8px:
  // changing to the identical coarse screen would be an unnecessary CPU job.
  // This applies to the real 1000x-$00, cyan PRG, not to general artwork.
  var fr0=f[0],area0=fr0&&fr0.scrollArea||{};
  var uniformFastContent=fastColorOnePass && area0.x===0 && area0.y===0 && area0.width===40 && area0.height===25 &&
    fr0.screen && fr0.colors && fr0.screen.length===1000 && fr0.colors.length===1000 &&
    Array.prototype.every.call(fr0.screen,function(c){return c===fr0.screen[0];}) &&
    Array.prototype.every.call(fr0.colors,function(c){return c===fr0.colors[0];});
  var bg2Ecm=[],bg3Ecm=[],bg4Ecm=[];
  var durations=[],durationLo=[],durationHi=[],types=[],ticks=[],px=[],bgs=[],borders=[],fgs=[],banks=[],ptrlo=[],ptrhi=[],windowWs=[],windowHs=[],windowOffLo=[],windowOffHi=[],maxXLo=[],maxXHi=[],maxYLo=[],maxYHi=[],guardRows=[],d011bases=[],d016bases=[],d016HorizontalBases=[];
  for(var i=0;i<f.length;i++){
    durations.push(f[i].duration);durationLo.push(f[i].duration&255);durationHi.push((f[i].duration>>8)&255);types.push(f[i].typeCode);ticks.push(f[i].ticks);px.push(f[i].pixels);
    bgs.push(f[i].bg);borders.push(f[i].border);fgs.push(f[i].fg);banks.push(f[i].bank===2?0x0e:0x0c);
    if(d.ecm){bg2Ecm.push(f[i].ecmColors[1]);bg3Ecm.push(f[i].ecmColors[2]);bg4Ecm.push(f[i].ecmColors[3]);}
    var win=f[i].window||{x:0,y:0,width:40,height:25};
    var area=f[i].scrollArea||{x:0,y:0,width:40,height:25};
    var off=area.y*40+area.x,mx=area.width*8-1,my=area.height*8-1;
    // Legacy runtime variable names window_w/window_h now describe Scroll Area.
    windowWs.push(area.width);windowHs.push(area.height);windowOffLo.push(off&255);windowOffHi.push((off>>8)&255);
    maxXLo.push(mx&255);maxXHi.push((mx>>8)&255);maxYLo.push(my&255);maxYHi.push((my>>8)&255);
    // VIC visible geometry remains driven by Window.
    // Vertical scroll may keep all 40 columns. Horizontal fine scroll must use
    // CSEL=0 (38-column hardware window) so the hidden edge columns absorb the shift.
    guardRows.push((area.y+area.height)<25?1:0);
    // TEST167: In 25-row displays WITHOUT hardware Map Scroll, use the
    // VIC-II's native centered fine-Y phase 3 ($1B). The old base $18
    // (fine-Y = 0) exposes $3FFF idle-state graphics on the bottom lines.
    // Preserve $18 for real hardware Y-scroll and 24-row legacy geometry.
    // Never overwrite $3FFF: it is also byte 7 of glyph $FF in BANK 2.
    d011bases.push((win.height<=24?0x10:(f[i].typeCode===0?0x1b:0x18))|(d.ecm?0x40:0));
    d016bases.push(win.width<=38?0x00:0x08);
    d016HorizontalBases.push(0x00);
    var a=0x4000+i*1000;ptrlo.push(a&255);ptrhi.push((a>>8)&255);
  }
  out.push('; RICO TEST76 - WINDOW + SCROLL AREA GUARD-CELL MAP SCROLL runtime');
  out.push('; 40x25 editable Screen; Window controls visible geometry; Scroll Area controls the moving rectangle.');
  out.push('; Single-frame duration rollover preserves scroll state; duration is 16-bit up to 1024 in UI.');
  out.push('*=$0801');
  out.push('!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00 ; 10 SYS8192');
  out.push('*=$2000');
  out.push('current_frame=$02');
  out.push('frame_remaining=$03');
  out.push('frame_remaining_hi=$12');
  out.push('step_counter=$04');
  out.push('ticks_per_step=$05');
  out.push('pixels_per_step=$06');
  out.push('scroll_type=$07');
  out.push('fine_pos=$08');
  out.push('pixel_count=$09');
  out.push('src_lo=$0a');
  out.push('src_hi=$0b');
  out.push('dst_lo=$0c');
  out.push('dst_hi=$0d');
  out.push('tmp_byte=$0e');
  out.push('front_hi=$0f');
  out.push('back_hi=$10');
  out.push('charset_bits=$11');
  out.push('ping_pos_lo=$13');
  out.push('ping_pos_hi=$14');
  out.push('ping_reverse=$15');
  out.push('ping_char=$16');
  out.push('copy_count=$17');
  out.push('blank_char=$18');
  out.push('prep_request=$19');
  out.push('prep_ready=$1a');
  out.push('prep_kind=$1b');
  out.push('prep_target_fine=$1c');
  out.push('deferred_pixels=$1d');
  out.push('transition_request=$1e');
  out.push('transition_ready=$1f');
  out.push('main_busy=$20');
  out.push('active_fg=$21');
  out.push('pending_fg=$22');
  out.push('transition_blank=$23');
  out.push('window_w=$24');
  out.push('window_h=$25');
  out.push('window_off_lo=$26');
  out.push('window_off_hi=$27');
  out.push('window_max_x_lo=$28');
  out.push('window_max_x_hi=$29');
  out.push('window_max_y_lo=$2a');
  out.push('window_max_y_hi=$2b');
  out.push('window_guard_row=$2c');
  // TEST128: independent scratch bytes, do not overlap TEST77 scroll state ($02..$2c).
  out.push('anim_ptr_lo=$30');
  out.push('anim_ptr_hi=$31');
  out.push('anim_dest_lo=$32');
  out.push('anim_dest_hi=$33');
  out.push('anim_temp=$34');
  out.push('color_mode=$35');
  out.push('color_saved_front=$36');
  out.push('color_saved_back=$37');
  out.push('color_saved_blank=$38');
  // TEST131-132: sparse packed color writes, staged off-screen at $1800..$1fcf.
  out.push('patch_ptr_lo=$39');
  out.push('patch_ptr_hi=$3a');
  out.push('patch_src_lo=$3b');
  out.push('patch_src_hi=$3c');
  out.push('patch_count_lo=$3d');
  out.push('patch_count_hi=$3e');
  out.push('patch_dst_lo=$3f');
  out.push('patch_dst_hi=$40');
  // TEST132: bounded color commits (up to 40 cells per IRQ), never a full IRQ copy.
  out.push('patch_pending=$41');
  out.push('patch_budget=$42');
  // TEST133: prioritize patches of nonblank cells before blank cell colors.
  out.push('patch_chars_lo=$43');
  out.push('patch_chars_hi=$44');
  out.push('patch_phase=$45');
  // TEST135: single-frame, 1 tick/pixel, cardinals only. Keep old paths for other modes.
  out.push('fast_prefetch=$46');
  // TEST138: the gear is active only for fast 1T scroll with animated glyphs.
  // Preserve the prior assembly byte for byte in every other mode.
  var gearCoupled=fastColorOnePass && hasAnyAnim && !switchNative172; // TEST175: do not gate dual-bank native clocks on map pixels
  var asyncNative176=switchNative172 && d.nativeAnimations.length>0;
  if(gearCoupled){
    out.push('gear_previous_fine=$47');
    out.push('gear_advanced_count=$48');
    out.push('gear_wait_count=$49');
  }
  out.push('');
  out.push('start');
  out.push(' sei');
  out.push(' lda #$35');
  out.push(' sta $01');
  out.push(' lda $dd00');
  out.push(' ora #$03');
  out.push(' sta $dd00');
  out.push(' lda #$7f');
  out.push(' sta $dc0d');
  out.push(' sta $dd0d');
  out.push(' lda $dc0d');
  out.push(' lda $dd0d');
  out.push(' lda #$'+('0'+(d.blankChar&255).toString(16)).slice(-2));
  out.push(' sta blank_char');
  out.push(' jsr fill_blank_stage');
  out.push(' lda #$00');
  out.push(' sta prep_request');
  out.push(' sta prep_ready');
  out.push(' sta prep_kind');
  out.push(' sta prep_target_fine');
  out.push(' sta deferred_pixels');
  out.push(' sta transition_request');
  out.push(' sta transition_ready');
  out.push(' sta main_busy');
  out.push(' sta transition_blank');
  out.push(' sta current_frame');
  out.push(' sta color_mode');
  out.push(' sta patch_pending');
  if(d.group155 && !d.group155.switchBank){
    // TEST163 C64 monitor: $C000/$C001 = IRQ events, $C002/$C003 = steps, $C004 = pixel phase (2 px per step for 32+ glyphs).
    for(var diag162=0;diag162<5;diag162++) out.push(' sta $'+hex(0xC000+diag162,4));
  }
  if(gearCoupled){
    out.push(' sta gear_previous_fine');
    out.push(' sta gear_advanced_count');
    out.push(' sta gear_wait_count');
  }
  out.push(' jsr load_frame');
  out.push(' lda #$01');
  out.push(' sta $d01a');
  out.push(' lda #$fa');
  out.push(' sta $d012');
  out.push(' lda #<irq');
  out.push(' sta $fffe');
  out.push(' lda #>irq');
  out.push(' sta $ffff');
  out.push(' cli');
  out.push('main_loop');
  // No new frame or scroll staging until color RAM has finished applying.
  out.push(' lda patch_pending');
  out.push(' bne main_loop');
  out.push(' lda transition_request');
  out.push(' beq main_check_prep');
  out.push(' lda transition_ready');
  out.push(asyncNative176?' bne main176_background':' bne main_loop');
  out.push(' lda #$01');
  out.push(' sta main_busy');
  out.push(' jsr load_frame_hidden');
  out.push(' lda #$00');
  out.push(' sta main_busy');
  out.push(' lda #$01');
  out.push(' sta transition_ready');
  out.push(' jmp main_loop');
  out.push('main_check_prep');
  // Protect the precomputed patch list until the prior step has drained.
  out.push(' lda patch_pending');
  out.push(' bne main_loop');
  out.push(' lda prep_request');
  out.push(asyncNative176?' beq main176_background':' beq main_loop');
  out.push(' lda prep_ready');
  out.push(asyncNative176?' bne main176_background':' bne main_loop');
  out.push(' lda #$01');
  out.push(' sta main_busy');
  out.push(' jsr prepare_requested');
  out.push(' jsr prepare_colors_requested');
  if(!fastColor426)out.push(' jsr build_sparse_colors');
  out.push(' lda #$00');
  out.push(' sta main_busy');
  out.push(' lda #$01');
  out.push(' sta prep_ready');
  out.push(' jmp main_loop');
  if(asyncNative176){
    out.push('main176_background');
    out.push(' lda anim176_pending');
    out.push(' beq main_loop');
    out.push(' jsr animate_chars_native');
    out.push(' jmp main_loop');
  }
  out.push('');
  out.push('irq');
  out.push(' pha');
  out.push(' txa');
  out.push(' pha');
  out.push(' tya');
  out.push(' pha');
  out.push(' lda #$01');
  out.push(' sta $d019');
  if(d.group155 && !d.group155.switchBank){
    out.push(' inc $c000');
    out.push(' bne group162_irq_no_carry');
    out.push(' inc $c001');
    out.push('group162_irq_no_carry');
  }
  if(gearCoupled){
    // Save map position at start of this IRQ. The glyph must only count
    // a tick after the map actually advances a pixel, including busy IRQs.
    out.push(' lda fine_pos');
    out.push(' sta gear_previous_fine');
  } else if(hasAnyAnim){
    if(d.fastGroups.length)out.push(' jsr animate_chars_fast_groups');
    if(d.nativeAnimations.length&&!asyncNative176)out.push(' jsr animate_chars_native');
  }
  // TEST155: group update once per PAL raster IRQ, independent of Map Scroll.
  if(d.group155 && !d.group155.switchBank){
    out.push(' jsr group155_tick');
    out.push(' inc $c002');
    out.push(' bne group162_group_no_carry');
    out.push(' inc $c003');
    out.push('group162_group_no_carry');
    out.push(' inc $c004');
    // TEST163: $C004 reports pixel phase, not just the number of IRQ updates.
    if(d.group155.widthTiles>2)out.push(' inc $c004');
    out.push(' lda $c004');
    out.push(' and #$3f');
    out.push(' sta $c004');
  }
  // TEST171: O(1) hardware bank flip, no charset RAM rewrites.
  // This is a screen-wide VIC-II effect; $D018 screen pointer bits are preserved.
  if(d.group155 && d.group155.switchBank) out.push(' jsr bank171_tick');
  // Remaining color updates are spread over subsequent raster IRQs.
  out.push(' lda patch_pending');
  out.push(' beq irq_color_idle');
  out.push(' jsr commit_sparse_colors');
  out.push('irq_color_idle');
  out.push(' lda main_busy');
  out.push(' beq irq_normal_tick');
  out.push(' lda fast_prefetch');
  out.push(' beq irq_skip_tick');
  out.push(' jsr fast_busy_fine_tick');
  out.push(' jmp irq_skip_tick');
  out.push('irq_normal_tick');
  out.push(' jsr frame_tick');
  out.push('irq_skip_tick');
  if(asyncNative176){
    out.push(' lda anim176_pending');
    out.push(' cmp #$ff');
    out.push(' beq anim176_pending_full');
    out.push(' inc anim176_pending');
    out.push('anim176_pending_full');
  }
  if(gearCoupled){
    out.push(' lda fine_pos');
    out.push(' cmp gear_previous_fine');
    out.push(' beq irq_gear_map_wait');
    // Native animation counters (1..255) now count accepted map pixels;
    // the type, direction, and ticks chosen in the editor are unchanged.
    out.push(' inc gear_advanced_count');
    if(d.fastGroups.length)out.push(' jsr animate_chars_fast_groups');
    if(d.nativeAnimations.length)out.push(' jsr animate_chars_native');
    out.push(' jmp irq_gear_done');
    out.push('irq_gear_map_wait');
    out.push(' inc gear_wait_count');
    out.push('irq_gear_done');
  }
  out.push(' pla');
  out.push(' tay');
  out.push(' pla');
  out.push(' tax');
  out.push(' pla');
  out.push(' rti');
  out.push('');
  // TEST171: $3000/$3800 charset selection (bank bits $0c/$0e).
  // IRQ runs once per PAL frame; the first switch happens after exactly N ticks.
  if(d.group155 && d.group155.switchBank){
    out.push('bank171_tick');
    out.push(' dec bank171_counter');
    out.push(' bne bank171_done');
    out.push(' lda #$'+hex(d.group155.ticksPerFrame));
    out.push(' sta bank171_counter');
    out.push(' lda charset_bits');
    out.push(' eor #$02');
    out.push(' sta charset_bits');
    out.push(' jsr update_d018');
    out.push('bank171_done');
    out.push(' rts');
    out.push('bank171_counter');
    out.push('!byte $'+hex(d.group155.ticksPerFrame));
    if(asyncNative176){
      out.push('anim176_pending'); out.push('!byte $00');
      out.push('anim176_active'); out.push('!byte $00');
    }
    out.push('');
  }
  // TEST142: one countdown per contiguous run; direct absolute indexed
  // charset bytes. The loop always rotates a byte identically to the stock
  // code, but avoids the 5-byte record dispatcher and per-row indirection.
  if(d.fastGroups.length){
    out.push('animate_chars_fast_groups');
    for(var qg=0;qg<d.fastGroups.length;qg++)out.push(' jsr fast_group_tick_'+qg);
    out.push(' rts');
    out.push('');
    for(var qg=0;qg<d.fastGroups.length;qg++){
      var gr=d.fastGroups[qg],base=(gr.bank===2?0x3800:0x3000)+gr.start*8;
      var total=gr.count*8;
      out.push('fast_group_tick_'+qg);
      out.push(' dec fast_group_counter_'+qg);
      // TEST147: a 240+ char group may exceed the 6502 relative-branch range.
      if(hasRealScroll){
        out.push(' bne fast_group_done_'+qg); // unchanged TEST138 code
      }else{
        // TEST147: compact early return, avoids long relative jumps.
        out.push(' beq fast_group_run_'+qg);
        out.push(' rts');
        out.push('fast_group_run_'+qg);
      }
      out.push(' lda #$'+hex(gr.ticks));
      out.push(' sta fast_group_counter_'+qg);
      for(var chOff=0,piece=0;chOff<total;piece++){
        // TEST143: vertical groups advance in CHAR strides of eight bytes;
        // each source row stays inside the original glyph's 8x8 tile.
        // Limit a chunk to 32 chars: X wraps after 256 bytes, no extra RAM.
        var vertical=(gr.type===2||gr.type===3);
        var count=Math.min(256,total-chOff),addr=base+chOff;
        out.push(' ldx #$00');
        out.push('fast_group_loop_'+qg+'_'+piece);
        if(vertical){
          out.push(' lda $'+hex(addr+(gr.type===2?0:7),4)+',x');
          out.push(' sta anim_temp');
          if(gr.type===2){
            for(var row=0;row<7;row++){
              out.push(' lda $'+hex(addr+row+1,4)+',x');
              out.push(' sta $'+hex(addr+row,4)+',x');
            }
            out.push(' lda anim_temp');
            out.push(' sta $'+hex(addr+7,4)+',x');
          }else{
            for(var row=7;row>=1;row--){
              out.push(' lda $'+hex(addr+row-1,4)+',x');
              out.push(' sta $'+hex(addr+row,4)+',x');
            }
            out.push(' lda anim_temp');
            out.push(' sta $'+hex(addr,4)+',x');
          }
          out.push(' txa');
          out.push(' clc');
          out.push(' adc #$08');
          out.push(' tax');
          if(count!==256)out.push(' cpx #$'+hex(count));
          out.push(' bne fast_group_loop_'+qg+'_'+piece);
          chOff+=count;
          continue;
        }
        out.push(' lda $'+hex(addr,4)+',x');
        if(gr.type===0){
          // (a << 1) | (a >> 7): ASL carry is the original high bit.
          out.push(' asl');
          out.push(' adc #$00');
        }else if(gr.type===1){
          // (a >> 1) | ((a & 1) << 7): LSR carry is original low bit.
          out.push(' lsr');
          out.push(' bcc fast_group_no_hi_'+qg+'_'+piece);
          out.push(' ora #$80');
          out.push('fast_group_no_hi_'+qg+'_'+piece);
        }else{
          out.push(' eor #$ff');
        }
        out.push(' sta $'+hex(addr,4)+',x');
        out.push(' inx');
        if(count!==256)out.push(' cpx #$'+hex(count));
        out.push(' bne fast_group_loop_'+qg+'_'+piece);
        chOff+=count;
      }
      out.push('fast_group_done_'+qg);
      out.push(' rts');
      out.push('fast_group_counter_'+qg);
      out.push('!byte $'+hex(gr.ticks));
      out.push('');
    }
  }
  // TEST164: all other rectangular UP groups use the compact one-charset engine.
  // The exact TEST155 2x8/1T legacy path remains byte-for-byte unchanged.
  if(d.group155 && !d.group155.switchBank && !(d.group155.widthTiles===2 && d.group155.heightTiles===8 && d.group155.ticksPerFrame===1)){
    out.push('group155_tick');
    // TEST164: positive speed values >1 count PAL IRQs; 1T is the old fast path.
    if(d.group155.ticksPerFrame>1){
      out.push(' dec group164_tick_counter');
      out.push(' beq group164_do_step');
      out.push(' rts');
      out.push('group164_do_step');
      out.push(' lda #$'+hex(d.group155.ticksPerFrame));
      out.push(' sta group164_tick_counter');
    }
    if(d.group155.hasProtected){
      // TEST164: phase 0,2,4... modulo the actual height in scanlines.
      var lines164=d.group155.heightTiles*8;
      out.push(' inc group161_phase');
      out.push(' inc group161_phase');
      if(lines164!==256){
        if((lines164&(lines164-1))===0){
          out.push(' lda group161_phase');
          out.push(' and #$'+hex(lines164-1));
          out.push(' sta group161_phase');
        }else{
          out.push(' lda group161_phase');
          out.push(' cmp #$'+hex(lines164));
          out.push(' bne group164_phase_done');
          out.push(' lda #$00');
          out.push(' sta group161_phase');
          out.push('group164_phase_done');
        }
      }
    }
    out.push(' jmp group161_tick_external');
    if(d.group155.ticksPerFrame>1){out.push('group164_tick_counter');out.push('!byte $'+hex(d.group155.ticksPerFrame));}
    if(d.group155.hasProtected){out.push('group161_phase');out.push('!byte $00');}
    out.push('');
  }
  // TEST155: dynamic scroll UP across both 8-character columns (16x64 pixels).
  // Y holds the current 0..63 phase. Two duplicated 64-byte source columns
  // allow absolute-indexed loads with NO per-row modulo calculations.
  if(d.group155 && !d.group155.switchBank && d.group155.widthTiles===2 && d.group155.heightTiles===8 && d.group155.ticksPerFrame===1){
    var gg155=d.group155,bb155=(gg155.bank===2?0x3800:0x3000);
    out.push('group155_tick');
    out.push(' inc group155_phase');
    out.push(' lda group155_phase');
    out.push(' and #$3f');
    out.push(' sta group155_phase');
    out.push(' tay');
    for(var cx155=0;cx155<2;cx155++)for(var cy155=0;cy155<8;cy155++){
      if(gg155.protectedCells[cx155][cy155])continue;
      var code155=gg155.codes[cx155][cy155],dst155=bb155+code155*8;
      // Reuse the original 64-byte source doubled to 128 bytes. Load 8
      // adjacent bytes via Y while writing the destination tile via X.
      // Source offset (phase 0..63)+(row*8 0..56)+7 <=126; no overflow.
      out.push(' lda group155_phase');
      if(cy155){out.push(' clc');out.push(' adc #$'+hex(cy155*8));}
      out.push(' tay');
      out.push(' ldx #$00');
      out.push('group155_loop_'+cx155+'_'+cy155);
      out.push(' lda group155_col'+cx155+'_source,y');
      out.push(' sta $'+hex(dst155,4)+',x');
      out.push(' iny');
      out.push(' inx');
      out.push(' cpx #$08');
      out.push(' bne group155_loop_'+cx155+'_'+cy155);
    }
    out.push(' rts');
    out.push('group155_phase');out.push('!byte $00');out.push('');
  }
  // TEST128: native LVLLVL / JAMES character animation, executed once per IRQ,
  // independently from TEST77's frame_tick and main_busy. No changes to scroll.
  // Stock semantics: decrement tick counter, then rotate glyph bitmap left/right,
  // move rows up/down, or complement bytes for blink. Both banks keep ticking
  // in parallel so changing charset bank doesn't reset animation phase.
  if(d.nativeAnimations.length){
    out.push('animate_chars_native');
    if(asyncNative176){
      out.push(' lda anim176_active');
      out.push(' bne anim_char_start');
    }
    out.push(' lda #<animated_chars_native_table');
    out.push(' sta anim_ptr_lo');
    out.push(' lda #>animated_chars_native_table');
    out.push(' sta anim_ptr_hi');
    if(asyncNative176){
      out.push(' lda #$01');
      out.push(' sta anim176_active');
    }
    out.push('anim_char_start');
    out.push(' ldy #$00');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' beq animate_chars_native_done');
    out.push(' ldy #$01');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' sec');
    out.push(' sbc #$01');
    out.push(' sta (anim_ptr_lo),y');
    out.push(' bne next_anim_char');
    out.push(' ldy #$00');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' iny');
    out.push(' sta (anim_ptr_lo),y');
    out.push(' iny');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' sta anim_dest_lo');
    out.push(' iny');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' sta anim_dest_hi');
    out.push(' iny');
    out.push(' lda (anim_ptr_lo),y');
    out.push(' cmp #$00');
    out.push(' bne anim_type_1');
    out.push(' jsr scroll_char_left_native');
    out.push(' jmp next_anim_char');
    out.push('anim_type_1');
    out.push(' cmp #$01');
    out.push(' bne anim_type_2');
    out.push(' jsr scroll_char_right_native');
    out.push(' jmp next_anim_char');
    out.push('anim_type_2');
    out.push(' cmp #$02');
    out.push(' bne anim_type_3');
    out.push(' jsr scroll_char_up_native');
    out.push(' jmp next_anim_char');
    out.push('anim_type_3');
    out.push(' cmp #$03');
    out.push(' bne anim_type_4');
    out.push(' jsr scroll_char_down_native');
    out.push(' jmp next_anim_char');
    out.push('anim_type_4');
    out.push(' jsr blink_char_native');
    out.push('next_anim_char');
    out.push(' clc');
    out.push(' lda anim_ptr_lo');
    out.push(' adc #$05');
    out.push(' sta anim_ptr_lo');
    out.push(' lda anim_ptr_hi');
    out.push(' adc #$00');
    out.push(' sta anim_ptr_hi');
    out.push(asyncNative176?' rts':' jmp anim_char_start');
    out.push('animate_chars_native_done');
    if(asyncNative176){
      out.push(' dec anim176_pending');
      out.push(' lda #$00');
      out.push(' sta anim176_active');
    }
    out.push(' rts');
    out.push('');
    out.push('blink_char_native');
    out.push(' ldy #$07');
    out.push('blink_char_loop');
    out.push(' lda (anim_dest_lo),y');
    out.push(' eor #$ff');
    out.push(' sta (anim_dest_lo),y');
    out.push(' dey');
    out.push(' bpl blink_char_loop');
    out.push(' rts');
    out.push('');
    out.push('scroll_char_left_native');
    out.push(' ldy #$07');
    out.push('scroll_char_left_loop');
    out.push(' lda (anim_dest_lo),y');
    out.push(' asl');
    out.push(' lda (anim_dest_lo),y');
    out.push(' rol');
    out.push(' sta (anim_dest_lo),y');
    out.push(' dey');
    out.push(' bpl scroll_char_left_loop');
    out.push(' rts');
    out.push('');
    out.push('scroll_char_right_native');
    out.push(' ldy #$07');
    out.push('scroll_char_right_loop');
    out.push(' lda (anim_dest_lo),y');
    out.push(' lsr');
    out.push(' lda (anim_dest_lo),y');
    out.push(' ror');
    out.push(' sta (anim_dest_lo),y');
    out.push(' dey');
    out.push(' bpl scroll_char_right_loop');
    out.push(' rts');
    out.push('');
    out.push('scroll_char_up_native');
    out.push(' ldy #$00');
    out.push(' lda (anim_dest_lo),y');
    out.push(' sta anim_temp');
    out.push(' ldx #$07');
    out.push('scroll_char_up_loop');
    out.push(' iny');
    out.push(' lda (anim_dest_lo),y');
    out.push(' dey');
    out.push(' sta (anim_dest_lo),y');
    out.push(' iny');
    out.push(' dex');
    out.push(' bne scroll_char_up_loop');
    out.push(' lda anim_temp');
    out.push(' sta (anim_dest_lo),y');
    out.push(' rts');
    out.push('');
    out.push('scroll_char_down_native');
    out.push(' ldy #$07');
    out.push(' lda (anim_dest_lo),y');
    out.push(' sta anim_temp');
    out.push(' ldx #$07');
    out.push('scroll_char_down_loop');
    out.push(' dey');
    out.push(' lda (anim_dest_lo),y');
    out.push(' iny');
    out.push(' sta (anim_dest_lo),y');
    out.push(' dey');
    out.push(' dex');
    out.push(' bne scroll_char_down_loop');
    out.push(' lda anim_temp');
    out.push(' sta (anim_dest_lo),y');
    out.push(' rts');
    out.push('');
  }
  // TEST135: busy IRQ may advance ONLY the VIC's fine-scroll bits; it cannot
  // use step_dispatch or apply_scroll_regs (both share tmp_byte with main).
  // No new coarse-buffer request / pointer modification during preparation.
  // TEST138: On an entirely periodic 8x8 uniform map there is no reason to
  // build and swap an IDENTICAL coarse screen. Wrap fine bits every 8 ticks,
  // with no buffer wait. The gear still uses actual fine_pos progress.
  if(uniformFastContent){
    out.push('uniform_fast_step');
    out.push(' lda scroll_type');
    out.push(' cmp #$01');
    out.push(' beq uniform_fast_dec');
    out.push(' cmp #$03');
    out.push(' beq uniform_fast_dec');
    out.push(' inc fine_pos');
    out.push(' jmp uniform_fast_mask');
    out.push('uniform_fast_dec');
    out.push(' dec fine_pos');
    out.push('uniform_fast_mask');
    out.push(' lda fine_pos');
    out.push(' and #$07');
    out.push(' sta fine_pos');
    out.push(' jmp apply_scroll_regs');
    out.push('');
  }
  out.push('fast_busy_fine_tick');
  out.push(' dec step_counter');
  out.push(' bne fast_busy_done');
  out.push(' lda ticks_per_step');
  out.push(' sta step_counter');
  out.push(' lda prep_request');
  out.push(' beq fast_busy_done');
  out.push(' lda prep_target_fine');
  out.push(' eor #$07');
  out.push(' cmp fine_pos');
  out.push(' beq fast_busy_done');
  out.push(' lda scroll_type');
  out.push(' cmp #$01');
  out.push(' beq fast_busy_dec_vertical');
  out.push(' cmp #$03');
  out.push(' beq fast_busy_dec_horizontal');
  out.push(' cmp #$02');
  out.push(' beq fast_busy_inc_vertical');
  out.push(' inc fine_pos');
  out.push(' jmp fast_busy_horizontal');
  out.push('fast_busy_dec_horizontal');
  out.push(' dec fine_pos');
  out.push(' jmp fast_busy_horizontal');
  out.push('fast_busy_inc_vertical');
  out.push(' inc fine_pos');
  out.push(' jmp fast_busy_vertical');
  out.push('fast_busy_dec_vertical');
  out.push(' dec fine_pos');
  out.push('fast_busy_vertical');
  out.push(' ldx current_frame');
  out.push(' lda fine_pos');
  out.push(' and #$07');
  out.push(' ora d011_base_table,x');
  out.push(' sta $d011');
  out.push(' rts');
  out.push('fast_busy_horizontal');
  out.push(' ldx current_frame');
  out.push(' lda fine_pos');
  out.push(' and #$07');
  out.push(' ora d016_horizontal_base_table,x');
  out.push(' sta $d016');
  out.push('fast_busy_done');
  out.push(' rts');
  out.push('');
  out.push('frame_tick');
  out.push(' lda transition_request');
  out.push(' beq frame_tick_timer');
  out.push(' lda transition_ready');
  if(hasRealScroll){
    out.push(' beq frame_tick_done'); // byte-identical TEST138 path
  } else {
    // TEST147: avoid relative-branch overflow in the grouped no-scroll player.
    out.push(' bne frame_tick_commit_147');
    out.push(' jmp frame_tick_done');
    out.push('frame_tick_commit_147');
  }
  out.push(' jsr commit_hidden_frame');
  out.push(' rts');
  out.push('frame_tick_timer');
  // TEST382: single-frame Map Scroll is a continuous raster effect.
  // Frame Duration is only a frame-change clock, and must not gate its
  // animation or inject long pauses. Keep multi-frame scheduling intact.
  if(f.length===1 && hasRealScroll)out.push(' jmp frame_tick_scroll');
  out.push(' lda frame_remaining');
  out.push(' bne frame_tick_dec_low');
  out.push(' lda frame_remaining_hi');
  out.push(' beq frame_tick_next');
  out.push(' dec frame_remaining_hi');
  out.push('frame_tick_dec_low');
  out.push(' dec frame_remaining');
  out.push(' lda frame_remaining');
  out.push(' ora frame_remaining_hi');
  out.push(' bne frame_tick_prep');
  out.push('frame_tick_next');
  if(f.length===1){
    out.push(' ldx #$00');
    out.push(' lda duration_lo_table,x');
    out.push(' sta frame_remaining');
    out.push(' lda duration_hi_table,x');
    out.push(' sta frame_remaining_hi');
    // TEST380: a one-frame Map Scroll is continuous regardless of Frame
    // Duration, Ticks/Step or Pixels/Step. Previously only the 1T/1px
    // fast path reached frame_tick_scroll after duration rollover; all
    // other vertical/horizontal paths returned early and appeared frozen.
    // No-scroll one-frame animations keep their prior IRQ scheduling.
    if(hasRealScroll){
      out.push(' jmp frame_tick_scroll');
    } else {
      out.push(' rts');
    }
  } else {
    out.push(' jsr request_next_frame');
    out.push(' rts');
  }
  out.push('frame_tick_prep');
  out.push('frame_tick_scroll');
  out.push(' lda scroll_type');
  out.push(' beq frame_tick_done');
  out.push(' dec step_counter');
  out.push(' bne frame_tick_done');
  if(uniformFastContent){
    out.push(' lda ticks_per_step');
    out.push(' sta step_counter');
    out.push(' jsr uniform_fast_step');
    out.push(' rts');
  }
  out.push(' lda fast_prefetch');
  out.push(' beq frame_tick_old_prep');
  // With prefetch, DO NOT commit the prepared screen before the 8th pixel.
  // Continue 1px each IRQ, then swap when reaching prep_target_fine.
  out.push(' lda ticks_per_step');
  out.push(' sta step_counter');
  out.push(' lda prep_request');
  out.push(' beq frame_tick_new_step');
  out.push(' lda prep_target_fine');
  out.push(' eor #$07');
  out.push(' cmp fine_pos');
  out.push(' bne frame_tick_fast_advance');
  out.push(' lda prep_ready');
  out.push(' beq frame_tick_prep_wait');
  out.push(' jsr commit_prepared');
  out.push(' rts');
  out.push('frame_tick_fast_advance');
  out.push(' jsr step_dispatch');
  out.push(' rts');
  out.push('frame_tick_old_prep');
  out.push(' lda prep_request');
  out.push(' beq frame_tick_new_step');
  out.push(' lda prep_ready');
  out.push(' beq frame_tick_prep_wait');
  out.push(' lda ticks_per_step');
  out.push(' sta step_counter');
  out.push(' jsr commit_prepared');
  out.push(' rts');
  out.push('frame_tick_prep_wait');
  out.push(' lda #$01');
  out.push(' sta step_counter');
  out.push(' rts');
  out.push('frame_tick_new_step');
  out.push(' lda ticks_per_step');
  out.push(' sta step_counter');
  out.push(' lda pixels_per_step');
  out.push(' sta pixel_count');
  out.push('frame_pixel_loop');
  out.push(' jsr step_dispatch');
  out.push(' dec pixel_count');
  out.push(' lda prep_request');
  out.push(' beq frame_pixel_continue');
  out.push(' lda pixel_count');
  out.push(' sta deferred_pixels');
  out.push(' beq frame_pixel_defer_done');
  out.push(' lda #$01');
  out.push(' sta step_counter');
  out.push('frame_pixel_defer_done');
  out.push(' rts');
  out.push('frame_pixel_continue');
  out.push(' lda pixel_count');
  out.push(' bne frame_pixel_loop');
  out.push('frame_tick_done');
  out.push(' rts');
  out.push('');
  out.push('request_next_frame');
  out.push(' inc current_frame');
  out.push(' lda current_frame');
  out.push(' cmp #$'+('0'+f.length.toString(16)).slice(-2));
  out.push(' bcc request_next_index_ok');
  out.push(' lda #$00');
  out.push(' sta current_frame');
  out.push('request_next_index_ok');
  out.push(' lda #$00');
  out.push(' sta prep_request');
  out.push(' sta prep_ready');
  out.push(' sta prep_kind');
  out.push(' sta deferred_pixels');
  out.push(' sta transition_ready');
  out.push(' sta transition_blank');
  out.push(' ldx current_frame');
  out.push(' lda fg_table,x');
  out.push(' sta pending_fg');
  out.push(' cmp active_fg');
  out.push(' beq request_next_no_blank');
  out.push(' lda #$01');
  out.push(' sta transition_blank');
  out.push(' jsr show_blank_stage');
  out.push('request_next_no_blank');
  out.push(' lda #$01');
  out.push(' sta transition_request');
  out.push(' rts');
  out.push('');
  out.push('load_window_geometry');
  out.push(' ldx current_frame');
  out.push(' lda window_w_table,x');
  out.push(' sta window_w');
  out.push(' lda window_h_table,x');
  out.push(' sta window_h');
  out.push(' lda window_off_lo_table,x');
  out.push(' sta window_off_lo');
  out.push(' lda window_off_hi_table,x');
  out.push(' sta window_off_hi');
  out.push(' lda max_x_lo_table,x');
  out.push(' sta window_max_x_lo');
  out.push(' lda max_x_hi_table,x');
  out.push(' sta window_max_x_hi');
  out.push(' lda max_y_lo_table,x');
  out.push(' sta window_max_y_lo');
  out.push(' lda max_y_hi_table,x');
  out.push(' sta window_max_y_hi');
  out.push(' lda guard_row_table,x');
  out.push(' sta window_guard_row');
  out.push(' rts');
  out.push('');
  out.push('load_frame');
  out.push(' ldx current_frame');
  out.push(' lda duration_lo_table,x');
  out.push(' sta frame_remaining');
  out.push(' lda duration_hi_table,x');
  out.push(' sta frame_remaining_hi');
  out.push(' lda type_table,x');
  out.push(' sta scroll_type');
  out.push(' lda ticks_table,x');
  out.push(' sta ticks_per_step');
  out.push(' sta step_counter');
  out.push(' lda pixels_table,x');
  out.push(' sta pixels_per_step');
  out.push(' lda #$00');
  out.push(' sta fast_prefetch');
  // The first isolated optimization is intentionally scoped to single-frame
  // 8x8 standard scrolls (UP/DOWN/LEFT/RIGHT), 1 pixel and 1 tick per step.
  if(f.length===1){
    out.push(' lda scroll_type');
    out.push(' beq load_no_fast_prefetch');
    out.push(' cmp #$05');
    out.push(' bcs load_no_fast_prefetch');
    out.push(' lda ticks_per_step');
    out.push(' cmp #$01');
    out.push(' bne load_no_fast_prefetch');
    out.push(' lda pixels_per_step');
    out.push(' cmp #$01');
    out.push(' bne load_no_fast_prefetch');
    out.push(' lda #$01');
    out.push(' sta fast_prefetch');
    out.push('load_no_fast_prefetch');
  }
  out.push(' lda #$00');
  out.push(' sta ping_pos_lo');
  out.push(' sta ping_pos_hi');
  out.push(' sta ping_reverse');
  out.push(' sta ping_char');
  out.push(' lda #$'+('0'+(d.blankChar&255).toString(16)).slice(-2));
  out.push(' sta blank_char');
  out.push(' lda bank_table,x');
  out.push(' sta charset_bits');
  out.push(' jsr load_window_geometry');
  out.push(' lda scroll_type');
  out.push(' cmp #$0d');
  out.push(' bcc load_no_movein_stage');
  out.push(' cmp #$11');
  out.push(' bcs load_no_movein_stage');
  out.push(' ldx current_frame');
  out.push(' lda bg_table,x');
  out.push(' sta $d021');
  if(d.ecm){
    out.push(' ldx current_frame');
    out.push(' lda bg2_ecm_table,x');out.push(' sta $d022');
    out.push(' lda bg3_ecm_table,x');out.push(' sta $d023');
    out.push(' lda bg4_ecm_table,x');out.push(' sta $d024');
  }
  out.push(' lda border_table,x');
  out.push(' sta $d020');
  out.push(' jsr show_blank_stage');
  out.push('load_no_movein_stage');
  out.push(' ldx current_frame');
  out.push(' lda frame_ptr_lo,x');
  out.push(' sta src_lo');
  out.push(' lda frame_ptr_hi,x');
  out.push(' sta src_hi');
  out.push(' jsr copy_frame_to_screens');
  out.push(' jsr copy_frame_colors_to_screens');
  out.push(' lda #$04');
  out.push(' sta front_hi');
  out.push(' lda #$08');
  out.push(' sta back_hi');
  out.push(' ldx current_frame');
  out.push(' lda bg_table,x');
  out.push(' sta $d021');
  if(d.ecm){
    out.push(' ldx current_frame');
    out.push(' lda bg2_ecm_table,x');out.push(' sta $d022');
    out.push(' lda bg3_ecm_table,x');out.push(' sta $d023');
    out.push(' lda bg4_ecm_table,x');out.push(' sta $d024');
  }
  out.push(' lda border_table,x');
  out.push(' sta $d020');
  out.push(' lda fg_table,x');
  out.push(' sta active_fg');
  out.push(' sta pending_fg');
  out.push(' jsr copy_color_front_to_ram');
  out.push(' lda scroll_type');
  out.push(' cmp #$0d');
  out.push(' bcc load_no_movein_init');
  out.push(' cmp #$11');
  out.push(' bcs load_no_movein_init');
  out.push(' jsr init_movein_position');
  out.push('load_no_movein_init');
  out.push(' jsr update_d018');
  out.push(' lda scroll_type');
  out.push(' cmp #$01');
  out.push(' beq load_start_seven');
  out.push(' cmp #$03');
  out.push(' beq load_start_seven');
  out.push(' cmp #$05');
  out.push(' beq load_start_seven');
  out.push(' cmp #$07');
  out.push(' beq load_start_seven');
  out.push(' cmp #$09');
  out.push(' beq load_start_seven');
  out.push(' cmp #$0b');
  out.push(' beq load_start_seven');
  out.push(' cmp #$0d');
  out.push(' beq load_start_seven');
  out.push(' cmp #$0f');
  out.push(' beq load_start_seven');
  out.push(' lda #$00');
  out.push(' sta fine_pos');
  out.push(' jmp load_apply_regs');
  out.push('load_start_seven');
  out.push(' lda #$07');
  out.push(' sta fine_pos');
  out.push('load_apply_regs');
  out.push(' jsr apply_scroll_regs');
  out.push(' rts');
  out.push('');
  out.push('set_ping_to_window_max');
  out.push(' lda scroll_type');
  out.push(' cmp #$0f');
  out.push(' bcs set_ping_max_vertical');
  out.push(' lda window_max_x_lo');
  out.push(' sta ping_pos_lo');
  out.push(' lda window_max_x_hi');
  out.push(' sta ping_pos_hi');
  out.push(' rts');
  out.push('set_ping_max_vertical');
  out.push(' lda window_max_y_lo');
  out.push(' sta ping_pos_lo');
  out.push(' lda window_max_y_hi');
  out.push(' sta ping_pos_hi');
  out.push(' rts');
  out.push('');
  out.push('init_movein_position');
  out.push(' jsr set_ping_to_window_max');
  out.push(' jsr prepare_ping_screen');
  out.push(' jsr prepare_colors_ping');
  out.push(' jsr swap_screens');
  out.push(' rts');
  out.push('');
  out.push('load_frame_hidden');
  out.push(' ldx current_frame');
  out.push(' lda duration_lo_table,x');
  out.push(' sta frame_remaining');
  out.push(' lda duration_hi_table,x');
  out.push(' sta frame_remaining_hi');
  out.push(' lda type_table,x');
  out.push(' sta scroll_type');
  out.push(' lda ticks_table,x');
  out.push(' sta ticks_per_step');
  out.push(' sta step_counter');
  out.push(' lda pixels_table,x');
  out.push(' sta pixels_per_step');
  out.push(' lda #$00');
  out.push(' sta ping_pos_lo');
  out.push(' sta ping_pos_hi');
  out.push(' sta ping_reverse');
  out.push(' sta ping_char');
  out.push(' lda bank_table,x');
  out.push(' sta charset_bits');
  out.push(' jsr load_window_geometry');
  out.push(' lda fg_table,x');
  out.push(' sta pending_fg');
  // TEST129: color RAM changes atomically at commit_hidden_frame, not during preparation.
  out.push(' lda scroll_type');
  out.push(' cmp #$0d');
  out.push(' bcc hidden_regular_frame');
  out.push(' cmp #$11');
  out.push(' bcs hidden_regular_frame');
  out.push(' jsr set_src_frame');
  out.push(' jsr copy_frame_to_back');
  out.push(' jsr copy_frame_colors_to_back');
  out.push(' jsr set_ping_to_window_max');
  out.push(' jsr prepare_ping_screen');
  out.push(' jsr prepare_colors_ping');
  out.push(' jmp hidden_set_fine');
  out.push('hidden_regular_frame');
  out.push(' jsr set_src_frame');
  out.push(' jsr copy_frame_to_back');
  out.push(' jsr copy_frame_colors_to_back');
  out.push('hidden_set_fine');
  out.push(' lda scroll_type');
  out.push(' cmp #$01');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$03');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$05');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$07');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$09');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$0b');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$0d');
  out.push(' beq hidden_start_seven');
  out.push(' cmp #$0f');
  out.push(' beq hidden_start_seven');
  out.push(' lda #$00');
  out.push(' sta fine_pos');
  out.push(' rts');
  out.push('hidden_start_seven');
  out.push(' lda #$07');
  out.push(' sta fine_pos');
  out.push(' rts');
  out.push('');
  out.push('commit_hidden_frame');
  out.push(' jsr swap_screen_ptrs');
  out.push(' jsr copy_color_front_to_ram');
  out.push(' ldx current_frame');
  out.push(' lda bg_table,x');
  out.push(' sta $d021');
  if(d.ecm){
    out.push(' ldx current_frame');
    out.push(' lda bg2_ecm_table,x');out.push(' sta $d022');
    out.push(' lda bg3_ecm_table,x');out.push(' sta $d023');
    out.push(' lda bg4_ecm_table,x');out.push(' sta $d024');
  }
  out.push(' lda border_table,x');
  out.push(' sta $d020');
  out.push(' lda pending_fg');
  out.push(' sta active_fg');
  out.push(' jsr update_d018');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda #$00');
  out.push(' sta transition_request');
  out.push(' sta transition_ready');
  out.push(' sta transition_blank');
  out.push(' rts');
  out.push('');
  out.push('copy_frame_to_back');
  out.push(' jsr set_dst_back');
  out.push(' ldy #$00');
  out.push('copy_back_p0');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne copy_back_p0');
  out.push(' inc src_hi');
  out.push(' inc dst_hi');
  out.push(' ldy #$00');
  out.push('copy_back_p1');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne copy_back_p1');
  out.push(' inc src_hi');
  out.push(' inc dst_hi');
  out.push(' ldy #$00');
  out.push('copy_back_p2');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne copy_back_p2');
  out.push(' inc src_hi');
  out.push(' inc dst_hi');
  out.push(' ldy #$00');
  out.push('copy_back_p3');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' cpy #$e8');
  out.push(' bne copy_back_p3');
  out.push(' rts');
  out.push('');
  out.push('copy_frame_to_screens');
  out.push(' ldy #$00');
  out.push('copy_frame_p0');
  out.push(' lda (src_lo),y');
  out.push(' sta $0400,y');
  out.push(' sta $0800,y');
  out.push(' iny');
  out.push(' bne copy_frame_p0');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('copy_frame_p1');
  out.push(' lda (src_lo),y');
  out.push(' sta $0500,y');
  out.push(' sta $0900,y');
  out.push(' iny');
  out.push(' bne copy_frame_p1');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('copy_frame_p2');
  out.push(' lda (src_lo),y');
  out.push(' sta $0600,y');
  out.push(' sta $0a00,y');
  out.push(' iny');
  out.push(' bne copy_frame_p2');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('copy_frame_p3');
  out.push(' lda (src_lo),y');
  out.push(' sta $0700,y');
  out.push(' sta $0b00,y');
  out.push(' iny');
  out.push(' cpy #$e8');
  out.push(' bne copy_frame_p3');
  out.push(' rts');
  out.push('');
  out.push('fill_blank_stage');
  out.push(' ldx #$00');
  out.push(' lda blank_char');
  out.push('fill_blank_stage_loop');
  out.push(' sta $0c00,x');
  out.push(' sta $0d00,x');
  out.push(' sta $0e00,x');
  out.push(' sta $0f00,x');
  out.push(' inx');
  out.push(' bne fill_blank_stage_loop');
  out.push(' rts');
  out.push('');
  out.push('show_blank_stage');
  out.push(' lda #$30');
  out.push(' ora charset_bits');
  out.push(' sta $d018');
  out.push(' rts');
  out.push('');
  // TEST129. Mirror TEST77's tested scroll routines for the color plane.
  // $0400/$0800 character screens are mirrored at $1000/$1400 as per-cell colors.
  // No new scroll algorithms: same prepare_requested and ping routines, reused.
  out.push('');
  out.push('; TEST132 - bounded sparse color update (max 40 writes/IRQ).');
  out.push('; $1800-$1fcf stores up to 1000 two-byte entries: screen offset low, (color << 2) | page.');
  out.push('; Build in main loop after color backbuffer is fully staged, before prep_ready.');
  out.push('build_sparse_colors');
  out.push(' lda #$00');
  out.push(' sta patch_ptr_lo');
  out.push(' sta patch_src_lo');
  out.push(' sta patch_count_lo');
  out.push(' sta patch_count_hi');
  out.push(' sta patch_chars_lo');
  out.push(' sta patch_phase');
  out.push(' lda back_hi');
  out.push(' sta patch_chars_hi');
  out.push(' lda #$18');
  out.push(' sta patch_ptr_hi');
  out.push(' lda back_hi');
  out.push(' clc');
  out.push(' adc #$0c');
  out.push(' sta patch_src_hi');
  out.push(' ldy #$00');
  out.push('patch_scan_0');
  if(!fastColorOnePass){
  // TEST134: visibility comes from the actual C64 glyph bitmaps in both banks,
  // not from TEST77's reserved empty-scroller code (which misses real space $20).
  out.push(' lda (patch_chars_lo),y');
  out.push(' tax');
  out.push(' lda character_visibility_table,x');
  out.push(' beq patch_pass_blank_0');
  out.push(' lda patch_phase');
  out.push(' bne patch_scan_next_0');
  out.push(' jmp patch_pass_accept_0');
  out.push('patch_pass_blank_0');
  out.push(' lda patch_phase');
  out.push(' beq patch_scan_next_0');
  out.push('patch_pass_accept_0');
  }
  // C64 color RAM returns only a defined low nibble; ignore the floating high nibble.
  out.push(' lda $d800,y');
  out.push(' and #$0f');
  out.push(' sta tmp_byte');
  out.push(' lda (patch_src_lo),y');
  out.push(' cmp tmp_byte');
  out.push(' beq patch_scan_next_0');
  out.push(' tax');
  out.push(' tya');
  out.push(' pha');
  out.push(' ldy #$00');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' iny');
  out.push(' txa');
  out.push(' asl');
  out.push(' asl');
  out.push(' ora #$00');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' pla');
  out.push(' tay');
  out.push(' jsr patch_advance');
  out.push('patch_scan_next_0');
  out.push(' iny');
  out.push(' bne patch_scan_0');
  out.push(' inc patch_src_hi');
  out.push(' inc patch_chars_hi');
  out.push(' ldy #$00');
  out.push('patch_scan_1');
  if(!fastColorOnePass){
  // TEST134: visibility comes from the actual C64 glyph bitmaps in both banks,
  // not from TEST77's reserved empty-scroller code (which misses real space $20).
  out.push(' lda (patch_chars_lo),y');
  out.push(' tax');
  out.push(' lda character_visibility_table,x');
  out.push(' beq patch_pass_blank_1');
  out.push(' lda patch_phase');
  out.push(' bne patch_scan_next_1');
  out.push(' jmp patch_pass_accept_1');
  out.push('patch_pass_blank_1');
  out.push(' lda patch_phase');
  out.push(' beq patch_scan_next_1');
  out.push('patch_pass_accept_1');
  }
  // C64 color RAM returns only a defined low nibble; ignore the floating high nibble.
  out.push(' lda $d900,y');
  out.push(' and #$0f');
  out.push(' sta tmp_byte');
  out.push(' lda (patch_src_lo),y');
  out.push(' cmp tmp_byte');
  out.push(' beq patch_scan_next_1');
  out.push(' tax');
  out.push(' tya');
  out.push(' pha');
  out.push(' ldy #$00');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' iny');
  out.push(' txa');
  out.push(' asl');
  out.push(' asl');
  out.push(' ora #$01');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' pla');
  out.push(' tay');
  out.push(' jsr patch_advance');
  out.push('patch_scan_next_1');
  out.push(' iny');
  out.push(' bne patch_scan_1');
  out.push(' inc patch_src_hi');
  out.push(' inc patch_chars_hi');
  out.push(' ldy #$00');
  out.push('patch_scan_2');
  if(!fastColorOnePass){
  // TEST134: visibility comes from the actual C64 glyph bitmaps in both banks,
  // not from TEST77's reserved empty-scroller code (which misses real space $20).
  out.push(' lda (patch_chars_lo),y');
  out.push(' tax');
  out.push(' lda character_visibility_table,x');
  out.push(' beq patch_pass_blank_2');
  out.push(' lda patch_phase');
  out.push(' bne patch_scan_next_2');
  out.push(' jmp patch_pass_accept_2');
  out.push('patch_pass_blank_2');
  out.push(' lda patch_phase');
  out.push(' beq patch_scan_next_2');
  out.push('patch_pass_accept_2');
  }
  // C64 color RAM returns only a defined low nibble; ignore the floating high nibble.
  out.push(' lda $da00,y');
  out.push(' and #$0f');
  out.push(' sta tmp_byte');
  out.push(' lda (patch_src_lo),y');
  out.push(' cmp tmp_byte');
  out.push(' beq patch_scan_next_2');
  out.push(' tax');
  out.push(' tya');
  out.push(' pha');
  out.push(' ldy #$00');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' iny');
  out.push(' txa');
  out.push(' asl');
  out.push(' asl');
  out.push(' ora #$02');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' pla');
  out.push(' tay');
  out.push(' jsr patch_advance');
  out.push('patch_scan_next_2');
  out.push(' iny');
  out.push(' bne patch_scan_2');
  out.push(' inc patch_src_hi');
  out.push(' inc patch_chars_hi');
  out.push(' ldy #$00');
  out.push('patch_scan_3');
  if(!fastColorOnePass){
  // TEST134: visibility comes from the actual C64 glyph bitmaps in both banks,
  // not from TEST77's reserved empty-scroller code (which misses real space $20).
  out.push(' lda (patch_chars_lo),y');
  out.push(' tax');
  out.push(' lda character_visibility_table,x');
  out.push(' beq patch_pass_blank_3');
  out.push(' lda patch_phase');
  out.push(' bne patch_scan_next_3');
  out.push(' jmp patch_pass_accept_3');
  out.push('patch_pass_blank_3');
  out.push(' lda patch_phase');
  out.push(' beq patch_scan_next_3');
  out.push('patch_pass_accept_3');
  }
  // C64 color RAM returns only a defined low nibble; ignore the floating high nibble.
  out.push(' lda $db00,y');
  out.push(' and #$0f');
  out.push(' sta tmp_byte');
  out.push(' lda (patch_src_lo),y');
  out.push(' cmp tmp_byte');
  out.push(' beq patch_scan_next_3');
  out.push(' tax');
  out.push(' tya');
  out.push(' pha');
  out.push(' ldy #$00');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' iny');
  out.push(' txa');
  out.push(' asl');
  out.push(' asl');
  out.push(' ora #$03');
  out.push(' sta (patch_ptr_lo),y');
  out.push(' pla');
  out.push(' tay');
  out.push(' jsr patch_advance');
  out.push('patch_scan_next_3');
  out.push(' iny');
  out.push(' cpy #$e8');
  out.push(' bne patch_scan_3');
  if(!fastColorOnePass){
  out.push(' lda patch_phase');
  out.push(' bne patch_scan_finish');
  out.push(' inc patch_phase');
  out.push(' lda back_hi');
  out.push(' sta patch_chars_hi');
  out.push(' clc');
  out.push(' adc #$0c');
  out.push(' sta patch_src_hi');
  out.push(' ldy #$00');
  out.push(' jmp patch_scan_0');
  }
  out.push('patch_scan_finish');
  out.push(' rts');
  out.push('patch_advance');
  out.push(' clc');
  out.push(' lda patch_ptr_lo');
  out.push(' adc #$02');
  out.push(' sta patch_ptr_lo');
  out.push(' bcc patch_advance_no_page');
  out.push(' inc patch_ptr_hi');
  out.push('patch_advance_no_page');
  out.push(' inc patch_count_lo');
  out.push(' bne patch_advance_done');
  out.push(' inc patch_count_hi');
  out.push('patch_advance_done');
  out.push(' rts');
  out.push('begin_sparse_colors');
  out.push(' lda #$00');
  out.push(' sta patch_ptr_lo');
  out.push(' lda #$18');
  out.push(' sta patch_ptr_hi');
  out.push(' lda patch_count_lo');
  out.push(' ora patch_count_hi');
  out.push(' beq begin_sparse_done');
  out.push(' lda #$01');
  out.push(' sta patch_pending');
  out.push(' jsr commit_sparse_colors');
  out.push('begin_sparse_done');
  out.push(' rts');
  out.push('commit_sparse_colors');
  out.push('; TEST132: bounded per-IRQ color updates; no expensive 1024-byte fallback.');
  // TEST374: wider but bounded color writes for this specific 8px image path.
  out.push(' lda #$'+hex(budget376));
  out.push(' sta patch_budget');
  out.push('patch_commit_loop');
  out.push(' lda patch_count_lo');
  out.push(' ora patch_count_hi');
  out.push(' beq patch_commit_done');
  out.push(' ldy #$00');
  out.push(' lda (patch_ptr_lo),y');
  out.push(' sta patch_dst_lo');
  out.push(' iny');
  out.push(' lda (patch_ptr_lo),y');
  out.push(' pha');
  out.push(' and #$03');
  out.push(' clc');
  out.push(' adc #$d8');
  out.push(' sta patch_dst_hi');
  out.push(' pla');
  out.push(' lsr');
  out.push(' lsr');
  out.push(' ldy #$00');
  out.push(' sta (patch_dst_lo),y');
  out.push(' clc');
  out.push(' lda patch_ptr_lo');
  out.push(' adc #$02');
  out.push(' sta patch_ptr_lo');
  out.push(' bcc patch_commit_no_page');
  out.push(' inc patch_ptr_hi');
  out.push('patch_commit_no_page');
  out.push(' lda patch_count_lo');
  out.push(' bne patch_commit_no_borrow');
  out.push(' dec patch_count_hi');
  out.push('patch_commit_no_borrow');
  out.push(' dec patch_count_lo');
  out.push(' dec patch_budget');
  out.push(' bne patch_commit_loop');
  out.push(' lda patch_count_lo');
  out.push(' ora patch_count_hi');
  out.push(' beq patch_commit_done');
  out.push(' rts');
  out.push('patch_commit_done');
  out.push(' lda #$00');
  out.push(' sta patch_pending');
  out.push(' rts');
  out.push('');
  out.push('enter_color_plane');
  out.push(' lda front_hi');
  out.push(' sta color_saved_front');
  out.push(' lda back_hi');
  out.push(' sta color_saved_back');
  out.push(' lda blank_char');
  out.push(' sta color_saved_blank');
  out.push(' lda #$00');
  out.push(' sta blank_char');
  out.push(' lda front_hi');
  out.push(' clc');
  out.push(' adc #$0c');
  out.push(' sta front_hi');
  out.push(' lda back_hi');
  out.push(' clc');
  out.push(' adc #$0c');
  out.push(' sta back_hi');
  out.push(' lda #$01');
  out.push(' sta color_mode');
  out.push(' rts');
  out.push('exit_color_plane');
  out.push(' lda #$00');
  out.push(' sta color_mode');
  out.push(' lda color_saved_front');
  out.push(' sta front_hi');
  out.push(' lda color_saved_back');
  out.push(' sta back_hi');
  out.push(' lda color_saved_blank');
  out.push(' sta blank_char');
  out.push(' rts');
  out.push('prepare_colors_requested');
  out.push(' jsr enter_color_plane');
  out.push(' jsr prepare_requested');
  out.push(' jmp exit_color_plane');
  out.push('prepare_colors_ping');
  out.push(' jsr enter_color_plane');
  out.push(' jsr prepare_ping_screen');
  out.push(' jmp exit_color_plane');
  out.push('copy_frame_colors_to_back');
  out.push(' jsr enter_color_plane');
  out.push(' jsr set_src_frame');
  out.push(' jsr copy_frame_to_back');
  out.push(' jmp exit_color_plane');
  out.push('copy_frame_colors_to_screens');
  out.push(' ldx current_frame');
  out.push(' lda frame_color_ptr_lo,x');
  out.push(' sta src_lo');
  out.push(' lda frame_color_ptr_hi,x');
  out.push(' sta src_hi');
  out.push(' ldy #$00');
  out.push('color_frame_p0');
  out.push(' lda (src_lo),y');
  out.push(' sta $1000,y');
  out.push(' sta $1400,y');
  out.push(' iny');
  out.push(' bne color_frame_p0');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('color_frame_p1');
  out.push(' lda (src_lo),y');
  out.push(' sta $1100,y');
  out.push(' sta $1500,y');
  out.push(' iny');
  out.push(' bne color_frame_p1');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('color_frame_p2');
  out.push(' lda (src_lo),y');
  out.push(' sta $1200,y');
  out.push(' sta $1600,y');
  out.push(' iny');
  out.push(' bne color_frame_p2');
  out.push(' inc src_hi');
  out.push(' ldy #$00');
  out.push('color_frame_p3');
  out.push(' lda (src_lo),y');
  out.push(' sta $1300,y');
  out.push(' sta $1700,y');
  out.push(' iny');
  out.push(' cpy #$e8');
  out.push(' bne color_frame_p3');
  out.push(' rts');
  // Fixed-address copy avoids IO-indirect reads and can run safely at bottom IRQ.
  out.push('copy_color_front_to_ram');
  out.push(' lda front_hi');
  out.push(' cmp #$04');
  out.push(' bne color_ram_from_1400');
  out.push(' ldx #$00');
  out.push('color_ram_from_1000_loop');
  out.push(' lda $1000,x');out.push(' sta $d800,x');
  out.push(' lda $1100,x');out.push(' sta $d900,x');
  out.push(' lda $1200,x');out.push(' sta $da00,x');
  out.push(' lda $1300,x');out.push(' sta $db00,x');
  out.push(' inx');out.push(' bne color_ram_from_1000_loop');
  out.push(' rts');
  out.push('color_ram_from_1400');
  out.push(' ldx #$00');
  out.push('color_ram_from_1400_loop');
  out.push(' lda $1400,x');out.push(' sta $d800,x');
  out.push(' lda $1500,x');out.push(' sta $d900,x');
  out.push(' lda $1600,x');out.push(' sta $da00,x');
  out.push(' lda $1700,x');out.push(' sta $db00,x');
  out.push(' inx');out.push(' bne color_ram_from_1400_loop');
  out.push(' rts');
  out.push('');
  out.push('fill_color_ram');
  out.push(' ldx #$00');
  out.push('fill_color_loop');
  out.push(' sta $d800,x');
  out.push(' sta $d900,x');
  out.push(' sta $da00,x');
  out.push(' sta $db00,x');
  out.push(' inx');
  out.push(' bne fill_color_loop');
  out.push(' rts');
  out.push('');
  out.push('update_d018');
  out.push(' lda front_hi');
  out.push(' cmp #$04');
  out.push(' bne d018_screen_0800');
  out.push(' lda #$10');
  out.push(' jmp d018_add_charset');
  out.push('d018_screen_0800');
  out.push(' lda #$20');
  out.push('d018_add_charset');
  out.push(' ora charset_bits');
  out.push(' sta $d018');
  out.push(' rts');
  out.push('');
  out.push('apply_scroll_regs');
  out.push(' ldx current_frame');
  out.push(' lda d011_base_table,x');
  out.push(' sta tmp_byte');
  out.push(' lda scroll_type');
  out.push(' cmp #$01');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$02');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$07');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$08');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$0b');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$0c');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$0f');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$10');
  out.push(' beq apply_window_vertical');
  out.push(' cmp #$03');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$04');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$05');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$06');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$09');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$0a');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$0d');
  out.push(' beq apply_window_horizontal');
  out.push(' cmp #$0e');
  out.push(' beq apply_window_horizontal');
  out.push(' lda tmp_byte');
  out.push(' sta $d011');
  out.push(' ldx current_frame');
  out.push(' lda d016_base_table,x');
  out.push(' sta $d016');
  out.push(' rts');
  out.push('apply_window_vertical');
  out.push(' lda fine_pos');
  out.push(' and #$07');
  out.push(' ora tmp_byte');
  out.push(' sta $d011');
  out.push(' ldx current_frame');
  out.push(' lda d016_base_table,x');
  out.push(' sta $d016');
  out.push(' rts');
  out.push('apply_window_horizontal');
  out.push(' lda tmp_byte');
  out.push(' sta $d011');
  out.push(' lda fine_pos');
  out.push(' and #$07');
  out.push(' sta tmp_byte');
  out.push(' ldx current_frame');
  out.push(' lda d016_horizontal_base_table,x');
  out.push(' ora tmp_byte');
  out.push(' sta $d016');
  out.push(' rts');
  out.push('');
  out.push('prepare_requested');
  out.push(' lda prep_kind');
  out.push(' cmp #$01');
  out.push(' bne prep_req_not_up');
  out.push(' jmp prepare_up');
  out.push('prep_req_not_up');
  out.push(' cmp #$02');
  out.push(' bne prep_req_not_down');
  out.push(' jmp prepare_down');
  out.push('prep_req_not_down');
  out.push(' cmp #$03');
  out.push(' bne prep_req_not_left');
  out.push(' jmp prepare_left');
  out.push('prep_req_not_left');
  out.push(' cmp #$04');
  out.push(' bne prep_req_ping');
  out.push(' jmp prepare_right');
  out.push('prep_req_ping');
  out.push(' jmp prepare_ping_screen');
  out.push('');
  out.push('commit_prepared');
  if(fastColor426){
    // TEST426: preload Color RAM while the old front screen is still visible,
    // then flip $D018 once the new colors have been copied from the backplane.
    out.push(' jsr swap_screen_ptrs');
    out.push(' jsr copy_color_front_to_ram');
    out.push(' jsr update_d018');
  }else{
    out.push(' jsr swap_screens');
    out.push(' jsr begin_sparse_colors');
  }
  out.push(' lda prep_target_fine');
  out.push(' sta fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda #$00');
  out.push(' sta prep_request');
  out.push(' sta prep_ready');
  out.push(' sta prep_kind');
  out.push(' lda deferred_pixels');
  out.push(' beq commit_prepared_done');
  out.push(' sta pixel_count');
  out.push(' lda #$00');
  out.push(' sta deferred_pixels');
  out.push('commit_deferred_loop');
  out.push(' jsr step_dispatch');
  out.push(' dec pixel_count');
  out.push(' lda prep_request');
  out.push(' bne commit_prepared_done');
  out.push(' lda pixel_count');
  out.push(' bne commit_deferred_loop');
  out.push('commit_prepared_done');
  out.push(' rts');
  out.push('');
  out.push('request_prepare');
  out.push(' sta prep_kind');
  out.push(' stx prep_target_fine');
  out.push(' lda #$01');
  out.push(' sta prep_request');
  out.push(' lda #$00');
  out.push(' sta prep_ready');
  out.push(' rts');
  out.push('');
  out.push('request_ping_prepare');
  out.push(' lda scroll_type');
  out.push(' cmp #$09');
  out.push(' bcc request_ping_pingpong');
  out.push(' cmp #$0d');
  out.push(' bcc request_ping_forward');
  out.push(' jmp request_ping_reverse');
  out.push('request_ping_pingpong');
  out.push(' lda ping_reverse');
  out.push(' bne request_ping_reverse');
  out.push('request_ping_forward');
  out.push(' jsr ping_at_max');
  out.push(' bcs request_ping_none');
  out.push(' jsr inc_ping_pos');
  out.push(' jmp request_ping_set');
  out.push('request_ping_reverse');
  out.push(' lda ping_pos_lo');
  out.push(' ora ping_pos_hi');
  out.push(' beq request_ping_none');
  out.push(' jsr dec_ping_pos');
  out.push('request_ping_set');
  out.push(' lda #$05');
  out.push(' jmp request_prepare');
  out.push('request_ping_none');
  out.push(' rts');
  out.push('');
  out.push('step_dispatch');
  out.push(' lda scroll_type');
  out.push(' cmp #$01');
  out.push(' bne step_not_up');
  out.push(' jmp step_up');
  out.push('step_not_up');
  out.push(' cmp #$02');
  out.push(' bne step_not_down');
  out.push(' jmp step_down');
  out.push('step_not_down');
  out.push(' cmp #$03');
  out.push(' bne step_not_left');
  out.push(' jmp step_left');
  out.push('step_not_left');
  out.push(' cmp #$04');
  out.push(' bne step_check_ping');
  out.push(' jmp step_right');
  out.push('step_check_ping');
  out.push(' cmp #$05');
  out.push(' bcc step_dispatch_done');
  out.push(' cmp #$09');
  out.push(' bcc step_ping_dispatch');
  out.push(' cmp #$0d');
  out.push(' bcc step_moveout_dispatch');
  out.push(' cmp #$11');
  out.push(' bcs step_dispatch_done');
  out.push(' jmp movein_step');
  out.push('step_moveout_dispatch');
  out.push(' jmp move_step');
  out.push('step_ping_dispatch');
  out.push(' jmp ping_step');
  out.push('step_dispatch_done');
  out.push(' rts');
  out.push('');
  out.push('step_up');
  out.push(' lda fine_pos');
  out.push(' beq step_up_wait');
  out.push(' dec fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fast_prefetch');
  out.push(' beq step_up_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$06');
  out.push(' bne step_up_done');
  out.push(' jmp step_up_do_prepare');
  out.push('step_up_old_prepare');
  out.push(' lda fine_pos');
  out.push(' bne step_up_done');
  out.push('step_up_do_prepare');
  out.push(' lda #$01');
  out.push(' ldx #$07');
  out.push(' jsr request_prepare');
  out.push('step_up_done');
  out.push(' rts');
  out.push('step_up_wait');
  out.push(' rts');
  out.push('step_down');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' beq step_down_wait');
  out.push(' inc fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fast_prefetch');
  out.push(' beq step_down_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$01');
  out.push(' bne step_down_done');
  out.push(' jmp step_down_do_prepare');
  out.push('step_down_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' bne step_down_done');
  out.push('step_down_do_prepare');
  out.push(' lda #$02');
  out.push(' ldx #$00');
  out.push(' jsr request_prepare');
  out.push('step_down_done');
  out.push(' rts');
  out.push('step_down_wait');
  out.push(' rts');
  out.push('step_left');
  out.push(' lda fine_pos');
  out.push(' beq step_left_wait');
  out.push(' dec fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fast_prefetch');
  out.push(' beq step_left_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$06');
  out.push(' bne step_left_done');
  out.push(' jmp step_left_do_prepare');
  out.push('step_left_old_prepare');
  out.push(' lda fine_pos');
  out.push(' bne step_left_done');
  out.push('step_left_do_prepare');
  out.push(' lda #$03');
  out.push(' ldx #$07');
  out.push(' jsr request_prepare');
  out.push('step_left_done');
  out.push(' rts');
  out.push('step_left_wait');
  out.push(' rts');
  out.push('step_right');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' beq step_right_wait');
  out.push(' inc fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fast_prefetch');
  out.push(' beq step_right_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$01');
  out.push(' bne step_right_done');
  out.push(' jmp step_right_do_prepare');
  out.push('step_right_old_prepare');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' bne step_right_done');
  out.push('step_right_do_prepare');
  out.push(' lda #$04');
  out.push(' ldx #$00');
  out.push(' jsr request_prepare');
  out.push('step_right_done');
  out.push(' rts');
  out.push('step_right_wait');
  out.push(' rts');
  out.push('');
  out.push('ping_step');
  out.push(' lda ping_reverse');
  out.push(' bne ping_reverse_path');
  out.push(' jsr ping_at_max');
  out.push(' bcc ping_forward_move');
  out.push(' lda #$01');
  out.push(' sta ping_reverse');
  out.push(' jmp ping_reverse_move');
  out.push('ping_forward_move');
  out.push(' jsr inc_ping_pos');
  out.push(' jmp ping_dispatch_forward');
  out.push('ping_reverse_path');
  out.push(' lda ping_pos_lo');
  out.push(' ora ping_pos_hi');
  out.push(' bne ping_reverse_move');
  out.push(' lda #$00');
  out.push(' sta ping_reverse');
  out.push(' jmp ping_forward_move');
  out.push('ping_reverse_move');
  out.push(' jsr dec_ping_pos');
  out.push(' jmp ping_dispatch_reverse');
  out.push('');
  out.push('move_step');
  out.push(' jsr ping_at_max');
  out.push(' bcs move_step_done');
  out.push(' jsr inc_ping_pos');
  out.push(' lda scroll_type');
  out.push(' cmp #$09');
  out.push(' bne move_not_left');
  out.push(' jmp ping_step_left');
  out.push('move_not_left');
  out.push(' cmp #$0a');
  out.push(' bne move_not_right');
  out.push(' jmp ping_step_right');
  out.push('move_not_right');
  out.push(' cmp #$0b');
  out.push(' bne move_down');
  out.push(' jmp ping_step_up');
  out.push('move_down');
  out.push(' jmp ping_step_down');
  out.push('move_step_done');
  out.push(' rts');
  out.push('');
  out.push('movein_step');
  out.push(' lda ping_pos_lo');
  out.push(' ora ping_pos_hi');
  out.push(' beq movein_step_done');
  out.push(' jsr dec_ping_pos');
  out.push(' lda scroll_type');
  out.push(' cmp #$0d');
  out.push(' bne movein_not_left');
  out.push(' jmp ping_step_left');
  out.push('movein_not_left');
  out.push(' cmp #$0e');
  out.push(' bne movein_not_right');
  out.push(' jmp ping_step_right');
  out.push('movein_not_right');
  out.push(' cmp #$0f');
  out.push(' bne movein_down');
  out.push(' jmp ping_step_up');
  out.push('movein_down');
  out.push(' jmp ping_step_down');
  out.push('movein_step_done');
  out.push(' rts');
  out.push('');
  out.push('ping_at_max');
  out.push(' lda scroll_type');
  out.push(' cmp #$07');
  out.push(' beq ping_max_vertical');
  out.push(' cmp #$08');
  out.push(' beq ping_max_vertical');
  out.push(' cmp #$0b');
  out.push(' beq ping_max_vertical');
  out.push(' cmp #$0c');
  out.push(' beq ping_max_vertical');
  out.push(' cmp #$0f');
  out.push(' beq ping_max_vertical');
  out.push(' cmp #$10');
  out.push(' beq ping_max_vertical');
  out.push(' lda ping_pos_hi');
  out.push(' cmp window_max_x_hi');
  out.push(' bne ping_max_no');
  out.push(' lda ping_pos_lo');
  out.push(' cmp window_max_x_lo');
  out.push(' bne ping_max_no');
  out.push(' sec');
  out.push(' rts');
  out.push('ping_max_vertical');
  out.push(' lda ping_pos_hi');
  out.push(' cmp window_max_y_hi');
  out.push(' bne ping_max_no');
  out.push(' lda ping_pos_lo');
  out.push(' cmp window_max_y_lo');
  out.push(' bne ping_max_no');
  out.push(' sec');
  out.push(' rts');
  out.push('ping_max_no');
  out.push(' clc');
  out.push(' rts');
  out.push('');
  out.push('inc_ping_pos');
  out.push(' inc ping_pos_lo');
  out.push(' bne inc_ping_done');
  out.push(' inc ping_pos_hi');
  out.push('inc_ping_done');
  out.push(' rts');
  out.push('dec_ping_pos');
  out.push(' lda ping_pos_lo');
  out.push(' bne dec_ping_low');
  out.push(' dec ping_pos_hi');
  out.push('dec_ping_low');
  out.push(' dec ping_pos_lo');
  out.push(' rts');
  out.push('');
  out.push('ping_dispatch_forward');
  out.push(' lda scroll_type');
  out.push(' cmp #$05');
  out.push(' bne ping_fwd_not_left');
  out.push(' jmp ping_step_left');
  out.push('ping_fwd_not_left');
  out.push(' cmp #$06');
  out.push(' bne ping_fwd_not_right');
  out.push(' jmp ping_step_right');
  out.push('ping_fwd_not_right');
  out.push(' cmp #$07');
  out.push(' bne ping_fwd_down');
  out.push(' jmp ping_step_up');
  out.push('ping_fwd_down');
  out.push(' jmp ping_step_down');
  out.push('');
  out.push('ping_dispatch_reverse');
  out.push(' lda scroll_type');
  out.push(' cmp #$05');
  out.push(' bne ping_rev_not_left');
  out.push(' jmp ping_step_right');
  out.push('ping_rev_not_left');
  out.push(' cmp #$06');
  out.push(' bne ping_rev_not_right');
  out.push(' jmp ping_step_left');
  out.push('ping_rev_not_right');
  out.push(' cmp #$07');
  out.push(' bne ping_rev_down');
  out.push(' jmp ping_step_down');
  out.push('ping_rev_down');
  out.push(' jmp ping_step_up');
  out.push('');
  out.push('ping_step_left');
  out.push(' lda fine_pos');
  out.push(' beq ping_left_wait');
  out.push(' dec fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fine_pos');
  out.push(' bne ping_left_done');
  out.push(' ldx #$07');
  out.push(' jsr request_ping_prepare');
  out.push('ping_left_done');
  out.push(' rts');
  out.push('ping_left_wait');
  out.push(' rts');
  out.push('ping_step_right');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' beq ping_right_wait');
  out.push(' inc fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' bne ping_right_done');
  out.push(' ldx #$00');
  out.push(' jsr request_ping_prepare');
  out.push('ping_right_done');
  out.push(' rts');
  out.push('ping_right_wait');
  out.push(' rts');
  out.push('ping_step_up');
  out.push(' lda fine_pos');
  out.push(' beq ping_up_wait');
  out.push(' dec fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fine_pos');
  out.push(' bne ping_up_done');
  out.push(' ldx #$07');
  out.push(' jsr request_ping_prepare');
  out.push('ping_up_done');
  out.push(' rts');
  out.push('ping_up_wait');
  out.push(' rts');
  out.push('ping_step_down');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' beq ping_down_wait');
  out.push(' inc fine_pos');
  out.push(' jsr apply_scroll_regs');
  out.push(' lda fine_pos');
  out.push(' cmp #$07');
  out.push(' bne ping_down_done');
  out.push(' ldx #$00');
  out.push(' jsr request_ping_prepare');
  out.push('ping_down_done');
  out.push(' rts');
  out.push('ping_down_wait');
  out.push(' rts');
  out.push('');
  out.push('swap_screen_ptrs');
  out.push(' lda front_hi');
  out.push(' pha');
  out.push(' lda back_hi');
  out.push(' sta front_hi');
  out.push(' pla');
  out.push(' sta back_hi');
  out.push(' rts');
  out.push('');
  out.push('swap_screens');
  out.push(' jsr swap_screen_ptrs');
  out.push(' jsr update_d018');
  out.push(' rts');
  out.push('');
  out.push('set_src_front');
  out.push(' lda #$00');
  out.push(' sta src_lo');
  out.push(' lda front_hi');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('set_dst_back');
  out.push(' lda #$00');
  out.push(' sta dst_lo');
  out.push(' lda back_hi');
  out.push(' sta dst_hi');
  out.push(' rts');
  out.push('set_src_front_window');
  out.push(' lda window_off_lo');
  out.push(' sta src_lo');
  out.push(' lda front_hi');
  out.push(' clc');
  out.push(' adc window_off_hi');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('set_src_back_window');
  out.push(' lda window_off_lo');
  out.push(' sta src_lo');
  out.push(' lda back_hi');
  out.push(' clc');
  out.push(' adc window_off_hi');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('set_dst_back_window');
  out.push(' lda window_off_lo');
  out.push(' sta dst_lo');
  out.push(' lda back_hi');
  out.push(' clc');
  out.push(' adc window_off_hi');
  out.push(' sta dst_hi');
  out.push(' rts');
  out.push('add40_src');
  out.push(' clc');
  out.push(' lda src_lo');
  out.push(' adc #$28');
  out.push(' sta src_lo');
  out.push(' lda src_hi');
  out.push(' adc #$00');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('add40_dst');
  out.push(' clc');
  out.push(' lda dst_lo');
  out.push(' adc #$28');
  out.push(' sta dst_lo');
  out.push(' lda dst_hi');
  out.push(' adc #$00');
  out.push(' sta dst_hi');
  out.push(' rts');
  out.push('inc_src');
  out.push(' inc src_lo');
  out.push(' bne inc_src_done');
  out.push(' inc src_hi');
  out.push('inc_src_done');
  out.push(' rts');
  out.push('dec_src');
  out.push(' lda src_lo');
  out.push(' bne dec_src_low');
  out.push(' dec src_hi');
  out.push('dec_src_low');
  out.push(' dec src_lo');
  out.push(' rts');
  out.push('inc_dst');
  out.push(' inc dst_lo');
  out.push(' bne inc_dst_done');
  out.push(' inc dst_hi');
  out.push('inc_dst_done');
  out.push(' rts');
  out.push('dec_dst');
  out.push(' lda dst_lo');
  out.push(' bne dec_dst_low');
  out.push(' dec dst_hi');
  out.push('dec_dst_low');
  out.push(' dec dst_lo');
  out.push(' rts');
  out.push('copy_window');
  out.push(' ldy #$00');
  out.push('copy_window_loop');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' cpy window_w');
  out.push(' bne copy_window_loop');
  out.push(' rts');
  out.push('copy_count_bytes');
  out.push(' lda copy_count');
  out.push(' beq copy_count_bytes_done');
  out.push(' ldy #$00');
  out.push('copy_count_bytes_loop');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' cpy copy_count');
  out.push(' bne copy_count_bytes_loop');
  out.push('copy_count_bytes_done');
  out.push(' rts');
  out.push('');
  out.push('set_src_frame');
  out.push(' ldx current_frame');
  out.push(' lda color_mode');
  out.push(' beq set_src_frame_screen');
  out.push(' lda frame_color_ptr_lo,x');
  out.push(' sta src_lo');
  out.push(' lda frame_color_ptr_hi,x');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('set_src_frame_screen');
  out.push(' lda frame_ptr_lo,x');
  out.push(' sta src_lo');
  out.push(' lda frame_ptr_hi,x');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('set_src_frame_window');
  out.push(' jsr set_src_frame');
  out.push(' clc');
  out.push(' lda src_lo');
  out.push(' adc window_off_lo');
  out.push(' sta src_lo');
  out.push(' lda src_hi');
  out.push(' adc window_off_hi');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('add_ping_src');
  out.push(' clc');
  out.push(' lda src_lo');
  out.push(' adc ping_char');
  out.push(' sta src_lo');
  out.push(' lda src_hi');
  out.push(' adc #$00');
  out.push(' sta src_hi');
  out.push(' rts');
  out.push('add_ping_dst');
  out.push(' clc');
  out.push(' lda dst_lo');
  out.push(' adc ping_char');
  out.push(' sta dst_lo');
  out.push(' lda dst_hi');
  out.push(' adc #$00');
  out.push(' sta dst_hi');
  out.push(' rts');
  out.push('sub_ping_dst');
  out.push(' sec');
  out.push(' lda dst_lo');
  out.push(' sbc ping_char');
  out.push(' sta dst_lo');
  out.push(' lda dst_hi');
  out.push(' sbc #$00');
  out.push(' sta dst_hi');
  out.push(' rts');
  out.push('fill_window_blank');
  out.push(' ldy #$00');
  out.push(' lda blank_char');
  out.push('fill_window_blank_loop');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' cpy window_w');
  out.push(' bne fill_window_blank_loop');
  out.push(' rts');
  out.push('');
  out.push('set_vertical_guard_dst');
  out.push(' jsr set_dst_back_window');
  out.push(' ldx window_h');
  out.push(' beq set_vertical_guard_dst_done');
  out.push('set_vertical_guard_dst_loop');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne set_vertical_guard_dst_loop');
  out.push('set_vertical_guard_dst_done');
  out.push(' rts');
  out.push('');
  out.push('copy_vertical_wrap_guard');
  out.push(' lda window_guard_row');
  out.push(' beq copy_vertical_wrap_guard_done');
  out.push(' jsr set_src_back_window');
  out.push(' jsr set_vertical_guard_dst');
  out.push(' jsr copy_window');
  out.push('copy_vertical_wrap_guard_done');
  out.push(' rts');
  out.push('');
  out.push('fill_vertical_blank_guard');
  out.push(' lda window_guard_row');
  out.push(' beq fill_vertical_blank_guard_done');
  out.push(' jsr set_vertical_guard_dst');
  out.push(' jsr fill_window_blank');
  out.push('fill_vertical_blank_guard_done');
  out.push(' rts');
  out.push('compute_ping_char');
  out.push(' lda ping_pos_hi');
  out.push(' sta tmp_byte');
  out.push(' lda ping_pos_lo');
  out.push(' lsr tmp_byte');
  out.push(' ror');
  out.push(' lsr tmp_byte');
  out.push(' ror');
  out.push(' lsr tmp_byte');
  out.push(' ror');
  out.push(' sta ping_char');
  out.push(' rts');
  out.push('');
  out.push('prepare_ping_screen');
  out.push(' jsr compute_ping_char');
  out.push(' lda scroll_type');
  out.push(' cmp #$05');
  out.push(' beq prep_ping_left');
  out.push(' cmp #$09');
  out.push(' beq prep_ping_left');
  out.push(' cmp #$0e');
  out.push(' beq prep_ping_left');
  out.push(' cmp #$06');
  out.push(' beq prep_ping_right');
  out.push(' cmp #$0a');
  out.push(' beq prep_ping_right');
  out.push(' cmp #$0d');
  out.push(' beq prep_ping_right');
  out.push(' cmp #$07');
  out.push(' beq prep_ping_up');
  out.push(' cmp #$0b');
  out.push(' beq prep_ping_up');
  out.push(' cmp #$10');
  out.push(' beq prep_ping_up');
  out.push(' cmp #$08');
  out.push(' beq prep_ping_down');
  out.push(' cmp #$0c');
  out.push(' beq prep_ping_down');
  out.push(' cmp #$0f');
  out.push(' beq prep_ping_down');
  out.push(' jmp prepare_ping_down');
  out.push('prep_ping_left');
  out.push(' jmp prepare_ping_left');
  out.push('prep_ping_right');
  out.push(' jmp prepare_ping_right');
  out.push('prep_ping_up');
  out.push(' jmp prepare_ping_up');
  out.push('prep_ping_down');
  out.push(' jmp prepare_ping_down');
  out.push('');
  out.push('prepare_ping_left');
  out.push(' jsr set_src_frame_window');
  out.push(' jsr add_ping_src');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_w');
  out.push(' sec');
  out.push(' sbc ping_char');
  out.push(' sta copy_count');
  out.push(' ldx window_h');
  out.push('prep_ping_left_row');
  out.push(' ldy #$00');
  out.push('prep_ping_left_copy');
  out.push(' cpy copy_count');
  out.push(' beq prep_ping_left_fill');
  out.push(' lda (src_lo),y');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne prep_ping_left_copy');
  out.push('prep_ping_left_fill');
  out.push(' cpy window_w');
  out.push(' beq prep_ping_left_row_done');
  out.push(' lda blank_char');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne prep_ping_left_fill');
  out.push('prep_ping_left_row_done');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_left_row');
  out.push(' rts');
  out.push('');
  out.push('prepare_ping_right');
  out.push(' jsr set_src_frame_window');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_w');
  out.push(' sec');
  out.push(' sbc ping_char');
  out.push(' sta copy_count');
  out.push(' ldx window_h');
  out.push('prep_ping_right_row');
  out.push(' ldy #$00');
  out.push('prep_ping_right_fill');
  out.push(' cpy ping_char');
  out.push(' beq prep_ping_right_copy_setup');
  out.push(' lda blank_char');
  out.push(' sta (dst_lo),y');
  out.push(' iny');
  out.push(' bne prep_ping_right_fill');
  out.push('prep_ping_right_copy_setup');
  out.push(' jsr add_ping_dst');
  out.push(' jsr copy_count_bytes');
  out.push(' jsr sub_ping_dst');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_right_row');
  out.push(' rts');
  out.push('');
  out.push('prepare_ping_up');
  out.push(' jsr set_src_frame_window');
  out.push(' ldx ping_char');
  out.push(' beq prep_ping_up_src_ready');
  out.push('prep_ping_up_skip_rows');
  out.push(' jsr add40_src');
  out.push(' dex');
  out.push(' bne prep_ping_up_skip_rows');
  out.push('prep_ping_up_src_ready');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_h');
  out.push(' sec');
  out.push(' sbc ping_char');
  out.push(' sta copy_count');
  out.push(' tax');
  out.push('prep_ping_up_copy_rows');
  out.push(' jsr copy_window');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_up_copy_rows');
  out.push(' ldx ping_char');
  out.push(' beq prep_ping_up_done');
  out.push('prep_ping_up_fill_rows');
  out.push(' jsr fill_window_blank');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_up_fill_rows');
  out.push('prep_ping_up_done');
  out.push(' jsr fill_vertical_blank_guard');
  out.push(' rts');
  out.push('');
  out.push('prepare_ping_down');
  out.push(' jsr set_src_frame_window');
  out.push(' jsr set_dst_back_window');
  out.push(' ldx ping_char');
  out.push(' beq prep_ping_down_fill_done');
  out.push('prep_ping_down_fill_rows');
  out.push(' jsr fill_window_blank');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_down_fill_rows');
  out.push('prep_ping_down_fill_done');
  out.push(' lda window_h');
  out.push(' sec');
  out.push(' sbc ping_char');
  out.push(' sta copy_count');
  out.push(' tax');
  out.push('prep_ping_down_copy_rows');
  out.push(' jsr copy_window');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prep_ping_down_copy_rows');
  out.push(' jsr fill_vertical_blank_guard');
  out.push(' rts');
  out.push('');
  out.push('prepare_up');
  out.push(' jsr set_src_front_window');
  out.push(' jsr add40_src');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_h');
  out.push(' sec');
  out.push(' sbc #$01');
  out.push(' sta copy_count');
  out.push(' tax');
  out.push(' beq prepare_up_last');
  out.push('prepare_up_rows');
  out.push(' jsr copy_window');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prepare_up_rows');
  out.push('prepare_up_last');
  out.push(' jsr set_src_front_window');
  out.push(' jsr copy_window');
  out.push(' jsr copy_vertical_wrap_guard');
  out.push(' rts');
  out.push('');
  out.push('prepare_down');
  out.push(' jsr set_src_front_window');
  out.push(' lda window_h');
  out.push(' sec');
  out.push(' sbc #$01');
  out.push(' sta copy_count');
  out.push(' tax');
  out.push(' beq prepare_down_last_ready');
  out.push('prepare_down_seek_last');
  out.push(' jsr add40_src');
  out.push(' dex');
  out.push(' bne prepare_down_seek_last');
  out.push('prepare_down_last_ready');
  out.push(' jsr set_dst_back_window');
  out.push(' jsr copy_window');
  out.push(' lda copy_count');
  out.push(' beq prepare_down_done');
  out.push(' jsr set_src_front_window');
  out.push(' jsr set_dst_back_window');
  out.push(' jsr add40_dst');
  out.push(' ldx copy_count');
  out.push('prepare_down_rows');
  out.push(' jsr copy_window');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prepare_down_rows');
  out.push('prepare_down_done');
  out.push(' jsr copy_vertical_wrap_guard');
  out.push(' rts');
  out.push('');
  out.push('prepare_left');
  out.push(' jsr set_src_front_window');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_w');
  out.push(' sec');
  out.push(' sbc #$01');
  out.push(' sta copy_count');
  out.push(' ldx window_h');
  out.push('prepare_left_rows');
  out.push(' ldy #$00');
  out.push(' lda (src_lo),y');
  out.push(' sta tmp_byte');
  out.push(' lda copy_count');
  out.push(' beq prepare_left_store');
  out.push(' jsr inc_src');
  out.push(' jsr copy_count_bytes');
  out.push(' jsr dec_src');
  out.push('prepare_left_store');
  out.push(' ldy copy_count');
  out.push(' lda tmp_byte');
  out.push(' sta (dst_lo),y');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prepare_left_rows');
  out.push(' rts');
  out.push('');
  out.push('prepare_right');
  out.push(' jsr set_src_front_window');
  out.push(' jsr set_dst_back_window');
  out.push(' lda window_w');
  out.push(' sec');
  out.push(' sbc #$01');
  out.push(' sta copy_count');
  out.push(' ldx window_h');
  out.push('prepare_right_rows');
  out.push(' ldy copy_count');
  out.push(' lda (src_lo),y');
  out.push(' sta tmp_byte');
  out.push(' lda copy_count');
  out.push(' beq prepare_right_store');
  out.push(' jsr inc_dst');
  out.push(' jsr copy_count_bytes');
  out.push(' jsr dec_dst');
  out.push('prepare_right_store');
  out.push(' ldy #$00');
  out.push(' lda tmp_byte');
  out.push(' sta (dst_lo),y');
  out.push(' jsr add40_src');
  out.push(' jsr add40_dst');
  out.push(' dex');
  out.push(' bne prepare_right_rows');
  out.push(' rts');
  out.push('');
  emitNumericTable(out,'duration_lo_table',durationLo);
  emitNumericTable(out,'duration_hi_table',durationHi);
  emitNumericTable(out,'type_table',types);
  emitNumericTable(out,'ticks_table',ticks);
  emitNumericTable(out,'pixels_table',px);
  emitNumericTable(out,'bg_table',bgs);
  if(d.ecm){emitNumericTable(out,'bg2_ecm_table',bg2Ecm);emitNumericTable(out,'bg3_ecm_table',bg3Ecm);emitNumericTable(out,'bg4_ecm_table',bg4Ecm);}
  emitNumericTable(out,'border_table',borders);
  emitNumericTable(out,'fg_table',fgs);
  emitNumericTable(out,'bank_table',banks);
  emitNumericTable(out,'window_w_table',windowWs);
  emitNumericTable(out,'window_h_table',windowHs);
  emitNumericTable(out,'window_off_lo_table',windowOffLo);
  emitNumericTable(out,'window_off_hi_table',windowOffHi);
  emitNumericTable(out,'max_x_lo_table',maxXLo);
  emitNumericTable(out,'max_x_hi_table',maxXHi);
  emitNumericTable(out,'max_y_lo_table',maxYLo);
  emitNumericTable(out,'max_y_hi_table',maxYHi);
  emitNumericTable(out,'guard_row_table',guardRows);
  emitNumericTable(out,'d011_base_table',d011bases);
  emitNumericTable(out,'d016_base_table',d016bases);
  emitNumericTable(out,'d016_horizontal_base_table',d016HorizontalBases);
  emitNumericTable(out,'frame_ptr_lo',ptrlo);
  emitNumericTable(out,'frame_ptr_hi',ptrhi);
  // TEST130: LVLLVL's built-in assembler rejects forward label expressions
  // in !byte (<frame_color_0 / >frame_color_0). The color data follows
  // all 1000-byte screen frames and the optional emitted BANK-specific native
  // animation records (5 bytes each) plus the terminating zero. TEST141
  // counts exact records to avoid shifting C64 color pointers.
  var animRecordCount=0;
  for(var ra=0;ra<d.nativeAnimations.length;ra++){
    if(d.nativeAnimations[ra].runtimeBankMask&1)animRecordCount++;
    if(d.nativeAnimations[ra].runtimeBankMask&2)animRecordCount++;
  }
  var animRecordsSize=animRecordCount?(animRecordCount*5+1):0;
  var firstColorAddr=0x4000+f.length*1000+animRecordsSize;
  var colorPtrLo=[],colorPtrHi=[];
  for(var ci=0;ci<f.length;ci++){
    var colorAddr=firstColorAddr+ci*1000;
    if(colorAddr+1000>0x10000)throw new Error('TEST130: datos de color exceden RAM C64 (64 KB). Reducir cantidad de frames.');
    colorPtrLo.push(colorAddr&255);
    colorPtrHi.push((colorAddr>>>8)&255);
  }
  emitNumericTable(out,'frame_color_ptr_lo',colorPtrLo);
  emitNumericTable(out,'frame_color_ptr_hi',colorPtrHi);
  // TEST134: treat any character without pixels in BOTH C64 banks as blank;
  // animated characters always take priority even if their first bitmap is empty.
  // This fixes the false classification of normal space ($20) as visible when
  // blank_char is the reserved scroller character ($ff).
  var animatedCharCodes={};
  for(var avi=0;avi<allAnimatedCodes.length;avi++)animatedCharCodes[allAnimatedCodes[avi]]=true;
  var charVisible=[];
  for(var code=0;code<256;code++){
    var visible=!!animatedCharCodes[code];
    for(var row=0;row<8&&!visible;row++){
      if(d.bank1[code*8+row]||d.bank2[code*8+row])visible=true;
    }
    charVisible.push(visible?1:0);
  }
  emitNumericTable(out,'character_visibility_table',charVisible);
  out.push('');
  // TEST142: always record the end of generated code so accidental overflow
  // into VIC charset $3000 cannot corrupt custom glyphs silently.
  out.push('test142_code_end');
  out.push('*=$3000');
  out.push('charset_bank1');emitBytes(out,d.bank1);
  out.push('*=$3800');
  out.push('charset_bank2');emitBytes(out,d.bank2);
  out.push('*=$4000');
  for(var fi=0;fi<f.length;fi++){
    out.push('frame_screen_'+fi);emitBytes(out,f[fi].screen);
  }
  if(d.nativeAnimations.length){
    out.push('; Native LVLLVL animation records: ticks, mutable counter, absolute address, type.');
    out.push('; BANK1 $3000, BANK2 $3800; equivalent motions in both charsets.');
    out.push('animated_chars_native_table');
    for(var ai=0;ai<d.nativeAnimations.length;ai++){
      var an=d.nativeAnimations[ai];
      for(var bi=0;bi<2;bi++){
        if(!(an.runtimeBankMask&(1<<bi)))continue;
        var charAddr=(bi?0x3800:0x3000)+(an.charCode*8);
        out.push(bytesLine([an.ticks,an.ticks,charAddr&255,(charAddr>>>8)&255,an.type]));
      }
    }
    out.push('!byte $00');
  }
  for(var fi=0;fi<f.length;fi++){
    out.push('frame_color_'+fi);emitBytes(out,f[fi].colors);
  }
  if(d.group155 && !d.group155.switchBank && d.group155.widthTiles===2 && d.group155.heightTiles===8 && d.group155.ticksPerFrame===1){
    // Approved TEST155 2x8 source and assembly unchanged.
    for(var cx155=0;cx155<2;cx155++){
      out.push('group155_col'+cx155+'_source');
      emitBytes(out,d.group155.columns[cx155].concat(d.group155.columns[cx155]));
    }
  }
  if(d.group155 && !d.group155.switchBank && !(d.group155.widthTiles===2 && d.group155.heightTiles===8 && d.group155.ticksPerFrame===1)){
    // TEST161: single visible charset, 6502 direct operations. No copies of
    // full fonts, and no character-bank switching or main-loop synchronization.
    var g161=d.group155,base161=g161.bank===2?0x3800:0x3000;
    var rows164=g161.heightTiles*8, colBytes164=rows164*2;
    // Protected blank tiles require the immutable 64-row original column:
    // their destination must remain blank, but the source must keep moving.
    // Only in this case reserve 128 bytes per column (64 rows duplicated).
    if(g161.hasProtected){
      out.push('*=$4800');
      for(var c161=0;c161<g161.widthTiles;c161++){
        out.push('group161_col'+c161);
        emitBytes(out,g161.columns[c161].concat(g161.columns[c161]));
      }
      // TEST164: place executable code exactly after variable-size source tables.
      out.push('*=$'+hex(0x4800+g161.widthTiles*colBytes164,4));
    }else{
      // Fast in-place rotation: no original source tables at all.
      out.push('*=$4800');
    }
    out.push('group161_tick_external');
    if(g161.hasProtected){
      out.push(' ldx group161_phase');
      for(var cx161=0;cx161<g161.widthTiles;cx161++)for(var cy161=0;cy161<g161.heightTiles;cy161++){
        if(g161.protectedCells[cx161][cy161])continue;
        var dst161=base161+g161.codes[cx161][cy161]*8;
        for(var row161=0;row161<8;row161++){
          out.push(' lda $'+hex(0x4800+cx161*colBytes164+cy161*8+row161,4)+',x');
          out.push(' sta $'+hex(dst161+row161,4));
        }
      }
    }else{
      // For each vertical column: preserve the first byte, shift all 64
      // in-place (including tile boundaries), then wrap the saved byte.
      // 8 cycles per byte moved. No phase LUT and zero runtime scratch buffers.
      for(var cx161=0;cx161<g161.widthTiles;cx161++){
        var first161=base161+g161.codes[cx161][0]*8;
        // TEST163: cache first TWO scanlines, then rotate each column UP 2 px.
        // Every one of 1024 destination bytes is written exactly once; no LUTs.
        out.push(' lda $'+hex(first161,4));
        out.push(' sta group161_temp');
        out.push(' lda $'+hex(first161+1,4));
        out.push(' sta group163_temp1');
        for(var cy161=0;cy161<g161.heightTiles;cy161++){
          var dst161=base161+g161.codes[cx161][cy161]*8;
          for(var row161=0;row161<6;row161++){
            out.push(' lda $'+hex(dst161+row161+2,4));
            out.push(' sta $'+hex(dst161+row161,4));
          }
          if(cy161<g161.heightTiles-1){
            var next161=base161+g161.codes[cx161][cy161+1]*8;
            out.push(' lda $'+hex(next161,4));
            out.push(' sta $'+hex(dst161+6,4));
            out.push(' lda $'+hex(next161+1,4));
            out.push(' sta $'+hex(dst161+7,4));
          }else{
            out.push(' lda group161_temp');
            out.push(' sta $'+hex(dst161+6,4));
            out.push(' lda group163_temp1');
            out.push(' sta $'+hex(dst161+7,4));
          }
        }
      }
    }
    out.push(' rts');
    if(!g161.hasProtected){out.push('group161_temp');out.push('!byte $00');out.push('group163_temp1');out.push('!byte $00');}
    out.push('group161_code_end');
  }

  // TEST379: preserve existing Map Scroll, frames and Color RAM assembler;
  // schedule group ticks in IRQ, update glyphs between map jobs in main loop.
  if(d.group379){
    var source379=out.join('\n')+'\n';
    var main379='main_loop\n lda patch_pending';
    if(source379.split(main379).length!==2)
      throw new Error('Group: main loop ASM anchor moved.');
    source379=source379.replace(main379,
      'main_loop\n lda group182_pending\n beq group379_map\n jsr group182_step\ngroup379_map\n lda patch_pending');
    var irq379='irq\n pha\n txa\n pha\n tya\n pha\n lda #$01\n sta $d019';
    if(source379.split(irq379).length!==2)
      throw new Error('Group: IRQ ASM anchor moved.');
    source379=source379.replace(irq379,irq379+'\n jsr group182_irq_tick');
    // Map/Color RAM reserves $35..$38; Group needs four separate ZP pointers.
    if(/^[a-zA-Z_][a-zA-Z_0-9]*=\$4[abcd]$/mi.test(source379))
      throw new Error('Group: $4A-$4D zero-page collision.');
    var groupAsm379=window.RICO_TEST186_HORIZONTAL.groupASM(d.group379,d.bank1,d.bank2);
    var v379=['src_lo','src_hi','dest_lo','dest_hi'];
    for(var j379=0;j379<4;j379++){
      var old379='group182_'+v379[j379]+'=$'+['35','36','37','38'][j379];
      var new379='group182_'+v379[j379]+'=$'+['4a','4b','4c','4d'][j379];
      if(groupAsm379.split(old379).length!==2)
        throw new Error('Group: worker zero-page convention changed: '+old379);
      groupAsm379=groupAsm379.replace(old379,new379);
    }
    if(!groupAsm379.includes('group182_irq_tick\n')||
       !groupAsm379.includes('group182_step\n')||
       !groupAsm379.includes('*=$a000\n'))
      throw new Error('Group: incomplete 6502 worker source.');
    // Real C64 memory collision: each frame occupies 1000 chars + 1000 colors.
    if(d.frames.length*2000>0x6000)
      throw new Error('Group: frame data overlaps $A000 worker RAM. No frames were removed.');
    window.RICO_TEST379_GROUP_DIRECTIONS.last={type:d.group379.type,
      bank:d.group379.bank,frames:d.frames.length,mapScroll:!!d.hasScroll,
      pixels:d.group379.pixels,ticks:d.group379.ticks,worker:'TEST186'};
    return source379+'\n'+groupAsm379+'\n';
  }
  return out.join('\n');
}
function assemblePRG(self,source){
  var assembler=g_app&&g_app.assembler;if(!assembler)throw new Error('Assembler de LVLLVL no disponible.');
  var result=assembler.assemble(source,0x0801);
  if(!result||!result.success){
    var msgs=[];if(result&&result.errors)for(var i=0;i<result.errors.length;i++)msgs.push(result.errors[i].message||String(result.errors[i]));
    throw new Error('Error ensamblando runtime TEST75'+(msgs.length?': '+msgs.join(' | '):'.'));
  }
  // TEST142: protecting the $3000 charset is mandatory if runtime jobs grow.
  if(assembler.labels&&assembler.labels.test142_code_end&&assembler.labels.test142_code_end.value>0x3000){
    var fastOverflow=new Error('TEST142: runtime no entra antes de $3000 (limite charset).');
    fastOverflow.fastCodeOverflow=true;throw fastOverflow;
  }
  if(assembler.labels&&assembler.labels.group161_code_end&&assembler.labels.group161_code_end.value>=0xC000)
    throw new Error('TEST164: el codigo del grupo supera la RAM segura disponible. Reducir caracteres o desactivar animacion de vacios.');
  var mem=assembler.getMemory(),start=result.start,end=result.end;
  var prg=new Uint8Array(2+(end-start));prg[0]=start&255;prg[1]=(start>>8)&255;
  for(var a=start,p=2;a<end;a++,p++)prg[p]=mem[a]&255;
  self.prg=prg;return prg;
}

// TEST59: TEST57 runtime + blank staging screen for clean MOVE IN transitions.
// TEST53/54 wrapped Graphic.setFrameDuration with a 512 clamp; replace it with the
// original LVLLVL semantics plus a 1024 clamp so values above 512 are actually stored.
if(typeof Graphic!=='undefined' && !Graphic.prototype.__rico55Duration1024){
  Graphic.prototype.__rico55Duration1024=true;
  Graphic.prototype.setFrameDuration=function(duration,frame){
    var theFrame=this.currentFrame;
    if(typeof frame!=='undefined')theFrame=frame;
    if(theFrame<0||theFrame>=this.frameCount)return;
    duration=parseInt(duration,10);
    if(isNaN(duration))duration=12;
    duration=Math.max(1,Math.min(1024,duration));
    this.frames[theFrame].duration=duration;
  };
}
if(typeof Frames!=='undefined' && !Frames.prototype.__rico55Duration1024){
  Frames.prototype.__rico55Duration1024=true;
  var rico55FramesInitEvents=Frames.prototype.initEvents;
  Frames.prototype.initEvents=function(){
    var r=rico55FramesInitEvents.apply(this,arguments);
    var el=document.getElementById('frameDuration');
    if(el){el.setAttribute('min','1');el.setAttribute('max','1024');el.setAttribute('step','1');el.title='Frame Duration: 1-1024 ticks';}
    return r;
  };
}
// Also patch an already-created frame duration control (script may load after UI creation).
try{
  var rico55DurationEl=document.getElementById('frameDuration');
  if(rico55DurationEl){rico55DurationEl.setAttribute('min','1');rico55DurationEl.setAttribute('max','1024');rico55DurationEl.setAttribute('step','1');rico55DurationEl.title='Frame Duration: 1-1024 ticks';}
}catch(e){}

var prev=ToPRGAdv.prototype.createPRG;
ToPRGAdv.prototype.createPRG=function(args){
  args=args||{};
  if(!supports(this,args))return prev.apply(this,arguments);
  try{
    var d=collect(this,args),source=buildSource(d),bytes;
    try{bytes=assemblePRG(this,source);}catch(ex){
      // Fall back to the last verified TEST141 runtime when fast unrolling
      // would intrude on the charset $3000. Never export corrupted glyphs.
      if(!ex.fastCodeOverflow)throw ex;
      console.warn('[RICO TEST143] Code space exhausted; using proven per-char fallback.');
      source=buildSource(d,{disableFastGroups:true});
      bytes=assemblePRG(this,source);
    }
    var fn=args.filename||(d.group379?'rico-group-'+d.group379.type+'-map-scroll.prg':(d.group155?(d.group155.switchBank?'rico-test171-switch-bank-'+d.group155.ticksPerFrame+'ticks.prg':'rico-test164-group-scroll-up-'+(d.group155.widthTiles*8)+'chars-1tick.prg'):'rico-map-scroll-frames.prg'));if(!/\.prg$/i.test(fn))fn+='.prg';
    console.log('[RICO TEST143 NATIVE CHAR 8x8 FAST IRQ] '+(d.hasScroll?'MAP SCROLL':'NO MAP SCROLL')+' '+d.nativeAnimations.length+' configured glyphs; exported '+d.frames.length+' frame(s).');
    if(args.download===false)return bytes;
    if(typeof window.download==='function'){window.download(bytes,fn,'application/prg');return bytes;}
    throw new Error('download() missing');
  }catch(e){
    console.error('[RICO TEST77]',e);
    alert('RICO TEST143: '+e.message);
    return false;
  }
};
window.RICO_TEST172_DUAL_NATIVE_SWITCH = {buildSource:buildSource,readGroup:readGroup155,collect:collect,collectNativeAnimations:collectNativeAnimations};
window.RICO_TEST171_SWITCH_BANK = {buildSource:buildSource,readGroup:readGroup155};
window.RICO_TEST164_COLUMNS_UP = {buildSource:buildSource,readGroup:readGroup155};
window.RICO_TEST163_COLUMNS_UP = window.RICO_TEST164_COLUMNS_UP;
window.RICO_TEST162_COLUMNS_UP = {buildSource:buildSource,readGroup:readGroup155};
window.RICO_TEST161_COLUMNS_UP = window.RICO_TEST162_COLUMNS_UP;
window.RICO_TEST155_COLUMNS_UP = {buildSource:buildSource,readGroup:readGroup155};
window.RICO_TEST77_PRG_MAP_SCROLL={buildSource:buildSource,maxFrames:MAX_FRAMES,pingPong:true,moveOut:true,moveIn:true,strictDoubleBuffer:true,generalFrameTransitions:true,phaseCorrected:true,windowIsViewport:true,scrollAreaIsSource:true,editorScreenPreserved:true,verticalGuardRow:true,horizontalCsel38:true,blankTransitionStage:true,continuousSingleFrame:true,maxDuration:1024};
window.RICO_TEST76_PRG_MAP_SCROLL=window.RICO_TEST77_PRG_MAP_SCROLL;
window.RICO_TEST75_PRG_MAP_SCROLL=window.RICO_TEST77_PRG_MAP_SCROLL;
window.RICO_TEST71_PRG_MAP_SCROLL=window.RICO_TEST77_PRG_MAP_SCROLL;
window.RICO_TEST70_PRG_MAP_SCROLL=window.RICO_TEST77_PRG_MAP_SCROLL;
window.RICO_TEST67_PRG_MAP_SCROLL=window.RICO_TEST77_PRG_MAP_SCROLL;
window.RICO_TEST64_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST63_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST60_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST59_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST57_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST56_PRG_MAP_SCROLL=window.RICO_TEST76_PRG_MAP_SCROLL;
window.RICO_TEST374_IMAGE_SCROLL={version:374,builds:0,last:null};
console.log('[RICO TEST155 GROUP UP 2x8 1T + RICO TEST143 NATIVE CHAR 8x8] no-map export fast UP/DOWN; TEST138 scroll gear unchanged.');
window.RICO_TEST376_GROUP_MAP={version:376,groupColorOptimizer:true,compatibleGroupMerge:true};
window.RICO_TEST379_GROUP_DIRECTIONS={version:379,last:null,source:'TEST186/247',mapScrollPreserved:true};
})();
