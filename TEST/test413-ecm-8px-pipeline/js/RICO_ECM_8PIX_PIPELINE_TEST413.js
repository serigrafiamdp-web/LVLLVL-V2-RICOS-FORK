/* TEST413 — C64 ECM 8 pixels / 1 tick streaming coarse pipeline.
 * TEST412 up/down special direct buffer copy + TEST411 precompiled colors.
 * TEST413D diagonal 16-accent direct color scatter + fast glyph renderer.
 * Fixes one wasted PAL IRQ between ready-buffer commits: immediately
 * requests NEXT coarse screen after current buffer becomes visible.
 * No changes to frame duration, ticks, pixels, source chars, ECM registers
 * or main loop's actual render. Frame-switch barriers stay intact.
 */
(function(){
'use strict';
if(window.RICO_TEST413_ECM_8PX_PIPELINE)return;
var state={version:413,status:'READY',attempts:0,success:0,
  vertical:0,diagonal:0,delegated:0,last:null,error:null};
function h(n){return '$'+('0000'+(n&65535).toString(16)).slice(-2);}
function once(src,a,b,why){
 var i=src.indexOf(a);
 if(i<0||src.indexOf(a,i+a.length)!==-1)
  throw Error('TEST413 ASM anchor missing/duplicated: '+why);
 return src.slice(0,i)+b+src.slice(i+a.length);
}
function eligible(self){
 var R=window.RICO_TEST408_ECM_ROUTE,p=R&&R.baseline&&R.baseline(self);
 if(!p||p.width!==52||p.height!==25||p.mode!=='c64ecm'||
  p.fs.length<2||p.fs.length>11)return null;
 var i=p.fs.length-1,f=p.fs[i],cfg=f&&f.ricoMapScrollV1||{},dir=p.types[i];
 if(Number(cfg.pixelsPerStep)!==8||Number(cfg.ticksPerStep)!==1||
  p.types.slice(0,-1).some(function(t){return !!t;})||
  p.fs.some(function(x){return Number(x.charsetBank||1)!==1;}))return null;
 var kind=(dir==='up'||dir==='down')?'vertical':
  /^diag-(up|down)-(left|right)$/.test(dir)?'diagonal':null;
 if(!kind)return null;
 if(kind==='vertical'&&!R.cardBridge(p))return null;
 if(kind==='diagonal'&&!R.diagonalBridge(p))return null;
 return{kind:kind,dir:dir,last:i,frames:p.fs.length,
  pixels:8,ticks:1,screen:'52x25',mode:'c64ecm'};
}
function vertical(source,p){
 if(!source.includes('\ncopy_up_0408_412\n')||
  !source.includes('\ncopy_down_0408_412\n')||
  !source.includes('\ncolor411_step\n')||
  !source.includes('\ncommit_prepared\n')||
  !source.includes('\nrequest_prepare\n')||
  source.includes('\nfast413_coarse_irq\n'))return{source:source,applied:false};
 var old='frame_tick_scroll\n lda scroll_type\n beq frame_tick_done\n dec step_counter\n bne frame_tick_done';
 var wrapped='frame_tick_scroll\n'+
 ' ldx current_frame\n cpx #'+h(p.last)+'\n bne fast413_vertical_legacy\n'+
 ' lda scroll_type\n cmp #'+(p.dir==='up'?'$01':'$02')+'\n bne fast413_vertical_legacy\n'+
 ' lda pixels_per_step\n cmp #$08\n bne fast413_vertical_legacy\n'+
 ' lda ticks_per_step\n cmp #$01\n bne fast413_vertical_legacy\n'+
 ' jmp fast413_coarse_irq\n'+
 'fast413_vertical_legacy\n lda scroll_type\n bne fast413_legacy_nonzero\n jmp frame_tick_done\n'+
 'fast413_legacy_nonzero\n dec step_counter\n beq fast413_legacy_step\n jmp frame_tick_done\n'+
 'fast413_legacy_step';
 source=once(source,old,wrapped,'existing TEST379 frame_tick_scroll');
 source=once(source,
  ' lda transition_ready\n beq frame_tick_done',
  ' lda transition_ready\n bne fast413_transition_go\n jmp frame_tick_done\nfast413_transition_go',
  'long frame transition branch after 8px path expansion');
 var driver=[
 'fast413_coarse_irq',
 ' dec step_counter',
 ' bne fast413_vertical_done',
 ' lda ticks_per_step',
 ' sta step_counter',
 ' lda prep_request',
 ' beq fast413_vertical_queue',
 ' lda prep_ready',
 ' beq fast413_vertical_done',
 ' jsr commit_prepared',
 ' lda prep_request',
 ' bne fast413_vertical_done',
 'fast413_vertical_queue',
 ' lda scroll_type',
 ' cmp #$01',
 ' beq fast413_vertical_up',
 ' lda #$02',
 ' ldx #$00',
 ' jsr request_prepare',
 ' rts',
 'fast413_vertical_up',
 ' lda #$01',
 ' ldx #$07',
 ' jsr request_prepare',
 'fast413_vertical_done',
 ' rts'
 ].join('\n');
 source=once(source,'*=$3000\ncharset_bank1',
   driver+'\n*=$3000\ncharset_bank1','vertical code before charset');
 return{source:source,applied:true,engine:'TEST379 1 prepared coarse buffer per PAL IRQ',
  direction:p.dir};
}
function diagonal(source,p){
 if(!source.includes('\nrender412_char_fast\n')||
  !source.includes('\nc412_sparse_commit\n')||
  !source.includes('\nframe342_tick\n')||
  !source.includes('\nplan_step\n')||
  !source.includes('\nframe342_load\n')||
  source.includes('\nfast413_diagonal_queue\n'))return{source:source,applied:false};
 var commit=' lda #$00\n sta prep_request\n sta prep_ready\n jmp irq_group\nirq_tick';
 var piped=' lda #$00\n sta prep_request\n sta prep_ready\n jsr fast413_diagonal_queue\n jmp irq_group\nirq_tick';
 source=once(source,commit,piped,'diagonal commit -> immediate queue');
 var driver=[
 'fast413_diagonal_queue',
 ' ldx f342_index',
 ' cpx #'+h(p.last),
 ' bne fast413_diagonal_done',
 ' lda f342_pending',
 ' ora f342_switching',
 ' bne fast413_diagonal_done',
 ' lda f342_pixels',
 ' cmp #$08',
 ' bne fast413_diagonal_done',
 ' lda f342_ticklo',
 ' cmp #$01',
 ' bne fast413_diagonal_done',
 ' lda f342_tickhi',
 ' bne fast413_diagonal_done',
 ' jsr plan_step',
 'fast413_diagonal_done',
 ' rts'
 ].join('\n');
 source=once(source,'*=$3000\ncharset_bank1',
    driver+'\n*=$3000\ncharset_bank1','diagonal code before charset');
 return{source:source,applied:true,
  engine:'TEST378/413D direct glyph and sparse color, next frame pre-queued'};
}
function patch(source,p){
 if(!p)return{source:source,applied:false};
 return p.kind==='vertical'?vertical(source,p):diagonal(source,p);
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var original=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=eligible(this);
  if(!p){state.delegated++;return original.apply(this,arguments);}
  var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!a||typeof a.assemble!=='function')return original.apply(this,arguments);
  state.attempts++;state.status='BUILDING';state.error=null;
  var saved=a.assemble,changed=null;
  a.assemble=function(src,origin){
   var result=patch(src,p);
   if(result.applied){src=result.source;changed=result;}
   return saved.call(this,src,origin);
  };
  try{
   var output=original.apply(this,arguments);
   if(output instanceof Uint8Array&&changed){
    state.success++;state[ p.kind ]++;
    state.status='ASSEMBLED / VICE PENDING';
    state.last={direction:p.dir,frames:p.frames,bytes:output.length,
     pixels:8,ticks:1,method:changed.engine,coarseGoal:'1 coarse tile/IRQ (50 PAL Hz)',
     duration:'UNCHANGED',colors:'TEST411+TEST413D original palette'};
    if(window.console&&window.console.info)
     window.console.info('[TEST413] immediate next coarse stage',state.last);
   }else state.status=output===false?'EXPORT FAILED':'DELEGATED: earlier engine not active';
   return output;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST413]',e);
   if(window.alert)window.alert('TEST413 8px ECM Pipeline: '+state.error);
   return false;
  }finally{a.assemble=saved;}
 };
 state.status='READY';return true;
}
window.RICO_TEST413_ECM_8PX_PIPELINE={
 state:state,eligible:eligible,patch:patch,vertical:vertical,diagonal:diagonal,install:install};
install();
})();
