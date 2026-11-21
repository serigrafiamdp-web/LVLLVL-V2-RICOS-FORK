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
  if(!layer||typeof layer.getCell!=='function'||!Array.isArray(layer.frames))
    return{ok:false,error:'A Grid layer with loaded frames is required.'};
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
/* TEST394 — Center existing Screen by rebalancing its added margins.
 * The original TEST388-393 camera-only and setCell approaches failed to
 * visibly reposition the original Screen in the native static editor.
 * Use LVLLVL Graphic.setGridDimensions({same width,height,offsetX,offsetY}),
 * which physically rebases all grid layer content and triggers the native
 * canvas redraw. Preserve every scrolling frame's WHOLE source map, since
 * a width-preserving translation would otherwise crop its edge cells.
 * Then update the ORIGINAL Rico's Window Dimensions settings to 6/6 for
 * a 52-wide Screen with a 40-wide viewport. No separate UI/style.
 */
function centerWindow388(t,g){
  var plan=planCenter389(t,g);
  if(!plan.ok)return plan;
  var w=plan.width,h=plan.height,dx=plan.dx,dy=plan.dy;
  var viewW=Math.min(40,w),viewH=Math.min(25,h);
  var x0=Math.floor((w-viewW)/2),y0=Math.floor((h-viewH)/2);
  var api=window.RICO_TEST75_WINDOW_DIMENSION;
  var references=[];
  try{
    var records=t.layers&&t.layers.getLayers?t.layers.getLayers():null;
    if(records&&records.length){
      for(var li=0;li<records.length;li++){
        var record=records[li];
        if(record.type!=='grid')continue;
        var layer=t.layers.getLayerObject(record.layerId);
        if(!layer||!layer.frames)continue;
        references.push(layer);
      }
    }else{
      var selected=t.layers&&t.layers.getSelectedLayerObject&&t.layers.getSelectedLayerObject();
      if(selected&&selected.frames)references.push(selected);
    }
  }catch(err){return{ok:false,error:'Cannot locate the artwork layers: '+(err&&err.message||err)};}
  if(!references.length)return{ok:false,error:'No Grid layer is available.'};
  var previousRects=[],savedScroll=[],snapshots=[];
  try{
    for(var f=0;f<g.frames.length;f++){
      var fr=g.frames[f],win=api&&api.getConfig?api.getConfig(g,f):fr.ricoWindowDimensionV1,
          area=api&&api.getScrollArea?api.getScrollArea(g,f):fr.ricoScrollAreaV1;
      previousRects[f]={window:win&&Object.assign({},win),area:area&&Object.assign({},area)};
    }
    // Preflight the FULL live map, including colors and secondary Grid layers.
    // An out-of-bounds move is rejected rather than dropping a character.
    for(var lj=0;lj<references.length;lj++){
      var layer=references[lj],blankId=Number.isInteger(layer.blankTileId)?layer.blankTileId:0;
      var backup={layer:layer,frames:[]};snapshots.push(backup);
      for(var fi=0;fi<g.frames.length;fi++){
        var record=layer.frames[fi];
        if(!record||!Array.isArray(record.data)||record.data.length!==h)
          return{ok:false,error:'Frame '+(fi+1)+' is not loaded as a complete Grid.'};
        var data=record.data;
        backup.frames[fi]=data;
        if(plan.scrollFrames.indexOf(fi)>=0){
          savedScroll.push({layer:layer,frame:fi,data:data});
          continue;
        }
        if(!dx&&!dy)continue;
        for(var yy=0;yy<h;yy++){
          var row=data[yy];
          if(!Array.isArray(row)||row.length!==w)
            return{ok:false,error:'Frame '+(fi+1)+' has incomplete rows.'};
          for(var xx=0;xx<w;xx++){
            var cell=row[xx];if(!cell)continue;
            var significant=Number(cell.t)!==blankId||
              (Number.isInteger(cell.bc)&&cell.bc!==-1)||
              (Number.isInteger(cell.fc)&&cell.fc!==0&&cell.t!==blankId);
            if(significant&&(xx+dx<0||xx+dx>=w||yy+dy<0||yy+dy>=h))
              return{ok:false,error:'Frame '+(fi+1)+' would lose edge cells; centering stopped.'};
          }
        }
      }
    }
  }catch(err){return{ok:false,error:'Cannot inspect all frames: '+(err&&err.message||err)};}
  var moved=false;
  try{
    if(dx||dy){
      if(typeof g.setGridDimensions!=='function')
        return{ok:false,error:'Native Screen resizing is not available.'};
      g.setGridDimensions({width:w,height:h,offsetX:dx,offsetY:dy});
      moved=true;
      // The native Screen-resize creates new grids for ALL frames. Restore
      // the original full scrolling maps (with all 52 source columns).
      for(var si=0;si<savedScroll.length;si++){
        var rec=savedScroll[si];
        if(!rec.layer.frames[rec.frame])throw Error('Scroll frame was lost by native resize.');
        rec.layer.frames[rec.frame].data=rec.data;
      }
    }
    for(var n=0;n<g.frames.length;n++){
      var fr=g.frames[n];
      // Keep each frame's chosen C64 geometry (38x24, 40x24, 40x25).
      // Only rebalance its margins; do not force all projects to 40x25.
      var origW=previousRects[n]&&previousRects[n].window||{};
      var fw=Math.max(1,Math.min(40,w,Number(origW.width)||viewW));
      var fh=Math.max(1,Math.min(25,h,Number(origW.height)||viewH));
      var fx=Math.floor((w-fw)/2),fy=Math.floor((h-fh)/2);
      fr.ricoWindowDimensionV1={
        version:1,x:fx,y:fy,width:fw,height:fh,clearOutside:false
      };
      // Use the original Rico's Window Dimensions fields on every frame.
      // Static frames have no scroll source outside the viewport.
      if(plan.scrollFrames.indexOf(n)<0){
        fr.ricoScrollAreaV1={
          version:1,x:fx,y:fy,width:fw,height:fh,clearOutside:false
        };
      }else{
        var original=previousRects[n].area||{
          x:0,y:0,width:w,height:h
        };
        var ax=Math.min(original.x,fx),ay=Math.min(original.y,fy);
        var rx=Math.max(original.x+original.width,fx+fw);
        var ry=Math.max(original.y+original.height,fy+fh);
        fr.ricoScrollAreaV1={version:1,x:ax,y:ay,
          width:Math.min(w,rx)-ax,height:Math.min(h,ry)-ay,
          clearOutside:false};
      }
    }
    // Verify actual native layer backing data; any post-resize cached Grid
    // references or failed transfer should reject the operation.
    for(var vs=0;vs<references.length;vs++){
      var layer=references[vs],original=snapshots[vs].frames;
      for(var vi=0;vi<g.frames.length;vi++){
        if(plan.scrollFrames.indexOf(vi)>=0){
          if(layer.frames[vi].data!==original[vi])
            throw Error('The scroll-source map was not preserved.');
          continue;
        }
        if(!moved)continue;
        var old=original[vi],now=layer.frames[vi].data;
        // Compare several source cells, including the corners, to ensure
        // the same actual native resize is visible to the renderer.
        for(var vy=0;vy<h;vy+=Math.max(1,Math.floor((h-1)/3))){
          for(var vx=0;vx<w;vx+=Math.max(1,Math.floor((w-1)/4))){
            var tx=vx+dx,ty=vy+dy;
            if(tx<0||tx>=w||ty<0||ty>=h)continue;
            var a=old[vy][vx],b=now[ty][tx];
            if(!a||!b||a.t!==b.t||a.fc!==b.fc||a.bc!==b.bc)
              throw Error('Native resize verification failed on Frame '+(vi+1)+'.');
          }
        }
      }
    }
  }catch(err){
    // Restore source data and frame geometry when the native operation fails.
    for(var bi=0;bi<snapshots.length;bi++){
      var snap=snapshots[bi];
      for(var bfi=0;bfi<snap.frames.length;bfi++)
        if(snap.layer.frames[bfi])snap.layer.frames[bfi].data=snap.frames[bfi];
    }
    for(var pi=0;pi<previousRects.length;pi++){
      var before=previousRects[pi];if(!g.frames[pi])continue;
      if(before.window)g.frames[pi].ricoWindowDimensionV1=before.window;
      if(before.area)g.frames[pi].ricoScrollAreaV1=before.area;
    }
    try{g.invalidateAllCells();g.redraw({allCells:true});}catch(_){}
    return{ok:false,error:'Could not rebalance the Screen: '+(err&&err.message||err)};
  }
  try{
    if(typeof t.modified==='function')t.modified();
    if(typeof g.invalidateAllCells==='function')g.invalidateAllCells();
    if(typeof g.redraw==='function')g.redraw({allCells:true});
    if(t.frames&&t.frames.updateFrameInfo)t.frames.updateFrameInfo();
  }catch(err){console.warn('[RICO TEST394] refresh',err);}
  centerResult388={status:moved?'SCREEN BALANCED':'WINDOW CENTERED',
    shiftX:dx,shiftY:dy,windowLeft:x0,windowRight:w-x0-viewW,
    movedFrames:plan.staticFrames.length,
    scrollPreserved:plan.scrollFrames.length,
    nativeResize:moved,margins:plan.margins};
  console.info('[RICO TEST394] Native Screen rebalanced + Window Dimensions aligned',centerResult388);
  return{ok:true,reference:plan.reference,dx:dx,dy:dy,frames:plan.staticFrames.length,
    scrollFrames:plan.scrollFrames.length,windowLeft:x0,
    windowRight:w-x0-viewW,margins:plan.margins,nativeResize:moved};
}
// TEST395 — The native grid canvas keeps a separate pan/camera position.
 // Saving Window X=6 while the canvas is panned will NOT visibly center the
 // artwork. Align the actual live viewport to the Window after saving it.
 // Never alter zoom, pixels, charset, scroll motion or existing UI.
function centerEditorViewport395(t,g){
  var cv=t&&t.gridView2d;
  if(!cv||typeof cv.setCameraPosition!=='function')
    return{ok:false,error:'The native workspace camera is not ready.'};
  var current=g.getCurrentFrame?g.getCurrentFrame():0;
  var frame=g.frames[current];
  if(!frame||!frame.ricoWindowDimensionV1)
    return{ok:false,error:'The frame has no Window Dimensions.'};
  var view=frame.ricoWindowDimensionV1;
  var gw=g.getGridWidth(),gh=g.getGridHeight();
  var fullWidth=g.getGraphicWidth?g.getGraphicWidth():gw*8;
  var fullHeight=g.getGraphicHeight?g.getGraphicHeight():gh*8;
  var px=fullWidth/gw,py=fullHeight/gh;
  // GridView2d's camera is measured in unscaled pixels relative to
  // the center of the whole Screen, with inverted Y.
  var desiredX=((view.x+view.width/2)-gw/2)*px;
  var desiredY=(gh/2-(view.y+view.height/2))*py;
  var old=cv.getCameraPosition?cv.getCameraPosition():cv.camera&&cv.camera.position||{x:0,y:0};
  var before={x:Number(old.x)||0,y:Number(old.y)||0};
  cv.setCameraPosition(desiredX,desiredY);
  var after=cv.getCameraPosition?cv.getCameraPosition():cv.camera&&cv.camera.position||{x:desiredX,y:desiredY};
  var verified=!!after&&Math.abs(Number(after.x)-desiredX)<0.01&&
    Math.abs(Number(after.y)-desiredY)<0.01;
  if(!verified)return{ok:false,error:'Workspace camera did not accept the centered position.'};
  try{
    if(typeof g.invalidateAllCells==='function')g.invalidateAllCells();
    if(typeof g.redraw==='function')g.redraw({allCells:true});
    if(typeof cv.draw==='function')cv.draw({allCells:true});
  }catch(err){console.warn('[RICO TEST395] Main workspace redraw',err);}
  return{ok:true,from:before,to:{x:desiredX,y:desiredY},frame:current,
    window:view,moved:Math.abs(before.x-desiredX)>0.01||Math.abs(before.y-desiredY)>0.01};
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
  // If the user is currently on the full scrolling frame, inspect the
  // first static frame, because the scrolling source must remain complete.
  try{
    var selected=g.getCurrentFrame?g.getCurrentFrame():-1;
    if(plan.scrollFrames.indexOf(selected)>=0&&t.frames&&t.frames.gotoFrame)
      t.frames.gotoFrame(plan.reference);
  }catch(err){console.warn('[TEST395] static preview',err);}
  var viewResult=centerEditorViewport395(t,g);
  if(!viewResult.ok){
    centerResult388.workspaceError=viewResult.error;
    $('#ricoDimCenterStatus388').text(
      'Window Dimensions saved. '+viewResult.error
    ).css('color','#e8ae68');
    return;
  }
  centerResult388.workspace=viewResult;
  $('#ricoDimCenterStatus388').text(
    'Window Dimensions centered. Left '+done.windowLeft+
    ', Right '+done.windowRight+'. Workspace recentered.'
  ).css('color','#9cddaa');
  if(window.UI&&UI.closeDialog)UI.closeDialog();
  // Native UI.Dialog closing is asynchronous in some layouts. Run the
  // same camera alignment again after the overlay has been dismissed.
  if(typeof requestAnimationFrame==='function')
    requestAnimationFrame(function(){centerEditorViewport395(t,g);});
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
  version:395,findReference:artTarget388,plan:planCenter389,center:centerWindow388,
  alignWorkspace:centerEditorViewport395,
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
