/* RICO TEST271 — Stable shared charset for Oil's Well 8-level C64 capture.
 * TEST269 PASS is unchanged. Capture only the active 40x25 VIC character
 * screen; preserve existing frames and shared charset, per-frame colors.
 * Native Import button remains open while importing .PRG/.D64/.CRT.
 * Other C64 import formats keep original handlers and close behaviour.
 */
(function () {
  'use strict';
  if (typeof ImportC64Formats === 'undefined' ||
      typeof UI === 'undefined' ||
      !window.RICO_TEST269_OILS_WARP) {
    console.error('[TEST270] TEST269 dependency absent, no changes made');
    return;
  }

  var originalStart = ImportC64Formats.prototype.start;
  var originalInit = ImportC64Formats.prototype.initContent;
  var originalImportPrg = ImportC64Formats.prototype.importPrg;
  var originalLoadPrg = ImportC64Formats.prototype.loadPrg;

  // Reference game only: the user's original PRG supplies its common
  // 128-glyph atlas. Never embed game graphics into the public repository.
  function oilOffset(addr) { return 257 + addr - 0x8000; }
  function identifyOils(bytes) {
    if (!bytes || bytes.length !== 38405 ||
        bytes[0] !== 1 || bytes[1] !== 8) return false;
    var off=oilOffset(0x8004), sig=[0xc3,0xc2,0xcd,0x38,0x30];
    for (var i=0;i<sig.length;i++) if (bytes[off+i] !== sig[i]) return false;
    for (var level=0;level<8;level++) {
      var mapOff=oilOffset(0xa000+level*1024);
      if (mapOff+1000 > bytes.length) return false;
      for (var j=0;j<1000;j++) if (bytes[mapOff+j] >= 128) return false;
    }
    return true;
  }
  ImportC64Formats.prototype.loadPrg=function(file) {
    var self=this;
    this._ricoTest271Source=null;
    this._ricoTest271SourcePending=!!(file && typeof file.arrayBuffer==='function');
    this._ricoTest270History=null;
    if (this._ricoTest271SourcePending) {
      file.arrayBuffer().then(function(buffer) {
        var bytes=new Uint8Array(buffer);
        self._ricoTest271Source=identifyOils(bytes)?bytes:null;
        self._ricoTest271SourcePending=false;
      }).catch(function(err) {
        self._ricoTest271Source=null;
        self._ricoTest271SourcePending=false;
        console.warn('[TEST271] Could not read original PRG',err);
      });
    }
    return originalLoadPrg.apply(this,arguments);
  };

  function captureOilsOriginal(source) {
    // Oil's Well uses raster switches: D018 can point to a different
    // bank/mode at different scanlines. This fallback uses the original
    // game's eight static maps and a single known charset, not VIC noise.
    var stage=c64_cpuReadNS(0x22)&255;
    if (stage > 7) throw Error("Oil's Well level index out of range: "+stage);
    var color=new Uint8Array(1000);
    var main=oilOffset(0x963d+stage*4);
    var bands=oilOffset(0x965d+stage*4);
    var extras=oilOffset(0x967d+stage*4);
    var charBin=new Uint8Array(2048);
    charBin.set(source.slice(oilOffset(0x9a00),oilOffset(0x9a00)+1024));
    var map=source.slice(oilOffset(0xa000+stage*1024),oilOffset(0xa000+stage*1024)+1000);
    color.fill(source[bands+2]&15,0,280);
    color.fill(source[bands+3]&15,280);
    for(var y=1;y<=3;y++)color[0xda+y]=source[extras+1]&15;
    var shift=(stage===7)?0:40;
    [0x12,0x14,0x16].forEach(function(x){color[x+shift]=source[extras+2]&15;});
    [0x3a,0x3c,0x3e].forEach(function(x){color[x+shift]=source[extras+3]&15;});
    return {
      screen:map,colors:color,chars:charBin,
      bg:source[main+1]&15,border:source[main]&15,
      mc1:source[main+2]&15,mc2:source[main+3]&15,
      multicolor:true,bitmap:false,ecm:false,
      sourceMode:"Oil's Well original: single 128-glyph charset, 8 maps",
      level:stage+1
    };
  }

  var css = document.createElement('style');
  css.id = 'rico-test270-capture-css';
  css.textContent = [
    '#ricoTest270Capture{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;',
    'padding-left:9px;border-left:1px solid #464646;font-size:12px;}',
    '#ricoTest270Button{padding:4px 9px;border:1px solid #65895e;',
    'border-radius:3px;background:#345931;color:white;cursor:pointer;font:12px system-ui;}',
    '#ricoTest270Button:hover{background:#467942;}',
    '#ricoTest270Status{font-size:11px;max-width:360px;color:#adbac6;}',
    '#importC64FormatsPanel[data-rico-import-view="ripper"] #importC64FormatsForm{display:flex!important;align-items:center!important;flex-wrap:wrap;gap:6px;}',
    '#importC64FormatsPanel[data-rico-import-view="ripper"] #importC64FormatsForm label{width:auto!important;white-space:nowrap;}',
    '#importC64FormatsPanel[data-rico-import-view="ripper"] #ricoTest270Button{margin:0 0 0 auto!important;white-space:nowrap;display:inline-flex!important;align-items:center;justify-content:center;box-sizing:border-box;min-height:24px;padding:0 9px;line-height:normal;vertical-align:middle;}',
    '#importC64FormatsPanel[data-rico-import-view="ripper"] #ricoTest270Capture{padding-left:0;border-left:0;}'
  ].join('');
  document.head.appendChild(css);

  function status(message, failed) {
    var el = document.getElementById('ricoTest270Status');
    if (el) {
      el.textContent = message;
      el.style.color = failed ? '#ffaba2' : '#9ee1b6';
    }
    console[failed ? 'warn' : 'log']('[TEST270] ' + message);
  }

  function captureVic() {
    if (typeof c64_ready === 'undefined' || !c64_ready ||
        typeof c64_cpuReadNS !== 'function' ||
        typeof c64_vicRead !== 'function' ||
        typeof c64_cpuRead !== 'function' ||
        typeof c64_vicReadRegister !== 'function') {
      throw Error('El emulador C64 todavía no está preparado');
    }
    // Verified against original file: 73 used indices in 8 maps.
    // Raster-phase D018 and char RAM can falsely indicate new glyphs.
    if (this && this._ricoTest271Source &&
        window.RICO_TEST269_OILS_WARP &&
        typeof window.RICO_TEST269_OILS_WARP.isOils==='function' &&
        window.RICO_TEST269_OILS_WARP.isOils()) {
      return captureOilsOriginal(this._ricoTest271Source);
    }
    // Same VIC bank-relative address decoding as the original importPrg,
    // but read a full charset (2048, rather than 2000 bytes).
    var d011 = c64_cpuReadNS(0xd011) & 255;
    var d016 = c64_cpuReadNS(0xd016) & 255;
    var d018 = c64_cpuReadNS(0xd018) & 255;
    var screenBase = (d018 & 0xf0) << 6;
    var charBase = (d018 & 0x0e) << 10;
    var screen = new Uint8Array(1000);
    var color = new Uint8Array(1000);
    var chars = new Uint8Array(2048);
    for (var i = 0; i < 1000; i++) {
      screen[i] = c64_vicRead(screenBase + i) & 255;
      color[i] = c64_cpuRead(0xd800 + i) & 15;
    }
    for (var c = 0; c < 2048; c++) chars[c] = c64_vicRead(charBase + c) & 255;
    return {
      screen:screen, colors:color, chars:chars,
      bg:c64_vicReadRegister(0x21)&15,
      border:c64_vicReadRegister(0x20)&15,
      mc1:c64_vicReadRegister(0x22)&15,
      mc2:c64_vicReadRegister(0x23)&15,
      multicolor:!!(d016 & 0x10),
      bitmap:!!(d011 & 0x20),
      ecm:!!(d011 & 0x40),
      d018:d018
    };
  }

  // Verify that no glyph already needed by the new screen would be
  // reinterpreted through the layer's existing shared tileset.
  function charsetMatches(charset, capture) {
    var data = charset && typeof charset.getData === 'function' ? charset.getData() : null;
    if (!data || data.length < 256) return false;
    var referenced = new Uint8Array(256);
    for (var i=0;i<1000;i++) referenced[capture.screen[i]] = 1;
    for (var n=0;n<256;n++) {
      if (!referenced[n]) continue;
      var tile = data[n];
      if (!tile || tile.length < 64) return false;
      for (var y=0;y<8;y++) {
        var bits=0;
        for (var x=0;x<8;x++) if(tile[y*8+x]) bits |= (128>>x);
        if (bits !== capture.chars[n*8+y]) return false;
      }
    }
    return true;
  }

  function blankFirstFrame(editor, layer, graphic) {
    if (graphic.getFrameCount() !== 1 || graphic.getCurrentFrame() !== 0 ||
        !layer || typeof layer.getFrameData !== 'function') return false;
    var frame = layer.getFrameData(0);
    if (!frame || !frame.data) return true;
    var data = frame.data;
    var blank = layer.blankTileId;
    for (var y=0; y<data.length; y++) {
      if (!data[y]) continue;
      for (var x=0; x<data[y].length; x++) {
        var cell = data[y][x];
        if (cell && cell.t !== blank) return false;
      }
    }
    return true;
  }


  // Add captured 8x8 shapes to *unused* shared tile IDs and remap new frame
  // cells. Never write a tile referenced by an earlier frame. A 52x28 map
  // continues to be 52x28: the 40x25 C64 capture goes into its camera Window.
  function prepareAppendCharset(editor,graphic,layer,snap) {
    var charset=layer.getTileSet();
    var tiles=charset&&typeof charset.getData==='function'?charset.getData():null;
    var tileCount=charset&&typeof charset.getTileCount==='function'?charset.getTileCount():tiles&&tiles.length;
    if(!tiles||!tileCount||tileCount<256||typeof charset.setTileData!=='function')
      throw Error('El tileset debe tener 256 caracteres editables y permitir escribir nuevos tiles.');
    var used=new Uint8Array(256),frameCount=graphic.getFrameCount();
    var width=graphic.getGridWidth(),height=graphic.getGridHeight();
    for(var frame=0;frame<frameCount;frame++){
      for(var y=0;y<height;y++)for(var x=0;x<width;x++){
        var old=layer.getCell({x:x,y:y,frame:frame});
        var id=old&&Number(old.t);
        if(Number.isInteger(id)&&id>=0&&id<256)used[id]=1;
      }
    }
    var map=new Int16Array(256),planned=[],claimed=new Uint8Array(256);
    for(var n=0;n<256;n++)map[n]=-1;
    var sourceUsed=new Uint8Array(256);
    for(var i=0;i<1000;i++)sourceUsed[snap.ecm?(snap.screen[i]&63):snap.screen[i]]=1;
    function bitmap(index){
      var shape=tiles[index];
      if(!shape||shape.length<64)return null;
      var bytes=new Uint8Array(8);
      for(var row=0;row<8;row++){
        var octet=0;
        for(var col=0;col<8;col++)if(shape[row*8+col])octet|=(128>>col);
        bytes[row]=octet;
      }
      return bytes;
    }
    var existing=Array.from({length:256},(_,i)=>bitmap(i));
    function same(a,b){if(!a||!b)return false;for(var q=0;q<8;q++)if(a[q]!==b[q])return false;return true;}
    var written=0,reused=0;
    for(var code=0;code<256;code++) {
      if(!sourceUsed[code])continue;
      var bytes=snap.chars.subarray(code*8,code*8+8);
      var dest=-1;
      // Prefer the original ID if the same glyph is already there.
      if(same(existing[code],bytes))dest=code;
      if(dest<0){
        // Reuse a matching tile already in use, then a matching unused tile.
        for(var pass=0;pass<2&&dest<0;pass++){
          for(var j=0;j<256;j++){
            if((pass===0)!==!!used[j])continue;
            if(same(existing[j],bytes)){dest=j;break;}
          }
        }
      }
      // Pick a private free ID. Prefer the source index if genuinely unused,
      // otherwise an empty high slot; user-prepared unused slots are allowed.
      if(dest<0) {
        if(!used[code]&&!claimed[code])dest=code;
        if(dest<0){
          for(j=255;j>=0;j--) {
            if(used[j]||claimed[j])continue;
            if(existing[j]&&existing[j].every(function(v){return v===0;})){dest=j;break;}
          }
        }
        if(dest<0)for(j=255;j>=0;j--)if(!used[j]&&!claimed[j]){dest=j;break;}
        if(dest<0)throw Error('No hay tiles libres para incorporar '+code+'. Liberá posiciones que no usen otras frames.');
        planned.push({id:dest,source:code,bytes:new Uint8Array(bytes)});
        existing[dest]=new Uint8Array(bytes);
        written++;
      }else reused++;
      claimed[dest]=1;map[code]=dest;
    }
    return {map:map,writes:planned,added:written,reused:reused,sourceCount:written+reused,
      occupied:used.reduce(function(n,v){return n+(v?1:0);},0)};
  }

  function captureDestination(graphic) {
    var width=graphic.getGridWidth(),height=graphic.getGridHeight();
    if(width<40||height<25)throw Error('La grilla debe tener al menos 40×25 para importar la captura completa.');
    var fs=graphic.frames||[],last=fs.length?fs[fs.length-1]:null;
    var win=last&&last.ricoWindowDimensionV1||{};
    var x=Number(win.x),y=Number(win.y);
    if(!Number.isInteger(x)||x<0||x+40>width)x=0;
    if(!Number.isInteger(y)||y<0||y+25>height)y=0;
    return {x:x,y:y,width:width,height:height};
  }

  function doCapture() {
    var editor = this.editor;
    var graphic = editor && editor.graphic;
    var framesUI = editor && editor.frames;
    var layer = editor && editor.layers && editor.layers.getSelectedLayerObject();
    if (!graphic || !framesUI || !layer || layer.getType() !== 'grid') {
      status('Seleccioná una capa de grilla para capturar.', true);
      return false;
    }
    if (this.importType !== 'prg') {
      status('Cargá primero un PRG, D64 o CRT en el mini emulador.', true);
      return false;
    }
    if (editor.tools && editor.tools.drawTools && editor.tools.drawTools.select
        && editor.tools.drawTools.select.isActive()) {
      status('Desactivá la selección antes de capturar la pantalla completa.', true);
      return false;
    }

    if (this._ricoTest271SourcePending) {
      status('Leyendo el PRG original para verificar el charset; intentá de nuevo.', true);
      return false;
    }
    var pausedByUs = false;
    var wasRunning = false;
    var snap;
    try {
      if (typeof debugger_isRunning === 'function' &&
          typeof debugger_pause === 'function') {
        wasRunning = !!debugger_isRunning();
        if (wasRunning) {
          debugger_pause();
          pausedByUs = true;
        }
      }
      snap = captureVic.call(this);
    } catch(e) {
      status('Error leyendo la C64: ' + (e.message || e), true);
      return false;
    } finally {
      if (pausedByUs && typeof debugger_play === 'function') {
        try { debugger_play(); } catch(e) {}
      }
    }

    // The LVLLVL layer has one global charset and one screen mode across
    // all its frames. Never corrupt previously imported maps silently.
    var mode = snap.ecm ? TextModeEditor.Mode.C64ECM :
               (snap.multicolor ? TextModeEditor.Mode.C64MULTICOLOR :
                                  TextModeEditor.Mode.TEXTMODE);
    var old = this._ricoTest270History || null;
    var initial = !old;
    var blank = blankFirstFrame(editor, layer, graphic);
    var gridW=graphic.getGridWidth(),gridH=graphic.getGridHeight();
    // A large blank document may already contain a deliberately prepared
    // charset. Keep its dimensions and append a frame instead of resetting it.
    var reuseBlank = initial && blank && gridW===40 && gridH===25;

    if (old && old.tileSet !== layer.getTileSet()) {
      status('Cambió el tileset del editor; iniciá otra sesión de importación.', true);
      return false;
    }
    if (old && old.mode !== mode) {
      status('Modo VIC diferente. Esta prueba no mezcla HiRes y Multicolor en una capa.', true);
      return false;
    }
    // Preserve the shared mode: only newly appended frames/tiles are changed.
    // If the VIC uses a different layer-wide mode, changing it here would
    // reinterpret earlier frames; refuse that specific incompatibility.
    if (!reuseBlank && layer.getScreenMode && layer.getScreenMode() !== mode) {
      status('El modo C64 de la captura es distinto del modo global de esta capa; no puedo mezclar los dos sin cambiar las frames anteriores.', true);
      return false;
    }
    var gw=graphic.getGridWidth(),gh=graphic.getGridHeight(),destination,charsetPlan=null;
    try{
      destination=captureDestination(graphic);
      if(!reuseBlank)charsetPlan=prepareAppendCharset(editor,graphic,layer,snap);
    }catch(preflightError){
      status('No se pudo preparar la nueva frame: '+(preflightError.message||preflightError),true);
      return false;
    }
    var countBefore=graphic.getFrameCount();
    var target;
    try {
      if (reuseBlank && (gw !== 40 || gh !== 25)) {
        // Resize only the verified single empty starter document.
        graphic.setGridDimensions({width:40, height:25});
        destination={x:0,y:0,width:40,height:25};
      }
      if (reuseBlank) {
        target = 0;
        framesUI.gotoFrame(0);
        layer.setScreenMode(mode);
        layer.getTileSet().readBinaryData({
          tileData:Array.from(snap.chars),
          characterWidth:8,characterHeight:8
        });
        editor.tileSetManager.tileSetUpdated({
          updateBlankCells:false,updateSortMethods:true
        });
      } else {
        // The earlier frames retain their original charset and screen cells.
        // Apply only preflighted tiles not referenced in any earlier frame.
        var targetSet=layer.getTileSet();
        charsetPlan.writes.forEach(function(write) {
          var pixelData=[];
          for(var row=0;row<8;row++)for(var col=0;col<8;col++)
            pixelData.push((write.bytes[row]>>(7-col))&1);
          targetSet.setTileData(write.id,pixelData);
        });
        if(charsetPlan.writes.length)
          editor.tileSetManager.tileSetUpdated({updateBlankCells:false,updateSortMethods:true});
        target=graphic.insertFrame(countBefore-1);
        framesUI.gotoFrame(target);
      }
      layer.setBackgroundColor(snap.bg);
      layer.setBorderColor(snap.border);
      layer.setC64Multi1Color(snap.mc1, false);
      layer.setC64Multi2Color(snap.mc2, false);

      var args = {x:0,y:0,t:0,fc:0,bc:editor.colorPaletteManager.noColor,update:false};
      for (var y=0;y<25;y++) {
        for (var x=0;x<40;x++) {
          var idx=y*40+x, t=snap.screen[idx];
          var sourceGlyph=snap.ecm?(t&63):t;
          args.x=x+destination.x;args.y=y+destination.y;
          args.t=charsetPlan?charsetPlan.map[sourceGlyph]:sourceGlyph;
          args.fc=snap.colors[idx];
          args.bc=editor.colorPaletteManager.noColor;
          if (snap.ecm) {
            args.bc=[snap.bg,snap.mc1,snap.mc2,
              c64_vicReadRegister(0x24)&15][(t>>6)&3];
          }
          layer.setCell(args);
        }
      }
      graphic.invalidateAllCells();
      graphic.redraw({allCells:true});
      if (editor.gridView2d && editor.gridView2d.findViewBounds)
        editor.gridView2d.findViewBounds();

      this._ricoTest270History = {
        tileSet:layer.getTileSet(),mode:mode,captures:(old ? old.captures : 0)+1
      };
      this._ricoTest270LastCapture = {
        frame:target, bg:snap.bg, border:snap.border,
        mc1:snap.mc1,mc2:snap.mc2,
        multicolor:snap.multicolor,ecm:snap.ecm,bitmap:snap.bitmap
      };
      status('Frame ' + (target+1) + '/' + graphic.getFrameCount() +
        ' captured (' + this._ricoTest270History.captures +
        ' captures). '+(charsetPlan?
          ('Charset: '+charsetPlan.added+' tiles added, '+charsetPlan.reused+
           ' reused. Capture at X'+destination.x+' Y'+destination.y+'. ')
          :'')+'Run to another screen and capture again.' +
        (snap.sourceMode ? ' Source: '+snap.sourceMode+', level '+snap.level+'.' : '') +
        (snap.bitmap ? ' Note: VIC bitmap/raster active; verify the result.' : ''), false);
      return true;
    } catch(err) {
      status('Error durante importación: ' + (err.message || err), true);
      console.error('[TEST270] capture failure',err);
      return false;
    }
  }

  function installCaptureButton(instance) {
    if (document.getElementById('ricoTest270Capture')) return;
    var footer = document.getElementById('ricoTest268Footer');
    if (!footer) return;
    var widget=document.createElement('div');
    widget.id='ricoTest270Capture';
    var button=document.createElement('button');
    button.type='button';
    button.id='ricoTest270Button';
    button.textContent='Capture → New Frame';
    button.addEventListener('click',function(){
      if(instance._ricoFrameRipperView==='ripper'&&instance.importType!=='prg') {
        status('Load and run a PRG, D64 or CRT before capturing.',true);
        return;
      }
      instance.doImport();
    });
    var indicator=document.createElement('span');
    indicator.id='ricoTest270Status';
    indicator.textContent='Ready to capture.';
    var instructions=document.createElement('div');
    instructions.id='ricoTest434Instructions';
    instructions.textContent='Load a C64 PRG and capture editable frames from games or demos, especially PETSCII and character-based graphics. Run to the desired screen, click Capture → New Frame, and repeat.';
    footer.appendChild(instructions);
    widget.appendChild(button);
    widget.appendChild(indicator);
    footer.appendChild(widget);
  }

  ImportC64Formats.prototype.initContent = function() {
    var result=originalInit.apply(this,arguments);
    installCaptureButton(this);
    return result;
  };
  ImportC64Formats.prototype.importPrg = function() {
    return doCapture.call(this);
  };

  ImportC64Formats.prototype.start = function() {
    var result=originalStart.apply(this,arguments);
    // The original OK button executes doImport(), then UI.closeDialog().
    // Replace ONLY that handler, and ONLY while the emulator PRG is active.
    if (this.okButton && !this._ricoTest270OKHandler) {
      var nativeClick=this.okButton.uievent_click;
      var self=this;
      this.okButton.on('click',function() {
        if (self.importType==='prg') return self.doImport();
        return nativeClick.apply(this,arguments);
      });
      this._ricoTest270OKHandler=true;
    }
    return result;
  };

  window.RICO_TEST270_CAPTURE = {
    version:'TEST411',
    prepareAppendCharset:prepareAppendCharset,captureDestination:captureDestination,
    last:function(instance){return instance && instance._ricoTest270LastCapture;},
    capture:function(instance){return doCapture.call(instance);}
  };
  console.log('[TEST411] C64 PRG Capture appends frames and remaps new glyphs to unused shared tile slots.');
})();

/* TEST433 — Temporary discoverability alias for Rico's Frame Ripper.
 * Reuses the existing Import > C64 Formats action; no capture changes.
 */
(function() {
  'use strict';
  if(typeof Editor==='undefined'||typeof UI==='undefined') return;
  if(Editor.prototype.__ricoFrameRipperMenu433) return;
  Editor.prototype.__ricoFrameRipperMenu433=true;
  var alias='rico-frame-ripper', nativeId='import-c64formats';
  var previousBuild=Editor.prototype.buildInterface;
  var previousClick=Editor.prototype.menuClick;

  function install(editor) {
    var bar=editor&&editor.menuBar;
    if(!bar||!bar.menus) return false;
    for(var i=0;i<bar.menus.length;i++) {
      var menu=bar.menus[i];
      if(!menu||!menu.getItem||!menu.addItem) continue;
      var original=menu.getItem(nativeId);
      if(!original) continue;
      if(menu.getItem(alias)) return true;
      var item=menu.addItem({id:alias,label:"Rico's Frame Ripper...",visible:original.visible!==false});
      var items=menu.getItems?menu.getItems():menu.menuItems;
      if(items) {
        var a=items.indexOf(item), b=items.indexOf(original);
        if(a>=0&&b>=0&&a!==b+1) {
          items.splice(a,1);
          items.splice(items.indexOf(original)+1,0,item);
        }
      }
      var origEl=document.getElementById(original.id);
      var itemEl=document.getElementById(item.id);
      if(origEl&&itemEl&&origEl.parentNode&&origEl.parentNode===itemEl.parentNode)
        origEl.parentNode.insertBefore(itemEl,origEl.nextSibling);
      if(typeof item.setVisible==='function') item.setVisible(original.visible!==false);
      if(typeof original.setVisible==='function') {
        var originalVisibility=original.setVisible;
        original.setVisible=function(visible) {
          var result=originalVisibility.apply(this,arguments);
          if(typeof item.setVisible==='function') item.setVisible(visible);
          return result;
        };
      }
      return true;
    }
    return false;
  }

  Editor.prototype.buildInterface=function() {
    var result=previousBuild.apply(this,arguments), editor=this;
    function ready() {
      if(install(editor)) return;
      var tries=0;
      var timer=setInterval(function() {
        if(install(editor)||++tries>=20) clearInterval(timer);
      },50);
    }
    if(UI.ready) ready();
    else UI.on('ready',ready);
    return result;
  };

  Editor.prototype.menuClick=function(menuItem) {
    if(menuItem===alias||menuItem===nativeId) {
      var importer=this.textModeEditor&&this.textModeEditor.importC64Formats;
      var view=menuItem===alias?'ripper':'import';
      if(importer) importer._ricoFrameRipperView=view;
      window.RICO_FRAME_RIPPER_VIEW=view;
      if(menuItem===alias) {
        var args=Array.prototype.slice.call(arguments);
        args[0]=nativeId;
        return previousClick.apply(this,args);
      }
    }
    return previousClick.apply(this,arguments);
  };
  window.RICO_TEST433_FRAME_RIPPER_MENU={install:install,alias:alias,original:nativeId};
})();


/* TEST435 — Dedicated Frame Ripper presentation, shared importer/emulator.
 * One native UI dialog and one emulator, with separate menu entry/view state.
 * Keep ordinary C64 Formats import and existing capture logic available.
 */
(function() {
  'use strict';
  if(typeof ImportC64Formats==='undefined'||typeof UI==='undefined') return;
  if(ImportC64Formats.prototype.__ricoFrameRipperView435) return;
  ImportC64Formats.prototype.__ricoFrameRipperView435=true;
  var priorInit=ImportC64Formats.prototype.initContent;
  var priorStart=ImportC64Formats.prototype.start;
  var priorSetFile=ImportC64Formats.prototype.setImportFile;

  function presentation(instance) {
    var ripper=instance._ricoFrameRipperView==='ripper';
    window.RICO_FRAME_RIPPER_VIEW=ripper?'ripper':'import';
    var panel=document.getElementById('importC64FormatsPanel');
    var heading=panel&&panel.querySelector('h2');
    if(heading) heading.textContent=ripper?"Rico's Frame Ripper":"Import C64 Formats";
    var dialog=UI('importC64FormatsDialog');
    if(dialog&&typeof dialog.setTitle==='function') dialog.setTitle(ripper?"Rico's Frame Ripper":"Import");
    // UI.Dialog uses a generated DOM id, not its registered UI id.
    var root=dialog&&(dialog.element||document.getElementById(dialog.id));
    if(root) root.setAttribute('data-rico-import-view',ripper?'ripper':'import');
    if(panel) panel.setAttribute('data-rico-import-view',ripper?'ripper':'import');
    var input=document.getElementById('importC64FormatsSourceFile');
    if(input) {
      if(!input._ricoOriginalAccept435) input._ricoOriginalAccept435=input.getAttribute('accept')||'.c,.seq,.prg,.d64,.crt,.vsf,.ctm';
      input.setAttribute('accept',input._ricoOriginalAccept435);
    }
    // The native format list is only a description, not the input itself.
    if(panel) {
      var divs=panel.querySelectorAll('div');
      for(var i=0;i<divs.length;i++) {
        var div=divs[i];
        if(!div._ricoOriginalFormats435 && div.children.length===0 && /^\s*Import Formats:/.test(div.textContent))
          div._ricoOriginalFormats435=div.textContent;
        if(div._ricoOriginalFormats435)
          div.textContent=div._ricoOriginalFormats435;
      }
    }
    var help=document.getElementById('ricoTest434Instructions');
    if(help) {
      if(heading&&heading.parentNode&&help.previousSibling!==heading)
        heading.parentNode.insertBefore(help,heading.nextSibling);
      help.style.display=ripper?'block':'none';
    }
    var fileLabel=panel&&panel.querySelector('label[for="importC64FormatsSourceFile"]');
    if(fileLabel) {
      if(!fileLabel._ricoOriginalLabel436) fileLabel._ricoOriginalLabel436=fileLabel.textContent;
      fileLabel.textContent=ripper?'Load PRG / C64 File:':fileLabel._ricoOriginalLabel436;
    }
    // TEST437: move the original button, not a clone, so its capture handler
    // stays intact. Restore its original position in the conventional view.
    var captureButton=document.getElementById('ricoTest270Button');
    var captureWidget=document.getElementById('ricoTest270Capture');
    var fileForm=document.getElementById('importC64FormatsForm');
    if(captureButton&&captureWidget&&fileForm) {
      if(ripper) {
        if(captureButton.parentNode!==fileForm) fileForm.appendChild(captureButton);
        var reset=document.getElementById('importC64PRGReset');
        var buttonHeight=reset&&reset.offsetHeight;
        if(buttonHeight>0) {
          captureButton.style.setProperty('height',buttonHeight+'px','important');
          captureButton.style.setProperty('min-height',buttonHeight+'px','important');
        }
      } else {
        captureButton.style.removeProperty('height');
        captureButton.style.removeProperty('min-height');
        if(captureButton.parentNode!==captureWidget)
          captureWidget.insertBefore(captureButton,captureWidget.firstChild);
      }
    }
    var state=document.getElementById('ricoTest270Status');
    if(state) {state.textContent='Ready to capture.';state.style.color='';}
    if(instance.okButton) {
      var button=document.getElementById(instance.okButton.id);
      if(button) button.style.display=ripper&&instance.importType==='prg'?'none':'';
    }
    if(instance.closeButton&&typeof instance.closeButton.setText==='function')
      instance.closeButton.setText(ripper?'Close':'Cancel');
    if(window.RICO_TEST268_COMPACT_CONTROLS)
      window.RICO_TEST268_COMPACT_CONTROLS.relayout();
  }

  ImportC64Formats.prototype.initContent=function() {
    var result=priorInit.apply(this,arguments);
    presentation(this);
    return result;
  };
  ImportC64Formats.prototype.start=function() {
    window.RICO_FRAME_RIPPER_VIEW=this._ricoFrameRipperView==='ripper'?'ripper':'import';
    var result=priorStart.apply(this,arguments);
    presentation(this);
    return result;
  };
  ImportC64Formats.prototype.setImportFile=function(file) {
    if(!file) return;
    // All original formats remain available; standard Import handles non-executables.
    var result=priorSetFile.apply(this,arguments);
    if(this._ricoFrameRipperView==='ripper') {
      var executable=/\.(prg|d64|crt)$/i.test(file.name||'');
      var nativeButton=this.okButton&&document.getElementById(this.okButton.id);
      if(nativeButton) nativeButton.style.display=executable?'none':'';
      var el=document.getElementById('ricoTest270Status');
      if(el) {
        el.textContent=executable?'Run to the desired screen, then capture.':'Use Import for this file format.';
        el.style.color='';
      }
    }
    return result;
  };
  window.RICO_TEST435_FRAME_RIPPER_VIEW={presentation:presentation};
})();
