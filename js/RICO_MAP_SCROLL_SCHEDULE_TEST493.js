/* TEST494 — independent frame and scroll timers for shared-map schedules.
 * A permanent origin screen makes arbitrary frame boundaries safe.
 * No editor mutation; unsupported combinations retain the previous exporter.
 */
(function(root){
'use strict';
var map=root.RICO_TEST462_STABLE_SCROLL,bridge=root.RICO_MAP_SCROLL_SID492,audio=root.RICO_TEST207_ORIGINAL_SID;
if(typeof ToPRGAdv==='undefined'||!map||!bridge||!audio||root.RICO_MAP_SCROLL_SCHEDULE493)return;
var old=ToPRGAdv.prototype.createPRG;
var state={version:494,phase:'ready',lastError:null,lastExport:null};
var directions=['left','right','up','down','diag-up-left','diag-up-right','diag-down-left','diag-down-right','up-left','up-right','down-left','down-right'];
function same(a,b){return !!a===!!b&&(!a||a.length===b.length&&Array.prototype.every.call(a,function(v,i){return v===b[i];}));}
function frameProxy(self,index,still){
 var ed=self.editor,g=ed.graphic,l=ed.layers.getSelectedLayerObject();
 var proxy=Object.create(self),e=Object.create(ed),graph=Object.create(g),layers=Object.create(ed.layers),layer=Object.create(l);
 graph.frames=[still?Object.assign({},g.frames[index],{ricoMapScrollV1:{type:'right',pixelsPerStep:1,ticksPerStep:1}}):g.frames[index]];
 layer.getCell=function(args){return l.getCell(Object.assign({},args,{frame:index}));};
 layer.getBackgroundColor=function(){return l.getBackgroundColor(index);};
 layer.getBorderColor=function(){return l.getBorderColor(index);};
 layers.getSelectedLayerObject=function(){return layer;};
 e.graphic=graph;e.layers=layers;proxy.editor=e;return proxy;
}
function isStill(c){return !c||!c.type||['none','off','disabled','false'].includes(String(c.type).toLowerCase());}
function dSafe(c){return c.pixelsPerStep+' px / '+c.ticksPerStep+' ticks';}
function candidate(self,args,withSID){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames;
 if(!fs||fs.length<2||fs.length>255)return null;
 // All wrapping directions, pixel steps and durations. Frame boundaries
 // are independent of the coarse copy cadence.
 if(!fs.every(function(f){
  var c=f.ricoMapScrollV1||{},n=Number(f.duration);
  return (isStill(c)||(directions.includes(c.type)&&(!/^(diag-|up-|down-)/.test(c.type)||c.diagonalEdgeMask!==false||Number(c.pixelsPerStep)===8)&&Number.isInteger(Number(c.pixelsPerStep))&&Number(c.pixelsPerStep)>=1&&Number(c.pixelsPerStep)<=8&&Number.isInteger(Number(c.ticksPerStep))&&Number(c.ticksPerStep)>=1&&Number(c.ticksPerStep)<=255))&&Number.isInteger(n)&&n>=1&&n<=65535&&Number(f.charsetBank||1)===1;
 })||!fs.some(function(f){return !isStill(f.ricoMapScrollV1);}))return null;
 var first=null,schedule=[],warnings=[];
 for(var i=0;i<fs.length;i++){
  var still=isStill(fs[i].ricoMapScrollV1),proxy=frameProxy(self,i,still),check=map.assess(proxy,args,withSID);
  if(!check.ok&&!check.minimumTicks)return null;
  var d=map.collect(proxy,args,check);
  if(still){d.dx=0;d.dy=0;d.type='static';d.pixels=0;d.ticks=1;}
  else {var min=Math.max(check.minimumTicks||1,Math.ceil((withSID?(d.uniform?3:4):(d.uniform?2:3))/Math.floor(8/d.pixels)));if(d.ticks<min)warnings.push('Frame '+(i+1)+': '+dSafe(fs[i].ricoMapScrollV1)+' exceeds conservative PAL copy budget (recommended ticks: '+min+')');}
  if(d.group466&&d.group466.present)return null;
  if(!first)first=d;
  else if(['w','h','x','y','bg','border','ecm','visibleHeight'].some(function(k){return d[k]!==first[k];})||
   !same(d.charset,first.charset)||!same(d.chars,first.chars)||!same(d.colors,first.colors)||!same(d.backgrounds,first.backgrounds))return null;
  schedule.push({dx:d.dx,dy:d.dy,type:d.type,duration:Number(fs[i].duration),ticks:d.ticks,pixels:d.pixels});
 }
 first.schedule=schedule;first.schedule494=true;first.warnings=warnings;return first;
}
function selected(args){var s=audio.getState&&audio.getState();return !!(args.sidData||args.music==='sid'||s&&s.enabled);}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 var withSID=selected(args),d;
 try{d=candidate(this,args,withSID);}catch(e){console.warn('[TEST494] preflight',e);return old.apply(this,arguments);}
 if(!d)return old.apply(this,arguments);
 state.phase='assembling';state.lastError=null;state.lastExport=null;
 try{
  var prg,timing,sid,result;
  if(d.warnings.length){console.warn('[TEST494]',d.warnings);if(args.download!==false&&root.alert)root.alert('Map Scroll: algunos pasos superan el presupuesto de copia PAL. Se conservará la duración de los frames y el scroll esperará al buffer cuando sea necesario, sin cambiar el proyecto.');}
  if(withSID){
   var raw=args.sidData||audio.getSelectedBytes&&audio.getSelectedBytes();
   if(!raw)throw Error('No hay archivo SID seleccionado. No se exportará un PRG sin el SID solicitado.');
   sid=audio.parseSID(raw);timing=bridge.timing(sid,args);result=bridge.assemble(this,d,sid,timing);prg=result.prg;
  }else prg=map.assemble(this,d);
  state.phase='assembled';state.lastExport={mode:'TEST494 independent frame timing',warnings:d.warnings,source:[d.w,d.h],frames:d.schedule.length,schedule:d.schedule,ecm:d.ecm,glyphs:d.glyphs,integrated:withSID,bytes:prg.length};
  if(withSID){
   state.lastExport.rateHz=timing.hz;state.lastExport.hardwareCIA=timing.cia;state.lastExport.sidLoad=sid.load;
   root.RICO_TEST228_LAST_EXPORT=Object.assign({patches:2,requestedMode:timing.requested===0?'AUTO':timing.requested===1?'MANUAL_50':'MANUAL_100'},state.lastExport);
   root.RICO_TEST212_LAST_EXPORT=root.RICO_TEST228_LAST_EXPORT;root.RICO_TEST207_LAST_ERROR=null;
   var ctl=typeof document!=='undefined'&&document.getElementById('ricoSid207Status');
   if(ctl)ctl.textContent='TEST494 '+d.schedule.length+' frames + PSID · '+(timing.cia?'CIA original':timing.hz+' Hz');
  }
  console.info('[TEST494]',state.lastExport);
  if(args.download!==false)root.download(prg,(args.filename||'C64').replace(/\.prg$/i,'')+(withSID?'_RICO494_SID.prg':'_RICO494.prg'),'application/prg');
  return prg;
 }catch(e){state.phase='error';state.lastError=String(e&&e.message||e);if(withSID)root.RICO_TEST207_LAST_ERROR=state.lastError;console.error('[TEST494]',e);if(root.alert)root.alert('Map Scroll TEST494: '+state.lastError);return false;}
};
root.RICO_MAP_SCROLL_SCHEDULE493={version:494,state:state,candidate:candidate};
console.info('[TEST494] independent arbitrary frame durations, wrapping directions, step and cadence installed.');
})(window);
