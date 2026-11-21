/* TEST398 — C64 ECM export for static frames followed by horizontal scroll.
 * NINE OK.json: Standard 52x25, 11 frames (10 still + 1 Right scroll),
 * 34 C64 8x8 glyphs (IDs 0..44), palette BG 6/14/15/12, foreground 0.
 *
 * Its editor's per-cell background colors cannot appear in standard Text
 * mode: $d021 is global. C64 Extended Background Color Mode uses the top
 * two character-code bits to select $d021..$d024. The 64-character ECM
 * limit is satisfied by this existing project.
 *
 * This adapter leaves the project in its original Standard editor mode,
 * DOES NOT rewrite the JSON, the 11 frame-data arrays, Scroll Areas, charset
 * banks or the successful horizontal timing. Only temporary export frames
 * passed through TEST186->TEST205/206 and their generated ASM are changed.
 * Unsupported projects delegate unchanged to previously established paths.
 */
(function(){
'use strict';
if(window.RICO_TEST398_ECM_MULTIFRAME)return;
var H=window.RICO_TEST186_HORIZONTAL;
var originalExport=typeof ToPRGAdv!=='undefined'&&ToPRGAdv.prototype.createPRG;
var originalCollect=H&&H.collect,originalBuild=H&&H.build;
var state={version:398,enabled:true,installed:false,attempts:0,converted:0,
  last:null,error:null};
function count(s,fragment){return s.split(fragment).length-1;}
function replaceOnce(s,from,to,label){
 if(count(s,from)!==1)throw Error('TEST398: '+label+' ASM changed ('+count(s,from)+' matches). No monochrome fallback was generated.');
 return s.replace(from,to);
}
function palettePlan(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!g||!l||!g.frames||g.frames.length!==11||g.getGridWidth()!==52||g.getGridHeight()!==25)return null;
 var mode=l.getScreenMode&&l.getScreenMode();
 if(mode!=='c64standard'&&!(typeof TextModeEditor!=='undefined'&&mode===TextModeEditor.Mode.C64STANDARD))return null;
 if(l.getCellWidth&&l.getCellWidth()!==8||l.getCellHeight&&l.getCellHeight()!==8)return null;
 var ts=l.getTileSet&&l.getTileSet();
 if(!ts||!ts.tileData)return null;
 if(ts.getTileWidth&&ts.getTileWidth()!==8||ts.getTileHeight&&ts.getTileHeight()!==8)return null;
 if(args&&(args.sidData||args.music||args.sid||args.mode==='extended'))return null;
 var colors={},ids={},frames=g.frames;
 for(var i=0;i<frames.length;i++){
  var f=frames[i]||{},cfg=f.ricoMapScrollV1||{},direction=cfg.type||'';
  if(i===frames.length-1){if(direction!=='right'&&direction!=='left')return null;}
  else if(direction)return null;
  if(f.charsetBank===2)return null;
  var ww=f.ricoWindowDimensionV1||{},area=f.ricoScrollAreaV1||{};
  if(ww.height!==25||(ww.width!==40&&ww.width!==41)||!Number.isInteger(ww.x)||ww.x<0||ww.x+40>52)return null;
  if(i===frames.length-1&&(!Number.isInteger(area.width)||area.width<40||
    area.x<0||area.y<0||area.x+area.width>52||area.y+area.height>25))return null;
  var mainBg=Number(l.getBackgroundColor?l.getBackgroundColor(i):l.frames&&l.frames[i]&&l.frames[i].bgColor);
  if(!Number.isInteger(mainBg)||mainBg<0||mainBg>15)return null;
  if(i===0)colors['global']=mainBg;
  if(mainBg!==colors.global)return null;
  for(var y=0;y<25;y++)for(var x=0;x<52;x++){
   var cell=l.getCell({x:x,y:y,frame:i})||{};
   var id=Number(cell.t),bc=Number(cell.bc);
   if(!Number.isInteger(id)||id<0||id>=64)return null;
   if(!ts.tileData[id]||!ts.tileData[id].data)return null;
   var bg=cell.bc===-1||cell.bc===undefined||cell.bc===null?mainBg:bc;
   if(!Number.isInteger(bg)||bg<0||bg>15)return null;
   colors[bg]=true;ids[id]=true;
  }
 }
 var extra=Object.keys(colors).filter(function(x){return x!=='global';}).map(Number)
   .filter(function(x){return x!==colors.global;}).sort(function(a,b){return a-b;});
 var bgList=[colors.global].concat(extra);
 if(bgList.length<=1||bgList.length>4)return null;
 while(bgList.length<4)bgList.push(bgList[bgList.length-1]);
 var slots={};for(var j=0;j<4;j++)if(slots[bgList[j]]===undefined)slots[bgList[j]]=j;
 return{backgrounds:bgList,slots:slots,glyphCount:Object.keys(ids).length,
  screenWidth:52,frames:frames.length,mode:'C64 ECM'};
}
var context=null;
function encode(self,data){
 if(!context)return data;
 var ed=self.editor,g=ed.graphic,frame=g.frames[0],layer=ed.layers.getSelectedLayerObject(),
  area=frame.ricoScrollAreaV1||{},windowRect=frame.ricoWindowDimensionV1||{};
 var width=data.areaWidth,sourceX=Number(area.x),sourceY=Number(windowRect.y);
 if(!Number.isInteger(width)||width<40||width>52||
   !Number.isInteger(sourceX)||!Number.isInteger(sourceY)||
   sourceX+width>g.getGridWidth()||sourceY+25>g.getGridHeight()||
   data.map.length!==width*50||data.colors.length!==width*50)
  throw Error('TEST398: unexpected horizontal source geometry: cannot encode ECM.');
 var encoded=data.map.slice(),foreground=data.colors.slice();
 for(var y=0;y<25;y++)for(var x=0;x<width;x++){
  var index=y*width,xGlobal=sourceX+x,c=layer.getCell({x:xGlobal,y:sourceY+y,frame:0})||{},
   t=Number(c.t),effectiveBG=c.bc===undefined||c.bc===null||c.bc===-1?
     context.backgrounds[0]:Number(c.bc),slot=context.slots[effectiveBG];
  if(!Number.isInteger(t)||t<0||t>63||slot===undefined)
   throw Error('TEST398: unsupported tile/background at x'+xGlobal+' y'+(sourceY+y));
  // Native TEST186 doubles each source row for its horizontal wrap engine.
  var code=t|(slot<<6),a=index+(y*width)+x,b=a+width;
  encoded[a]=code;encoded[b]=code;
 }
 data.map=encoded;
 data.colors=foreground;
 data.bg=context.backgrounds[0];
 context.collected++;
 return data;
}
function inject(asm){
 if(!context)return asm;
 var ecmmode=' lda #$1b\n sta $d011';
 asm=replaceOnce(asm,ecmmode,' lda #$5b\n sta $d011','VIC-II D011 video mode');
 // Explicitly load all three other ECM background registers; $d021 is
 // already loaded from the first frame and the multiframe commit table.
 var anchor=' sta $d021\n';
 var colors=context.backgrounds;
 asm=replaceOnce(asm,anchor,anchor+
  ' lda #$'+colors[1].toString(16).padStart(2,'0')+'\n sta $d022\n'+
  ' lda #$'+colors[2].toString(16).padStart(2,'0')+'\n sta $d023\n'+
  ' lda #$'+colors[3].toString(16).padStart(2,'0')+'\n sta $d024\n',
  'ECM palette register initialization');
 context.built++;
 return asm;
}
function install(){
 if(!H||typeof originalExport!=='function'||typeof originalCollect!=='function'||typeof originalBuild!=='function')return false;
 if(state.installed)return true;
 function collect398(self){return encode(self,originalCollect.apply(this,arguments));}
 function build398(source){return inject(originalBuild.apply(this,arguments));}
 // Install these helpers PERMANENTLY but transform only inside our own
 // synchronous createPRG scope. This avoids undoing other wrappers.
 H.collect=collect398;H.build=build398;
 ToPRGAdv.prototype.createPRG=function(args){
  if(!state.enabled||context)return originalExport.apply(this,arguments);
  var plan=null;
  try{plan=palettePlan(this,args);}catch(e){
    state.error='Preflight: '+String(e&&e.message||e);
    return originalExport.apply(this,arguments);
  }
  if(!plan)return originalExport.apply(this,arguments);
  state.attempts++;
  context=Object.assign({},plan,{collected:0,built:0});
  var oldContext=context;
  state.error=null;
  try{
   // Prevent a partially converted or unrelated exporter from downloading
   // a standard-mode PRG before our ECM verification has completed.
   var opts=Object.assign({},args||{},{download:false});
   var result=originalExport.call(this,opts);
   if(result===false){
    state.error='Existing PRG exporter returned false; no ECM PRG confirmed.';
    return result;
   }
   if(!result||typeof result.length!=='number'||result.length<3)
    throw Error('TEST398: exporter did not return a valid PRG byte array.');
   if(oldContext.collected!==plan.frames||oldContext.built<1)
    throw Error('TEST398: ECM collected '+oldContext.collected+
      '/'+plan.frames+' frames, generated '+oldContext.built+
      ' ECM ASM sources. Export route not supported.');
   state.converted++;
   state.last={mode:plan.mode,glyphCount:plan.glyphCount,
    backgrounds:plan.backgrounds.slice(),frames:oldContext.collected,
    asmBuilds:oldContext.built,prgBytes:result.length};
   console.info('[RICO TEST398] Exported 11-frame horizontal ECM PRG',state.last);
   if(!args||args.download!==false){
    if(typeof window.download!=='function')
      throw Error('TEST398: window.download is unavailable.');
    var filename=args&&args.filename||'rico-horizontal-ecm-test398.prg';
    if(!/\.prg$/i.test(filename))filename+='.prg';
    window.download(result,filename,'application/prg');
   }
   return result;
  }catch(e){
   state.error=String(e&&e.message||e);
   console.error('[RICO TEST398] ECM export failed; original project remains unchanged',e);
   if(typeof window.alert==='function')window.alert('TEST398 ECM Export: '+state.error);
   return false;
  }finally{context=null;}
 };
 state.installed=true;return true;
}
window.RICO_TEST398_ECM_MULTIFRAME={version:398,state:state,
 eligible:palettePlan,install:install};
if(!install())console.warn('[RICO TEST398] Horizontal engine not ready');
})();