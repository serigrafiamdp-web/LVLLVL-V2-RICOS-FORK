/* TEST387 — Reencuadrar Window, non-destructive viewport alignment.
 * Adds a Frames-toolbar option for a Screen expanded on one side.
 * Character cells, colors, charset, Frame Duration, scroll type and speed
 * are NEVER moved/rewritten. Optional all-frame alignment also checks that
 * each Scroll Area contains the new Window; non-scroll frames use a same-size
 * Scroll Area aligned with the new Window.
 */
(function(){
'use strict';
if(window.RICO_TEST387_REFRAME)return;
var VERSION=387,buttonId='rico387-reframe-button',overlayId='rico387-dialog';
var state={version:VERSION,installed:false,opened:0,saved:0,last:'WAITING',lastError:null};
function gr(){
 return window.g_app&&g_app.textModeEditor&&g_app.textModeEditor.graphic||null;
}
function index(g){var n=g.getCurrentFrame?Number(g.getCurrentFrame()):Number(g.currentFrame)||0;
 return Math.min(Math.max(0,n),Math.max(0,g.frames.length-1));}
function size(g){return{w:g.getGridWidth(),h:g.getGridHeight()};}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function rect(c,W,H){
 var x=clamp(Math.round(Number(c&&c.x)||0),0,Math.max(0,W-1));
 var y=clamp(Math.round(Number(c&&c.y)||0),0,Math.max(0,H-1));
 return {version:1,x:x,y:y,width:clamp(Math.round(Number(c&&c.width)||W),1,W-x),
  height:clamp(Math.round(Number(c&&c.height)||H),1,H-y),clearOutside:false};
}
function activeRect(g,n){
 var api=window.RICO_TEST75_WINDOW_DIMENSION,s=size(g),f=g.frames[n];
 var r=api&&api.getConfig?api.getConfig(g,n):f.ricoWindowDimensionV1;
 return rect(r,s.w,s.h);
}
function areaRect(g,n){
 var api=window.RICO_TEST75_WINDOW_DIMENSION,s=size(g),f=g.frames[n];
 var r=api&&api.getScrollArea?api.getScrollArea(g,n):f.ricoScrollAreaV1;
 return rect(r,s.w,s.h);
}
function contains(a,b){
 return b.x>=a.x&&b.y>=a.y&&b.x+b.width<=a.x+a.width&&b.y+b.height<=a.y+a.height;
}
function scrollActive(f){return !!(f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type);}
function expandedArea(area,window,s,isScroll){
 // On a static frame, only the visible window matters. Keep Scroll Area
 // the original size, positioned around it. For scrolling frames preserve
 // their original scrollable extent; expand only the part that is missing.
 if(!isScroll){
  var w=clamp(Math.max(window.width,area.width),window.width,s.w),
      h=clamp(Math.max(window.height,area.height),window.height,s.h);
  return rect({x:clamp(window.x,0,s.w-w),y:clamp(window.y,0,s.h-h),width:w,height:h},s.w,s.h);
 }
 var x=Math.min(area.x,window.x),y=Math.min(area.y,window.y);
 var right=Math.max(area.x+area.width,window.x+window.width);
 var down=Math.max(area.y+area.height,window.y+window.height);
 return rect({x:x,y:y,width:Math.min(s.w,right)-x,height:Math.min(s.h,down)-y},s.w,s.h);
}
function plan(g,x,y,all,fit){
 if(!g||!g.frames||!g.frames.length)throw Error('No hay frames para reencuadrar.');
 var s=size(g),n=index(g),original=activeRect(g,n),ids=all?g.frames.map(function(_,i){return i;}):[n],changes=[];
 ids.forEach(function(i){
  var f=g.frames[i],w=activeRect(g,i),a=areaRect(g,i);
  if(w.width>s.w||w.height>s.h)throw Error('Frame '+(i+1)+' tiene una Window mayor que el Screen.');
  var target=rect({x:clamp(Math.round(x),0,s.w-w.width),y:clamp(Math.round(y),0,s.h-w.height),
    width:w.width,height:w.height},s.w,s.h);
  if(!contains(a,target)){
   if(!fit)throw Error('Frame '+(i+1)+': Window fuera del Scroll Area. Activá "Ajustar Scroll Area".');
   a=expandedArea(a,target,s,scrollActive(f));
   if(!contains(a,target))throw Error('Frame '+(i+1)+': no se puede contener la Window en el Scroll Area.');
  }else if(!scrollActive(f)&&fit){
   // Keep non-scrolling frames' source rectangle aligned to the viewport,
   // avoiding a misleading 0,0 Scroll Area on a newly right-aligned frame.
   a=expandedArea(a,target,s,false);
  }
  changes.push({frame:i,window:target,area:a,scroll:scrollActive(f)});
 });
 return{size:s,changes:changes,anchor:original,current:n};
}
function apply(g,changes){
 // The project uses these same two persisted per-frame fields as TEST75.
 // Use a single render invalidation after the transaction instead of N
 // redraws, so 10+ frames don't stutter or mutate their tile data.
 changes.forEach(function(c){
  var f=g.frames[c.frame];
  f.ricoWindowDimensionV1=c.window;
  f.ricoScrollAreaV1=c.area;
 });
 try{if(g.__ricoMap37)g.__ricoMap37=null;
  if(g.invalidateAllCells)g.invalidateAllCells();
  if(g.redraw)g.redraw({allCells:true});
 }catch(e){console.warn('[TEST387] nonfatal preview redraw',e);}
 state.saved++;state.last='REFRAMED '+changes.length+' FRAME(S)';
 return changes.length;
}
function node(tag,cls,label){
 var n=document.createElement(tag);
 if(cls)n.className=cls;
 if(typeof label==='string')n.textContent=label;
 return n;
}
function addStyle(){
 if(document.getElementById('rico387style'))return;
 var s=node('style');s.id='rico387style';
 s.textContent=[
 '#'+overlayId+'{position:fixed;inset:0;z-index:2147482100;',
 'background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:12px;}',
 '#'+overlayId+' .rico387-box{width:min(490px,calc(100vw - 24px));',
 'max-height:calc(100vh - 36px);overflow:auto;box-sizing:border-box;',
 'border:1px solid #626262;border-radius:5px;background:#202020;color:#eee;',
 'box-shadow:0 14px 36px #000c;padding:17px;font:12px/1.5 Arial,sans-serif;}',
 '#'+overlayId+' .rico387-heading{font-size:16px;font-weight:600;margin-bottom:8px;}',
 '#'+overlayId+' .rico387-sub{color:#bcbcbc;line-height:1.55;margin-bottom:12px;}',
 '#'+overlayId+' .rico387-line{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0;}',
 '#'+overlayId+' .rico387-line label{min-width:76px;}',
 '#'+overlayId+' input[type=number]{background:#eee;color:#111;padding:3px;width:58px;height:25px;}',
 '#'+overlayId+' input[type=checkbox]{accent-color:#6764dc;}',
 '#'+overlayId+' button{border:1px solid #5f5f5f;background:#363636;color:#eee;',
 'padding:5px 9px;border-radius:3px;cursor:pointer;}',
 '#'+overlayId+' button:hover{background:#505050;}',
 '#'+overlayId+' button.rico387-primary{background:#3430a5;border-color:#7775c7;}',
 '#'+overlayId+' .rico387-preview{height:56px;position:relative;background:#101010;',
 'border:1px solid #555;margin:12px 0 4px;}',
 '#'+overlayId+' .rico387-sample{position:absolute;top:6px;bottom:6px;border:2px solid #8581ff;',
 'box-sizing:border-box;background:rgba(80,76,208,.2);}',
 '#'+overlayId+' .rico387-note{color:#bcbcbc;font-size:11px;margin-top:10px;}',
 '#'+overlayId+' .rico387-error{color:#ffae93;font-size:11px;min-height:16px;}',
 '#'+overlayId+' .rico387-footer{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;}',
 '#'+buttonId+'{margin-left:6px;flex-shrink:0;white-space:nowrap;}'
 ].join('');
 (document.head||document.documentElement).appendChild(s);
}
function open(){
 var g=gr();if(!g||!g.frames||!g.frames.length){state.lastError='NO PROJECT';return;}
 addStyle();
 var old=document.getElementById(overlayId);
 if(old)old.remove();
 var s=size(g),i=index(g),w=activeRect(g,i),a=areaRect(g,i);
 var overlay=node('div');overlay.id=overlayId;
 var box=node('div','rico387-box');overlay.appendChild(box);
 box.appendChild(node('div','rico387-heading','Reencuadrar Window · TEST387'));
 box.appendChild(node('div','rico387-sub',
  'Mueve la ventana de visualización, NO el dibujo. Útil al ampliar el Screen hacia un lado. Conserva tamaño de ventana, caracteres y colores.'));
 box.appendChild(node('div','rico387-note',
  'Screen '+s.w+'×'+s.h+' · Frame '+(i+1)+'/'+g.frames.length+
  ' · Window '+w.width+'×'+w.height+' en X='+w.x+', Y='+w.y));
 var presets=node('div','rico387-line');box.appendChild(presets);
 var coords=node('div','rico387-line');box.appendChild(coords);
 var xlab=node('label','','Window X');var xn=node('input');xn.type='number';xn.min='0';xn.max=String(s.w-w.width);xn.step='1';xn.value=String(w.x);
 var ylab=node('label','','Window Y');var yn=node('input');yn.type='number';yn.min='0';yn.max=String(s.h-w.height);yn.step='1';yn.value=String(w.y);
 coords.appendChild(xlab);coords.appendChild(xn);coords.appendChild(ylab);coords.appendChild(yn);
 var checkrow=node('div','rico387-line');box.appendChild(checkrow);
 var all=node('input');all.type='checkbox';all.checked=g.frames.length>1;all.id='rico387-all';
 var allLabel=node('label','', 'Aplicar a todas las frames');allLabel.style.minWidth='0';allLabel.htmlFor=all.id;
 checkrow.appendChild(all);checkrow.appendChild(allLabel);
 var fixrow=node('div','rico387-line');box.appendChild(fixrow);
 var fit=node('input');fit.type='checkbox';fit.id='rico387-fit';fit.checked=true;
 var fitLabel=node('label','','Ajustar Scroll Area si es necesario');
 fitLabel.style.minWidth='0';fitLabel.htmlFor=fit.id;
 fixrow.appendChild(fit);fixrow.appendChild(fitLabel);
 var preview=node('div','rico387-preview');box.appendChild(preview);
 var sample=node('div','rico387-sample');preview.appendChild(sample);
 var explanation=node('div','rico387-note');box.appendChild(explanation);
 var error=node('div','rico387-error');box.appendChild(error);
 var footer=node('div','rico387-footer');box.appendChild(footer);
 var cancel=node('button','','Cancelar'),save=node('button','rico387-primary','Aplicar encuadre');
 footer.appendChild(cancel);footer.appendChild(save);
 function num(input,max){var k=Math.round(Number(input.value));return Number.isFinite(k)?clamp(k,0,max):0;}
 function refresh(){
  var x=num(xn,s.w-w.width),y=num(yn,s.h-w.height);
  sample.style.left=(100*x/s.w)+'%';
  sample.style.width=(100*w.width/s.w)+'%';
  sample.style.top=(100*y/s.h)+'%';
  sample.style.height=(100*w.height/s.h)+'%';
  var n=all.checked?g.frames.length:1;
  try{
   var result=plan(g,x,y,all.checked,fit.checked);
   explanation.textContent='Vista: X='+x+', Y='+y+' · '+n+' frame(s) · Scroll Area'+
    (fit.checked?' ajustable':' sin cambios')+
    ' · '+result.changes.filter(function(c){return c.scroll;}).length+' frame(s) con scroll.';
   error.textContent='';save.disabled=false;
  }catch(e){error.textContent=String(e.message||e);save.disabled=true;}
 }
 function close(){document.removeEventListener('keydown',esc,true);overlay.remove();}
 function esc(e){if(e.key==='Escape'){e.preventDefault();close();}}
 cancel.addEventListener('click',close);
 overlay.addEventListener('mousedown',function(e){if(e.target===overlay)close();});
 document.addEventListener('keydown',esc,true);
 ['Izquierda','Centro','Derecha'].forEach(function(label,k){
  var b=node('button','',label);presets.appendChild(b);
  b.addEventListener('click',function(){
   xn.value=String(k===0?0:k===1?Math.floor((s.w-w.width)/2):s.w-w.width);
   refresh();
  });
 });
 [xn,yn,all,fit].forEach(function(control){
  control.addEventListener('input',refresh);control.addEventListener('change',refresh);
 });
 save.addEventListener('click',function(){
  try{
   var x=num(xn,s.w-w.width),y=num(yn,s.h-w.height);
   var result=plan(g,x,y,all.checked,fit.checked);
   apply(g,result.changes);close();
  }catch(e){error.textContent=String(e.message||e);}
 });
 document.body.appendChild(overlay);
 refresh();state.opened++;state.last='REFRAME DIALOG OPEN';
}
function install(){
 if(!document.body)return false;
 if(window.UI&&UI.isMobile&&UI.isMobile.any&&UI.isMobile.any())return false;
 var map=document.getElementById('ricoMapScrollButton37');
 var bar=document.getElementById('frames');
 if(!map||!bar)return false;
 var b=document.getElementById(buttonId);
 if(!b){
  b=node('div','ui-button','REENCUADRAR');
  b.id=buttonId;
  b.setAttribute('title','Reencuadrar Rico\'s Window después de ampliar el Screen');
  b.addEventListener('click',open);
 }
 if(b.parentNode!==map.parentNode)map.parentNode.insertBefore(b,map.nextSibling);
 addStyle();
 state.installed=true;state.last='READY';
 return true;
}
function boot(){
 if(!document.body){document.addEventListener('DOMContentLoaded',boot,{once:true});return;}
 install();
 // Frames toolbar can be recreated on mode/project changes.
 window.setInterval(install,1400);
}
window.RICO_TEST387_REFRAME={version:VERSION,state:state,open:open,plan:plan,apply:apply,install:install};
boot();
})();