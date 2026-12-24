/* TEST456 — native toolbar template; BC mode available for edited C64-sized charsets; no polling.
   Drop-in replacement for TEST453, intentionally retaining its file path. */
(function () {
  'use strict';
  if (window.RICO_BC_TEST456 || window.RICO_BC_TEST454 || window.RICO_BC_TEST453 || typeof TilePaletteDisplay === 'undefined' ||
      typeof TilePalette === 'undefined' || typeof GridView2d === 'undefined' ||
      typeof TileSet === 'undefined') return;
  var ID = 'rico-bc-group', enabled = false, row = 0, col = 0;
  var names = ['Top fill', 'Bottom fill', 'Left fill', 'Right fill',
               'Horizontal lines', 'Vertical lines', 'Weighted shades', 'Corners and edges'];
  // C64 screen codes, verified against charsets/petscii.png. Repetitions intentional.
  var defaults = [
    [32,99,119,120,226,249,239,228,160],
    [32,100,111,121,98,248,247,227,160],
    [32,101,117,97,246,231,160],
    [32,103,118,225,245,229,160],
    [99,69,68,64,70,82,100],
    [101,84,71,66,72,89,103],
    [32,46,39,34,104,102,230,232,160],
    [108,123,124,126,109,125,112,110,160]
  ];
  var rows = defaults.map(function(r){return r.slice();});
  var storageKey = 'rico.bc.group.test453.v1';
  function validate(data) {
    if (!Array.isArray(data) || data.length !== 8 || !data.every(function(r){
      return Array.isArray(r) && r.length >= 1 && r.length <= 16 && r.every(function(n){return Number.isInteger(n)&&n>=0&&n<256;});
    })) throw Error('Use 8 rows, 1–16 decimal screen codes per row (0–255).');
    return data.map(function(r){return r.slice();});
  }
  try { var stored=localStorage.getItem(storageKey); if(stored) rows=validate(JSON.parse(stored)); } catch(e) {}
  function editor(){return typeof g_app!=='undefined' && g_app && g_app.textModeEditor;}
  function supported(ed,ts){
    try { return !!(ed && ts && ts.getTileWidth()===8 && ts.getTileHeight()===8 && ts.getTileCount()===256 && ts.type!=='vector' && ed.graphic.getType()!=='sprite' && /^(textmode|c64standard)$/.test(ed.getScreenMode())); } catch(e){return false;}
  }
  function tileSet(ed){return ed && ed.tileSetManager && ed.tileSetManager.getCurrentTileSet();}
  function palettes(ed){return ed&&ed.tools&&ed.tools.drawTools?[ed.tools.drawTools.tilePalette,ed.sideTilePalette].filter(Boolean):[];}
  function active(ed){return !!(ed && ed.sideTilePalette && ed.sideTilePalette.tilePaletteDisplay && ed.sideTilePalette.tilePaletteDisplay.charPaletteMapType===ID);}
  function map(){var width=Math.max.apply(null,rows.map(function(r){return r.length;}));return rows.map(function(r){var a=r.slice();while(a.length<width)a.push(false);return a;});}
  function setEnabled(v){if(v)colorSet(false);enabled=!!v;var b=document.getElementById('ricoBCMode453');if(b)b.checked=enabled;}
  function status(){var el=document.getElementById('ricoBCWrap453'), ed=editor();if(el){el.title=enabled?(supported(ed,tileSet(ed))?'Wheel selects characters; zoom disabled — '+names[row]+' '+(col+1)+'/'+rows[row].length:'Zoom disabled — BC character selection requires 8x8, 256-character standard text mode'):'Mouse wheel zooms normally';}}
  function current(ed){var t=ed.currentTile.getTiles();return t&&t[0]&&t[0][0];}
  function locate(code){if(rows[row]&&rows[row][col]===code)return true;for(var y=0;y<rows.length;y++){var x=rows[y].indexOf(code);if(x!==-1){row=y;col=x;return true;}}return false;}
  function sync(ed){
    palettes(ed).forEach(function(p){var d=p.tilePaletteDisplay;if(d.charPaletteMapType!==ID)return;
      d.selectedCharacters=[rows[row][col]];d.selectedCharactersGrid=[[rows[row][col]]];
      d.selectedGridCells=[{x:col,y:row,selectedGridX:0,selectedGridY:0}];
      if(p.setCharacterInfoToCurrent)p.setCharacterInfoToCurrent();d.draw();});status();
  }
  function select(ed){ed.currentTile.setCharacters([[rows[row][col]]]);if(ed.grid && ed.grid.setCursorCharacter)ed.grid.setCursorCharacter(rows[row][col]);sync(ed);}
  var sort=TileSet.prototype.getSortMethods;
  TileSet.prototype.getSortMethods=function(){var a=sort.apply(this,arguments);if(!Array.isArray(a)||!supported(this.editor,this))return a;return a.some(function(m){return m.id===ID;})?a:a.concat([{id:ID,name:'BC GROUP'}]);};
  var dp=TilePaletteDisplay.prototype, oldMap=dp.setCharPaletteMapType, oldDraw=dp.drawTilePalette, oldDown=dp.mouseDown;
  dp.setCharPaletteMapType=function(type){if(type!==ID)return oldMap.apply(this,arguments);if(!supported(this.editor,tileSet(this.editor)))return oldMap.call(this,'columns');this.scrollX=0;this.scrollY=0;return this.setCharPaletteMap(map(),ID);};
  // Reuse native custom layout renderer, but never write to its saved map.
  dp.drawTilePalette=function(){if(this.charPaletteMapType!==ID)return oldDraw.apply(this,arguments);this.charPaletteMapType='custom';try{return oldDraw.apply(this,arguments);}finally{this.charPaletteMapType=ID;}};
  dp.mouseDown=function(e){var hit=false;if(this.charPaletteMapType===ID&&this.mode==='grid'&&e.button===0&&this.canvas){var box=this.canvas.getBoundingClientRect();var x=e.clientX-box.left,y=e.clientY-box.top;if(x<this.width-this.vScrollBarWidth&&y<this.height-this.hScrollBarHeight)hit=this.gridMapGetMapPosition(x+this.scrollX,y+this.scrollY);}
    var result=oldDown.apply(this,arguments);if(hit&&rows[hit.mapY]&&Number.isInteger(rows[hit.mapY][hit.mapX])){row=hit.mapY;col=hit.mapX;sync(this.editor);}return result;};
  var pp=TilePalette.prototype, oldSelect=pp.selectTilePaletteMapType, oldSet=pp.setCharPaletteMapType;
  pp.setCharPaletteMapType=function(type){var r=oldSet.apply(this,arguments);status();return r;};
  pp.selectTilePaletteMapType=function(type){if(type!==ID){return oldSelect.apply(this,arguments);}var ed=this.editor;if(!supported(ed,tileSet(ed))||!ed.currentTile||!ed.sideTilePalette)return;palettes(ed).forEach(function(p){p.setCharPaletteMapType(ID);});if(!locate(current(ed))) {row=0;col=0;select(ed);}else sync(ed);status();};
  // Native GridView2d wheel handler: ON and OFF are mutually exclusive.
  // The original zoom handler is never invoked while BC MODE is enabled.
  var wheel=GridView2d.prototype.mouseWheel;
  GridView2d.prototype.mouseWheel=function(e){
    if(!enabled)return wheel.apply(this,arguments);
    e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
    var ed=this.editor;
    if(!supported(ed,tileSet(ed))||!ed.sideTilePalette||!ed.currentTile)return;
    if(!active(ed))ed.sideTilePalette.selectTilePaletteMapType(ID);
    if(!active(ed))return;
    var dy=typeof e.deltaY==='number'?e.deltaY:-(e.wheelDelta||0);
    if(!dy)return;
    locate(current(ed));col=(col+(dy>0?1:-1)+rows[row].length)%rows[row].length;select(ed);
  };
  // The checkbox is part of the native cached toolbar HTML. Never insert or hide it at runtime.
  function refreshUI(){
    var check=document.getElementById('ricoBCMode453');
    if(check)check.checked=enabled;
    status();
  }
  function activateIfReady(ed){
    if(enabled&&window.RICO_TEST468_TELETEXT&&window.RICO_TEST468_TELETEXT.isTeletext(tileSet(ed)))setEnabled(false);
    if(enabled&&supported(ed,tileSet(ed))&&ed.currentTile&&ed.sideTilePalette&&ed.sideTilePalette.tilePaletteDisplay&&palettes(ed).length===2&&!active(ed)){
      ed.sideTilePalette.selectTilePaletteMapType(ID);
    }
    refreshUI();
  }
  // Native toolbar lifecycle: synchronise the state when its HTML is loaded.
  var nativeInit=DrawTools.prototype.initToolSettingEvents;
  DrawTools.prototype.initToolSettingEvents=function(){
    var r=nativeInit.apply(this,arguments);refreshUI();return r;
  };
  // A single delegated listener works for the first toolbar and any native reconstruction.
  document.addEventListener('change',function(e){
    if(!e.target||e.target.id!=='ricoBCMode453')return;
    setEnabled(e.target.checked);
    activateIfReady(editor());
  });
  // Native palette refresh (New / Open / layer and tileset changes), no polling.
  var nativeUpdate=TileSetManager.prototype.updateSortMethods;
  TileSetManager.prototype.updateSortMethods=function(){
    var r=nativeUpdate.apply(this,arguments);
    activateIfReady(this.editor);
    return r;
  };
  window.RICO_BC_TEST456=window.RICO_BC_TEST454=window.RICO_BC_TEST453={getRows:function(){return rows.map(function(r){return r.slice();});},getPosition:function(){return {row:row,col:col,enabled:enabled};},refresh:refreshUI};
  // TEST458 — native COLOR MODE; cell-only recoloring, independent of the pencil state.
  var colorMode=false, colorIndex=0, stroke=null, passView=null;
  var colorNames=['Black','White','Red','Cyan','Purple','Green','Blue','Yellow','Orange','Brown','Light red','Dark gray','Gray','Light green','Light blue','Light gray'];
  var teletextNames=['Black','Blue','Green','Cyan','Red','Magenta','Yellow','White'];
  function colorCount(ed){
    var p=ed&&ed.colorPaletteManager&&ed.colorPaletteManager.getCurrentColorPalette();
    if(!p||typeof p.getColorCount!=='function')return 0;
    var n=p.getColorCount(),tt=window.RICO_TEST468_TELETEXT;
    return n===16||(n===8&&tt&&tt.isTeletext(tileSet(ed))&&tt.isPalette(p))?n:0;
  }
  function colorLayer(ed){
    if(!ed||!ed.layers||!ed.graphic||ed.graphic.getType()==='sprite')return null;
    var l=ed.layers.getSelectedLayerObject();
    if(!l||l.getType()!=='grid'||l.getColorPerMode()!=='cell'||l.getBlockModeEnabled()||! /^(textmode|c64standard)$/.test(l.getScreenMode()))return null;
    if(!colorCount(ed))return null;
    return l;
  }
  function colorUI(){
    var ed=editor(),c=document.getElementById('ricoColorMode458'),s=document.getElementById('ricoColorIndex458'),w=document.getElementById('ricoColorWrap458');
    var count=colorCount(ed), names=count===8?teletextNames:colorNames;
    if(count&&colorIndex>=count)colorIndex=0;
    if(c)c.checked=colorMode;
    if(w)w.title=colorMode?'Wheel: color 0–'+(count-1)+'; left: foreground; right: background; select another character to exit':'COLOR MODE — '+(count===8?'8-color Teletext':'16-color Text Mode')+', per-cell recoloring';
    if(!s)return;
    s.textContent=colorMode?String(colorIndex):'--';
    var p=ed&&ed.colorPaletteManager&&ed.colorPaletteManager.getCurrentColorPalette();
    var hex=colorMode&&p&&p.getHexString? p.getHexString(colorIndex):null;
    s.style.backgroundColor=hex?'#'+hex:'transparent';
    var rgb=hex?parseInt(hex,16):0;
    s.style.color=hex?(((rgb>>16)*299+((rgb>>8)&255)*587+(rgb&255)*114)>128000?'#000':'#fff'):'';
    s.title=colorMode?colorIndex+' — '+names[colorIndex]:'COLOR MODE inactive';
  }
  function colorFinish(){
    var h=stroke;stroke=null;
    if(h)h.ed.history.endEntry();
  }
  function colorSet(v){
    var ed=editor();
    if(v&&!colorLayer(ed)){
      colorMode=false;colorFinish();colorUI();
      if(window.alert)window.alert('COLOR MODE requires a C64 or Teletext Text Mode grid with Color Per Cell and Block Mode off.');
      return;
    }
    if(!v){colorFinish();colorMode=false;colorUI();return;}
    if(colorMode){colorUI();return;}
    setEnabled(false);status(); // BC MODE and COLOR MODE are mutually exclusive.
    var tools=ed.tools.drawTools;
    if(tools.tool!=='pen')tools.setDrawTool('pen');
    var c=Number(ed.currentTile.color);colorIndex=Number.isInteger(c)&&c>=0&&c<colorCount(ed)?c:0;
    colorMode=true;
    if(ed.grid&&ed.grid.grid2d)ed.grid.grid2d.setCursorEnabled(false);
    colorUI();
  }
  var colorNativeInit=DrawTools.prototype.initToolSettingEvents;
  DrawTools.prototype.initToolSettingEvents=function(){var r=colorNativeInit.apply(this,arguments);colorUI();return r;};
  var colorNativeTool=DrawTools.prototype.setDrawTool;
  DrawTools.prototype.setDrawTool=function(tool){if(colorMode&&tool!=='pen')colorSet(false);return colorNativeTool.apply(this,arguments);};
  var colorNativeTiles=CurrentTile.prototype.setTiles;
  CurrentTile.prototype.setTiles=function(){
    var before=colorMode?JSON.stringify(this.characters):null;
    var r=colorNativeTiles.apply(this,arguments);
    if(colorMode&&before!==JSON.stringify(this.characters))colorSet(false);
    return r;
  };
  document.addEventListener('change',function(e){if(e.target&&e.target.id==='ricoColorMode458')colorSet(e.target.checked);});
  var vp=GridView2d.prototype,colorWheel=vp.mouseWheel,colorDown=vp.mouseDown,colorMove=vp.mouseMove,colorUp=vp.mouseUp,colorMenu=vp.contextMenu,colorLeave=vp.mouseLeave;
  function consume(e){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}
  function hit(v,e){
    var r=v.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(x<0||y<0||x>=v.width-v.vScrollBarWidth||y>=v.height-v.hScrollBarHeight)return null;
    return {x:x,y:y,cell:v.xyToCell(x,y)};
  }
  function sameContext(h){return colorMode&&colorLayer(h.ed)===h.layer&&h.ed.graphic.getCurrentFrame()===h.frame;}
  function paintCell(h,x,y){
    if(x<0||y<0||x>=h.layer.getGridWidth()||y>=h.layer.getGridHeight())return false;
    var c=h.layer.getCell({x:x,y:y,frame:h.frame});if(!c||!Number.isInteger(c.t))return false;
    if((h.button===0?c.fc:c.bc)===colorIndex)return false;
    // Supply the original tile and all orientation fields: setCell's defaults come from the brush.
    h.layer.setCell({x:x,y:y,z:0,frame:h.frame,t:c.t,fc:h.button===0?colorIndex:c.fc,bc:h.button===2?colorIndex:c.bc,fh:c.fh===undefined?0:c.fh,fv:c.fv===undefined?0:c.fv,rx:c.rx===undefined?0:c.rx,ry:c.ry===undefined?0:c.ry,rz:c.rz===undefined?0:c.rz});
    return true;
  }
  // TEST459: use the native movable mirror axes, but recolor each target's own glyph.
  // Never use Grid2d.setMirrorCells here: it copies/transforms the source glyph.
  function paintMirrored(h,x,y){
    var strict=window.RICO_TEST490_STRICT;
    if(strict&&strict.enabled(h.ed)){
      var r=strict.transact(h.ed,function(){return paintMirroredUnchecked(h,x,y,true);});return r.ok&&r.value;
    }
    return paintMirroredUnchecked(h,x,y,false);
  }
  function paintMirroredUnchecked(h,x,y,paired){
    var tools=h.ed.tools.drawTools;
    var xs=[x],ys=[y];
    if(tools.mirrorH&&Number.isFinite(tools.mirrorHX)){
      var mx=2*tools.mirrorHX-x-1;
      if(Number.isInteger(mx)&&mx!==x&&mx>=0&&mx<h.layer.getGridWidth())xs.push(mx);
    }
    if(tools.mirrorV&&Number.isFinite(tools.mirrorVY)){
      var my=2*tools.mirrorVY-y-1;
      if(Number.isInteger(my)&&my!==y&&my>=0&&my<h.layer.getGridHeight())ys.push(my);
    }
    var changed=false;
    for(var j=0;j<ys.length;j++)for(var i=0;i<xs.length;i++){
      var xx=xs[i],yy=ys[j],c=h.layer.getCell({x:xx,y:yy,frame:h.frame});
      var index=paired&&window.RICO_TEST473_INDEX,half=index&&c&&index.half(h.layer.getTileSet(),c.t);
      changed=paintCell(h,xx,yy)||changed;
      if(half)changed=paintCell(h,xx,yy+(half.isBottom?-1:1))||changed;
    }
    return changed;
  }
  function paint(v,p){
    var h=stroke;if(!h||h.view!==v)return;
    if(!sameContext(h)){colorFinish();return;}
    if(!p||!p.cell||!Number.isInteger(p.cell.x)||!Number.isInteger(p.cell.y)||p.cell.x<0||p.cell.y<0||p.cell.x>=h.layer.getGridWidth()||p.cell.y>=h.layer.getGridHeight()){h.last=null;return;}
    var x=p.cell.x,y=p.cell.y,changed=false,last=h.last;
    // Interpolate static strokes; never connect across the moving-map wrap seam.
    if(last&&!v.__rico440Pointer){
      var x0=last.x,y0=last.y,dx=Math.abs(x-x0),dy=-Math.abs(y-y0),sx=x0<x?1:-1,sy=y0<y?1:-1,err=dx+dy;
      while(true){changed=paintMirrored(h,x0,y0)||changed;if(x0===x&&y0===y)break;var e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}}
    }else changed=paintMirrored(h,x,y);
    h.last={x:x,y:y};
    if(changed)v.draw();
  }
  vp.mouseWheel=function(e){
    if(!colorMode)return colorWheel.apply(this,arguments);
    consume(e);if(!colorLayer(this.editor)){colorSet(false);return;}
    var dy=typeof e.deltaY==='number'?e.deltaY:-(e.wheelDelta||0);
    var count=colorCount(this.editor);
    if(dy&&count){colorIndex=(colorIndex+(dy>0?1:count-1))%count;colorUI();}
  };
  vp.mouseDown=function(e){
    if(!colorMode)return colorDown.apply(this,arguments);
    if(!colorLayer(this.editor)){colorSet(false);return colorDown.apply(this,arguments);}
    if(e.button===1||(e.button===0&&(e.ctrlKey||e.metaKey))){passView=this;return colorDown.apply(this,arguments);}
    var p=hit(this,e);
    if(!p){if(e.button===2){consume(e);return;}passView=this;return colorDown.apply(this,arguments);}
    if(e.button!==0&&e.button!==2)return;
    consume(e);colorFinish();
    var ed=this.editor,l=colorLayer(ed);
    this.buttons=0;this.leftMouseUp=true;this.mouseIsDown=false;
    ed.grid.grid2d.setCursorEnabled(false);
    stroke={view:this,ed:ed,layer:l,frame:ed.graphic.getCurrentFrame(),button:e.button,last:null};
    ed.history.startEntry(e.button===0?'Colorize foreground':'Colorize background');paint(this,p);
  };
  vp.mouseMove=function(e){
    if(passView===this||!colorMode)return colorMove.apply(this,arguments);
    if(!stroke||stroke.view!==this){this.editor.grid.grid2d.setCursorEnabled(false);return;}
    if(typeof e.buttons==='number'&&!(e.buttons&(stroke.button===0?1:2))){colorFinish();return;}
    consume(e);paint(this,hit(this,e));
  };
  vp.mouseUp=function(e){
    if(passView===this){passView=null;return colorUp.apply(this,arguments);}
    if(!colorMode&&!stroke&&!e.__ricoColorRelease458)return colorUp.apply(this,arguments);
    colorFinish();this.buttons=0;this.leftMouseUp=true;this.mouseIsDown=false;consume(e);
  };
  vp.contextMenu=function(e){if(colorMode){consume(e);return;}return colorMenu.apply(this,arguments);};
  vp.mouseLeave=function(){if(stroke&&stroke.view===this)stroke.last=null;return colorLeave.apply(this,arguments);};
  window.addEventListener('mouseup',function(e){if(stroke){e.__ricoColorRelease458=true;colorFinish();}if(passView&&!UI.getMouseIsCaptured())passView=null;},true);
  window.addEventListener('blur',function(){colorFinish();});
  window.RICO_COLOR_MODE={getState:function(){return {enabled:colorMode,index:colorIndex};},setEnabled:colorSet,refreshPalette:function(){colorFinish();if(colorMode&&!colorLayer(editor()))colorMode=false;colorUI();}};
  console.info('[TEST459] Native COLOR MODE — foreground/background and movable mirror axes');

  console.info('[TEST456] BC GROUP / BC MODE — native toolbar');
})();
