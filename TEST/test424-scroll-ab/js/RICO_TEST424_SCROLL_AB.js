/* TEST424 — opt-in A/B timing experiment for a specific 40x25 C64 Standard
 * one-frame Ping Pong RIGHT, 8 pixels / 1 tick, without SID or animations.
 * A: byte-identical existing export routing.
 * B: same TEST379 assembly, only increase bounded Color RAM IRQ work
 *    from 40 to 96 changed cells per tick. Does not change pixels, frames,
 *    palette, screen copy, charset, map movement or play duration.
 * Isolated page ONLY: production index.html stays untouched.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var mode=/^(?:fast|base)$/.test((new URLSearchParams(location.search)).get('test424')||'')?
    new URLSearchParams(location.search).get('test424'):'base';
var fast=mode==='fast';
var old=ToPRGAdv.prototype.createPRG;
var state={version:424,variant:fast?'FAST (96 changes/IRQ)':'BASE (40 changes/IRQ)',attempts:0,applied:0,last:'READY',eligible:false,error:null};
var ANCHOR=' lda #$28\n sta patch_budget\npatch_commit_loop';
function hasExtras(ts){
 if(!ts)return true;
 var r=ts.getDocRecord&&ts.getDocRecord(),data=r&&r.data||{},groups=data.ricoGroupAnimationsV1||{};
 if((groups.bank1&&groups.bank1.length)||(groups.bank2&&groups.bank2.length))return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
  var a=ts.getAnimatedType(i);
  if(a!==false&&a!==null&&a!==undefined&&a!=='')return true;
 }
 return false;
}
function eligible(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames;
 if(!fs||fs.length!==1||!g.getGridWidth||!g.getGridHeight||
    g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fs[0],s=f&&f.ricoMapScrollV1||{};
 if(s.type!=='pingpong-right'||Number(s.pixelsPerStep)!==8||
    Number(s.ticksPerStep)!==1||Number(f.charsetBank||1)!==1)return false;
 var l=ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!l||!l.getScreenMode||l.getScreenMode()!=='c64standard')return false;
 if(args&&(args.sidData||args.musicData||args.music==='sid'||args.music==='yes'||
    args.mode==='extended'||args.mode==='multicolor'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID;
 if(sid&&sid.getState&&sid.getState()&&sid.getState().enabled)return false;
 var w=f.ricoWindowDimensionV1||{x:0,y:0,width:40,height:25},
     a=f.ricoScrollAreaV1||{x:0,y:0,width:40,height:25};
 if([w,a].some(function(z){return Number(z.x)!==0||Number(z.y)!==0||
  Number(z.width)!==40||Number(z.height)!==25;}))return false;
 var ts=l.getTileSet&&l.getTileSet();
 if(hasExtras(ts))return false;
 return true;
}
function patch(source){
 if(typeof source!=='string'||source.indexOf('frame_tick_scroll\n')<0||
    source.indexOf('build_sparse_colors\n')<0||
    source.indexOf('commit_sparse_colors\n')<0)return{source:source,patched:false};
 if(source.split(ANCHOR).length!==2)return{source:source,patched:false};
 return{source:source.replace(ANCHOR,' lda #$60\n sta patch_budget\npatch_commit_loop'),
   patched:true};
}
ToPRGAdv.prototype.createPRG=function(args){
 var ok=eligible(this,args||{});
 state.eligible=ok;
 if(!ok){
  state.last='DELEGATED — other project / mode';
  return old.apply(this,arguments);
 }
 state.attempts++;state.error=null;state.last=fast?'FAST BUILD':'BASE BUILD';
 if(!fast)return old.apply(this,arguments);
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||typeof asm.assemble!=='function'){
  state.last='NO ASSEMBLER';state.error='g_app.assembler unavailable';
  if(window.alert)alert('TEST424: ensamblador no disponible. No se generó un FAST.');
  return false;
 }
 var orig=asm.assemble,patchedCount=0;
 asm.assemble=function(source,origin){
  var changed=patch(source);
  if(changed.patched)patchedCount++;
  return orig.call(this,changed.source,origin);
 };
 try{
  var result=old.apply(this,arguments);
  if(result!==false&&patchedCount===1){
   state.applied++;state.last='FAST ASSEMBLED — VICE PENDING';
   console.info('[RICO TEST424] TEST379 sparse Color RAM cap: 40 -> 96 writes/IRQ. No other ASM changes.');
  }else{
   state.last=result===false?'UNDERLYING EXPORT ERROR':'FAST NOT APPLIED';
   state.error='ASM patch count='+patchedCount;
   console.warn('[RICO TEST424] no FAST result: '+state.error);
   if(result!==false&&window.alert)alert('TEST424: no se aplicó la optimización; no marques este archivo como FAST.');
  }
  return result;
 }catch(e){
  state.error=String(e&&e.message||e);state.last='ERROR';
  throw e;
 }finally{asm.assemble=orig;}
};
window.RICO_TEST424_SCROLL_AB={state:state,eligible:eligible,patch:patch};
if(typeof document!=='undefined')document.title='TEST424 '+(fast?'FAST':'BASE')+' — '+document.title;
console.log('[RICO TEST424] Variant '+state.variant+' — safe isolated A/B mode, production unchanged.');
})();