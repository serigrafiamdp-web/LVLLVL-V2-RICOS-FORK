/* TEST475: on entering Teletext, collapse the native right Tile Editor once.
 * The right index remains visible; manual reopening still works. */
(function(root){
  'use strict';
  var tt=root.RICO_TEST468_TELETEXT;
  if(!tt||root.RICO_TEST475_DOCK)return;
  var states=new WeakMap();
  function active(ed){
    if(!ed||!ed.layers||!ed.tileSetManager||!ed.graphic)return null;
    if(ed.graphic.getType()==='sprite')return false;
    var layer=ed.layers.getSelectedLayerObject(),ts=ed.tileSetManager.getCurrentTileSet();
    if(!layer||layer.getType()!=='grid'||!ts||layer.getTileSet()!==ts)return null;
    return tt.isTeletext(ts);
  }
  function indexVisible(ed){
    return typeof ed.getTilePalettePanelVisible==='function'?ed.getTilePalettePanelVisible('side'):null;
  }
  function setIndex(ed,v){
    if(v!==null&&typeof ed.setTilePalettePanelVisible==='function'&&indexVisible(ed)!==v)
      ed.setTilePalettePanelVisible('side',v);
  }
  function sync(ed){
    var on=active(ed);
    if(on===null||!ed.tileEditor||typeof ed.tileEditor.setVisible!=='function'||typeof ed.tileEditor.getVisible!=='function')return;
    var prev=states.get(ed);
    if(prev&&prev.active===on)return;
    if(on){
      var s={active:true,editorWasVisible:ed.tileEditor.getVisible(),indexWasVisible:indexVisible(ed)};
      // A project can open directly in Teletext before the native dock startup.
      // Preserve the saved C64 layout (or the native startup defaults) for exit.
      var dock=root.RICO_TEST358_DOCK;
      if(!prev&&dock&&dock.state&&!dock.state.defaultDockDone){
        var saved=typeof dock.getSavedDockStatus==='function'?dock.getSavedDockStatus():null;
        var panels=saved&&saved.panels;
        s.editorWasVisible=panels&&panels.tileEditor&&typeof panels.tileEditor.visible==='boolean'?panels.tileEditor.visible:true;
        s.indexWasVisible=panels&&panels.tiles&&typeof panels.tiles.visible==='boolean'?panels.tiles.visible:true;
      }
      // Publish state before triggering native resize/redraw callbacks.
      states.set(ed,s);
      ed.tileEditor.setVisible(false);
      setIndex(ed,true);
    }else{
      states.set(ed,{active:false});
      if(prev&&prev.active){
        if(ed.tileEditor.getVisible()!==prev.editorWasVisible)ed.tileEditor.setVisible(prev.editorWasVisible);
        setIndex(ed,prev.indexWasVisible);
      }
    }
  }
  function after(proto,name){
    if(!proto||typeof proto[name]!=='function')return;
    var old=proto[name];
    proto[name]=function(){var r=old.apply(this,arguments);sync(name==='loadScreen'?this:this.editor);return r;};
  }
  if(typeof TileSetManager!=='undefined')after(TileSetManager.prototype,'tileSetUpdated');
  if(typeof Layers!=='undefined')after(Layers.prototype,'selectLayer');
  if(typeof TextModeEditor!=='undefined')after(TextModeEditor.prototype,'loadScreen');
  root.RICO_TEST475_DOCK={active:active,sync:sync};
  console.info('[TEST475] Teletext: collapse Tile Editor on entry, preserve manual reopening.');
})(typeof window!=='undefined'?window:globalThis);
