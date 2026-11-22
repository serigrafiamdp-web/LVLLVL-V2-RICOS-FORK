/* TEST400 - Direct C64 ECM export of verified NINE OK-compatible projects.
 * No more indirect ToPRGAdv -> TEST205/TEST206 -> TEST186 hook dependency.
 * Call tested TEST206.collect/pack/build directly, encode per-cell backgrounds
 * into character-code bits 6..7 BEFORE the compact frames are packed, then
 * patch the final assembled code to enable ECM and initialize D021..D024.
 * All actual editor frames, scroll, window, and glyph pixels remain unchanged.
 * Restricted to 11 frames, 52x25 Screen, 10 still + 1 horizontal scrolling,
 * <=64 physical C64 glyphs, no music or group effects, exactly four BG colors.
 */
(function(){
'use strict';
if(window.RICO_TEST400_DIRECT_ECM)return;
var engine=window.RICO_TEST206_COMPACT_FRAMES;
var state={version:400,route:'DIRECT TEST206 ECM',attempts:0,success:0,
  phase:'READY',last:null,lastError:null};
function hex(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function asCode(v){return Number(v);}
function isECM(mode){return mode==='c64ecm';}
function isCompatibleVideo(mode){return mode==='c64standard'||isECM(mode);}
function sidActive(args){
 if(!args)return false;
 if(args.sidData||args.sid||args.musicData)return true;
 var v=args.music;
 if(v!==undefined&&v!==null&&v!==false&&v!==0&&
   v!==''&&v!=='no'&&v!=='none'&&v!=='off'&&v!=='false')return true;
 // If the user explicitly chose Music: No in the PRG dialog,
 // an unrelated SID player state must not suppress the colour export.
 return false;
}
function frameBg(layer,n){return Number(layer.getBackgroundColor(n));}
function effectiveBG(layer,n,c,mode,main){
 var t=Number(c.t),v=c.bc;
 if(v===undefined||v===null||v===false||v===-1){
   if(isECM(mode)&&(t>>6)>0){
     var register=t>>6;
     return Number(layer.getC64ECMColor&&layer.getC64ECMColor(register,n));
   }
   return main;
 }
 var raw=Number(v);
 if(isECM(mode)&&raw>=0&&raw<=3){
   if(raw===0)return main;
   return Number(layer.getC64ECMColor&&layer.getC64ECMColor(raw,n));
 }
 return raw;
}
function identify(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,
     l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!g||!fs||fs.length!==11||g.getGridWidth()!==52||g.getGridHeight()!==25||!l)return null;
 var mode=l.getScreenMode&&l.getScreenMode();
 if(!isCompatibleVideo(mode)||!l.getCell||!l.getTileSet)return null;
 for(var i=0;i<fs.length;i++){
  var cfg=fs[i]&&fs[i].ricoMapScrollV1||{},dir=cfg.type||'';
  if(i<10&&dir)return null;
  if(i===10&&dir!=='right'&&dir!=='left')return null;
 }
 // The same glyph bank is shared by all 11 frames.
 if(fs.some(function(f){return f.charsetBank===2;}))return null;
 return{g:g,ed:ed,frames:fs,layer:l,mode:mode,args:args||{}};
}
function analyze(profile){
 var fs=profile.frames,layer=profile.layer,mode=profile.mode;
 var ts=layer.getTileSet(),tiles=ts&&ts.tileData;
 if(!tiles||tiles.length<64||ts.getTileWidth&&ts.getTileWidth()!==8||
  ts.getTileHeight&&ts.getTileHeight()!==8)
  throw Error('The current Tile Set must be 8x8 with 64 available glyphs.');
 var bg=frameBg(layer,0),allBG={},glyphs={},fg={};
 if(!Number.isInteger(bg)||bg<0||bg>15)throw Error('Invalid C64 global background.');
 for(var n=0;n<11;n++){
  if(frameBg(layer,n)!==bg)
   throw Error('Each frame has a different global background; cannot share one ECM palette.');
  var f=fs[n],win=f.ricoWindowDimensionV1||{},area=f.ricoScrollAreaV1||{};
  if(win.height!==25||(win.width!==40&&win.width!==41)||!Number.isInteger(win.x)||
    win.x<0||win.x+40>52)
   throw Error('Frame '+(n+1)+' requires a 40/41x25 Window inside its Screen.');
  if(n===10&&(!Number.isInteger(area.x)||!Number.isInteger(area.width)||
    !Number.isInteger(area.y)||!Number.isInteger(area.height)||
    area.x<0||area.y<0||area.width<40||area.height<25||
    area.x+area.width>52||area.y+area.height>25))
   throw Error('Final Scroll Area cannot contain the C64 source.');
  for(var y=0;y<25;y++)for(var x=0;x<52;x++){
   var c=layer.getCell({frame:n,x:x,y:y})||{},raw=Number(c.t),
    id=isECM(mode)?raw&63:raw,
    color=effectiveBG(layer,n,c,mode,bg);
   if(!Number.isInteger(raw)||raw<0||raw>255||id<0||id>=64)
    throw Error('Frame '+(n+1)+' has character outside the ECM 0-63 glyph set at '+x+','+y);
   if(!Number.isInteger(color)||color<0||color>15)
    throw Error('Frame '+(n+1)+' has unsupported background at '+x+','+y+': '+color);
   if(!tiles[id]||!tiles[id].data)
    throw Error('Missing physical glyph '+id);
   glyphs[id]=true;allBG[color]=true;fg[Number(c.fc)]=true;
  }
 }
 var colors=Object.keys(allBG).map(Number).sort(function(a,b){return a-b;});
 if(colors.length!==4)
  throw Error('This scene has '+colors.length+' effective backgrounds; TEST400 expects four.');
 if(colors.indexOf(bg)<0)throw Error('Global background not found in the map.');
 var palette=[bg].concat(colors.filter(function(c){return c!==bg;}));
 var slots={};for(var j=0;j<palette.length;j++)slots[palette[j]]=j;
 return{palette:palette,slots:slots,glyphs:Object.keys(glyphs).length,
  foreground:Object.keys(fg).map(Number),globalBG:bg};
}
function encodeCollected(profile,plan,frames){
 var layer=profile.layer,fs=profile.frames;
 if(!Array.isArray(frames)||frames.length!==11)
  throw Error('TEST206 did not collect the complete 11-frame sequence.');
 var codeChanges=0,encodedCells=0;
 for(var n=0;n<frames.length;n++){
  var d=frames[n],map=d.map,colors=d.colors,world=fs[n].ricoScrollAreaV1||{},
      ww=fs[n].ricoWindowDimensionV1||{},width=d.areaWidth;
  // TEST206 synthesizes a 40x25 Scroll Area for each static frame.
  var xStart=n<10?ww.x:world.x,yStart=ww.y||0;
  if(!Number.isInteger(width)||width<40||width>52||
      !Array.isArray(map)||map.length!==width*50||
      !Array.isArray(colors)||colors.length!==width*50||
      xStart<0||xStart+width>52||yStart+25>25)
   throw Error('Frame '+(n+1)+' does not have the expected TEST206 doubled-row geometry.');
  for(var y=0;y<25;y++){
   for(var x=0;x<width;x++){
    var c=layer.getCell({frame:n,x:xStart+x,y:yStart+y})||{},
      raw=asCode(c.t),glyph=isECM(profile.mode)?raw&63:raw,
      bg=effectiveBG(layer,n,c,profile.mode,plan.globalBG),
      slot=plan.slots[bg];
    if(!Number.isInteger(glyph)||glyph<0||glyph>63||slot===undefined)
     throw Error('ECM character/background cannot be represented at frame '+(n+1)+' x'+x+' y'+y);
    var code=glyph|(slot<<6),index=y*width*2+x;
    if(map[index]!==code)codeChanges++;
    map[index]=code;map[index+width]=code;
    encodedCells++;
   }
  }
  d.bg=plan.globalBG;
 }
 return{encodedCells:encodedCells,changedCellCodes:codeChanges};
}
function replaceRequired(src,a,b,label){
 var first=src.indexOf(a);
 if(first<0)throw Error('TEST400 ASM anchor missing: '+label);
 if(src.indexOf(a,first+a.length)>=0)
  throw Error('TEST400 ASM anchor repeated: '+label);
 return src.slice(0,first)+b+src.slice(first+a.length);
}
function patchASM(source,palette){
 var from='apply_horizontal\n lda fine_pos\n and #$07\n sta $d016\n lda #$1b\n sta $d011';
 var to='apply_horizontal\n lda fine_pos\n and #$07\n sta $d016\n lda #$5b\n sta $d011';
 source=replaceRequired(source,from,to,'VIC-II ECM on every scroll update');
 var marker=' lda #'+hex(palette[0])+'\n sta $d021';
 var replacement=marker+'\n lda #'+hex(palette[1])+'\n sta $d022'+
  '\n lda #'+hex(palette[2])+'\n sta $d023'+
  '\n lda #'+hex(palette[3])+'\n sta $d024';
 source=replaceRequired(source,marker,replacement,'background palette initialization');
 if(source.indexOf('frame205_bg')<0||source.indexOf('unpack_frame206')<0)
  throw Error('TEST206 frame scheduler / decompressor is missing.');
 return source;
}
function matches(arr,pattern){
 outer:for(var i=2;i<=arr.length-pattern.length;i++){
  for(var j=0;j<pattern.length;j++)if(arr[i+j]!==pattern[j])continue outer;
  return true;
 }return false;
}
function auditBinary(bytes,p){
 var d011=matches(bytes,[0xa9,0x5b,0x8d,0x11,0xd0]);
 var init=p.slice(1).every(function(c,j){
  return matches(bytes,[0xa9,c,0x8d,0x22+j,0xd0]);
 });
 return{ECM_D011:d011,paletteD022to24:init,valid:!!(d011&&init)};
}
function assemble(src){
 var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!a||typeof a.assemble!=='function')throw Error('Native LVLLVL assembler is unavailable.');
 var result=a.assemble(src,0x0801);
 if(!result||!result.success)
  throw Error('TEST400 assembly failed: '+((result&&result.errors)||[]).map(function(x){return x.message||String(x)}).join(' | '));
 var mem=a.getMemory(),bytes=new Uint8Array(2+result.end-result.start);
 bytes[0]=result.start&255;bytes[1]=result.start>>8&255;
 for(var i=result.start;i<result.end;i++)bytes[2+i-result.start]=mem[i]&255;
 return bytes;
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!engine||!engine.collect||
   !engine.pack||!engine.build){state.phase='ENGINE UNAVAILABLE';return false;}
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var profile=identify(this,args||{});
  if(!profile){
    var g=this&&this.editor&&this.editor.graphic,
        fs=g&&g.frames||[];
    // A copy of NINE OK may have been switched to an unsupported editor
    // screen mode. Report that explicitly instead of silently exporting
    // another 2-colour PRG from the older routes.
    if(g&&g.getGridWidth&&g.getGridHeight&&
       g.getGridWidth()===52&&g.getGridHeight()===25&&fs.length===11&&
       fs.slice(0,10).every(function(f){return !f.ricoMapScrollV1||!f.ricoMapScrollV1.type;})&&
       fs[10]&&fs[10].ricoMapScrollV1&&
       (fs[10].ricoMapScrollV1.type==='right'||fs[10].ricoMapScrollV1.type==='left')){
      state.phase='UNSUPPORTED VIDEO MODE';
      state.lastError='This project matches NINE OK layout, but the Grid layer is not C64 Standard or C64 ECM. No monochrome PRG was exported.';
      if(window.alert)window.alert('TEST400 ECM Export: '+state.lastError);
      return false;
    }
    return previous.apply(this,arguments);
  }
  if(sidActive(args))return previous.apply(this,arguments);
  // This project's intention is full colour; ignore the legacy
  // PRG dialog's Standard/Multicolor/Monochrome setting for this exact
  // 4-background-compatible design. No editor mode is changed.
  state.attempts++;state.lastError=null;state.phase='ANALYZING';
  try{
   var p=analyze(profile);
   state.phase='COLLECTING';
   var frames=engine.collect(this);
   state.phase='ENCODING ECM';
   var stats=encodeCollected(profile,p,frames);
   state.phase='PACKING';
   var packed=engine.pack(frames);
   state.phase='BUILDING ECM ASM';
   var asm=patchASM(engine.build({frames:frames,packed:packed}),p.palette);
   state.phase='ASSEMBLING';
   var prg=assemble(asm),audit=auditBinary(prg,p.palette);
   if(!audit.valid)throw Error('Generated PRG did not contain all ECM video/palette instructions.');
   this.prg=prg;state.success++;state.phase='ASSEMBLED AND VERIFIED';
   state.last={route:state.route,frames:11,
     palette:p.palette,glyphCount:p.glyphs,screen:'52x25',window:'40x25',
     actualCells:stats.encodedCells,remappedCodes:stats.changedCellCodes,
     prgBytes:prg.length,scrollType:profile.frames[10].ricoMapScrollV1.type,
     binaryAudit:audit,filename:'RICO_TEST400_ECM_11FRAMES.prg',
     selectedDialogMode:args&&args.mode||'unspecified'};
   console.info('[RICO TEST400] ECM PRG verified',state.last);
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('The PRG download function is unavailable.');
    window.download(prg,'RICO_TEST400_ECM_11FRAMES.prg','application/prg');
   }
   return prg;
  }catch(e){
   state.phase='FAILED';state.lastError=String(e&&e.message||e);
   console.error('[RICO TEST400] Direct ECM export failed',e);
   if(window.alert)window.alert('TEST400 ECM Export: '+state.lastError);
   // Never silently fall back to monochrome for this design.
   return false;
  }
 };
 state.phase='READY';return true;
}
window.RICO_TEST400_DIRECT_ECM={version:400,state:state,
 identify:identify,analyze:analyze,encode:encodeCollected,patchASM:patchASM,
 auditBinary:auditBinary,install:install};
if(!install())console.warn('[RICO TEST400] TEST206 engine unavailable');
})();
