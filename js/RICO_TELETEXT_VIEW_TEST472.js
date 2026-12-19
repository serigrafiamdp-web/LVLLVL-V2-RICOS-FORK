/* TEST472 — Teletext-only display aspect and native foreground FLASH.
 * Keep tile bitmaps, cell data, dimensions, other modes and export bytes intact.
 * The 480x500 logical page is projected at 4:3 (horizontal pixel aspect 25:18).
 */
(function(root){
  'use strict';
  var tt=root.RICO_TEST468_TELETEXT;
  if(!tt||root.RICO_TEST472_VIEW||typeof GridView2d==='undefined'||typeof TileSet==='undefined')return;
  var ASPECT=25/18, PERIOD=1000, VISIBLE=750, viewStates=new WeakMap();
  function active(ed){
    try {
      var l=ed&&ed.layers&&ed.layers.getSelectedLayerObject();
      return !!(ed.type!=='3d'&&ed.graphic&&ed.graphic.getType()!=='sprite'&&l&&l.getType()==='grid'&&tt.isTeletext(l.getTileSet()));
    }catch(e){return false;}
  }
  function activeTile(ts){
    return active(ts.editor)&&ts.editor.layers.getSelectedLayerObject().getTileSet()===ts;
  }
  function state(v){
    var s=viewStates.get(v);
    if(!s){s={rawWidth:v.width,rawScrollbar:v.vScrollBarWidth,aspect:1,logicalWidth:v.width,drawDepth:0};viewStates.set(v,s);}
    return s;
  }
  // Native view still uses a single zoom and logical coordinates. Only the
  // viewport width and presentation of its output change. Do not lie about
  // the tile/graphic width, since those values also drive painting/export.
  function layout(v,rawWidth){
    var s=state(v), a=active(v.editor)?ASPECT:1;
    if(typeof rawWidth==='number')s.rawWidth=rawWidth;
    else if(v.width!==s.logicalWidth&&Number.isFinite(v.width))s.rawWidth=v.width;
    if(!Number.isFinite(s.rawWidth))s.rawWidth=0;
    if(a!==s.aspect){
      v.backBufferCanvas=null;v.backBufferContext=null;
      s.aspect=a;
    }
    s.logicalWidth=a===1?s.rawWidth:Math.ceil(s.rawWidth/a);
    v.width=s.logicalWidth;
    if(Number.isFinite(s.rawScrollbar))v.vScrollBarWidth=s.rawScrollbar/a;
    return s;
  }
  var gp=GridView2d.prototype, resize=gp.resize, draw=gp.draw, fit=gp.fitOnScreen, xscroll=gp.setXScroll;
  gp.resize=function(x,y,w,h){
    var s=layout(this,w);
    return resize.call(this,x,y,s.logicalWidth,h);
  };
  gp.draw=function(){
    var s=layout(this);
    if(s.aspect===1||!this.context||s.drawDepth)return draw.apply(this,arguments);
    // The entire native view is projected together: pixels, grid, cursor,
    // selection, shape previews, mirrors and scrollbar tracks stay aligned.
    var ctx=this.context;
    s.drawDepth++;
    ctx.save();
    try{ctx.scale(s.aspect,1);return draw.apply(this,arguments);}
    finally{ctx.restore();s.drawDepth--;}
  };
  gp.fitOnScreen=function(args){
    var s=layout(this), r=fit.apply(this,arguments);
    if(s.aspect!==1&&(!args||typeof args.minX==='undefined')&&!(args&&args.minScale>=1)&&this.width&&this.height){
      // Native Fit clamps to 100% minimum; allow smaller fit in narrow docks.
      var g=this.editor.graphic, max=Math.min((this.width-40)/g.getGraphicWidth(),(this.height-100)/g.getGraphicHeight());
      if(max>0&&max<1&&this.displayScale>max)this.setScale(Math.max(.1,max,args&&args.minScale||0));
    }
    return r;
  };
  gp.setXScroll=function(x){
    var s=layout(this);
    if(s.aspect===1)return xscroll.apply(this,arguments);
    var z=this.displayScale, w=this.editor.graphic.getGraphicWidth();
    this.scrollX=x;
    this.setCameraPosition((x+this.width/2-w*z/2)/z,this.camera.position.y);
  };
  // Native mouse, touch and COLOR MODE handlers all derive coordinates from
  // pageX/clientX relative to this canvas. Pass a scoped event wrapper; never
  // change real browser events or page layout. Touch lists keep native access.
  function projectEvent(v,e,a){
    if(!e||typeof e!=='object'||!v.canvas||a===1)return e;
    var rect=v.canvas.getBoundingClientRect(), left=rect.left, pageLeft=left+(root.pageXOffset||0);
    function wrap(ev){
      if(!ev)return ev;
      return new Proxy(ev,{
        get:function(target,key){
          if(key==='pageX'&&Number.isFinite(target.pageX))return pageLeft+(target.pageX-pageLeft)/a;
          if(key==='clientX'&&Number.isFinite(target.clientX))return left+(target.clientX-left)/a;
          if(key==='offsetX'&&Number.isFinite(target.offsetX))return target.offsetX/a;
          if(key==='touches'||key==='changedTouches'||key==='targetTouches'){
            var list=target[key];if(!list)return list;
            var out=Array.from(list,wrap);out.item=function(i){return out[i]||null;};return out;
          }
          var value=Reflect.get(target,key,target);
          return typeof value==='function'?value.bind(target):value;
        },
        set:function(target,key,value){return Reflect.set(target,key,value,target);}
      });
    }
    return wrap(e);
  }
  ['mouseDown','mouseMove','mouseUp','mouseWheel','contextMenu','touchStart','touchMove','touchEnd'].forEach(function(name){
    var old=gp[name];if(typeof old!=='function')return;
    gp[name]=function(e){
      var s=layout(this);
      if(s.aspect===1||s.eventDepth)return old.apply(this,arguments);
      var args=Array.prototype.slice.call(arguments);
      args[0]=projectEvent(this,e,s.aspect);
      s.eventDepth=1;
      try{return old.apply(this,args);}
      finally{s.eventDepth=0;}
    };
  });
  ['showCharacterPicker','showColorPicker'].forEach(function(name){
    var old=gp[name];if(typeof old!=='function')return;
    gp[name]=function(){
      var s=layout(this), x=this.mousePageX;
      if(s.aspect===1||!this.canvas||!Number.isFinite(x))return old.apply(this,arguments);
      var left=this.canvas.getBoundingClientRect().left+(root.pageXOffset||0);
      this.mousePageX=left+(x-left)*s.aspect;
      try{return old.apply(this,arguments);}
      finally{this.mousePageX=x;}
    };
  });
  ['findViewBounds','xyToCell','xyToCellPercent','xyToPixel','xyToCharPixel','xToGridX','yToGridY','zoomToXY'].forEach(function(name){
    var old=gp[name];if(typeof old!=='function')return;
    gp[name]=function(){layout(this);return old.apply(this,arguments);};
  });
  // The detached animation preview has no editing coordinates. Scale its
  // final output about the canvas center, with a 4:3-aware fractional Fit.
  if(typeof AnimationPreview!=='undefined'){
    var ap=AnimationPreview.prototype, previewDraw=ap.draw;
    ap.draw=function(){
      if(!active(this.editor)||!this.visible||!this.context||!this.canvas)return previewDraw.apply(this,arguments);
      var ctx=this.context,w=this.canvas.width,h=this.canvas.height,oldScale=this.scale;
      if(!(w>0&&h>0))return;
      if(oldScale===0){
        var g=this.editor.graphic;
        this.scale=Math.max(.01,Math.min((w-10)/(g.getGraphicWidth()*ASPECT),(h-10)/g.getGraphicHeight())/(this.canvasScale||1));
      }
      ctx.save();
      try{
        ctx.translate(w/2,0);ctx.scale(ASPECT,1);ctx.translate(-w/2,0);
        return previewDraw.apply(this,arguments);
      }finally{ctx.restore();this.scale=oldScale;}
    };
  }

  // Teletext Level 1 FLASH is synchronized foreground-to-background, not the
  // native LVLLVL/C64 pixel inversion. Keep original animation metadata and
  // base glyphs; use only transient currentTileData for the hidden phase.
  function phase(ms){return ((ms%PERIOD)+PERIOD)%PERIOD>=VISIBLE?1:0;}
  function flashBitmap(ts,i,hidden){
    var tile=ts.tileData[i], base=tile&&tile.data&&tile.data[0];
    if(!base)return false;
    var dst=ts.currentTileData[i];
    // Some importers can share buffers; never zero or otherwise mutate base.
    var changed=!dst||dst===base||dst.length!==base.length;
    if(changed){dst=Array.from(base);ts.currentTileData[i]=dst;}
    for(var j=0;j<base.length;j++){
      var p=hidden?0:base[j];
      if(dst[j]!==p){dst[j]=p;changed=true;}
    }
    return changed;
  }
  var tp=TileSet.prototype, update=tp.update;
  tp.update=function(tick){
    if(!activeTile(this)||!this.tileData||!this.currentTileData||!this.tileData.some(function(t){return t&&t.props&&t.props.animated==='blink';}))
      return update.apply(this,arguments);
    var hidden=phase(root.performance&&root.performance.now?root.performance.now():Date.now()),changed=[];
    for(var i=0;i<this.tileData.length;i++){
      var tile=this.tileData[i], p=tile&&tile.props;if(!p||p.animated===false)continue;
      if(p.animated==='blink'){
        // Phase is transient. Do not mark the project modified during Flash.
        var different=flashBitmap(this,i,hidden);
        if(p.frame!==hidden||different){
          p.frame=hidden;p.lastTick=tick;
          this.updateCharacter(i);changed.push(i);
        }
        continue;
      }
      // Reproduce the native animator for any other animation types in a
      // custom Teletext tileset. The C64 always uses the original update.
      var count=this.getFrameCount(i,p.animated), f=Math.floor(tick/p.ticksPerFrame)%count;
      if(!Number.isFinite(f)||p.frame===f)continue;
      p.frame=f;p.lastTick=tick;
      switch(p.animated){
        case 'right':this.rotatePixels(i,-f,0);break;
        case 'up':this.rotatePixels(i,0,f);break;
        case 'down':this.rotatePixels(i,0,-f);break;
        case 'frames':this.setCharacterFrame(i,f);break;
        default:this.rotatePixels(i,f,0);break;
      }
      changed.push(i);
    }
    if(!changed.length)return false;
    var ed=this.editor;
    if(ed.type==='2d'){
      ed.currentTile.canvasDrawCharacters();
      ed.graphic.invalidateAllCells();
      ed.graphic.redraw({animatedTilesOnly:true});
      var p=ed.animationPreview;
      if(p&&p.getVisible&&p.getVisible())p.draw();
    }
    return true;
  };
  // Removing an active Blink must restore its base image even if the next
  // animation has not advanced yet. Native setters preserve the other modes.
  ['setAnimated','setAnimatedType'].forEach(function(name){
    var old=tp[name];if(typeof old!=='function')return;
    tp[name]=function(i,value){
      var tile=this.tileData&&this.tileData[i];
      if(activeTile(this)&&tile&&tile.props&&tile.props.animated==='blink'&&value!=='blink')flashBitmap(this,i,0);
      return old.apply(this,arguments);
    };
  });
  root.RICO_TEST472_VIEW={version:472,active:active,aspect:ASPECT,phase:phase,flashBitmap:flashBitmap,layout:layout,projectEvent:projectEvent,
    state:function(v){var s=state(v);return {aspect:s.aspect,rawWidth:s.rawWidth,logicalWidth:s.logicalWidth};}};
  console.info('[TEST472] Teletext 4:3 view and native FLASH; C64 unchanged.');
})(typeof window!=='undefined'?window:globalThis);
