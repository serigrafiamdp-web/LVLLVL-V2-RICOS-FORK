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
  function setEnabled(v){enabled=!!v;var b=document.getElementById('ricoBCMode453');if(b)b.checked=enabled;}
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
  console.info('[TEST456] BC GROUP / BC MODE — native toolbar');
})();
