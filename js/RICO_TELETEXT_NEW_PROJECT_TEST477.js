/* TEST477: native New Project preset for a single Teletext page.
 * "teletext" is a dialog choice only. The saved editor mode remains Text Mode.
 * No changes to the existing PETSCII, Text Mode, or Vector project routes. */
(function(root){
  'use strict';
  if(typeof NewProjectDialog==='undefined'||typeof UI==='undefined'||root.RICO_TEST477_NEW_PROJECT)return;
  var proto=NewProjectDialog.prototype;
  var originalShow=proto.show,originalSetMode=proto.setMode,originalCreate=proto.createNewProject;
  var props=['mode','tileSetId','tileSetName','tileSet','tileSetCreated','colorPaletteId','colorPaletteName','colorPalette','colorPaletteCreated'];
  var fields=['#newProjectWidth','#newProjectHeight','#newProjectTileRotate','#newProjectTileFlip'];
  var labels=['#newProjectTileSet','#newProjectColorPalette'];
  var choose=['#newProjectChooseTileSetButton','#newProductChooseColourPaletteButton'];
  var saved=new WeakMap();
  var radio='<label class="rb-container" style="margin-left:10px;margin-bottom:0"><input type="radio" name="newProjectMode" value="teletext"><span class="rb-label">TELETEXT</span><span class="checkmark"></span></label>';

  // Inject into the native HTML before its own ready handler attaches radio events.
  // The temporary UI.create wrapper is installed only during native dialog construction.
  function inject(html,mobile){
    var needle='<span class="rb-label">Vector Mode</span><span class="checkmark"></span></label>';
    if(html.indexOf('name="newProjectMode"')<0||html.indexOf(needle)<0||html.indexOf('value="teletext"')>=0)return html;
    var addition=mobile?'</div><div style="margin-bottom:8px">'+radio.replace('margin-left:10px;',''):radio;
    return html.replace(needle,needle+addition);
  }
  proto.show=function(){
    if(this.uiComponent!==null)return originalShow.apply(this,arguments);
    var create=UI.create,mobile=UI.isMobile.any();
    UI.create=function(type,args){
      if(type==='UI.Dialog'&&args&&args.id==='newProjectDialog'){
        args=Object.assign({},args,mobile?{height:args.height+34}:{width:Math.max(args.width,480)});
      }else if(type==='UI.HTMLPanel'&&args&&typeof args.html==='string'){
        var html=inject(args.html,mobile);
        if(html!==args.html)args=Object.assign({},args,{html:html});
      }
      return create.call(this,type,args);
    };
    try{return originalShow.apply(this,arguments);}
    finally{UI.create=create;}
  };
  function capture(dialog){
    var s={props:{},fields:[],labels:[],choose:[],enableVisible:$('#enableFlipRotateRow').is(':visible')};
    props.forEach(function(p){s.props[p]=dialog[p];});
    fields.forEach(function(id){var el=$(id);s.fields.push({value:el.val(),checked:el.prop('checked'),disabled:el.prop('disabled')});});
    labels.forEach(function(id){s.labels.push($(id).html());});
    choose.forEach(function(id){s.choose.push($(id).css('display'));});
    return s;
  }
  function restore(dialog,s){
    props.forEach(function(p){dialog[p]=s.props[p];});
    fields.forEach(function(id,i){
      var el=$(id),f=s.fields[i];
      if(f.value!==undefined)el.val(f.value);
      if(f.checked!==undefined)el.prop('checked',f.checked);
      if(f.disabled!==undefined)el.prop('disabled',f.disabled);
    });
    labels.forEach(function(id,i){$(id).html(s.labels[i]);});
    choose.forEach(function(id,i){$(id).css('display',s.choose[i]||'');});
    if(s.enableVisible)$('#enableFlipRotateRow').show();else $('#enableFlipRotateRow').hide();
  }
  proto.setMode=function(mode){
    if(mode!=='teletext'){
      var s=saved.get(this);
      if(s){restore(this,s);saved.delete(this);}
      return originalSetMode.apply(this,arguments);
    }
    if(!saved.has(this))saved.set(this,capture(this));
    this.mode='teletext';
    this.tileSetId='teletext_12x20';this.tileSetName='Teletext';this.tileSet=null;this.tileSetCreated=false;
    this.colorPaletteId='teletext';this.colorPaletteName='Teletext';this.colorPalette=null;this.colorPaletteCreated=false;
    $('#newProjectTileSet').html('Teletext (12×20)');
    $('#newProjectColorPalette').html('Teletext (8 colours)');
    $('#newProjectWidth').val(40).prop('disabled',true);
    $('#newProjectHeight').val(25).prop('disabled',true);
    $('#newProjectTileRotate,#newProjectTileFlip').prop('checked',false).prop('disabled',true);
    $('#enableFlipRotateRow').hide();
    choose.forEach(function(id){$(id).hide();});
  };
  proto.createNewProject=function(){
    if($('input[name=newProjectMode]:checked').val()!=='teletext')return originalCreate.apply(this,arguments);
    g_app.newProject({
      screenMode:'textmode',width:40,height:25,
      tileSetPresetId:'teletext_12x20',tileSetName:'Teletext',tileSetCreated:false,tileSet:null,
      colorPalettePresetId:'teletext',colorPaletteName:'Teletext',colorPalette:null,
      canFlipTile:false,canRotateTile:false
    },function(){
      // Native loadScreen resets the brush after layer selection. Finalize only
      // this freshly created project, never an existing Teletext document.
      var ed=g_app.textModeEditor,tt=root.RICO_TEST468_TELETEXT;
      if(!tt||!ed||!ed.layers||!ed.tileSetManager||!tt.isTeletext(ed.tileSetManager.getCurrentTileSet()))return;
      tt.sync(ed);
      var layer=ed.layers.getSelectedLayerObject();
      if(!layer||layer.getType()!=='grid')return;
      layer.defaultBackgroundColor=0;
      ed.setBackgroundColor(0);
      ed.setBorderColor(0);
      ed.currentTile.setBGColor(0,{force:true,update:false});
      ed.currentTile.setColor(7);
      ed.syncColorPickers();
      ed.graphic.invalidateAllCells();
      ed.graphic.redraw({allCells:true});
      if(root.RICO_TEST475_DOCK)root.RICO_TEST475_DOCK.sync(ed);
    });
  };
  root.RICO_TEST477_NEW_PROJECT={version:477,inject:inject};
  console.info('[TEST477] New Project: TELETEXT preset, 40×25, 8 colours, normal/double-height index.');
})(typeof window!=='undefined'?window:globalThis);
