/* TEST409 — ECM Map Scroll performance. Experimental only.
 * TEST408 Up/Down: bounded 192 sparse Color RAM writes per raster IRQ
 * instead of 40, when no glyph/group/SID effects are active.
 * TEST408 diagonal multiframe: shift existing front screen and color shadow,
 * refresh exposed 25-cell column and 40-cell row, full redraw on frame switch.
 * Frame durations, Ticks/Step, Pixels/Step and pass TEST406 untouched.
 */
(function(){
'use strict';
if(window.RICO_TEST409_INCREMENTAL_MAP)return;
var state={version:409,status:'READY',attempts:0,patchedCardinal:0,patchedDiagonal:0,
 last:null,error:null};
function one(s,from,to,label){
 var i=s.indexOf(from);
 if(i<0||s.indexOf(from,i+from.length)>=0)
  throw Error('TEST409: ASM anchor '+label+' missing or duplicated');
 return s.slice(0,i)+to+s.slice(i+from.length);
}
function isCardinal(s){
 return s.includes('build_sparse_colors\n')&&
  s.includes('commit_sparse_colors\n')&&s.includes('d011_base_table\n')&&
  s.includes(' sta $d023')&&s.includes(' sta $d024')&&
  !s.includes('frame342_load\n');
}
function patchCardinal(s){
 if(!isCardinal(s))return{source:s,applied:false};
 if(s.includes('shift409_start'))throw Error('TEST409: patch already present');
 // In the no-animation ECM route, TEST379 scans 1000 Color RAM cells
 // twice to prioritize visible glyphs over blank glyphs. Each patch
 // still uses the exact original 2-byte position/color encoding.
 var p0=s.indexOf('\nbuild_sparse_colors\n'),p1=s.indexOf('\npatch_advance\n',p0);
 if(p0<0||p1<p0)throw Error('TEST409: color scan anchors changed');
 var block=s.slice(p0,p1);
 for(var page=0;page<4;page++){
   var vis=' lda (patch_chars_lo),y\n tax\n lda character_visibility_table,x\n'+
    ' beq patch_pass_blank_'+page+'\n lda patch_phase\n bne patch_scan_next_'+page+
    '\n jmp patch_pass_accept_'+page+'\npatch_pass_blank_'+page+'\n'+
    ' lda patch_phase\n beq patch_scan_next_'+page+'\npatch_pass_accept_'+page+'\n';
   block=one(block,vis,'','visibility phase '+page);
 }
 var twice=' lda patch_phase\n bne patch_scan_finish\n inc patch_phase\n'+
  ' lda back_hi\n sta patch_chars_hi\n clc\n adc #$0c\n sta patch_src_hi\n'+
  ' ldy #$00\n jmp patch_scan_0\n';
 block=one(block,twice,'','second color scan');
 s=s.slice(0,p0)+block+s.slice(p1);
 // 192 colors/IRQ instead of 40, bounded and with no missing color data.
 s=one(s,' lda #$28\n sta patch_budget',
         ' lda #$c0\n sta patch_budget','40 -> 192 color budget');
 return{source:s,applied:true,method:'single-pass sparse color scan + 192 colors/IRQ'};
}
function diagonalCode(){return "\nshift409_srcOffsetLo=$43\nshift409_srcOffsetHi=$44\nshift409_entryX=$45\nshift409_entryY=$46\nshift409_pages=$47\nshift409_sourceColumn=$48\n\nshift409_start\n lda f342_diry\n beq shift409_updir\n lda f342_dirx\n beq shift409_downleft\n; DOWN+RIGHT: source (-41), new X=0 Y=0\n lda #$d7\n sta shift409_srcOffsetLo\n lda #$ff\n sta shift409_srcOffsetHi\n lda #$00\n sta shift409_entryX\n sta shift409_entryY\n jmp shift409_copy_begin\nshift409_downleft\n; DOWN+LEFT: source (-39), new X=39 Y=0\n lda #$d9\n sta shift409_srcOffsetLo\n lda #$ff\n sta shift409_srcOffsetHi\n lda #$27\n sta shift409_entryX\n lda #$00\n sta shift409_entryY\n jmp shift409_copy_begin\nshift409_updir\n lda f342_dirx\n beq shift409_upleft\n; UP+RIGHT: source (+39), new X=0 Y=24\n lda #$27\n sta shift409_srcOffsetLo\n lda #$00\n sta shift409_srcOffsetHi\n sta shift409_entryX\n lda #$18\n sta shift409_entryY\n jmp shift409_copy_begin\nshift409_upleft\n; UP+LEFT: source (+41), new X=39 Y=24\n lda #$29\n sta shift409_srcOffsetLo\n lda #$00\n sta shift409_srcOffsetHi\n lda #$27\n sta shift409_entryX\n lda #$18\n sta shift409_entryY\n\nshift409_copy_begin\n; Screen: distinct front/back buffers, always safe to copy forward\n lda #$00\n sta src_lo\n sta dst_lo\n lda front_hi\n sta src_hi\n lda back_hi\n sta dst_hi\n jsr shift409_addOffset\n jsr shift409_copyForward\n\n; Color shadow: single $0C00 plane, backward copy only for negative stride\n lda #$00\n sta src_lo\n sta dst_lo\n lda #$0c\n sta src_hi\n sta dst_hi\n jsr shift409_addOffset\n lda shift409_srcOffsetHi\n bmi shift409_colorBackward\n jsr shift409_copyForward\n jmp shift409_edges\nshift409_colorBackward\n jsr shift409_copyBackward\n jmp shift409_edges\n\nshift409_addOffset\n clc\n lda src_lo\n adc shift409_srcOffsetLo\n sta src_lo\n lda src_hi\n adc shift409_srcOffsetHi\n sta src_hi\n rts\n\nshift409_copyForward\n lda #$03\n sta shift409_pages\n ldy #$00\nshift409_fwdPage\n lda (src_lo),y\n sta (dst_lo),y\n iny\n bne shift409_fwdPage\n inc src_hi\n inc dst_hi\n dec shift409_pages\n bne shift409_fwdPage\n ldy #$00\nshift409_fwdTail\n lda (src_lo),y\n sta (dst_lo),y\n iny\n cpy #$e8\n bne shift409_fwdTail\n rts\n\nshift409_copyBackward\n clc\n lda src_hi\n adc #$03\n sta src_hi\n lda dst_hi\n adc #$03\n sta dst_hi\n ldy #$e7\nshift409_backTail\n lda (src_lo),y\n sta (dst_lo),y\n dey\n cpy #$ff\n bne shift409_backTail\n dec src_hi\n dec dst_hi\n lda #$03\n sta shift409_pages\n ldy #$ff\nshift409_backPage\n lda (src_lo),y\n sta (dst_lo),y\n dey\n cpy #$ff\n bne shift409_backPage\n dec src_hi\n dec dst_hi\n dec shift409_pages\n bne shift409_backPage\n rts\n\nshift409_edges\n; New column from source map at x=(pending X + entering edge) % width\n clc\n lda pending_x\n adc shift409_entryX\n bcs shift409_colWrap\nshift409_colCheck\n cmp f342_width\n bcc shift409_colReady\nshift409_colWrap\n sec\n sbc f342_width\n jmp shift409_colCheck\nshift409_colReady\n sta shift409_sourceColumn\n lda pending_y\n sta row_id\n lda #$19\n sta rows_left\n lda shift409_entryX\n sta dst_lo\n sta color_dst_lo\n lda back_hi\n sta dst_hi\n lda #$0c\n sta color_dst_hi\nshift409_columnLoop\n ldx row_id\n lda world_rows_lo,x\n sta src_lo\n lda world_rows_hi,x\n sta src_hi\n lda color_rows_lo,x\n sta color_src_lo\n lda color_rows_hi,x\n sta color_src_hi\n ldy shift409_sourceColumn\n lda (src_lo),y\n sta tmp_chr\n lda (color_src_lo),y\n sta tmp_col\n ldy #$00\n lda tmp_chr\n sta (dst_lo),y\n lda tmp_col\n sta (color_dst_lo),y\n clc\n lda dst_lo\n adc #$28\n sta dst_lo\n lda dst_hi\n adc #$00\n sta dst_hi\n clc\n lda color_dst_lo\n adc #$28\n sta color_dst_lo\n lda color_dst_hi\n adc #$00\n sta color_dst_hi\n inc row_id\n lda row_id\n cmp f342_height\n bcc shift409_colNextRow\n lda #$00\n sta row_id\nshift409_colNextRow\n dec rows_left\n bne shift409_columnLoop\n\n; New exposed row, exactly 40 characters + foreground colors\n clc\n lda pending_y\n adc shift409_entryY\n bcs shift409_rowWrap\nshift409_rowCheck\n cmp f342_height\n bcc shift409_rowReady\nshift409_rowWrap\n sec\n sbc f342_height\n jmp shift409_rowCheck\nshift409_rowReady\n tax\n lda world_rows_lo,x\n sta src_lo\n lda world_rows_hi,x\n sta src_hi\n lda color_rows_lo,x\n sta color_src_lo\n lda color_rows_hi,x\n sta color_src_hi\n lda pending_x\n sta shift409_sourceColumn\n lda shift409_entryY\n beq shift409_topRow\n lda #$c0\n sta dst_lo\n sta color_dst_lo\n clc\n lda back_hi\n adc #$03\n sta dst_hi\n lda #$0f\n sta color_dst_hi\n jmp shift409_rowLoopStart\nshift409_topRow\n lda #$00\n sta dst_lo\n sta color_dst_lo\n lda back_hi\n sta dst_hi\n lda #$0c\n sta color_dst_hi\nshift409_rowLoopStart\n ldx #$00\nshift409_rowLoop\n ldy shift409_sourceColumn\n lda (src_lo),y\n sta tmp_chr\n lda (color_src_lo),y\n sta tmp_col\n txa\n tay\n lda tmp_chr\n sta (dst_lo),y\n lda tmp_col\n sta (color_dst_lo),y\n inc shift409_sourceColumn\n lda shift409_sourceColumn\n cmp f342_width\n bcc shift409_rowNext\n lda #$00\n sta shift409_sourceColumn\nshift409_rowNext\n inx\n cpx #$28\n bne shift409_rowLoop\n rts\n";}
function isDiagonal(s){
 return s.includes('frame342_load\n')&&
  s.includes('frame342_dirx\n')&&s.includes('frame342_diry\n')&&
  s.includes(' ora #$50\n ora f342_edge\n sta $d011')&&
  s.includes('render_to_dst\n');
}
function patchDiagonal(s){
 if(!isDiagonal(s))return{source:s,applied:false};
 if(s.includes('shift409_start'))throw Error('TEST409: duplicate patch');
 // f342_switching=1 on every frame transition => preserve full renderer.
 const before=' lda #$01\n sta main_busy\n lda back_hi\n sta dst_hi\n jsr render_to_dst';
 const after=' lda #$01\n sta main_busy\n'+
   ' lda f342_switching\n bne shift409_fullFrame\n'+
   ' jsr shift409_start\n jmp shift409_frameReady\n'+
   'shift409_fullFrame\n lda back_hi\n sta dst_hi\n jsr render_to_dst\n'+
   'shift409_frameReady';
 s=one(s,before,after,'diagonal stage');
 s=one(s,'*=$3000\ncharset_bank1',diagonalCode()+'\n*=$3000\ncharset_bank1','charset boundary');
 return{source:s,applied:true,method:'incremental screen and color shadow + 65 edge cells'};
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var prior=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var router=window.RICO_TEST408_ECM_ROUTE,
      p=router&&router.baseline&&router.baseline(this);
  var active=p&&p.types&&p.types.some(function(t){
    return t==='up'||t==='down'||/^diag-/.test(t);
  });
  if(!active)return prior.apply(this,arguments);
  var assembler=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!assembler||typeof assembler.assemble!=='function')return prior.apply(this,arguments);
  state.attempts++;state.error=null;
  var original=assembler.assemble,method=null,that=this;
  assembler.assemble=function(source,origin){
   var result=isDiagonal(source)?patchDiagonal(source):
     isCardinal(source)?patchCardinal(source):null;
   if(result&&result.applied){method=result.method;source=result.source;}
   return original.call(this,source,origin);
  };
  try{
   var out=prior.apply(that,arguments);
   if(method&&out instanceof Uint8Array){
    if(method.indexOf('incremental')===0)state.patchedDiagonal++;
    else state.patchedCardinal++;
    state.status='ASSEMBLED / VICE PENDING';
    state.last={method:method,bytes:out.length,frames:p.fs.length,
     directions:p.types};
    if(window.console&&window.console.info)
      window.console.info('[TEST409] Optimized ECM map',state.last);
   }else state.status=out===false?'EXPORT FAILED':method?'ASSEMBLED':'DELEGATED';
   return out;
  }catch(e){
   state.status='FAILED';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST409]',e);
   if(window.alert)window.alert('TEST409 optimization: '+state.error);
   return false;
  }finally{assembler.assemble=original;}
 };
 state.status='READY';return true;
}
window.RICO_TEST409_INCREMENTAL_MAP={state:state,patchCardinal:patchCardinal,
 patchDiagonal:patchDiagonal,diagonalCode:diagonalCode,install:install};
install();
})();
