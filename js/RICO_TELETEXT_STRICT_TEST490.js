/* TEST490 — strict Level 1 drawing, enabled by default in Teletext only. */
(function(root){
'use strict';
var hw=root.RICO_TEST488_HARDWARE,exp=root.RICO_TELETEXT_EXPORT473,view=root.RICO_TEST472_VIEW;
if(!hw||!exp||!view||typeof LayerGrid==='undefined')return;
var nesting=new WeakSet();
function enabled(ed){return !!(ed&&view.active(ed)&&hw.state(ed).strict);}
function analyze(ed,format,reader){
 var diagnostics=[],src=exp.readFrame(ed,reader,diagnostics),enc=exp.encodeScreen(src,format,hw.state(ed).cache,diagnostics);
 var issues=new Map(),hard=new Map();
 function add(x,y,e,f){issues.set(y+':'+x,{error:e||0,flash:f||0});}
 enc.difference.forEach(function(d){add(d.x,d.y,d.error,d.flashError);});
 if(enc.skippedHeader)(src.rows[0]||[]).forEach(function(c,x){
  if((c.ones>0&&c.fg!==0)||(c.ones<240&&c.bg!==0))add(x,0,240,0);
 });
 diagnostics.forEach(function(d){d.rows.forEach(function(y){hard.set(y,(hard.get(y)||0)+1);});});
 Object.keys(enc.invalidRows||{}).forEach(function(y){if(!hard.has(+y))hard.set(+y,1);});
 return {src:src,enc:enc,issues:issues,hard:hard,diagnostics:diagnostics,exact:!enc.skippedHeader&&!issues.size&&!hard.size};
}
function allowed(before,after,changed){
 if(after.exact)return true;
 // Existing invalid artwork can be repaired, but no new/worse mismatch
 // may be introduced and no unverified row can receive unrelated marks.
 for(var p of after.hard)if(p[1]>(before.hard.get(p[0])||0))return false;
 for(var p of after.issues){var b=before.issues.get(p[0]);if(!b||p[1].error>b.error||p[1].flash>b.flash)return false;}
 for(var k of changed){
  var y=Number(k.split(':')[0]),a=after.issues.get(k),b=before.issues.get(k);
  if(after.hard.has(y)&&after.hard.get(y)>=(before.hard.get(y)||0))return false;
  if(a&&(!b||a.error+a.flash>=b.error+b.flash))return false;
 }
 return true;
}
function reason(a){
 if(a&&a.diagnostics.length)return a.diagnostics[0].message;
 if(a&&a.enc.skippedHeader)return 'TTI reserves the first row for the receiver header. Use a lower row or BIN.';
 return 'No exact Level 1 encoding fits here. Leave space for control codes or change the color, FLASH or glyph.';
}
function blocked(ed,why){
 var s=hw.state(ed);s.rejectedUntil=Date.now()+2200;s.rejectedMessage=why;s.next=0;
}
function refresh(ed){var s=hw.state(ed);s.next=0;if(ed.graphic&&ed.graphic.invalidateAllCells)ed.graphic.invalidateAllCells();if(ed.graphic&&ed.graphic.redraw)ed.graphic.redraw({allCells:true});}
function same(a,b){if(a===b)return true;if(!a||!b)return false;var keys=new Set(Object.keys(a).concat(Object.keys(b)));for(var k of keys)if(a[k]!==b[k])return false;return true;}
function transact(ed,fn){
 if(!enabled(ed)||nesting.has(ed)||(ed.history&&ed.history.enabled===false))return {ok:true,value:fn()};
 var l=ed.layers.getSelectedLayerObject(),f=l.frames&&l.frames[ed.graphic.getCurrentFrame()],raw=f&&f.data;
 if(!Array.isArray(raw))return {ok:true,value:fn()};
 var s=hw.state(ed),before;
 try{before=analyze(ed,s.format);}catch(e){blocked(ed,String(e.message||e));refresh(ed);return {ok:false};}
 var shadow=raw.map(function(row){return row.map(function(c){return c?Object.assign({},c):c;});});
 var h=ed.history,snapshot=h&&{history:h.history.slice(),changes:h.changes.slice(),historyPosition:h.historyPosition,historyLength:h.historyLength,entryName:h.entryName,enabled:h.enabled,newEntryEnabled:h.newEntryEnabled};
 var g=ed.graphic,v=ed.gridView2d,origRedraw=g.redraw,origModify=ed.modified,origDraw=v&&v.draw;
 var wantedRedraw=false,wantedModify=false,value,error,ok=false,why='',changed=[];
 f.data=shadow;nesting.add(ed);
 g.redraw=function(){wantedRedraw=true;};
 if(v&&origDraw)v.draw=function(){wantedRedraw=true;};
 if(origModify)ed.modified=function(){wantedModify=true;};
 try{
  value=fn();
  for(var y=0;y<raw.length;y++)for(var x=0;x<raw[y].length;x++)if(!same(raw[y][x],shadow[y][x]))changed.push(y+':'+x);
  if(!changed.length)ok=true;
  else{var after=analyze(ed,s.format);ok=allowed(before,after,changed);if(!ok)why=reason(after);}
 }catch(e){error=e;why=String(e.message||e);}
 finally{
  f.data=raw;nesting.delete(ed);g.redraw=origRedraw;if(v&&origDraw)v.draw=origDraw;if(origModify)ed.modified=origModify;
  if(ok){
   changed.forEach(function(k){var xy=k.split(':').map(Number),y=xy[0],x=xy[1];Object.assign(raw[y][x],shadow[y][x]);});
  }else if(h&&snapshot){Object.keys(snapshot).forEach(function(k){h[k]=snapshot[k];});}
 }
 if(ok){if(changed.length&&wantedModify&&origModify)origModify.call(ed);if(changed.length){s.next=0;s.rejectedUntil=0;}if(wantedRedraw)refresh(ed);}
 else{blocked(ed,why);refresh(ed);}
 if(error)console.warn('[TEST490] Strict operation cancelled:',error);
 return {ok:ok,value:value};
}
function wrap(proto,name){
 if(!proto||typeof proto[name]!=='function')return;
 var old=proto[name];proto[name]=function(){var self=this,args=arguments;return transact(this.editor,function(){return old.apply(self,args);}).value;};
}
var p=LayerGrid.prototype,oldSet=p.setCell;
p.setCell=function(args){
 var ed=this.editor,self=this;
 if(!enabled(ed)||nesting.has(ed)||ed.layers.getSelectedLayerObject()!==this||(args&&args.frame!==undefined&&args.frame!==ed.graphic.getCurrentFrame())||this.currentFrame!==ed.graphic.getCurrentFrame())return oldSet.apply(this,arguments);
 return transact(ed,function(){return oldSet.call(self,args);}).value;
};
if(typeof Grid2d!=='undefined')['setCursorCells','eraseCursorCells'].forEach(function(n){wrap(Grid2d.prototype,n);});
if(typeof Shapes!=='undefined')wrap(Shapes.prototype,'endShape');
if(typeof PixelCharacterDraw!=='undefined')['setPixel','removePixel'].forEach(function(n){wrap(PixelCharacterDraw.prototype,n);});
if(typeof InvertTool!=='undefined')['mouseDown','mouseMove'].forEach(function(n){
 var fn=InvertTool.prototype[n];if(typeof fn!=='function')return;
 InvertTool.prototype[n]=function(){
  var self=this,args=arguments,ed=this.editor;
  if(!enabled(ed)||!(args[0]&&args[0].buttons&1))return fn.apply(self,args);
  var prior=self._ricoTTVisited&&new Set(self._ricoTTVisited);
  var r=transact(ed,function(){return fn.apply(self,args);});
  if(!r.ok)self._ricoTTVisited=prior||new Set();
  return r.value;
 };
});
if(typeof Fill!=='undefined')['floodFill','nonContiguousFill'].forEach(function(n){wrap(Fill.prototype,n);});
if(typeof Select!=='undefined')['clear','clearAll','cut','paste','fill','replaceColors','switchColors','invert','flipH','flipV','rotateSelection','nudgeSelection','endPasteDrag','end2dSelectionDrag'].forEach(function(n){wrap(Select.prototype,n);});
root.RICO_TEST490_STRICT={enabled:enabled,analyze:analyze,allowed:allowed,reason:reason,blocked:blocked,transact:transact};
console.info('[TEST490] Strict Teletext Level 1 drawing and export enabled by default.');
})(window);
