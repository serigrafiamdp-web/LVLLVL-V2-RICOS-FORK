/* TEST403: stable, non-destructive ECM glyph packing across all exported frames.
 * The original project and its logical character indices are NOT changed.
 */
(function () {
  'use strict';
  function install(Exporter, label) {
    if (!Exporter || !Exporter.prototype || !Exporter.prototype.getMostUsedCharacters) return;
    var proto = Exporter.prototype;
    if (proto._ricoEcmPacking403) return;
    var original = proto.getMostUsedCharacters;
    proto.getMostUsedCharacters = function (args, framesToExport) {
      if (!args || args.mode !== 'extended') {
        return original.apply(this, arguments);
      }
      var layer = this.editor && this.editor.layers && this.editor.layers.getSelectedLayerObject();
      if (!layer || !layer.getTileSet || !layer.getCell) return original.apply(this, arguments);
      var tileSet = layer.getTileSet(), count = tileSet.getTileCount();
      var used = new Array(count), i, f, y, x, t, cell;
      for (i = 0; i < count; i++) used[i] = 0;
      var width = args.gridWidth || (this.editor.graphic && this.editor.graphic.getGridWidth());
      var height = args.gridHeight || (this.editor.graphic && this.editor.graphic.getGridHeight());
      var frames = framesToExport || [];
      var invalid = {};
      for (f = 0; f < frames.length; f++) {
        for (y = 0; y < height; y++) for (x = 0; x < width; x++) {
          cell = layer.getCell({x:x,y:y,frame:frames[f]});
          t = cell && Number(cell.t);
          if (!Number.isInteger(t) || t < 0 || t >= count) {
            invalid[String(t)] = (invalid[String(t)] || 0) + 1;
          } else {
            used[t]++;
          }
        }
      }
      // Preserve the physical positions of already-used 0..63 glyphs.
      // Put out-of-range logical indices into genuinely unused 0..63 slots.
      var order = [], assigned = {}, destinations = new Array(64);
      var physical, extras = [], activeCount = 0;
      for (i = 0; i < count; i++) if (used[i]) activeCount++;
      if (activeCount > 64) {
        throw new Error('TEST403 ECM: ' + activeCount + ' glifos usados; máximo 64 entre todas las frames.');
      }
      for (i = 0; i < Math.min(64,count); i++) {
        if (used[i]) { destinations[i] = i; assigned[i] = true; }
      }
      for (i = 64; i < count; i++) if (used[i]) extras.push(i);
      for (physical = 0; physical < 64; physical++) {
        if (typeof destinations[physical] === 'undefined' && extras.length) {
          destinations[physical] = extras.shift();
        }
      }
      // Fill unused physical slots only after all referenced glyphs are placed.
      for (physical = 0; physical < 64; physical++) {
        if (typeof destinations[physical] === 'undefined') {
          destinations[physical] = physical < count ? physical : 0;
        }
        order.push({c: destinations[physical], timesUsed: used[destinations[physical]] || 0});
      }
      // The legacy getExtendedColorCharsetData iterates 256 entries.
      // Unused slots are aliases; never give them physical codes above 63.
      for (i = 0; i < count; i++) {
        if (order.every(function(e){return e.c !== i;})) order.push({c:i,timesUsed:0});
      }
      this.mostUsedCharacters = order;
      this._ricoEcmActive403 = used;
      this._ricoEcmInvalid403 = invalid;
      var errors = Object.keys(invalid);
      if (errors.length) console.warn('[TEST403] Glifos sin datos en charset, exportados como carácter 0:', invalid);
      console.info('[TEST403]',label,'ECM: '+activeCount+' glifos usados, '+(64-activeCount)+' libres.');
    };
    var originalCharset = proto.getExtendedColorCharsetData;
    if (originalCharset) proto.getExtendedColorCharsetData = function(tileSet,index) {
      originalCharset.apply(this, arguments);
      if (!this._ricoEcmActive403) return;
      // The legacy builder writes screen indices >=64 for unused glyphs.
      // Explicitly make every unmapped glyph refer to physical character 0.
      var count=tileSet.getTileCount();
      for(var i=0;i<count;i++) {
        if (!this._ricoEcmActive403[i]) this.charsetMap[i]=0;
      }
      for(var p=0;p<64;p++) {
        var entry=this.mostUsedCharacters[p];
        if(entry && this._ricoEcmActive403[entry.c]) this.charsetMap[entry.c]=p;
      }
    };
    proto._ricoEcmPacking403 = true;
  }
  if (typeof ToPRGAdv !== 'undefined') install(ToPRGAdv,'PRG');
  if (typeof ExportC64 !== 'undefined') install(ExportC64,'ASM');
  window.RICO_TEST403_ECM_PACKING = true;
})();
