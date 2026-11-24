/* TEST429 — C64 PAL 8 px per tick, 1 frame, 40x25 Standard.
 * Right, Left (wrap), Ping Pong Right (reveal/retract). NO JSON edits.
 * 1. Hidden CHAR screen is updated with generated 2-FRAME delta speedcode
 *    (usually ~500 writes, instead of a 1000-cell copy).
 * 2. At raster $FA, apply ONLY 1-step Color RAM transitions behind
 *    the beam and switch $D018 AFTER color work. No visible char writes.
 * 3. Independent $2000 kernel / $8000 speedcode / $3000 charset.
 * Every other export delegates; supports original art with per-cell colors.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var prev=ToPRGAdv.prototype.createPRG;
var state={test:429,route:'DELEGATE',exports:0,reason:'',lastError:null,
 maxColorCycles:0,maxCharCycles:0,speedBytes:0};
function byte(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function addr(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function data(out,a){for(var i=0;i<a.length;i+=16){
 var row=[];for(var j=i;j<i+16&&j<a.length;j++)row.push(byte(a[j]));
 out.push('!byte '+row.join(','));
}}
function rect(r){return !r||(Number(r.x||0)===0&&Number(r.y||0)===0&&
 Number(r.width)===40&&Number(r.height)===25);}
function hasAnimations(ts){
 if(!ts)return true;
 var record=ts.getDocRecord&&ts.getDocRecord(),d=record&&record.data||{},
     groups=d.ricoGroupAnimationsV1||{};
 if((groups.bank1&&groups.bank1.length)||(groups.bank2&&groups.bank2.length))return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
  var x=ts.getAnimatedType(i);
  if(x!==false&&x!==null&&x!==undefined&&x!=='')return true;
 }
 return false;
}
function candidate(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,
     l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!fs||fs.length!==1||!l||!g.getGridWidth||!g.getGridHeight||
     g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fs[0],cfg=f&&f.ricoMapScrollV1||{};
 if(['right','left','pingpong-right'].indexOf(cfg.type)<0||
     Number(cfg.pixelsPerStep)!==8||Number(cfg.ticksPerStep)!==1||
     Number(f.charsetBank||1)!==1)return false;
 if(!rect(f.ricoWindowDimensionV1)||!rect(f.ricoScrollAreaV1))return false;
 if(!l.getScreenMode||l.getScreenMode()!=='c64standard'||
     !l.getType||l.getType()!=='grid'||typeof l.getCell!=='function')return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||
     args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,st=sid&&sid.getState&&sid.getState();
 if(st&&st.enabled)return false;
 var ts=l.getTileSet&&l.getTileSet();
 return !!(ts&&ts.tileData&&ts.tileData.length>=256&&
   ts.getTileWidth&&ts.getTileHeight&&ts.getTileWidth()===8&&
   ts.getTileHeight()===8&&!hasAnimations(ts));
}
function collect(self){
 var ed=self.editor,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),
  f=ed.graphic.frames[0],kind=f.ricoMapScrollV1.type,
  chars=new Uint8Array(1024),color=new Uint8Array(1024),
  charset=new Uint8Array(2048),occupied=new Uint8Array(256);
 for(var i=0;i<1000;i++){
  var c=l.getCell({x:i%40,y:(i/40)|0,frame:0}),
      t=Number(c&&c.t),fc=Number(c&&c.fc);
  if(!Number.isInteger(t)||t<0||t>255||
      !Number.isInteger(fc)||fc<0||fc>15)
     throw Error('TEST429: invalid character/color at cell '+i);
  chars[i]=t;color[i]=fc;occupied[t]=1;
 }
 var blank=0;
 if(kind==='pingpong-right'){
  blank=-1;
  for(var z=255;z>=0;z--)if(!occupied[z]){blank=z;break;}
  if(blank<0)throw Error('TEST429: no spare glyph for Ping Pong background');
 }
 for(var n=0;n<256;n++){
  if(kind==='pingpong-right'&&n===blank)continue;
  var tile=ts.tileData[n],pix=tile&&tile.data&&tile.data[0];
  if(!pix||pix.length!==64){
   if(occupied[n])throw Error('TEST429: missing glyph bitmap '+n);
   continue;
  }
  for(var y=0;y<8;y++){
   var v=0;
   for(var x=0;x<8;x++)if(pix[y*8+x])v|=128>>x;
   charset[n*8+y]=v;
  }
 }
 var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0)),
     border=Number(l.getBorderColor&&l.getBorderColor(0));
 if(!Number.isInteger(bg)||bg<0||bg>15)bg=0;
 if(!Number.isInteger(border)||border<0||border>15)border=bg;
 return{kind:kind,chars:chars,colors:color,charset:charset,
   bg:bg,border:border,blank:blank};
}
function fullType(d){return d.kind==='pingpong-right'?'ping':'wrap';}
function pixel(d,which,y,x){
 if(which==='c')return d.chars[y*40+x];
 return d.colors[y*40+x];
}
function chooseChar(d,dir,j,y,source){
 var isPing=fullType(d)==='ping',value=pixel(d,'c',y,j),from;
 if(dir==='right'){
  from=j+source;
  if(isPing)from=from>=40?-1:from;
  else from%=40;
 }else{
  from=j-source;
  if(isPing)from=from<0?-1:from;
  else from=(from+80)%40;
 }
 return{value:value,old:from<0?d.blank:pixel(d,'c',y,from)};
}
// Generate per-column, per-row screen stores for a TWO-STEP transition:
// buffer not visible is 2 frames behind the intended new viewport.
// X = NEW coarse offset (right offset k, 0..40).
function emitDelta(out,d,screen,dir){
 var ping=fullType(d)==='ping',name='delta429_'+(dir==='right'?'r':'l')+'_'+screen.toString(16);
 out.push(name);
 for(var j=0;j<40;j++){
  var arr=[];
  for(var y=0;y<25;y++){
   var v=chooseChar(d,dir,j,y,2);
   if(v.value!==v.old)arr.push({address:screen+y*40+j,value:v.value});
  }
  if(!arr.length)continue;
  var lab=name+'_j'+j;
  if(j>0||(ping&&dir==='right')){
   out.push(' cpx #'+byte(40-j));
   out.push(' bcc '+lab+'_in');
   if(ping)out.push(' jmp '+lab+'_end');
   else out.push(' jmp '+lab+'_wrap');
   out.push(lab+'_in');
  }
  for(var a=0;a<arr.length;a++){
   out.push(' lda #'+byte(arr[a].value));
   out.push(' sta '+addr(arr[a].address)+',x');
  }
  if(j>0&&!ping){
   out.push(' jmp '+lab+'_end');
   out.push(lab+'_wrap');
   for(var a=0;a<arr.length;a++){
    out.push(' lda #'+byte(arr[a].value));
    out.push(' sta '+addr(arr[a].address-40)+',x');
   }
  }
  if(j>0||(ping&&dir==='right'))out.push(lab+'_end');
 }
 if(ping){
  // Two cells at the moving reveal edge (X-2 and X-1) have to become blank.
  // When retreating, columns 0 and 1 of the original image reappear.
  if(dir==='right'){
   for(var y=0;y<25;y++){
    out.push(' lda #'+byte(d.blank));
    out.push(' sta '+addr(screen+y*40-1)+',x');
    out.push(' sta '+addr(screen+y*40-2)+',x');
   }
  }
 }
 out.push(' rts');
}
// One-step color updates: X = OLD position (forward) / NEW position
// (backward). Color RAM itself is not double-buffered.
function emitColor(out,d,dir){
 var ping=fullType(d)==='ping',name=dir==='right'?'color429_right':'color429_left';
 out.push(name);
 for(var j=0;j<40;j++){
  var arr=[];
  for(var y=0;y<25;y++){
   var current=pixel(d,'k',y,j),next;
   if(dir==='right'){
    next=j===0?(ping?0:pixel(d,'k',y,39)):pixel(d,'k',y,j-1);
   }else{
    next=current;
    current=j===0?(ping?0:pixel(d,'k',y,39)):pixel(d,'k',y,j-1);
   }
   if(current!==next)arr.push({address:0xd800+y*40+j,value:next});
  }
  if(!arr.length)continue;
  var lab=name+'_j'+j;
  if(j>0){
   out.push(' cpx #'+byte(40-j));
   out.push(' bcc '+lab+'_in');
   if(ping)out.push(' jmp '+lab+'_end');
   else out.push(' jmp '+lab+'_wrap');
   out.push(lab+'_in');
  }
  for(var a=0;a<arr.length;a++){
   out.push(' lda #'+byte(arr[a].value));
   out.push(' sta '+addr(arr[a].address)+',x');
  }
  if(j>0&&!ping){
   out.push(' jmp '+lab+'_end');
   out.push(lab+'_wrap');
   for(var a=0;a<arr.length;a++){
    out.push(' lda #'+byte(arr[a].value));
    out.push(' sta '+addr(arr[a].address-40)+',x');
   }
  }
  if(j>0)out.push(lab+'_end');
 }
 out.push(' rts');
}
function firstFrame(d,y,x){
 if(d.kind==='left')return{char:pixel(d,'c',y,(x+1)%40),color:pixel(d,'k',y,(x+1)%40)};
 if(x===0){
  if(d.kind==='pingpong-right')return{char:d.blank,color:0};
  return{char:pixel(d,'c',y,39),color:pixel(d,'k',y,39)};
 }
 return{char:pixel(d,'c',y,x-1),color:pixel(d,'k',y,x-1)};
}
// Prebuild the first hidden frame in source bytes. This is one-time startup,
// not a 1000-byte copy performed every subsequent tick.
function firstHidden(d){
 var b=new Uint8Array(1024);
 for(var y=0;y<25;y++)for(var x=0;x<40;x++)b[y*40+x]=firstFrame(d,y,x).char;
 return b;
}
function estimate(d){
 var ping=fullType(d)==='ping',charsR=0,charsL=0,colorR=0,colorL=0;
 for(var j=0;j<40;j++)for(var y=0;y<25;y++){
  if(chooseChar(d,'right',j,y,2).value!==chooseChar(d,'right',j,y,2).old)charsR++;
  if(chooseChar(d,'left',j,y,2).value!==chooseChar(d,'left',j,y,2).old)charsL++;
  var prev=j===0?(ping?0:pixel(d,'k',y,39)):pixel(d,'k',y,j-1);
  if(pixel(d,'k',y,j)!==prev)colorR++;
 }
 colorL=colorR;
 return{charPerStep:Math.max(charsR,charsL)+(ping?50:0),
   colorPerStep:Math.max(colorR,colorL),
   charCycles:Math.max(charsR,charsL)*7+(ping?50*7:0)+40*18+400,
   colorCycles:Math.max(colorR,colorL)*7+40*18+250};
}
function build(d){
 var m=estimate(d),kind=d.kind,ping=fullType(d)==='ping';
 // CPU cycles per PAL frame ≈19656 minus VIC bus steals. Vblank/border
 // has ~7000 cycles from raster $FA until the first drawn character row.
 if(m.charCycles>10500||m.colorCycles>6600)throw Error(
  'TEST429: scene too dense for safe 50Hz speedcode');
 var out=[
 '; TEST429 8px/1tick C64 PAL; single production editor. Source JSON unchanged.',
 '*=$0801',
 '!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000',
 'start429',
 ' sei',' lda #$35',' sta $01',
 ' lda $dd00',' ora #$03',' sta $dd00',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda #$00',' sta $d015',
 ' sta front429',' sta position429',' sta ready429',
 ' sta reverse429',
 ' lda #'+byte(d.border),' sta $d020',
 ' lda #'+byte(d.bg),' sta $d021',
 ' lda #$1b',' sta $d011',
 ' lda #$08',' sta $d016',
 // Initial visible and first hidden buffer are precomputed in the PRG.
 ' ldx #$00',
 'init429',
 ' lda $4000,x',' sta $0400,x',
 ' lda $4100,x',' sta $0500,x',
 ' lda $4200,x',' sta $0600,x',
 ' lda $4300,x',' sta $0700,x',
 ' lda $4800,x',' sta $0800,x',
 ' lda $4900,x',' sta $0900,x',
 ' lda $4a00,x',' sta $0a00,x',
 ' lda $4b00,x',' sta $0b00,x',
 ' lda $4400,x',' sta $d800,x',
 ' lda $4500,x',' sta $d900,x',
 ' lda $4600,x',' sta $da00,x',
 ' lda $4700,x',' sta $db00,x',
 ' inx',' bne init429',
 ' lda #$1c',' sta $d018',
 ' lda #$01',' sta ready429',
 ' lda #$fa',' sta $d012',
 ' lda #<irq429',' sta $fffe',
 ' lda #>irq429',' sta $ffff',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' cli',
 'main429',
 ' lda ready429',' bne main429',
 ' jsr prepare429',
 ' lda #$01',' sta ready429',
 ' jmp main429',
 'irq429',
 ' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ' lda ready429',' beq irq429_done',
 ' lda position429'
 ];
 if(kind==='right'){
  out.push(' tax',' jsr color429_right',
   ' inc position429',' lda position429',
   ' cmp #$28',' bne irq429_flip',
   ' lda #$00',' sta position429');
 }else if(kind==='left'){
  out.push(' bne irq429_left_dec',
   ' lda #$28',' sta position429',
   'irq429_left_dec',' dec position429',
   ' ldx position429',' jsr color429_left');
 }else{
  out.push(' lda reverse429',' bne irq429_ping_left',
   ' ldx position429',' jsr color429_right',
   ' inc position429',
   ' lda position429',' cmp #$28',
   ' bne irq429_flip',
   ' lda #$01',' sta reverse429',
   ' jmp irq429_flip',
   'irq429_ping_left',
   ' dec position429',' ldx position429',
   ' jsr color429_left',
   ' lda position429',' bne irq429_flip',
   ' lda #$00',' sta reverse429');
 }
 out.push(
  'irq429_flip',
  ' lda front429',' eor #$01',' sta front429',
  ' bne irq429_front_b',
  ' lda #$1c',' sta $d018',
  ' jmp irq429_ready',
  'irq429_front_b',' lda #$2c',' sta $d018',
  'irq429_ready',
  ' lda #$00',' sta ready429',
  'irq429_done',
  ' pla',' tay',' pla',' tax',' pla',' rti',
  'prepare429',
  // 'front' always points at the screen currently visible.
  // For Ping Pong at turnaround the hidden screen already has
  // exactly the next picture; no char changes are needed.
  ' lda reverse429',' bne prepare429_left',
  ' lda position429'
 );
 if(ping){
  out.push(' bne prepare429_right_ready',
   ' rts',
   'prepare429_right_ready');
 }else{
  out.push(' nop');
 }
 if(kind==='left'){
  out.push(' jmp prepare429_left');
 }else{
  out.push(' clc',' adc #$01');
  // TEST430: ordinary WRAP Right must pass 0 (not 40) as the
  // absolute 40-column screen offset to generated delta speedcode.
  // Otherwise the leftmost column is accidentally written into the
  // next physical screen row on every full-screen revolution.
  // Ping Pong is NOT wrapped: it must retain X=40 for blank/retract.
  if(kind==='right')out.push(
   ' cmp #$28',' bne prepare429_right_wrapped',
   ' lda #$00','prepare429_right_wrapped');
  out.push(' tax',
   ' lda front429',' bne prepare429_right_a',
   ' jsr delta429_r_800',
   ' rts',
   'prepare429_right_a',
   ' jsr delta429_r_400',
   ' rts');
 }
 if(kind!=='right'){
  out.push('prepare429_left');
  if(ping){
   out.push(' lda position429',' cmp #$28',
    ' bne prepare429_left_go',
    ' rts','prepare429_left_go');
  }
  out.push(' lda position429',
   ' bne prepare429_left_dec',
   ' lda #$28',
   'prepare429_left_dec',
   ' sec',' sbc #$01',' tax',
   ' lda front429',' bne prepare429_left_a',
   ' jsr delta429_l_800',' rts',
   'prepare429_left_a',
   ' jsr delta429_l_400',' rts');
 }
 // The shared prepare dispatch mentions this label even for Right-only,
 // where reverse429 is always zero. Keep an explicit safe dead-end.
 if(kind==='right')out.push('prepare429_left',' rts');
 out.push('front429','!byte $00',
  'position429','!byte $00',
  'ready429','!byte $00',
  'reverse429','!byte $00',
  // TEST430 binary signature: lets us identify the actual engine in an
  // uploaded PRG without assuming that a particular browser route ran.
  'test430_engine_signature',
  '!byte $52,$49,$43,$4f,$34,$33,$30',  // "RICO430"
  'test429_kernel_end',
  '*=$3000'
 );
 data(out,d.charset);
 out.push('*=$4000');data(out,d.chars);
 out.push('*=$4400');data(out,d.colors);
 out.push('*=$4800');data(out,firstHidden(d));
 out.push('*=$8000');
 // Wrap Right/Left only need the selected direction's code.
 // This halves the generated speedcode and keeps it below C64 I/O $D000.
 if(kind!=='left'){
  emitDelta(out,d,0x0400,'right');
  emitDelta(out,d,0x0800,'right');
  emitColor(out,d,'right');
 }
 if(kind!=='right'){
  emitDelta(out,d,0x0400,'left');
  emitDelta(out,d,0x0800,'left');
  emitColor(out,d,'left');
 }
 out.push('test429_speed_end');
 return{source:out.join('\n')+'\n',metrics:m};
}
function assemble(self,doc){
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||typeof asm.assemble!=='function')throw Error('TEST429: assembler unavailable');
 var result=asm.assemble(doc.source,0x0801);
 if(!result||!result.success){
  var err=(result&&result.errors||[]).map(function(e){return e.message||String(e)});
  throw Error('TEST429 assembler: '+err.slice(0,6).join(' | '));
 }
 var labels=asm.labels||{},kernel=labels.test429_kernel_end&&labels.test429_kernel_end.value,
     speed=labels.test429_speed_end&&labels.test429_speed_end.value;
 if(kernel&&kernel>=0x3000)throw Error('TEST429 kernel overlaps C64 charset');
 if(speed&&speed>=0xd000)throw Error('TEST429 speedcode exceeds I/O memory');
 if(result.start!==0x0801||result.end<=0x8000||result.end>=0xd000)
  throw Error('TEST429 invalid memory layout '+addr(result.start)+'..'+addr(result.end));
 var mem=asm.getMemory(),prg=new Uint8Array(2+result.end-result.start);
 prg[0]=result.start&255;prg[1]=(result.start>>8)&255;
 for(var p=0;p<result.end-result.start;p++)prg[p+2]=mem[result.start+p]&255;
 self.prg=prg;return prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 if(!candidate(this,args))return prev.apply(this,arguments);
 state.route='TEST429 / assembling';state.lastError=null;
 try{
  var d=collect(this),doc=build(d),prg=assemble(this,doc),
      fname=args.filename||'RICO_TEST429_'+d.kind+'_8px_1tick.prg';
  if(!/\.prg$/i.test(fname))fname+='.prg';
  state.exports++;state.route='TEST429 '+d.kind+' 8px/1tick / VICE pending';
  state.maxColorCycles=doc.metrics.colorCycles;
  state.maxCharCycles=doc.metrics.charCycles;
  state.speedBytes=prg.length;
  if(args.download===false)return prg;
  if(typeof window.download!=='function')throw Error('TEST429 download unavailable');
  window.download(prg,fname,'application/prg');
  return prg;
 }catch(e){
  state.lastError=String(e&&e.message||e);
  // Extremely dense new artwork may exceed the safe one-tick raster budget.
  // Avoid blocking existing exports: use the prior engine with a traceable
  // explicit fallback instead of creating broken fast code.
  if(state.lastError.indexOf('scene too dense for safe 50Hz speedcode')>=0){
   state.route='FALLBACK — 50Hz budget exceeded';
   if(window.console&&console.warn)console.warn('[TEST429] scene too dense; keeping prior exporter',state.lastError);
   return prev.apply(this,arguments);
  }
  state.route='TEST429 ERROR';
  if(window.console&&console.error)console.error('[TEST429]',e);
  if(window.alert)window.alert('TEST429: '+state.lastError);
  return false;
 }
};
window.RICO_TEST429_RASTER_DELTA={candidate:candidate,collect:collect,
 build:build,estimate:estimate,firstHidden:firstHidden,state:state};
console.info('[RICO TEST429] C64 single-frame standard 8px/1tick raster delta and hidden screens ready');
})();