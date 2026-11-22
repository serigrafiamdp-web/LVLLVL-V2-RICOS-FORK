/* TEST411 diagonal: safe fast-row optimization on existing TEST378 engine.
 * NO new renderer and NO pixel buffer shifting. Reuses the tested TEST378
 * fastRenderer378 with minimal per-row padding, when all source maps fit RAM.
 * A 52x25 11-frame project with 10 still + 48x25 diagonal fits 12175
 * bytes per map and color bank: 10x1000 + 25x(48+39), <= $3000.
 * Each row source is padded 39 characters, enabling 40-cell contiguous loads
 * from ANY camera X. Foreground and ECM screen codes repacked by TEST408.
 */
(function(){
'use strict';
if(window.RICO_TEST411_FAST_DIAGONAL_ROWS)return;
var state={version:'411D',status:'READY',attempts:0,patched:0,delegated:0,
 last:null,error:null};
function isCandidate(self){
 var rt=window.RICO_TEST408_ECM_ROUTE,profile=rt&&rt.baseline&&rt.baseline(self);
 if(!rt||!profile||!rt.diagonalBridge(profile)||(profile.fs.length<2||profile.fs.length>11)||
  profile.width!==52||profile.height!==25||profile.mode!=='c64ecm')return null;
 if(profile.types.slice(0,-1).some(function(t){return !!t;}))return null;
 var last=profile.types[profile.fs.length-1];
 if(!/^diag-(up|down)-(left|right)$/.test(last))return null;
 if(profile.fs.some(function(f){return Number(f.charsetBank||1)!==1;}))return null;
 var rect=profile.fs[profile.fs.length-1].ricoScrollAreaV1||{};
 if(rect.width!==48||rect.height!==25||rect.x!==0||rect.y!==0)return null;
 var still=profile.fs.slice(0,-1);
 if(still.some(function(f){
   var a=f.ricoScrollAreaV1||{};
   return a.width!==40||a.height!==25||a.x!==6||a.y!==0;
 }))return null;
 return profile;
}
function pad(plan){
 if(!plan||plan.fastRows378||!plan.frames||plan.frames.length<2||plan.frames.length>11)return null;
 var fs=plan.frames,last=fs.length-1;
 if(fs.some(function(f,i){
  return !f||f.group||f.bank!==1||f.areaHeight!==25||
   f.areaWidth!==(i===last?48:40)||f.rowStride!==f.areaWidth||
   f.map.length!==f.areaWidth*f.areaHeight||
   f.colors.length!==f.map.length;
 }))return null;
 // Only last moving frame needs column wrap padding. The initial 10 still
 // frames have cameraX=0 and 40 source columns; contiguous read is safe.
 for(var i=0;i<last;i++){
  if(!fs[i].still||fs[i].cameraX!==0||fs[i].cameraY!==0)return null;
 }
 if(fs[last].still)return null;
 var d=fs[last],w=d.areaWidth,repeat=39,nextMap=[],nextColors=[];
 for(var row=0;row<d.areaHeight;row++){
   var lo=row*w,hi=lo+w;
   var sourceMap=d.map.slice(lo,hi),sourceColors=d.colors.slice(lo,hi);
   nextMap.push.apply(nextMap,sourceMap);
   nextColors.push.apply(nextColors,sourceColors);
   nextMap.push.apply(nextMap,sourceMap.slice(0,repeat));
   nextColors.push.apply(nextColors,sourceColors.slice(0,repeat));
 }
 d.map=nextMap;d.colors=nextColors;d.rowStride=w+repeat;
 var offset=0,entry=[],limit=0x3000;
 for(var j=0;j<fs.length;j++){
  var length=fs[j].map.length;
  if(length!==fs[j].areaHeight*fs[j].rowStride||
     fs[j].colors.length!==length||offset+length>limit)throw Error('TEST411D: fast-row data would overlap $A000.');
  entry.push({map:0x4000+offset,colors:0x7000+offset,length:length});
  offset+=length;
 }
 plan.entry=entry;plan.bytesPerBank=offset;plan.fastRows378=true;
 return{plan:plan,sourceBytes:offset,extraBytes:25*repeat,
  sourceColumns:48,paddedColumns:87,unchangedFrames:last};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var old=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=isCandidate(this),D=window.RICO_TEST363_DIAGONAL_MULTIFRAME;
  if(!p||!D||!D.collect)return old.apply(this,arguments);
  var prior=D.collect,planInfo=null,that=this;
  state.attempts++;state.error=null;state.status='BUILDING';
  D.collect=function(self){
   var plan=prior.call(this,self),result=pad(plan);
   if(result){planInfo=result;return result.plan;}
   return plan;
  };
  try{
   var prg=old.apply(that,arguments);
   if(prg instanceof Uint8Array&&planInfo){
    state.patched++;state.status='ASSEMBLED / VICE PENDING';
    state.last={frames:p.fs.length,direction:p.types[p.fs.length-1],engine:'TEST378 native fast-row compositor',
     width:48,paddedWidth:87,mapBytes:planInfo.sourceBytes,
     colorBytes:planInfo.sourceBytes,extraPadding:planInfo.extraBytes,
     bytes:prg.length,ticks:p.fs[p.fs.length-1].ricoMapScrollV1.ticksPerStep,
     pixels:p.fs[p.fs.length-1].ricoMapScrollV1.pixelsPerStep};
   }else{state.status=prg===false?'EXPORT FAILED':'DELEGATED';state.delegated++;}
   return prg;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST411D]',e);
   if(window.alert)window.alert('TEST411 Diagonal Fast Rows: '+state.error);
   return false;
  }finally{D.collect=prior;}
 };
 return true;
}
window.RICO_TEST411_FAST_DIAGONAL_ROWS={state:state,pad:pad,isCandidate:isCandidate,install:install};
install();
})();
