/* TEST493 — multi-frame direction schedules sharing one exact map.
 * A new frame resets the preview camera; prefetch that origin before committing.
 * No editor mutation; unsupported combinations retain the previous exporter.
 */
(function(root){
'use strict';
var map=root.RICO_TEST462_STABLE_SCROLL,bridge=root.RICO_MAP_SCROLL_SID492,audio=root.RICO_TEST207_ORIGINAL_SID;
if(typeof ToPRGAdv==='undefined'||!map||!bridge||!audio||root.RICO_MAP_SCROLL_SCHEDULE493)return;
var old=ToPRGAdv.prototype.createPRG;
var state={version:493,phase:'ready',lastError:null,lastExport:null};
var directions=['diag-up-left','diag-up-right','diag-down-left','diag-down-right','up-left','up-right','down-left','down-right'];
function same(a,b){return !!a===!!b&&(!a||a.length===b.length&&Array.prototype.every.call(a,function(v,i){return v===b[i];}));}
function frameProxy(self,index){
 var ed=self.editor,g=ed.graphic,l=ed.layers.getSelectedLayerObject();
 var proxy=Object.create(self),e=Object.create(ed),graph=Object.create(g),layers=Object.create(ed.layers),layer=Object.create(l);
 graph.frames=[g.frames[index]];
 layer.getCell=function(args){return l.getCell(Object.assign({},args,{frame:index}));};
 layer.getBackgroundColor=function(){return l.getBackgroundColor(index);};
 layer.getBorderColor=function(){return l.getBorderColor(index);};
 layers.getSelectedLayerObject=function(){return layer;};
 e.graphic=graph;e.layers=layers;proxy.editor=e;return proxy;
}
function candidate(self,args,withSID){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames;
 if(!fs||fs.length<2||fs.length>32)return null;
 // Initially support fine, diagonally moving frames on one common world.
 // Require a frame boundary on a coarse step and a shared charset.
 if(!fs.every(function(f){
  var c=f.ricoMapScrollV1||{},n=Number(f.duration);
  return directions.includes(c.type)&&c.diagonalEdgeMask!==false&&Number(c.pixelsPerStep)===1&&Number(c.ticksPerStep)===1&&Number.isInteger(n)&&n>=8&&n<=65528&&n%8===0&&Number(f.charsetBank||1)===1;
 }))return null;
 var first=null,schedule=[];
 for(var i=0;i<fs.length;i++){
  var proxy=frameProxy(self,i),check=map.assess(proxy,args,withSID);
  if(!check.ok)return null;
  var d=map.collect(proxy,args,check);
  if(d.group466&&d.group466.present)return null;
  if(!first)first=d;
  else if(['w','h','x','y','bg','border','ecm'].some(function(k){return d[k]!==first[k];})||
   !same(d.charset,first.charset)||!same(d.chars,first.chars)||!same(d.colors,first.colors)||!same(d.backgrounds,first.backgrounds))return null;
  schedule.push({dx:d.dx,dy:d.dy,type:d.type,duration:Number(fs[i].duration),steps:Number(fs[i].duration)/8});
 }
 first.schedule=schedule;return first;
}
function selected(args){var s=audio.getState&&audio.getState();return !!(args.sidData||args.music==='sid'||s&&s.enabled);}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 var withSID=selected(args),d;
 try{d=candidate(this,args,withSID);}catch(e){console.warn('[TEST493] preflight',e);return old.apply(this,arguments);}
 if(!d)return old.apply(this,arguments);
 state.phase='assembling';state.lastError=null;state.lastExport=null;
 try{
  var prg,timing,sid,result;
  if(withSID){
   var raw=args.sidData||audio.getSelectedBytes&&audio.getSelectedBytes();
   if(!raw)throw Error('No hay archivo SID seleccionado. No se exportará un PRG sin el SID solicitado.');
   sid=audio.parseSID(raw);timing=bridge.timing(sid,args);result=bridge.assemble(this,d,sid,timing);prg=result.prg;
  }else prg=map.assemble(this,d);
  state.phase='assembled';state.lastExport={mode:'TEST493 synchronized map schedule',source:[d.w,d.h],frames:d.schedule.length,schedule:d.schedule,ecm:d.ecm,glyphs:d.glyphs,integrated:withSID,bytes:prg.length};
  if(withSID){
   state.lastExport.rateHz=timing.hz;state.lastExport.hardwareCIA=timing.cia;state.lastExport.sidLoad=sid.load;
   root.RICO_TEST228_LAST_EXPORT=Object.assign({patches:2,requestedMode:timing.requested===0?'AUTO':timing.requested===1?'MANUAL_50':'MANUAL_100'},state.lastExport);
   root.RICO_TEST212_LAST_EXPORT=root.RICO_TEST228_LAST_EXPORT;root.RICO_TEST207_LAST_ERROR=null;
   var ctl=typeof document!=='undefined'&&document.getElementById('ricoSid207Status');
   if(ctl)ctl.textContent='TEST493 '+d.schedule.length+' frames + PSID · '+(timing.cia?'CIA original':timing.hz+' Hz');
  }
  console.info('[TEST493]',state.lastExport);
  if(args.download!==false)root.download(prg,(args.filename||'C64').replace(/\.prg$/i,'')+(withSID?'_RICO493_SID.prg':'_RICO493.prg'),'application/prg');
  return prg;
 }catch(e){state.phase='error';state.lastError=String(e&&e.message||e);if(withSID)root.RICO_TEST207_LAST_ERROR=state.lastError;console.error('[TEST493]',e);if(root.alert)root.alert('Map Scroll TEST493: '+state.lastError);return false;}
};
root.RICO_MAP_SCROLL_SCHEDULE493={version:493,state:state,candidate:candidate};
console.info('[TEST493] 24-row synchronized map scroll and shared-map direction schedule installed.');
})(window);
