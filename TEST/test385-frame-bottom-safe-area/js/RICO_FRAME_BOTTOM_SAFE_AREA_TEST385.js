/* TEST385 — Full-width Frames toolbar + bottom safe area for right dock.
 * Fixes TEST359's forced bottom:0 fixed east overlay clipping native frame
 * controls (New Frame, Duplicate, Delete, etc.). All existing DOM nodes,
 * listeners, native split widths, saved dock status and frame data preserved.
 * Desktop text editor only. Uses measured Frames row geometry; no hardcoded
 * 80px workspace reduction when Frames isn't visible.
 */
(function(){
'use strict';
if(window.RICO_TEST385_FRAME_SAFE_AREA)return;
var state={version:385,installed:false,last:'WAITING FOR FRAMES',safeBottom:0,
  framesBottom:0,frameHeight:0,rightWidth:0,checks:0,lastError:null};
var id='rico385-framebar-css',timer=null,raf=0,observed=null,ro=null,prevSafe=null;
function addCSS(){
 if(document.getElementById(id))return;
 var style=document.createElement('style');
 style.id=id;
 style.textContent=[
  '#frames.rico385-full-width-frames{',
  'box-sizing:border-box!important;',
  'overflow-x:auto!important;overflow-y:hidden!important;',
  'max-width:none!important;min-width:0!important;',
  'scrollbar-width:thin;scrollbar-color:#555 #1c1c1c;',
  '}',
  '#frames.rico385-full-width-frames > *{flex-shrink:0;}'
 ].join('');
 document.head.appendChild(style);
}
function nativeEast(){
 if(!window.UI||!UI.exists||!UI.exists('textModeEditor'))return null;
 var split=UI('textModeEditor');
 if(!split||!split.id||!(split.eastSize>0))return null;
 var east=document.getElementById(split.id+'east');
 var bar=document.getElementById(split.id+'eastbar');
 if(!east||!bar||east.style.display==='none')return null;
 return {east:east,bar:bar,split:split};
}
function frameBand(){
 var node=document.getElementById('frames');
 if(!node||!node.isConnected||!node.getClientRects().length)return null;
 var cs=window.getComputedStyle(node),r=node.getBoundingClientRect();
 if(cs.display==='none'||cs.visibility==='hidden'||r.height<20||r.width<100)return null;
 // Ignore transient zero/layout initialization coordinates.
 if(r.top<window.innerHeight-160||r.bottom>window.innerHeight+2)return null;
 var strip=Math.round(window.innerHeight-r.bottom);
 var bottom=node.classList.contains('rico385-full-width-frames')?
   Number(node.dataset.rico385Bottom||strip):strip;
 var h=Math.max(28,Math.min(75,Math.round(r.height)));
 bottom=Math.max(0,Math.min(72,Math.round(bottom)));
 return {node:node,height:h,bottom:bottom};
}
function pinFrameBar(b){
 var n=b.node;
 n.classList.add('rico385-full-width-frames');
 n.dataset.rico385Bottom=String(b.bottom);
 // Pin the SAME existing frame controls above the native thumbnails strip.
 // This makes buttons beyond the work/tiles divider clickable without
 // cloning/reparenting any controls or changing their listeners.
 var updates={
  position:'fixed',top:'auto',left:'0px',right:'0px',
  bottom:b.bottom+'px',height:b.height+'px',
  width:'100vw',zIndex:'220'
 };
 for(var key in updates)if(Object.prototype.hasOwnProperty.call(updates,key)&&n.style.getPropertyValue(key)!==updates[key])
  n.style.setProperty(key,updates[key],'important');
}
function reserveEast(east,bottom){
 // TEST359 owns top:0 / native width / fixed positioning. Override ONLY
 // bottom inset with importance so UI splitter resizes cannot undo it.
 var s=bottom+'px';
 for(var n of [east.east,east.bar]){
  if(n.style.getPropertyValue('bottom')!==s||
    n.style.getPropertyPriority('bottom')!=='important')
    n.style.setProperty('bottom',s,'important');
  if(n.style.getPropertyValue('height')!=='auto'||
    n.style.getPropertyPriority('height')!=='important')
    n.style.setProperty('height','auto','important');
 }
}
function apply(){
 try{
  state.checks++;
  if(window.UI&&UI.isMobile&&UI.isMobile.any&&UI.isMobile.any()){
   state.last='MOBILE SKIPPED';return false;
  }
  var e=nativeEast(),b=frameBand();
  if(!e||!b){state.last=e?'FRAMES NOT VISIBLE':'RIGHT DOCK NOT READY';return false;}
  addCSS();
  // From top of the frame controls to the screen edge, including thumbnails.
  // 4px separation keeps the side palette resize handle clear of the row.
  var reserved=Math.max(48,Math.min(140,b.bottom+b.height+5));
  pinFrameBar(b);
  reserveEast(e,reserved);
  state.safeBottom=reserved;state.framesBottom=b.bottom;
  state.frameHeight=b.height;state.rightWidth=e.split.eastSize;
  state.installed=true;state.last='FRAMES FULL WIDTH; RIGHT DOCK ABOVE FOOTER';state.lastError=null;
  if(prevSafe!==reserved){
   prevSafe=reserved;
   var dock=window.RICO_TEST358_DOCK;
   if(dock&&dock.rightDock&&dock.rightDock.active){
    // Existing C17 native split recalculates inner canvas sizes. Its own
    // manual divider tracking prevents overriding user-adjusted split ratio.
    var sp=dock.rightDock.split;
    if(sp&&typeof sp.resize==='function')sp.resize();
    if(typeof dock.forceFit==='function')dock.forceFit();
   }
   window.dispatchEvent(new Event('rico385-frames-safe-area'));
  }
  return true;
 }catch(ex){
  state.last='ERROR';state.lastError=String(ex&&ex.message||ex);
  console.warn('[RICO TEST385] nonfatal layout',ex);return false;
 }
}
function schedule(){
 if(raf)return;
 raf=requestAnimationFrame(function(){raf=0;apply();});
}
function observe(){
 var frames=document.getElementById('frames');
 if(!frames||!frames.parentElement||typeof ResizeObserver==='undefined')return;
 var parent=frames.parentElement;
 if(observed===parent)return;
 if(!ro)ro=new ResizeObserver(schedule);
 if(observed)ro.unobserve(observed);
 observed=parent;ro.observe(parent);
}
function init(){
 if(!document.body){document.addEventListener('DOMContentLoaded',init,{once:true});return;}
 addCSS();apply();observe();
 window.addEventListener('resize',schedule);
 // Native frame UI mounts asynchronously; reapply after dock visibility,
 // saved layout restore or central splitter changes.
 timer=window.setInterval(function(){apply();observe();},1500);
 console.info('[RICO TEST385] Frames toolbar owns full footer width; full-height right dock stops above its safe area.');
}
window.RICO_TEST385_FRAME_SAFE_AREA={version:385,state:state,apply:apply,schedule:schedule};
init();
})();