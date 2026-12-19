/* TEST474 — both Teletext heights visible in one index, with optional filters.
 * Keep the ROM codes for ordinary characters; synthetic halves are internal
 * tiles, not Teletext wire codes. Export resolves them back to their source. */
(function(root){
  'use strict';
  var tt=root.RICO_TEST468_TELETEXT;
  if(!tt||typeof TileSet==='undefined'||root.RICO_TEST473_INDEX)return;
  var ALL='rico-tt-all',NORMAL='rico-tt-normal',DOUBLE='rico-tt-double',KEY='ricoTeletextDouble473';
  var ids=[];
  for(var i=32;i<128;i++)ids.push(i);
  for(var i=161;i<192;i++)ids.push(i);
  for(var i=224;i<256;i++)ids.push(i);
  var set=TileSet.prototype;
  function active(ts){return tt.isTeletext(ts)&&ts.getTileCount()>=256;}
  function editorSet(ed){return ed&&ed.tileSetManager&&ed.tileSetManager.getCurrentTileSet();}
  function record(ts){return ts&&ts.docRecord&&ts.docRecord.data;}
  function mapping(ts){
    var d=record(ts),m=d&&d[KEY];
    if(!m||!Number.isInteger(m.start)||m.start<256||m.start+ids.length*2>ts.getTileCount())return null;
    return m;
  }
  function half(ts,id){
    if(!active(ts))return null;
    var m=mapping(ts),n=m?id-m.start:-1;
    if(!Number.isInteger(n)||n<0||n>=ids.length*2)return null;
    var j=Math.floor(n/2);
    return {source:ids[j],top:m.start+j*2,bottom:m.start+j*2+1,isBottom:!!(n%2)};
  }
  function stretched(bits,bottom){
    var data=[];
    for(var y=0;y<20;y++)for(var x=0;x<12;x++)data.push(bits[(Math.floor(y/2)+(bottom?10:0))*12+x]?1:0);
    return data;
  }
  function ensure(ts){
    var m=mapping(ts);
    if(m)return m;
    if(!active(ts)||!record(ts))return null;
    var start=ts.getTileCount(),d=record(ts);
    // Register after the native count is changed but before any UI repaint.
    ts.setTileCount(start+ids.length*2);
    m=d[KEY]={version:1,start:start};
    ids.forEach(function(source,i){
      var original=ts.tileData[source],props=original.props||{};
      for(var part=0;part<2;part++){
        var id=start+i*2+part,tile=ts.tileData[id];
        tile.data=[stretched(original.data[0],part===1)];
        if(props.animated==='blink'){
          tile.props.animated='blink';tile.props.ticksPerFrame=props.ticksPerFrame||1;tile.props.frameCount=1;
        }
        ts.updateCharacterCurrentData(id);
      }
    });
    ts.modified();
    return m;
  }
  function makeMap(ts,mode,cols){
    if(mode===ALL)return makeMap(ts,NORMAL,cols).concat(makeMap(ts,DOUBLE,cols));
    var rows=[],m=mode===DOUBLE?ensure(ts):null;
    if(mode===DOUBLE&&!m)return [];
    cols=Math.max(1,Math.min(16,cols||16));
    for(var n=0;n<ids.length;n+=cols){
      var a=[],b=[];
      for(var j=0;j<cols;j++){
        if(n+j>=ids.length){a.push(false);b.push(false);}
        else if(m){a.push(m.start+2*(n+j));b.push(m.start+2*(n+j)+1);}
        else a.push(ids[n+j]);
      }
      rows.push(a);if(m)rows.push(b);
    }
    return rows;
  }
  function clear(ts){var d=record(ts);if(d)delete d[KEY];}
  function after(p,name,cb){var old=p[name];if(typeof old!=='function')return;p[name]=function(){var r=old.apply(this,arguments);cb.call(this,arguments);return r;};}
  var oldSort=set.getSortMethods;
  set.getSortMethods=function(){
    if(active(this))return [{id:ALL,name:'Teletext - All Heights'},{id:NORMAL,name:'Normal Height'},{id:DOUBLE,name:'Double Height'}];
    return oldSort.apply(this,arguments);
  };
  after(set,'readImageData',function(a){if(a[0]&&!a[0].dstImageData)clear(this);});
  after(set,'readJsonDataV1',function(a){
    var p=a[0];if(!p||p.dstImageData||!p.jsonData)return;
    clear(this);if(p.jsonData[KEY]&&record(this))record(this)[KEY]=Object.assign({},p.jsonData[KEY]);
    if(!mapping(this))clear(this);
  });
  after(set,'copyTileSet',function(a){
    clear(this);var m=mapping(a[0]);if(m&&record(this))record(this)[KEY]=Object.assign({},m);
  });
  var oldJSON=set.getJSON;
  set.getJSON=function(){var result=oldJSON.apply(this,arguments),m=mapping(this);if(active(this)&&m)result[KEY]=Object.assign({},m);return result;};
  function isView(v){return v===ALL||v===NORMAL||v===DOUBLE;}
  function modeFor(ts,v){return isView(v)?v:(isView(ts._ricoTTView)?ts._ricoTTView:ALL);}
  function applyMap(display,ts,view){
    var cols=display.columnWidthMax===false||!display.columnWidthMax?16:Math.min(16,display.columnWidthMax);
    display.charPaletteMap=makeMap(ts,view,cols);
    display.charPaletteMapType=view;
    display._ricoTTSet=ts;display._ricoTTCols=cols;
    display.page=0;display.scrollX=0;display.scrollY=0;
    display.selectedGridCells=[];display.highlightCharacter=false;display.highlightGridX=false;display.highlightGridY=false;
  }
  if(typeof TilePaletteDisplay!=='undefined'){
    var dp=TilePaletteDisplay.prototype,oldMap=dp.setCharPaletteMapType,oldDraw=dp.drawTilePalette,oldSize=dp.checkCanvasSize;
    dp.setCharPaletteMapType=function(v){
      var ts=editorSet(this.editor);
      if(active(ts)){
        var view=modeFor(ts,v);ts._ricoTTView=view;
        applyMap(this,ts,view);this.draw({redrawTiles:true});return;
      }
      this._ricoTTSet=null;return oldMap.call(this,isView(v)?'columns':v);
    };
    dp.drawTilePalette=function(){
      var ts=editorSet(this.editor);
      if(active(ts)){
        var view=modeFor(ts,this.charPaletteMapType);
        var cols=this.columnWidthMax===false||!this.columnWidthMax?16:Math.min(16,this.columnWidthMax);
        if(!isView(this.charPaletteMapType)||this._ricoTTSet!==ts||this._ricoTTCols!==cols||(view!==NORMAL&&!mapping(ts)))applyMap(this,ts,view);
        this._ricoTTDrawing=true;
        // Native custom rendering already tracks hitboxes, selected cells and scroll.
        this.charPaletteMapType='custom';
        try{return oldDraw.apply(this,arguments);}finally{this.charPaletteMapType=view;this._ricoTTDrawing=false;}
      }
      if(isView(this.charPaletteMapType)){this._ricoTTSet=null;this.charPaletteMapType=false;return oldMap.call(this,'columns');}
      return oldDraw.apply(this,arguments);
    };
    dp.checkCanvasSize=function(){
      if(this._ricoTTDrawing&&this.charPaletteMap.length){this.columns=1;this.columnWidth=this.charPaletteMap[0].length;this.columnHeight=this.charPaletteMap.length;}
      return oldSize.apply(this,arguments);
    };
    var down=dp.mouseDown;
    dp.mouseDown=function(e){
      var ts=editorSet(this.editor);
      if(active(ts)&&(this.charPaletteMapType===DOUBLE||this.charPaletteMapType===ALL)&&this.mode==='grid'&&(!e.button||e.button===0)&&this.canvas){
        var origin=$('#'+this.canvas.id).offset(),x=e.pageX-origin.left,y=e.pageY-origin.top;
        if(x>=0&&y>=0&&x<=this.width-this.vScrollBarWidth&&y<=this.height-this.hScrollBarHeight){
          var h=half(ts,this.tilePaletteXYToTile(x+this.scrollX,y+this.scrollY));
          if(h){
            var brush=[[h.top],[h.bottom]];
            this.mouseDownX=this.mouseDownY=this.mouseDownOnCharacter=false;
            this.selectedGridCells=[];this.setSelectedGrid(brush);
            if(this.selectedGridChanged)this.selectedGridChanged(brush);
            if(this.editor.setSelectedTiles)this.editor.setSelectedTiles(brush);
            this.draw();return;
          }
        }
      }
      return down.apply(this,arguments);
    };
  }
  if(typeof TilePalette!=='undefined'){
    var pp=TilePalette.prototype,oldPP=pp.setCharPaletteMapType,oldSelect=pp.selectTilePaletteMapType,oldCount=pp.updateTileCountHTML;
    pp.setCharPaletteMapType=function(v){
      var ts=editorSet(this.editor);
      if(active(ts)){
        var mode=modeFor(ts,v);
        oldPP.call(this,mode);this.updateTileCountHTML();return;
      }
      return oldPP.call(this,isView(v)?'columns':v);
    };
    pp.selectTilePaletteMapType=function(v){
      var ts=editorSet(this.editor);
      if(!active(ts)||!isView(v))return oldSelect.apply(this,arguments);
      var ed=this.editor,ct=ed.currentTile,old=ct.getCharacters(),id=old&&old[0]&&old[0][0],h=half(ts,id);
      ts._ricoTTView=v;
      oldSelect.call(this,v);
      // All Heights is only a filter; preserve the current complete brush.
      if(v===ALL)return;
      // Single-height filters also convert the current one-glyph brush.
      var source=h?h.source:(ids.indexOf(id)>=0?id:32);
      if(v===DOUBLE){var m=ensure(ts),j=ids.indexOf(source),top=m.start+j*2;ed.setSelectedTiles([[top],[top+1]]);}
      else ed.setSelectedTiles([[source]]);
    };
    pp.updateTileCountHTML=function(){
      var ts=editorSet(this.editor);
      if(active(ts)){
        var mode=this.tilePaletteDisplay&&this.tilePaletteDisplay.charPaletteMapType;
        $('#'+this.prefix+'tilePaletteTileCount').html(mode===ALL?ids.length*2:ids.length);
        // The visual index is canonical; editing the count/rearranging raw source codes is not useful here.
        $('#'+this.prefix+'sortTilePalette, #'+this.prefix+'tilePaletteTileCountDec, #'+this.prefix+'tilePaletteTileCountInc').hide();
        return;
      }
      $('#'+this.prefix+'sortTilePalette, #'+this.prefix+'tilePaletteTileCountDec, #'+this.prefix+'tilePaletteTileCountInc').show();return oldCount.apply(this,arguments);
    };
    var oldCountChange=pp.tileCountChange;
    pp.tileCountChange=function(){if(!active(editorSet(this.editor)))return oldCountChange.apply(this,arguments);};
  }
  // Eyedropper, double-click and mobile chooser must not leave a half-character brush.
  function complete(ed,v){
    if(v&&v.length===1&&v[0].length===1){
      var h=half(editorSet(ed),v[0][0]);if(h)return [[h.top],[h.bottom]];
    }
    return v;
  }
  if(typeof CurrentTile!=='undefined'){
    var nativeTiles=CurrentTile.prototype.setTiles;
    CurrentTile.prototype.setTiles=function(v){
      v=complete(this.editor,v);
      var t=editorSet(this.editor),h=v&&v[0]&&half(t,v[0][0]);
      this._ricoTTBrush=h?h.source:null;
      return nativeTiles.call(this,v);
    };
  }
  if(typeof TextModeEditor!=='undefined'){
    var select=TextModeEditor.prototype.setSelectedTiles;
    TextModeEditor.prototype.setSelectedTiles=function(v){return select.call(this,complete(this,v));};
  }
  if(typeof TileSetManager!=='undefined'){
    var update=TileSetManager.prototype.tileSetUpdated;
    TileSetManager.prototype.tileSetUpdated=function(){
      var ts=this.currentTileSet,ct=this.editor.currentTile;
      if(ts&&ct&&ct._ricoTTBrush!=null&&ct.characters&&ct.characters[0]&&!half(ts,ct.characters[0][0])){
        var replacement=active(ts)?ct._ricoTTBrush:ts.getBlankTile();
        ct.setTiles([[replacement===false?0:replacement]]);
      }
      return update.apply(this,arguments);
    };
  }
  root.RICO_TEST473_INDEX={version:474,ids:ids.slice(),all:ALL,normal:NORMAL,double:DOUBLE,active:active,ensure:ensure,half:half,stretched:stretched,makeMap:makeMap};
  console.info('[TEST474] Teletext all heights: 159 normal + 159 double-height glyphs.');
})(typeof window!=='undefined'?window:globalThis);
