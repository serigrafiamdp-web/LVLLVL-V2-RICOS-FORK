/* TEST479: Line/Rect/Oval on the native 2x3 Teletext mosaic grid.
 * Only normal-height native mosaics select the pixel rasterizer. Native text,
 * double-height pairs, C64, other screen modes and the original shape tools
 * keep their existing behaviour. Preview and commit share the same cell map. */
(function(root){
  'use strict';
  var mosaic=root.RICO_TEST478_MOSAIC,tt=root.RICO_TEST468_TELETEXT,idx=root.RICO_TEST473_INDEX;
  if(!mosaic||!tt||!idx||typeof Shapes==='undefined'||typeof GridView2d==='undefined'||root.RICO_TEST479_SHAPES)return;
  var kinds={line:true,rect:true,oval:true};
  function context(ed){
    if(!ed||!ed.graphic||ed.graphic.getType()==='sprite'||ed.type==='3d'||!ed.layers||!ed.tools||!ed.currentTile)return null;
    var layer=ed.layers.getSelectedLayerObject(),tools=ed.tools.drawTools;
    if(!layer||layer.getType()!=='grid'||layer.getBlockModeEnabled()||!tools.drawCharacter||tools.ricoShapeCharPixel===false||!/^(textmode|c64standard)$/.test(layer.getScreenMode()))return null;
    var ts=layer.getTileSet(),brush=ed.currentTile.getCharacters();
    if(!tt.isTeletext(ts)||!brush||brush.length!==1||!brush[0]||brush[0].length!==1)return null;
    var id=brush[0][0];
    // Native new-document startup may select blank slot 0 before the user
    // chooses from the visual index. Treat an actually blank control slot as
    // an empty brush, never as a code that can be written by this rasterizer.
    if(mosaic.mask(ts,id)===null&&!(Number.isInteger(id)&&id>=0&&id<32&&mosaic.bitmapMask(ts,id)===0))return null;
    var w=layer.getGridWidth(),h=layer.getGridHeight();
    return {ed:ed,layer:layer,ts:ts,tools:tools,w:w,h:h,pw:w*2,ph:h*3};
  }
  function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
  function logical(c,view,where,x,y){
    // Native coordinates already account for TEST472's 4:3 input projection.
    // Match Char Pixel's 6/8/6 scanline bands, not uniform 20/3 rounding.
    if(!where||!Number.isInteger(where.x)||!Number.isInteger(where.y))return null;
    var p=view.xyToCharPixel(x,y,2,3);
    if(!p)return null;
    return {
      x:where.x<0?0:where.x>=c.w?c.pw-1:clamp(where.x*2+clamp(p.x,0,1),0,c.pw-1),
      y:where.y<0?0:where.y>=c.h?c.ph-1:clamp(where.y*3+clamp(p.y,0,2),0,c.ph-1)
    };
  }
  function point(c,x,y,input){
    if(input&&Number.isInteger(input.x)&&Number.isInteger(input.y))return input;
    return {x:clamp(x*2,0,c.pw-1),y:clamp(y*3+1,0,c.ph-1)};
  }
  function line(x1,y1,x2,y2,put){
    var dx=x2-x1,dy=y2-y1,n=Math.max(Math.abs(dx),Math.abs(dy));
    if(!n){put(x1,y1);return;}
    for(var i=0;i<=n;i++)put(Math.round(x1+dx*i/n),Math.round(y1+dy*i/n));
  }
  function rect(x1,y1,x2,y2,filled,put){
    var l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2);
    if(filled){for(var y=t;y<=b;y++)for(var x=l;x<=r;x++)put(x,y);return;}
    line(l,t,r,t,put);line(l,b,r,b,put);line(l,t,l,b,put);line(r,t,r,b,put);
  }
  function oval(x1,y1,x2,y2,filled,put){
    var l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2);
    if(l===r||t===b){line(l,t,r,b,put);return;}
    var cx=(l+r)/2,cy=(t+b)/2,rx=(r-l)/2,ry=(b-t)/2;
    // Sample both axes and reflect integer points. This covers shallow and
    // steep sections, and guarantees symmetry for even as well as odd bounds.
    var spans=new Map();
    function add(x,y){
      if(!filled){put(x,y);return;}
      var span=spans.get(y);
      if(!span)spans.set(y,[x,x]);else{span[0]=Math.min(span[0],x);span[1]=Math.max(span[1],x);}
    }
    function nearestLow(value,center){return Math.min(Math.floor(center),Math.floor(value+.5));}
    for(var y=t;y<=Math.floor(cy);y++){
      var x=nearestLow(cx-rx*Math.sqrt(Math.max(0,1-Math.pow((y-cy)/ry,2))),cx);
      add(x,y);add(l+r-x,y);add(x,t+b-y);add(l+r-x,t+b-y);
    }
    for(var x=l;x<=Math.floor(cx);x++){
      var y=nearestLow(cy-ry*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/rx,2))),cy);
      add(x,y);add(l+r-x,y);add(x,t+b-y);add(l+r-x,t+b-y);
    }
    if(filled)spans.forEach(function(span,y){for(var x=span[0];x<=span[1];x++)put(x,y);});
  }
  function displayed(c,old){
    var m=mosaic.mask(c.ts,old.t);
    if(m===null)return 0;
    if(c.layer.getHasTileRotate&&c.layer.getHasTileRotate()&&old.rz)return 0;
    if(c.layer.getHasTileFlip&&c.layer.getHasTileFlip()){
      if(old.fh)m=mosaic.flipH(m);if(old.fv)m=mosaic.flipV(m);
    }
    return m;
  }
  function fillSelected(){
    return typeof $==='function'&&$('#'+(g_app.isMobile()?'drawShapeFillMobile':'shapeFill')).is(':checked');
  }
  function build(c,kind,from,to,filled,expand,trace){
    var masks=new Map(),cells=new Map(),tools=c.tools;
    function add(x,y){
      if(x<0||x>=c.pw||y<0||y>=c.ph)return;
      var cx=Math.floor(x/2),cy=Math.floor(y/3),key=cy*c.w+cx;
      var sel=tools.select;
      if(sel&&sel.isActive()&&!sel.inSelection(cx,cy,0))return;
      masks.set(key,(masks.get(key)||0)|(1<<((y%3)*2+(x%2))));
    }
    function put(x,y){
      add(x,y);
      // The native mirror axes are between character cells. Reflect their
      // positions on the 2x3 pixel grid, then union all contributions per cell.
      var mx=4*tools.mirrorHX-x-1,my=6*tools.mirrorVY-y-1;
      var h=tools.mirrorH&&Number.isInteger(mx),v=tools.mirrorV&&Number.isInteger(my);
      if(h)add(mx,y);
      if(v)add(x,my);
      if(h&&v)add(mx,my);
    }
    var x1=from.x,y1=from.y,x2=to.x,y2=to.y;
    if(expand){x1=2*x1-x2;y1=2*y1-y2;}
    if(typeof trace==='function')trace(put);
    else if(kind==='line')line(x1,y1,x2,y2,put);
    else if(kind==='rect')rect(x1,y1,x2,y2,filled,put);
    else oval(x1,y1,x2,y2,filled,put);
    var ct=c.ed.currentTile,bg=typeof tools.drawBgColor==='boolean'?tools.drawBgColor:!!tools.drawBGColor;
    masks.forEach(function(bits,key){
      var x=key%c.w,y=Math.floor(key/c.w),old=c.layer.getCell({x:x,y:y});
      // Never orphan a double-height pair. The existing double-height tools
      // remain the correct way to draw into those cells.
      if(!old||idx.half(c.ts,old.t))return;
      var fg=tools.drawColor?ct.color:old.fc,bc=bg?ct.bgColor:old.bc;
      // Like Char Pixel: merge pixels of the same foreground; a new colour
      // replaces that cell's old mosaic rather than recolouring unrelated bits.
      var prior=old.fc===fg?displayed(c,old):0;
      var id=mosaic.checkedCode(c.ts,bits|prior);
      if(id===null)return;
      cells.set(key,{x:x,y:y,z:0,t:id,fc:fg,bc:bc,fh:0,fv:0,rx:0,ry:0,rz:0,update:false});
    });
    return cells;
  }

  var sp=Shapes.prototype,start=sp.startShape,move=sp.setShapeTo,commit=sp.endShape,cancel=sp.cancelShape;
  sp.startShape=function(kind,x,y,z,plane,expand){
    var c=context(this.editor);
    this._rico479State=null;
    if(c&&kinds[kind]&&(!plane||plane==='xy')&&Number.isInteger(x)&&Number.isInteger(y)){
      this._ricoPairLayer=null;
      this._rico479State={layer:c.layer,ts:c.ts,kind:kind,from:point(c,x,y,this._rico479Input),last:null};
    }
    return start.apply(this,arguments);
  };
  sp.setShapeTo=function(x,y,z){
    var state=this._rico479State;
    if(!state)return move.apply(this,arguments);
    var c=context(this.editor);
    if(!c||state.layer!==c.layer||state.ts!==c.ts||state.kind!==this.shape){
      return this.cancelShape();
    }
    var to=point(c,x,y,this._rico479Input),fill=state.kind!=='line'&&fillSelected();
    // A move within one character is still a move between mosaic pixels.
    var key=to.x+':'+to.y+':'+fill+':'+this.expandFromMiddle;
    // Always reraster if Affects or mirror options have changed mid-drag.
    key+=':'+c.tools.mirrorH+':'+c.tools.mirrorV+':'+c.tools.mirrorHX+':'+c.tools.mirrorVY+':'+c.tools.drawColor+':'+c.tools.drawBgColor+':'+c.ed.currentTile.color+':'+c.ed.currentTile.bgColor;
    if(state.last===key)return;
    state.last=key;this.toX=x;this.toY=y;this.toZ=z;
    this.setFill(fill);this.clearMeshes();this.clearGrid();
    var cells=build(c,state.kind,state.from,to,fill,this.expandFromMiddle);
    cells.forEach(function(a){var dest=this.grid[a.y]&&this.grid[a.y][a.x];if(dest)Object.assign(dest,a);},this);
    c.ed.graphic.redraw();
  };
  sp.endShape=function(){
    var state=this._rico479State;
    if(!state)return commit.apply(this,arguments);
    var c=context(this.editor);
    if(!c||state.layer!==c.layer||state.ts!==c.ts)return this.cancelShape();
    // Native commit owns history and redraw. All mirror positions are already
    // in the preview; do not reflect the cell map for a second time.
    var g=this.editor.grid.grid2d,old=g.setMirrorCells;
    g.setMirrorCells=function(){};
    try{return commit.apply(this,arguments);}
    finally{g.setMirrorCells=old;this._rico479State=null;}
  };
  sp.cancelShape=function(){
    try{return cancel.apply(this,arguments);}
    finally{this._rico479State=null;this._rico479Input=null;}
  };

  var vp=GridView2d.prototype,viewStart=vp.toolStart,viewMove=vp.toolMove;
  vp.toolStart=function(where,x,y,event){
    var c=context(this.editor),shape=c&&c.tools.shapes;
    if(!shape||!kinds[c.tools.tool]||!where||event&&(event.altKey||event.metaKey||event.ctrlKey))return viewStart.apply(this,arguments);
    shape._rico479Input=logical(c,this,where,x,y);
    try{return viewStart.apply(this,arguments);}
    finally{shape._rico479Input=null;}
  };
  vp.toolMove=function(where,x,y,event){
    var c=context(this.editor),shape=c&&c.tools.shapes,state=shape&&shape._rico479State;
    if(!state||state.layer!==c.layer||!kinds[c.tools.tool])return viewMove.apply(this,arguments);
    // Native foundCell contains the unclipped location for off-grid drags.
    shape._rico479Input=logical(c,this,where||this.foundCell,x,y);
    try{return viewMove.apply(this,arguments);}
    finally{
      shape._rico479Input=null;
      // Don't cover the one-pixel preview with the selected full-cell brush.
      if(shape._rico479State)this.editor.grid.setCursorEnabled(false);
    }
  };
  root.RICO_TEST479_SHAPES={version:479,context:context,logical:logical,line:line,rect:rect,oval:oval,build:build};
  console.info('[TEST479] Teletext native mosaic line, oval and rectangle (80×75 logical pixels).');
})(typeof window!=='undefined'?window:globalThis);
