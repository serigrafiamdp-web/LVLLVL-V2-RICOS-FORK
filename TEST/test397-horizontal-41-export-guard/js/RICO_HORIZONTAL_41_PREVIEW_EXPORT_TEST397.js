/* TEST397 — 41-column preview guard on horizontal C64 exports.
 * Rico's Window Dimensions may intentionally be set to 41x25 so an extra
 * character column is visible during scroll preview. Real C64 Text screen
 * hardware can show a maximum of 40x25 characters; TEST186 collector
 * therefore strictly requires width=40.
 *
 * This wrapper feeds TEST186/205/206 a TEMPORARY 40x25 window while the
 * full Screen (52 columns), Scroll Area (48 columns), real project frames,
 * and the displayed 41x25 editor preview remain completely unchanged.
 * Left-scrolling maps use the rightmost 40 columns (the first is a guard);
 * right-scrolling maps use the leftmost 40 columns (the last is a guard).
 * The entire map remains available as a scroll source.
 *
 * Narrow opt-in: width exactly 41, height exactly 25, one virtual
 * horizontal Map Scroll frame, and a valid contained 40x25 candidate.
 * All other geometries and export pipelines are untouched.
 */
(function(){
'use strict';
if(window.RICO_TEST397_HORIZONTAL_GUARD)return;
var h=window.RICO_TEST186_HORIZONTAL;
var state={version:397,installed:false,normalizations:0,
 last:null,error:null};
function normalized(frame,screen){
 if(!frame)return null;
 var v=frame.ricoWindowDimensionV1||{};
 var a=frame.ricoScrollAreaV1||{};
 var cfg=frame.ricoMapScrollV1||{},direction=cfg.type;
 if((direction!=='left'&&direction!=='right')||
    v.width!==41||v.height!==25)return null;
 var numbers=[v.x,v.y,v.width,v.height,a.x,a.y,a.width,a.height,
   screen.getGridWidth(),screen.getGridHeight()];
 if(!numbers.every(Number.isInteger))
  throw Error('TEST397: Window 41x25 or Scroll Area values are not integers.');
 var vw=40,vh=25;
 var newX=v.x+(direction==='left'?1:0),newY=v.y;
 var screenW=screen.getGridWidth(),screenH=screen.getGridHeight();
 if(a.width<vw||a.height<vh||
    a.x<0||a.y<0||a.x+a.width>screenW||a.y+a.height>screenH||
    newX<a.x||newY<a.y||newX+vw>a.x+a.width||newY+vh>a.y+a.height||
    newX<0||newY<0||newX+vw>screenW||newY+vh>screenH)
  throw Error('TEST397: 40x25 effective Window cannot fit inside the selected Scroll Area and Screen. Resize the Scroll Area first.');
 return {window:{version:1,x:newX,y:newY,width:40,height:25,
   clearOutside:false},original:Object.assign({},v),
   direction:direction,scrollArea:Object.assign({},a)};
}
function install(){
 h=window.RICO_TEST186_HORIZONTAL||h;
 if(!h||typeof h.collect!=='function')return false;
 if(h.collect.__ricoTest397){state.installed=true;return true;}
 var original=h.collect;
 function safeCollect(self){
  var editor=self&&self.editor,g=editor&&editor.graphic,
    frames=g&&g.frames;
  if(!frames||frames.length!==1)return original.apply(this,arguments);
  var adjustment=normalized(frames[0],g);
  if(!adjustment)return original.apply(this,arguments);
  // Proxy only the one-frame virtual graphic passed to H.collect.
  // Do not mutate the original frame or its reference in g.frames.
  var proxyGraphic=Object.create(g);
  proxyGraphic.frames=[Object.assign({},frames[0],{
    ricoWindowDimensionV1:adjustment.window
  })];
  var proxyEditor=Object.create(editor);
  proxyEditor.graphic=proxyGraphic;
  var proxySelf=Object.create(self);
  proxySelf.editor=proxyEditor;
  var result=original.call(this,proxySelf);
  state.normalizations++;
  state.last={
    direction:adjustment.direction,
    original:adjustment.original,
    effective:adjustment.window,
    area:adjustment.scrollArea,
    sourceWidth:result&&result.areaWidth||adjustment.scrollArea.width
  };
  return result;
 }
 safeCollect.__ricoTest397=true;
 safeCollect.__original=original;
 h.collect=safeCollect;
 state.installed=true;
 console.info('[RICO TEST397] C64 export uses 40x25; 41x25 preview retains one scrolling guard column.');
 return true;
}
window.RICO_TEST397_HORIZONTAL_GUARD={
 version:397,state:state,normalize:normalized,install:install
};
if(!install()){
 // Some older LVLLVL builds register their export engines after document
 // initialization. Retry briefly without installing or altering other paths.
 var attempts=0;
 var retry=window.setInterval(function(){
  if(install()||++attempts>=40){
   window.clearInterval(retry);
   if(!state.installed)console.warn('[RICO TEST397] Horizontal collector not installed: export engine missing.');
  }
 },500);
}
})();
