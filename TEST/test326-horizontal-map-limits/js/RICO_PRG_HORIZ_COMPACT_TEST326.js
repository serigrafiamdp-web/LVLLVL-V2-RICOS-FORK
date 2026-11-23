(function(){
'use strict';
// TEST206 compact multi-frame store: single-copy character rows + 4-bit packed colors.
// TEST205 remains the original driver for projects whose doubled rows already fit.
// Working buffers: $4000-$53ff (map), $5400-$67ff (colors), each <= 5120 B.
// Packed banks: $6800-$9fff, $b000-$cfff, $e000-$feff (skip group and vectors).
if(typeof ToPRGAdv==='undefined'||!window.RICO_TEST205_HORIZONTAL_MULTIFRAME){
 console.error('[RICO TEST206] Requires TEST205 multi-frame exporter');return;
}
var previous=ToPRGAdv.prototype.createPRG,engine=window.RICO_TEST205_HORIZONTAL_MULTIFRAME;
var POOLS=[{start:0x6800,end:0xa000},{start:0xb000,end:0xd000},{start:0xe000,end:0xff00}];
function b2(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function b4(v){return '$'+('0000'+(v&65535).toString(16)).slice(-4);}
function lines(bytes){
 var out=[];for(var i=0;i<bytes.length;i+=16)out.push('!byte '+bytes.slice(i,i+16).map(b2).join(','));
 return out.join('\n');
}
function swapOne(s,oldText,replacement){
 var i=s.indexOf(oldText);
 if(i<0||s.indexOf(oldText,i+oldText.length)>=0)throw new Error('TEST206: anchor changed: '+oldText.slice(0,90));
 return s.slice(0,i)+replacement+s.slice(i+oldText.length);
}
function compactFrame(d){
 var w=d.areaWidth;
 // TEST326: 96 was the trial ceiling. Two real 5120-byte work buffers
// ($4000-$53ff and $5400-$67ff) support <= 102 doubled columns.
if(w<40||w>255||d.map.length!==w*50||d.colors.length!==w*50)throw new Error('TEST326: geometría horizontal multiframe inválida.');
if(w*50>0x1400)throw new Error('TEST326: '+w+' columnas necesitan '+(w*50)+' bytes; buffer multiframe máximo 5120 bytes = 102 columnas.');
 var m=[],c=[],stride=Math.ceil(w/2);
 for(var row=0;row<25;row++){
  var off=row*w*2;
  for(var x=0;x<w;x++)m.push(d.map[off+x]&255);
  for(var cx=0;cx<w;cx+=2){
    var c0=d.colors[off+cx]&15,c1=cx+1<w?d.colors[off+cx+1]&15:0;
    c.push(c0|(c1<<4));
  }
 }
 return {map:m,color:c,colorStride:stride};
}
function allocate(frames){
 var pools=POOLS.map(function(x){return{x:x.start,end:x.end,ptr:x.start};}),all=[];
 function alloc(bytes,label){
  var p=null;
  for(var i=0;i<pools.length;i++)if(pools[i].end-pools[i].ptr>=bytes.length){p=pools[i];break;}
  if(!p)throw new Error('TEST206 RAM completa: los '+frames.length+' frames compactos ocupan mas que las zonas disponibles. Probá menos frames, reducir Scroll Area o compartir dibujos. No se elimina ninguna frame.');
  var result={address:p.ptr,bytes:bytes,label:label};p.ptr+=bytes.length;all.push(result);return result;
 }
 var refs=[];
 for(var f=0;f<frames.length;f++){
  var packed=compactFrame(frames[f]);
  refs.push({map:alloc(packed.map,'frame206_map_'+f),color:alloc(packed.color,'frame206_colors_'+f),colorStride:packed.colorStride});
 }
 return{refs:refs,entries:all,free:pools.reduce(function(s,x){return s+x.end-x.ptr;},0)};
}

// TEST420: lossless shared-frame/differential pack, activated only if TEST206's
// original bit-exact compact store exceeds the three existing safe RAM pools.
// Map bytes and packed 4-bit colors have independent medoid base frames.
// Every changed byte is addressed directly in the existing doubled work buffers;
// decoder never rewrites editor cells, charset, ECM palette, timing or scroll.
function equal420(a,b){
 if(!a||!b||a.length!==b.length)return false;
 for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}
function different420(a,b){
 if(a.length!==b.length)return Infinity;
 var n=0;for(var i=0;i<a.length;i++)if(a[i]!==b[i])n++;
 return n;
}
function patches420(base,data,width,kind){
 var color=kind==='color',stride=color?Math.ceil(width/2):width,bytes=[];
 for(var i=0;i<data.length;i++){
  if(base[i]===data[i])continue;
  var row=Math.floor(i/stride),x=(i%stride)*(color?2:1);
  var dst=(color?0x5400:0x4000)+row*(width*2)+x,hi=(dst>>8)&255;
  // Bit 7 marks the odd final color nibble: don't touch the next row/copy.
  if(color&&(width&1)&&x===width-1)hi|=0x80;
  bytes.push(dst&255,hi,data[i]&255);
 }
 bytes.push(0,0); // high byte zero is a safe end marker for $4000/$5400 data.
 return bytes;
}
function audit420(packed){
 if(!packed||packed.scheme!=='sparse420')return true;
 for(var i=0;i<packed.refs.length;i++){
  var r=packed.refs[i],width=r.width420;
  for(var ki=0;ki<2;ki++){
   var kind=ki?'color':'map',buffer=r[kind].bytes.slice(),patch=r[kind+'Patch'];
   if(patch){
    var seq=patch.bytes,baseAddr=ki?0x5400:0x4000;
    for(var j=0;j<seq.length;){
     var lo=seq[j++],hi=seq[j++];if(hi===0)break;
     if(j>=seq.length)throw Error('TEST420: patch '+kind+' truncado');
     var value=seq[j++],dst=(hi&127)*256+lo-baseAddr;
     var row=Math.floor(dst/(width*2)),col=dst%(width*2);
     var stride=ki?Math.ceil(width/2):width;
     if(row<0||row>=25||col>=width||(ki&&(col&1)))
       throw Error('TEST420: direccion invalida del delta de frame '+(i+1));
     buffer[row*stride+(ki?col/2:col)]=value;
    }
   }
   if(!equal420(buffer,r[kind+'Expected420']))
    throw Error('TEST420: reconstruccion sin perdida fallo en '+kind+' frame '+(i+1));
  }
 }
 return true;
}
function allocate420(frames){
 var comp=frames.map(function(f){var d=compactFrame(f);d.width=f.areaWidth;return d;});
 var refs=comp.map(function(f){return{width420:f.width,colorStride:f.colorStride,
  map:null,color:null,mapPatch:null,colorPatch:null,
  mapExpected420:f.map,colorExpected420:f.color};});
 var parts=[],groups={};
 for(var i=0;i<comp.length;i++){
  var width=comp[i].width;
  if(!groups[width])groups[width]=[];
  groups[width].push(i);
 }
 function newPart(data,label){
  var result={label:label,bytes:data.slice(),address:0};
  parts.push(result);return result;
 }
 for(var wstr in groups){
  if(!Object.prototype.hasOwnProperty.call(groups,wstr))continue;
  var indices=groups[wstr],width=+wstr;
  for(var ki=0;ki<2;ki++){
   var kind=ki?'color':'map',best=-1,bestCost=Infinity;
   for(var c=0;c<indices.length;c++){
    var candidate=indices[c],refdata=comp[candidate][kind],cost=refdata.length;
    for(var t=0;t<indices.length;t++){
     var other=indices[t];if(other===candidate)continue;
     var differences=different420(refdata,comp[other][kind]);
     cost+=differences===0?0:Math.min(refdata.length,differences*3+2);
    }
    if(cost<bestCost){bestCost=cost;best=candidate;}
   }
   var base=comp[best][kind],basePart=newPart(base,'frame420_'+kind+'_base_'+best);
   var rawCache=[{bytes:base,part:basePart}];
   for(var g=0;g<indices.length;g++){
    var fi=indices[g],data=comp[fi][kind];
    if(equal420(base,data)){refs[fi][kind]=basePart;continue;}
    var found=null;
    for(var z=0;z<rawCache.length;z++)if(equal420(rawCache[z].bytes,data)){
      found=rawCache[z].part;break;
    }
    if(found){refs[fi][kind]=found;continue;}
    var changes=different420(base,data);
    if(changes*3+2<data.length){
      refs[fi][kind]=basePart;
      refs[fi][kind+'Patch']=newPart(patches420(base,data,width,kind),
        'frame420_'+kind+'_delta_'+fi);
    }else{
      var raw=newPart(data,'frame420_'+kind+'_raw_'+fi);
      rawCache.push({bytes:data,part:raw});refs[fi][kind]=raw;
    }
   }
  }
 }
 // Largest-first to avoid first-fit fragmentation when 40/48/52 column
 // frames coexist. Allocation stays inside the original TEST206 safe pools.
 var pools=POOLS.map(function(p){return{start:p.start,end:p.end,ptr:p.start};});
 var ordered=parts.slice().sort(function(a,b){return b.bytes.length-a.bytes.length;});
 var required=ordered.reduce(function(sum,p){return sum+p.bytes.length;},0);
 for(var j=0;j<ordered.length;j++){
  var payload=ordered[j],pool=null;
  for(var k=0;k<pools.length;k++)if(pools[k].end-pools[k].ptr>=payload.bytes.length){
   pool=pools[k];break;
  }
  if(!pool)throw Error('TEST420: no entra el empaquetado diferencial ('+required+
    ' bytes) en bancos de RAM. Se conservaron las 24 frames, sin truncar ninguna.');
  payload.address=pool.ptr;pool.ptr+=payload.bytes.length;
 }
 var result={scheme:'sparse420',refs:refs,entries:parts,
  required:required,free:pools.reduce(function(sum,p){return sum+p.end-p.ptr;},0)};
 audit420(result);
 return result;
}

// TEST421: the five 2-tick still frames cannot afford the full ~40k
// instruction unpack every transition. Keep the immutable TEST420 sources
// but additionally store direct changes for consecutive equal-width frames.
// Use a separate bank after the packed data, never over group/charset/I-O.
function attachQuick421(frames,packed){
 if(packed.scheme!=='sparse420')return null;
 var raw=frames.map(compactFrame),refs=frames.map(function(){return null;});
 var payload=[],enabled=0;
 for(var i=1;i<frames.length;i++){
  var current=frames[i],previous=frames[i-1],w=current.areaWidth;
  if(current.duration>2||current.pixels!==0||previous.pixels!==0||
     previous.areaWidth!==w||previous.bank!==current.bank)continue;
  var a=raw[i-1],b=raw[i],record={};
  for(var ki=0;ki<2;ki++){
   var kind=ki?'color':'map',different=different420(a[kind],b[kind]);
   if(!different){record[kind+'Offset']=-1;continue;}
   var patch=patches420(a[kind],b[kind],w,kind);
   record[kind+'Offset']=payload.length;
   Array.prototype.push.apply(payload,patch);
  }
  refs[i]=record;enabled++;
 }
 if(!enabled)return null;
 var maxEnd=0;
 for(var x=0;x<packed.entries.length;x++)
  maxEnd=Math.max(maxEnd,packed.entries[x].address+packed.entries[x].bytes.length);
 var start=Math.max(0xb000,maxEnd);
 if(start+payload.length>0xd000)return null;
 var part={address:start,bytes:payload,label:'frame421_quick_transition_data'};
 packed.entries.push(part);
 var result={refs:refs,frames:frames.length,bytes:payload.length,enabled:enabled};
 for(var j=0;j<refs.length;j++)if(refs[j]){
  var r=refs[j];
  if(r.mapOffset>=0)r.mapAddress=start+r.mapOffset;
  if(r.colorOffset>=0)r.colorAddress=start+r.colorOffset;
 }
 packed.quick421=result;
 return result;
}
function activateQuick421(source,quick){
 var n=quick.frames;
 function swap(a,b,name){var i=source.indexOf(a);
  if(i<0||source.indexOf(a,i+a.length)>=0)
   throw Error('TEST421: ASM anchor '+name+' not found exactly once.');
  source=source.slice(0,i)+b+source.slice(i+a.length);
 }
 // The old unpack still handles the first frame, different widths, jumping
 // frames, and map-scroll transitions. Fast path requires precisely the
 // next frame index and the previously decoded shared work buffers.
 swap('unpack_frame206\n ldx frame_index205',
 [
 'unpack_frame206',
 ' lda frame421_active',
 ' beq unpack_full421',
 ' ldx frame_index205',
 ' lda frame421_enabled,x',
 ' beq unpack_full421',
 ' lda frame421_previous',
 ' clc',' adc #$01',' cmp #$'+('0'+(n&255).toString(16)).slice(-2),
 ' bcc unpack_index_valid421',
 ' lda #$00',
 'unpack_index_valid421',
 ' cmp frame_index205',
 ' bne unpack_full421',
 ' lda #$01',' sta frame421_mode',
 ' jsr apply_delta420',
 ' lda #$00',' sta frame421_mode',
 ' lda frame_index205',' sta frame421_previous',
 ' rts',
 'unpack_full421',
 ' jsr unpack_original421',
 ' lda #$01',' sta frame421_active',
 ' lda frame_index205',' sta frame421_previous',
 ' rts',
 'unpack_original421',
 ' ldx frame_index205'
 ].join('\n'),'fast frame gate');
 swap('apply_delta420\n ldx frame_index205\n lda frame420_map_patch_lo,x',
 [
 'apply_delta420',' ldx frame_index205',
 ' lda frame421_mode',' beq delta420_map_base421',
 ' lda frame421_map_patch_lo,x',' sta u_patch_src_lo',
 ' lda frame421_map_patch_hi,x',' sta u_patch_src_hi',
 ' jmp delta420_map_ready421',
 'delta420_map_base421',' lda frame420_map_patch_lo,x'
 ].join('\n'),'fast map source');
 swap('lda frame420_map_patch_hi,x\n sta u_patch_src_hi\n beq delta420_color_init',
 'lda frame420_map_patch_hi,x\n sta u_patch_src_hi\n'+
 'delta420_map_ready421\n beq delta420_color_init',
 'map pointer decision');
 swap('delta420_color_init\n ldx frame_index205\n lda frame420_color_patch_lo,x',
 [
 'delta420_color_init',' ldx frame_index205',
 ' lda frame421_mode',' beq delta420_color_base421',
 ' lda frame421_color_patch_lo,x',' sta u_patch_src_lo',
 ' lda frame421_color_patch_hi,x',' sta u_patch_src_hi',
 ' jmp delta420_color_ready421',
 'delta420_color_base421',
 ' lda frame420_color_patch_lo,x'
 ].join('\n'),'fast color source');
 swap('lda frame420_color_patch_hi,x\n sta u_patch_src_hi\n beq delta420_done',
 'lda frame420_color_patch_hi,x\n sta u_patch_src_hi\n'+
 'delta420_color_ready421\n beq delta420_done',
 'color pointer decision');
 function table(name,fn){return name+'\n'+lines(quick.refs.map(fn))+'\n';}
 function addr(ref,key){return ref&&ref[key]||0;}
 source+='frame421_active\n!byte $00\nframe421_previous\n!byte $ff\n'+
  'frame421_mode\n!byte $00\n'+
  table('frame421_enabled',function(r){return r?1:0;})+
  table('frame421_map_patch_lo',function(r){return addr(r,'mapAddress')&255;})+
  table('frame421_map_patch_hi',function(r){return addr(r,'mapAddress')>>8;})+
  table('frame421_color_patch_lo',function(r){return addr(r,'colorAddress')&255;})+
  table('frame421_color_patch_hi',function(r){return addr(r,'colorAddress')>>8;});
 return source;
}

function allocateSafe420(frames){
 try{return allocate(frames);}
 catch(error){
  if(String(error&&error.message||error).indexOf('TEST206 RAM completa')<0)throw error;
  var sparse=allocate420(frames);
  window.RICO_TEST420_RAM={frames:frames.length,bytes:sparse.required,
    free:sparse.free,scheme:sparse.scheme,validated:true};
  console.log('[RICO TEST420] Validated lossless sparse pack: '+frames.length+
    ' frames, '+sparse.required+' RAM bytes, '+sparse.free+' spare.');
  return sparse;
 }
}

function synthCollect(self){
 var ed=self.editor,fs=ed&&ed.graphic&&ed.graphic.frames||[];
 if(fs.length<2||fs.length>255)throw new Error('TEST206 requiere entre 2 y 255 frames para indexarlas en el C64.');
 // The existing TEST205 collector deliberately has a small 12KB total limit.
 // Reuse its precisely tested *per-frame* camera/data collection by providing
 // a one-frame virtual graphic for each frame, as in TEST205.
 var layer=ed.layers.getSelectedLayerObject(),gr=ed.graphic,result=[],input=H();
 for(var n=0;n<fs.length;n++){
  var frame=fs[n],current=frame,t=frame.ricoMapScrollV1&&frame.ricoMapScrollV1.type;
  var still=!t;
  if(t&&t!=='left'&&t!=='right')throw new Error('TEST206: frame '+(n+1)+' requiere scroll Left/Right o OFF; no se exporta otro efecto silenciosamente.');
  if(still){
   var w=frame.ricoWindowDimensionV1||{};
   // TEST422: a still 52x25 editor Window is not a 52-column C64 viewport.
   // Center its existing 40-column hardware view (X=6) without changing the
   // 52-column source map, glyphs or the next scrolling frame's geometry.
   if(w.width===52&&w.height===25&&w.x===0&&w.y===0&&
      gr.getGridWidth&&gr.getGridWidth()===52){
     w=Object.assign({},w,{x:6,width:40});
   }else if(w.width!==40||w.height!==25){
     w={x:0,y:0,width:40,height:25};
   }
   var area=frame.ricoScrollAreaV1||{};
   if(area.width<40||area.height<25)area={x:w.x||0,y:w.y||0,width:40,height:25};
   current=Object.assign({},frame,{ricoMapScrollV1:{type:'right',pixelsPerStep:1,ticksPerStep:1},ricoWindowDimensionV1:w,ricoScrollAreaV1:area});
  }
  var g=Object.create(gr);g.frames=[current];
  var l=Object.create(layer);
  l.getCell=function(index){return layer.getCell.call(layer,Object.assign({},index,{frame:this.__rico206Frame}));};
  l.__rico206Frame=n;
  if(layer.getBackgroundColor)l.getBackgroundColor=function(){return layer.getBackgroundColor.call(layer,this.__rico206Frame);};
  if(layer.getBorderColor)l.getBorderColor=function(){return layer.getBorderColor.call(layer,this.__rico206Frame);};
  var ls=Object.create(ed.layers);ls.getSelectedLayerObject=function(){return l;};
  var vEd=Object.create(ed);vEd.graphic=g;vEd.layers=ls;
  var v=Object.create(self);v.editor=vEd;
  var d=input.collect(v);
  if(still){d.type='right';d.pixels=0;}
  var duration=12;try{duration=gr.getFrameDuration(n);}catch(e){duration=frame.duration;}
  duration=Number(duration);if(!Number.isInteger(duration)||duration<1)duration=12;
  if(duration>1024)duration=1024;
  d.duration=duration;
  result.push(d);
 }
 return result;
}
function H(){var h=window.RICO_TEST186_HORIZONTAL;if(!h||!h.collect)throw new Error('Falta motor horizontal TEST203.');return h;}
function memoryStats(frames){
 var doubled=0;for(var i=0;i<frames.length;i++)doubled+=frames[i].map.length;
 return doubled;
}
function sourceLoader206(refs){
 var out=[
 'u_srcmap_lo=$60','u_srcmap_hi=$61','u_srccol_lo=$62','u_srccol_hi=$63',
 'u_dstmap_lo=$64','u_dstmap_hi=$65','u_dstcol_lo=$66','u_dstcol_hi=$67',
 'u_width=$68','u_colorstride=$69','u_stride_lo=$6a','u_stride_hi=$6b',
 'u_rows=$6c','u_char=$6d','u_color=$6e'
 ];
 var add=function(){for(var i=0;i<arguments.length;i++)out.push(arguments[i]);};
 add('unpack_frame206',
 ' ldx frame_index205',
 ' lda frame206_map_lo,x',' sta u_srcmap_lo',
 ' lda frame206_map_hi,x',' sta u_srcmap_hi',
 ' lda frame206_color_lo,x',' sta u_srccol_lo',
 ' lda frame206_color_hi,x',' sta u_srccol_hi',
 ' lda frame205_width,x',' sta u_width',
 ' lda frame206_colorstride,x',' sta u_colorstride',
 ' lda frame205_stride_lo,x',' sta u_stride_lo',
 ' lda frame205_stride_hi,x',' sta u_stride_hi',
 ' lda #<world_map_data',' sta u_dstmap_lo',
 ' lda #>world_map_data',' sta u_dstmap_hi',
 ' lda #<world_colors',' sta u_dstcol_lo',
 ' lda #>world_colors',' sta u_dstcol_hi',
 ' lda #$19',' sta u_rows',
 'unpack_row206',' ldx #$00',
 'unpack_col206',
 ' txa',' tay',' lda (u_srcmap_lo),y',' sta u_char',
 ' sta (u_dstmap_lo),y',
 ' txa',' clc',' adc u_width',' tay',
 ' lda u_char',' sta (u_dstmap_lo),y',
 ' txa',' lsr',' tay',' lda (u_srccol_lo),y',' sta u_color',
 ' txa',' and #$01',' beq unpack_even206',
 ' lda u_color',' lsr',' lsr',' lsr',' lsr',' jmp unpack_color_done206',
 'unpack_even206',' lda u_color',' and #$0f',
 'unpack_color_done206',' sta u_color',
 ' txa',' tay',' lda u_color',' sta (u_dstcol_lo),y',
 ' txa',' clc',' adc u_width',' tay',
 ' lda u_color',' sta (u_dstcol_lo),y',
 ' inx',' cpx u_width',' beq unpack_row_done206',
 ' jmp unpack_col206',
 'unpack_row_done206',
 ' clc',' lda u_srcmap_lo',' adc u_width',' sta u_srcmap_lo',
 ' lda u_srcmap_hi',' adc #$00',' sta u_srcmap_hi',
 ' clc',' lda u_srccol_lo',' adc u_colorstride',' sta u_srccol_lo',
 ' lda u_srccol_hi',' adc #$00',' sta u_srccol_hi',
 ' clc',' lda u_dstmap_lo',' adc u_stride_lo',' sta u_dstmap_lo',
 ' lda u_dstmap_hi',' adc u_stride_hi',' sta u_dstmap_hi',
 ' clc',' lda u_dstcol_lo',' adc u_stride_lo',' sta u_dstcol_lo',
 ' lda u_dstcol_hi',' adc u_stride_hi',' sta u_dstcol_hi',
 ' dec u_rows',' beq unpack_end206',
 ' jmp unpack_row206',
 'unpack_end206',' rts');
 function table(label,method){add(label,lines(refs.map(method)));}
 table('frame206_map_lo',function(x){return x.map.address&255;});
 table('frame206_map_hi',function(x){return x.map.address>>8;});
 table('frame206_color_lo',function(x){return x.color.address&255;});
 table('frame206_color_hi',function(x){return x.color.address>>8;});
 table('frame206_colorstride',function(x){return x.colorStride;});
 return out.join('\n');
}

// TEST420 runtime applies pre-addressed sparse changes only after unpacking
// the selected base/raw frame. No per-frame reconstruction from prior frames:
// frame transitions, looping and Ping Pong keep deterministic random access.
function sourceLoader420(refs,quick){
 var source=sourceLoader206(refs);
 var asm=[
 'unpack_end206',' jsr apply_delta420',' rts',
 'u_patch_src_lo=$78','u_patch_src_hi=$79',
 'u_patch_dst_lo=$7a','u_patch_dst_hi=$7b',
 'u_patch_flags=$7c','u_patch_value=$7d',
 'apply_delta420',
 ' ldx frame_index205',
 ' lda frame420_map_patch_lo,x',' sta u_patch_src_lo',
 ' lda frame420_map_patch_hi,x',' sta u_patch_src_hi',
 ' beq delta420_color_init',
 'delta420_map_loop',
 ' ldy #$00',' lda (u_patch_src_lo),y',' sta u_patch_dst_lo',
 ' iny',' lda (u_patch_src_lo),y',
 ' bne delta420_map_write',' jmp delta420_color_init',
 'delta420_map_write',' sta u_patch_dst_hi',
 ' iny',' lda (u_patch_src_lo),y',
 ' ldy #$00',' sta (u_patch_dst_lo),y',
 ' ldy u_width',' sta (u_patch_dst_lo),y',
 ' jsr delta420_advance',' jmp delta420_map_loop',
 'delta420_color_init',
 ' ldx frame_index205',
 ' lda frame420_color_patch_lo,x',' sta u_patch_src_lo',
 ' lda frame420_color_patch_hi,x',' sta u_patch_src_hi',
 ' beq delta420_done',
 'delta420_color_loop',
 ' ldy #$00',' lda (u_patch_src_lo),y',' sta u_patch_dst_lo',
 ' iny',' lda (u_patch_src_lo),y',
 ' bne delta420_color_write',' jmp delta420_done',
 'delta420_color_write',
 ' sta u_patch_flags',' and #$7f',' sta u_patch_dst_hi',
 ' iny',' lda (u_patch_src_lo),y',' sta u_patch_value',
 ' and #$0f',' ldy #$00',' sta (u_patch_dst_lo),y',
 ' ldy u_width',' sta (u_patch_dst_lo),y',
 ' lda u_patch_flags',' bmi delta420_next_color',
 ' lda u_patch_value',' lsr',' lsr',' lsr',' lsr',
 ' ldy #$01',' sta (u_patch_dst_lo),y',
 ' ldy u_width',' iny',' sta (u_patch_dst_lo),y',
 'delta420_next_color',
 ' jsr delta420_advance',' jmp delta420_color_loop',
 'delta420_done',' rts',
 'delta420_advance',
 ' clc',' lda u_patch_src_lo',' adc #$03',' sta u_patch_src_lo',
 ' bcc delta420_advance_done',' inc u_patch_src_hi',
 'delta420_advance_done',' rts'
 ].join('\n');
 source=swapOne(source,'unpack_end206\n rts',asm);
 function table(label,part){
  return label+'_lo\n'+lines(refs.map(function(f){
   var r=f[part];return r?r.address&255:0;
  }))+'\n'+label+'_hi\n'+lines(refs.map(function(f){
   var r=f[part];return r?r.address>>8:0;
  }));
 }
 var complete=source+'\n'+table('frame420_map_patch','mapPatch')
  +'\n'+table('frame420_color_patch','colorPatch')+'\n';
 return quick?activateQuick421(complete,quick):complete;
}

function build206(data){
 var frames=data.frames,packed=data.packed;
 var fake={frames:frames,entry:frames.map(function(f){return {map:0x4000,colors:0x5400,length:f.map.length};})};
 var src=engine.build(fake);
 // The old 12KB buffers are now only ONE frame's shared work area.
 var maximum=frames.reduce(function(n,f){return Math.max(n,f.map.length);},0);
 if(maximum>0x1400)throw new Error('TEST206: el buffer 2x excede los 5 KB disponibles.');
 var empty=Array(maximum).fill(0);
 var mapData='*=$4000\nworld_map_data\n'+lines(empty)+'\n';
 var colorData='*=$5400\nworld_colors\n'+lines(empty)+'\n';
 var mapStart=src.indexOf('*=$4000\nworld_map_data\n'),colorStart=src.indexOf('*=$7000\nworld_colors\n'),groupStart=src.indexOf('*=$a000\n');
 if(mapStart<0||colorStart<0||groupStart<0||!(mapStart<colorStart&&colorStart<groupStart))throw new Error('TEST206: bancos del motor TEST205 no identificados.');
 src=src.slice(0,mapStart)+mapData+colorData+src.slice(groupStart);
 // Decode the current compact frame BEFORE preparing the 40x25 hidden screen.
 src=swapOne(src,'jsr load_frame205\n jsr commit_frame205',
  'jsr load_frame205\n jsr unpack_frame206\n jsr commit_frame205');
 src=swapOne(src,'lda back_hi\n sta dst_hi\n jsr render_to_dst',
  'lda frame_request205\n beq frame206_already_unpacked\n jsr unpack_frame206\nframe206_already_unpacked\n lda back_hi\n sta dst_hi\n jsr render_to_dst');
 // Frame map/color pointers already refer to the shared working $4000/$5400.
 src=swapOne(src,'*=$3000\ncharset_bank1',
  (packed.scheme==='sparse420'?sourceLoader420(packed.refs,packed.quick421):sourceLoader206(packed.refs))+'\n*=$3000\ncharset_bank1');
 // Packed resources live in the free RAM banks, never in the group at $A000/$A800.
 var blobs=packed.entries.slice().sort(function(a,b){return a.address-b.address;});
 // Preserve ascending assembler segments. $6800-$9fff must precede the
 // group engine at $a000/$a800; higher banks follow it.
 var underGroup=blobs.filter(function(x){return x.address<0xa000;}).map(function(x){return '*='+b4(x.address)+'\n'+x.label+'\n'+lines(x.bytes);}).join('\n');
 var aboveGroup=blobs.filter(function(x){return x.address>=0xb000;}).map(function(x){return '*='+b4(x.address)+'\n'+x.label+'\n'+lines(x.bytes);}).join('\n');
 src=swapOne(src,'*=$a000\n',underGroup+'\n*=$a000\n');
 if(aboveGroup)src+='\n'+aboveGroup+'\n';
 return src;
}
function assemble206(self,asm){
 var a=g_app&&g_app.assembler;if(!a)throw new Error('Falta ensamblador LVLLVL.');
 var r=a.assemble(asm,0x0801);
 if(!r||!r.success)throw new Error('TEST206 assembler: '+((r&&r.errors)||[]).map(function(e){return e.message||String(e);}).join(' | '));
 var mem=a.getMemory(),prg=new Uint8Array(2+r.end-r.start);
 prg[0]=r.start&255;prg[1]=(r.start>>8)&255;
 for(var i=r.start;i<r.end;i++)prg[2+i-r.start]=mem[i]&255;
 self.prg=prg;return prg;
}

// Generic ECM mode is a first-class path in TEST206, not an export hook.
function hex(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function asCode(v){return Number(v);}
function isECM(mode){return mode==='c64ecm';}
function isCompatibleVideo(mode){return mode==='c64standard'||isECM(mode);}
// A UI selection, an empty object, or stale metadata is not a loaded SID.
function actualSIDPayload(value,depth){
 if(!value||depth>3)return false;
 if(typeof value==='string'){
  var str=value.trim();
  return str.slice(0,4)==='PSID'||str.slice(0,4)==='RSID'||
   str.slice(0,6)==='UFNJRA'||str.slice(0,6)==='UlNJRA';
 }
 var bytes=null;
 if(typeof ArrayBuffer!=='undefined'&&value instanceof ArrayBuffer)
  bytes=new Uint8Array(value);
 else if(typeof ArrayBuffer!=='undefined'&&ArrayBuffer.isView(value))
  bytes=new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
 else if(Array.isArray(value))bytes=value;
 if(bytes&&bytes.length>=4)
  return (bytes[0]===80||bytes[0]===82)&&bytes[1]===83&&
   bytes[2]===73&&bytes[3]===68;
 if(typeof value==='object'){
  var keys=['sidData','musicData','data','bytes','binary','fileData','buffer','content'];
  for(var i=0;i<keys.length;i++){
   var v=value[keys[i]];
   if(v&&v!==value&&actualSIDPayload(v,depth+1))return true;
  }
 }
 return false;
}
function sidActive(args){
 if(!args)return false;
 // The native music setting alone is not proof that a tune is attached.
 return actualSIDPayload(args.sidData,0)||
   actualSIDPayload(args.sid,0)||
   actualSIDPayload(args.musicData,0)||
   actualSIDPayload(args.music,0);
}
function frameBg(layer,n){return Number(layer.getBackgroundColor(n));}
function effectiveBG(layer,n,c,mode,main){
 var t=Number(c.t),v=c.bc;
 if(v===undefined||v===null||v===false||v===-1){
   if(isECM(mode)&&(t>>6)>0){
     var register=t>>6;
     return Number(layer.getC64ECMColor&&layer.getC64ECMColor(register,n));
   }
   return main;
 }
 var raw=Number(v);
 if(isECM(mode)&&raw>=0&&raw<=3){
   if(raw===0)return main;
   return Number(layer.getC64ECMColor&&layer.getC64ECMColor(raw,n));
 }
 return raw;
}
function identify(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,
     l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!g||!fs||(fs.length<2||fs.length>32)||g.getGridWidth()!==52||g.getGridHeight()!==25||!l)return null;
 var mode=l.getScreenMode&&l.getScreenMode();
 // TEST421: the file can remain editable in Text Mode while Export > PRG
 // explicitly selects Extended Background Colour Mode. Route by OUTPUT mode,
 // not only by the editor layer mode; never hijack a normal Text Mode export.
 var requested=args&&String(args.mode||'').toLowerCase();
 if(mode==='textmode'&&(requested==='extended'||requested==='c64ecm'||requested==='ecm'))
   mode='c64ecm';
 if(!isCompatibleVideo(mode)||!l.getCell||!l.getTileSet)return null;
 for(var i=0;i<fs.length;i++){
  var cfg=fs[i]&&fs[i].ricoMapScrollV1||{},dir=cfg.type||'';
  if(i<fs.length-1&&dir)return null;
  if(i===fs.length-1&&dir!=='right'&&dir!=='left')return null;
 }
 // The same glyph bank is shared by all selected frames.
 if(fs.some(function(f){return f.charsetBank===2;}))return null;
 return{g:g,ed:ed,frames:fs,layer:l,mode:mode,args:args||{}};
}
function effectiveColor408(layer,frame,cell,main){
 // LVLLVL stores actual C64 palette numbers in bc (0..15), not an ECM slot,
 // for imported EBCM artwork such as NINE; -1 means use this frame's bgColor.
 var value=cell&&cell.bc;
 if(value===undefined||value===null||value===false||Number(value)<0)return main;
 value=Number(value);
 if(!Number.isInteger(value)||value>15)throw Error('TEST408: fondo C64 inválido '+value);
 return value;
}
function analyze(profile){
 var fs=profile.frames,layer=profile.layer,ts=layer.getTileSet(),
     tiles=ts&&ts.tileData,glyphs={},foreground={},palettes=[],slotsByFrame=[];
 if(!tiles||tiles.length<64||ts.getTileWidth()!==8||ts.getTileHeight()!==8)
  throw Error('TEST408: charset 8x8 incompleto.');
 var rec=ts.getDocRecord&&ts.getDocRecord(),settings=rec&&rec.data||{},
     groups=settings.ricoGroupAnimationsV1||{};
 if(Object.keys(groups).some(function(k){return Array.isArray(groups[k])&&groups[k].length;}))
   throw Error('TEST408: Group Animate + ECM necesita una ruta combinada.');
 for(var n=0;n<fs.length;n++){
  var main=frameBg(layer,n),bgSet={},fr=fs[n],win=fr.ricoWindowDimensionV1||{},
      area=fr.ricoScrollAreaV1||{};
  if(!Number.isInteger(main)||main<0||main>15)throw Error('TEST408: fondo global inválido frame '+(n+1));
  // A still frame may deliberately use the full 52x25 source; the C64
  // continues to display 40 columns. Only the moving frame needs strict
  // viewport geometry. Preserve its original source and frame index.
  var still=!((fr.ricoMapScrollV1||{}).type);
  if(win.height!==25||(!still&&(win.width!==40&&win.width!==41))||
     (still&&(!Number.isInteger(win.width)||win.width<40||win.width>52))||
     !Number.isInteger(win.x)||win.x<0||win.x+40>52)
    throw Error('TEST408: Window no compatible en frame '+(n+1));
  if(n===fs.length-1&&(!Number.isInteger(area.x)||!Number.isInteger(area.width)||
      area.x<0||area.width<40||area.x+area.width>52||
      area.y!==0||area.height!==25))
    throw Error('TEST408: Scroll Area no compatible en frame '+(n+1));
  for(var y=0;y<25;y++)for(var x=0;x<52;x++){
    var c=layer.getCell({frame:n,x:x,y:y})||{},raw=Number(c.t),
        glyph=profile.mode==='c64ecm'?(raw&63):raw,
        bg=effectiveColor408(layer,n,c,main);
    if(!Number.isInteger(raw)||raw<0||raw>255||glyph<0||glyph>=64)
      throw Error('TEST408: glifo fuera del rango ECM en frame '+(n+1)+' X'+x+' Y'+y);
    if(!tiles[glyph]||!tiles[glyph].data)
      throw Error('TEST408: faltan pixels del glifo '+glyph);
    glyphs[glyph]=true;bgSet[bg]=true;foreground[Number(c.fc)]=true;
  }
  var actual=Object.keys(bgSet).map(Number).sort(function(a,b){return a-b;});
  if(actual.length>4)throw Error('TEST408: frame '+(n+1)+' necesita '+actual.length+' fondos ECM; máximo 4.');
  var palette=[main].concat(actual.filter(function(v){return v!==main;}));
  while(palette.length<4)palette.push(main);
  var slots={};for(var k=0;k<4;k++)if(slots[palette[k]]===undefined)slots[palette[k]]=k;
  palettes.push(palette);slotsByFrame.push(slots);
 }
 return{palettes:palettes,slotsByFrame:slotsByFrame,
   glyphs:Object.keys(glyphs).length,foreground:Object.keys(foreground).map(Number)};
}
function encodeCollected(profile,plan,frames){
 var layer=profile.layer,fs=profile.frames;
 if(!Array.isArray(frames)||frames.length!==fs.length)
   throw Error('TEST408: faltan frames en TEST206.');
 var changed=0,total=0,slotCounts=[0,0,0,0],perFrameSlots=[];
 for(var n=0;n<frames.length;n++){
   var d=frames[n],width=d.areaWidth,ww=fs[n].ricoWindowDimensionV1||{},
       world=fs[n].ricoScrollAreaV1||{},
       // TEST423: the collector reads a still frame from Scroll Area, not
       // Window. In a 52x25 source with Window X=6/W=40, using X=6 for all
       // 52 collected columns causes 6+52>52 and rejects valid geometry.
       // Preserve the data origin from the actual selected source rectangle.
       x0=(Number.isInteger(world.x)&&Number(world.width)===width
            ?world.x:ww.x),
       y0=ww.y||0,localCounts=[0,0,0,0],slots=plan.slotsByFrame[n];
   if(width<40||width>52||!Array.isArray(d.map)||d.map.length!==width*50||
      !Array.isArray(d.colors)||d.colors.length!==width*50||
      x0<0||x0+width>52||y0<0||y0+25>25)
     throw Error('TEST408: geometría de frames incompatible con TEST206.');
   for(var y=0;y<25;y++)for(var x=0;x<width;x++){
     var c=layer.getCell({frame:n,x:x0+x,y:y0+y})||{},
         raw=Number(c.t),glyph=profile.mode==='c64ecm'?(raw&63):raw,
         bg=effectiveColor408(layer,n,c,frameBg(layer,n)),slot=slots[bg];
     if(!Number.isInteger(glyph)||glyph<0||glyph>=64||slot===undefined)
       throw Error('TEST408: fondo o glifo sin codificación en frame '+(n+1)+' X'+x+' Y'+y);
     var code=glyph|(slot<<6),off=y*width*2+x;
     if(d.map[off]!==code)changed++;
     d.map[off]=code;d.map[off+width]=code;
     total++;slotCounts[slot]++;localCounts[slot]++;
   }
   d.bg=plan.palettes[n][0];
   perFrameSlots.push(localCounts);
 }
 return{encodedCells:total,changedCellCodes:changed,slotCounts:slotCounts,perFrameSlots:perFrameSlots};
}
function replaceRequired(src,a,b,label){
 var first=src.indexOf(a);
 if(first<0)throw Error('TEST408 ASM anchor missing: '+label);
 if(src.indexOf(a,first+a.length)>=0)
  throw Error('TEST408 ASM anchor repeated: '+label);
 return src.slice(0,first)+b+src.slice(first+a.length);
}
function patchASM(source,palettes){
 source=replaceRequired(source,
   'apply_horizontal\n lda fine_pos\n and #$07\n sta $d016\n lda #$1b\n sta $d011',
   'apply_horizontal\n lda fine_pos\n and #$07\n sta $d016\n lda #$5b\n sta $d011',
   'VIC ECM $D011');
 var p=palettes[0],marker=' lda #'+hex(p[0])+'\n sta $d021';
 source=replaceRequired(source,marker,marker+
   '\n lda #'+hex(p[1])+'\n sta $d022'+
   '\n lda #'+hex(p[2])+'\n sta $d023'+
   '\n lda #'+hex(p[3])+'\n sta $d024','initial ECM colors');
 var commit=' sta $d021\n lda frame205_border,x';
 source=replaceRequired(source,commit,
  ' sta $d021\n lda frame408_bg2,x\n sta $d022'+
  '\n lda frame408_bg3,x\n sta $d023'+
  '\n lda frame408_bg4,x\n sta $d024\n lda frame205_border,x',
  'per-frame ECM register updates');
 var byteTable=function(label,slot) {
   return label+'\n!byte '+palettes.map(function(p){return hex(p[slot]);}).join(',')+'\n';
 };
 source=replaceRequired(source,'*=$3000\ncharset_bank1',
   byteTable('frame408_bg2',1)+byteTable('frame408_bg3',2)+
   byteTable('frame408_bg4',3)+'*=$3000\ncharset_bank1',
   'ECM per-frame tables');
 if(source.indexOf('frame205_bg')<0||source.indexOf('unpack_frame206')<0)
   throw Error('TEST408: el scheduler TEST206 no está presente.');
 return source;
}
function matches(arr,pattern){
 outer:for(var i=2;i<=arr.length-pattern.length;i++){
  for(var j=0;j<pattern.length;j++)if(arr[i+j]!==pattern[j])continue outer;
  return true;
 }return false;
}
function auditBinary(bytes,palettes){
 var p=palettes[0],d011=matches(bytes,[0xa9,0x5b,0x8d,0x11,0xd0]);
 var init=p.slice(1).every(function(c,j){
  return matches(bytes,[0xa9,c,0x8d,0x22+j,0xd0]);
 });
 var commits=[0x22,0x23,0x24].every(function(reg){
  return bytes.some(function(v,i){
   return i+2<bytes.length&&v===0x8d&&bytes[i+1]===reg&&bytes[i+2]===0xd0;
  });
 });
 return{ECM_D011:d011,paletteD022to24:init,perFrameRegisters:commits,
   valid:!!(d011&&init&&commits)};
}
// Verify the actual PRG contains every packed frame byte, not just VIC-II
// setup instructions. This closes the TEST400 false-positive audit gap.
function auditPacked(bytes,packed,expected){
 if(!packed||!Array.isArray(packed.refs)||packed.refs.length!==expected.perFrameSlots.length||
    !Array.isArray(packed.entries)||(packed.scheme!=='sparse420' && packed.entries.length!==2*expected.perFrameSlots.length))
  throw Error('TEST408: expected all packed maps and matching color banks.');
 var origin=bytes[0]|(bytes[1]<<8),counts=[0,0,0,0],checked=0;
 for(var i=0;i<packed.entries.length;i++){
  var e=packed.entries[i],off=2+e.address-origin;
  if(off<2||off+e.bytes.length>bytes.length)
   throw Error('TEST408: packed frame data falls outside the assembled PRG: '+e.label);
  for(var j=0;j<e.bytes.length;j++){
   if(bytes[off+j]!==e.bytes[j])
    throw Error('TEST408: PRG resource differs from packed data at '+e.label+' byte '+j);
   checked++;
  }
 }
 for(var f=0;f<packed.refs.length;f++){
  var raw=packed.scheme==='sparse420'?packed.refs[f].mapExpected420:packed.refs[f].map.bytes;
  var expectedCells=expected.perFrameSlots[f].reduce(function(a,b){return a+b;},0);
  if(raw.length!==expectedCells)
   throw Error('TEST408: frame '+(f+1)+' packed character count mismatch.');
  for(var k=0;k<raw.length;k++)counts[(raw[k]>>6)&3]++;
 }
 if(counts.some(function(v,i){return v!==expected.slotCounts[i];}))
  throw Error('TEST408: ECM color-selection bits differ after frame packing. Expected '+
    expected.slotCounts+'; got '+counts);
 return{valid:true,frameCount:expected.perFrameSlots.length,bytesChecked:checked,slotCounts:counts};
}

// Generate TEST405-compatible per-camera color change tables for ANY frame
// count; the 40x25 screen and the last moving frame govern the color deltas.
function incrementalPlan406(frames,packed){
 // TEST421: last scrolling frame needs 1T/8px color updates even when it has
 // >60 changed color-RAM cells per step. Table data are distributed across
 // two free post-payload RAM banks without crossing C64 I/O or the group area.
 // Unsupported memory layouts fall back safely to the previous PASS renderer.
 if(!frames||frames.length<2||!packed||!packed.entries)return null;
 var fr=frames[frames.length-1],n=fr.areaWidth,dir=fr.type;
 if(n<40||n>255||fr.srcStride!==2*n||fr.colors.length!==50*n||
   (dir!=='right'&&dir!=='left'))return null;
 var counts=[],parts=[],total=0,max=0;
 for(var x=0;x<n;x++){
  var prev=dir==='right'?(x+1)%n:(x+n-1)%n,delta=[];
  for(var y=0;y<25;y++)for(var col=0;col<40;col++){
   var row=y*n*2,oldColor=fr.colors[row+(prev+col)%n]&15,
       newColor=fr.colors[row+(x+col)%n]&15;
   if(oldColor===newColor)continue;
   var dst=y*40+col;
   delta.push(dst&255,dst>>8,newColor);
  }
  var count=delta.length/3;
  if(count>128)return null; // bounded IRQ workload, 8-bit count
  if(count>max)max=count;
  counts.push(count);parts.push(delta);total+=delta.length;
 }
 // Keep every new segment above the highest packed data segment to preserve
 // ascending assembly addresses. This deliberately forgoes holes if packed
 // resources already reached $E000, rather than risking an overlay.
 var packedEnd=0;
 for(var k=0;k<packed.entries.length;k++){
  var entry=packed.entries[k],end=entry.address+entry.bytes.length;
  if(end>packedEnd)packedEnd=end;
 }
 if(packedEnd>0xd000)return null;
 var pools=[
  {ptr:Math.max(0xb000,packedEnd),end:0xd000},
  {ptr:0xe000,end:0xff00}
 ];
 if(pools[0].ptr>0xd000)return null;
 function allocateBytes(size){
  for(var p=0;p<pools.length;p++){
   if(pools[p].end-pools[p].ptr>=size){
    var position=pools[p].ptr;pools[p].ptr+=size;return position;
   }
  }
  return null;
 }
 var tableBytes=3*n,tablePos=allocateBytes(tableBytes);
 if(tablePos===null)return null;
 var locations=[];
 for(var i=0;i<n;i++){
  var a=allocateBytes(parts[i].length);
  if(a===null)return null;
  locations.push(a);
 }
 var low=locations.map(function(a){return a&255;});
 var high=locations.map(function(a){return(a>>8)&255;});
 function byteRows(data){
  var lines=[];for(var j=0;j<data.length;j+=16)
   lines.push('!byte '+data.slice(j,j+16).map(hex).join(','));
  return lines.join('\n');
 }
 function segment(addr,label,data){
  return '*=$'+('0000'+addr.toString(16)).slice(-4)+
    '\n'+label+'\n'+byteRows(data)+'\n';
 }
 var str=segment(tablePos,'color405_count',counts);
 // Maintain contiguous label offsets for the three 48-byte pointer tables.
 str=segment(tablePos,'color405_count',counts)+
   'color405_ptr_lo\n'+byteRows(low)+'\n'+
   'color405_ptr_hi\n'+byteRows(high)+'\n';
 for(var j=0;j<n;j++)if(parts[j].length)
  str+=segment(locations[j],'color405_cam_'+j,parts[j]);
 return {colors:str,bytes:tableBytes+total,poolStart:tablePos,
  maxChanges:max,averageChanges:total/(3*n),width:n,direction:dir,
  distributed:true,segments:n+1};
}

function assemble(src){
 var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!a||typeof a.assemble!=='function')throw Error('Native LVLLVL assembler is unavailable.');
 var result=a.assemble(src,0x0801);
 if(!result||!result.success)
  throw Error('TEST408 assembly failed: '+((result&&result.errors)||[]).map(function(x){return x.message||String(x)}).join(' | '));
 var mem=a.getMemory(),bytes=new Uint8Array(2+result.end-result.start);
 bytes[0]=result.start&255;bytes[1]=result.start>>8&255;
 for(var i=result.start;i<result.end;i++)bytes[2+i-result.start]=mem[i]&255;
 return bytes;
}

function hex8(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function hex16(v){return '$'+('0000'+(v&65535).toString(16)).slice(-4);}
function one(s,oldText,newText,label){
 var i=s.indexOf(oldText);
 if(i<0||s.indexOf(oldText,i+oldText.length)!==-1)
  throw Error('TEST405: missing or duplicate ASM anchor: '+label);
 return s.slice(0,i)+newText+s.slice(i+oldText.length);
}
function byteLines(a){
 var lines=[];for(var i=0;i<a.length;i+=16)
  lines.push('!byte '+a.slice(i,i+16).map(hex8).join(','));
 return lines.join('\n');
}

function shiftCode(){
 var out=[
 'shift_back405',
 ' lda front_hi',' cmp #$04',' beq shift_04_sel405',
 ' lda direction205',' beq shift_08_left_jump405',
 ' jmp shift_08_right405',
 'shift_08_left_jump405',' jmp shift_08_left405',
 'shift_04_sel405',' lda direction205',' beq shift_04_left_jump405',
 ' jmp shift_04_right405',
 'shift_04_left_jump405',' jmp shift_04_left405'
 ];
 function section(src,dst,dir,id){
  var delta=dir==='left'?1:-1;
  out.push(id,' ldx #$00',id+'_pages');
  for(var page=0;page<3;page++){
    out.push(' lda '+hex16(src+256*page+delta)+',x');
    out.push(' sta '+hex16(dst+256*page)+',x');
  }
  out.push(' inx',' bne '+id+'_pages',' ldx #$00',id+'_tail',
    ' lda '+hex16(src+768+delta)+',x',
    ' sta '+hex16(dst+768)+',x',
    ' inx',' cpx #$e8',' bne '+id+'_tail',
    ' jmp shift_edge405');
 }
 section(0x0400,0x0800,'left','shift_04_left405');
 section(0x0400,0x0800,'right','shift_04_right405');
 section(0x0800,0x0400,'left','shift_08_left405');
 section(0x0800,0x0400,'right','shift_08_right405');
 out.push(
 'shift_edge405',
 ' lda world_map_lo205',' sta src_lo',
 ' lda world_map_hi205',' sta src_hi',
 ' clc',' lda src_lo',' adc camera_x',' sta src_lo',
 ' lda src_hi',' adc #$00',' sta src_hi',
 ' lda direction205',' bne shift_edge_source_ready405',
 ' clc',' lda src_lo',' adc #$27',' sta src_lo',
 ' lda src_hi',' adc #$00',' sta src_hi',
 'shift_edge_source_ready405',
 ' lda direction205',' bne shift_edge_right405',
 ' lda #$27',' sta dst_lo',
 ' jmp shift_edge_dst_ready405',
 'shift_edge_right405',' lda #$00',' sta dst_lo',
 'shift_edge_dst_ready405',
 ' lda back_hi',' sta dst_hi',
 ' lda #$19',' sta tmp_row',
 'shift_edge_loop405',
 ' ldy #$00',' lda (src_lo),y',' sta (dst_lo),y',
 ' clc',' lda src_lo',' adc stride_lo205',' sta src_lo',
 ' lda src_hi',' adc stride_hi205',' sta src_hi',
 ' clc',' lda dst_lo',' adc #$28',' sta dst_lo',
 ' lda dst_hi',' adc #$00',' sta dst_hi',
 ' dec tmp_row',' beq shift_edge_done405',
 ' jmp shift_edge_loop405',
 'shift_edge_done405',' rts'
 );
 return out.join('\n')+'\n';
}
function colorCode(){
 return [
  'c405_src_lo=$70','c405_src_hi=$71',
  'c405_dst_lo=$72','c405_dst_hi=$73',
  'c405_left=$74',
  'color_commit405',
  ' ldx camera_x',
  ' lda color405_count,x',' beq color_done405',
  ' sta c405_left',
  ' lda color405_ptr_lo,x',' sta c405_src_lo',
  ' lda color405_ptr_hi,x',' sta c405_src_hi',
  'color_loop405',
  ' ldy #$00',' lda (c405_src_lo),y',' sta c405_dst_lo',
  ' iny',' lda (c405_src_lo),y',' clc',' adc #$d8',' sta c405_dst_hi',
  ' iny',' lda (c405_src_lo),y',
  ' ldy #$00',' sta (c405_dst_lo),y',
  ' clc',' lda c405_src_lo',' adc #$03',' sta c405_src_lo',
  ' bcc color_no_carry405',' inc c405_src_hi',
  'color_no_carry405',
  ' dec c405_left',' bne color_loop405',
  'color_done405',' rts'
 ].join('\n')+'\n';
}
function patch(source,plan){
 if(typeof source!=='string'||!source.includes('duration_next205\n')||
    !source.includes('unpack_frame206\n')||
    !source.includes('frame205_map_lo\n'))return{source:source,applied:false};
 var inert='*=$a000\ngroup182_pending\n!byte $00\ngroup182_irq_tick\n rts\ngroup182_step\n rts';
 if(!source.includes(inert))return{source:source,applied:false,why:'active Group or incompatible engine'};
 if(source.includes('shift_back405'))throw Error('TEST405: duplicate incremental ASM patch');
 var mainStage=' lda back_hi\n sta dst_hi\n jsr render_to_dst\n jsr prepare_sparse_colors203\n lda #$01\n sta prep_ready';
 source=one(source,mainStage,
   ' lda shift_request405\n beq full_render405\n jsr shift_back405\n jmp render_ready405\n'+
   'full_render405\n lda back_hi\n sta dst_hi\n jsr render_to_dst\n jsr prepare_sparse_colors203\n'+
   'render_ready405\n lda #$01\n sta prep_ready','main render');
 var irq='irq_prep_ready205\n jsr commit_sparse_colors203\n jsr swap_screens';
 source=one(source,irq,
   'irq_prep_ready205\n lda shift_request405\n beq commit_old_colors405\n'+
   ' jsr color_commit405\n jmp commit_colors_done405\n'+
   'commit_old_colors405\n jsr commit_sparse_colors203\n'+
   'commit_colors_done405\n jsr swap_screens','IRQ color commit');
 var queue='irq_queue\n lda #$01\n sta prep_request\n lda #$00\n sta prep_ready';
 source=one(source,queue,
   'irq_queue\n lda #$01\n sta shift_request405\n sta prep_request\n lda #$00\n sta prep_ready','scroll boundary queue');
 var next=' sta frame_request205\n sta prep_request\n lda #$00\n sta prep_ready\nduration_done205';
 source=one(source,next,
   ' sta frame_request205\n sta prep_request\n lda #$00\n sta prep_ready\n sta shift_request405\nduration_done205',
   'frame transition invalidation');
 var init='jsr load_frame205\n jsr unpack_frame206\n jsr commit_frame205';
 source=one(source,init,
   'jsr load_frame205\n lda #$00\n sta shift_request405\n jsr unpack_frame206\n jsr commit_frame205',
   'initial frame state');
 source=one(source,'*=$3000\ncharset_bank1',
   shiftCode()+colorCode()+'shift_request405\n!byte $00\n*=$3000\ncharset_bank1',
   'ASM code data below charset bank');
 // All speed settings, ECM bytes, Ping Pong scheduler and compact frame
 // sources stay byte-identical to their previous export paths.
 source+='\n'+plan.colors;
 return{source:source,applied:true,incremental:true,bytes:plan.bytes};
}

function exportECM205206(self,args,profile) {
 var plan=analyze(profile),frames=synthCollect(self);
 var stats=encodeCollected(profile,plan,frames),packed=allocateSafe420(frames);
 var quick421=attachQuick421(frames,packed);
 if(quick421)window.RICO_TEST421_RAM={
  frames:frames.length,quickFrames:quick421.enabled,quickBytes:quick421.bytes,
  compactScheme:packed.scheme,lossless:true
 };
 var source=patchASM(build206({frames:frames,packed:packed}),plan.palettes);
 var pingpong=false,optimized=false,pp=window.RICO_TEST403_FRAME_PINGPONG;
 if(pp&&pp.request&&pp.patch){
  var request=pp.request(args,frames.length);
  if(request){
   var schedule=pp.patch(source,request);
   if(schedule.route!=='TEST205/206/402')throw Error('ECM: scheduler Ping Pong incompatible.');
   source=schedule.source;pingpong=true;
  }
 }
 var baselineASM=source,fastPlan=incrementalPlan406(frames,packed),fastError=null;
 if(fastPlan){
  try{
   var advanced=patch(source,fastPlan);
   if(advanced.applied){source=advanced.source;optimized=true;}
  }catch(fastPatchError){
   fastError=String(fastPatchError&&fastPatchError.message||fastPatchError);
   console.warn('[ECM TEST206] Fast horizontal compile fallback:',fastError);
   source=baselineASM;optimized=false;
  }
 }
 var prg;
 try{prg=assemble206(self,source);}
 catch(fastAssemblyError){
  if(!optimized)throw fastAssemblyError;
  fastError=String(fastAssemblyError&&fastAssemblyError.message||fastAssemblyError);
  console.warn('[ECM TEST206] Fast ASM exceeded available memory; retaining verified ECM frame renderer.',fastError);
  optimized=false;prg=assemble206(self,baselineASM);
 }
 var vic=auditBinary(prg,plan.palettes),
     integrity=auditPacked(prg,packed,stats);
 if(!vic.valid||!integrity.valid)throw Error('ECM: falla en auditoría de PRG o frames.');
 window.RICO_TEST206_LAST_ECM={mode:'extended',frames:frames.length,direction:frames[frames.length-1].type,
   palettes:plan.palettes,optimized:optimized,optimizationFallback:fastError,packed:integrity.valid,pingpong:pingpong,size:prg.length,
   quickFrames:quick421?quick421.enabled:0,quickBytes:quick421?quick421.bytes:0,
   fastPlan:fastPlan?{maxChanges:fastPlan.maxChanges,averageChanges:fastPlan.averageChanges,distributed:!!fastPlan.distributed,bytes:fastPlan.bytes}:null};
 if(!args||args.download!==false){
  if(typeof window.download!=='function')throw Error('No está disponible download().');
  var filename=(args&&args.filename)||'RICO_ECM_GENERIC_FRAMES.prg';
  if(!/\.prg$/i.test(filename))filename+='.prg';
  window.download(prg,filename,'application/prg');
 }
 return prg;
}

ToPRGAdv.prototype.createPRG=function(args){
 var ed=this.editor,frames=ed&&ed.graphic&&ed.graphic.frames||[],dim=ed&&ed.graphic;
 var active=frames.some(function(f){var type=f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type;return type==='left'||type==='right';});
 // TEST206 core now handles ECM for any compatible 2..32-frame horizontal sequence.
 var profile=identify(this,args||{});
 if(profile){
  try {
   if(sidActive(args))throw Error('ECM con SID requiere compositor combinado.');
   return exportECM205206(this,args||{},profile);
  }catch(ecmError){
   window.RICO_TEST206_LAST_ERROR=String(ecmError&&ecmError.message||ecmError);
   console.error('[ECM TEST206]',ecmError);
   if(typeof window.alert==='function')window.alert('ECM PRG: '+window.RICO_TEST206_LAST_ERROR);
   return false;
  }
 }
 if(frames.length<2||(!active)||(dim.getGridWidth()<=40&&dim.getGridHeight()<=25))return previous.apply(this,arguments);
 try {
  var d=synthCollect(this),doubled=memoryStats(d);
  // Keep exactly the existing TEST205 binary path when its 12KB duplicated
  // buffers fit. This is important for users with previous PASS projects.
  if(doubled<=0x3000)return previous.apply(this,arguments);
  var packed=allocateSafe420(d);
  var quick421=attachQuick421(d,packed);
  var source=build206({frames:d,packed:packed}),out=assemble206(this,source);
  args=args||{};
  if(args.download===false)return out;
  var name=args.filename||'rico-horizontal-compact-test206.prg';
  if(!/\.prg$/i.test(name))name+='.prg';
  if(typeof window.download!=='function')throw new Error('No esta disponible window.download.');
  window.download(out,name,'application/prg');
  return out;
 }catch(e){
  window.RICO_TEST206_LAST_ERROR=e.message;
  console.error('[RICO TEST206] Compact multi-frame export failed:',e);
  if(typeof window.alert==='function')window.alert('Rico TEST206 — exportacion: '+e.message);
  return false;
 }
};
window.RICO_TEST206_COMPACT_FRAMES={collect:synthCollect,pack:allocate,packAdaptive:allocateSafe420,packQuick:attachQuick421,auditSparse:audit420,build:build206,compactFrame:compactFrame,pools:POOLS,ecm:{identify:identify,analyze:analyze,encode:encodeCollected,exportPRG:exportECM205206,fastPlan:incrementalPlan406}};
console.log('[RICO TEST206] Compact multi-frame bank: 4-bit colors, single-copy frames; fallback to TEST205 when 12KB permits.');
})();