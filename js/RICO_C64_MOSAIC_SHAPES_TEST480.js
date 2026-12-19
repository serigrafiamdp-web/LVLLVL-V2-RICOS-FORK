/* TEST480 — native C64 PETSCII quadrant Line and Oval.
 * Uses the same subcell rasterizer as TEST479, but the C64 2x2, 16-pattern
 * screen-code table from TEST461. Smart Rect, non-mosaic brush stamps,
 * non-standard screen modes, Teletext and other charsets stay unchanged. */
(function(root){
  'use strict';
  var geo=root.RICO_TEST479_SHAPES,rom=root.RICO_CHAR_PIXEL_ROM_MIRROR;
  if(!geo||!rom||typeof Shapes==='undefined'||typeof GridView2d==='undefined'||root.RICO_TEST480_SHAPES)return;
  var codes=rom.codes.slice(),kinds={line:true,oval:true};
  function mask(ts,id){
    if(!Number.isInteger(id)||id<0||id>=ts.getTileCount())return null;
    var tile=ts.tileData&&ts.tileData[id],bits=tile&&tile.data&&tile.data[0];
    if(!bits||bits.length!==64)return null;
    var m=0;
    for(var y=0;y<2;y++)for(var x=0;x<2;x++){
      var sx=x*4,sy=y*4,b=!!bits[sy*8+sx];
      for(var yy=sy;yy<sy+4;yy++)for(var xx=sx;xx<sx+4;xx++)if(!!bits[yy*8+xx]!==b)return null;
      if(b)m|=1<<(y*2+x);
    }
    return m;
  }
  function context(ed){
    if(!ed||!ed.graphic||ed.graphic.getType()==='sprite'||ed.type==='3d'||!ed.layers||!ed.tools||!ed.currentTile)return null;
    var layer=ed.layers.getSelectedLayerObject(),tools=ed.tools.drawTools;
    if(!layer||layer.getType()!=='grid'||layer.getBlockModeEnabled()||!tools.drawCharacter||tools.ricoShapeCharPixel===false||
       !/^(textmode|c64standard)$/.test(layer.getScreenMode())||
       (layer.getColorPerMode&&layer.getColorPerMode()!=='cell'))return null;
    var ts=layer.getTileSet(),brush=ed.currentTile.getCharacters();
    if(!ts||ts.getTileWidth()!==8||ts.getTileHeight()!==8||ts.getTileCount()<256||
       !brush||brush.length!==1||!brush[0]||brush[0].length!==1||mask(ts,brush[0][0])===null)return null;
    // Require ALL original 16 screen-code patterns in the active charset.
    // No virtual flips or logical IDs can escape into a C64 PRG export.
    for(var i=0;i<16;i++)if(mask(ts,codes[i])!==i)return null;
    var w=layer.getGridWidth(),h=layer.getGridHeight();
    return {ed:ed,layer:layer,ts:ts,tools:tools,w:w,h:h,pw:w*2,ph:h*2};
  }
  function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
  function logical(c,view,where,x,y){
    if(!where||!Number.isInteger(where.x)||!Number.isInteger(where.y))return null;
    var q=view.xyToCharPixel(x,y,2,2);
    if(!q)return null;
    return {x:where.x<0?0:where.x>=c.w?c.pw-1:clamp(where.x*2+clamp(q.x,0,1),0,c.pw-1),
            y:where.y<0?0:where.y>=c.h?c.ph-1:clamp(where.y*2+clamp(q.y,0,1),0,c.ph-1)};
  }
  function point(c,x,y,input){
    return input&&Number.isInteger(input.x)&&Number.isInteger(input.y)?input:
      {x:clamp(x*2,0,c.pw-1),y:clamp(y*2,0,c.ph-1)};
  }
  function existingMask(c,old){
    var m=mask(c.ts,old.t);
    if(m===null)return 0;
    if(c.layer.getHasTileRotate&&c.layer.getHasTileRotate()&&old.rz)return 0;
    if(c.layer.getHasTileFlip&&c.layer.getHasTileFlip()){
      if(old.fh)m=rom.flipH(m);if(old.fv)m=rom.flipV(m);
    }
    return m;
  }
  function build(c,kind,from,to,filled,expand,trace){
    var masks=new Map(),cells=new Map(),d=c.tools;
    function add(x,y){
      if(x<0||x>=c.pw||y<0||y>=c.ph)return;
      var cx=Math.floor(x/2),cy=Math.floor(y/2),k=cy*c.w+cx;
      if(d.select&&d.select.isActive()&&!d.select.inSelection(cx,cy,0))return;
      masks.set(k,(masks.get(k)||0)|(1<<((y%2)*2+(x%2))));
    }
    function put(x,y){
      add(x,y);
      var mx=4*d.mirrorHX-x-1,my=4*d.mirrorVY-y-1;
      var h=d.mirrorH&&Number.isInteger(mx),v=d.mirrorV&&Number.isInteger(my);
      if(h)add(mx,y);
      if(v)add(x,my);
      if(h&&v)add(mx,my);
    }
    var x1=from.x,y1=from.y,x2=to.x,y2=to.y;
    if(expand){x1=2*x1-x2;y1=2*y1-y2;}
    if(typeof trace==='function')trace(put);
    else if(kind==='line')geo.line(x1,y1,x2,y2,put);
    else geo.oval(x1,y1,x2,y2,filled,put);
    var ct=c.ed.currentTile,bg=typeof d.drawBgColor==='boolean'?d.drawBgColor:!!d.drawBGColor;
    masks.forEach(function(bits,k){
      var x=k%c.w,y=Math.floor(k/c.w),old=c.layer.getCell({x:x,y:y});
      if(!old)return;
      var fg=d.drawColor?ct.color:old.fc,bc=bg?ct.bgColor:old.bc;
      // Char Pixel semantics: same foreground merges, different foreground
      // starts a new mosaic in that cell. Never add charset patterns.
      var base=old.fc===fg?existingMask(c,old):0,m=base|bits,id=codes[m];
      if(mask(c.ts,id)!==m)return;
      cells.set(k,{x:x,y:y,z:0,t:id,fc:fg,bc:bc,fh:0,fv:0,rx:0,ry:0,rz:0,update:false});
    });
    return cells;
  }
  function fillSelected(){
    return typeof $==='function'&&$('#'+(g_app.isMobile()?'drawShapeFillMobile':'shapeFill')).is(':checked');
  }
  var sp=Shapes.prototype,st=sp.startShape,mv=sp.setShapeTo,end=sp.endShape,can=sp.cancelShape;
  sp.startShape=function(kind,x,y,z,plane,expand){
    this._rico480State=null;
    var c=kinds[kind]&&context(this.editor);
    if(c&&(!plane||plane==='xy')&&Number.isInteger(x)&&Number.isInteger(y)){
      this._ricoPairLayer=null;
      this._rico479State=null;
      this._rico480State={layer:c.layer,ts:c.ts,kind:kind,from:point(c,x,y,this._rico480Input),last:null};
    }
    return st.apply(this,arguments);
  };
  sp.setShapeTo=function(x,y,z){
    var s=this._rico480State;
    if(!s)return mv.apply(this,arguments);
    var c=context(this.editor);
    if(!c||s.layer!==c.layer||s.ts!==c.ts||s.kind!==this.shape)return this.cancelShape();
    var to=point(c,x,y,this._rico480Input),fill=s.kind==='oval'&&fillSelected(),d=c.tools;
    var key=[to.x,to.y,fill,this.expandFromMiddle,d.mirrorH,d.mirrorV,d.mirrorHX,d.mirrorVY,d.drawColor,d.drawBgColor,c.ed.currentTile.color,c.ed.currentTile.bgColor].join(':');
    if(s.last===key)return;
    s.last=key;this.toX=x;this.toY=y;this.toZ=z;
    this.setFill(fill);this.clearMeshes();this.clearGrid();
    build(c,s.kind,s.from,to,fill,this.expandFromMiddle).forEach(function(a){
      var dest=this.grid[a.y]&&this.grid[a.y][a.x];if(dest)Object.assign(dest,a);
    },this);
    c.ed.graphic.redraw();
  };
  sp.endShape=function(){
    var s=this._rico480State;
    if(!s)return end.apply(this,arguments);
    var c=context(this.editor);
    if(!c||s.layer!==c.layer||s.ts!==c.ts)return this.cancelShape();
    var g=this.editor.grid.grid2d,old=g.setMirrorCells;
    // The preview already materializes both mirror axes as native codes.
    g.setMirrorCells=function(){};
    try{return end.apply(this,arguments);}
    finally{g.setMirrorCells=old;this._rico480State=null;}
  };
  sp.cancelShape=function(){
    try{return can.apply(this,arguments);}
    finally{this._rico480State=null;this._rico480Input=null;}
  };
  var vp=GridView2d.prototype,vs=vp.toolStart,vm=vp.toolMove;
  vp.toolStart=function(where,x,y,event){
    var tools=this.editor&&this.editor.tools&&this.editor.tools.drawTools;
    var c=tools&&kinds[tools.tool]&&context(this.editor),shape=c&&c.tools.shapes;
    if(!shape||!where||event&&(event.altKey||event.metaKey||event.ctrlKey))return vs.apply(this,arguments);
    shape._rico480Input=logical(c,this,where,x,y);
    try{return vs.apply(this,arguments);}
    finally{shape._rico480Input=null;}
  };
  vp.toolMove=function(where,x,y,event){
    var tools=this.editor&&this.editor.tools&&this.editor.tools.drawTools,shape=tools&&tools.shapes,state=shape&&shape._rico480State;
    var c=state&&kinds[tools.tool]&&context(this.editor);
    if(!c||state.layer!==c.layer)return vm.apply(this,arguments);
    shape._rico480Input=logical(c,this,where||this.foundCell,x,y);
    try{return vm.apply(this,arguments);}
    finally{
      shape._rico480Input=null;
      if(shape._rico480State)this.editor.grid.setCursorEnabled(false);
    }
  };
  root.RICO_TEST480_SHAPES={version:480,codes:codes.slice(),mask:mask,context:context,build:build,logical:logical};
  console.info('[TEST480] Native C64 2x2 mosaic Line and Oval; original Smart Rect unchanged.');
})(typeof window!=='undefined'?window:globalThis);
