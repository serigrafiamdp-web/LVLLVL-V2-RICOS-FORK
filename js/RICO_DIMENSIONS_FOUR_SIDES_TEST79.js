(function(){
'use strict';
if(typeof Editor==='undefined'||typeof Graphic==='undefined'){console.error('[RICO TEST79] Dimensions dependencies missing');return;}

var dialog=null,activeEditor=null,currentSize={width:40,height:25};
// TEST388: Center the *visible artwork*, not the mathematical Screen midpoint.
// The same C64 Window origin is applied to every frame; tiles/colors remain in
// place and Scroll Areas are extended only when necessary to contain it.
var centerArtworkRequested388=false;
var centerResult388={status:'IDLE',anchorFrame:-1,windowX:null,windowY:null};
function artTarget388(t,g){
  var scan=window.RICO_TEST177_ART_FIT;
  if(!scan||typeof scan.scan!=='function')return{ok:false,error:'Auto Fit to Art is unavailable.'};
  var count=g.frames&&g.frames.length||0,chosen=null,fallback=null;
  // The early static drawing establishes the original subject position;
  // the final scrolling scene can legitimately occupy the entire Screen.
  for(var i=0;i<count;i++){
    var f=g.frames[i]||{},result=scan.scan(t,i,'scroll');
    if(!result||!result.ok||!result.rect)continue;
    var r=result.rect;
    var item={frame:i,rect:r,count:result.count||0};
    if(!fallback)fallback=item;
    if(!(f.ricoMapScrollV1&&f.ricoMapScrollV1.type) && r.width<=40&&r.height<=25){chosen=item;break;}
  }
  chosen=chosen||fallback;
  if(!chosen)return{ok:false,error:'No visible artwork was found.'};
  return{ok:true,frame:chosen.frame,rect:chosen.rect};
}
// TEST389: TEST388 adjusted only Rico's Window. Static frames render the
// entire Screen, ignoring that window. Move their ACTUAL cells and colors;
// keep any scrolling frame's full source map intact and move its camera
// instead. This prevents cropping world map columns on the final frame.
function blankTile389(layer){
  var ts=layer.getTileSet&&layer.getTileSet();
  var tiles=ts&&ts.tileData||[];
  for(var k=0;k<tiles.length;k++){
    var pix=tiles[k]&&tiles[k].data&&tiles[k].data[0];
    if(pix&&pix.length===64&&!pix.some(function(v){return !!v;}))return k;
  }
  return -1;
}
function planCenter389(t,g){
  var art=artTarget388(t,g);if(!art.ok)return art;
  var layer=t.layers&&t.layers.getSelectedLayerObject&&t.layers.getSelectedLayerObject();
  if(!layer||typeof layer.getCell!=='function'||typeof layer.setCell!=='function')
    return{ok:false,error:'A grid layer with editable cells is required.'};
  var w=g.getGridWidth(),h=g.getGridHeight();
  var tile=blankTile389(layer);
  if(tile<0)return{ok:false,error:'A blank character is required to shift the artwork safely.'};
  var blank={t:tile,fc:0,bc:-1};
  var r=art.rect,viewW=Math.min(40,w),viewH=Math.min(25,h);
  // TEST391: balance the ACTUAL occupied 40-column picture against the
  // 52-column Screen. Do not center a single character (TEST388/390).
  // The final shift is computed after all static frames are inspected.
  var wantX=0,wantY=0;
  var staticFrames=[],scrollFrames=[],snapshots={},minX=w,minY=h,maxX=-1,maxY=-1;
  // Read/copy all cells before ANY mutations. This also ensures the source
  // remains stable while writing overlapping shifted destinations.
  for(var f=0;f<g.frames.length;f++){
    var scroll=!!(g.frames[f].ricoMapScrollV1&&g.frames[f].ricoMapScrollV1.type);
    if(scroll){scrollFrames.push(f);continue;}
    staticFrames.push(f);
    var rows=[];
    for(var y=0;y<h;y++){
      var row=[];
      for(var x=0;x<w;x++){
        var raw=layer.getCell({x:x,y:y,frame:f});
        var c=raw&&raw!==false?Object.assign({},raw):Object.assign({},blank);
        row.push(c);
        // Treat blank character cells with deliberately colored backgrounds
        // as significant; moving them must not silently discard colors.
        var meaningful=c.t!==tile||Number(c.fc)!==0||
          (typeof c.bc!=='undefined'&&Number(c.bc)!==-1);
        if(meaningful){
          minX=Math.min(minX,x);maxX=Math.max(maxX,x);
          minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
      }
      rows.push(row);
    }
    snapshots[f]=rows;
  }
  if(!staticFrames.length)return{ok:false,error:'No static frames found; Center Artwork cannot move a scrolling map.'};
  if(maxX<0)return{ok:false,error:'The static frames contain no visible or colored cells.'};
  var occupiedW=maxX-minX+1,occupiedH=maxY-minY+1;
  var balancedLeft=Math.floor((w-occupiedW)/2);
  var balancedTop=Math.floor((h-occupiedH)/2);
  wantX=balancedLeft-minX;
  wantY=balancedTop-minY;
  // Never discard meaningful characters, per-cell foreground or background
  // information at the Screen edges.
  var dx=Math.max(-minX,Math.min(w-1-maxX,wantX));
  var dy=Math.max(-minY,Math.min(h-1-maxY,wantY));
  var margins={before:{left:minX,right:w-1-maxX,top:minY,bottom:h-1-maxY},
    after:{left:minX+dx,right:w-1-maxX-dx,top:minY+dy,bottom:h-1-maxY-dy},
    occupied:{width:occupiedW,height:occupiedH}};
  var api=window.RICO_TEST75_WINDOW_DIMENSION;
  var camera={};
  for(var si=0;si<scrollFrames.length;si++){
    var n=scrollFrames[si],fr=g.frames[n];
    var old=api&&api.getConfig?api.getConfig(g,n):fr.ricoWindowDimensionV1;
    var ww=Math.min(w,Math.max(1,Number(old&&old.width)||viewW));
    var hh=Math.min(h,Math.max(1,Number(old&&old.height)||viewH));
    // The large scrolling map stays untouched; begin at the same balanced
    // viewport position as the previous static frames.
    var cx=Math.floor((w-ww)/2),cy=Math.floor((h-hh)/2);
    camera[n]={version:1,x:cx,y:cy,width:ww,height:hh,clearOutside:false};
  }
  return{ok:true,reference:art.frame,dx:dx,dy:dy,staticFrames:staticFrames,
    scrollFrames:scrollFrames,camera:camera,snapshots:snapshots,blank:blank,
    width:w,height:h,limited:dx!==wantX||dy!==wantY,margins:margins};
}
/* TEST393 — native document-frame centering, no drawing-tool restriction.
 * LVLLVL GridLayer.setCell silently ignores writes while Marquee selection
 * is active. TEST389-392 relied on it, so a valid geometry calculation could
 * still leave the actual editor artwork unchanged.
 * Work on the real layer.frames[n].data arrays directly, just as
 * GridLayer.setGridDimensions does. Preserve every property of source cells,
 * keep full scrolling frames and all 52 source columns untouched, mark the
 * project modified, invalidate layer canvases and force a native redraw.
 */
function centerWindow388(t,g){
  var plan=planCenter389(t,g);
  if(!plan.ok)return plan;
  var layer=t&&t.layers&&t.layers.getSelectedLayerObject&&t.layers.getSelectedLayerObject();
  if(!layer||!layer.frames)return{ok:false,error:'The active Grid layer is unavailable.'};
  var allStatic=plan.staticFrames,changes=[],newData={},oldData={};
  var blankId=Number.isInteger(layer.blankTileId)?layer.blankTileId:plan.blank.t;
  var blankColor=0;
  try{
    var first=layer.frames[allStatic[0]].data[0][0];
    if(first&&Number.isInteger(first.fc))blankColor=first.fc;
  }catch(_){}
  function makeBlank(){
    return{t:blankId,fc:blankColor,bc:-1,rz:0,fh:0,fv:0};
  }
  function value(c,key,def){return typeof c[key]==='undefined'?def:c[key];}
  function record(x,y,frame,oldCell,newCell){
    return{x:x,y:y,frame:frame,layerRef:layer.layerRef,
      oldCharacter:oldCell.t,newCharacter:newCell.t,
      oldColor:oldCell.fc,newColor:newCell.fc,
      oldBgColor:oldCell.bc,newBgColor:newCell.bc,
      oldRz:value(oldCell,'rz',0),newRz:value(newCell,'rz',0),
      oldFh:value(oldCell,'fh',0),newFh:value(newCell,'fh',0),
      oldFv:value(oldCell,'fv',0),newFv:value(newCell,'fv',0),
      oldRx:value(oldCell,'rx',0),newRx:value(newCell,'rx',0),
      oldRy:value(oldCell,'ry',0),newRy:value(newCell,'ry',0),
      oldB:value(oldCell,'b',false),newB:value(newCell,'b',false)};
  }
  try{
    // Prepare complete new data BEFORE modifying any live frames.
    for(var j=0;j<allStatic.length;j++){
      var n=allStatic[j],frame=layer.frames[n],original=frame&&frame.data;
      if(!Array.isArray(original)||original.length!==plan.height||
        !original[0]||original[0].length!==plan.width)
        return{ok:false,error:'Frame '+(n+1)+' has an unsupported cell grid.'};
      oldData[n]=original;
      var shifted=[];
      for(var y=0;y<plan.height;y++){
        var row=[];
        for(var x=0;x<plan.width;x++){
          var px=x-plan.dx,py=y-plan.dy;
          var cell=(px>=0&&py>=0&&px<plan.width&&py<plan.height)?
            original[py][px]:null;
          var next=cell?Object.assign({},cell):makeBlank();
          row.push(next);
          var prev=original[y][x];
          if(prev&&(prev.t!==next.t||prev.fc!==next.fc||
              prev.bc!==next.bc||prev.rz!==next.rz||
              prev.fh!==next.fh||prev.fv!==next.fv||
              prev.b!==next.b||prev.rx!==next.rx||prev.ry!==next.ry))
            changes.push(record(x,y,n,prev,next));
        }
        shifted.push(row);
      }
      newData[n]=shifted;
    }
  }catch(err){
    return{ok:false,error:'Cannot prepare the artwork: '+(err&&err.message||err)};
  }
  var history=t.history,historyStarted=false;
  try{
    if(changes.length&&history&&history.startEntry&&history.endEntry){
      history.startEntry('Center Artwork (Rico Screen Dimensions)');
      historyStarted=true;
      // The planned move writes each destination once: append native
      // setCell undo records in O(n), rather than O(n^2) addAction dedupe.
      if(Array.isArray(history.changes)){
        for(var ci=0;ci<changes.length;ci++)
          history.changes.push({name:'setCell',params:changes[ci]});
      }else if(typeof history.addAction==='function'){
        for(var ai=0;ai<changes.length;ai++)
          history.addAction('setCell',changes[ai]);
      }
    }
    for(var k=0;k<allStatic.length;k++){
      var frameNo=allStatic[k];
      layer.frames[frameNo].data=newData[frameNo];
    }
    // Verify live backing storage: the exporter and editor read this exact
    // array. Comparing a nonblank source cell also catches silent no-ops.
    var probeFound=false;
    for(var z=0;z<allStatic.length&&!probeFound;z++){
      var idx=allStatic[z],old=oldData[idx];
      for(var yy=0;yy<plan.height&&!probeFound;yy++)for(var xx=0;xx<plan.width;xx++){
        if(!old[yy][xx]||old[yy][xx].t===blankId)continue;
        var tx=xx+plan.dx,ty=yy+plan.dy;
        if(tx<0||ty<0||tx>=plan.width||ty>=plan.height)continue;
        var actual=layer.getCell({x:tx,y:ty,frame:idx});
        if(!actual||actual.t!==old[yy][xx].t||actual.fc!==old[yy][xx].fc||
          actual.bc!==old[yy][xx].bc)
          throw Error('The grid did not accept the shifted cells.');
        probeFound=true;break;
      }
    }
    if(!probeFound&&!changes.length){
      // Already balanced: the C64 viewport can still be repositioned.
    }else if(!probeFound)throw Error('No source cells could be verified.');
  }catch(err){
    for(var bk=0;bk<allStatic.length;bk++){
      var id=allStatic[bk];
      if(oldData[id]&&layer.frames[id])layer.frames[id].data=oldData[id];
    }
    if(historyStarted&&history.changes)history.changes.length=0;
    if(historyStarted)try{history.endEntry();}catch(_){}
    return{ok:false,error:'Could not update live frames: '+(err&&err.message||err)};
  }
  if(historyStarted)try{history.endEntry();}catch(err){console.warn('[TEST393] History save',err);}
  var api=window.RICO_TEST75_WINDOW_DIMENSION;
  for(var fi=0;fi<g.frames.length;fi++){
    var fr=g.frames[fi],scroll=plan.scrollFrames.indexOf(fi)>=0;
    var oldW=api&&api.getConfig?api.getConfig(g,fi):fr.ricoWindowDimensionV1;
    var vw=Math.max(1,Math.min(plan.width,Number(oldW&&oldW.width)||40));
    var vh=Math.max(1,Math.min(plan.height,Number(oldW&&oldW.height)||25));
    // C64 export uses a centered 40x25 viewport; the editor's static
    // Screen is balanced physically by the direct data move above.
    var win=scroll?plan.camera[fi]:{
      version:1,x:Math.floor((plan.width-vw)/2),
      y:Math.floor((plan.height-vh)/2),width:vw,height:vh,clearOutside:false
    };
    fr.ricoWindowDimensionV1=win;
    if(scroll){
      var oldArea=api&&api.getScrollArea?api.getScrollArea(g,fi):fr.ricoScrollAreaV1;
      var ar=oldArea||{x:0,y:0,width:plan.width,height:plan.height};
      var ax=Math.min(ar.x,win.x),ay=Math.min(ar.y,win.y);
      var rx=Math.max(ar.x+ar.width,win.x+win.width);
      var ry=Math.max(ar.y+ar.height,win.y+win.height);
      fr.ricoScrollAreaV1={version:1,x:ax,y:ay,
        width:Math.min(plan.width,rx)-ax,height:Math.min(plan.height,ry)-ay,
        clearOutside:false};
    }else{
      fr.ricoScrollAreaV1={version:1,x:win.x,y:win.y,
        width:win.width,height:win.height,clearOutside:false};
    }
  }
  function redraw393(){
    try{
      if(typeof layer.invalidateAllCells==='function')layer.invalidateAllCells();
      if(typeof g.invalidateAllCells==='function')g.invalidateAllCells();
      if(typeof g.redraw==='function')g.redraw({allCells:true});
      else if(t.gridView2d&&t.gridView2d.draw)t.gridView2d.draw({allCells:true});
    }catch(err){console.warn('[TEST393] redraw',err);}
  }
  try{if(typeof t.modified==='function')t.modified();}catch(err){}
  redraw393();
  // A second redraw AFTER closing the native UI.Dialog ensures the editor
  // canvas uses the freshly replaced live document frames.
  if(typeof requestAnimationFrame==='function'){
    requestAnimationFrame(function(){redraw393();});
  }
  centerResult388={status:changes.length?'ARTWORK SHIFTED':'ALREADY BALANCED',
    anchorFrame:plan.reference,shiftX:plan.dx,shiftY:plan.dy,
    movedFrames:allStatic.length,scrollFrames:plan.scrollFrames.length,
    cellChanges:changes.length,margins:plan.margins,storage:'layer.frames[].data',
    limited:plan.limited};
  console.info('[RICO TEST393] Native artwork data centered',centerResult388);
  return{ok:true,reference:plan.reference,dx:plan.dx,dy:plan.dy,
    frames:allStatic.length,cellChanges:changes.length,margins:plan.margins};
}
function requestCenterArtwork388(){
  var t=activeEditor&&activeEditor.textModeEditor,g=t&&t.graphic;
  centerResult388={status:'BUTTON CLICKED',clicks:(centerResult388.clicks||0)+1};
  if(!g){
    centerResult388.status='ERROR: NO ACTIVE GRID';
    $('#ricoDimCenterStatus388').text('No active Screen. Open a project and try again.')
      .css('color','#e8ae68');
    return;
  }
  $('#ricoDimCenterStatus388').text('Center Artwork: checking saved cells...')
    .css('color','#aaa');
  var d=normalize();
  // If the user is ADDING/removing columns/rows now, split that change
  // equally between opposing sides BEFORE calling native setGridDimensions.
  // Example: Right +12 => Left +6, Right +6. It is visible immediately
  // in the existing number fields and applied by the existing OK action.
  if(d.left||d.right||d.top||d.bottom){
    var hsum=d.left+d.right,vsum=d.top+d.bottom;
    $('#ricoDimLeft73').val(Math.floor(hsum/2));
    $('#ricoDimRight73').val(hsum-Math.floor(hsum/2));
    $('#ricoDimTop73').val(Math.floor(vsum/2));
    $('#ricoDimBottom73').val(vsum-Math.floor(vsum/2));
    centerArtworkRequested388=false;
    drawPreview();
    $('#ricoDimCenterStatus388').text(
      'Balanced expansion: Left '+Math.floor(hsum/2)+', Right '+
      (hsum-Math.floor(hsum/2))+', Top '+Math.floor(vsum/2)+
      ', Bottom '+(vsum-Math.floor(vsum/2))+'. Press OK to resize.'
    ).css('color','#9cddaa');
    return;
  }
  var plan=planCenter389(t,g);
  if(!plan.ok){
    centerArtworkRequested388=false;
    centerResult388={status:'ERROR',error:plan.error};
    $('#ricoDimCenterStatus388').text('Center Artwork: '+plan.error).css('color','#e8ae68');
    return;
  }
  // TEST390 applies at the moment of the click. TEST388/389 only queued
  // a move behind OK and gave no visual feedback in the actual editor.
  centerArtworkRequested388=false;
  var done=centerWindow388(t,g);
  if(!done.ok){
    centerResult388={status:'ERROR',error:done.error||'Could not center the artwork.'};
    $('#ricoDimCenterStatus388').text('Center Artwork: '+
      (done.error||'Could not center the artwork.'))
      .css('color','#e8ae68');
    return;
  }
  currentSize={width:g.getGridWidth(),height:g.getGridHeight()};
  $('#ricoDimCenterStatus388').text(
    'Screen margins balanced: Left '+done.margins.after.left+
    ', Right '+done.margins.after.right+'; '+done.dx+' columns moved.'
  ).css('color','#9cddaa');
  // When the current frame is the full scrolling map, its cells must remain
  // unshifted to avoid cropping. Show the first corrected static frame so
  // the user can immediately SEE the alignment in the actual work area.
  try{
    var cur=g.getCurrentFrame?g.getCurrentFrame():-1;
    if(plan.scrollFrames.indexOf(cur)>=0&&t.frames&&t.frames.gotoFrame)
      t.frames.gotoFrame(plan.reference);
  }catch(err){console.warn('[TEST393] frame navigation',err);}
  if(window.UI&&UI.closeDialog)UI.closeDialog();
  try{if(t.frames&&t.frames.updateFrameInfo)t.frames.updateFrameInfo();}catch(_){}
}


function clampInt(v,d){
  v=parseInt(v,10);
  return isNaN(v)?d:v;
}
function readDelta(id){
  return clampInt($(id).val(),0);
}
function normalize(changed){
  var left=readDelta('#ricoDimLeft73');
  var right=readDelta('#ricoDimRight73');
  var top=readDelta('#ricoDimTop73');
  var bottom=readDelta('#ricoDimBottom73');

  if(currentSize.width+left+right<1){
    if(changed==='left')left=1-currentSize.width-right;
    else right=1-currentSize.width-left;
  }
  if(currentSize.height+top+bottom<1){
    if(changed==='top')top=1-currentSize.height-bottom;
    else bottom=1-currentSize.height-top;
  }

  $('#ricoDimLeft73').val(left);
  $('#ricoDimRight73').val(right);
  $('#ricoDimTop73').val(top);
  $('#ricoDimBottom73').val(bottom);

  return {
    left:left,right:right,top:top,bottom:bottom,
    width:currentSize.width+left+right,
    height:currentSize.height+top+bottom
  };
}
function drawPreview(changed){
  var d=normalize(changed);
  $('#ricoDimComputed73').text('New Screen: '+d.width+' × '+d.height);

  var canvas=document.getElementById('ricoDimCanvas73');
  if(!canvas)return d;
  var ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);

  var oldX=d.left,oldY=d.top;
  var minX=Math.min(0,oldX),minY=Math.min(0,oldY);
  var maxX=Math.max(d.width,oldX+currentSize.width);
  var maxY=Math.max(d.height,oldY+currentSize.height);
  var spanW=Math.max(1,maxX-minX),spanH=Math.max(1,maxY-minY);
  var pad=18,scale=Math.min((canvas.width-pad*2)/spanW,(canvas.height-pad*2)/spanH);
  var ox=(canvas.width-spanW*scale)/2-minX*scale;
  var oy=(canvas.height-spanH*scale)/2-minY*scale;

  ctx.fillStyle='#777';
  ctx.fillRect(ox+oldX*scale,oy+oldY*scale,currentSize.width*scale,currentSize.height*scale);
  ctx.strokeStyle='#aaa';
  ctx.lineWidth=1;
  ctx.strokeRect(ox+oldX*scale+0.5,oy+oldY*scale+0.5,currentSize.width*scale-1,currentSize.height*scale-1);

  ctx.save();
  ctx.globalAlpha=0.45;
  ctx.fillStyle='#222';
  ctx.fillRect(ox,oy,d.width*scale,d.height*scale);
  ctx.restore();
  ctx.strokeStyle='#eee';
  ctx.lineWidth=2;
  ctx.strokeRect(ox+0.5,oy+0.5,d.width*scale-1,d.height*scale-1);

  return d;
}
function applyResize(){
  var t=activeEditor&&activeEditor.textModeEditor,g=t&&t.graphic;
  if(!g)return;
  var d=drawPreview();
  if(d.width<1||d.height<1)return;

  // A center-only action must not rebuild the existing Screen/cell storage.
  if(d.left||d.right||d.top||d.bottom){
    g.setGridDimensions({
      width:d.width,
      height:d.height,
      offsetX:d.left,
      offsetY:d.top
    });
  }
  if(centerArtworkRequested388){
    var centered=centerWindow388(t,g);
    if(!centered.ok){
      console.warn('[RICO TEST388] Could not center artwork:',centered.error);
      centerResult388={status:'ERROR',error:centered.error};
    }
    centerArtworkRequested388=false;
  }

  try{
    if(t.frames&&t.frames.updateFrameInfo)t.frames.updateFrameInfo();
  }catch(e){}
}
function resetDeltas(){
  $('#ricoDimLeft73,#ricoDimRight73,#ricoDimTop73,#ricoDimBottom73').val(0);
  centerArtworkRequested388=false;
  $('#ricoDimCenterStatus388').text('');
  drawPreview();
}
function ensureDialog(){
  if(dialog)return;
  dialog=UI.create('UI.Dialog',{id:'ricoDimensionsDialog73',title:"Rico's Screen Dimensions",width:510,height:520});
  var html='';
  html+='<div style="padding:16px 18px">';
  html+='<div id="ricoDimInfo73" style="text-align:center;color:#aaa;font-size:11px;margin-bottom:10px"></div>';
  html+='<div style="text-align:center;font-size:11px;color:#aaa;margin-bottom:12px">Positive values add rows/columns. Negative values remove them.</div>';

  html+='<div style="text-align:center;margin-bottom:8px"><label style="display:inline-block;width:70px">Top:</label><input id="ricoDimTop73" type="number" value="0" step="1" style="width:78px"></div>';
  html+='<div style="display:flex;align-items:center;justify-content:center;gap:12px">';
  html+='<div style="width:100px;text-align:right"><label>Left:</label><br><input id="ricoDimLeft73" type="number" value="0" step="1" style="width:78px;margin-top:4px"></div>';
  html+='<canvas id="ricoDimCanvas73" width="240" height="190" style="display:block"></canvas>';
  html+='<div style="width:100px;text-align:left"><label>Right:</label><br><input id="ricoDimRight73" type="number" value="0" step="1" style="width:78px;margin-top:4px"></div>';
  html+='</div>';
  html+='<div style="text-align:center;margin-top:8px"><label style="display:inline-block;width:70px">Bottom:</label><input id="ricoDimBottom73" type="number" value="0" step="1" style="width:78px"></div>';

  html+='<div id="ricoDimComputed73" style="margin-top:14px;text-align:center;font-weight:bold"></div>';
  html+='<div style="text-align:center;margin-top:12px;display:flex;justify-content:center;gap:9px"><div class="ui-button" id="ricoDimReset73">Reset changes</div><div class="ui-button" id="ricoDimCenterArtwork388" title="Center visible artwork inside the C64 Window">Center Artwork</div></div>';
  html+='<div id="ricoDimCenterStatus388" style="text-align:center;color:#aaa;font-size:11px;margin-top:6px"></div>';
  html+='<div style="margin-top:16px;color:#aaa;font-size:11px">This changes the real Screen dimensions for every frame. Adding/removing on Left or Top shifts existing content so the chosen edge is modified physically.</div>';
  html+='</div>';

  dialog.add(UI.create('UI.HTMLPanel',{html:html}));

  var ok=UI.create('UI.Button',{text:'OK',color:'primary'});
  dialog.addButton(ok);
  ok.on('click',function(){applyResize();UI.closeDialog();});

  var cancel=UI.create('UI.Button',{text:'Cancel',color:'secondary'});
  dialog.addButton(cancel);
  cancel.on('click',function(){UI.closeDialog();});

  // TEST392: HTMLPanel content is mounted only when UI.showDialog runs.
  // Binding to #ricoDimCenterArtwork388 here (as TEST388-391 did) runs
  // before that element exists, so click handlers were never installed.
  // The permanent document-level listeners below handle future mounts.
}
// TEST392 — Delegated listeners survive the async UI.HTMLPanel DOM mount.
// This is the core fix: previously all .on('click') calls occurred before
// the native dialog was shown, binding ZERO elements.
var test392Bound=false;
function bindDialogEvents392(){
  if(test392Bound)return;
  test392Bound=true;
  document.addEventListener('click',function(e){
    var target=e.target&&e.target.closest&&e.target.closest(
      '#ricoDimCenterArtwork388, #ricoDimReset73'
    );
    if(!target)return;
    e.preventDefault();
    e.stopPropagation();
    if(target.id==='ricoDimCenterArtwork388'){
      try{requestCenterArtwork388();}
      catch(err){
        var message=String(err&&err.message||err);
        centerResult388={status:'ERROR',error:message};
        $('#ricoDimCenterStatus388').text('Center Artwork: '+message)
          .css('color','#e8ae68');
        console.error('[RICO TEST392] Center Artwork click failed',err);
      }
    }else resetDeltas();
  },true);
  var fieldIds={ricoDimLeft73:'left',ricoDimRight73:'right',
    ricoDimTop73:'top',ricoDimBottom73:'bottom'};
  function inputChanged(e){
    var id=e.target&&e.target.id;
    if(!id||!Object.prototype.hasOwnProperty.call(fieldIds,id))return;
    drawPreview(fieldIds[id]);
  }
  document.addEventListener('input',inputChanged,true);
  document.addEventListener('change',inputChanged,true);
}
bindDialogEvents392();
function openDialog(editor){
  activeEditor=editor;
  var t=editor&&editor.textModeEditor,g=t&&t.graphic;
  if(!g)return;

  if(g.getType&&g.getType()==='sprite'){
    if(t.showDimensionsDialog)t.showDimensionsDialog();
    return;
  }

  ensureDialog();
  currentSize={width:g.getGridWidth(),height:g.getGridHeight()};
  $('#ricoDimInfo73').text('Current Screen: '+currentSize.width+' × '+currentSize.height);
  resetDeltas();
  UI.showDialog('ricoDimensionsDialog73');
  setTimeout(function(){drawPreview();},0);
}

if(!Editor.prototype.__ricoDimensions79){
  Editor.prototype.__ricoDimensions79=true;

  var oldBuild=Editor.prototype.buildInterface;
  Editor.prototype.buildInterface=function(){
    var r=oldBuild.apply(this,arguments),self=this;
    UI.on('ready',function(){
      try{
        if(!self.menuBar||!self.menuBar.menus)return;
        var screenMenu=null;
        for(var i=0;i<self.menuBar.menus.length;i++){
          if(self.menuBar.menus[i]&&self.menuBar.menus[i].label==='Screen'){screenMenu=self.menuBar.menus[i];break;}
        }
        if(!screenMenu)return;
        var item=screenMenu.getItem('file-dimensions');
        if(item&&item.setLabel){
          item.label="Rico's Screen Dimensions";
          item.setLabel("Rico's Screen Dimensions");
        }
      }catch(e){console.error('[RICO TEST79] menu rename failed',e);}
    });
    return r;
  };

  var oldMenuClick=Editor.prototype.menuClick;
  Editor.prototype.menuClick=function(menuItem){
    if(menuItem==='file-dimensions'){
      openDialog(this);
      return;
    }
    return oldMenuClick.apply(this,arguments);
  };
}

window.RICO_TEST388_CENTER_ARTWORK={
  version:393,findReference:artTarget388,plan:planCenter389,center:centerWindow388,
  request:requestCenterArtwork388,bindEvents:bindDialogEvents392,
  getState:function(){return centerResult388;}
};
window.RICO_TEST79_DIMENSIONS={
  fourSideResize:true,
  signedEdges:true,
  physicalScreenResize:true,
  leftTopShiftContent:true,
  nativeSpriteFallback:true
};
console.log("[RICO TEST79] Rico's Screen Dimensions: four-side signed Screen resize loaded");
})();
window.RICO_TEST73_DIMENSIONS=window.RICO_TEST79_DIMENSIONS;
