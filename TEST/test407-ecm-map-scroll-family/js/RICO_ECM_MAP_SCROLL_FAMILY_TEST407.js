/* TEST407 — C64 ECM for the 40x25 map-scroller family.
 * Explicitly export through the existing TEST379 native map-scroll scheduler:
 * Up/Down/Left/Right, map Ping Pong, Move and Move In, 1..32 frames.
 * Keeps original map scroll pixel/tick and frame-duration schedulers.
 * Does NOT replace large-map vertical, wide horizontal, or diagonal engines.
 * Those are separate routing families and need independent verification.
 *
 * This module is loaded only in the isolated TEST407 editor, after TEST406.
 */
(function(){
'use strict';
if(window.RICO_TEST407_MAP_ECM)return;
var engine=window.RICO_TEST172_DUAL_NATIVE_SWITCH;
var state={version:407,status:'READY',attempts:0,success:0,last:null,error:null};
var TYPES={'up':1,'down':2,'left':3,'right':4,
 'pingpong-left':5,'pingpong-right':6,'pingpong-up':7,'pingpong-down':8,
 'move-left':9,'move-right':10,'move-up':11,'move-down':12,
 'movein-left':13,'movein-right':14,'movein-up':15,'movein-down':16};
function hex(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function validColor(v,label){v=Number(v);
 if(!Number.isInteger(v)||v<0||v>15)throw Error('TEST407: invalid C64 color '+label+': '+v);
 return v;
}
function actualBG(layer,mode,cell,frame){
 var base=validColor(layer.getBackgroundColor(frame),'global BG');
 var code=Number(cell&&cell.t),raw=cell&&cell.bc;
 if(raw===undefined||raw===null||raw===false||raw===-1){
  if(mode==='c64ecm'&&Number.isInteger(code)&&code>=64){
   var slot=(code>>6)&3;
   return validColor(layer.getC64ECMColor&&layer.getC64ECMColor(slot,frame),'native ECM BG');
  }
  return base;
 }
 var x=Number(raw);
 if(mode==='c64ecm'&&x>=0&&x<4){
  if(x===0)return base;
  return validColor(layer.getC64ECMColor&&layer.getC64ECMColor(x,frame),'ECM BG slot');
 }
 return validColor(raw,'cell BG');
}
function hasActiveEffects(ts){
 var store=ts.getDocRecord&&ts.getDocRecord(),data=store&&store.data||{},
     groups=data.ricoGroupAnimationsV1||{};
 if(Object.keys(groups).some(function(k){return Array.isArray(groups[k])&&groups[k].some(function(g){return g&&g.type;});}))
  return true;
 var banks=[ts.tileData,data.ricoCharsetBank2&&data.ricoCharsetBank2.tileData];
 return banks.some(function(bank){return !!bank&&bank.some(function(t){
  var a=t&&t.props&&t.props.animated;
  return a!==undefined&&a!==null&&a!==false&&a!==''&&a!=='none';
 });});
}
function candidate(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,frames=g&&g.frames,
     layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!engine||!engine.collect||!engine.buildSource||!frames||frames.length<1||frames.length>32||
    !g.getGridWidth||!g.getGridHeight||g.getGridWidth()!==40||g.getGridHeight()!==25||
    !layer||!layer.getCell||!layer.getTileSet)return null;
 var mode=layer.getScreenMode&&layer.getScreenMode();
 if(mode!=='c64standard'&&mode!=='c64ecm')return null;
 var configs=frames.map(function(f){return f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type||'';});
 if(!configs.some(function(t){return !!TYPES[t];})||configs.some(function(t){return t&&!TYPES[t];}))return null;
 return{ed:ed,g:g,frames:frames,layer:layer,mode:mode,types:configs,args:args||{}};
}
function makePlan(profile,source){
 var ts=profile.layer.getTileSet(),frames=profile.frames,d=source,original=d.bank1;
 if(ts.getTileWidth()!==8||ts.getTileHeight()!==8)
  throw Error('TEST407: only C64 8x8 charsets.');
 if(frames.some(function(f){return Number(f.charsetBank||1)===2;}))
  throw Error('TEST407: BANK2 + ECM requires a dedicated combination test, no silent fallback.');
 if(hasActiveEffects(ts)||d.nativeAnimations&&d.nativeAnimations.length||
    d.group155||d.group379)
  throw Error('TEST407: Group/individual animation with ECM requires a combined compositor; no effects dropped.');
 var sid=window.RICO_TEST402_DIRECT_ECM;
 if(sid&&sid.sidActive&&sid.sidActive(profile.args))
  throw Error('TEST407: SID + ECM Map Scroll not verified; no monochrome fallback.');
 if(!original||original.length!==2048||!d.bank2||d.bank2.length!==2048)
  throw Error('TEST407: expected full C64 charset banks.');
 var counts={},pixelsByFrame=[],bgsByFrame=[],all={},globalBg=validColor(profile.layer.getBackgroundColor(0),'BG frame1');
 all[globalBg]=true;
 for(var f=0;f<frames.length;f++){
  var map=[],bg=[],record=profile.layer;
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
   var cell=record.getCell({frame:f,x:x,y:y})||{},
       raw=Number(cell.t),id=profile.mode==='c64ecm'?(raw&63):raw;
   if(!Number.isInteger(raw)||raw<0||raw>255||id<0||id>255)
    throw Error('TEST407: invalid glyph at frame '+(f+1)+' / '+x+','+y);
   var color=actualBG(record,profile.mode,cell,f);
   map.push(id);bg.push(color);all[color]=true;
   counts[id]=(counts[id]||0)+1;
  }
  pixelsByFrame.push(map);bgsByFrame.push(bg);
 }
 var allColors=Object.keys(all).map(Number).sort(function(a,b){return a-b;});
 if(allColors.length>4)
  throw Error('TEST407: '+allColors.length+' effective backgrounds. VIC-II ECM has only four.');
 var palette=[globalBg].concat(allColors.filter(function(c){return c!==globalBg;}));
 while(palette.length<4)palette.push(palette[palette.length-1]);
 var colorSlots={};
 for(var j=0;j<4;j++)if(colorSlots[palette[j]]===undefined)colorSlots[palette[j]]=j;
 // Merge only truly identical immutable 8-byte shapes in BOTH banks.
 // Physical glyph count is limited by VIC-II ECM to 64.
 var keys={},byGlyph={},representatives=[];
 function signature(code){
  var key='';
  for(var y=0;y<8;y++)key+=String.fromCharCode(d.bank1[code*8+y],d.bank2[code*8+y]);
  return key;
 }
 var codes=Object.keys(counts).map(Number).sort(function(a,b){return counts[b]-counts[a]||a-b;});
 for(var c=0;c<codes.length;c++){
  var code=codes[c],key=signature(code),assigned;
  if(Object.prototype.hasOwnProperty.call(keys,key))assigned=keys[key];
  else{assigned=representatives.length;representatives.push(code);keys[key]=assigned;}
  byGlyph[code]=assigned;
 }
 if(representatives.length>64)throw Error('TEST407: '+representatives.length+' distinct physical glyphs needed; ECM allows 64. Export cancelled, project unchanged.');
 // Reuse any existing blank or append a physical blank glyph when possible.
 var blank=-1;
 for(var k=0;k<representatives.length;k++){
  var orig=representatives[k],empty=true;
  for(var row=0;row<8;row++)
   if(d.bank1[orig*8+row]||d.bank2[orig*8+row]){empty=false;break;}
  if(empty){blank=k;break;}
 }
 if(blank<0){
  if(representatives.length===64)throw Error('TEST407: all 64 glyph slots are used, with no blank char for transitions.');
  blank=representatives.length;representatives.push(-1);
 }
 var b1=new Uint8Array(2048),b2=new Uint8Array(2048);
 for(var k=0;k<representatives.length;k++){
  var id=representatives[k];if(id<0)continue;
  for(var row=0;row<8;row++){
   b1[k*8+row]=d.bank1[id*8+row];
   b2[k*8+row]=d.bank2[id*8+row];
  }
 }
 // The CPU compositor indexes all 256 codes to decide if a cell is
 // transparent/blank, whereas the VIC-II reads only the first 64 glyphs.
 for(var quarter=1;quarter<4;quarter++){
  b1.set(b1.subarray(0,512),quarter*512);
  b2.set(b2.subarray(0,512),quarter*512);
 }
 for(var fi=0;fi<frames.length;fi++){
  var sc=d.frames[fi].screen;
  if(!sc||sc.length!==1000)throw Error('TEST407: source frame screen is not 40x25.');
  for(var idx=0;idx<1000;idx++){
   var phys=byGlyph[pixelsByFrame[fi][idx]],slot=colorSlots[bgsByFrame[fi][idx]];
   if(phys===undefined||slot===undefined)throw Error('TEST407: lost character/background in repacking.');
   sc[idx]=phys|(slot<<6);
  }
  d.frames[fi].bg=palette[0]; // $D021 is global; cell-specific backgrounds live in character bits.
 }
 d.bank1=b1;d.bank2=b2;d.blankChar=blank;
 return{data:d,palette:palette,frameCount:frames.length,glyphs:representatives.length,
  directions:profile.types,scrollPixels:frames.map(function(f){return f.ricoMapScrollV1&&f.ricoMapScrollV1.pixelsPerStep;})};
}
function patchASM(source,plan){
 if(typeof source!=='string')throw Error('TEST407: no native ASM source.');
 var t='d011_base_table\n',end='\nd016_base_table';
 var start=source.indexOf(t),stop=source.indexOf(end,start);
 if(start<0||stop<start||source.indexOf(t,start+1)!==-1)
  throw Error('TEST407: native D011 table could not be identified uniquely.');
 var section=source.slice(start+t.length,stop);
 var values=(section.match(/\$[0-9a-f]{2}/gi)||[]).map(function(x){return parseInt(x.slice(1),16);});
 if(values.length!==plan.frameCount)throw Error('TEST407: D011 table frame count mismatch.');
 var updated=section.replace(/\$[0-9a-f]{2}/gi,function(x){return hex(parseInt(x.slice(1),16)|0x40);});
 source=source.slice(0,start+t.length)+updated+source.slice(stop);
 // The two persistent additional color registers are initialized whenever
 // load_frame sets $D021. Do not change any $D011 runtime fine-scroll phases.
 var write=' sta $d021\n',hits=source.split(write).length-1;
 if(hits<1)throw Error('TEST407: no VIC background initialization found.');
 var addon=' lda #'+hex(plan.palette[1])+'\n sta $d022\n'+
  ' lda #'+hex(plan.palette[2])+'\n sta $d023\n'+
  ' lda #'+hex(plan.palette[3])+'\n sta $d024\n';
 source=source.split(write).join(write+addon);
 return source;
}
function assemble(self,asm){
 var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!a||!a.assemble)throw Error('TEST407: C64 assembler unavailable.');
 var out=a.assemble(asm,0x0801);
 if(!out||!out.success)throw Error('TEST407 assembler: '+(out&&out.errors||[]).map(function(e){return e.message||String(e);}).join('; '));
 var memory=a.getMemory(),bytes=new Uint8Array(2+out.end-out.start);
 bytes[0]=out.start&255;bytes[1]=out.start>>8;
 for(var addr=out.start;addr<out.end;addr++)bytes[addr-out.start+2]=memory[addr]&255;
 self.prg=bytes;return bytes;
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var candidate407=candidate(this,args);
  if(!candidate407)return previous.apply(this,arguments);
  state.attempts++;state.error=null;state.status='BUILDING';
  try{
   var data=engine.collect(this,args||{});
   var plan=makePlan(candidate407,data);
   var asm=patchASM(engine.buildSource(plan.data),plan);
   var prg=assemble(this,asm);
   state.success++;state.status='ASSEMBLED / VICE PENDING';
   state.last={engine:'TEST379 ECM',directions:plan.directions,frames:plan.frameCount,
    palette:plan.palette,physicalGlyphs:plan.glyphs,prgBytes:prg.length};
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('TEST407: download not available.');
    window.download(prg,'RICO_TEST407_ECM_MAP_40X25.prg','application/prg');
   }
   return prg;
  }catch(e){
   state.status='FAILED';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[RICO TEST407]',e);
   if(window.alert)window.alert('TEST407 ECM Map Scroll: '+state.error);
   return false;
  }
 };
 return true;
}
window.RICO_TEST407_MAP_ECM={version:407,state:state,candidate:candidate,
 makePlan:makePlan,patchASM:patchASM,types:TYPES,install:install};
install();
})();
