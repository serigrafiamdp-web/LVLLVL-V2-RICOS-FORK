/* TEST469 — Level 1 Teletext: fixed black border, without changing stored C64 frame colors.
 * Activate only for the Teletext preset detected by TEST468.
 */
(function () {
  'use strict';
  var tt=window.RICO_TEST468_TELETEXT;
  if (!tt || window.RICO_TEST469_BORDER || typeof LayerGrid==='undefined' ||
      typeof TextModeEditor==='undefined') return;
  var rawDepth=0, label='Teletext Level 1 — fixed black border';

  function isLayer(layer) {
    return !!(layer && layer.doc && typeof layer.getTileSet==='function' && tt.isTeletext(layer.getTileSet()));
  }
  function active(ed) {
    if (!ed || !ed.layers || !ed.graphic || ed.graphic.getType()==='sprite') return false;
    var l=ed.layers.getSelectedLayerObject();
    return !!(l && l.getType()==='grid' && isLayer(l));
  }
  var lp=LayerGrid.prototype, get=lp.getBorderColor, set=lp.setBorderColor, json=lp.getJSON;
  // Native graphic, grid preview, background compositing and color pickers all
  // obtain the effective border from this getter; no frame metadata is overwritten.
  lp.getBorderColor=function(){
    if (!rawDepth && isLayer(this)) return 0; // Teletext slot 0 = black.
    return get.apply(this,arguments);
  };
  lp.setBorderColor=function(){
    if (isLayer(this)) return; // preserve the previous C64 value for every frame
    return set.apply(this,arguments);
  };
  if (typeof json==='function') {
    // Native editable JSON must save the original indices, not the visual
    // override. On reopening a Teletext project the getter enforces black again.
    lp.getJSON=function(){
      if (!isLayer(this)) return json.apply(this,arguments);
      rawDepth++;
      try {return json.apply(this,arguments);}
      finally {rawDepth--;}
    };
  }

  var selector='#borderColor,#borderColorMobile';
  function controls(ed) {
    var lock=active(ed);
    document.querySelectorAll(selector).forEach(function(el){
      if (lock) {
        if (!el.hasAttribute('data-rico-teletext-border')) {
          el.setAttribute('data-rico-teletext-border','1');
          el.setAttribute('data-rico-previous-title',el.getAttribute('title')||'');
          el.setAttribute('data-rico-previous-cursor',el.style.cursor||'');
        }
        el.setAttribute('aria-disabled','true');
        el.setAttribute('title',label);
        el.style.cursor='default';
        el.style.backgroundColor='#000000';
        el.style.backgroundImage='none';
      } else if (el.hasAttribute('data-rico-teletext-border')) {
        var title=el.getAttribute('data-rico-previous-title');
        if(title)el.setAttribute('title',title);else el.removeAttribute('title');
        el.style.cursor=el.getAttribute('data-rico-previous-cursor')||'';
        ['data-rico-teletext-border','data-rico-previous-title','data-rico-previous-cursor','aria-disabled'].forEach(function(a){el.removeAttribute(a);});
      }
    });
  }
  function refresh(ed) {
    if (!ed || !ed.layers || !ed.colorPaletteManager) return;
    var layer=ed.layers.getSelectedLayerObject();
    if (layer && layer.getType()==='grid' && typeof ed.updateBorderColorPicker==='function') ed.updateBorderColorPicker();
    else controls(ed);
  }
  var ep=TextModeEditor.prototype, update=ep.updateBorderColorPicker;
  ep.updateBorderColorPicker=function(){
    var r=update.apply(this,arguments);
    controls(this);
    return r;
  };
  // Avoid opening the native picker (the background swatch remains independent).
  document.addEventListener('click',function(e){
    var ed=typeof g_app!=='undefined'&&g_app&&g_app.textModeEditor;
    if (active(ed)&&e.target&&e.target.closest&&e.target.closest(selector)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  function after(proto,name,cb){
    var old=proto[name];
    if(typeof old!=='function')return;
    proto[name]=function(){var r=old.apply(this,arguments);cb.call(this);return r;};
  }
  after(TileSetManager.prototype,'tileSetUpdated',function(){refresh(this.editor);});
  after(Layers.prototype,'selectLayer',function(){refresh(this.editor);});
  after(TextModeEditor.prototype,'loadScreen',function(){refresh(this);});
  if(typeof DrawTools!=='undefined')after(DrawTools.prototype,'initToolSettingEvents',function(){refresh(this.editor);});

  window.RICO_TEST469_BORDER={active:active,refresh:refresh,version:469};
  console.info('[TEST469] Teletext border fixed to black; stored frame border colors preserved.');
})();
