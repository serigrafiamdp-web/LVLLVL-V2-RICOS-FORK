/* TEST408 — real Screen/Window/Scroll Area route bridge for ECM Map Scroll.
 * Fixes TEST407's silent non-match on 52x25 + multiple frames. The export
 * uses *existing* TEST379 and TEST363 schedulers, not a static PRG fallback.
 * In original artwork, nothing is cropped/overwritten or saved back.
 */
(function(){
'use strict';
if(window.RICO_TEST408_ECM_ROUTE)return;
var cardinal=window.RICO_TEST407_MAP_ECM,
    engine=window.RICO_TEST172_DUAL_NATIVE_SWITCH,
    diagonal=window.RICO_TEST363_DIAGONAL_MULTIFRAME,
    state={version:408,status:'READY',attempts:0,success:0,last:null,error:null};
var CARD={up:1,down:1,left:1,right:1,
 'pingpong-up':1,'pingpong-down':1,'pingpong-left':1,'pingpong-right':1,
 'move-up':1,'move-down':1,'move-left':1,'move-right':1,
 'movein-up':1,'movein-down':1,'movein-left':1,'movein-right':1};
var DIAG={'diag-up-left':1,'diag-up-right':1,
 'diag-down-left':1,'diag-down-right':1};
function hx(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function c64(v,why){v=Number(v);if(!Number.isInteger(v)||v<0||v>15)throw Error('TEST408: C64 color '+why+' = '+v);return v;}
function bg(layer,mode,c,frame){
 var base=c64(layer.getBackgroundColor(frame),'global BG'),t=Number(c.t),v=c.bc;
 if(v===undefined||v===null||v===-1||v===false){
  if(mode==='c64ecm'&&t>=64){
   var slot=(t>>6)&3;
   return c64(layer.getC64ECMColor&&layer.getC64ECMColor(slot,frame),'ECM slot '+slot);
  }
  return base;
 }
 if(mode==='c64ecm'&&Number(v)>=0&&Number(v)<=3){
  if(Number(v)===0)return base;
  return c64(layer.getC64ECMColor&&layer.getC64ECMColor(Number(v),frame),'ECM background slot');
 }
 return c64(v,'cell BG');
}
function baseline(self){
 var e=self&&self.editor,g=e&&e.graphic,frames=g&&g.frames,
    layer=e&&e.layers&&e.layers.getSelectedLayerObject&&e.layers.getSelectedLayerObject();
 if(!g||!frames||!frames.length||!layer||!layer.getCell||!layer.getTileSet)return null;
 var mode=layer.getScreenMode&&layer.getScreenMode();
 if(mode!=='c64standard'&&mode!=='c64ecm'&&mode!=='textmode'&&mode!=='standard'&&mode!=='text')return null;
 var types=frames.map(function(f){return (f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type)||'';});
 return{e:e,g:g,fs:frames,layer:layer,types:types,mode:mode,
   width:g.getGridWidth(),height:g.getGridHeight()};
}
function cardBridge(prof){
 // TEST406 PASS owns horizontal-only maps. Never hijack that validated export.
 var vertical={'up':1,'down':1,'pingpong-up':1,'pingpong-down':1,
  'move-up':1,'move-down':1,'movein-up':1,'movein-down':1};
 return !!cardinal&&!!engine&&prof.width>40&&prof.height===25&&prof.fs.length<=32&&
  prof.types.some(function(t){return vertical[t];})&&
  prof.types.every(function(t){return !t||!!CARD[t];});
}
function diagonalBridge(prof){
 return !!diagonal&&!!diagonal.collect&&!!diagonal.build&&prof.fs.length>=2&&prof.fs.length<=32&&
  prof.types.some(function(t){return DIAG[t];})&&
  prof.types.every(function(t){return !t||!!DIAG[t];});
}
function noEffects(p,args){
 var ts=p.layer.getTileSet(),r=ts.getDocRecord&&ts.getDocRecord(),
     d=r&&r.data||{},groups=d.ricoGroupAnimationsV1||{},sid=window.RICO_TEST402_DIRECT_ECM;
 if(Object.keys(groups).some(function(k){return Array.isArray(groups[k])&&groups[k].some(function(x){return x&&x.type;});}))
  throw Error('TEST408: Group Animate + ECM Map Scroll needs a combined exporter. No effect omitted.');
 if([ts.tileData,d.ricoCharsetBank2&&d.ricoCharsetBank2.tileData].some(function(b){
    return b&&b.some(function(t){var v=t&&t.props&&t.props.animated;return v&&v!=='none';});}))
  throw Error('TEST408: individual charset animation + ECM Map Scroll not yet combined.');
 if(p.fs.some(function(f){return Number(f.charsetBank||1)===2;}))
  throw Error('TEST408: BANK2 + ECM Map Scroll combination not yet verified.');
 if(sid&&sid.sidActive&&sid.sidActive(args||{}))
  throw Error('TEST408: SID + ECM Map Scroll needs independent testing.');
}
function projectCardinal(self,p){
 var clip=p.fs.map(function(f,i){
  var w=f.ricoWindowDimensionV1||{},a=f.ricoScrollAreaV1||w;
  if(!Number.isInteger(w.x)||!Number.isInteger(w.y)||w.y!==0||
   (w.width!==40&&w.width!==41)||w.height!==25||
   w.x<0||w.x+40>p.width||
   a.x>w.x||a.x+a.width<w.x+40||
   a.y>0||a.y+a.height<25)
   throw Error('TEST408: frame '+(i+1)+' requires a 40x25 Window inside original Scroll Area; no clipping export.');
  return w.x;
 });
 var editor=Object.create(p.e),graphic=Object.create(p.g),layer=Object.create(p.layer),layers=Object.create(p.e.layers);
 graphic.frames=p.fs.map(function(f,i){
   var v=Object.assign({},f);
   v.ricoWindowDimensionV1={x:0,y:0,width:40,height:25,version:1};
   v.ricoScrollAreaV1={x:0,y:0,width:40,height:25,version:1};
   return v;
 });
 graphic.getGridWidth=function(){return 40;};
 graphic.getGridHeight=function(){return 25;};
 layer.getScreenMode=function(){return p.mode==='textmode'||p.mode==='standard'||p.mode==='text'?'c64standard':p.mode;};
 layer.getCell=function(pos){
   var i=Number(pos.frame)||0;
   return p.layer.getCell.call(p.layer,Object.assign({},pos,{x:pos.x+clip[i]}));
 };
 layers.getSelectedLayerObject=function(){return layer;};
 editor.graphic=graphic;editor.layers=layers;
 var holder=Object.create(self);holder.editor=editor;
 return{holder:holder,clip:clip};
}
function diagonalMask(d){
 var group=d.group||{};
 if(group.bank||group.codes||group.addresses)
  throw Error('TEST408: diagonal Group Animate not allowed in ECM bridge.');
 if(d.bank!==1)throw Error('TEST408: diagonal needs BANK1.');
}
function commonRepack(p,items){
 var ts=p.layer.getTileSet(),tiles=ts.tileData;
 var glyphCounts={},totalBG={},main=c64(p.layer.getBackgroundColor(0),'frame 1 BG');
 totalBG[main]=true;
 var raw=[];
 for(var f=0;f<items.length;f++){
  var it=items[f],d=it.data,rect=it.rect,defs=[],bs=[];
  if(!d.map||!d.colors||d.map.length!==d.rowStride*d.areaHeight)
   throw Error('TEST408: diagonal row stride or data mismatch on frame '+(f+1));
  for(var y=0;y<d.areaHeight;y++){
   var codes=[],colors=[];
   for(var x=0;x<d.rowStride;x++){
    var cell=p.layer.getCell({frame:f,x:rect.x+(x%d.areaWidth),y:rect.y+y})||{},
        glyph=Number(cell.t),id=p.mode==='c64ecm'?glyph&63:glyph;
    if(!Number.isInteger(glyph)||glyph<0||glyph>255)throw Error('TEST408: bad glyph F'+(f+1)+' '+x+','+y);
    var b=bg(p.layer,p.mode,cell,f);
    codes.push(id);colors.push(b);glyphCounts[id]=(glyphCounts[id]||0)+1;totalBG[b]=true;
   }
   defs.push.apply(defs,codes);bs.push.apply(bs,colors);
  }
  raw.push({codes:defs,bgs:bs});
 }
 var palette=[main].concat(Object.keys(totalBG).map(Number).sort(function(a,b){return a-b;}).filter(function(c){return c!==main;}));
 if(palette.length>4)throw Error('TEST408: '+palette.length+' backgrounds, max 4 with C64 ECM.');
 while(palette.length<4)palette.push(palette[palette.length-1]);
 var bmap={};palette.forEach(function(b,i){if(bmap[b]===undefined)bmap[b]=i;});
 var original=items[0].data.bank1,other=items[0].data.bank2;
 if(!original||original.length!==2048||!other||other.length!==2048)
  throw Error('TEST408: charset unavailable (expected 2048 bytes).');
 var codes=Object.keys(glyphCounts).map(Number).sort(function(a,b){return glyphCounts[b]-glyphCounts[a]||a-b;});
 var keymap={},physical={},representatives=[];
 for(var g=0;g<codes.length;g++){
  var code=codes[g],key='';
  for(var r=0;r<8;r++)key+=String.fromCharCode(original[code*8+r],other[code*8+r]);
  if(keymap[key]===undefined){keymap[key]=representatives.length;representatives.push(code);}
  physical[code]=keymap[key];
 }
 if(representatives.length>64)throw Error('TEST408: '+representatives.length+' physical glyphs; maximum 64 for ECM.');
 var b1=new Uint8Array(2048),b2=new Uint8Array(2048);
 for(g=0;g<representatives.length;g++)
  for(r=0;r<8;r++){
   b1[g*8+r]=original[representatives[g]*8+r];
   b2[g*8+r]=other[representatives[g]*8+r];
  }
 for(var q=1;q<4;q++){b1.set(b1.subarray(0,512),q*512);b2.set(b2.subarray(0,512),q*512);}
 for(f=0;f<items.length;f++){
  var item=items[f],mapped=item.data.map,c=raw[f].codes,back=raw[f].bgs;
  if(mapped.length!==c.length)throw Error('TEST408: diagonal source count changed.');
  for(var j=0;j<mapped.length;j++)mapped[j]=physical[c[j]]|(bmap[back[j]]<<6);
  item.data.bank1=b1;item.data.bank2=b2;item.data.bg=palette[0];
 }
 return{palette:palette,glyphs:representatives.length};
}
function patchDiagonal(asm,colors){
 // TEST363/378 uses a dynamic frame-edge mask; retain it, OR the ECM bit.
 var a='apply_fine\n lda fine_x\n and #$07\n ora f342_edge\n sta $d016\n lda fine_y\n and #$07\n ora #$10\n ora f342_edge\n sta $d011';
 var b='apply_fine\n lda fine_x\n and #$07\n ora f342_edge\n sta $d016\n lda fine_y\n and #$07\n ora #$50\n ora f342_edge\n sta $d011';
 if(asm.split(a).length!==2)throw Error('TEST408: multiframe diagonal $D011 anchor changed.');
 asm=asm.replace(a,b);
 var init=' sta $d021\n';
 if(asm.split(init).length<2)throw Error('TEST408: diagonal initial BG registration missing.');
 var inject=' lda #'+hx(colors[1])+'\n sta $d022\n'+
  ' lda #'+hx(colors[2])+'\n sta $d023\n'+
  ' lda #'+hx(colors[3])+'\n sta $d024\n';
 // Keep all 4 hardware BG registers consistent also after frame changes.
 asm=asm.split(init).join(init+inject);
 return asm;
}
function assemble(self,source){
 var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!a||!a.assemble)throw Error('TEST408: LVLLVL C64 Assembler missing.');
 var r=a.assemble(source,0x0801);
 if(!r||!r.success)throw Error('TEST408: assembler '+(r&&r.errors||[]).map(function(x){return x.message||String(x);}).join('; '));
 var mem=a.getMemory(),prg=new Uint8Array(2+r.end-r.start);
 prg[0]=r.start&255;prg[1]=r.start>>8;
 for(var i=r.start;i<r.end;i++)prg[2+i-r.start]=mem[i]&255;
 self.prg=prg;
 return prg;
}
function exportCardinal(self,p,args){
 var proxy=projectCardinal(self,p);
 var project=cardinal.candidate(proxy.holder,args),d=engine.collect(proxy.holder,args||{});
 if(!project)throw Error('TEST408: reprojected 40x25 Map Scroll failed the ECM router.');
 var plan=cardinal.makePlan(project,d);
 var asm=cardinal.patchASM(engine.buildSource(plan.data),plan);
 var prg=assemble(self,asm);
 state.last={route:'TEST408 projected 40x25 / TEST379 ECM',frames:plan.frameCount,
   types:p.types,clipX:proxy.clip,palette:plan.palette,glyphs:plan.glyphs};
 return prg;
}
function exportDiagonal(self,p,args){
 var ed=Object.create(p.e),layers=Object.create(p.e.layers),layer=Object.create(p.layer);
 layer.getScreenMode=function(){return 'textmode';}; // TEST363 selects character engine, ECM encoded below
 layers.getSelectedLayerObject=function(){return layer;};
 ed.layers=layers;var holder=Object.create(self);holder.editor=ed;
 var plan=diagonal.collect(holder);
 if(plan.frames.length!==p.fs.length||plan.bytesPerBank>0x3000)
  throw Error('TEST408: diagonal frame resource limit.');
 for(var f=0;f<plan.frames.length;f++)diagonalMask(plan.frames[f]);
 var items=plan.frames.map(function(d,i){
  var fr=p.fs[i],win=fr.ricoWindowDimensionV1||{x:0,y:0,width:40,height:25},
      rect=fr.ricoScrollAreaV1||win;
  if(!p.types[i])rect={x:win.x,y:win.y,width:40,height:25};
  if(d.rowStride<d.areaWidth||rect.width!==d.areaWidth||rect.height!==d.areaHeight)
   throw Error('TEST408: diagonal frame '+(i+1)+' viewport/area mismatch.');
  return {data:d,rect:rect};
 });
 var rep=commonRepack(p,items);
 var asm=patchDiagonal(diagonal.build(plan),rep.palette);
 var prg=assemble(self,asm);
 state.last={route:'TEST408 diagonal multiframe / TEST363 ECM',frames:plan.frames.length,
  directions:p.types,palette:rep.palette,glyphs:rep.glyphs,
  memoryBytes:plan.bytesPerBank};
 return prg;
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=baseline(this);
  if(!p)return previous.apply(this,arguments);
  var route=cardBridge(p)?'cardinal':diagonalBridge(p)?'diagonal':null;
  if(!route){
   // Do not silently delegate an ECM Up/Down or diagonal export that is
   // known to have no exact route. Other unaffected projects keep their
   // existing production exporter.
   var needsFix=p.types.some(function(t){return t==='up'||t==='down'||DIAG[t];});
   if(needsFix&&((p.width>40&&p.height>25&&!diagonalBridge(p))||
     (p.types.some(function(t){return DIAG[t];})&&p.fs.length>=2)||
     (p.types.some(function(t){return t==='up'||t==='down';})&&p.fs.length>1&&p.height>25))){
    state.status='UNSUPPORTED';state.error='Screen '+p.width+'x'+p.height+' with this Map Scroll needs a verified ECM route. No false PRG exported.';
    if(window.alert)window.alert('TEST408: '+state.error);
    return false;
   }
   return previous.apply(this,arguments);
  }
  state.attempts++;state.status='BUILDING';state.error=null;
  try{
   noEffects(p,args);
   var bytes=route==='cardinal'?exportCardinal(this,p,args):exportDiagonal(this,p,args);
   state.success++;state.status='ASSEMBLED / VICE PENDING';
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('TEST408: PRG download() is not available.');
    window.download(bytes,'RICO_TEST408_ECM_'+route.toUpperCase()+'.prg','application/prg');
   }
   return bytes;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST408 ECM router]',e);
   if(window.alert)window.alert('TEST408 — ECM Map Scroll: '+state.error);
   return false;
  }
 };
 return true;
}
window.RICO_TEST408_ECM_ROUTE={version:408,state:state,baseline:baseline,
 cardBridge:cardBridge,diagonalBridge:diagonalBridge,projectCardinal:projectCardinal,
 commonRepack:commonRepack,patchDiagonal:patchDiagonal,install:install};
install();
})();
