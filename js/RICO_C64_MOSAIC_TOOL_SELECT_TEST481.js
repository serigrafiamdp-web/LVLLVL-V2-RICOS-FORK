/* TEST481 / TEST486 — unified Char Pixel toggle for shape tools; aligned native toolbar.
 * Starts enabled. OFF restores native character stamping, without modifying
 * the user's brush or the independent native Char Pixel tool. */
(function(root){
  'use strict';
  var shapes=root.RICO_TEST480_SHAPES,tt=root.RICO_TEST468_TELETEXT;
  if(!shapes||typeof DrawTools==='undefined'||root.RICO_TEST481_TOOL_SELECT)return;
  var kinds={line:true,rect:true,oval:true},activeTools=null;
  function profile(tools){
    var ed=tools&&tools.editor;
    if(!ed||!ed.graphic||ed.graphic.getType()==='sprite'||ed.type==='3d'||
       !ed.layers||!ed.currentTile)return null;
    var layer=ed.layers.getSelectedLayerObject();
    if(!layer||layer.getType()!=='grid'||layer.getBlockModeEnabled()||
       !/^(textmode|c64standard)$/.test(layer.getScreenMode())||
       (layer.getColorPerMode&&layer.getColorPerMode()!=='cell'))return null;
    var ts=layer.getTileSet();
    if(!ts)return null;
    if(tt&&tt.isTeletext(ts))return {kind:'teletext',ts:ts};
    if(ts.getTileWidth()!==8||ts.getTileHeight()!==8||ts.getTileCount()<256)return null;
    for(var i=0;i<16;i++)if(shapes.mask(ts,shapes.codes[i])!==i)return null;
    return {kind:'c64',ts:ts};
  }
  function enabled(tools){return tools.ricoShapeCharPixel!==false;}
  function selectMosaic(tools){
    if(!kinds[tools.tool]||!tools.drawCharacter||!enabled(tools))return false;
    var p=profile(tools),ed=tools.editor;
    // Teletext's existing selection rules retain text and double-height pairs.
    if(!p||p.kind!=='c64'||typeof ed.setSelectedTiles!=='function')return false;
    var brush=ed.currentTile.getCharacters();
    if(brush&&brush.length===1&&brush[0]&&brush[0].length===1&&
       shapes.mask(p.ts,brush[0][0])!==null)return false;
    ed.setSelectedTiles([[shapes.codes[15]]]);
    return true;
  }
  function display(tools){
    activeTools=tools;
    if(typeof document==='undefined')return;
    var p=kinds[tools.tool]&&profile(tools),visible=!!p;
    ['ricoShapePixel481','ricoShapePixelMobile481'].forEach(function(id){
      var input=document.getElementById(id);
      if(input){
        input.checked=enabled(tools);
        input.parentNode.style.display=visible?'':'none';
      }
    });
    // Match Filled and the native Affects controls: the label is nested in a
    // flex item, rather than stretched as a flex item itself.
    var desktopWrap=document.getElementById('ricoShapePixelWrap486');
    if(desktopWrap)desktopWrap.style.display=visible?'inline-block':'none';
    var legacy=document.getElementById('smartRect');
    if(legacy)legacy.style.display=tools.tool==='rect'&&!visible?'inline-block':'none';
  }
  function setEnabled(tools,value){
    if(!tools)return;
    // A shape's preview should never be committed with a different mode.
    if(tools.shapes&&tools.shapes.shape&&(tools.shapes._rico480State||tools.shapes._rico479State)){
      tools.shapes.cancelShape();
    }
    tools.ricoShapeCharPixel=!!value;
    if(value)selectMosaic(tools);
    display(tools);
  }
  // Register the control in the native HTML cache before the UI panels load.
  // Its placement is immediately after Filled, independent of Filled visibility.
  if(typeof g_htmlCache!=='undefined'){
    var desktop='html/textMode/toolSettings.html',mobile='html/textMode/toolSettingsMobile.html';
    var label='<label class="cb-container" style="display:none;white-space:nowrap;margin-right:8px" title="Use native mosaic pixels for shape tools; disable to stamp the selected tile">Char Pixel <input type="checkbox" id="ricoShapePixel481" checked="checked" class="checkbox"/> <span class="checkmark"></span></label>';
    var desktopControl='<div id="ricoShapePixelWrap486" style="display:none;white-space:nowrap;margin-right:8px">'+label.replace(';white-space:nowrap;margin-right:8px','')+'</div>';
    if(g_htmlCache[desktop])g_htmlCache[desktop]=g_htmlCache[desktop].replace(
      /(<div id="shapeFillSetting"[^>]*>[\s\S]*?<\/div>)/,'$1'+desktopControl);
    if(g_htmlCache[mobile])g_htmlCache[mobile]=g_htmlCache[mobile].replace(
      /(<label[^>]*id="drawFillMobileContainer"[^>]*>[\s\S]*?<\/label>)/,'$1'+label.replace('ricoShapePixel481','ricoShapePixelMobile481'));
  }
  if(typeof document!=='undefined')document.addEventListener('change',function(e){
    if(e.target&&(e.target.id==='ricoShapePixel481'||e.target.id==='ricoShapePixelMobile481'))
      setEnabled(activeTools,e.target.checked);
  });
  var proto=DrawTools.prototype,original=proto.setDrawTool;
  proto.setDrawTool=function(kind){
    var result=original.apply(this,arguments);
    if(this.tool===kind)selectMosaic(this);
    display(this);
    return result;
  };
  ['initToolSettingEvents','initMobileToolSettingEvents'].forEach(function(name){
    var orig=proto[name];if(typeof orig!=='function')return;
    proto[name]=function(){var r=orig.apply(this,arguments);display(this);return r;};
  });
  function after(proto,name){
    var orig=proto&&proto[name];if(typeof orig!=='function')return;
    proto[name]=function(){
      var r=orig.apply(this,arguments),ed=this.editor;
      if(ed&&ed.tools&&ed.tools.drawTools)display(ed.tools.drawTools);
      return r;
    };
  }
  if(typeof TileSetManager!=='undefined')after(TileSetManager.prototype,'tileSetUpdated');
  if(typeof Layers!=='undefined')after(Layers.prototype,'selectLayer');
  // C64 Rect uses LVLLVL's original Smart Rect. Temporarily control its
  // native flag from Char Pixel, preserving the setting for other charsets.
  var sp=Shapes.prototype,move=sp.setShapeTo;
  sp.setShapeTo=function(){
    var d=this.editor&&this.editor.tools&&this.editor.tools.drawTools;
    var p=d&&this.shape==='rect'&&profile(d);
    var input=p&&p.kind==='c64'&&typeof document!=='undefined'&&document.getElementById('drawChangesSmartRect');
    if(!input)return move.apply(this,arguments);
    var before=input.checked;
    input.checked=enabled(d);
    try{return move.apply(this,arguments);}
    finally{input.checked=before;}
  };
  root.RICO_TEST481_TOOL_SELECT={version:481,profile:profile,selectMosaic:selectMosaic,setEnabled:setEnabled,display:display};
})(typeof window!=='undefined'?window:globalThis);
