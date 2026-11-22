/* TEST363: integrate previously VICE-confirmed TEST342 multiframe diagonal
 * with TEST362's charset fix on the canonical gh-pages editor.
 * Preserve original frame342_* ASM names and code to minimize regression.
 * Add only a selective, non-destructive route ahead of prior exporters.
 */
(function(){
'use strict';
var tag='[RICO TEST363]';
if(typeof ToPRGAdv==='undefined'||!window.RICO_TEST196_DIAGONAL)return;
var M=window.RICO_TEST196_DIAGONAL, prior=ToPRGAdv.prototype.createPRG;
var dirs={
 'diag-up-left':{x:0,y:0},'diag-up-right':{x:1,y:0},
 'diag-down-left':{x:0,y:1},'diag-down-right':{x:1,y:1},
 // Direction 2 means "hold X"; the vertical runtime moves only Y.
 'up':{x:2,y:0},'down':{x:2,y:1}
};
function byte(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function word(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function bytes(list){var lines=[];for(var i=0;i<list.length;i+=16)lines.push('!byte '+list.slice(i,i+16).map(byte).join(','));return lines.join('\n');}
function once(text,needle,replacement,label){
 var p=text.indexOf(needle);
 if(p<0||text.indexOf(needle,p+needle.length)!==-1)
   throw Error('TEST342: contrato ASM '+label+' no encontrado o ambiguo.');
 return text.slice(0,p)+replacement+text.slice(p+needle.length);
}
function segment(text,head,tail,replacement,label){
 var i=text.indexOf(head),j=i<0?-1:text.indexOf(tail,i+head.length);
 if(i<0||j<0||text.indexOf(head,i+head.length)!==-1)
   throw Error('TEST342: bloque '+label+' no reconocido.');
 return text.slice(0,i)+replacement+text.slice(j);
}
function isStill(f){
 var type=f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type;
 return !type||/^(none|off|disabled|false)$/i.test(String(type));
}
function getGroups(self){
 var layer=self.editor.layers.getSelectedLayerObject(),ts=layer.getTileSet(),record=ts.getDocRecord&&ts.getDocRecord();
 var store=record&&record.data||{},g=store.ricoGroupAnimationsV1||{},all=[];
 [1,2].forEach(function(bank){(g['bank'+bank]||[]).forEach(function(x){if(x&&x.type)all.push({bank:bank,type:x.type});});});
 return {all:all,ts:ts,store:store,layer:layer};
}
function collectFrame(self,i){
 var ed=self.editor,graphic=ed.graphic,actual=graphic.frames[i],layer=ed.layers.getSelectedLayerObject();
 var still=isStill(actual),effective=actual;
 var vertical=!!(actual&&actual.ricoMapScrollV1&&/^(up|down)$/.test(actual.ricoMapScrollV1.type||''));
 if(vertical){
   var originalWindow=actual.ricoWindowDimensionV1||{};
   if(originalWindow.width!==40||originalWindow.height<25)
     throw Error('Map Scroll Up/Down requiere Window de 40 columnas y al menos 25 filas.');
   // The native C64 shows 25 rows; the real Scroll Area remains 28+ rows.
   effective=Object.assign({},actual,{
     ricoMapScrollV1:Object.assign({},actual.ricoMapScrollV1,{
       type:actual.ricoMapScrollV1.type==='up'?'diag-up-left':'diag-down-left'
     }),
     ricoWindowDimensionV1:Object.assign({},originalWindow,{height:25})
   });
 }
 if(still){
  var w=actual.ricoWindowDimensionV1||{x:0,y:0,width:40,height:25};
  if(w.width!==40||w.height!==25)throw Error('TEST342: frame '+(i+1)+' sin scroll necesita Window 40x25.');
  var area=actual.ricoScrollAreaV1||{x:w.x,y:w.y,width:40,height:25};
  if(area.width<40||area.height<25)area={x:w.x,y:w.y,width:40,height:25};
  effective=Object.assign({},actual,{ricoMapScrollV1:{type:'diag-up-left',ticksPerStep:1,pixelsPerStep:1},
   ricoWindowDimensionV1:w,ricoScrollAreaV1:area});
 }
 // TEST377: use a temporary wide proxy to extract charset/groups from
 // the native engine; restore the real smaller source map afterwards.
 var a=actual.ricoScrollAreaV1||null,narrow=!!(a&&(a.width<40||a.height<25));
 if(narrow&&!still){
  var w=actual.ricoWindowDimensionV1||{x:0,y:0,width:40,height:25};
  if(w.width!==40||w.height!==25)
   throw Error('Diagonal + Group currently needs a 40x25 Window; frame '+(i+1)+' was preserved.');
  if(!Number.isInteger(a.x)||!Number.isInteger(a.y)||!Number.isInteger(a.width)||!Number.isInteger(a.height)||
     a.width<1||a.height<1||a.width>255||a.height>255||a.x<0||a.y<0||
     a.x+a.width>graphic.getGridWidth()||a.y+a.height>graphic.getGridHeight())
   throw Error('Invalid Scroll Area in frame '+(i+1));
  var wide={x:0,y:0,width:40,height:25};
  effective=Object.assign({},effective,{ricoWindowDimensionV1:wide,ricoScrollAreaV1:wide});
 }
 var proxyGraphic=Object.create(graphic);proxyGraphic.frames=[effective];
 var proxyLayer=Object.create(layer);
 proxyLayer.getCell=function(p){return layer.getCell.call(layer,Object.assign({},p,{frame:i}));};
 if(typeof layer.getBackgroundColor==='function')proxyLayer.getBackgroundColor=function(){return layer.getBackgroundColor.call(layer,i);};
 if(typeof layer.getBorderColor==='function')proxyLayer.getBorderColor=function(){return layer.getBorderColor.call(layer,i);};
 var layers=Object.create(ed.layers);layers.getSelectedLayerObject=function(){return proxyLayer;};
 var editor=Object.create(ed);editor.graphic=proxyGraphic;editor.layers=layers;
 var holder=Object.create(self);holder.editor=editor;
 var d=M.collect(holder);
 if(narrow&&!still){
  var rect=a,windowRect=actual.ricoWindowDimensionV1||{x:0,y:0,width:40,height:25};
  d.areaWidth=rect.width;d.areaHeight=rect.height;
  d.cameraX=((windowRect.x-rect.x)%rect.width+rect.width)%rect.width;
  d.cameraY=((windowRect.y-rect.y)%rect.height+rect.height)%rect.height;
  d.map=[];d.colors=[];
  for(var y=0;y<rect.height;y++)for(var x=0;x<rect.width;x++){
   var cell=layer.getCell({x:rect.x+x,y:rect.y+y,frame:i})||{};
   d.map.push((Number(cell.t)||0)&255);d.colors.push((Number(cell.fc)||0)&15);
  }
 }
 // The generic row renderer handles varying frame sizes safely.
 // Disable TEST221 fixed-direction copy and doubled-row colour optimizations.
 if(d.fastRows&&!narrow){
  var stride=d.rowStride,newMap=[],newColors=[];
  for(var y=0;y<d.areaHeight;y++){
   newMap.push.apply(newMap,d.map.slice(y*stride,y*stride+d.areaWidth));
   newColors.push.apply(newColors,d.colors.slice(y*stride,y*stride+d.areaWidth));
  }
  d.map=newMap;d.colors=newColors;
 }
 d.fastRows=false;d.rowStride=d.areaWidth;d.uniformColor=false;
 // d.group is deliberately retained for the independent charset scheduler.
 d.still=still;
 if(vertical)d.direction=actual.ricoMapScrollV1.type;
 d.pixels=still?0:d.pixels;
 var duration=Number(graphic.getFrameDuration?graphic.getFrameDuration(i):actual.duration);
 if(!Number.isInteger(duration)||duration<1||duration>65535)throw Error('TEST342: duracion fuera de 1..65535 ticks en frame '+(i+1)+'.');
 d.duration=duration;
 return d;
}
function collect(self){
 var ed=self.editor,fs=ed&&ed.graphic&&ed.graphic.frames||[],g=getGroups(self);
 if(fs.length<2||fs.length>255)throw Error('TEST342: se requieren 2..255 frames; la cantidad efectiva depende de RAM.');
 var sid=window.RICO_TEST207_ORIGINAL_SID&&window.RICO_TEST207_ORIGINAL_SID.getState&&window.RICO_TEST207_ORIGINAL_SID.getState();
 if(sid&&sid.enabled)throw Error('TEST342: SID activo; integración del player en esta ruta de múltiples diagonales pendiente. No se exporta audio omitido.');
 if(g.all.length>1)throw Error('Multiple independent Group Animate clocks require a separate scheduler; no groups were discarded.');
 var mode=g.layer&&g.layer.getScreenMode&&g.layer.getScreenMode();
 if(/bitmap/i.test(String(mode)))throw Error('TEST342: bitmap no usa este motor de caracteres.');
 var bank2=g.store&&g.store.ricoCharsetBank2&&g.store.ricoCharsetBank2.tileData;
 var all=[g.ts.tileData,bank2].filter(Boolean);
 if(all.some(function(tiles){return tiles.some(function(t){var p=t&&t.props&&t.props.animated;return p&&p!=='none';});}))
  throw Error('TEST342: animaciones individuales configuradas. Falta unirlas al planificador diagonal multiframe; no se descartan.');
 fs.forEach(function(fr,i){
  var type=fr&&fr.ricoMapScrollV1&&fr.ricoMapScrollV1.type;
  if(!isStill(fr)&&!dirs[type])throw Error('TEST363: frame '+(i+1)+' uses another scroll engine: '+type);
 });
 var frames=fs.map(function(f,i){return collectFrame(self,i);});
 if(g.all.length&&frames.some(function(f){return !f.group;}))
  throw Error('Group Animate could not be represented in every diagonal frame; export stopped without dropping it.');
 // TEST378: PREPARE padded per-row source buffers only when both map/color
 // banks fit entirely below the group engine at $A000. Source rows repeat
 // enough to cover a 40-column screen from ANY camera X, including widths
 // 33/38, with no per-character modulo checks in the runtime.
 var fastRows378=!!g.all.length;
 var packedBytes=0;
 for(var fi=0;fi<frames.length;fi++){
  var f=frames[fi],repeats=1+Math.ceil(39/f.areaWidth);
  packedBytes+=f.areaWidth*f.areaHeight*repeats;
 }
 fastRows378=fastRows378&&packedBytes<=0x3000;
 if(fastRows378){
  frames.forEach(function(f){
   var repeats=1+Math.ceil(39/f.areaWidth),map=[],colors=[];
   for(var row=0;row<f.areaHeight;row++){
    var lo=row*f.areaWidth,hi=lo+f.areaWidth;
    var m=f.map.slice(lo,hi),c=f.colors.slice(lo,hi);
    for(var copy=0;copy<repeats;copy++){
      map.push.apply(map,m);colors.push.apply(colors,c);
    }
   }
   f.map=map;f.colors=colors;f.rowStride=f.areaWidth*repeats;
  });
 }
 var offset=0,maxHeight=0,entry=[];
 frames.forEach(function(f,i){
  if(f.map.length!==f.colors.length||f.map.length!==f.rowStride*f.areaHeight)
   throw Error('TEST342: frame '+(i+1)+' no coincide con sus dimensiones de mapa y colores.');
  if(offset+f.map.length>0x3000&&mode!=='c64ecm')
   throw Error('TEST342: '+fs.length+' frames requieren '+(offset+f.map.length)+' bytes de mapa/color por banco; capacidad disponible 12288. No se descartan frames.');
  entry.push({map:0x4000+offset,colors:0x7000+offset,length:f.map.length});
  offset+=f.map.length;
  maxHeight=Math.max(maxHeight,f.areaHeight);
 });
 return {frames:frames,entry:entry,maxHeight:maxHeight,bytesPerBank:offset,fastRows378:fastRows378};
}
function table(name,values){return name+'\n'+bytes(values);}

function encodeDiagonalECM(self,plan){
 var ed=self.editor,l=ed.layers.getSelectedLayerObject(),fs=ed.graphic.frames,
     used=new Uint8Array(256),slots=new Int16Array(256),physical=new Uint8Array(64),
     records=[],i,f,x,y,c,id,slot,palette;
 for(i=0;i<256;i++)slots[i]=-1;
 if(fs.some(function(fr){return Number(fr.charsetBank||1)===2;}))
   throw Error('ECM: BANK2 diagonal requiere compositor combinado.');
 for(f=0;f<fs.length;f++){
   var frame=plan.frames[f],fr=fs[f],w=fr.ricoWindowDimensionV1||{x:0,y:0},
       rect=isStill(fr)?{x:w.x,y:w.y,width:40,height:25}:(fr.ricoScrollAreaV1||w),
       item=[];
   if(!Number.isInteger(rect.x)||!Number.isInteger(rect.y)||
      rect.width!==frame.areaWidth||rect.height!==frame.areaHeight||
      frame.rowStride<frame.areaWidth)
      throw Error('ECM: geometría diagonal inconsistente en frame '+(f+1));
   for(y=0;y<frame.areaHeight;y++)for(x=0;x<frame.rowStride;x++){
     c=l.getCell({frame:f,x:rect.x+(x%frame.areaWidth),y:rect.y+y})||{};
     id=Number(c.t);
     if(!Number.isInteger(id)||id<0||id>255)throw Error('ECM: glifo fuera de rango en frame '+(f+1));
     if(l.getScreenMode&&l.getScreenMode()==='c64ecm')id&=63;
     used[id]=1;item.push({cell:c,glyph:id});
   }
   if(item.length!==frame.map.length)throw Error('ECM: mapa diagonal incompleto en frame '+(f+1));
   records.push(item);
 }
 var n=0;for(i=0;i<256;i++)if(used[i])n++;
 if(n>64)throw Error('ECM: '+n+' glifos, máximo 64.');
 for(i=0;i<64;i++)if(used[i]){physical[i]=1;slots[i]=i;}
 for(i=64;i<256;i++)if(used[i]){
   for(slot=0;slot<64&&physical[slot];slot++);
   if(slot>=64)throw Error('ECM: sin posiciones físicas libres.');
   slots[i]=slot;physical[slot]=1;
 }
 var original=plan.frames[0].bank1,other=plan.frames[0].bank2;
 var b1=new Uint8Array(original),b2=new Uint8Array(other);
 for(i=64;i<256;i++)if(used[i])for(y=0;y<8;y++){
   b1[slots[i]*8+y]=original[i*8+y];b2[slots[i]*8+y]=other[i*8+y];
 }
 var palettes=[];
 for(f=0;f<plan.frames.length;f++){
   var data=plan.frames[f],raw=records[f],bg=Number(l.getBackgroundColor(f));
   if(!Number.isInteger(bg)||bg<0||bg>15)throw Error('ECM: fondo de frame inválido.');
   palette=[bg];
   for(i=0;i<raw.length;i++){
     c=raw[i].cell;var value=c.bc,color=Number(value);
     if(value===undefined||value===null||value===false||!Number.isInteger(color)||color<0||color>15)color=bg;
     if(l.getScreenMode&&l.getScreenMode()==='c64ecm'&&Number(c.t)>=64&&color<4&&l.getC64ECMColor)
       color=Number(l.getC64ECMColor(color,f));
     slot=palette.indexOf(color);
     if(slot<0){if(palette.length>=4)throw Error('ECM: frame '+(f+1)+' supera cuatro fondos.');slot=palette.length;palette.push(color);}
     data.map[i]=(slots[raw[i].glyph]&63)|(slot<<6);
   }
   while(palette.length<4)palette.push(bg);
   data.bg=palette[0];palettes.push(palette);
 }
 for(var q=1;q<4;q++){b1.set(b1.subarray(0,512),q*512);b2.set(b2.subarray(0,512),q*512);}
 for(f=0;f<plan.frames.length;f++){plan.frames[f].bank1=b1;plan.frames[f].bank2=b2;}
 plan.ecmPalettes=palettes;
 return deduplicateECMFrameResources(plan);
}


function deduplicateECMFrameResources(plan){
  var fs=plan.frames,n=fs.length,mapOwners=[],colOwners=[],maps=[],colors=[],
      totalMap=0,totalCol=0,entry=[];
  function equals(a,b){
    if(a.length!==b.length)return false;
    for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;
    return true;
  }
  for(var f=0;f<n;f++){
    var fr=fs[f],found=-1,owner;
    for(var j=0;j<maps.length;j++)if(equals(maps[j].bytes,fr.map)){found=j;break;}
    if(found<0){owner=f;maps.push({bytes:fr.map,owner:owner,offset:totalMap});mapOwners[f]=f;totalMap+=fr.map.length;}
    else{owner=maps[found].owner;mapOwners[f]=owner;}
    var mapRec=found<0?maps[maps.length-1]:maps[found];
    found=-1;
    for(j=0;j<colors.length;j++)if(equals(colors[j].bytes,fr.colors)){found=j;break;}
    if(found<0){colors.push({bytes:fr.colors,owner:f,offset:totalCol});colOwners[f]=f;totalCol+=fr.colors.length;}
    else colOwners[f]=colors[found].owner;
    var colorRec=found<0?colors[colors.length-1]:colors[found];
    entry.push({map:0x4000+mapRec.offset,colors:0x7000+colorRec.offset,length:fr.map.length});
  }
  if(totalMap>0x3000||totalCol>0x3000)
    throw Error('ECM: RAM de mapas '+totalMap+'/12288, colores '+totalCol+'/12288 bytes. Se requieren más bloques libres.');
  plan.entry=entry;plan.mapOwners=mapOwners;plan.colorOwners=colOwners;
  plan.bytesPerBank=Math.max(totalMap,totalCol);
  plan.mapBytes=totalMap;plan.colorBytes=totalCol;
  return plan;
}

function metadata(plan){
 var fs=plan.frames,en=plan.entry;
 var defs=[
 ['frame342_map_lo',function(f,i){return en[i].map&255;}],
 ['frame342_map_hi',function(f,i){return en[i].map>>8;}],
 ['frame342_col_lo',function(f,i){return en[i].colors&255;}],
 ['frame342_col_hi',function(f,i){return en[i].colors>>8;}],
 ['frame342_stride_lo',function(f){return f.rowStride&255;}],
 ['frame342_stride_hi',function(f){return f.rowStride>>8;}],
 ['frame342_width',function(f){return f.areaWidth;}],
 ['frame342_height',function(f){return f.areaHeight;}],
 ['frame342_x',function(f){return f.cameraX;}],
 ['frame342_y',function(f){return f.cameraY;}],
 ['frame342_dirx',function(f){return dirs[f.direction].x;}],
 ['frame342_diry',function(f){return dirs[f.direction].y;}],
 ['frame342_ticks_lo',function(f){return f.ticks&255;}],
 ['frame342_ticks_hi',function(f){return f.ticks>>8;}],
 ['frame342_pixels',function(f){return f.pixels;}],
 ['frame342_dur_lo',function(f){return f.duration&255;}],
 ['frame342_dur_hi',function(f){return f.duration>>8;}],
 ['frame342_fine_x',function(f){return dirs[f.direction].x?0:7;}],
 ['frame342_fine_y',function(f){return dirs[f.direction].y?0:7;}],
 ['frame342_bank',function(f){return f.bank===2?0x0e:0x0c;}],
 ['frame342_bg',function(f){return f.bg;}],
 ['frame342_border',function(f){return f.border;}],
 ['frame342_edge',function(f){return f.edgeMask?0:8;}]
 ];
 if(plan.ecmPalettes){
  for(var e=1;e<4;e++)(function(j){
    defs.push(['frame342_ecmbg'+j,function(f,i){return plan.ecmPalettes[i][j];}]);
  })(e);
 }
 return defs.map(function(def){return table(def[0],fs.map(function(f,i){return def[1](f,i);}));}).join('\n');
}
function runtime(frameCount,ecm){
 var a=[
 'frame342_load',
 ' ldx f342_index',
 ' lda frame342_map_lo,x',' sta f342_maplo',
 ' lda frame342_map_hi,x',' sta f342_maphi',
 ' lda frame342_col_lo,x',' sta f342_collo',
 ' lda frame342_col_hi,x',' sta f342_colhi',
 ' lda frame342_stride_lo,x',' sta f342_stride_lo',
 ' lda frame342_stride_hi,x',' sta f342_stride_hi',
 ' lda frame342_width,x',' sta f342_width',
 ' lda frame342_height,x',' sta f342_height',
 ' lda frame342_x,x',' sta pending_x',
 ' lda frame342_y,x',' sta pending_y',
 ' lda frame342_dirx,x',' sta f342_dirx',
 ' lda frame342_diry,x',' sta f342_diry',
 ' lda frame342_ticks_lo,x',' sta f342_ticklo',
 ' lda frame342_ticks_hi,x',' sta f342_tickhi',
 ' lda frame342_pixels,x',' sta f342_pixels',
 ' lda frame342_dur_lo,x',' sta f342_durlo',
 ' lda frame342_dur_hi,x',' sta f342_durhi',
 ' lda frame342_fine_x,x',' sta next_fx',
 ' lda frame342_fine_y,x',' sta next_fy',
 ' lda frame342_bank,x',' sta charset_bits',
 ' lda frame342_bg,x',' sta f342_bg',
 ' lda frame342_border,x',' sta f342_border',
 ' lda frame342_edge,x',' sta f342_edge',
 ' lda #$00',' sta tick_lo',' sta tick_hi',
 ' ldy #$00',
 'frame342_row_loop',
 ' lda f342_maplo',' sta world_rows_lo,y',
 ' lda f342_maphi',' sta world_rows_hi,y',
 ' lda f342_collo',' sta color_rows_lo,y',
 ' lda f342_colhi',' sta color_rows_hi,y',
 ' clc',' lda f342_maplo',' adc f342_stride_lo',' sta f342_maplo',
 ' lda f342_maphi',' adc f342_stride_hi',' sta f342_maphi',
 ' clc',' lda f342_collo',' adc f342_stride_lo',' sta f342_collo',
 ' lda f342_colhi',' adc f342_stride_hi',' sta f342_colhi',
 ' iny',' cpy f342_height',' bne frame342_row_loop',
 ' rts',
 'frame342_tick',
 ' lda f342_pending',' ora f342_switching',' bne frame342_tick_done',
 ' sec',' lda f342_durlo',' sbc #$01',' sta f342_durlo',
 ' lda f342_durhi',' sbc #$00',' sta f342_durhi',
 ' ora f342_durlo',' bne frame342_tick_done',
 ' lda #$01',' sta f342_pending',
 'frame342_tick_done',' rts',
 'frame342_stage',
 ' lda f342_pending',' beq frame342_stage_done',
 ' lda prep_request',' bne frame342_stage_done',
 ' lda #$01',' sta main_busy',' sta f342_switching',
 ' lda #$00',' sta f342_pending',
 ' inc f342_index',' lda f342_index',' cmp #'+byte(frameCount),
 ' bne frame342_index_ok',
 ' lda #$00',' sta f342_index',
 'frame342_index_ok',
 ' jsr frame342_load',
 ' lda #$01',' sta prep_request',
 ' lda #$00',' sta prep_ready',
 'frame342_stage_done',' rts',
 'frame342_commit',
 ' lda f342_switching',' beq frame342_commit_done',
 ' lda f342_bg',' sta $d021',
 ' lda f342_border',' sta $d020',
 ' lda #$00',' sta f342_switching',
 'frame342_commit_done',' rts'
 ];
 if(ecm){
   var at=a.indexOf(' lda f342_bg');
   if(at<0||a[at+1]!==' sta $d021')throw Error('ECM: runtime frame background missing.');
   a.splice(at+2,0,' ldx f342_index',
     ' lda frame342_ecmbg1,x',' sta $d022',
     ' lda frame342_ecmbg2,x',' sta $d023',
     ' lda frame342_ecmbg3,x',' sta $d024');
 }
 return a.join('\n');
}
function planStep(){
 return [
 'plan_step',
 ' lda f342_pixels',' bne frame342_plan_move',' rts',
 'frame342_plan_move',
 ' lda #$00',' sta boundary',
 ' lda camera_x',' sta pending_x',
 ' lda camera_y',' sta pending_y',
 // Hold X for vertical-only scroll, including the fine-X phase.
 ' lda f342_dirx',' cmp #$02',' bne frame342_xactive',
 ' lda fine_x',' sta next_fx',' jmp frame342_yentry',
 'frame342_xactive',
 ' lda f342_dirx',' beq frame342_xleft',
 ' lda fine_x',' clc',' adc f342_pixels',' sta f342_tmpfine',
 ' cmp #$08',' bcc frame342_xdone',
 ' sec',' sbc #$08',' sta f342_tmpfine',
 ' lda pending_x',' bne frame342_xright_dec',
 ' lda f342_width',' sec',' sbc #$01',' sta pending_x',
 ' jmp frame342_xdone',
 'frame342_xright_dec',' dec pending_x',' jmp frame342_xdone',
 'frame342_xleft',
 ' lda fine_x',' sec',' sbc f342_pixels',' sta f342_tmpfine',' bcs frame342_xdone',
 ' clc',' adc #$08',' sta f342_tmpfine',
 ' inc pending_x',' ldx pending_x',' cpx f342_width',' bcc frame342_xdone',
 ' ldx #$00',' stx pending_x',
 'frame342_xdone',' lda f342_tmpfine',' sta next_fx',
 'frame342_yentry',
 ' lda f342_diry',' beq frame342_yup',
 ' lda fine_y',' clc',' adc f342_pixels',' sta f342_tmpfine',
 ' cmp #$08',' bcc frame342_ydone',
 ' sec',' sbc #$08',' sta f342_tmpfine',
 ' lda pending_y',' bne frame342_ydown_dec',
 ' lda f342_height',' sec',' sbc #$01',' sta pending_y',
 ' jmp frame342_ydone',
 'frame342_ydown_dec',' dec pending_y',' jmp frame342_ydone',
 'frame342_yup',
 ' lda fine_y',' sec',' sbc f342_pixels',' sta f342_tmpfine',' bcs frame342_ydone',
 ' clc',' adc #$08',' sta f342_tmpfine',
 ' inc pending_y',' ldx pending_y',' cpx f342_height',' bcc frame342_ydone',
 ' ldx #$00',' stx pending_y',
 'frame342_ydone',' lda f342_tmpfine',' sta next_fy',
 ' lda pending_x',' cmp camera_x',' bne frame342_queue',
 ' lda pending_y',' cmp camera_y',' bne frame342_queue',
 ' lda next_fx',' sta fine_x',
 ' lda next_fy',' sta fine_y',' jsr apply_fine',' rts',
 'frame342_queue',' lda #$01',' sta prep_request',
 ' lda #$00',' sta prep_ready',' rts'
 ].join('\n');
}

function fastRenderer378(){
 // Pre-expanded rows: a 40-cell contiguous read from any camera X is valid.
 return [
 'render_to_dst',
 ' lda #$00',' sta dst_lo',' sta color_dst_lo',
 ' lda #$0c',' sta color_dst_hi',
 ' lda pending_y',' sta row_id',
 ' lda #$19',' sta rows_left',
 'render378_row',
 ' ldx row_id',
 ' clc',' lda world_rows_lo,x',' adc pending_x',' sta src_lo',
 ' lda world_rows_hi,x',' adc #$00',' sta src_hi',
 ' clc',' lda color_rows_lo,x',' adc pending_x',' sta color_src_lo',
 ' lda color_rows_hi,x',' adc #$00',' sta color_src_hi',
 ' ldy #$00',
 'render378_col',
 ' lda (src_lo),y',' sta (dst_lo),y',
 ' lda (color_src_lo),y',' sta (color_dst_lo),y',
 ' iny',' cpy #$28',' bne render378_col',
 ' clc',' lda dst_lo',' adc #$28',' sta dst_lo',
 ' lda dst_hi',' adc #$00',' sta dst_hi',
 ' clc',' lda color_dst_lo',' adc #$28',' sta color_dst_lo',
 ' lda color_dst_hi',' adc #$00',' sta color_dst_hi',
 ' inc row_id',' lda row_id',' cmp f342_height',
 ' bne render378_row_ok',' lda #$00',' sta row_id',
 'render378_row_ok',
 ' dec rows_left',' bne render378_row',' rts'
 ].join('\n');
}

function build(plan){
 var d=plan.frames[0],src=M.build(d),fs=plan.frames;
 if(plan.ecmPalettes){
   var pal=plan.ecmPalettes[0],needle=' sta $d021\n';
   if(src.split(needle).length!==2)throw Error('ECM: first-frame VIC background initializer not found.');
   src=src.replace(needle,needle+
     ' lda #'+byte(pal[1])+'\n sta $d022\n'+
     ' lda #'+byte(pal[2])+'\n sta $d023\n'+
     ' lda #'+byte(pal[3])+'\n sta $d024\n');
 }
 var zp=[
 'f342_index=$29','f342_pending=$2a','f342_switching=$2b',
 'f342_durlo=$2c','f342_durhi=$2d','f342_pixels=$2e',
 'f342_ticklo=$2f','f342_tickhi=$30','f342_dirx=$31','f342_diry=$32',
 'f342_width=$33','f342_height=$34',
 'f342_maplo=$39','f342_maphi=$3a','f342_collo=$3b','f342_colhi=$3c',
 'f342_stride_lo=$3d','f342_stride_hi=$3e',
 'f342_bg=$3f','f342_border=$40','f342_edge=$41','f342_tmpfine=$42'
 ].join('\n');
 src=once(src,'start\n sei','start\n sei','startup'); // deliberate early source integrity check
 src=once(src,'tmp_x=$28\n','tmp_x=$28\n'+zp+'\n','ZP layout');
 src=once(src,' sta $d020\n lda camera_x\n sta pending_x\n lda camera_y\n sta pending_y',
  ' sta $d020\n lda #$00\n sta f342_index\n sta f342_pending\n sta f342_switching\n jsr frame342_load\n lda pending_x\n sta camera_x\n lda pending_y\n sta camera_y\n lda next_fx\n sta fine_x\n lda next_fy\n sta fine_y',
  'initial frame load');
 src=once(src,' sta $d019\n',' sta $d019\n jsr frame342_tick\n','frame timer IRQ');
 src=once(src,'main_loop\n lda prep_request',
  'main_loop\n jsr frame342_stage\n lda group182_pending\n beq frame378_map\n jsr group182_step\nframe378_map\n lda prep_request',
  'frame stage and group fairness');
 src=once(src,'irq_tick\n inc tick_lo',
  'irq_tick\n lda f342_pending\n ora f342_switching\n bne irq_group\n inc tick_lo','tick gated by frame change');
 var m=/tick_check\n lda tick_hi\n cmp #\$[0-9a-f]{2}\n bne irq_group\n lda tick_lo\n cmp #\$[0-9a-f]{2}\n bne irq_group/;
 if(!m.test(src))throw Error('TEST342: contrato del contador IRQ de scroll modificado.');
 src=src.replace(m,'tick_check\n lda tick_hi\n cmp f342_tickhi\n bne irq_group\n lda tick_lo\n cmp f342_ticklo\n bne irq_group');
 src=once(src,' jsr swap_screens\n lda pending_x',
  ' jsr swap_screens\n jsr frame342_commit\n lda pending_x','commit atomico frame');
 src=segment(src,'\nplan_step\n','\nrender_to_dst\n','\n'+planStep()+'\n','cuatro direcciones plan_step');
 src=once(src,' inc src_col\n lda src_col\n cmp #'+byte(d.areaWidth),
  ' inc src_col\n lda src_col\n cmp f342_width','ancho variable');
 src=once(src,' inc row_id\n lda row_id\n cmp #'+byte(d.areaHeight),
  ' inc row_id\n lda row_id\n cmp f342_height','alto variable');
 src=once(src,'apply_fine\n lda fine_x\n and #$07\n ora #'+byte(d.edgeMask?0:8)+'\n sta $d016\n lda fine_y\n and #$07\n ora #'+byte(d.edgeMask?0x10:0x18)+'\n sta $d011\n rts',
  'apply_fine\n lda fine_x\n and #$07\n ora f342_edge\n sta $d016\n lda fine_y\n and #$07\n ora #'+byte(plan.ecmPalettes?0x50:0x10)+'\n ora f342_edge\n sta $d011\n rts','mask frame');
 if(plan.fastRows378){
  src=segment(src,'\nrender_to_dst\n','\ncommit_colors199\n',
    '\n'+fastRenderer378()+'\n','padded-row fast compositor');
 }
 var zeros=new Array(plan.maxHeight).fill(0);
 var extra=runtime(fs.length,!!plan.ecmPalettes)+'\n'+metadata(plan)+'\n'+[
  table('world_rows_lo',zeros),table('world_rows_hi',zeros),
  table('color_rows_lo',zeros),table('color_rows_hi',zeros)
 ].join('\n')+'\n';
 src=segment(src,'world_rows_lo\n','prepare_sparse_colors203\n',extra,'tablas de filas variables (preserva rutinas de color TEST203)');
 var extraMap=fs.slice(1).map(function(f,i){
   return plan.mapOwners&&plan.mapOwners[i+1]!==i+1?'':'world_map_frame342_'+(i+1)+'\n'+bytes(f.map);
 }).filter(Boolean).join('\n');
 var extraColors=fs.slice(1).map(function(f,i){
   return plan.colorOwners&&plan.colorOwners[i+1]!==i+1?'':'world_colors_frame342_'+(i+1)+'\n'+bytes(f.colors);
 }).filter(Boolean).join('\n');
 src=once(src,'*=$7000\nworld_color_data',extraMap+'\n*=$7000\nworld_color_data','empaquetado mapas');
 // The native group kernel has comments between the origin and its labels.
 src=once(src,'*=$a000\n',extraColors+'\n*=$a000\n','frame color tables with groups');
 return src;
}
function assemble(self,src){
 var a=window.g_app&&window.g_app.assembler;if(!a)throw Error('TEST342: ensamblador LVLLVL no disponible.');
 var r=a.assemble(src,0x0801);
 if(!r||!r.success)throw Error('TEST342 ASM: '+((r&&r.errors)||[]).map(function(e){return e.message||String(e);}).join(' | '));
 var mem=a.getMemory(),result=new Uint8Array(2+r.end-r.start);
 result[0]=r.start&255;result[1]=r.start>>8;
 for(var i=r.start;i<r.end;i++)result[2+i-r.start]=mem[i]&255;
 return result;
}

var audit={version:377,last:'READY',lastError:null,lastPlan:null,lastRoute:'UNCHANGED',delegations:0};
function hasGroupOrIndividual(self){
 var layer=self&&self.editor&&self.editor.layers&&self.editor.layers.getSelectedLayerObject&&self.editor.layers.getSelectedLayerObject();
 var ts=layer&&layer.getTileSet&&layer.getTileSet();
 if(!ts)return false;
 var record=ts.getDocRecord&&ts.getDocRecord(),store=record&&record.data||{},groups=store.ricoGroupAnimationsV1||{};
 if((groups.bank1||[]).some(function(g){return g&&g.type;})||(groups.bank2||[]).some(function(g){return g&&g.type;}))return true;
 var banks=[ts.tileData,store.ricoCharsetBank2&&store.ricoCharsetBank2.tileData];
 return banks.some(function(bank){return bank&&bank.some(function(tile){
  var animated=tile&&tile.props&&tile.props.animated;
  return animated&&animated!=='none';
 });});
}
function candidate(self,args){
 var ed=self&&self.editor,fs=ed&&ed.graphic&&ed.graphic.frames||[];
 if(fs.length<2)return false;
 var layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 var mode=layer&&layer.getScreenMode&&layer.getScreenMode();
 if(mode!=='textmode'&&mode!=='standard'&&mode!=='text'&&mode!=='c64ecm')return false;
 if(!fs.some(function(f){return !isStill(f)&&!!dirs[f.ricoMapScrollV1.type];}))return false;
 if(!fs.every(function(f){return isStill(f)||!!dirs[f.ricoMapScrollV1.type];}))return false;
 // Preserve TEST354 handling of 40x25 output from a narrower scroll area.
 if(fs.some(function(f){var area=f&&f.ricoScrollAreaV1;return area&&(area.width<40||area.height<25);})&&!getGroups(self).all.length)return false;
 // These cases need other compositors. Keep existing routing unchanged,
 // without silently dropping SID/group/individual effects or video modes.
 var sid=window.RICO_TEST207_ORIGINAL_SID;
 if(args&&(args.sidData||args.music==='sid'||args.music==='yes')||
    (sid&&sid.getState&&sid.getState()&&sid.getState().enabled)||
    (hasGroupOrIndividual(self)&&!getGroups(self).all.length))return false;
 return true;
}
ToPRGAdv.prototype.createPRG=function(args){
 if(!candidate(this,args||{})){
  audit.lastRoute='PREVIOUS EXPORTER';audit.delegations++;
  return prior.apply(this,arguments);
 }
 try{
  audit.last='BUILDING';audit.lastRoute='TEST378 diagonal multiframe + Group (padded rows when safe)';audit.lastError=null;
  var data=collect(this);
  var layer=this.editor.layers.getSelectedLayerObject();
  if(layer.getScreenMode&&layer.getScreenMode()==='c64ecm')data=encodeDiagonalECM(this,data);
  var src=build(data),prg=assemble(this,src);
  this.prg=prg;
  audit.lastPlan={frameCount:data.frames.length,bytesPerBank:data.bytesPerBank,fastRows378:!!data.fastRows378,
   directions:data.frames.map(function(f){return f.still?'STILL':f.direction;}),
   durations:data.frames.map(function(f){return f.duration;}),
   banks:data.frames.map(function(f){return f.bank;}),
   pixels:data.frames.map(function(f){return f.pixels;}),
   memory:{maps:'$4000-'+word(0x4000+data.bytesPerBank-1),
           colors:'$7000-'+word(0x7000+data.bytesPerBank-1)}};
  audit.last='ASSEMBLED';
  if(args&&args.download===false)return prg;
  var name=args&&args.filename||'RICO_DIAGONAL_MULTIFRAME.prg';
  if(!/\.prg$/i.test(name))name+='.prg';
  if(typeof window.download!=='function')throw Error('TEST363: download() unavailable.');
  window.download(prg,name,'application/prg');
  return prg;
 }catch(e){
  audit.last='ERROR';audit.lastError=String(e&&e.message||e);
  console.error(tag,'Export failed',e);
  if(typeof window.alert==='function')window.alert('TEST363 diagonal multiframe: '+audit.lastError);
  return false;
 }
};
window.RICO_TEST363_DIAGONAL_MULTIFRAME={
 version:363,collect:collect,build:build,candidate:candidate,state:audit,
 inspect:function(){return audit.lastPlan;}
};
window.RICO_TEST378_DIAGONAL_GROUP=window.RICO_TEST363_DIAGONAL_MULTIFRAME;
window.RICO_TEST377_DIAGONAL_GROUP=window.RICO_TEST378_DIAGONAL_GROUP;
console.log('[RICO TEST378] Diagonal multiframe + Group fast-row compositor and fair group tick.');
})();