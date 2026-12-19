/* TEST478: native Teletext 2x3 mosaics, Char Pixel, symmetric Char and Invert.
 * The 64 G1 glyphs form a closed set under H/V reflection and complement.
 * Work on base bitmap data (not a transient FLASH phase). Never modify tilesets. */
(function(root){
  'use strict';
  var tt=root.RICO_TEST468_TELETEXT;
  if(!tt||root.RICO_TEST478_MOSAIC||typeof PixelCharacterDraw==='undefined'||typeof Grid2d==='undefined')return;
  var idx=root.RICO_TEST473_INDEX;
  function code(mask){return mask===0?32:160+(mask&31)+(mask&32?64:0);}
  function flipH(m){return ((m&21)<<1)|((m&42)>>1);}
  function flipV(m){return ((m&3)<<4)|(m&12)|((m&48)>>4);}
  function inverse(m){return m^63;}
  function bitmapMask(ts,id){
    var t=ts.tileData&&ts.tileData[id],p=t&&t.data&&t.data[0];
    if(!p||p.length!==240)return null;
    var m=0;
    for(var r=0;r<3;r++){
      var y0=[0,6,14][r],y1=[6,14,20][r];
      for(var c=0;c<2;c++){
        var x0=c*6,b=!!p[y0*12+x0];
        for(var y=y0;y<y1;y++)for(var x=x0;x<x0+6;x++)if(!!p[y*12+x]!==b)return null;
        if(b)m|=1<<(r*2+c);
      }
    }
    return m;
  }
  function mask(ts,id){
    if(id===32||id===160)return bitmapMask(ts,id)===0?0:null;
    if(id===127)return bitmapMask(ts,id)===63?63:null;
    if(!Number.isInteger(id)||!((id>=161&&id<=191)||(id>=224&&id<=255)))return null;
    var m=(id&31)|((id&64)?32:0);
    return bitmapMask(ts,id)===m?m:null;
  }
  function checkedCode(ts,m){
    var id=code(m);
    return mask(ts,id)===m?id:null;
  }
  function context(ed,layer){
    if(!ed||!ed.graphic||ed.graphic.getType()==='sprite'||!ed.layers||!ed.tools||!ed.currentTile)return null;
    layer=layer||ed.layers.getSelectedLayerObject();
    if(!layer||layer.getType()!=='grid'||layer.getBlockModeEnabled()||!/^(textmode|c64standard)$/.test(layer.getScreenMode()))return null;
    var ts=layer.getTileSet();
    return tt.isTeletext(ts)?{ed:ed,layer:layer,ts:ts,tools:ed.tools.drawTools,w:layer.getGridWidth(),h:layer.getGridHeight()}:null;
  }
  function inside(c,x,y){
    return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<c.w&&y>=0&&y<c.h;
  }
  function allowed(c,x,y){
    if(!inside(c,x,y))return false;
    var sel=c.tools.select;return !(sel&&sel.isActive()&&!sel.inSelection(x,y,0));
  }
  function cell(c,x,y){return inside(c,x,y)?c.layer.getCell({x:x,y:y}):null;}
  function pair(c,old){return !!(old&&idx&&idx.half(c.ts,old.t));}
  function displayed(c,old){
    if(!old)return null;
    var m=mask(c.ts,old.t);
    if(m===null)return null;
    if(c.layer.getHasTileRotate&&c.layer.getHasTileRotate()&&old.rz)return null;
    if(c.layer.getHasTileFlip&&c.layer.getHasTileFlip()){
      if(old.fh)m=flipH(m);if(old.fv)m=flipV(m);
    }
    return m;
  }
  function targets(c,x,y,m,visit,source){
    if(source!==false&&inside(c,x,y))visit(x,y,m);
    var mx=2*c.tools.mirrorHX-x-1,my=2*c.tools.mirrorVY-y-1;
    var h=c.tools.mirrorH&&mx!==x&&Number.isInteger(mx),v=c.tools.mirrorV&&my!==y&&Number.isInteger(my);
    if(h&&inside(c,mx,y))visit(mx,y,flipH(m));
    if(v&&inside(c,x,my))visit(x,my,flipV(m));
    if(h&&v&&inside(c,mx,my))visit(mx,my,flipV(flipH(m)));
  }
  function put(c,x,y,m,args){
    var id=checkedCode(c.ts,m);
    if(id===null||!allowed(c,x,y))return false;
    c.layer.setCell(Object.assign({},args,{x:x,y:y,z:0,t:id,fh:0,fv:0,rx:0,ry:0,rz:0,update:false}));
    return true;
  }

  // Char tool (pencil, normal shapes and other native cursor writes): mirror
  // genuine mosaics using their native codes, even on legacy projects with
  // Tile Flip enabled. Keep alphabetic and double-height paths unchanged.
  var grid=Grid2d.prototype,oldMirror=grid.setMirrorCells;
  grid.setMirrorCells=function(layer,args){
    var c=context(this.editor,layer);
    var m=c&&c.tools.drawCharacter?displayed(c,args):null;
    if(!c||m===null)return oldMirror.apply(this,arguments);
    if(!allowed(c,args.x,args.y))return;
    // Native caller has already written the source. Materialize its flags too
    // if this was a mosaic from an older project with virtual flipping enabled.
    if(args.fh||args.fv)put(c,args.x,args.y,m,args);
    targets(c,args.x,args.y,m,function(x,y,mm){put(c,x,y,mm,args);},false);
  };

  if(typeof TileSet!=='undefined'){
    [['getHFlip',flipH],['getVFlip',flipV]].forEach(function(entry){
      var prev=TileSet.prototype[entry[0]];
      if(typeof prev!=='function')return;
      TileSet.prototype[entry[0]]=function(id){
        var m=tt.isTeletext(this)?mask(this,id):null;
        if(m===null)return prev.apply(this,arguments);
        var dest=checkedCode(this,entry[1](m));
        return dest===null?id:dest;
      };
    });
  }
  var pp=PixelCharacterDraw.prototype,oldInit=pp.initCharset,oldSet=pp.setPixel,oldRemove=pp.removePixel,oldCursor=pp.updateCursor,oldXY=pp.xyToPixel;
  pp.xyToPixel=function(view,x,y){
    var c=context(this.editor);
    if(c&&(this.tileSet!==c.ts||this.hPixels!==2||this.vPixels!==3))this.initCharset();
    return oldXY.apply(this,arguments);
  };
  pp.initCharset=function(){
    var c=context(this.editor);
    if(!c)return oldInit.apply(this,arguments);
    this.tileSet=c.ts;this.charWidth=12;this.charHeight=20;this.hPixels=2;this.vPixels=3;this.pixelWidth=6;this.pixelHeight=20/3;
    this.pixelCharacters=Array.from({length:64},function(_,m){var id=checkedCode(c.ts,m);return id===null?false:id;});
    this.characterPixelCharacter=Array.from({length:256},function(_,id){var m=mask(c.ts,id);return m===null?false:m;});
  };
  function validPixel(px,py){return Number.isInteger(px)&&Number.isInteger(py)&&px>=0&&px<2&&py>=0&&py<3;}
  function change(c,x,y,px,py,color,erase){
    if(!validPixel(px,py)||!allowed(c,x,y))return null;
    var old=cell(c,x,y);
    if(!old||pair(c,old))return null; // don't strand a double-height half
    var m=displayed(c,old);
    if(erase&&m===null)return null; // erase cannot turn letters into mosaics
    if(m===null||(!erase&&old.fc!==color))m=0;
    m=erase?m&~(1<<(py*2+px)):m|(1<<(py*2+px));
    if(checkedCode(c.ts,m)===null)return null;
    return {mask:m,fc:erase?old.fc:color,bc:old.bc};
  }
  function pixelWrite(c,x,y,px,py,color,erase){
    var result=change(c,x,y,px,py,color,erase);
    if(!result)return;
    targets(c,x,y,result.mask,function(a,b,m){
      var old=cell(c,a,b);
      if(!old||pair(c,old))return;
      put(c,a,b,m,{fc:result.fc,bc:old.bc});
    });
    c.ed.graphic.redraw();
  }
  pp.setPixel=function(view,color,x,y,z,px,py,pz){
    var c=context(this.editor);
    if(!c||view.view!=='2d front')return oldSet.apply(this,arguments);
    return pixelWrite(c,x,y,px,py,color,false);
  };
  pp.removePixel=function(view,x,y,z,px,py,pz){
    var c=context(this.editor);
    if(!c||view.view!=='2d front')return oldRemove.apply(this,arguments);
    return pixelWrite(c,x,y,px,py,0,true);
  };
  function cursor(c,where,m,fc,bc){
    var id=checkedCode(c.ts,m),ed=c.ed,g=ed.grid.grid2d,ct=ed.currentTile;
    if(id===null){ed.grid.setCursorEnabled(false);return;}
    ct.rotX=ct.rotY=ct.rotZ=0;ct.flipH=ct.flipV=false;
    ct.setCharacter(id);
    ed.grid.setCursorCharacterAndPosition(id,where.x,where.y,where.z||0,fc);
    g.setCursor(where.x,where.y,id,fc,bc);
    ed.grid.setCursorEnabled(true);
  }
  pp.updateCursor=function(view,x,y){
    var c=context(this.editor);
    if(!c||view.view!=='2d front')return oldCursor.apply(this,arguments);
    if(this.mode==='invert'&&c.tools.invertTool)return c.tools.invertTool.updateCursor(view,x,y);
    // xyToCell and xyToCharPixel already receive TEST472's projected input.
    var where=view.xyToCell(x,y),p=where&&this.xyToPixel(view,x,y),erase=this.mode==='erase';
    var result=p&&change(c,where.x,where.y,p.x,p.y,c.ed.currentTile.color,erase);
    if(!result){c.ed.grid.setCursorEnabled(false);return;}
    cursor(c,where,result.mask,result.fc,result.bc);
  };

  // Invert tool: complement the six mosaic bits, keeping both colours.
  // Native invert adds 128 (valid PETSCII trick, NOT Teletext). Do not alter
  // text, custom glyphs or double-height halves. Each cell is touched at most
  // once within a stroke, including the mirrored positions.
  if(typeof InvertTool!=='undefined'){
    var ip=InvertTool.prototype,down=ip.mouseDown,move=ip.mouseMove,up=ip.mouseUp,preview=ip.updateCursor;
    function invertAt(tool,c,view,x,y,commit){
      var where=view.xyToCell(x,y),old=where&&cell(c,where.x,where.y),m=displayed(c,old);
      if(m===null||!allowed(c,where.x,where.y)){c.ed.grid.setCursorEnabled(false);return;}
      var next=inverse(m);
      if(commit){
        var visited=tool._ricoTTVisited;
        if(!visited)return;
        var key=where.x+':'+where.y;
        if(!visited.has(key)){
          targets(c,where.x,where.y,next,function(a,b,mm){
            var k=a+':'+b,prior=cell(c,a,b);
            if(visited.has(k)||displayed(c,prior)===null)return;
            if(put(c,a,b,mm,{fc:prior.fc,bc:prior.bc}))visited.add(k);
          });
          c.ed.graphic.redraw();
        }
        // After committing, show current glyph, not its inverse hovering
        // over the just-painted cell.
        var now=cell(c,where.x,where.y);
        next=displayed(c,now);
      }
      if(next!==null)cursor(c,where,next,old.fc,old.bc);
    }
    ip.updateCursor=function(view,x,y){
      var c=context(this.editor);
      if(!c||view.view!=='2d front')return preview.apply(this,arguments);
      invertAt(this,c,view,x,y,false);
    };
    ip.mouseDown=function(view,x,y){
      var c=context(this.editor);
      if(!c||view.view!=='2d front')return down.apply(this,arguments);
      if(!(view.buttons&1))return;
      this._ricoTTVisited=new Set();
      c.ed.history.startEntry('invert Teletext mosaics');
      invertAt(this,c,view,x,y,true);
    };
    ip.mouseMove=function(view,x,y){
      var c=context(this.editor);
      if(!c||view.view!=='2d front')return move.apply(this,arguments);
      if(view.buttons&1){invertAt(this,c,view,x,y,true);}
      else{this._ricoTTVisited=null;invertAt(this,c,view,x,y,false);}
    };
    ip.mouseUp=function(){
      this._ricoTTVisited=null;
      return up.apply(this,arguments);
    };
    if(typeof GridView2d!=='undefined'){
      var vp=GridView2d.prototype,end=vp.toolEnd;
      vp.toolEnd=function(){
        try{return end.apply(this,arguments);}
        finally{var inv=this.editor.tools.drawTools.invertTool;if(inv)inv._ricoTTVisited=null;}
      };
    }
  }
  // Expose Invert beside Draw and Erase in Char Pixel, only for Teletext.
  // Reuse the native Char Pixel input and its mouse/history lifecycle.
  function syncControl(tools){
    if(!tools||typeof document==='undefined')return;
    var c=context(tools.editor),holder=document.getElementById('charPixelToolSettings');
    if(!holder)return;
    var label=document.getElementById('ricoTTMosaicInvert478');
    if(c&&!label){
      label=document.createElement('label');label.id='ricoTTMosaicInvert478';
      label.className='rb-container';label.style.marginRight='4px';
      label.innerHTML='Invert <input type="radio" name="charPixelToolMode" value="invert"><span class="checkmark"></span>';
      label.querySelector('input').addEventListener('click',function(){tools.pixelCharacterDraw.setMode('invert');});
      holder.appendChild(label);
    }
    if(label)label.style.display=c?'':'none';
    if(!c&&tools.pixelCharacterDraw&&tools.pixelCharacterDraw.mode==='invert'){
      tools.pixelCharacterDraw.setMode('draw');
      var draw=holder.querySelector('input[value="draw"]');if(draw)draw.checked=true;
    }
  }
  if(typeof DrawTools!=='undefined'){
    var dp=DrawTools.prototype,tool=dp.setDrawTool;
    dp.setDrawTool=function(){var r=tool.apply(this,arguments);syncControl(this);return r;};
  }
  function after(proto,name){
    var prior=proto&&proto[name];if(typeof prior!=='function')return;
    proto[name]=function(){
      var r=prior.apply(this,arguments),ed=this.editor;
      if(ed&&ed.tools&&ed.tools.drawTools)syncControl(ed.tools.drawTools);
      return r;
    };
  }
  if(typeof TileSetManager!=='undefined')after(TileSetManager.prototype,'tileSetUpdated');
  if(typeof Layers!=='undefined')after(Layers.prototype,'selectLayer');
  var pixelDown=pp.mouseDown,pixelMove=pp.mouseMove,pixelUp=pp.mouseUp;
  pp.mouseDown=function(view,x,y){
    var c=context(this.editor);
    if(this.mode==='invert'){
      if(c&&view.view==='2d front'&&c.tools.invertTool)return c.tools.invertTool.mouseDown(view,x,y);
      this.mode='draw';
    }
    return pixelDown.apply(this,arguments);
  };
  pp.mouseMove=function(view,x,y){
    var c=context(this.editor);
    if(this.mode==='invert'){
      if(c&&view.view==='2d front'&&c.tools.invertTool)return c.tools.invertTool.mouseMove(view,x,y);
      this.mode='draw';
    }
    return pixelMove.apply(this,arguments);
  };
  pp.mouseUp=function(view,x,y){
    var c=context(this.editor);
    if(this.mode==='invert'&&c&&c.tools.invertTool)return c.tools.invertTool.mouseUp(view,x,y);
    return pixelUp.apply(this,arguments);
  };
  root.RICO_TEST478_MOSAIC={version:478,code:code,mask:mask,bitmapMask:bitmapMask,flipH:flipH,flipV:flipV,inverse:inverse,checkedCode:checkedCode};
  console.info('[TEST478] Teletext native 64 mosaic Char Pixel, Char mirrors and Invert.');
})(typeof window!=='undefined'?window:globalThis);
