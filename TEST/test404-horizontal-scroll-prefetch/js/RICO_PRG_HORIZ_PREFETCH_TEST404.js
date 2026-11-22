/* TEST404: early prepare of the next character column for the TEST205/206
 * horizontal multiframe PRG motor, using its existing 40x25 screen+color
 * compositor. No changes to frames, scroll parameters, ECM color encoding,
 * Ping Pong frame scheduler or legacy single-frame exporters.
 *
 * Gated: no SID, moving frames Left/Right, >=4 Pixels/Step,
 * inert group scheduler. This is an experimental speed optimization
 * pending actual PRG execution in VICE, NOT a claimed PASS.
 */
(function(){
'use strict';
if(window.RICO_TEST404_HORIZ_PREFETCH)return;
var stats={version:404,status:'READY',attempts:0,patched:0,last:null,lastError:null};
function anchor(s,oldText,newText,label){
 var a=s.indexOf(oldText);
 if(a<0||s.indexOf(oldText,a+oldText.length)!==-1)
  throw Error('TEST404: expected one '+label+' in horizontal engine; export cancelled.');
 return s.slice(0,a)+newText+s.slice(a+oldText.length);
}
function eligible(self,args){
 if(args&&(args.sidData||args.musicData||args.music&&args.music!=='no'&&args.music!=='none'))
  return false;
 var gr=self&&self.editor&&self.editor.graphic,frames=gr&&gr.frames;
 if(!frames||frames.length<2||frames.length>255||
   !gr.getGridWidth||gr.getGridWidth()<=40)return false;
 var dirs={},moving=0,fast=0;
 for(var i=0;i<frames.length;i++){
  var cfg=frames[i]&&frames[i].ricoMapScrollV1||{},dir=cfg.type||'';
  if(!dir)continue;
  if(dir!=='left'&&dir!=='right')return false;
  dirs[dir]=true;moving++;
  if(Number(cfg.pixelsPerStep)>=4&&Number(cfg.pixelsPerStep)<=8)fast++;
 }
 return !!(moving&&fast&&Object.keys(dirs).length===1);
}
function patchedASM(source){
 if(typeof source!=='string')return{source:source,applied:false};
 if(!source.includes('duration_tick205\n')||!source.includes('frame205_map_lo\n')||
  !source.includes('render_to_dst\n')||!source.includes('irq_queue\n'))
  return{source:source,applied:false};
 if(source.includes('prefetch_ready404'))throw Error('TEST404: early prefetch already patched.');
 // Do not run this optimization while Group Animate is active; real Group
 // raster work must not compete with speculative screen+color preparation.
 var inert='*=$a000\ngroup182_pending\n!byte $00\ngroup182_irq_tick\n rts\ngroup182_step\n rts';
 if(!source.includes(inert))return{source:source,applied:false,why:'active Group / unknown group engine'};
 // Test205 and Test206 both use the same single-byte camera_x and the
 // (per-frame) area_width205, direction205, speed205 parameters.
 var main='main_loop\n lda prep_request\n beq main_try_group';
 source=anchor(source,main,'main_loop\n jsr prefetch404\n lda prep_request\n beq main_try_group','main loop');
 // A prepared frame buffer is already complete before the IRQ requests the
 // column crossing. The original IRQ commits colors and swaps screen safely.
 var irq='irq_queue\n lda #$01\n sta prep_request\n lda #$00\n sta prep_ready';
 source=anchor(source,irq,
  'irq_queue\n lda #$01\n sta prep_request\n lda prefetch_ready404\n sta prep_ready\n lda #$00\n sta prefetch_ready404',
  'coarse-column queue');
 // Invalidate a prefetched buffer whenever the frame changes. Frame data
 // and Color RAM lists must always be reloaded for the newly selected frame.
 var frame=' sta frame_request205\n sta prep_request\n lda #$00\n sta prep_ready\nduration_done205';
 source=anchor(source,frame,
  ' sta frame_request205\n sta prep_request\n lda #$00\n sta prep_ready\n sta prefetch_ready404\nduration_done205',
  'frame transition');
 // Keep speculative rendering entirely inside main context. main_busy
 // already excludes the IRQ's camera/frame scheduler until it is ready.
 var routine=[
  'prefetch404',
  ' lda prep_request',' beq prefetch_check_ready404',' rts',
  'prefetch_check_ready404',
  ' lda prefetch_ready404',' beq prefetch_check_frame404',' rts',
  'prefetch_check_frame404',
  ' lda frame_request205',' beq prefetch_check_speed404',' rts',
  'prefetch_check_speed404',
  ' lda speed205',' cmp #$04',' bcs prefetch_begin404',' rts',
  'prefetch_begin404',
  ' lda #$01',' sta main_busy',
  ' lda camera_x',' sta prefetch_saved_camera404',
  ' lda direction205',' beq prefetch_left404',
  // Right: same camera decrement/wrap as the approved TEST205 IRQ kernel.
  ' lda camera_x',' bne prefetch_right_dec404',
  ' lda area_width205',' sec',' sbc #$01',' sta camera_x',
  ' jmp prefetch_render404',
  'prefetch_right_dec404',' dec camera_x',' jmp prefetch_render404',
  // Left: same increment/wrap as the approved TEST205 IRQ kernel.
  'prefetch_left404',' inc camera_x',' lda camera_x',
  ' cmp area_width205',' bcc prefetch_render404',
  ' lda #$00',' sta camera_x',
  'prefetch_render404',
  ' lda back_hi',' sta dst_hi',
  ' jsr render_to_dst',
  ' jsr prepare_sparse_colors203',
  ' lda prefetch_saved_camera404',' sta camera_x',
  ' lda #$01',' sta prefetch_ready404',
  ' lda #$00',' sta main_busy',
  ' rts',
  'prefetch_ready404','!byte $00',
  'prefetch_saved_camera404','!byte $00',
 ].join('\n')+'\n';
 source=anchor(source,'*=$3000\ncharset_bank1',routine+'*=$3000\ncharset_bank1','charset boundary');
 return{source:source,applied:true,mode:source.includes('unpack_frame206\n')?'TEST206/402 compact':'TEST205 horizontal'};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var old=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  if(!eligible(this,args))return old.apply(this,arguments);
  var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!asm||typeof asm.assemble!=='function')return old.apply(this,arguments);
  var original=asm.assemble,applied=0,route=null,that=this;
  stats.attempts++;stats.lastError=null;stats.status='CHECKING';
  asm.assemble=function(code,origin){
   var change=patchedASM(code);
   if(change.applied){applied++;route=change.mode;}
   return original.call(this,change.source,origin);
  };
  try{
   var result=old.apply(that,arguments);
   if(result!==false&&applied){
    stats.patched++;stats.status='PATCHED / VICE PENDING';
    stats.last={mode:route,engine:'TEST205/206',minimumPixelsPerStep:4,
      action:'speculative next-column screen and color preparation',version:404};
    if(window.console&&window.console.info)
     window.console.info('[RICO TEST404] horizontal prefetch enabled',stats.last);
   }else{
    stats.status=result===false?'UNDERLYING EXPORT FAILED':'DELEGATED';
   }
   return result;
  }catch(e){
   stats.status='ERROR';stats.lastError=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[RICO TEST404]',e);
   if(window.alert)window.alert('TEST404 horizontal speed: '+stats.lastError);
   return false;
  }finally{asm.assemble=original;}
 };
 stats.status='READY';return true;
}
window.RICO_TEST404_HORIZ_PREFETCH={version:404,state:stats,eligible:eligible,patch:patchedASM,install:install};
install();
})();
