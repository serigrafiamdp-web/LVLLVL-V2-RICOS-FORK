/* TEST410 — Regression guard after TEST409 visual corruption and native PRG fallback.
 * Audit actual downloaded PRG route for verified 52x25 ECM multiframe projects.
 * Do not alter any 6502 assembly code, frame durations or source artwork.
 */
(function(){
'use strict';
if(window.RICO_TEST410_ECM_AUDIT)return;
var state={version:410,status:'READY',attempts:0,verified:0,blocked:0,
 last:null,error:null};
function typeAt(graphic,frame,i){
 var raw=frame&&frame.ricoMapScrollV1&&frame.ricoMapScrollV1.type||'';
 if(raw)return String(raw);
 try{
  var api=window.RICO_TEST75_MAP_SCROLL||window.RICO_TEST37_MAP_SCROLL;
  if(api&&api.getConfig){var c=api.getConfig(graphic,i);if(c&&c.type)return String(c.type);}
 }catch(e){}
 return '';
}
function expected(self){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames||[],
  layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!g||!layer||!layer.getScreenMode||fs.length<2||fs.length>32||
  !g.getGridWidth||!g.getGridHeight)return null;
 var mode=String(layer.getScreenMode());
 if(mode!=='c64ecm'&&mode!=='c64standard')return null;
 var width=g.getGridWidth(),height=g.getGridHeight();
 if(width!==52||height!==25)return null;  // user-reported 52x25, do not widen scope
 var types=fs.map(function(fr,i){return typeAt(g,fr,i);});
 var last=types[types.length-1];
 if(types.slice(0,-1).some(function(t){return !!t;}))return null;
 var route=null,expectedFile=null;
 if(last==='left'||last==='right'){
  route=fs.length===11?'402':'406';
  expectedFile=fs.length===11?'RICO_TEST402_ECM_11FRAMES.prg':'RICO_TEST406_ECM_FLEX_FRAMES.prg';
 }else if(last==='up'||last==='down'||
  /^diag-(up|down)-(left|right)$/.test(last)){
  route='408';
  expectedFile=last.indexOf('diag-')===0?'RICO_TEST408_ECM_DIAGONAL.prg':
   'RICO_TEST408_ECM_CARDINAL.prg';
 }
 if(!route)return null;
 return{route:route,expectedFile:expectedFile,types:types,frames:fs.length,
  width:width,height:height,mode:mode};
}
function readVersion(route){
 var o=route==='402'?window.RICO_TEST402_DIRECT_ECM:
   route==='406'?window.RICO_TEST406_FLEX_ECM:
   window.RICO_TEST408_ECM_ROUTE;
 return o&&o.state||null;
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var old=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=expected(this);
  if(!p)return old.apply(this,arguments);
  state.attempts++;state.error=null;
  var target=readVersion(p.route),before=target&&target.success||0;
  var priorDownload=window.download,held=[],that=this;
  var requested=!args||args.download!==false;
  if(requested&&typeof priorDownload==='function')
   window.download=function(data,name,mime){
    held.push({data:data,name:name,mime:mime});
    return undefined;
   };
  var result=null,crash=null;
  try{result=old.apply(that,arguments);}
  catch(err){crash=err;}
  finally{window.download=priorDownload;}
  var after=target&&target.success||0;
  var output=result instanceof Uint8Array?result:null;
  var valid=!!(target&&after===before+1&&output&&output.length>0);
  if(valid&&held.length){
   valid=held.length===1&&held[0].data===output&&
    held[0].name===p.expectedFile;
  }
  // 11-frame C64 ECM map players carry large glyph/map/color banks;
  // a ~15KB native fallback must never pass for this profile.
  if(valid&&p.frames===11&&output.length<30000)valid=false;
  if(crash||!valid||requested&&held.length!==1){
   var phase=target&&(target.phase||target.status||target.lastError||target.error)||'unavailable';
   state.blocked++;state.status='BLOCKED: incorrect export route';
   state.error='Requested '+p.route+' ECM for '+p.frames+' frames, '+p.width+'x'+p.height+
     ', scroll '+p.types[p.types.length-1]+'. Actual '+(output?output.length+' bytes':'no Uint8Array')+
     '; route success '+before+' -> '+after+'; download calls '+held.length+
     '; exporter state: '+phase+(crash?'; '+String(crash):'');
   state.last={intended:p,bytes:output&&output.length||0,held:held.map(function(h){
    return{name:h.name,bytes:h.data&&h.data.length||0};}),error:state.error};
   if(window.console&&window.console.error)
    window.console.error('[TEST410 ECM ROUTE BLOCKED]',state.last);
   if(window.alert)window.alert('TEST410 — Exportación ECM detenida para evitar un PRG corrupto.\n'+
    'Ruta esperada: TEST'+p.route+' ('+p.types[p.types.length-1]+', '+p.frames+' frames).\n'+
    'Se detectó otra ruta o una descarga incompleta. No se descargó el archivo.');
   return false;
  }
  state.verified++;state.status='CORRECT ECM EXPORT ROUTE';
  state.last={intended:p,bytes:output.length,
   outputFile:requested?p.expectedFile:'none (test)',routeSuccess:after};
  if(requested){
   // Re-issue the exact already-verified PRG download, once.
   priorDownload.call(window,held[0].data,held[0].name,held[0].mime);
  }
  return output;
 };
 return true;
}
window.RICO_TEST410_ECM_AUDIT={state:state,expected:expected,install:install};
install();
})();
