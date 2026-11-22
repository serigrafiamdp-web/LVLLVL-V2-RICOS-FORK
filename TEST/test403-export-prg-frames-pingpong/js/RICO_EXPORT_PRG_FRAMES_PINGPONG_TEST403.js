/* TEST403 — Wire Export > PRG > Frames: Ping Pong to the actual 6502
 * multiframe schedulers. Existing forward/loop exports are untouched.
 * Handles TEST205/206 (including TEST402 ECM), and TEST355 group multiframe.
 * Does NOT confuse this with Map Scroll pingpong or Group Animate pingpong.
 */
(function(){
'use strict';
if(window.RICO_TEST403_FRAME_PINGPONG)return;
var state={version:403,phase:'READY',attempts:0,patched:0,last:null,error:null};
function hex(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function onlyOnce(source,oldText,newText,context){
 var i=source.indexOf(oldText);
 if(i<0||source.indexOf(oldText,i+oldText.length)>=0)
   throw Error('TEST403: expected one '+context+' anchor; no Ping Pong PRG delivered.');
 return source.slice(0,i)+newText+source.slice(i+oldText.length);
}
function request(args,frameCount){
 if(!args||!Array.isArray(args.entries)||args.entries.length!==3)return null;
 var e=args.entries,a=e[0],b=e[1],c=e[2];
 if(!a||!b||!c||a.type!=='frameRange'||b.type!=='frameRange'||
    c.type!=='frameJump'||Number(c.jumpTo)!==1)return null;
 var from=Number(a.from),to=Number(a.to);
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to>frameCount||from>=to)
  throw Error('TEST403: invalid Ping Pong Frames from/to range.');
 if(Number(b.from)!==to-1||Number(b.to)!==from+1)
  throw Error('TEST403: Ping Pong reverse range differs from the native dialog.');
 return{start:from-1,end:to-1,count:frameCount,from:from,to:to};
}
function patch205(source,spec){
 var pattern=/duration_next205\n inc frame_index205\n lda frame_index205\n cmp #\$([0-9a-f]{2})\n bne duration_keep_index205\n lda #\$00\n sta frame_index205\nduration_keep_index205/i;
 var result=pattern.exec(source);
 if(!result||(source.match(/^duration_next205$/gm)||[]).length!==1)
  throw Error('TEST403: TEST205 forward-only frame scheduler was not found.');
 if(parseInt(result[1],16)!==spec.count)
  throw Error('TEST403: TEST205 frame count mismatch.');
 var reverse=[
  'duration_next205',
  ' lda frame_pongdir403',
  ' bne frame_pong_back403',
  ' lda frame_index205',
  ' cmp #'+hex(spec.end),
  ' bcs frame_pong_turnback403',
  ' inc frame_index205',
  ' jmp duration_keep_index205',
  'frame_pong_turnback403',
  ' lda #$01',' sta frame_pongdir403',
  ' dec frame_index205',
  ' jmp duration_keep_index205',
  'frame_pong_back403',
  ' lda frame_index205',
  ' cmp #'+hex(spec.start),
  ' beq frame_pong_turnforward403',
  ' dec frame_index205',
  ' jmp duration_keep_index205',
  'frame_pong_turnforward403',
  ' lda #$00',' sta frame_pongdir403',
  ' inc frame_index205',
  'duration_keep_index205'
 ].join('\n');
 source=source.replace(result[0],reverse);
 source=onlyOnce(source,
  ' lda #$00\n sta frame_index205\n sta frame_request205\n jsr load_frame205',
  ' lda #'+hex(spec.start)+'\n sta frame_index205\n lda #$00\n sta frame_pongdir403\n sta frame_request205\n jsr load_frame205',
  'TEST205 frame initialization');
 source=onlyOnce(source,'*=$3000\ncharset_bank1',
  'frame_pongdir403\n!byte $00\n*=$3000\ncharset_bank1',
  'TEST205 scheduler state storage');
 if(!source.includes('unpack_frame206')&&source.indexOf('frame205_map_lo')<0)
  throw Error('TEST403: exported source lost frame lookup data.');
 return source;
}
function patch355(source,spec){
 if(spec.start!==0)
  throw Error('TEST403: Group multiframe Ping Pong with From Frame > 1 needs an initial screen loader; export cancelled rather than starting at the wrong image.');
 var pattern=/frame_advance355\n inx\n cpx #\$([0-9a-f]{2})\n bcc frame_index_ok355\n ldx #\$00\nframe_index_ok355/i;
 var result=pattern.exec(source);
 if(!result)throw Error('TEST403: TEST355 frame scheduler was not found.');
 if(parseInt(result[1],16)!==spec.count)
  throw Error('TEST403: TEST355 frame count mismatch.');
 var reverse=[
  'frame_advance355',
  ' lda frame_pongdir403',
  ' bne frame_pong_back403',
  ' cpx #'+hex(spec.end),
  ' bcs frame_pong_turnback403',
  ' inx',
  ' jmp frame_index_ok355',
  'frame_pong_turnback403',
  ' lda #$01',' sta frame_pongdir403',
  ' dex',
  ' jmp frame_index_ok355',
  'frame_pong_back403',
  ' cpx #'+hex(spec.start),
  ' beq frame_pong_turnforward403',
  ' dex',
  ' jmp frame_index_ok355',
  'frame_pong_turnforward403',
  ' lda #$00',' sta frame_pongdir403',
  ' inx',
  'frame_index_ok355'
 ].join('\n');
 source=source.replace(result[0],reverse);
 source=onlyOnce(source,'frame_tick_hi355\n!byte $00',
 'frame_tick_hi355\n!byte $00\nframe_pongdir403\n!byte $00','TEST355 scheduler state storage');
 return source;
}
function patch(source,spec){
 if(typeof source!=='string')return{source:source,route:null};
 if(source.includes('duration_next205\n')&&source.includes('frame205_map_lo'))
  return{source:patch205(source,spec),route:'TEST205/206/402'};
 if(source.includes('frame_advance355\n')&&source.includes('frame_index355'))
  return{source:patch355(source,spec),route:'TEST355'};
 // The TEST350 and TEST352 deltas contain forward-only frame differences.
 // Reversing their index is NOT sufficient; it would render incorrect pixels.
 if((source.includes('frame350_vblank\n')&&source.includes('patch_frame_')))
  throw Error('TEST403: this static frame delta exporter needs reverse transition data; Ping Pong is not supported by that route yet. No incorrect PRG generated.');
 return{source:source,route:null};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var prior=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var gr=this&&this.editor&&this.editor.graphic,frames=gr&&gr.frames||[];
  var spec;
  try{spec=request(args,frames.length);}catch(e){
   state.error=String(e.message||e);
   if(window.alert)window.alert(state.error);return false;
  }
  if(!spec)return prior.apply(this,arguments);
  var assembler=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!assembler||typeof assembler.assemble!=='function')
   return prior.apply(this,arguments);
  var saved=assembler.assemble,patched=0,route=null,self=this;
  state.attempts++;state.error=null;state.phase='PREPARING PING PONG';
  // Export PRG executes synchronously for the graphics engines handled here.
  // Always restore the assembler, even when the underlying exporter throws.
  assembler.assemble=function(source,address){
   var out=patch(source,spec);
   if(out.route){patched++;route=out.route;}
   return saved.call(this,out.source,address);
  };
  try{
   var result=prior.apply(self,arguments);
   if(result===false){
    state.phase='FAILED';state.error='Underlying PRG exporter rejected this project; no PASS is recorded.';
    return false;
   }
   if(patched){
    state.patched++;state.phase='PATCHED';
    state.last={route:route,frames:spec.count,from:spec.from,to:spec.to,
      sequence:'forward / reverse / loop without repeating endpoints',
      edits:'runtime scheduler only; no JSON/frame/palette changes'};
    if(window.console&&window.console.info)window.console.info('[RICO TEST403] Export PRG Frame Ping Pong',state.last);
   }else {
    state.phase='DELEGATED';
    state.last={route:'native or unsupported special route (not patched)',from:spec.from,to:spec.to};
   }
   return result;
  }catch(e){
   state.phase='FAILED';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[RICO TEST403] Frame Ping Pong',e);
   if(window.alert)window.alert('Export PRG — Frame Ping Pong: '+state.error);
   return false;
  }finally{
   assembler.assemble=saved;
  }
 };
 state.phase='READY';return true;
}
window.RICO_TEST403_FRAME_PINGPONG={version:403,state:state,request:request,
 patch:patch,patch205:patch205,patch355:patch355,install:install};
if(!install())console.warn('[RICO TEST403] ToPRGAdv is not ready');
})();
