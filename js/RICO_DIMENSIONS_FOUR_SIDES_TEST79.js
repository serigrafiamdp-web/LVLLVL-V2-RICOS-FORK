(function(){
'use strict';
if(typeof Editor==='undefined'||typeof Graphic==='undefined'){console.error('[RICO TEST79] Dimensions dependencies missing');return;}

var dialog=null,activeEditor=null,currentSize={width:40,height:25};
// TEST388: Center the *visible artwork*, not the mathematical Screen midpoint.
// The same C64 Window origin is applied to every frame; tiles/colors remain in
// place and Scroll Areas are extended only when necessary to contain it.
var centerArtworkRequested388=false;
var centerDraft396=null;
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
/* TEST396 — Rebalance an already enlarged Screen through its ORIGINAL
 * left/right signed dimension controls. The TEST388–395 bug was measuring
 * blank cells painted with background colour, then claiming "balanced"
 * even when the VISIBLE character art remained at X28–31 on a 52-wide map.
 *
 * With an already enlarged 52×25 Screen:
 *   first visible art x28..31 => center art x24..27 => Left -4, Right +4
 * Controls show the proposed delta immediately; native Screen Dimensions
 * applies it only on the user's normal OK action. The scrolling final frame
 * is protected against clipping, and the original per-frame Window
 * Dimensions fields are updated afterwards.
 */
function planCenter396(t,g){
  if(!t||!g||!g.frames||!g.frames.length)
    return{ok:false,error:'No active Screen.'};
  var w=g.getGridWidth(),h=g.getGridHeight(),api=window.RICO_TEST177_ART_FIT;
  if(!api||typeof api.scan!=='function')
    return{ok:false,error:'Visible artwork detector is unavailable.'};
  var reference=null;
  for(var n=0;n<g.frames.length;n++){
    var f=g.frames[n],scroll=!!(f.ricoMapScrollV1&&f.ricoMapScrollV1.type);
    if(scroll)continue;
    var a=api.scan(t,n,'scroll');
    if(a&&a.ok&&a.rect&&a.rect.width>0&&a.rect.width<=w){
      reference={frame:n,rect:a.rect,count:a.count};
      break;
    }
  }
  if(!reference)return{ok:false,error:'No visible artwork found in static frames.'};
  var r=reference.rect;
  // Center REAL glyph pixels/tiles, not coloured blank cells or Window coords.
  var shiftX=Math.round((w-r.width)/2-r.x);
  return{ok:true,width:w,height:h,frame:reference.frame,
    rect:r,dx:shiftX,dy:0,windowX:Math.floor((w-Math.min(40,w))/2)};
}
function gridLayers396(t){
  var result=[],seen=[];
  if(!t||!t.layers)return result;
  var records=t.layers.getLayers&&t.layers.getLayers();
  if(records&&records.length){
    for(var j=0;j<records.length;j++){
      var record=records[j];
      if(record.type!=='grid')continue;
      var layer=t.layers.getLayerObject&&t.layers.getLayerObject(record.layerId);
      if(layer&&Array.isArray(layer.frames)&&seen.indexOf(layer)<0){
        result.push(layer);seen.push(layer);
      }
    }
  }
  if(!result.length){
    var layer=t.layers.getSelectedLayerObject&&t.layers.getSelectedLayerObject();
    if(layer&&Array.isArray(layer.frames))result.push(layer);
  }
  return result;
}
function significant396(c,blankId){
  if(!c)return false;
  // Per-cell backgrounds count as data even for a blank character.
  return c.t!==blankId||(typeof c.bc==='number'&&c.bc>=0)||
    (typeof c.fc==='number'&&c.fc!==0&&c.t!==blankId);
}
function inspectShift396(t,g,dx,dy){
  var layers=gridLayers396(t),w=g.getGridWidth(),h=g.getGridHeight();
  if(!layers.length)return{ok:false,error:'No Grid layer is loaded.'};
  for(var j=0;j<layers.length;j++){
    var layer=layers[j],blankId=Number.isInteger(layer.blankTileId)?layer.blankTileId:0;
    for(var n=0;n<g.frames.length;n++){
      if(g.frames[n].ricoMapScrollV1&&g.frames[n].ricoMapScrollV1.type)continue;
      var frame=layer.frames[n],data=frame&&frame.data;
      if(!Array.isArray(data)||data.length!==h)
        return{ok:false,error:'Frame '+(n+1)+' is not loaded.'};
      for(var y=0;y<h;y++){
        var row=data[y];
        if(!Array.isArray(row)||row.length!==w)
          return{ok:false,error:'Incomplete row in Frame '+(n+1)+'.'};
        for(var x=0;x<w;x++){
          var tx=x+dx,ty=y+dy;
          if(tx>=0&&tx<w&&ty>=0&&ty<h)continue;
          if(significant396(row[x],blankId))
            return{ok:false,error:'Frame '+(n+1)+
              ' has artwork or colours at the edge. Move cancelled to avoid cropping.'};
        }
      }
    }
  }
  return{ok:true,layers:layers};
}
function prepareCenter396(){
  var t=activeEditor&&activeEditor.textModeEditor,g=t&&t.graphic;
  if(!g){
    $('#ricoDimCenterStatus388').text('No active Screen.').css('color','#e8ae68');
    return;
  }
  var d=normalize();
  if(d.left||d.right||d.top||d.bottom){
    // Retain the existing 4-sided resize workflow. Balance NEW additions
    // using the same controls, and apply via the native OK action.
    var horizontal=d.left+d.right,vertical=d.top+d.bottom;
    var left=Math.floor(horizontal/2),top=Math.floor(vertical/2);
    $('#ricoDimLeft73').val(left);
    $('#ricoDimRight73').val(horizontal-left);
    $('#ricoDimTop73').val(top);
    $('#ricoDimBottom73').val(vertical-top);
    centerDraft396={kind:'expansion',screenWidth:g.getGridWidth(),
      screenHeight:g.getGridHeight(),reference:-1};
    drawPreview();
    centerResult388={status:'BALANCED PENDING RESIZE',left:left,
      right:horizontal-left,top:top,bottom:vertical-top};
    $('#ricoDimCenterStatus388').text(
      'Expansion balanced: Left '+left+', Right '+(horizontal-left)+
      '. Press OK to apply.'
    ).css('color','#9cddaa');
    return;
  }
  var p=planCenter396(t,g);
  if(!p.ok){
    centerDraft396=null;
    centerResult388={status:'ERROR',error:p.error};
    $('#ricoDimCenterStatus388').text(p.error).css('color','#e8ae68');
    return;
  }
  var guard=inspectShift396(t,g,p.dx,p.dy);
  if(!guard.ok){
    centerDraft396=null;
    centerResult388={status:'ERROR',error:guard.error};
    $('#ricoDimCenterStatus388').text(guard.error).css('color','#e8ae68');
    return;
  }
  centerDraft396={kind:'existing',screenWidth:p.width,
    screenHeight:p.height,reference:p.frame,
    expectedX:p.rect.x+p.dx,shift:p.dx};
  $('#ricoDimLeft73').val(p.dx);
  $('#ricoDimRight73').val(-p.dx);
  $('#ricoDimTop73').val(0);
  $('#ricoDimBottom73').val(0);
  drawPreview();
  centerResult388={status:'PENDING NATIVE RESIZE',referenceFrame:p.frame,
    artworkXBefore:p.rect.x,artworkXAfter:p.rect.x+p.dx,
    left:p.dx,right:-p.dx};
  $('#ricoDimCenterStatus388').text(
    'Artwork X '+p.rect.x+' → '+(p.rect.x+p.dx)+
    '. Left '+(p.dx>=0?'+':'')+p.dx+
    ', Right '+(-p.dx>=0?'+':'')+(-p.dx)+
    '. Press OK to apply.'
  ).css('color','#9cddaa');
}
function requestCenterArtwork388(){
  try{prepareCenter396();}
  catch(err){
    centerDraft396=null;
    centerResult388={status:'ERROR',error:String(err&&err.message||err)};
    $('#ricoDimCenterStatus388').text('Center Artwork: '+centerResult388.error)
      .css('color','#e8ae68');
    console.error('[RICO TEST396] Center Artwork button',err);
  }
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
  if(!g)return false;
  var d=drawPreview(),w=g.getGridWidth(),h=g.getGridHeight();
  if(d.width<1||d.height<1)return false;
  var draft=centerDraft396,centering=!!draft;
  if(centering&&(draft.screenWidth!==w||draft.screenHeight!==h)){
    $('#ricoDimCenterStatus388').text(
      'Screen dimensions changed. Reopen this dialog before centering.'
    ).css('color','#e8ae68');
    return false;
  }
  var needsResize=!!(d.left||d.right||d.top||d.bottom);
  var isRebalance=!!(centering&&draft.kind==='existing'&&
    d.width===w&&d.height===h);
  var layers=centering?gridLayers396(t):[];
  var originals=[],rects=[];
  if(centering){
    for(var ln=0;ln<layers.length;ln++){
      var layer=layers[ln],snapshot={layer:layer,data:[]};
      for(var fn=0;fn<g.frames.length;fn++)
        snapshot.data[fn]=layer.frames[fn]&&layer.frames[fn].data;
      originals.push(snapshot);
    }
    for(var fm=0;fm<g.frames.length;fm++){
      var frame=g.frames[fm];
      rects.push({window:frame.ricoWindowDimensionV1&&
        Object.assign({},frame.ricoWindowDimensionV1),
        area:frame.ricoScrollAreaV1&&Object.assign({},frame.ricoScrollAreaV1)});
    }
    // Recheck against CURRENT values. The user can edit Left/Right manually
    // after Center Artwork but before OK; never silently crop the static art.
    if(isRebalance){
      var safe=inspectShift396(t,g,d.left,d.top);
      if(!safe.ok){
        $('#ricoDimCenterStatus388').text(safe.error).css('color','#e8ae68');
        return false;
      }
    }
  }
  try{
    // This is the exact native method used by manually editing the existing
    // Rico's Screen Dimensions Left / Right controls.
    if(needsResize){
      g.setGridDimensions({
        width:d.width,height:d.height,offsetX:d.left,offsetY:d.top
      });
    }
    if(centering){
      // Preserve the last frame's complete scrolling source when shifting
      // within the SAME Screen width: native resize would crop its left
      // or right edge. Non-scrolling frames keep the native translated data.
      if(isRebalance){
        for(var si=0;si<originals.length;si++){
          var saved=originals[si],live=saved.layer;
          for(var sf=0;sf<g.frames.length;sf++){
            var map=g.frames[sf].ricoMapScrollV1;
            if(map&&map.type){
              if(!live.frames[sf])throw Error('Scrolling Frame '+(sf+1)+' was lost.');
              live.frames[sf].data=saved.data[sf];
            }
          }
        }
      }
      var newW=g.getGridWidth(),newH=g.getGridHeight();
      for(var i=0;i<g.frames.length;i++){
        var frame=g.frames[i],before=rects[i]||{},old=before.window||{};
        var vw=Math.min(40,newW,Math.max(1,Number(old.width)||40));
        var vh=Math.min(25,newH,Math.max(1,Number(old.height)||25));
        var wx=Math.floor((newW-vw)/2),wy=Math.floor((newH-vh)/2);
        frame.ricoWindowDimensionV1={
          version:1,x:wx,y:wy,width:vw,height:vh,clearOutside:false
        };
        var scroll=!!(frame.ricoMapScrollV1&&frame.ricoMapScrollV1.type);
        if(!scroll){
          frame.ricoScrollAreaV1={
            version:1,x:wx,y:wy,width:vw,height:vh,clearOutside:false
          };
        }else{
          var a=before.area||{x:0,y:0,width:w,height:h};
          // When expanding a Screen physically, the scroll source moves
          // by the left/top insert offset; existing-size rebalance restores
          // the full map and keeps its Scroll Area unchanged.
          var bx=isRebalance?a.x:a.x+d.left;
          var by=isRebalance?a.y:a.y+d.top;
          var x0=Math.max(0,Math.min(bx,wx)),
              y0=Math.max(0,Math.min(by,wy));
          var x1=Math.min(newW,Math.max(bx+a.width,wx+vw)),
              y1=Math.min(newH,Math.max(by+a.height,wy+vh));
          frame.ricoScrollAreaV1={
            version:1,x:x0,y:y0,width:x1-x0,height:y1-y0,
            clearOutside:false
          };
        }
      }
      if(isRebalance){
        var api=window.RICO_TEST177_ART_FIT;
        var measured=api&&api.scan&&api.scan(t,draft.reference,'scroll');
        if(!measured||!measured.ok||!measured.rect||
          measured.rect.x!==draft.expectedX)
          throw Error('The visible artwork did not reach the expected column.');
        for(var check=0;check<originals.length;check++){
          var oldMap=originals[check],lay=oldMap.layer;
          for(var cf=0;cf<g.frames.length;cf++)
            if(g.frames[cf].ricoMapScrollV1&&g.frames[cf].ricoMapScrollV1.type)
              if(lay.frames[cf].data!==oldMap.data[cf])
                throw Error('A scrolling map was modified unexpectedly.');
        }
      }
      try{
        if(typeof t.modified==='function')t.modified();
        if(g.invalidateAllCells)g.invalidateAllCells();
        if(t.frames&&t.frames.updateFrameInfo)t.frames.updateFrameInfo();
        if(draft.reference>=0&&t.frames&&t.frames.gotoFrame){
          // Display the corrected static artwork, not the untouched scroll
          // source. This is a visual action, not a change of frame content.
          t.frames.gotoFrame(draft.reference);
        }
        if(t.gridView2d&&t.gridView2d.setCameraPosition)
          t.gridView2d.setCameraPosition(0,0);
      }catch(err){console.warn('[RICO TEST396] Preview refresh',err);}
      centerResult388={
        status:'APPLIED AND VERIFIED',shift:d.left,reference:draft.reference,
        windowLeft:Math.floor((newW-Math.min(40,newW))/2),
        windowRight:Math.ceil((newW-Math.min(40,newW))/2),
        screenWidth:newW,screenHeight:newH,
        scrollPreserved:isRebalance
      };
      centerDraft396=null;
    }
    try{if(g.invalidateAllCells)g.invalidateAllCells();
      if(g.redraw)g.redraw({allCells:true});}catch(_){}
    return true;
  }catch(err){
    // On same-size rebalancing rollback is reliable because native resize
    // creates new frame-data arrays. Keep existing artwork unchanged on FAIL.
    if(isRebalance){
      for(var ri=0;ri<originals.length;ri++){
        var oldLayer=originals[ri],liveLayer=oldLayer.layer;
        for(var rf=0;rf<oldLayer.data.length;rf++)
          if(liveLayer.frames[rf])liveLayer.frames[rf].data=oldLayer.data[rf];
      }
      for(var rec=0;rec<rects.length;rec++){
        if(rects[rec].window)g.frames[rec].ricoWindowDimensionV1=rects[rec].window;
        if(rects[rec].area)g.frames[rec].ricoScrollAreaV1=rects[rec].area;
      }
    }
    var message='Screen could not be rebalanced: '+(err&&err.message||err);
    centerResult388={status:'ERROR',error:message};
    $('#ricoDimCenterStatus388').text(message).css('color','#e8ae68');
    try{g.invalidateAllCells();g.redraw({allCells:true});}catch(_){}
    console.error('[RICO TEST396] Native Screen resize failed',err);
    return false;
  }
}
function resetDeltas(){
  $('#ricoDimLeft73,#ricoDimRight73,#ricoDimTop73,#ricoDimBottom73').val(0);
  centerArtworkRequested388=false;
  centerDraft396=null;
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
  ok.on('click',function(){if(applyResize()!==false)UI.closeDialog();});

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
  version:396,plan:planCenter396,prepare:prepareCenter396,
  request:requestCenterArtwork388,apply:applyResize,
  bindEvents:bindDialogEvents392,
  getState:function(){return centerResult388;},
  getPending:function(){return centerDraft396;}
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
