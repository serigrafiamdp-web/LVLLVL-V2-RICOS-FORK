/* TEST485 — native-mosaic Bezier Pen with editable path metadata.
 * Click an anchor, then click-drag another anchor to set its outgoing tangent.
 * Release commits and pauses each segment. Click its endpoint to resume;
 * click anywhere else to start a separate curve.
 * Enter / Escape / End Path finish the path.
 * Every preview and commit uses the same native C64 / Teletext cell builder.
 */
(function(root){
  'use strict';
  var c64=root.RICO_TEST480_SHAPES,tt=root.RICO_TEST479_SHAPES,
      ttMosaic=root.RICO_TEST478_MOSAIC,mode=root.RICO_TEST481_TOOL_SELECT;
  if(!c64||!tt||!ttMosaic||!mode||typeof DrawTools==='undefined'||typeof GridView2d==='undefined'||root.RICO_TEST482_PEN)return;
  var TOOL='ricobezier',ICON='icons/rico-curve-pen.svg',zero={x:0,y:0};
  var activeTools=null,states=new WeakMap();
  function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
  function plus(p,v){return {x:p.x+v.x,y:p.y+v.y};}
  function minus(p,v){return {x:p.x-v.x,y:p.y-v.y};}
  function mid(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
  function length(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function flat(p,a,b){
    var dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    return d?Math.abs(dx*(a.y-p.y)-dy*(a.x-p.x))/d:length(p,a);
  }
  // Adaptive de Casteljau subdivision; control polygon excess also detects
  // collinear reversals and loops. Connect rounded points with native lines.
  function trace(a,out,b,incoming,put){
    var p1=plus(a,out),p2=minus(b,incoming),last={x:Math.round(a.x),y:Math.round(a.y)};
    put(last.x,last.y);
    function step(p,q,r,s,depth){
      var excess=length(p,q)+length(q,r)+length(r,s)-length(p,s);
      if(depth>=14||(flat(q,p,s)<=.2&&flat(r,p,s)<=.2&&excess<=.2)){
        var next={x:Math.round(s.x),y:Math.round(s.y)};
        tt.line(last.x,last.y,next.x,next.y,put);
        last=next;return;
      }
      var pq=mid(p,q),qr=mid(q,r),rs=mid(r,s),pqr=mid(pq,qr),qrs=mid(qr,rs),m=mid(pqr,qrs);
      step(p,pq,pqr,m,depth+1);step(m,qrs,rs,s,depth+1);
    }
    step(a,p1,p2,b,0);
  }
  function context(tools){
    var p=mode.profile(tools);
    if(!p||!tools.drawCharacter)return null;
    var ed=tools.editor,layer=ed.layers.getSelectedLayerObject(),w=layer.getGridWidth(),h=layer.getGridHeight();
    return {kind:p.kind,ed:ed,layer:layer,ts:p.ts,tools:tools,w:w,h:h,pw:w*2,ph:h*(p.kind==='teletext'?3:2),
            frame:ed.graphic.getCurrentFrame?ed.graphic.getCurrentFrame():0};
  }
  function same(a,b){return !!(a&&b&&a.layer===b.layer&&a.ts===b.ts&&a.frame===b.frame&&a.w===b.w&&a.h===b.h&&a.kind===b.kind);}
  function drawGrid(c,cells){
    var sh=c.tools.shapes;
    if(sh.width!==c.w||sh.height!==c.h||!sh.grid){sh.width=c.w;sh.height=c.h;sh.resizeGrid();}
    sh.clearGrid();sh.shape=false;
    cells.forEach(function(a){var dest=sh.grid[a.y]&&sh.grid[a.y][a.x];if(dest)Object.assign(dest,a);});
    c.ed.grid.setCursorEnabled(false);
    c.ed.graphic.redraw({allCells:true});
  }
  function blankPreview(tools,redraw){
    var sh=tools.shapes,ed=tools.editor;
    if(sh&&sh.grid){sh.clearGrid();sh.shape=false;}
    if(redraw&&ed&&ed.graphic){ed.graphic.invalidateAllCells();ed.graphic.redraw({allCells:true});}
  }
  function finish(tools,redraw){
    if(!tools||!states.has(tools))return false;
    states.delete(tools);blankPreview(tools,redraw!==false);return true;
  }
  function session(tools,c){
    var s=states.get(tools);
    if(s&&!same(s.c,c)){finish(tools,false);s=null;}
    return s;
  }
  function anchor(c,v,where,x,y){
    if(!where||where.x<0||where.y<0||where.x>=c.w||where.y>=c.h)return null;
    return (c.kind==='teletext'?tt:c64).logical(c,v,where,x,y);
  }
  function handle(c,v,s,x,y){
    var sc=v.displayScale||1,sy=c.kind==='teletext'?3:2,
        cw=c.layer.getCellWidth(),ch=c.layer.getCellHeight();
    var limit=Math.max(c.pw,c.ph)*2;
    return {x:clamp((x-s.press.x)/sc/cw*2,-limit,limit),
            y:clamp((y-s.press.y)/sc/ch*sy,-limit,limit)};
  }
  function cellsFor(c,a,out,b,h){
    var mod=c.kind==='teletext'?tt:c64;
    return mod.build(c,'line',a,b,false,false,function(put){trace(a,out,b,h,put);});
  }
  function isClosing(s,b){
    return !!(b&&s.first&&s.segments>=2&&b.x===s.first.x&&b.y===s.first.y);
  }
  function endHandle(s,b,h){
    return isClosing(s,b)&&Math.hypot(h.x,h.y)<.15?s.firstOut:h;
  }
  function preview(c,s,b,h){
    var a=s.anchor||b,out=s.anchor?s.out:zero;
    h=endHandle(s,b,h||zero);
    s.cells=b?cellsFor(c,a,out,b,h):new Map();
    s.preview=b;s.previewHandle=h;
    drawGrid(c,s.cells);
  }
  function commit(c,s){
    var cells=s.cells;if(!cells||!cells.size)return true;
    var ed=c.ed,recorder=root.RICO_TEST485_EDIT;
    var tx=recorder&&recorder.beforePen(c,s,cells);
    function write(){
      ed.history.startEntry('Bezier Pen segment');
      try{
        cells.forEach(function(a){c.layer.setCell(Object.assign({},a));});
        if(tx&&ed.history.addAction)ed.history.addAction('ricoBezierMetadata',{});
      }finally{ed.history.endEntry();}
    }
    var strict=root.RICO_TEST490_STRICT;
    if(strict&&strict.enabled(ed)){if(!strict.transact(ed,write).ok)return false;}else write();
    if(tx)recorder.afterPen(c,s,tx);
    if(ed.currentTile.addToRecentCharacters)ed.currentTile.addToRecentCharacters();
    if(c.tools.drawColor&&ed.currentTile.addToRecentColors)ed.currentTile.addToRecentColors();
    if(ed.graphic.invalidateAllCells)ed.graphic.invalidateAllCells();
    return true;
  }
  function pointerDown(v,where,x,y){
    var d=v.editor.tools.drawTools,c=context(d),s=session(d,c);
    if(!c)return false;
    var b=anchor(c,v,where,x,y);if(!b)return false;
    var atEnd=!!(s&&s.anchor&&s.anchor.x===b.x&&s.anchor.y===b.y);
    if(s&&s.paused){
      if(atEnd){
        // This click only re-arms the path. Preserve its tangent and history.
        s.paused=false;s.c=c;
        drawGrid(c,s.cells);
        return true;
      }
      // A click elsewhere is the first anchor of a new, disconnected path.
      // Committed art and undo entries are not touched.
      s=null;
    }else if(atEnd)return false;
    if(!s){s={c:c,anchor:null,out:zero,first:null,firstOut:zero,segments:0,paused:false,drag:false,cells:new Map()};states.set(d,s);}
    s.c=c;s.endpoint=b;s.press={x:x,y:y};s.drag=true;s.handle=zero;
    preview(c,s,b,zero);
    return true;
  }
  function pointerMove(v,where,x,y){
    var d=v.editor.tools.drawTools,c=context(d),s=session(d,c);
    // Idle mouse motion must not start a new segment or repaint the overlay.
    // Retain the last committed anchor and tangent for the next explicit click.
    if(!c||!s||!s.drag)return false;
    s.handle=handle(c,v,s,x,y);preview(c,s,s.endpoint,s.handle);
    return true;
  }
  function pointerUp(v,x,y){
    var d=v.editor.tools.drawTools,c=context(d),s=session(d,c);
    if(!c||!s||!s.drag)return false;
    if(Number.isFinite(x)&&Number.isFinite(y))s.handle=handle(c,v,s,x,y);
    if(s.anchor){
      // Rebuild from the current committed grid, using the same rasterizer.
      // Mouse-up never uses a different geometric approximation than preview.
      var closing=isClosing(s,s.endpoint);
      s.handle=endHandle(s,s.endpoint,s.handle);
      s.cells=cellsFor(c,s.anchor,s.out,s.endpoint,s.handle);
      if(!commit(c,s)){s.drag=false;s.endpoint=null;s.cells=new Map();s.preview=null;s.previewHandle=zero;drawGrid(c,s.cells);return true;}s.segments++;s.paused=true;
      if(closing){finish(d);if(c.ed.layers.updateLayerPreview)c.ed.layers.updateLayerPreview();return true;}
    }else{s.first=s.endpoint;s.firstOut=s.handle;}
    s.anchor=s.endpoint;s.out=s.handle;s.drag=false;s.endpoint=null;
    // No provisional curve or idle guides after a committed segment.
    s.cells=new Map();s.preview=null;s.previewHandle=zero;
    drawGrid(c,s.cells);
    if(c.ed.layers.updateLayerPreview)c.ed.layers.updateLayerPreview();
    return true;
  }
  function toolSettings(d){
    if(typeof $==='function'){
      $('#drawToolSettings,#drawToolSettingsMobile').show();
      $('#shapeFillSetting,#drawFillMobileContainer,#smartRect').hide();
      $('#ricoEndPath482,#ricoEndPathMobile482').show();
    }
    d.setDrawMode();d.editor.currentTile.drawCursor();
    if(typeof UI==='function'){UI('toolControls').showOnly('tilePaletteSplitPanel');UI('previewPanel').showOnly('currentTilePanel');}
    if(d.editor.animationPreview)d.editor.animationPreview.hide();
  }
  function selectBlock(d,p){
    if(!d.drawCharacter||!p||typeof d.editor.setSelectedTiles!=='function')return;
    var brush=d.editor.currentTile.getCharacters(),id=brush&&brush.length===1&&brush[0]&&brush[0].length===1?brush[0][0]:null;
    var good=p.kind==='teletext'?ttMosaic.mask(p.ts,id):c64.mask(p.ts,id);
    if(good===null)d.editor.setSelectedTiles([[p.kind==='teletext'?ttMosaic.code(63):c64.codes[15]]]);
  }
  // Add the original nib icon to the native cached left toolbars, next to the
  // existing tools. The native event binding will handle it without extra clicks.
  if(typeof g_htmlCache!=='undefined'){
    var dk='html/textMode/drawTools.html',mk='html/textMode/drawToolsMobileSide.html',
        sk='html/textMode/toolSettings.html',sm='html/textMode/toolSettingsMobile.html';
    var icon='<img width="20" src="'+ICON+'" title="Bezier Pen"/>';
    if(g_htmlCache[dk])g_htmlCache[dk]=g_htmlCache[dk].replace(/(<div class="drawTool" id="drawTool_erase">[\s\S]*?<\/div>)/,'$1<div class="drawTool" id="drawTool_'+TOOL+'">'+icon+'</div>');
    if(g_htmlCache[mk])g_htmlCache[mk]=g_htmlCache[mk].replace(/(<div[^>]*id="drawToolMobileSide_erase"[^>]*>[\s\S]*?<\/div>)/,'$1<div class="drawToolMobileSide" id="drawToolMobileSide_'+TOOL+'" data-type="'+TOOL+'">'+icon+'</div>');
    var button='<div class="ui-button ui-button-dark" id="ricoEndPath482" style="display:none;margin-right:6px;white-space:nowrap" title="Finish the current path (Enter or Escape).">End Path</div>';
    if(g_htmlCache[sk])g_htmlCache[sk]=g_htmlCache[sk].replace(/(<div id="shapeFillSetting"[^>]*>[\s\S]*?<\/div>)/,'$1'+button);
    if(g_htmlCache[sm])g_htmlCache[sm]=g_htmlCache[sm].replace(/(<label[^>]*id="drawFillMobileContainer"[^>]*>[\s\S]*?<\/label>)/,'$1'+button.replace('ricoEndPath482','ricoEndPathMobile482'));
  }
  if(typeof document!=='undefined')document.addEventListener('click',function(e){
    if(e.target&&(e.target.id==='ricoEndPath482'||e.target.id==='ricoEndPathMobile482'))finish(activeTools);
  });
  var dp=DrawTools.prototype,oldTools=dp.getTools,oldIcon=dp.getToolIconHTML,oldSet=dp.setDrawTool,oldKey=dp.keyDown;
  dp.getTools=function(){var r=oldTools.apply(this,arguments);r[TOOL]={label:'Bezier Pen',isMobileTool:true,icon:ICON,mobileIcon:ICON,key:false};return r;};
  dp.getToolIconHTML=function(kind){return kind===TOOL?'<img src="'+ICON+'" style="width:20px" alt="Bezier Pen">':oldIcon.apply(this,arguments);};
  dp.setDrawTool=function(kind){
    if(this.tool===TOOL&&kind!==TOOL)finish(this);
    if(kind===TOOL&&!mode.profile(this)){
      if(typeof root.alert==='function')root.alert('Bezier Pen requires a compatible C64 PETSCII or Teletext grid.');
      return;
    }
    var r=oldSet.apply(this,arguments);activeTools=this;
    if(typeof $==='function')$('#ricoEndPath482,#ricoEndPathMobile482').hide();
    if(kind===TOOL&&this.tool===TOOL){toolSettings(this);selectBlock(this,mode.profile(this));}
    return r;
  };
  dp.keyDown=function(e){
    if(this.tool===TOOL&&(e.key==='Escape'||e.key==='Enter')){
      finish(this);if(e.preventDefault)e.preventDefault();return;
    }
    return oldKey.apply(this,arguments);
  };
  var vp=GridView2d.prototype,down=vp.toolStart,move=vp.toolMove,up=vp.toolEnd,
      draw=vp.draw,cursor=vp.setMouseCursor,leave=vp.mouseLeave;
  function modifier(e){return !!(e&&(e.altKey||e.ctrlKey||e.metaKey));}
  vp.toolStart=function(where,x,y,e){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL)return down.apply(this,arguments);
    if(modifier(e)){this._ricoPenNativeGesture=true;return down.apply(this,arguments);}
    this._ricoPenNativeGesture=false;pointerDown(this,where,x,y);
  };
  vp.toolMove=function(where,x,y,e){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL||this._ricoPenNativeGesture)return move.apply(this,arguments);
    if(!modifier(e)||states.get(d)&&states.get(d).drag)pointerMove(this,where,x,y);
    this.editor.grid.setCursorEnabled(false);
  };
  vp.toolEnd=function(where,e){
    var d=this.editor.tools.drawTools;
    if(d.tool!==TOOL||this._ricoPenNativeGesture){this._ricoPenNativeGesture=false;return up.apply(this,arguments);}
    var x,y;
    if(e&&this.canvas&&typeof $==='function'&&Number.isFinite(e.pageX)&&Number.isFinite(e.pageY)){
      var o=$('#'+this.canvas.id).offset();if(o){x=e.pageX-o.left;y=e.pageY-o.top;}
    }
    pointerUp(this,x,y);
    this.zoomMouseDown=false;this.hScroll=false;this.vScroll=false;this.shiftLineDirection=false;
    this.lastX=this.lastY=this.lastZ=false;this.pan=false;
    if(typeof UI!=='undefined'&&UI.setCursor)UI.setCursor('crosshair');
  };
  vp.setMouseCursor=function(e){
    if(this.editor.tools.drawTools.tool!==TOOL||modifier(e)||this.buttons&4)return cursor.apply(this,arguments);
    if(typeof UI!=='undefined'&&UI.setCursor)UI.setCursor('crosshair');
  };
  vp.mouseLeave=function(){
    var d=this.editor.tools.drawTools,s=states.get(d);
    if(d.tool===TOOL&&s&&!s.drag&&s.preview){var c=context(d);if(same(s.c,c))preview(c,s,null,zero);}
    return leave.apply(this,arguments);
  };
  // Guides are drawn on the view only. They never become tile data or export.
  function guides(v,s,c){
    var ctx=v.context;if(!ctx||!v.camera||!s||s.paused)return;
    var scale=v.displayScale,aspect=c.kind==='teletext'&&root.RICO_TEST472_VIEW?root.RICO_TEST472_VIEW.aspect:1,
      cw=c.layer.getCellWidth(),ch=c.layer.getCellHeight(),sy=c.kind==='teletext'?3:2;
    var left=(v.width-c.w*cw*scale)/2-v.camera.position.x*scale,top=(v.height-c.h*ch*scale)/2+v.camera.position.y*scale;
    function pos(p){return {x:(left+(p.x+.5)*cw/2*scale)*aspect,y:top+(p.y+.5)*ch/sy*scale};}
    function dot(p,r){var a=pos(p);ctx.fillRect(a.x-r,a.y-r,2*r,2*r);}
    function arms(p,h){
      var a=pos(minus(p,h)),b=pos(plus(p,h));
      if(length(a,b)<1)return;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();dot(minus(p,h),2);dot(plus(p,h),2);
    }
    ctx.save();try{
      ctx.beginPath();ctx.rect(0,0,Math.max(0,(v.width-(v.vScrollBarWidth||0))*aspect),Math.max(0,v.height-(v.hScrollBarHeight||0)));ctx.clip();
      ctx.strokeStyle='#7dd3fc';ctx.fillStyle='#d4f3ff';ctx.lineWidth=1;
      if(s.first&&s.segments>=1){var f=pos(s.first);ctx.strokeRect(f.x-3,f.y-3,6,6);}
      if(s.anchor){dot(s.anchor,2.5);if(s.drag)arms(s.anchor,s.out);}
      if(s.drag&&s.endpoint){arms(s.endpoint,s.handle);dot(s.endpoint,3);}
    }finally{ctx.restore();}
  }
  vp.draw=function(){
    var d=this.editor.tools.drawTools;if(d.tool!==TOOL)return draw.apply(this,arguments);
    var c=context(d),s=session(d,c);
    if(!s)return draw.apply(this,arguments);
    // Native GridView renders its Shapes grid only for the three shape tools.
    // Alias just its synchronous paint phase; never change the actual tool/UI.
    var r;
    if(s.cells&&s.cells.size){
      d.tool='line';
      try{r=draw.apply(this,arguments);}
      finally{d.tool=TOOL;}
    }else r=draw.apply(this,arguments);
    guides(this,s,c);return r;
  };
  root.RICO_TEST485_PEN=root.RICO_TEST484_PEN=root.RICO_TEST483_PEN=root.RICO_TEST482_PEN={version:485,tool:TOOL,trace:trace,cellsFor:cellsFor,context:context,session:session,finish:finish,
    pointerDown:pointerDown,pointerMove:pointerMove,pointerUp:pointerUp,drawGrid:drawGrid,blankPreview:blankPreview};
})(typeof window!=='undefined'?window:globalThis);
