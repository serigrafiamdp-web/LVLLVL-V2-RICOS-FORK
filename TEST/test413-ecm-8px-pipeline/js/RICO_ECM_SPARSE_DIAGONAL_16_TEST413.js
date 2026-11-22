/* TEST413D — extend safe ECM diagonal sparse-color compositor to actual NINE SCROLL OK 16-cell color pattern.
 * Only on 48x25 map with <=16 colored accents and TEST411D's verified
 * padded source rows. Full original color renderer on EVERY frame switch;
 * normal coarse step copies 1000 chars with unrolled inner columns and
 * directly patches original/new accent positions in Color RAM.
 * No TEST409 buffer shifting, no geometry or timing changes.
 */
(function(){
'use strict';
if(window.RICO_TEST412_SPARSE_DIAGONAL)return;
var state={version:'413D',status:'READY',attempts:0,patched:0,delegated:0,last:null,error:null};
function h(v,n){return '$'+('0000'+(Number(v)&65535).toString(16)).slice(-n);}
function one(s,needle,replacement,label){
 var i=s.indexOf(needle);
 if(i<0||s.indexOf(needle,i+needle.length)>=0)throw Error('TEST412D: ASM anchor '+label+' missing/ambiguous');
 return s.slice(0,i)+replacement+s.slice(i+needle.length);
}
function analyze(plan){
 if(!plan||!plan.fastRows378||!Array.isArray(plan.frames)||plan.frames.length<2||plan.frames.length>11)return null;
 var fs=plan.frames,index=fs.length-1,d=fs[index];
 if(!d||d.group||d.bank!==1||d.still||d.areaWidth!==48||d.areaHeight!==25||d.rowStride!==87)return null;
 if(!d.colors||d.colors.length!==2175)return null;
 if(fs.slice(0,-1).some(function(f){return !f.still||f.group||f.bank!==1;}))return null;
 var hist=new Array(16).fill(0),samples=[];
 for(var y=0;y<25;y++)for(var x=0;x<48;x++){
  var color=Number(d.colors[y*87+x]);
  if(!Number.isInteger(color)||color<0||color>15)return null;
  hist[color]++;samples.push(color);
 }
 var base=hist.indexOf(Math.max.apply(Math,hist)),accents=[];
 for(var cy=0;cy<25;cy++)for(var cx=0;cx<48;cx++){
  var fg=samples[cy*48+cx];
  if(fg!==base)accents.push({x:cx,y:cy,fg:fg});
 }
 if(accents.length<1||accents.length>16)return null;
 return{accents:accents,base:base,index:index,frames:fs.length};
}
function charRenderer(){
 var code=['render412_char_fast',' lda #$00',' sta dst_lo',
  ' lda pending_y',' sta row_id',' lda #$19',' sta rows_left',
  'render412_char_row',' ldx row_id',
  ' lda world_rows_lo,x',' clc',' adc pending_x',' sta src_lo',
  ' lda world_rows_hi,x',' adc #$00',' sta src_hi',
  ' ldy #$00'];
 for(var n=0;n<40;n++){
  code.push(' lda (src_lo),y',' sta (dst_lo),y');
  if(n!==39)code.push(' iny');
 }
 code.push(' clc',' lda dst_lo',' adc #$28',' sta dst_lo',
  ' lda dst_hi',' adc #$00',' sta dst_hi',
  ' inc row_id',' lda row_id',' cmp f342_height',
  ' bcc render412_char_row_ok',' lda #$00',' sta row_id',
  'render412_char_row_ok',' dec rows_left',' beq render412_char_end',' jmp render412_char_row','render412_char_end',' rts');
 return code;
}
function pointCode(pt,kind,n,base){
 var label='c412_'+kind+'_'+n;
 var camx=kind==='old'?'camera_x':'pending_x',camy=kind==='old'?'camera_y':'pending_y';
 return [
  ' lda #'+h(pt.x,2),' sec',' sbc '+camx,
  ' bcs '+label+'_xok',' clc',' adc #$30',
  label+'_xok',' cmp #$28',' bcs '+label+'_done',
  ' sta c412_dx',
  ' lda #'+h(pt.y,2),' sec',' sbc '+camy,
  ' bcs '+label+'_yok',' clc',' adc #$19',
  label+'_yok',' tay',' clc',
  ' lda c412_row_lo,y',' adc c412_dx',' sta c412_ptrlo',
  ' lda c412_row_hi,y',' adc #$d8',' sta c412_ptrhi',
  ' ldy #$00',' lda #'+h(kind==='old'?base:pt.fg,2),
  ' sta (c412_ptrlo),y',label+'_done'
 ];
}
function codeFor(p){
 var code=['*=$a200','c412_ptrlo=$43','c412_ptrhi=$44','c412_dx=$45'];
 code.push.apply(code,charRenderer());
 code.push('c412_irq_colors',
  ' ldx f342_index',' cpx #'+h(p.index,2),
  ' bne c412_colors_legacy',
  ' lda f342_switching',' bne c412_colors_legacy',
  ' jsr c412_sparse_commit',' rts',
  'c412_colors_legacy',' jmp commit_sparse_colors203',
  'c412_sparse_commit');
 for(var n=0;n<p.accents.length;n++){
  code.push.apply(code,pointCode(p.accents[n],'old',n,p.base));
 }
 for(var m=0;m<p.accents.length;m++){
  code.push.apply(code,pointCode(p.accents[m],'new',m,p.base));
 }
 code.push(' rts','c412_row_lo',
  '!byte '+Array.from({length:25},function(_,i){return h((i*40)&255,2);}).join(','),
  'c412_row_hi',
  '!byte '+Array.from({length:25},function(_,i){return h((i*40)>>8,2);}).join(','));
 return code.join('\n')+'\n';
}
function patch(source,p){
 if(!p||!source.includes('render378_row\n')||
  !source.includes('frame342_load\n')||
  !source.includes('commit_sparse_colors203\n')||
  source.includes('render412_char_fast')||source.includes('*=$a200'))return{source:source,applied:false};
 var old=' lda back_hi\n sta dst_hi\n jsr render_to_dst\n jsr prepare_sparse_colors203';
 var next=' lda f342_index\n cmp #'+h(p.index,2)+
  '\n bne c412_stage_legacy\n lda f342_switching\n bne c412_stage_legacy'+
  '\n lda back_hi\n sta dst_hi\n jsr render412_char_fast\n jmp c412_stage_ready'+
  '\nc412_stage_legacy\n lda back_hi\n sta dst_hi\n jsr render_to_dst\n jsr prepare_sparse_colors203'+
  '\nc412_stage_ready';
 source=one(source,old,next,'main stage');
 source=one(source,
  ' jsr commit_sparse_colors203\n jsr swap_screens',
  ' jsr c412_irq_colors\n jsr swap_screens','IRQ colors');
 source+='\n'+codeFor(p);
 return{source:source,applied:true,accents:p.accents.length,base:p.base,
  method:'unrolled char-only row copy + direct previous/new sparse Color RAM updates'};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var rows=window.RICO_TEST411_FAST_DIAGONAL_ROWS,
      cand=rows&&rows.isCandidate&&rows.isCandidate(this),
      mod=window.RICO_TEST363_DIAGONAL_MULTIFRAME;
  if(!cand||!mod||!mod.build){state.delegated++;return previous.apply(this,arguments);}
  var original=mod.build,applied=null,analysis=null;
  state.attempts++;state.error=null;state.status='BUILDING';
  mod.build=function(plan){
   var src=original.call(this,plan),p=analyze(plan);
   if(!p)return src;
   var out=patch(src,p);
   if(out.applied){applied=out;analysis=p;}
   return out.source;
  };
  try{
   var result=previous.apply(this,arguments);
   if(result instanceof Uint8Array&&applied){
    state.status='ASSEMBLED / VICE PENDING';state.patched++;
    state.last={frames:analysis.frames,direction:cand.types[analysis.index],
     method:applied.method,accentCells:applied.accents,baseColor:applied.base,
     bytes:result.length,pixels:cand.fs[analysis.index].ricoMapScrollV1.pixelsPerStep,
     ticks:cand.fs[analysis.index].ricoMapScrollV1.ticksPerStep,
     fullRenderer:'unchanged for transitions and initial setup'};
   }else{state.delegated++;state.status=result===false?'UNDERLYING EXPORT FAILED':'DELEGATED';}
   return result;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST412D]',e);
   if(window.alert)window.alert('TEST412 Diagonal Sparse: '+state.error);
   return false;
  }finally{mod.build=original;}
 };
 return true;
}
window.RICO_TEST412_SPARSE_DIAGONAL={state:state,analyze:analyze,
 charRenderer:charRenderer,codeFor:codeFor,patch:patch,install:install};
install();
})();
