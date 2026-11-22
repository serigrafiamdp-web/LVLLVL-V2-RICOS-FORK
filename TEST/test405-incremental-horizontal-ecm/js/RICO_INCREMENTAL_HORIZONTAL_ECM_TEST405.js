/* TEST405: incrementally shifted 40x25 screen + export-time C64 Color RAM
 * delta tables for the verified TEST402 11-frame ECM horizontal case.
 * Uses TEST219's fast front->back direct page shift, adds a 25-cell edge, and
 * applies sparse color differences at the vblank screen swap.
 *
 * Deliberately standalone; only the TEST405 trial page loads this file.
 * All original TEST402 / TEST403 modules and the main app remain unchanged.
 */
(function(){
'use strict';
if(window.RICO_TEST405_INCREMENTAL_HORIZONTAL)return;
var state={version:405,status:'READY',attempts:0,patched:0,last:null,error:null};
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
function makePlan(self,args){
 var e=window.RICO_TEST206_COMPACT_FRAMES,
     core=window.RICO_TEST402_DIRECT_ECM;
 if(!e||!core||!core.identify||!core.sidActive||
    core.sidActive(args||{}))return null;
 var p=core.identify(self,args||{});if(!p)return null;
 var fs=p.frames;
 if(fs.length!==11||!fs.slice(0,10).every(function(f){
     return !f.ricoMapScrollV1||!f.ricoMapScrollV1.type;}))return null;
 var last=fs[10]&&fs[10].ricoMapScrollV1||{};
 if(last.type!=='left'&&last.type!=='right')return null;
 // This variant is a no-SID, no-Group path. The scene's ECM background
 // bits reside in SCREEN CODES, independent of Color RAM foreground deltas.
 var ts=p.layer.getTileSet(),rec=ts&&ts.getDocRecord&&ts.getDocRecord(),
    groups=rec&&rec.data&&rec.data.ricoGroupAnimationsV1;
 if(groups&&Object.keys(groups).some(function(k){
   return Array.isArray(groups[k])&&groups[k].length;}))return null;
 var frames=e.collect(self);
 if(!frames||frames.length!==11||frames.some(function(f,i){
     return i<10&&f.pixels!==0;}))return null;
 var f=frames[10],w=f.areaWidth;
 if(!w||w<40||w>255||f.srcStride!==w*2||
    f.type!==last.type||f.map.length!==w*50||
    f.colors.length!==w*50)return null;
 var packed=e.pack(frames);
 if(!packed||!Array.isArray(packed.entries))return null;
 var n=w,counts=[],chunks=[],total=0,maxChanges=0;
 for(var x=0;x<n;x++){
   var previous=last.type==='right'?(x+1)%n:(x+n-1)%n;
   var chunk=[];
   for(var y=0;y<25;y++){
     var row=y*2*n;
     for(var c=0;c<40;c++){
       var before=f.colors[row+(previous+c)%n]&15;
       var after=f.colors[row+(x+c)%n]&15;
       if(before===after)continue;
       var offset=y*40+c;
       chunk.push(offset&255,(offset>>8)&255,after);
     }
   }
   var changeCount=chunk.length/3;
   // More than 60 changes per column is better served by the old sparse
   // renderer and would make the IRQ commit excessively long.
   if(changeCount>60)return null;
   maxChanges=Math.max(maxChanges,changeCount);
   counts.push(changeCount);chunks.push(chunk);total+=chunk.length;
 }
 var header=3*n,poolStart=0xe000;
 for(var i=0;i<packed.entries.length;i++){
   var entry=packed.entries[i],start=entry.address,end=start+entry.bytes.length;
   if(start>=0xe000&&start<0xff00)poolStart=Math.max(poolStart,end);
 }
 if(poolStart+header+total>0xff00)return null;
 var lo=[],hi=[],payload=[],base=poolStart+header;
 for(i=0;i<n;i++){
   var address=base+payload.length;
   lo.push(address&255);hi.push(address>>8);
   Array.prototype.push.apply(payload,chunks[i]);
 }
 var data=[
   '*='+hex16(poolStart),'color405_count',byteLines(counts),
   'color405_ptr_lo',byteLines(lo),
   'color405_ptr_hi',byteLines(hi),
   'color405_entries',byteLines(payload)
 ].join('\n')+'\n';
 return {bytes:header+total,poolStart:poolStart,colors:data,
   maxChanges:maxChanges,averageChanges:total/(3*n),
   direction:last.type,width:w,packedEntries:packed.entries.length};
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
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
   var plan;try{plan=makePlan(this,args);}
   catch(err){
     state.error=String(err&&err.message||err);
     return previous.apply(this,arguments);
   }
   if(!plan)return previous.apply(this,arguments);
   var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
   if(!asm||typeof asm.assemble!=='function')return previous.apply(this,arguments);
   state.attempts++;state.status='PATCHING';state.error=null;
   var original=asm.assemble,applied=0,that=this;
   asm.assemble=function(src,origin){
     var out=patch(src,plan);
     if(out.applied)applied++;
     return original.call(this,out.source,origin);
   };
   try{
     var result=previous.apply(that,arguments);
     if(result!==false&&applied>0){
       state.patched++;state.status='PATCHED / VICE PENDING';
       state.last={route:'TEST402 ECM / TEST206 compact',speed:'original 1..8 px/tick',
         method:'TEST219 direct screen shift + 25 character edge + Color RAM deltas',
         direction:plan.direction,width:plan.width,
         colorPatchBytes:plan.bytes,maxColorsChangedPerStep:plan.maxChanges,
         avgColorsChangedPerStep:plan.averageChanges};
       if(window.console&&window.console.info)window.console.info('[RICO TEST405] incremental horizontal engine',state.last);
     }else state.status=result===false?'UNDERLYING EXPORT FAILED':'DELEGATED';
     return result;
   }catch(err){
     state.status='ERROR';state.error=String(err&&err.message||err);
     if(window.console&&window.console.error)window.console.error('[RICO TEST405]',err);
     if(window.alert)window.alert('TEST405 incremental horizontal: '+state.error);
     return false;
   }finally{asm.assemble=original;}
 };
 state.status='READY';return true;
}
window.RICO_TEST405_INCREMENTAL_HORIZONTAL={version:405,state:state,plan:makePlan,patch:patch,install:install};
install();
})();
