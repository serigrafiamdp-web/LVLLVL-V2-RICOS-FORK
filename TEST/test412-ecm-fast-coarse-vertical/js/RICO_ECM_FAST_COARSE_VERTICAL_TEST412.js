/* TEST412 — ECM Up/Down fast coarse screen copy.
 * Replaces ONLY prepare_up/prepare_down screen routines in TEST379 ASM
 * on the already validated sparse-color 40x25 vertical TEST411 path.
 * Direct ABS,X byte loops move exactly the same 1000 character cells.
 * TEST411's Color RAM and all frame/speed/palette handlers unchanged.
 * No replacements to the diagonal engine and no reuse of TEST409.
 */
(function(){
'use strict';
if(window.RICO_TEST412_ECM_FAST_COARSE_VERTICAL)return;
var state={version:412,status:'READY',attempts:0,patched:0,
 last:null,error:null,delegated:0};
function hex(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function once(s,before,after,label){
 var at=s.indexOf(before);
 if(at<0||s.indexOf(before,at+before.length)!==-1)
  throw Error('TEST412: unexpected source anchor '+label);
 return s.slice(0,at)+after+s.slice(at+before.length);
}
function oneCopy(prefix,from,to,down){
 var a=[
 prefix,
 ' ldx #$00',prefix+'_pages'
 ];
 for(var page=0;page<3;page++){
  var src=from+page*256+(down?0:40),
      dst=to+page*256+(down?40:0);
  a.push(' lda '+hex(src)+',x',' sta '+hex(dst)+',x');
 }
 a.push(' inx',' bne '+prefix+'_pages',
 ' ldx #$00',prefix+'_tail');
 a.push(' lda '+hex(from+768+(down?0:40))+',x',
   ' sta '+hex(to+768+(down?40:0))+',x');
 a.push(' inx',' cpx #$c0',' bne '+prefix+'_tail',
 ' ldx #$00',prefix+'_edge');
 a.push(' lda '+hex(from+(down?960:0))+',x',
   ' sta '+hex(to+(down?0:960))+',x');
 a.push(' inx',' cpx #$28',' bne '+prefix+'_edge',' rts');
 return a.join('\n');
}
function buildFast(){
 return [
  '*=$b000',
  oneCopy('copy_up_0408_412',0x0400,0x0800,false),
  oneCopy('copy_up_0804_412',0x0800,0x0400,false),
  oneCopy('copy_down_0408_412',0x0400,0x0800,true),
  oneCopy('copy_down_0804_412',0x0800,0x0400,true)
 ].join('\n')+'\n';
}
function patch(source,plan){
 if(!plan||!source.includes('color411_step')||
  !source.includes('\nprepare_up\n')||
  !source.includes('\nprepare_down\n')||
  !source.includes('\nprepare_left\n')||
  !source.includes('d011_base_table\n')||
  source.includes('copy_up_0408_412')||
  source.includes('*=$b000'))return{source:source,applied:false};
 var a=source.indexOf('\nprepare_up\n'),b=source.indexOf('\nprepare_left\n',a);
 if(b<=a)throw Error('TEST412: vertical legacy section invalid');
 var replacement=[
  '\nprepare_up',
  ' lda front_hi',' cmp #$04',
  ' bne prepare_up_from08_412',
  ' jmp copy_up_0408_412',
  'prepare_up_from08_412',
  ' jmp copy_up_0804_412',
  'prepare_down',
  ' lda front_hi',' cmp #$04',
  ' bne prepare_down_from08_412',
  ' jmp copy_down_0408_412',
  'prepare_down_from08_412',
  ' jmp copy_down_0804_412'
 ].join('\n');
 source=source.slice(0,a)+replacement+source.slice(b);
 source+='\n'+buildFast();
 return{applied:true,source:source,
  method:'4 specialized direct ABS,X C64 coarse vertical copies',
  charsPerMove:1000,srcScreens:[0x0400,0x0800],
  fastCodeAddress:'$B000',frameCount:plan.count,
  pixels:plan.pixels,ticks:plan.ticks};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var prior=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var v=window.RICO_TEST411_FAST_VERTICAL,plan=null;
  try{if(v&&v.planFor)plan=v.planFor(this,args||{});}
  catch(e){state.error='Guard: '+String(e&&e.message||e);}
  if(!plan){state.delegated++;return prior.apply(this,arguments);}
  var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!a||typeof a.assemble!=='function')return prior.apply(this,arguments);
  var old=a.assemble,changed=null;
  state.attempts++;state.error=null;state.status='BUILDING';
  a.assemble=function(source,org){
   var r=patch(source,plan);
   if(r.applied){changed=r;source=r.source;}
   return old.call(this,source,org);
  };
  try{
   var prg=prior.apply(this,arguments);
   if(prg instanceof Uint8Array&&changed){
    state.patched++;state.status='ASSEMBLED / VICE PENDING';
    state.last={method:changed.method,bytes:prg.length,direction:plan.direction,
     frames:plan.count,pixels:plan.pixels,ticks:plan.ticks,
     b000Entry:'copy_up_0408_412',colors:'TEST411 unchanged',
     screenGeometry:'40x25',estimatedSavings:'indirect copy per-char branches removed'};
   }else state.status=prg===false?'UNDERLYING EXPORT FAILED':'DELEGATED (no matching ASM)';
   return prg;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST412]',e);
   if(window.alert)window.alert('TEST412 Vertical Fast Coarse: '+state.error);
   return false;
  }finally{a.assemble=old;}
 };
 return true;
}
window.RICO_TEST412_ECM_FAST_COARSE_VERTICAL={
 state:state,buildFast:buildFast,oneCopy:oneCopy,patch:patch,install:install};
install();
})();
