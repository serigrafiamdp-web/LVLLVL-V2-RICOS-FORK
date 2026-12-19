/* TEST476 — a double-height Teletext brush is one glyph, two physical cells.
 * The native shape overlay and history are kept; only the double-height
 * rasterizer and bucket fill work on a logical 1x2 character grid. */
(function(root){
  'use strict';
  var idx=root.RICO_TEST473_INDEX;
  if(!idx||root.RICO_TEST476_SHAPES)return;
  function context(ed){
    if(!ed||!ed.graphic||ed.graphic.getType()==='sprite'||!ed.layers||!ed.currentTile||!ed.tools)return null;
    var layer=ed.layers.getSelectedLayerObject(),tools=ed.tools.drawTools;
    if(!layer||layer.getType()!=='grid'||!tools||!tools.drawCharacter||layer.getBlockModeEnabled())return null;
    var ts=layer.getTileSet(),brush=ed.currentTile.getCharacters();
    if(!idx.active(ts)||!brush||brush.length!==2||brush[0].length!==1||brush[1].length!==1)return null;
    var h=idx.half(ts,brush[0][0]);
    if(!h||h.isBottom||brush[1][0]!==h.bottom)return null;
    return {editor:ed,layer:layer,ts:ts,tools:tools,brush:h,width:layer.getGridWidth(),height:layer.getGridHeight()};
  }
  function parity(y){return ((y%2)+2)%2;}
  function logicalY(y,origin){return Math.floor((y-origin)/2);}
  function bgAffects(tools){
    // Native setDrawMode writes drawBgColor; older fill code used drawBGColor.
    return typeof tools.drawBgColor==='boolean'?tools.drawBgColor:!!tools.drawBGColor;
  }
  function inside(c,x,y){
    if(x<0||x>=c.width||y<0||y>=c.height)return false;
    var s=c.tools.select;return !(s&&s.isActive()&&!s.inSelection(x,y));
  }
  function validPair(c,x,y){return Number.isInteger(x)&&Number.isInteger(y)&&inside(c,x,y)&&inside(c,x,y+1);}
  function pairCells(c,x,y){
    if(!validPair(c,x,y))return null;
    var a=c.layer.getCell({x:x,y:y}),b=c.layer.getCell({x:x,y:y+1});
    if(!a||!b)return null;
    var ct=c.editor.currentTile, fg=c.tools.drawColor, bg=bgAffects(c.tools);
    // Double-height Level 1 glyphs stay upright, even for mirrored placement.
    // Each half uses the native Affects mask and its own underlying cell colors.
    function cell(id,prev,yy){
      return {x:x,y:yy,z:0,t:id,fc:fg?ct.color:prev.fc,bc:bg?ct.bgColor:prev.bc,
        rx:0,ry:0,rz:0,fh:0,fv:0,update:false};
    }
    return [cell(c.brush.top,a,y),cell(c.brush.bottom,b,y+1)];
  }
  function mirrorPairs(c,x,y,visit){
    visit(x,y);
    var mx=2*c.tools.mirrorHX-x-1,my=2*c.tools.mirrorVY-y-2;
    if(c.tools.mirrorH)visit(mx,y);
    if(c.tools.mirrorV)visit(x,my);
    if(c.tools.mirrorH&&c.tools.mirrorV)visit(mx,my);
  }
  function line(x1,y1,x2,y2,put){
    var dx=x2-x1,dy=y2-y1,steps=Math.max(Math.abs(dx),Math.abs(dy));
    if(!steps){put(x1,y1);return;}
    for(var j=0;j<=steps;j++)put(Math.round(x1+dx*j/steps),Math.round(y1+dy*j/steps));
  }
  function rectangle(x1,y1,x2,y2,fill,put){
    var l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2);
    if(fill){for(var y=t;y<=b;y++)for(var x=l;x<=r;x++)put(x,y);return;}
    line(l,t,r,t,put);line(l,b,r,b,put);line(l,t,l,b,put);line(r,t,r,b,put);
  }
  function ellipse(x1,y1,x2,y2,fill,put){
    var l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2);
    if(l===r||t===b){line(l,t,r,b,put);return;}
    var cx=(l+r)/2,cy=(t+b)/2,rx=(r-l)/2,ry=(b-t)/2;
    var spans=new Map(),px=null,py=null;
    function trace(x,y){
      if(!fill){put(x,y);return;}
      var v=spans.get(y);if(!v)spans.set(y,[x,x]);else{v[0]=Math.min(v[0],x);v[1]=Math.max(v[1],x);}
    }
    var steps=Math.max(64,Math.ceil(8*Math.PI*Math.max(rx,ry)));
    for(var j=0;j<=steps;j++){
      var ang=2*Math.PI*j/steps,x=Math.round(cx+rx*Math.cos(ang)),y=Math.round(cy+ry*Math.sin(ang));
      if(px===null)trace(x,y);else line(px,py,x,y,trace);
      px=x;py=y;
    }
    if(fill)spans.forEach(function(v,y){for(var x=v[0];x<=v[1];x++)put(x,y);});
  }
  function raster(shape,c,kind,x1,y1,x2,y2){
    shape.clearGrid();
    shape._ricoPairLayer=c.layer;
    // Relative to the first click: consecutive logical rows occupy two cell
    // rows. A vertical, steep or filled shape can therefore never overwrite
    // its own lower halves. A full final row is required.
    var origin=parity(Number.isInteger(shape.fromY)?shape.fromY:y1);
    var seen=new Set();
    function place(x,y){
      var key=x+':'+y;if(seen.has(key))return;
      var cells=pairCells(c,x,y);if(!cells)return;
      seen.add(key);
      for(var i=0;i<2;i++){
        var cell=cells[i],dest=shape.grid[cell.y]&&shape.grid[cell.y][cell.x];
        if(dest)Object.assign(dest,cell);
      }
    }
    function put(x,y){mirrorPairs(c,x,origin+2*y,place);}
    var a=logicalY(y1,origin),b=logicalY(y2,origin);
    var filled=false;
    if(kind!=='line'){
      filled=$(g_app.isMobile()?'#drawShapeFillMobile':'#shapeFill').is(':checked');
      shape.setFill(filled);
    }
    if(kind==='line')line(x1,a,x2,b,put);
    else if(kind==='rect')rectangle(x1,a,x2,b,filled,put);
    else ellipse(x1,a,x2,b,filled,put);
    c.editor.graphic.redraw();
  }
  if(typeof Shapes!=='undefined'){
    var sp=Shapes.prototype;
    ['line','rect','oval'].forEach(function(kind){
      var old=sp[kind];
      sp[kind]=function(x1,y1,z1,x2,y2,z2){
        var c=context(this.editor);
        if(c&&this.plane==='xy'&&[x1,y1,x2,y2].every(Number.isInteger))
          return raster(this,c,kind,x1,y1,x2,y2);
        this._ricoPairLayer=null;
        return old.apply(this,arguments);
      };
    });
    var nativeCommit=sp.endShape,nativeCancel=sp.cancelShape;
    sp.endShape=function(){
      if(!this._ricoPairLayer)return nativeCommit.apply(this,arguments);
      if(this.editor.layers.getSelectedLayerObject()!==this._ricoPairLayer){
        this._ricoPairLayer=null;return nativeCancel.apply(this,arguments);
      }
      // The preview already contains all mirrored pairs. Don't let the
      // legacy per-cell mirror reflect a second time or swap the two halves.
      var grid=this.editor.grid.grid2d,old=grid.setMirrorCells;
      grid.setMirrorCells=function(){};
      try{return nativeCommit.apply(this,arguments);}
      finally{grid.setMirrorCells=old;this._ricoPairLayer=null;}
    };
    sp.cancelShape=function(){try{return nativeCancel.apply(this,arguments);}finally{this._ricoPairLayer=null;}};
  }
  function same(c,a,b){
    return !!(a&&b&&a.t===b.t&&(!c.tools.drawColor||a.fc===b.fc)&&(!bgAffects(c.tools)||a.bc===b.bc));
  }
  function region(c,x,y,contiguous,match,step){
    var w=c.width,h=c.height,result=new Set(),todo=[[x,y]],seen=new Set();
    function test(x,y){return x>=0&&x<w&&y>=0&&y<h&&match(x,y);}
    if(!contiguous){
      for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++)if(test(xx,yy))result.add(yy*w+xx);
      return result;
    }
    for(var i=0;i<todo.length;i++){
      var p=todo[i],a=p[0],b=p[1],key=b*w+a;
      if(a<0||a>=w||b<0||b>=h||seen.has(key))continue;
      seen.add(key);if(!test(a,b))continue;
      result.add(key);
      todo.push([a-1,b],[a+1,b],[a,b-step],[a,b+step]);
    }
    return result;
  }
  function fill(c,x,y,contiguous){
    if(!inside(c,x,y))return;
    var w=c.width, h=c.height,seed=c.layer.getCell({x:x,y:y});
    if(!seed)return;
    var half=idx.half(c.ts,seed.t),topY=half?y-(half.isBottom?1:0):y;
    var top=half&&c.layer.getCell({x:x,y:topY}),bottom=half&&c.layer.getCell({x:x,y:topY+1});
    var pairs=[];
    if(half&&top&&bottom&&top.t===half.top&&bottom.t===half.bottom&&validPair(c,x,topY)){
      // Replacing existing glyphs: match the whole glyph instead of only its
      // upper or lower bitmap, regardless of which half the user clicked.
      var origin=parity(topY);
      var set=region(c,x,topY,contiguous,function(a,b){
        return parity(b)===origin&&validPair(c,a,b)&&
          same(c,top,c.layer.getCell({x:a,y:b}))&&same(c,bottom,c.layer.getCell({x:a,y:b+1}));
      },2);
      set.forEach(function(k){pairs.push([k%w,Math.floor(k/w)]);});
    }else{
      // Discover the entire native matching region without writing into it.
      // Then tile it with complete pairs, leaving non-matching or lone cells.
      var set=region(c,x,y,contiguous,function(a,b){
        return inside(c,a,b)&&same(c,seed,c.layer.getCell({x:a,y:b}));
      },1);
      var first=h;
      set.forEach(function(k){first=Math.min(first,Math.floor(k/w));});
      if(first===h)return;
      var origin=parity(first);
      set.forEach(function(k){
        var a=k%w,b=Math.floor(k/w);
        if(parity(b)===origin&&b+1<h&&set.has(k+w)&&validPair(c,a,b))pairs.push([a,b]);
      });
    }
    // Read previous colors before mutating any cell, then apply in the same
    // history entry that the native fill tool starts on mouse-down.
    var writes=[];
    pairs.forEach(function(p){var cells=pairCells(c,p[0],p[1]);if(cells)writes.push.apply(writes,cells);});
    writes.forEach(function(cell){c.layer.setCell(cell);});
    if(writes.length)c.editor.graphic.redraw({allCells:true});
  }
  if(typeof Fill!=='undefined'){
    ['floodFill','nonContiguousFill'].forEach(function(name){
      var old=Fill.prototype[name];
      Fill.prototype[name]=function(x,y){
        var c=context(this.editor);
        if(c)return fill(c,x,y,name==='floodFill');
        return old.apply(this,arguments);
      };
    });
  }
  if(typeof Select!=='undefined'&&typeof Select.prototype.fill==='function'){
    var oldSelectionFill=Select.prototype.fill;
    Select.prototype.fill=function(){
      var c=context(this.editor),r=this.selection;
      if(!c||!r)return oldSelectionFill.apply(this,arguments);
      var writes=[];
      for(var y=r.minY;y+1<r.maxY;y+=2)for(var x=r.minX;x<r.maxX;x++){
        var cells=pairCells(c,x,y);if(cells)writes.push.apply(writes,cells);
      }
      // Native selection fill repeats brush rows in reverse order. Keep the
      // top/bottom order and skip a final incomplete selection row.
      if(!writes.length)return;
      c.editor.history.startEntry('Fill');
      try{writes.forEach(function(cell){c.layer.setCell(cell);});}
      finally{c.editor.history.endEntry();}
      c.editor.graphic.redraw({allCells:true});
    };
  }
  if(typeof Grid2d!=='undefined'){
    var gp=Grid2d.prototype,oldCursor=gp.setCursorCells,oldPosition=gp.setCursorPosition;
    gp.setCursorCells=function(options){
      var c=context(this.editor);
      if(!c||c.tools.tool!=='pen'||c.editor.currentTile.useCells||
         (options&&Object.keys(options).some(function(k){return k!=='update';})))
        return oldCursor.apply(this,arguments);
      var x=this.cursor.position.x+this.cursor.offset.x,y=this.cursor.position.y+this.cursor.offset.y;
      var stroke=this._ricoTTStroke;
      if(stroke){
        if(stroke.origin===null)stroke.origin=parity(y);
        y=stroke.origin+2*logicalY(y,stroke.origin);
      }
      var seen=new Set(),writes=[];
      mirrorPairs(c,x,y,function(a,b){
        var key=a+':'+b;if(seen.has(key))return;
        seen.add(key);var cells=pairCells(c,a,b);if(cells)writes.push.apply(writes,cells);
      });
      writes.forEach(function(cell){c.layer.setCell(cell);});
      if(writes.length&&(!options||options.update!==false))c.editor.graphic.redraw();
    };
    gp.setCursorPosition=function(x,y){
      var stroke=this._ricoTTStroke,c=stroke&&context(this.editor);
      if(c&&stroke.origin!==null&&c.tools.tool==='pen'){
        var offset=this.cursor.offset.y;
        y=stroke.origin+2*logicalY(y+offset,stroke.origin)-offset;
      }
      return oldPosition.call(this,x,y);
    };
  }
  if(typeof GridView2d!=='undefined'){
    var vp=GridView2d.prototype,start=vp.toolStart,end=vp.toolEnd;
    vp.toolStart=function(e,x,y,ev){
      var grid=this.editor.grid.grid2d,c=context(this.editor);
      grid._ricoTTStroke=c&&c.tools.tool==='pen'&&e!==false&&!(ev&&(ev.altKey||ev.metaKey||ev.ctrlKey))?{origin:null}:null;
      return start.apply(this,arguments);
    };
    vp.toolEnd=function(){
      try{return end.apply(this,arguments);}
      finally{this.editor.grid.grid2d._ricoTTStroke=null;}
    };
  }
  root.RICO_TEST476_SHAPES={version:476,context:context,line:line,rectangle:rectangle,ellipse:ellipse,fill:fill};
  console.info('[TEST476] Teletext shape and bucket tools draw complete 1x2 glyphs.');
})(typeof window!=='undefined'?window:globalThis);
