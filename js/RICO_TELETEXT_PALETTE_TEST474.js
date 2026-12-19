/* TEST474 — Automatic Teletext palette and black initial backgrounds.
 * RGB order is sampled from the bundled palettes/teletext.png (64x8).
 * Keep layer cell indices intact, including when returning to the original palette.
 */
(function () {
  'use strict';
  if (window.RICO_TEST468_TELETEXT || typeof TileSet === 'undefined' ||
      typeof Layers === 'undefined' || typeof ColorPaletteManager === 'undefined') return;
  var TT = [0xff000000,0xff0000ff,0xff00ff00,0xff00ffff,0xffff0000,0xffff00ff,0xffffff00,0xffffffff];
  var C64 = [0xff000000,0xffffffff,0xff813338,0xff75cec8,0xff8e3c97,0xff56ac4d,0xff2e2c9b,0xffedf171,
    0xff8e5029,0xff553800,0xffc46c71,0xff4a4a4a,0xff7b7b7b,0xffa9ff9f,0xff706deb,0xffb2b2b2];
  var marker = 'ricoTeletextPreset468', saved = 'ricoPreviousPalette468', auto = 'ricoTeletextAuto468';
  var busy = false, selecting = 0, state = { version:474, switches:0, last:'READY' };

  function isTeletext(ts) {
    if (!ts || ts.getTileWidth() !== 12 || ts.getTileHeight() !== 20 || ts.type === 'vector') return false;
    var d = ts.docRecord && ts.docRecord.data;
    if (d && typeof d[marker] === 'boolean') return d[marker];
    if (typeof ts[marker] === 'boolean') return ts[marker];
    return ts.preset === 'teletext_12x20' || /^(teletext|teletext_12x20)$/i.test(ts.label || '') ||
      /^(teletext|teletext_12x20)(?:_\d+)?$/i.test(ts.docRecord && ts.docRecord.name || '');
  }
  function mark(ts, value) {
    ts[marker] = !!value;
    if (ts.docRecord && ts.docRecord.data) ts.docRecord.data[marker] = !!value;
  }
  function isTTPalette(p) {
    return !!(p && p.getColorCount() === TT.length && TT.every(function(v,i){
      return p.getHex(i) === (v & 0xffffff);
    }));
  }
  function findPalette(mgr, colors, name, rows) {
    var doc = g_app.doc;
    var records = doc.dir('/color palettes') || [];
    for (var i=0; i<records.length; i++) {
      var r=records[i], c=r.data && r.data.colors;
      if (Array.isArray(c) && c.length===colors.length &&
          colors.every(function(v,j){return (c[j] & 0xffffff)===(v & 0xffffff);})) {
        return mgr.getColorPalette(r.id);
      }
    }
    var id=mgr.createColorPalette({name:name});
    var record=doc.getDocRecordById(id,'/color palettes');
    // Seed a NEW native record. Never call setColors() on the old palette:
    // that method remaps every cell in every layer by closest RGB.
    record.data.colors=colors.slice();
    record.data.colorsAcross=8;
    record.data.colorsDown=rows;
    var p=mgr.getColorPalette(id);
    if (rows===1) p.setColorPaletteMap('Default Layout',[[0,1,2,3,4,5,6,7]]);
    return p;
  }
  function refresh(ed, paletteChanged) {
    if (window.RICO_TEST80_UI) window.RICO_TEST80_UI.refreshPalette();
    if (paletteChanged && window.RICO_COLOR_MODE && window.RICO_COLOR_MODE.refreshPalette)
      window.RICO_COLOR_MODE.refreshPalette();
  }
  function activate(ed,p,layer) {
    var mgr=ed.colorPaletteManager;
    if (!p || layer.getColorPalette()===p && mgr.getCurrentColorPalette()===p) return;
    layer.setColorPalette(p.getId());
    mgr.setCurrentColorPaletteFromId(p.getId());
    // Native panel sorting can remember a map ID from a different palette.
    p.setSortOrderMethod('default');
    mgr.colorPaletteUpdated();
    mgr.updateColorPaletteMenu();
    ed.syncColorPickers(); // includes redraw, cell FG/BG, border, background and picker state
    ed.modified();
    state.switches++;
    refresh(ed,true);
  }
  // Initialize only when entering Teletext, never on every grid refresh or
  // when reopening authored Teletext data. Explicit cell backgrounds stay intact.
  var oldFrameBG='ricoPreviousFrameBG474',oldDefaultBG='_ricoPreviousDefaultBG474',oldBrushBG='_ricoPreviousBrushBG474';
  function blackPalette(p) {
    if(isTTPalette(p)){p.defaultBackgroundColor=0;p.defaultBorderColor=0;}
  }
  function rememberBrush(ed) {
    if(typeof ed.currentTile.getBGColor==='function'&&!ed[oldBrushBG])
      ed[oldBrushBG]={value:ed.currentTile.getBGColor()};
  }
  function seedBlack(ed,layer) {
    if(typeof layer.setBackgroundColor==='function'){
      var index=ed.graphic.getCurrentFrame(),frame=layer.frames&&layer.frames[index];
      if(frame&&!frame[oldFrameBG])frame[oldFrameBG]={
        had:Object.prototype.hasOwnProperty.call(frame,'bgColor'),value:frame.bgColor
      };
      if(!layer[oldDefaultBG])layer[oldDefaultBG]={value:layer.defaultBackgroundColor};
      layer.defaultBackgroundColor=0;
      if(index!==false&&Number.isInteger(index))layer.setBackgroundColor(0,index);
    }
    // Per-cell background is available in native Text Mode, not C64 Standard.
    if(ed.getScreenMode&&ed.getScreenMode()==='textmode'&&typeof ed.currentTile.setBGColor==='function')
      ed.currentTile.setBGColor(0,{force:true,update:false});
    ed.syncColorPickers();
  }
  function restoreScreen(layer) {
    var frames=layer.frames||[];
    for(var i=0;i<frames.length;i++){
      var frame=frames[i],prior=frame&&frame[oldFrameBG];
      if(!prior)continue;
      if(prior.had)frame.bgColor=prior.value;else delete frame.bgColor;
      delete frame[oldFrameBG];
    }
    if(layer[oldDefaultBG]){layer.defaultBackgroundColor=layer[oldDefaultBG].value;delete layer[oldDefaultBG];}
  }
  function restoreBrush(ed) {
    var b=ed[oldBrushBG];if(!b)return;
    delete ed[oldBrushBG];
    var p=ed.colorPaletteManager.getCurrentColorPalette(),v=b.value;
    if(p&&Number.isInteger(v)&&v>=p.getColorCount())v=ed.colorPaletteManager.noColor;
    if(typeof ed.currentTile.setBGColor==='function')ed.currentTile.setBGColor(v,{force:true,update:false});
  }
  function emptyFrame(ed,layer,ts) {
    var i=ed.graphic.getCurrentFrame(),f=layer.frames&&layer.frames[i];
    if(!f||!Array.isArray(f.data)||typeof ts.getBlankTile!=='function')return false;
    var blank=ts.getBlankTile(),nc=ed.colorPaletteManager.noColor;
    return f.data.every(function(row){return row.every(function(c){
      return c&&c.t===blank&&(c.bc===0||c.bc===-1||c.bc===false||c.bc===nc||typeof c.bc==='undefined');
    });});
  }
  function sync(ed) {
    if (busy || selecting || !ed || !ed.doc || !ed.doc.data || !ed.layers || !ed.tileSetManager ||
        !ed.currentTile || !ed.colorPaletteManager || !g_app.doc || !ed.graphic ||
        ed.graphic.getType() === 'sprite') return;
    var layer=ed.layers.getSelectedLayerObject();
    if (!layer || layer.getType()!=='grid' || !layer.doc || !Array.isArray(ed.doc.data.layers) ||
        ed.doc.data.layers.indexOf(layer.doc)===-1) return;
    var ts=layer.getTileSet();
    if (!ts || ts!==ed.tileSetManager.getCurrentTileSet()) return;
    var mgr=ed.colorPaletteManager, p=layer.getColorPalette();
    if (!p) return;
    busy=true;
    try {
      if (isTeletext(ts)) {
        if (!isTTPalette(p)) {
          // Preserve the user's chosen C64 variant and any custom palette.
          layer.doc[saved]=p.getId();
          layer.doc[auto]=true;
          rememberBrush(ed);
          var teletext=findPalette(mgr,TT,'Teletext',1);
          blackPalette(teletext);
          activate(ed,teletext,layer);
          seedBlack(ed,layer);
        } else {
          var first=!layer.doc[auto]&&!g_app.openingProject&&emptyFrame(ed,layer,ts);
          if(first)rememberBrush(ed);
          layer.doc[auto]=true;
          blackPalette(p);
          if (mgr.getCurrentColorPalette()!==p) activate(ed,p,layer);
          if(first)seedBlack(ed,layer);
        }
        state.last='TELETEXT 8 COLORS';
      } else if (layer.doc[auto]) {
        if (isTTPalette(p)) {
          var id=layer.doc[saved];
          var prior=id!=null && g_app.doc.getDocRecordById(id,'/color palettes') ? mgr.getColorPalette(id) : null;
          if (!prior || isTTPalette(prior)) prior=findPalette(mgr,C64,'c64_colodore',2);
          activate(ed,prior,layer);
        }
        restoreScreen(layer);
        delete layer.doc[saved];
        delete layer.doc[auto];
        ed.modified();
        state.last='ORIGINAL PALETTE RESTORED';
        ed.syncColorPickers();
      }
      if(!isTeletext(ts))restoreBrush(ed);
      refresh(ed,false);
    } finally {busy=false;}
  }
  function after(proto, name, cb) {
    var old=proto[name];
    if (typeof old!=='function') return;
    proto[name]=function(){var result=old.apply(this,arguments);cb.call(this,arguments);return result;};
  }
  var oldPreset=TileSet.prototype.setToPreset;
  TileSet.prototype.setToPreset=function(preset,callback) {
    var ts=this;
    return oldPreset.call(ts,preset,function(){
      mark(ts, /^(?:textmode:)?teletext_12x20$/i.test(preset));
      if (typeof callback==='function') callback.apply(this,arguments);
      sync(ts.editor);
    });
  };
  // The native PNG/JSON import can replace a preset on the same object.
  after(TileSet.prototype,'readImageData',function(args){if(args[0]&&!args[0].dstImageData)mark(this,false);});
  after(TileSet.prototype,'readJsonDataV1',function(args){
    var a=args[0];if(a&&!a.dstImageData&&a.jsonData){
      var j=a.jsonData;
      mark(this,j[marker]===true || (typeof j[marker]==='undefined' && j.width===12 && j.height===20 && /^(teletext|teletext_12x20)(?:_\d+)?$/i.test(j.name||'')));
    }
  });
  after(TileSet.prototype,'copyTileSet',function(args){mark(this,isTeletext(args[0]));});
  var oldJSON=TileSet.prototype.getJSON;
  TileSet.prototype.getJSON=function(){
    var j=oldJSON.apply(this,arguments);
    if (isTeletext(this)) j[marker]=true;
    return j;
  };
  after(TileSetManager.prototype,'tileSetUpdated',function(){sync(this.editor);});
  var oldSelectLayer=Layers.prototype.selectLayer;
  Layers.prototype.selectLayer=function(){
    selecting++;
    var result;
    try {result=oldSelectLayer.apply(this,arguments);}
    finally {selecting--;}
    sync(this.editor);
    return result;
  };
  after(TextModeEditor.prototype,'loadScreen',function(){sync(this);});
  // COLOR MODE and the left-hand swatches read the very same native palette.
  after(ColorPaletteManager.prototype,'colorPaletteUpdated',function(){refresh(this.editor,true);});
  if (typeof ColorPaletteChoosePreset!=='undefined') {
    var chooser=ColorPaletteChoosePreset.prototype, oldShowSystem=chooser.showSystemColorPalettes, oldChoose=chooser.choosePreset;
    function activeChooser(c) {
      var ed=c.editor, ts=ed&&ed.tileSetManager&&ed.tileSetManager.getCurrentTileSet();
      return c.setColorPalette && isTeletext(ts);
    }
    chooser.showSystemColorPalettes=function(){
      if(!activeChooser(this))return oldShowSystem.apply(this,arguments);
      this.colorPalettes=['teletext'];
      $('#chooseColorPaletteList').html('<div class="colorPaletteListEntry colorPaletteListEntrySelected" value="teletext">Teletext</div>');
      this.colorPaletteDialogSelect('teletext');
    };
    chooser.choosePreset=function(preset,callback){
      if(preset==='teletext'&&activeChooser(this)){
        sync(this.editor);if(typeof callback==='function')callback();return;
      }
      return oldChoose.apply(this,arguments);
    };
    after(chooser,'show',function(){
      if(activeChooser(this)&&this.tabPanel&&typeof this.tabPanel.setTabLabel==='function'){
        var i=this.tabPanel.getTabIndex('system');if(i!==-1)this.tabPanel.setTabLabel(i,'Teletext Palette');
      }
    });
  }
  window.RICO_TEST468_TELETEXT={isTeletext:isTeletext,isPalette:isTTPalette,sync:sync,state:state};
  console.info('[TEST474] Auto Teletext palette, initial screen and per-cell backgrounds black.');
})();

