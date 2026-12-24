/* TEST485 — non-destructive, session-local editing of native mosaic curves.
 * Editable nodes and independent path styles, original underlying cells,
 * ordered replay for overlapping curves, and ordinary native tile undo.
 */
(function(root){
  'use strict';
  var pen=root.RICO_TEST485_PEN,mode=root.RICO_TEST481_TOOL_SELECT;
  if(!pen||!mode||root.RICO_TEST485_EDIT)return;
  var TOOL='ricocurveedit',ICON='icons/rico-curve-select.svg',books=new WeakMap(),edits=new WeakMap(),historyMeta=new WeakMap(),nextId=1;
  var zero={x:0,y:0},activeTools=null;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function pcopy(p){return {x:p.x,y:p.y};}
  function eq(a,b){return a.x===b.x&&a.y===b.y;}
  function add(a,b){return {x:a.x+b.x,y:a.y+b.y};}
  function sub(a,b){return {x:a.x-b.x,y:a.y-b.y};}
  function mag(a){return Math.hypot(a.x,a.y);}
  function context(d){
    var p=mode.profile(d);if(!p)return null;
    var ed=d.editor,l=ed.layers.getSelectedLayerObject(),w=l.getGridWidth(),h=l.getGridHeight();
    return {kind:p.kind,ed:ed,layer:l,ts:p.ts,tools:d,w:w,h:h,pw:w*2,ph:h*(p.kind==='teletext'?3:2),
      frame:ed.graphic.getCurrentFrame?ed.graphic.getCurrentFrame():0};
  }
  function token(c){return c.layer.frames&&c.layer.frames[c.frame]||null;}
  function sameScene(s,c){
    if(!s||!c||s.layer!==c.layer||s.ts!==c.ts||s.w!==c.w||s.h!==c.h||s.kind!==c.kind)return false;
    var t=token(c);return s.frameToken?t===s.frameToken:s.frame===c.frame;
  }
  function scene(c,create){
    var all=books.get(c.tools);
    if(!all){if(!create)return null;all=[];books.set(c.tools,all);}
    var s=all.find(function(a){return sameScene(a,c);});
    if(!s&&create){s={layer:c.layer,ts:c.ts,w:c.w,h:c.h,kind:c.kind,frame:c.frame,frameToken:token(c),
      state:{paths:[],base:new Map(),after:new Map(),blocked:new Set()}};all.push(s);}
    return s||null;
  }
  function keyCell(c,k){return {x:k%c.w,y:Math.floor(k/c.w),z:0};}
  function current(c,k){return snapshot(c.layer.getCell(keyCell(c,k)));}
  function snapshot(a){
    if(!a||a.t===undefined)return null;
    return {t:a.t,fc:a.fc,bc:a.bc,fh:a.fh||0,fv:a.fv||0,rx:a.rx||0,ry:a.ry||0,rz:a.rz||0};
  }
  function sameCell(a,b){
    if(!a||!b)return a===b;
    return a.t===b.t&&a.fc===b.fc&&a.bc===b.bc&&a.fh===b.fh&&a.fv===b.fv&&a.rx===b.rx&&a.ry===b.ry&&a.rz===b.rz;
  }
  function write(c,k,a){return Object.assign(keyCell(c,k),a,{update:false});}
  function cloneState(s){return {paths:s.paths.slice(),base:new Map(s.base),after:new Map(s.after),blocked:new Set(s.blocked)};}
  function clonePath(p){return {id:p.id,closed:p.closed,nodes:p.nodes.map(function(n){return {p:pcopy(n.p),in:pcopy(n.in),out:pcopy(n.out)};}),segments:p.segments.slice()};}
  function style(c){
    var d=c.tools,t=c.ed.currentTile,sel=d.select,allowed=null;
    if(sel&&sel.isActive()){
      allowed=new Set();
      for(var y=0;y<c.h;y++)for(var x=0;x<c.w;x++)if(sel.inSelection(x,y,0))allowed.add(y*c.w+x);
    }
    return {fg:t.color,bg:t.bgColor,drawColor:!!d.drawColor,drawBgColor:typeof d.drawBgColor==='boolean'?d.drawBgColor:!!d.drawBGColor,
      mirrorH:!!d.mirrorH,mirrorV:!!d.mirrorV,mirrorHX:d.mirrorHX,mirrorVY:d.mirrorVY,allowed:allowed};
  }
  function linkHistory(c,sc,before,after){
    var h=c.ed.history,e=h.history&&h.history[h.historyPosition-1];
    if(e&&e.actions&&e.actions.some(function(a){return a.name==='ricoBezierMetadata';}))historyMeta.set(e,{scene:sc,before:before,after:after});
  }
  function beforePen(c,s,cells){
    var sc=scene(c,true),before=sc.state,after=cloneState(before),prior=new Map();
    cells.forEach(function(a,k){
      var v=current(c,k);prior.set(k,v);
      if(!after.base.has(k))after.base.set(k,v);
      else if(!sameCell(v,after.after.get(k)))after.blocked.add(k);
    });
    var ix=after.paths.findIndex(function(p){return p.id===s.pathId;});
    var path=ix<0?{id:nextId++,closed:false,nodes:[{p:pcopy(s.anchor),in:pcopy(s.out),out:pcopy(s.out)}],segments:[]}:clonePath(after.paths[ix]);
    var last=path.nodes.length-1;
    var closing=path.segments.length>=2&&eq(path.nodes[0].p,s.endpoint);
    var to=closing?0:path.nodes.length;
    if(closing){path.closed=true;path.nodes[0].in=pcopy(s.handle);}
    else path.nodes.push({p:pcopy(s.endpoint),in:pcopy(s.handle),out:pcopy(s.handle)});
    path.segments.push({from:last,to:to,style:style(c)});
    if(ix<0)after.paths.push(path);else after.paths[ix]=path;
    return {scene:sc,before:before,after:after,prior:prior,pathId:path.id};
  }
  function afterPen(c,s,tx){
    tx.prior.forEach(function(_,k){tx.after.after.set(k,current(c,k));});
    tx.scene.state=tx.after;s.pathId=tx.pathId;
    linkHistory(c,tx.scene,tx.before,tx.after);
  }
  // Replay recorded segments in their original paint order against a sparse
  // virtual copy of the original cells. All blending/TT protection remains in
  // the same native mosaic builders used by the Pen.
  function render(c,state){
    var out=new Map(),base=new Map(),mod=c.kind==='teletext'?root.RICO_TEST479_SHAPES:root.RICO_TEST480_SHAPES;
    function initial(k){return state.base.has(k)?state.base.get(k):current(c,k);}
    var shadowLayer={getCell:function(a){var k=a.y*c.w+a.x;return out.has(k)?out.get(k):initial(k);},
      getHasTileRotate:function(){return c.layer.getHasTileRotate&&c.layer.getHasTileRotate();},
      getHasTileFlip:function(){return c.layer.getHasTileFlip&&c.layer.getHasTileFlip();}};
    state.paths.forEach(function(path){path.segments.forEach(function(seg){
      var a=path.nodes[seg.from],b=path.nodes[seg.to],st=seg.style;
      var d={drawCharacter:true,drawColor:st.drawColor,drawBgColor:st.drawBgColor,
        mirrorH:st.mirrorH,mirrorV:st.mirrorV,mirrorHX:st.mirrorHX,mirrorVY:st.mirrorVY,
        select:{isActive:function(){return !!st.allowed;},inSelection:function(x,y){return !st.allowed||st.allowed.has(y*c.w+x);}}};
      var q=Object.assign({},c,{layer:shadowLayer,tools:d,ed:{currentTile:{color:st.fg,bgColor:st.bg}}});
      var cells=mod.build(q,'line',a.p,b.p,false,false,function(put){pen.trace(a.p,a.out,b.p,b.in,put);});
      cells.forEach(function(v,k){if(!base.has(k))base.set(k,initial(k));out.set(k,snapshot(v));});
    });});
    return {out:out,base:base};
  }
  function plan(c,scene,before,after,oldRender){
    var old=oldRender||render(c,before),next=render(c,after),keys=new Set(),writes=new Map(),conflict=false;
    old.out.forEach(function(_,k){keys.add(k);});next.out.forEach(function(_,k){keys.add(k);});
    keys.forEach(function(k){
      var previous=old.out.has(k)?old.out.get(k):next.base.get(k);
      var target=next.out.has(k)?next.out.get(k):old.base.get(k);
      if(!previous||!target||sameCell(previous,target))return;
      var live=current(c,k);
      // An unrelated raster change in a touched cell must never be erased.
      if(before.blocked.has(k)||(before.after.has(k)&&!sameCell(live,before.after.get(k)))){conflict=true;return;}
      if(!sameCell(live,target))writes.set(k,write(c,k,target));
    });
    return {writes:writes,next:next,conflict:conflict};
  }
  function selectionActive(c){var sel=c.tools.select;return !!(sel&&sel.isActive());}
  function apply(c,sc,before,after,p){
    if(p.conflict||selectionActive(c))return false;
    var h=c.ed.history;
    function write(){
      h.startEntry('Edit Bezier curve');
      try{
        p.writes.forEach(function(a){c.layer.setCell(Object.assign({},a));});
        if(h.addAction)h.addAction('ricoBezierMetadata',{});
      }finally{h.endEntry();}
    }
    var strict=root.RICO_TEST490_STRICT;
    if(strict&&strict.enabled(c.ed)){if(!strict.transact(c.ed,write).ok)return false;}else write();
    after.base=new Map(p.next.base);
    after.after=new Map();after.blocked=new Set();
    p.next.out.forEach(function(v,k){
      if(before.blocked.has(k))after.blocked.add(k);
      after.after.set(k,p.writes.has(k)||!before.after.has(k)?current(c,k):before.after.get(k));
    });
    sc.state=after;linkHistory(c,sc,before,after);
    c.ed.graphic.invalidateAllCells();
    if(c.ed.layers.updateLayerPreview)c.ed.layers.updateLayerPreview();
    return true;
  }
  // Canvas coordinates match the native Pen including Teletext projection.
  function projection(c,v){
    var scale=v.displayScale||1,aspect=c.kind==='teletext'&&root.RICO_TEST472_VIEW?root.RICO_TEST472_VIEW.aspect:1;
    var cw=c.layer.getCellWidth(),ch=c.layer.getCellHeight(),sy=c.kind==='teletext'?3:2;
    var cam=v.camera?v.camera.position:zero,left=(v.width-c.w*cw*scale)/2-cam.x*scale,top=(v.height-c.h*ch*scale)/2+cam.y*scale;
    return {aspect:aspect,sx:cw*scale/2,sy:ch*scale/sy,left:left,top:top,
      pos:function(p){return {x:left+(p.x+.5)*cw*scale/2,y:top+(p.y+.5)*ch*scale/sy};}};
  }
  function dist(pr,p,x,y){var a=pr.pos(p);return Math.hypot((a.x-x)*pr.aspect,a.y-y);}
  function pathIndex(sc,id){return sc.state.paths.findIndex(function(p){return p.id===id;});}
  function selectedPath(sc,s){return s?sc.state.paths[pathIndex(sc,s.id)]:null;}
  function visibleNodes(path,s){
    if(s.all)return path.nodes.map(function(_,i){return i;});
    var seg=path.segments[clamp(s.seg,0,path.segments.length-1)];
    return seg?[seg.from,seg.to]:[];
  }
  function linked(n){return eq(n.in,n.out);}
  function controls(path,s){
    var list=[];
    visibleNodes(path,s).forEach(function(i){
      var n=path.nodes[i],hasIn=path.segments.some(function(a){return a.to===i;}),hasOut=path.segments.some(function(a){return a.from===i;});
      if(hasIn&&mag(n.in)>.05)list.push({kind:'in',node:i,p:sub(n.p,n.in)});
      if(hasOut&&mag(n.out)>.05)list.push({kind:'out',node:i,p:add(n.p,n.out)});
    });
    path.nodes.forEach(function(n,i){list.push({kind:'node',node:i,p:n.p});});
    return list;
  }
  function hitControl(c,v,path,s,x,y){
    var pr=projection(c,v),best=null,d=8;
    controls(path,s).forEach(function(h){var n=dist(pr,h.p,x,y);if(n<d){best=h;d=n;}});
    return best;
  }
  function hitPath(c,v,sc,x,y){
    var pr=projection(c,v),best=null,limit=Math.max(7,Math.min(20,Math.max(pr.sx*pr.aspect,pr.sy)*.6));
    // Topmost rendered path wins when multiple curves share a pixel.
    for(var i=sc.state.paths.length-1;i>=0;i--){
      var path=sc.state.paths[i];
      for(var j=0;j<path.segments.length;j++){
        var seg=path.segments[j],a=path.nodes[seg.from],b=path.nodes[seg.to],st=seg.style;
        pen.trace(a.p,a.out,b.p,b.in,function(px,py){
          var xx=[px],yy=[py];
          if(st.mirrorH)xx.push(4*st.mirrorHX-px-1);
          if(st.mirrorV)yy.push((c.kind==='teletext'?6:4)*st.mirrorVY-py-1);
          xx.forEach(function(q){yy.forEach(function(r){if(q<0||r<0||q>=c.pw||r>=c.ph)return;
            var n=dist(pr,{x:q,y:r},x,y);
            if(n<limit){best={id:path.id,seg:j};limit=n;}
          });});
        });
      }
    }
    return best;
  }
  function warn(s){if(typeof root.alert==='function')root.alert(s);}
  function clear(d,redraw){
    if(!edits.has(d))return false;
    edits.delete(d);pen.blankPreview(d,redraw!==false);return true;
  }
  function state(c){
    var sc=scene(c,false),s=edits.get(c.tools);
    if(s&&(!sameScene(s.scene,c)||!sc||!selectedPath(sc,s))){clear(c.tools,false);s=null;}
    return s||null;
  }
  function begin(c,v,s,hit,x,y){
    if(selectionActive(c)){warn('Clear the active tile selection before editing a curve.');return;}
    var sc=s.scene,ix=pathIndex(sc,s.id);
    if(ix<0)return;
    s.drag={hit:hit,x:x,y:y,original:sc.state,beforePath:sc.state.paths[ix],oldRender:render(c,sc.state),ix:ix};
  }
  function pointerDown(v,where,x,y,e){
    var d=v.editor.tools.drawTools,c=context(d);if(!c)return false;
    var sc=scene(c,false),s=state(c);
    if(sc&&s){
      var path=selectedPath(sc,s),hit=hitControl(c,v,path,s,x,y);
      if(hit){
        if(hit.kind==='node'&&!s.all&&visibleNodes(path,s).indexOf(hit.node)<0){
          var j=path.segments.findIndex(function(a){return a.from===hit.node||a.to===hit.node;});if(j>=0)s.seg=j;
        }
        if(e&&e.altKey&&hit.kind==='node')hit.kind='out';
        begin(c,v,s,hit,x,y);c.ed.graphic.redraw({allCells:true});return true;
      }
    }
    var h=sc&&hitPath(c,v,sc,x,y);
    if(!h){clear(d);return false;}
    var all=!!(e&&e.shiftKey)||!!d.ricoCurveAllNodes;d.ricoCurveAllNodes=all;
    s={scene:sc,id:h.id,seg:h.seg,all:all,drag:null,preview:null,candidate:null};
    edits.set(d,s);
    if(all)begin(c,v,s,{kind:'path'},x,y);
    c.ed.graphic.redraw({allCells:true});
    return true;
  }
  function pointerMove(v,x,y){
    var d=v.editor.tools.drawTools,c=context(d),s=c&&state(c);
    if(!s||!s.drag)return false;
    var drag=s.drag,pr=projection(c,v),dx=(x-drag.x)/pr.sx,dy=(y-drag.y)/pr.sy;
    var path=clonePath(drag.beforePath),hit=drag.hit,limit=Math.max(c.pw,c.ph)*2;
    if(hit.kind==='path'){
      var minX=Math.min.apply(null,path.nodes.map(function(n){return n.p.x;})),maxX=Math.max.apply(null,path.nodes.map(function(n){return n.p.x;})),
          minY=Math.min.apply(null,path.nodes.map(function(n){return n.p.y;})),maxY=Math.max.apply(null,path.nodes.map(function(n){return n.p.y;}));
      var delta={x:clamp(Math.round(dx),-minX,c.pw-1-maxX),y:clamp(Math.round(dy),-minY,c.ph-1-maxY)};
      path.nodes.forEach(function(n){n.p=add(n.p,delta);});
    }else{
      var n=path.nodes[hit.node],orig=drag.beforePath.nodes[hit.node];
      if(hit.kind==='node'){
        n.p={x:clamp(Math.round(orig.p.x+dx),0,c.pw-1),y:clamp(Math.round(orig.p.y+dy),0,c.ph-1)};
      }else{
        var sign=hit.kind==='in'?-1:1,h={x:clamp(orig[hit.kind].x+sign*dx,-limit,limit),y:clamp(orig[hit.kind].y+sign*dy,-limit,limit)};
        n[hit.kind]=h;if(linked(orig))n[hit.kind==='in'?'out':'in']=pcopy(h);
      }
    }
    var after=cloneState(drag.original);after.paths[drag.ix]=path;
    var p=plan(c,s.scene,drag.original,after,drag.oldRender);
    s.candidate=path;s.pending={after:after,plan:p};s.changed=Math.abs(dx)>.01||Math.abs(dy)>.01;
    s.preview=p.conflict?new Map():p.writes;
    pen.drawGrid(c,s.preview);return true;
  }
  function pointerUp(v,x,y){
    var c=context(v.editor.tools.drawTools),s=c&&state(c);
    if(!s||!s.drag)return false;
    if(Number.isFinite(x)&&Number.isFinite(y))pointerMove(v,x,y);
    var drag=s.drag;
    if(s.changed&&s.pending){
      if(s.scene.state!==drag.original||!apply(c,s.scene,drag.original,s.pending.after,plan(c,s.scene,drag.original,s.pending.after))){
        if(!(root.RICO_TEST490_STRICT&&root.RICO_TEST490_STRICT.enabled(c.ed)&&root.RICO_TEST488_HARDWARE.state(c.ed).rejectedUntil>Date.now()))warn('This curve overlaps cells changed since it was drawn. The edit was not applied, to protect the artwork.');
      }
    }
    s.drag=null;s.pending=null;s.candidate=null;s.preview=null;s.changed=false;
    pen.drawGrid(c,new Map());return true;
  }
  function setAll(d,value){
    var c=context(d),s=c&&state(c);
    d.ricoCurveAllNodes=!!value;if(!s)return; s.all=!!value;c.ed.graphic.redraw({allCells:true});
  }
  function guides(v,c,s){
    var ctx=v.context,sc=s.scene,path=s.candidate||selectedPath(sc,s);if(!ctx||!path)return;
    var pr=projection(c,v);
    function pos(p){var q=pr.pos(p);return{x:q.x*pr.aspect,y:q.y};}
    function line(a,b){var q=pos(a),r=pos(b);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(r.x,r.y);ctx.stroke();}
    function square(p,r,fill){var a=pos(p);if(fill)ctx.fillRect(a.x-r,a.y-r,r*2,r*2);else ctx.strokeRect(a.x-r,a.y-r,r*2,r*2);}
    ctx.save();
    try{
      ctx.beginPath();ctx.rect(0,0,Math.max(0,(v.width-(v.vScrollBarWidth||0))*pr.aspect),Math.max(0,v.height-(v.hScrollBarHeight||0)));ctx.clip();
      ctx.strokeStyle='#7dd3fc';ctx.fillStyle='#d4f3ff';ctx.lineWidth=1;
      var ids=visibleNodes(path,s);
      controls(path,s).forEach(function(h){if(h.kind==='node')return;line(path.nodes[h.node].p,h.p);square(h.p,2.5,true);});
      path.nodes.forEach(function(n,i){square(n.p,3,ids.indexOf(i)>=0);});
    }finally{ctx.restore();}
  }
  // Reuse the native toolbar event bindings; arrow and nib occupy the row
  // immediately below Pencil/Eraser.
  if(typeof g_htmlCache!=='undefined'){
    var dk='html/textMode/drawTools.html',mk='html/textMode/drawToolsMobileSide.html',
      sk='html/textMode/toolSettings.html',sm='html/textMode/toolSettingsMobile.html';
    var img='<img width="20" src="'+ICON+'" title="Curve Edit"/>';
    if(g_htmlCache[dk])g_htmlCache[dk]=g_htmlCache[dk].replace(/(<div class="drawTool" id="drawTool_ricobezier">[\s\S]*?<\/div>)/,'$1<div class="drawTool" id="drawTool_'+TOOL+'">'+img+'</div>');
    if(g_htmlCache[mk])g_htmlCache[mk]=g_htmlCache[mk].replace(/(<div[^>]*id="drawToolMobileSide_ricobezier"[^>]*>[\s\S]*?<\/div>)/,'$1<div class="drawToolMobileSide" id="drawToolMobileSide_'+TOOL+'" data-type="'+TOOL+'">'+img+'</div>');
    var ctrl='<div id="ricoCurveEdit485" class="toolSettings" style="display:none;padding:8px;white-space:nowrap" title="Click a segment to show its handles. All Nodes selects the complete path; drag the path to move it. Alt-drag a node to create a tangent."><label class="cb-container">All Nodes <input type="checkbox" id="ricoAllNodes485" class="checkbox"/><span class="checkmark"></span></label></div>';
    if(g_htmlCache[sk])g_htmlCache[sk]=g_htmlCache[sk].replace(/(<div[^>]*id="drawToolSettings"[^>]*>)/,ctrl+'$1');
    if(g_htmlCache[sm])g_htmlCache[sm]=g_htmlCache[sm].replace(/(<div[^>]*id="drawToolSettingsMobile"[^>]*>)/,ctrl.replace('ricoCurveEdit485','ricoCurveEditMobile485').replace('ricoAllNodes485','ricoAllNodesMobile485').replace('class="toolSettings"','class="toolSettingsMobile"')+'$1');
  }
  if(typeof document!=='undefined')document.addEventListener('change',function(e){if(e.target&&(e.target.id==='ricoAllNodes485'||e.target.id==='ricoAllNodesMobile485')&&activeTools)setAll(activeTools,e.target.checked);});
  function sync(d){
    if(typeof $!=='function')return;
    var s=edits.get(d),show=d.tool===TOOL;
    $('#ricoCurveEdit485,#ricoCurveEditMobile485')[show?'show':'hide']();
    if(typeof document!=='undefined'){
      ['ricoAllNodes485','ricoAllNodesMobile485'].forEach(function(id){var x=document.getElementById(id);if(x)x.checked=!!(s?s.all:d.ricoCurveAllNodes);});
    }
  }
  var dp=DrawTools.prototype,nativeTools=dp.getTools,nativeIcon=dp.getToolIconHTML,nativeSet=dp.setDrawTool,nativeKey=dp.keyDown;
  dp.getTools=function(){var r=nativeTools.apply(this,arguments);r[TOOL]={label:'Curve Edit',isMobileTool:true,icon:ICON,mobileIcon:ICON,key:false};return r;};
  dp.getToolIconHTML=function(k){return k===TOOL?'<img src="'+ICON+'" style="width:20px" alt="Curve Edit">':nativeIcon.apply(this,arguments);};
  dp.setDrawTool=function(k){
    if(this.tool===TOOL&&k!==TOOL)clear(this);
    if(k===TOOL&&!mode.profile(this)){warn('Curve Edit requires a compatible C64 PETSCII or Teletext grid.');return;}
    var r=nativeSet.apply(this,arguments);activeTools=this;sync(this);
    if(k===TOOL&&this.tool===TOOL){
      if(typeof UI==='function'){UI('toolControls').showOnly('tilePaletteSplitPanel');UI('previewPanel').showOnly('currentTilePanel');}
      this.editor.grid.setCursorEnabled(false);
    }
    return r;
  };
  dp.keyDown=function(e){if(this.tool===TOOL&&e.key==='Escape'){clear(this);sync(this);if(e.preventDefault)e.preventDefault();return;}return nativeKey.apply(this,arguments);};
  var vp=GridView2d.prototype,down=vp.toolStart,move=vp.toolMove,up=vp.toolEnd,draw=vp.draw,cursor=vp.setMouseCursor;
  function pan(e){return !!(e&&(e.ctrlKey||e.metaKey));}
  vp.toolStart=function(where,x,y,e){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL)return down.apply(this,arguments);
    if(pan(e)){this._ricoCurveNative=true;return down.apply(this,arguments);}
    this._ricoCurveNative=false;pointerDown(this,where,x,y,e);sync(d);
  };
  vp.toolMove=function(where,x,y,e){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL||this._ricoCurveNative)return move.apply(this,arguments);
    pointerMove(this,x,y);this.editor.grid.setCursorEnabled(false);
  };
  vp.toolEnd=function(where,e){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL||this._ricoCurveNative){this._ricoCurveNative=false;return up.apply(this,arguments);}
    var x,y;if(e&&this.canvas&&typeof $==='function'&&Number.isFinite(e.pageX)&&Number.isFinite(e.pageY)){var o=$('#'+this.canvas.id).offset();if(o){x=e.pageX-o.left;y=e.pageY-o.top;}}
    pointerUp(this,x,y);sync(d);
    this.zoomMouseDown=false;this.hScroll=false;this.vScroll=false;this.shiftLineDirection=false;this.lastX=this.lastY=this.lastZ=false;this.pan=false;
  };
  vp.setMouseCursor=function(e){if(this.editor.tools.drawTools.tool!==TOOL||pan(e)||this.buttons&4)return cursor.apply(this,arguments);if(typeof UI!=='undefined'&&UI.setCursor)UI.setCursor('default');};
  vp.draw=function(){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL)return draw.apply(this,arguments);
    var c=context(d),s=c&&state(c),r;
    if(s&&s.preview&&s.preview.size){d.tool='line';try{r=draw.apply(this,arguments);}finally{d.tool=TOOL;}}
    else r=draw.apply(this,arguments);
    if(s)guides(this,c,s);return r;
  };
  if(typeof History!=='undefined'){
    ['undo','redo'].forEach(function(name){
      var old=History.prototype[name];if(!old)return;
      History.prototype[name]=function(){
        var ed=this.editor,d=ed&&ed.tools&&ed.tools.drawTools,
          pos=this.historyPosition,e=this.history&&this.history[name==='undo'?pos-1:pos],meta=e&&historyMeta.get(e);
        if(d){pen.finish(d,false);clear(d,false);}
        var r=old.apply(this,arguments);
        if(meta&&this.historyPosition!==pos)meta.scene.state=name==='undo'?meta.before:meta.after;
        if(d&&ed.graphic){ed.graphic.invalidateAllCells();ed.graphic.redraw({allCells:true});sync(d);}
        return r;
      };
    });
  }
  root.RICO_TEST485_EDIT={version:485,tool:TOOL,beforePen:beforePen,afterPen:afterPen,context:context,scene:scene,state:state,
    render:render,plan:plan,apply:apply,projection:projection,controls:controls,hitPath:hitPath,pointerDown:pointerDown,pointerMove:pointerMove,pointerUp:pointerUp,
    setAll:setAll,clear:clear,historyMeta:historyMeta};
})(typeof window!=='undefined'?window:globalThis);
