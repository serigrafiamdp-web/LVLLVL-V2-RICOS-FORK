/* TEST411 — Conservative ECM Up/Down acceleration.
 * No screen changes, no new scroll algorithm, no changes in frame timing.
 * For TEST408's 52x25/2-11-frame Up/Down path with 40x25 circular source:
 * compute 25 exact Color RAM delta phases at EXPORT TIME.
 * At runtime, skip full shadow-color preparation and 2x1000-cell scans;
 * apply ONLY precomputed changed foreground colors at the same buffer flip.
 * All other directions and cases fall through to the already-protected TEST410.
 */
(function(){
'use strict';
if(window.RICO_TEST411_FAST_VERTICAL)return;
var state={version:411,status:'READY',attempts:0,patched:0,delegated:0,error:null,last:null};
function hex(n,nibbles){
 return '$'+('0000'+((n|0)&0xffff).toString(16)).slice(-nibbles);
}
function replaceOne(s,a,b,why){
 var i=s.indexOf(a);
 if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('TEST411: unexpected ASM anchor '+why);
 return s.slice(0,i)+b+s.slice(i+a.length);
}
function mod(a,n){return (a%n+n)%n;}
function makePhases(colors,dir){
 if(colors.length!==1000||!colors.every(function(c){
  return Number.isInteger(Number(c))&&Number(c)>=0&&Number(c)<=15;
 }))throw Error('TEST411: source Color RAM must be exactly 1000 C64 nibbles');
 var move=dir==='up'?1:-1,phases=[],total=0,max=0;
 for(var step=1;step<=25;step++){
  var changes=[];
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
   var old=Number(colors[mod(y+move*(step-1),25)*40+x]),
       next=Number(colors[mod(y+move*step,25)*40+x]);
   if(old!==next)changes.push({index:y*40+x,color:next});
  }
  max=Math.max(max,changes.length);total+=changes.length;
  phases[step%25]=changes;
 }
 return{phases:phases,total:total,max:max};
}
function emitPatchASM(phasePlan,frameNumber){
 var p=phasePlan.phases,src=[
  '*=$a200',
  'color411_phase','!byte $00',
  'color411_step',
  ' ldx current_frame',
  ' cpx #'+hex(frameNumber,2),
  ' beq color411_active',
  ' rts',
  'color411_active',
  ' inc color411_phase',
  ' lda color411_phase',
  ' cmp #$19',
  ' bcc color411_index',
  ' lda #$00',
  ' sta color411_phase',
  'color411_index'];
 for(var i=0;i<25;i++){
  src.push(' cmp #'+hex(i,2),
   ' bne color411_not_'+i,
   ' jmp color411_apply_'+i,
   'color411_not_'+i);
 }
 src.push(' rts');
 for(var j=0;j<25;j++){
  src.push('color411_apply_'+j);
  for(var k=0;k<p[j].length;k++){
   var c=p[j][k],addr=0xd800+c.index;
   src.push(' lda #'+hex(c.color,2),' sta '+hex(addr,4));
  }
  src.push(' rts');
 }
 return src.join('\n')+'\n';
}
function patch(source,plan){
 var original=source;
 if(!source.includes('\nbuild_sparse_colors\n')||
  !source.includes('\nprepare_colors_requested\n')||
  !source.includes('\ncommit_prepared\n')||
  !source.includes('\nload_frame_hidden\n')||
  !source.includes('\nd011_base_table\n')||
  source.includes('color411_phase'))return{applied:false,source:source};
 if(source.includes('*=$a200')||source.includes('*=$a000')||source.includes('*=$b000'))
  return{applied:false,source:source};
 var section=source.slice(source.indexOf('\nd011_base_table\n'),source.indexOf('\nd016_base_table\n'));
 var d011=(section.match(/\$[0-9a-f]{2}/gi)||[]).map(function(x){return parseInt(x.slice(1),16);});
 if(d011.length!==plan.count||d011.some(function(x){return (x&0x40)!==0x40;}))
  return{applied:false,source:source};
 var n=plan.count-1;
 // TEST379: do not compose full color shadows for the circular vertical frame.
 source=replaceOne(source,
  'prepare_colors_requested\n jsr enter_color_plane\n jsr prepare_requested\n jmp exit_color_plane',
  'prepare_colors_requested\n ldx current_frame\n cpx #'+hex(n,2)+
  '\n bne color411_old_colors\n rts\ncolor411_old_colors\n jsr enter_color_plane\n jsr prepare_requested\n jmp exit_color_plane',
  'color shadow preparation');
 source=replaceOne(source,
  'build_sparse_colors\n lda #$00\n sta patch_ptr_lo',
  'build_sparse_colors\n ldx current_frame\n cpx #'+hex(n,2)+
  '\n bne color411_old_scan\n lda #$00\n sta patch_count_lo\n sta patch_count_hi\n sta patch_pending\n rts\ncolor411_old_scan\n lda #$00\n sta patch_ptr_lo',
  'full-screen sparse scan');
 source=replaceOne(source,
  'commit_prepared\n jsr swap_screens',
  'commit_prepared\n jsr color411_step\n jsr swap_screens',
  'vertical color commit before D018 swap');
 source=replaceOne(source,
  'load_frame_hidden\n ldx current_frame',
  'load_frame_hidden\n lda #$00\n sta color411_phase\n ldx current_frame',
  'frame transition reset');
 source+='\n'+emitPatchASM(plan.phases,n);
 return{applied:true,source:source,extraBytes:source.length-original.length,
  phases:25,maximumChangedColors:plan.phases.max,totalColorWrites:plan.phases.total,
  method:'export-time C64 Color RAM changes + original vertical screen shift'};
}
function planFor(self,args){
 var router=window.RICO_TEST408_ECM_ROUTE,eng=window.RICO_TEST172_DUAL_NATIVE_SWITCH,
     p=router&&router.baseline&&router.baseline(self);
 if(!p||!eng||!router.cardBridge||!router.cardBridge(p)||
     p.mode!=='c64ecm'||p.fs.length<2||p.fs.length>11||p.width!==52||p.height!==25)return null;
 if(p.types.slice(0,-1).some(function(x){return !!x;}))return null;
 var last=p.fs.length-1,dir=p.types[last];if(dir!=='up'&&dir!=='down')return null;
 if(p.fs.some(function(f){return Number(f.charsetBank||1)!==1;}))return null;
 var r=router.projectCardinal(self,p),d=eng.collect(r.holder,args||{});
 if(!d||!d.frames||d.frames.length!==p.fs.length)return null;
 if(d.nativeAnimations&&d.nativeAnimations.length||d.group155||d.group379)return null;
 var f=d.frames[last];
 if(!f||f.typeCode!==(dir==='up'?1:2)||!f.colors||f.colors.length!==1000||
   f.scrollArea&&[f.scrollArea.x,f.scrollArea.y,f.scrollArea.width,f.scrollArea.height].join(',')!=='0,0,40,25')
  return null;
 var phases=makePhases(Array.from(f.colors),dir);
 // This exact sparse-content route is deliberately opt-in. Dense color
 // designs continue through TEST410 with NO visual risk or speed promises.
 if(phases.max>48||phases.total>500)return null;
 return{count:p.fs.length,direction:dir,phases:phases,pixels:f.pixels,ticks:f.ticks,
  frameDuration:f.duration,window:'40x25',palette:'C64 ECM'};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var plan=null;
  try{plan=planFor(this,args);}catch(e){
   state.error='Plan skipped: '+String(e&&e.message||e);
  }
  if(!plan){state.delegated++;state.status='DELEGATED - ORIGINAL SAFE ECM ROUTE';state.last=null;return previous.apply(this,arguments);}
  var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!a||!a.assemble)return previous.apply(this,arguments);
  state.attempts++;state.status='BUILDING';state.error=null;
  var old=a.assemble,applied=false,meta=null;
  a.assemble=function(source,origin){
   var out=patch(source,plan);
   if(out.applied){applied=true;meta=out;source=out.source;}
   return old.call(this,source,origin);
  };
  try{
   var prg=previous.apply(this,arguments);
   if(prg instanceof Uint8Array&&applied){
    state.status='ASSEMBLED / VICE PENDING';state.patched++;
    state.last={direction:plan.direction,pixels:plan.pixels,ticks:plan.ticks,
     duration:plan.frameDuration,frames:plan.count,prgBytes:prg.length,
     phases:meta.phases,maxChangedColorsPerStep:meta.maximumChangedColors,
     totalColorWritesAcrossCycle:meta.totalColorWrites,method:meta.method};
   }else state.status=prg===false?'EXPORT FAILED':'DELEGATED';
   return prg;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST411]',e);
   if(window.alert)window.alert('TEST411: '+state.error);
   return false;
  }finally{a.assemble=old;}
 };
 return true;
}
window.RICO_TEST411_FAST_VERTICAL={state:state,makePhases:makePhases,
 emitPatchASM:emitPatchASM,patch:patch,planFor:planFor,install:install};
install();
})();
