/* TEST386 — Correct TEST385 clipping at the source.
 * The native Frames bar lives INSIDE the clipped center SplitPanel.
 * width:100vw + z-index on that child cannot escape an ancestor's clipping
 * or stacking context. Move the SAME actual #frames node (not a clone)
 * into document.body, preserve its event handlers, and reserve a bottom
 * boundary for the fixed right dock (TEST359) using a hard height limit.
 * Only UI geometry changes; exporters and character data are untouched.
 */
(function(){
'use strict';
if(window.RICO_TEST386_FRAMEBAR_PORTAL)return;
var state={version:386,last:'WAITING',installed:false,portaled:false,
  footerHeight:0,barHeight:0,barBottom:0,rightWidth:0,overlapPx:null,lastError:null};
var current=null,home=null,anchor=null,frameBottom=20,frameHeight=38,
    priorViewportHeight=0,pending=false,resizer=null,observed=null,
    styleId='rico386-framebar-portal-style';
function styles(){
 if(document.getElementById(styleId))return;
 var css=document.createElement('style');
 css.id=styleId;
 css.textContent=[
  '#frames.rico386-framebar-portal{',
  'position:fixed!important;left:0!important;right:0!important;top:auto!important;',
  'width:100vw!important;max-width:none!important;min-width:0!important;',
  'display:flex!important;flex-wrap:nowrap!important;align-items:center!important;',
  'box-sizing:border-box!important;overflow-x:auto!important;overflow-y:hidden!important;',
  'white-space:nowrap!important;z-index:500!important;',
  'background:#1c1c1c!important;',
  'scrollbar-width:thin;scrollbar-color:#666 #1c1c1c;',
  '}',
  '#frames.rico386-framebar-portal > *{flex-shrink:0!important;}'
 ].join('');
 (document.head||document.documentElement).appendChild(css);
}
function eastPane(){
 if(!window.UI||!UI.exists||!UI.exists('textModeEditor'))return null;
 var split=UI('textModeEditor');
 if(!split||!split.id||!(Number(split.eastSize)>0))return null;
 var pane=document.getElementById(split.id+'east');
 var bar=document.getElementById(split.id+'eastbar');
 if(!pane||!bar||!pane.isConnected||pane.style.display==='none')return null;
 return{split:split,pane:pane,bar:bar};
}
function visible(el){
 if(!el||!el.isConnected)return false;
 var rect=el.getBoundingClientRect(),cs=window.getComputedStyle(el);
 return rect.width>=100&&rect.height>=22&&rect.height<=120&&
    cs.display!=='none'&&cs.visibility!=='hidden';
}
function locate(){
 if(current&&current.isConnected&&current.parentNode===document.body)return current;
 var nodes=document.querySelectorAll('#frames'),candidate=null;
 for(var i=0;i<nodes.length;i++){
  if(nodes[i].parentNode!==document.body&&visible(nodes[i])){
   candidate=nodes[i];break;
  }
 }
 return candidate||document.getElementById('frames');
}
function rememberFrameMetrics(el){
 var rect=el.getBoundingClientRect();
 if(rect.height<22||rect.height>120||rect.bottom<window.innerHeight-170||
    rect.bottom>window.innerHeight+8)return false;
 frameHeight=Math.max(28,Math.min(76,Math.round(rect.height)));
 frameBottom=Math.max(0,Math.min(75,Math.round(window.innerHeight-rect.bottom)));
 priorViewportHeight=window.innerHeight;
 return true;
}
function portal(el){
 if(!el||el.parentNode===document.body){
  if(el&&el===current)return true;
  return false;
 }
 if(!visible(el)||!rememberFrameMetrics(el))return false;
 if(current&&current!==el&&current.parentNode===document.body){
  // Native UI regenerated #frames. Keep only the live native toolbar.
  current.remove();
 }
 home=el.parentNode;
 anchor=document.createComment('RICO TEST386: live Frames bar moved to body; home retained');
 home.insertBefore(anchor,el);
 document.body.appendChild(el); // MOVE, never clone: original handlers survive.
 el.classList.add('rico386-framebar-portal');
 current=el;
 state.portaled=true;
 return true;
}
function positionBar(el){
 if(!el||el.parentNode!==document.body)return false;
 // Re-measure from the original UI slot when its panel has valid geometry.
 // On ordinary window resizes the native footer stays bottom-aligned.
 if(home&&home.isConnected){
  var h=home.getBoundingClientRect();
  if(h.height>=frameHeight-6&&h.height<=frameHeight+8&&
     h.bottom>=window.innerHeight-140&&h.bottom<=window.innerHeight+5)
    frameBottom=Math.max(0,Math.min(75,Math.round(window.innerHeight-h.bottom)));
 }
 var updates={height:frameHeight+'px',bottom:frameBottom+'px',
  position:'fixed',left:'0px',right:'0px',top:'auto',width:'100vw',zIndex:'500'};
 for(var name in updates)if(Object.prototype.hasOwnProperty.call(updates,name)&&
    (el.style.getPropertyValue(name)!==updates[name]||
     el.style.getPropertyPriority(name)!=='important'))
  el.style.setProperty(name,updates[name],'important');
 return true;
}
function limitDock(e,footer){
 // TEST359 is fixed to viewport top:0, bottom:0. Changing bottom alone can
 // lose to an explicit height written by SplitPanel.resize. Constrain BOTH.
 var extent='calc(100vh - '+footer+'px)';
 for(var panel of [e.pane,e.bar]){
  panel.style.setProperty('position','fixed','important');
  panel.style.setProperty('bottom',footer+'px','important');
  panel.style.setProperty('height',extent,'important');
  panel.style.setProperty('max-height',extent,'important');
  panel.style.setProperty('box-sizing','border-box','important');
 }
 e.pane.style.setProperty('overflow','hidden','important');
}
function geometry(){
 var e=eastPane(),r=current&&current.isConnected?current.getBoundingClientRect():null;
 var er=e&&e.pane.getBoundingClientRect();
 return{hasFrames:!!r,portaled:!!(current&&current.parentNode===document.body),
  frame:r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null,
  right:er?{top:er.top,bottom:er.bottom,height:er.height}:null,
  overlapPx:r&&er?Math.max(0,Math.min(r.bottom,er.bottom)-Math.max(r.top,er.top)):null,
  reserved:state.footerHeight};
}
function apply(){
 try{
  if(window.UI&&UI.isMobile&&UI.isMobile.any&&UI.isMobile.any()){
   state.last='MOBILE NOT MODIFIED';return false;
  }
  var e=eastPane();
  if(!e){state.last='RIGHT DOCK NOT READY';return false;}
  var el=locate();
  if(!el||(!state.portaled&&!visible(el))){
   state.last='FRAMES NOT READY';return false;
  }
  styles();
  if(el.parentNode!==document.body&&!portal(el)){
   state.last='FRAMES NOT AT FOOTER';return false;
  }
  if(!positionBar(el)){state.last='POSITION FAILED';return false;}
  var reserved=Math.max(48,Math.min(160,frameHeight+frameBottom+5));
  limitDock(e,reserved);
  var prior=state.footerHeight;
  state.footerHeight=reserved;
  state.barBottom=frameBottom;state.barHeight=frameHeight;
  state.rightWidth=e.split.eastSize;
  state.installed=true;
  state.last='PORTALED FRAMES; RIGHT DOCK RESERVED';
  state.lastError=null;
  var check=geometry();state.overlapPx=check.overlapPx;
  if(prior!==reserved){
   var dock=window.RICO_TEST358_DOCK;
   if(dock&&dock.rightDock&&dock.rightDock.active){
    var split=dock.rightDock.split;
    if(split&&split.resize)split.resize();
    if(dock.forceFit)dock.forceFit();
   }
  }
  return true;
 }catch(err){
  state.last='ERROR';state.lastError=String(err&&err.message||err);
  console.warn('[RICO TEST386] footer layout',err);
  return false;
 }
}
function schedule(){
 if(pending)return;
 pending=true;
 requestAnimationFrame(function(){pending=false;apply();});
}
function monitor(){
 if(typeof ResizeObserver==='undefined'||!home||observed===home)return;
 if(!resizer)resizer=new ResizeObserver(schedule);
 if(observed)resizer.unobserve(observed);
 observed=home;resizer.observe(home);
}
function init(){
 if(!document.body){document.addEventListener('DOMContentLoaded',init,{once:true});return;}
 styles();apply();monitor();
 window.addEventListener('resize',schedule);
 // Re-apply after native splitter resizes and the user restores a dock
 // status. The pass is idempotent; no extra controls or canvas copies.
 window.setInterval(function(){apply();monitor();},900);
 console.info('[RICO TEST386] Portal live Frames bar above the bottom-safe right dock.');
}
window.RICO_TEST386_FRAMEBAR_PORTAL={version:386,state:state,apply:apply,inspect:geometry};
init();
})();