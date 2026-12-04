(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var previous=ToPRGAdv.prototype.createPRG;
var state={test:431,route:'DELEGATE',lastError:'',exports:0,mode:'',colorPatches:0,sourceBytes:0};
var DIR={
 'right':[1,0,0],'left':[-1,0,0],'down':[0,1,0],'up':[0,-1,0],
 'pingpong-right':[1,0,1],'pingpong-left':[-1,0,1],
 'pingpong-down':[0,1,1],'pingpong-up':[0,-1,1],
 'down-right':[1,1,0],'down-left':[-1,1,0],
 'up-right':[1,-1,0],'up-left':[-1,-1,0],
 'diag-down-right':[1,1,0],'diag-down-left':[-1,1,0],
 'diag-up-right':[1,-1,0],'diag-up-left':[-1,-1,0]
};
function B(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function A(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function mod(n,d){return (n%d+d)%d;}
function bytes(out,src){for(var i=0;i<src.length;i+=16){
 var c=[];for(var j=i;j<src.length&&j<i+16;j++)c.push(B(src[j]));
 out.push('!byte '+c.join(','));
}}
function rect(r){return !r||Number(r.x||0)===0&&Number(r.y||0)===0&&
 Number(r.width)===40&&Number(r.height)===25;}
function hasAnimation(ts){
 if(!ts)return true;
 var rec=ts.getDocRecord&&ts.getDocRecord(),dt=rec&&rec.data||{},
 g=dt.ricoGroupAnimationsV1||{};
 if(g.bank1&&g.bank1.length||g.bank2&&g.bank2.length)return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
 var x=ts.getAnimatedType(i);
 if(x!==false&&x!==null&&x!==undefined&&x!=='')return true;
 }
 return false;
}
function eligible(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fr=g&&g.frames,
 l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!fr||fr.length!==1||!l||!g.getGridWidth||!g.getGridHeight||
 g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fr[0],c=f&&f.ricoMapScrollV1||{},t=String(c.type||'').toLowerCase();
 var px=Number(c.pixelsPerStep),fine446=px===4&&(t==='left'||t==='right');
 if(!DIR[t]||(px!==8&&!fine446)||
 !Number.isInteger(Number(c.ticksPerStep))||Number(c.ticksPerStep)<1||
 Number(c.ticksPerStep)>255||Number(f.charsetBank||1)!==1||
 !rect(f.ricoWindowDimensionV1)||!rect(f.ricoScrollAreaV1))return false;
 if(!l.getType||l.getType()!=='grid'||!l.getCell||!l.getScreenMode||
 ['c64standard','textmode'].indexOf(l.getScreenMode())<0)return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||
 args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,st=sid&&sid.getState&&sid.getState();
 if(st&&st.enabled)return false;
 if(fine446){
  if(args&&args.type&&args.type!=='prg')return false;
  if(l.getColorPerMode&&l.getColorPerMode()!=='cell')return false;
  if(l.getBlockModeEnabled&&l.getBlockModeEnabled())return false;
  var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0));
  for(var i=0;i<1000;i++){
   var cell=l.getCell({x:i%40,y:(i/40)|0,frame:0});
   if(!cell||cell.fh||cell.fv||cell.rz||
      (cell.bc!=null&&Number(cell.bc)>=0&&Number(cell.bc)!==bg))return false;
  }
 }
 var ts=l.getTileSet&&l.getTileSet();
 return !!(ts&&ts.tileData&&ts.tileData.length>=256&&ts.getTileWidth&&
 ts.getTileHeight&&ts.getTileWidth()===8&&ts.getTileHeight()===8&&!hasAnimation(ts));
}
function collect(self){
 var ed=self.editor,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),
 cfg=ed.graphic.frames[0].ricoMapScrollV1,kind=String(cfg.type).toLowerCase(),
 v=DIR[kind],chars=new Uint8Array(1024),colors=new Uint8Array(1024),
 charset=new Uint8Array(2048),used=new Uint8Array(256);
 for(var i=0;i<1000;i++){
 var c=l.getCell({x:i%40,y:(i/40)|0,frame:0}),t=Number(c&&c.t),fc=Number(c&&c.fc);
 if(!Number.isInteger(t)||t<0||t>255||!Number.isInteger(fc)||fc<0||fc>15)
 throw Error('TEST431 invalid glyph/color at '+i);
 chars[i]=t;colors[i]=fc;used[t]=1;
 }
 var blank=0;
 if(v[2]){
 blank=-1;for(var k=255;k>=0;k--)if(!used[k]){blank=k;break;}
 if(blank<0)throw Error('TEST431 no unused blank glyph');
 }
 for(var i=0;i<256;i++){
 if(v[2]&&i===blank)continue;
 var glyph=ts.tileData[i],p=glyph&&glyph.data&&glyph.data[0];
 if(!p||p.length!==64){if(used[i])throw Error('TEST431 missing glyph '+i);continue;}
 for(var y=0;y<8;y++){
 var n=0;for(var x=0;x<8;x++)if(p[8*y+x])n|=128>>x;
 charset[8*i+y]=n;
 }
 }
 var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0)),
 border=Number(l.getBorderColor&&l.getBorderColor(0));
 if(!Number.isInteger(bg)||bg<0||bg>15)bg=0;
 if(!Number.isInteger(border)||border<0||border>15)border=bg;
 return {kind:kind,dx:v[0],dy:v[1],ping:!!v[2],
 ticks:Number(cfg.ticksPerStep),pixels:Number(cfg.pixelsPerStep),chars:chars,colors:colors,charset:charset,
 blank:blank,bg:bg,border:border};
}
function screenRule(d,dx,dy,x,y){
 var sx=x-dx,sy=y-dy;
 if(!d.ping)return{type:'mem',offset:40*mod(sy,25)+mod(sx,40)};
 if(sx>=0&&sx<40&&sy>=0&&sy<25)return{type:'mem',offset:40*sy+sx};
 if(dx===d.dx&&dy===d.dy)return{type:'blank'};
 if(d.dx!==0)return{type:'restorecol',row:y};
 return{type:'restorerow',col:x};
}
function patchRecords(d,dx,dy){
 var p=[];
 for(var y=0;y<25;y++)for(var x=0;x<40;x++){
 var px=x+dx,py=y+dy,old;
 if(d.ping&&(px<0||px>=40||py<0||py>=25))old=0;
 else old=d.colors[40*mod(py,25)+mod(px,40)];
 var color=d.colors[40*y+x];if(color!==old)p.push({x:x,y:y,color:color});
 }
 if(d.ping&&(dx===d.dx&&dy===d.dy)){
 if(dx===1)for(var y=0;y<25;y++)if(d.colors[40*y]!==0)p.push({x:-1,y:y,color:0});
 if(dx===-1)for(var y=0;y<25;y++)if(d.colors[40*y+39]!==0)p.push({x:40,y:y,color:0});
 if(dy===1)for(var x=0;x<40;x++)if(d.colors[x]!==0)p.push({x:x,y:-1,color:0});
 if(dy===-1)for(var x=0;x<40;x++)if(d.colors[960+x]!==0)p.push({x:x,y:25,color:0});
 }
 return p;
}
function emitScreen(out,d,from,to,dx,dy,label){
 out.push(label);
 var back=d.ping&&(dx!==d.dx||dy!==d.dy);
 if(back&&d.dx){
  if(d.dx>0)out.push(' lda #$27',' sec',' sbc nextX',' tax');
  else out.push(' ldx nextX');
 }
 if(back&&d.dy){
  if(d.dy>0)out.push(' lda #$18',' sec',' sbc nextY',' tax');
  else out.push(' ldx nextY');
  out.push(' lda origRowLo,x',' sta $40',' lda origRowHi,x',' sta $41');
 }
 for(var y=0;y<25;y++)for(var x=0;x<40;x++){
 var r=screenRule(d,dx,dy,x,y);
 if(r.type==='mem')out.push(' lda '+A(from+r.offset));
 else if(r.type==='blank')out.push(' lda #'+B(d.blank));
 else if(r.type==='restorecol')out.push(' lda '+A(0x4000+40*y)+',x');
 else out.push(' ldy #'+B(x),' lda ($40),y');
 out.push(' sta '+A(to+40*y+x));
 }
 out.push(' rts');
}
// All rows of Color RAM are addressed using 25 ZP pointer pairs.
// The screen's x-offset is folded into these pointers once in main.
// Therefore each raster color change is an LDA #colour + STA (zp),Y.
function ptrs(out,d){
 out.push('prepare_ptrs431');
 for(var v=0;v<25;v++){
 var label='ptr431_'+v;
 if(d.ping&&d.dy!==0){
  if(d.dy>0)out.push(' lda nextY',' clc',' adc #'+B(v));
  else out.push(' lda #'+B(v),' sec',' sbc nextY');
  out.push(' cmp #$19',' bcc '+label+'_valid',
   ' lda #$00',label+'_valid');
 }else{
  out.push(' lda nextY',' clc',' adc #'+B(v));
  out.push(' cmp #$19',' bcc '+label+'_valid',
   ' sec',' sbc #$19',label+'_valid');
 }
 out.push(' tax',' lda rowLo,x');
 if(d.ping&&d.dx<0)out.push(' sec',' sbc nextX');
 else out.push(' clc',' adc nextX');
 out.push(' sta '+B(0x80+2*v),' lda rowHi,x');
 if(d.ping&&d.dx<0)out.push(' sbc #$00');
 else out.push(' adc #$00');
 out.push(' sta '+B(0x81+2*v));
 out.push(' lda '+B(0x80+2*v),' sec',' sbc #$28',
 ' sta '+B(0xb2+2*v),
 ' lda '+B(0x81+2*v),' sbc #$00',
 ' sta '+B(0xb3+2*v));
 }
 if(d.ping&&d.dy){
  if(d.dy>0)out.push(' lda nextY',' sec',' sbc #$01');
  else out.push(' lda #$19',' sec',' sbc nextY');
  out.push(' tax',' lda rowLo,x',' sta $e4',
   ' lda rowHi,x',' sta $e5');
 }
 out.push(' rts');
}
function emitColors(out,d,dx,dy,label){
 var patches=patchRecords(d,dx,dy),normal=!d.ping;
 out.push(label);
 if(d.ping&&d.dy!==0){
  // Whole-row clipping once per original row, not once per cell.
  for(var v=-1;v<=25;v++){
   var cells=patches.filter(function(p){return p.y===v;});
   if(!cells.length)continue;
   var lab=label+'_v'+(v<0?'n':v);
   if(v>=0&&v<25){
    if(d.dy>0)out.push(' lda nextY',' cmp #'+B(25-v));
    else out.push(' lda nextY',' cmp #'+B(v+1));
    // Skip the entire row using JMP; an 8-bit relative branch cannot
    // jump across 40 full-color 6502 writes.
    out.push(' bcc '+lab+'_in',' jmp '+lab+'_end',lab+'_in');
   }
   for(var j=0;j<cells.length;j++){
    out.push(' ldy #'+B(cells[j].x),' lda #'+B(cells[j].color),
      ' sta ('+B(v<0||v===25?0xe4:0x80+2*v)+'),y');
   }
   if(v>=0&&v<25)out.push(lab+'_end');
  }
 }else{
  for(var u=-1;u<=40;u++){
   var cells=patches.filter(function(p){return p.x===u;});
   if(!cells.length)continue;
   var lab=label+'_u'+(u<0?'n':u);
   if(u===-1){
    out.push(' ldy #$27');
    for(var j=0;j<cells.length;j++)out.push(' lda #'+B(cells[j].color),
       ' sta ('+B(0xb2+2*cells[j].y)+'),y');
    continue;
   }
   if(u===40){
    out.push(' ldy #$28');
    for(var j=0;j<cells.length;j++)out.push(' lda #'+B(cells[j].color),
       ' sta ('+B(0x80+2*cells[j].y)+'),y');
    continue;
   }
   if(d.dx){
    if(d.ping){
     if(d.dx>0)out.push(' lda nextX',' cmp #'+B(40-u));
     else out.push(' lda nextX',' cmp #'+B(u+1));
     // A color column can have up to 25 writes; skip via a long JMP,
     // never a branch whose +/-127 byte range depends on the artwork.
     out.push(' bcc '+lab+'_in',' jmp '+lab+'_end',lab+'_in');
    }else out.push(' lda nextX',' cmp #'+B(40-u),
      ' bcc '+lab+'_direct',' jmp '+lab+'_wrapped',lab+'_direct');
   }
   out.push(' ldy #'+B(u));
   for(var j=0;j<cells.length;j++){
    var cell=cells[j];
    out.push(' lda #'+B(cell.color),
     ' sta ('+B(0x80+2*cell.y)+'),y');
   }
   if(d.dx&&!d.ping){
    out.push(' jmp '+lab+'_end',lab+'_wrapped',' ldy #'+B(u));
    for(var j=0;j<cells.length;j++){
     var cell=cells[j];
     out.push(' lda #'+B(cell.color),
      ' sta ('+B(0xb2+2*cell.y)+'),y');
    }
   }
   if(d.dx)out.push(lab+'_end');
  }
 }
 out.push(' rts');
 return patches.length;
}
function build(d){
 var directions=d.ping?[[d.dx,d.dy],[-d.dx,-d.dy]]:[[d.dx,d.dy]],out=[
 '; TEST431 unified raster-synced C64 8px map scroll',
 '*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000','start431',
 ' sei',' lda #$35',' sta $01',
 ' lda $dd00',' ora #$03',' sta $dd00',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda #$00',' sta $d015',' sta front431',' sta posX',
 ' sta posY',' sta ready431',' sta reversed431',' sta tick431',
 ' lda #'+B(d.bg),' sta $d021',
 ' lda #'+B(d.border),' sta $d020',
 ' lda #$1b',' sta $d011',
 ' lda #$08',' sta $d016',
 ' ldx #$00','init431',
 ' lda $4000,x',' sta $0400,x',
 ' lda $4100,x',' sta $0500,x',
 ' lda $4200,x',' sta $0600,x',
 ' lda $4300,x',' sta $0700,x',
 ' lda $4400,x',' sta $d800,x',
 ' lda $4500,x',' sta $d900,x',
 ' lda $4600,x',' sta $da00,x',
 ' lda $4700,x',' sta $db00,x',
 ' inx',' bne init431',
 ' lda #$1c',' sta $d018',
 ' lda #$fa',' sta $d012',
 ' lda #<irq431',' sta $fffe',
 ' lda #>irq431',' sta $ffff',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' cli',
 'main431',' lda ready431',' bne main431',
 ' jsr choose431',' jsr prepare_ptrs431',
 ' jsr render431',' lda #$01',' sta ready431',
 ' jmp main431',
 'irq431',' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ' inc tick431',' lda tick431',' cmp #'+B(d.ticks),
 ' bcc irq431_end',
 ' lda ready431',' beq irq431_end',
 ' lda #$00',' sta tick431',
 ' lda reversedNext431',' beq color431_forward'
 ];
 if(d.ping)out.push(' jsr color431_b',' jmp color431_end');
 else out.push(' jmp color431_forward');
 out.push('color431_forward',' jsr color431_f','color431_end',
 ' lda nextX',' sta posX',
 ' lda nextY',' sta posY',
 ' lda reversedNext431',' sta reversed431',
 ' lda front431',' eor #$01',' sta front431',
 ' bne flip431_b',
 ' lda #$1c',' sta $d018',' jmp flip431_end',
 'flip431_b',' lda #$2c',' sta $d018',
 'flip431_end',' lda #$00',' sta ready431',
 'irq431_end',' pla',' tay',' pla',' tax',' pla',' rti',
 'choose431'
 );
 if(d.ping){
  var limit=d.dx?40:25;
  out.push(' lda '+(d.dx?'posX':'posY'),
  ' bne choose431_notzero',
  ' lda #$00',' sta reversedNext431',
  ' jmp choose431_set',
  'choose431_notzero',
  ' cmp #'+B(limit),' bne choose431_middle',
  ' lda #$01',' sta reversedNext431',
  ' jmp choose431_set',
  'choose431_middle',' lda reversed431',
  ' sta reversedNext431','choose431_set');
 }else out.push(' lda #$00',' sta reversedNext431');
 out.push(' lda posX',' sta nextX',' lda posY',' sta nextY');
 if(d.ping)out.push(' lda reversedNext431',
   ' bne choose431_back',' jsr advance431_f',' rts',
   'choose431_back',' jsr advance431_b',' rts');
 else out.push(' jsr advance431_f',' rts');
 function advance(dx,dy,label){
  out.push(label);
  function axis(delta,name,bound,suffix){
   if(!delta)return;
   if(d.ping){out.push(label==='advance431_f'?' inc '+name:' dec '+name);return;}
   if(delta>0)out.push(' inc '+name,' lda '+name,
     ' cmp #'+B(bound),' bne '+label+suffix+'_done',
     ' lda #$00',' sta '+name,label+suffix+'_done');
   else out.push(' lda '+name,' bne '+label+suffix+'_dec',
     ' lda #'+B(bound),' sta '+name,label+suffix+'_dec',' dec '+name);
  }
  axis(dx,'nextX',40,'x');axis(dy,'nextY',25,'y');out.push(' rts');
 }
 advance(d.dx,d.dy,'advance431_f');
 if(d.ping)advance(-d.dx,-d.dy,'advance431_b');
 out.push('render431');
 if(d.ping)out.push(' lda reversedNext431',' bne render431_back');
 out.push(' lda front431',' bne render431_fb',
   ' jsr copy431_f_800',' rts',
   'render431_fb',' jsr copy431_f_400',' rts');
 if(d.ping)out.push('render431_back',
   ' lda front431',' bne render431_bb',
   ' jsr copy431_b_800',' rts',
   'render431_bb',' jsr copy431_b_400',' rts');
 ptrs(out,d);
 out.push('front431','!byte $00','ready431','!byte $00',
 'tick431','!byte $00','posX','!byte $00','posY','!byte $00',
 'nextX','!byte $00','nextY','!byte $00',
 'reversed431','!byte $00','reversedNext431','!byte $00','rowLo');
 var lows=[],highs=[];
 for(var i=0;i<25;i++){lows.push((0xd800+40*i)&255);highs.push((0xd800+40*i)>>8);}
 bytes(out,lows);out.push('rowHi');bytes(out,highs);
 lows=[];highs=[];
 for(var i=0;i<25;i++){lows.push((0x4000+40*i)&255);highs.push((0x4000+40*i)>>8);}
 out.push('origRowLo');bytes(out,lows);out.push('origRowHi');bytes(out,highs);
 out.push('test431_signature','!byte $52,$49,$43,$4f,$34,$33,$31');
 out.push('test431_core_end','*=$3000');bytes(out,d.charset);
 out.push('*=$4000');bytes(out,d.chars);
 out.push('*=$4400');bytes(out,d.colors);
 out.push('*=$4800');
 for(var i=0;i<directions.length;i++){
  var dx=directions[i][0],dy=directions[i][1],tag=i?'b':'f';
  emitScreen(out,d,0x0400,0x0800,dx,dy,'copy431_'+tag+'_800');
  emitScreen(out,d,0x0800,0x0400,dx,dy,'copy431_'+tag+'_400');
 }
 var colorCount=0;
 for(var i=0;i<directions.length;i++){
  colorCount+=emitColors(out,d,directions[i][0],directions[i][1],
    'color431_'+(i?'b':'f'));
 }
 out.push('test431_speed_end');
 // TEST432: the bundled LVLLVL assembler inadvertently alerts the decimal
 // value for literal indirect-Y addresses, e.g. ($98),Y => alert(152).
 // Symbolic zero-page aliases produce identical machine code, zero popups.
 var aliasText431='';
 for(var zp431=0;zp431<256;zp431++){
   var hx431=zp431.toString(16).padStart(2,'0');
   aliasText431+='ZP431_'+hx431.toUpperCase()+'=$'+hx431+'\n';
 }
 var source431=out.join('\n')+'\n';
 // TEST446: 4px horizontal fine scroll, 38-column hardware clipping.
 // Prepare the next coarse screen immediately, keep it hidden through the
 // first half-step, and commit sparse colors + screen + phase at raster 252.
 // Do not modify the established 8px code path.
 if(d.pixels===4&&!d.ping&&!d.dy&&d.dx){
  function once446(a,z){
   if(source431.split(a).length!==2)throw Error('TEST446 missing ASM anchor '+a);
   source431=source431.replace(a,z);
  }
  var initial446=d.dx>0?'$00':'$07';
  once446(' lda #$08\n sta $d016',' lda #'+initial446+'\n sta fine446\n sta $d016');
  once446(' lda #$fa\n sta $d012',' lda #$fc\n sta $d012');
  once446(' inc tick431\n lda tick431\n cmp #'+B(d.ticks)+'\n bcc irq431_end\n lda ready431\n beq irq431_end',
   ' lda tick431\n cmp #'+B(d.ticks)+'\n bcs fineTick446\n inc tick431\n lda tick431\n cmp #'+B(d.ticks)+'\n bcs fineTick446\n jmp irq431_end\nfineTick446\n lda fine446\n'+
   (d.dx>0?' clc\n adc #$04\n cmp #$08\n bcc fineOnly446\n sec\n sbc #$08':' sec\n sbc #$04\n bcs fineOnly446\n clc\n adc #$08')+
   '\n sta fineNext446\n lda ready431\n bne fineCommit446\n jmp irq431_end\nfineOnly446\n sta fine446\n sta $d016\n lda #$00\n sta tick431\n jmp irq431_end\nfineCommit446');
  once446('flip431_end\n lda #$00\n sta ready431','flip431_end\n lda fineNext446\n sta fine446\n sta $d016\n lda #$00\n sta ready431');
  once446('rowLo\n','fine446\n!byte $00\nfineNext446\n!byte $00\nrowLo\n');
 }
 source431=source431.replace(/\(\$([0-9a-f]{2})\),y/gi,function(all,h){
   return '(ZP431_'+h.toUpperCase()+'),y';
 });
 return{source:aliasText431+source431,patches:colorCount,
  estColor:Math.round(colorCount/directions.length)*(d.ping&&d.dy?10:9)+800,
  estChars:8400+(d.ping?440:0)};
}
function toPRG(self,doc){
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||typeof asm.assemble!=='function')throw Error('TEST431 assembler unavailable');
 var result=asm.assemble(doc.source,0x0801);
 if(!result||!result.success){
  var ee=(result&&result.errors||[]).map(function(e){return e.message||String(e)});
  throw Error('TEST431: '+ee.slice(0,6).join(' | '));
 }
 var core=asm.labels&&asm.labels.test431_core_end&&asm.labels.test431_core_end.value,
 end=asm.labels&&asm.labels.test431_speed_end&&asm.labels.test431_speed_end.value;
 if(core&&core>=0x3000)throw Error('TEST431 core overlaps charset');
 if(end&&end>=0xd000)throw Error('TEST431 speedcode overlaps VIC I/O');
 if(result.start!==0x0801||result.end<=0x4800||result.end>=0xd000)
  throw Error('TEST431 invalid PRG layout '+A(result.start)+'..'+A(result.end));
 var mem=asm.getMemory(),prg=new Uint8Array(2+result.end-result.start);
 prg[0]=result.start&255;prg[1]=(result.start>>8)&255;
 for(var i=0;i<result.end-result.start;i++)prg[2+i]=mem[result.start+i]&255;
 self.prg=prg;return prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};if(!eligible(this,args))return previous.apply(this,arguments);
 state.route='TEST431 building';state.lastError='';
 try{
  var d=collect(this);
  // Conservative fine-scroll raster budget; complex maps retain legacy route.
  if(d.pixels===4&&patchRecords(d,d.dx,d.dy).length>160)
   return previous.apply(this,arguments);
  var doc=build(d);
  if(doc.estColor>6300)throw Error('TEST431 raster cost exceeds PAL budget');
  var prg=toPRG(this,doc);
  state.mode=d.kind;state.colorPatches=doc.patches;state.sourceBytes=prg.length;
  state.route=(d.pixels===4?'TEST446 ':'TEST431 ')+d.kind+' '+d.pixels+'px/'+d.ticks+'T — VICE pending';state.exports++;
  var fn=args.filename||'RICO_TEST431_MAP_SCROLL.prg';
  if(!/\.prg$/i.test(fn))fn+='.prg';
  if(args.download===false)return prg;
  if(typeof window.download!=='function')throw Error('download missing');
  window.download(prg,fn,'application/prg');
  return prg;
 }catch(e){
  state.lastError=String(e&&e.message||e);state.route='ERROR';
  if(window.console)console.error('[TEST431]',e);
  if(window.alert)window.alert('TEST431: '+state.lastError);
  return false;
 }
};
window.RICO_TEST431_UNIFIED={eligible:eligible,collect:collect,build:build,
 screenRule:screenRule,patchRecords:patchRecords,state:state};
console.info('[TEST431] unified single-screen-source C64 scroll, all cardinal/pingpong/diagonal directions');
})();

/* TEST457 — isolated PAL large-map raster/color synchronization experiment.
 * Appended after TEST431. Leaves all other export routes unchanged.
 * No writes to editor data, charset or group definitions. */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined'||window.RICO_TEST457_MAP_SYNC)return;
var previous=ToPRGAdv.prototype.createPRG;
var state={route:'idle',lastError:'',exports:0};
var DIR={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],
 'diag-up-left':[-1,-1],'diag-up-right':[1,-1],'diag-down-left':[-1,1],'diag-down-right':[1,1],
 'up-left':[-1,-1],'up-right':[1,-1],'down-left':[-1,1],'down-right':[1,1]};
function mod(n,m){return (n%m+m)%m;}
function b(n){return '$'+(n&255).toString(16).padStart(2,'0');}
function a(n){return '$'+(n&65535).toString(16).padStart(4,'0');}
function bytes(out,arr){for(var i=0;i<arr.length;i+=16)out.push('!byte '+Array.from(arr.slice(i,i+16)).map(b).join(','));}
function valid(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi;}
function eligible(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,l=ed&&ed.layers&&ed.layers.getSelectedLayerObject();
 if(!fs||fs.length!==1||!l||!l.getType||l.getType()!=='grid'||!l.getScreenMode||!['textmode','c64standard'].includes(l.getScreenMode()))return false;
 if(ed.layers.getLayers&&Array.isArray(ed.layers.getLayers())&&ed.layers.getLayers().filter(function(k){return k&&k.type==='grid';}).length>1&&args&&args.layers==='all')return false;
 var f=fs[0],cfg=f.ricoMapScrollV1||{},w=f.ricoWindowDimensionV1,ar=f.ricoScrollAreaV1,W=g.getGridWidth(),H=g.getGridHeight();
 if(!DIR[cfg.type]||((DIR[cfg.type][0]&&DIR[cfg.type][1])&&cfg.diagonalEdgeMask===false)||!valid(Number(cfg.pixelsPerStep),1,8)||!valid(Number(cfg.ticksPerStep),1,255)||Number(f.charsetBank||1)!==1)return false;
 if(!w||!ar||w.width!==40||w.height!==25||!valid(ar.width,40,127)||!valid(ar.height,25,127)||ar.width*ar.height>4096||ar.width===40&&ar.height===25)return false;
 if(![w.x,w.y,ar.x,ar.y].every(Number.isInteger)||ar.x<0||ar.y<0||ar.x+ar.width>W||ar.y+ar.height>H||w.x<ar.x||w.y<ar.y||w.x+40>ar.x+ar.width||w.y+25>ar.y+ar.height)return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||(args.type&&args.type!=='prg')||args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,st=sid&&sid.getState&&sid.getState();if(st&&st.enabled)return false;
 if(l.getColorPerMode&&l.getColorPerMode()!=='cell'||l.getBlockModeEnabled&&l.getBlockModeEnabled())return false;
 var ts=l.getTileSet&&l.getTileSet();if(!ts||!ts.tileData||ts.tileData.length<256||ts.getTileWidth()!==8||ts.getTileHeight()!==8)return false;
 var rec=ts.getDocRecord&&ts.getDocRecord(),dt=rec&&rec.data||{},groups=dt.ricoGroupAnimationsV1||{};
 if((groups.bank1||[]).length||(groups.bank2||[]).length)return false;
 for(var i=0;i<256;i++){var p=ts.tileData[i]&&ts.tileData[i].props,t=p&&p.animated;if(t!==undefined&&t!==null&&t!==false&&t!=='')return false;}
 var bg=Number(l.getBackgroundColor(0));
 if(!valid(bg,0,15))return false;
 for(var y=0;y<ar.height;y++)for(var x=0;x<ar.width;x++){
  var c=l.getCell({x:ar.x+x,y:ar.y+y,frame:0});
  if(!c||!valid(Number(c.t),0,255)||!valid(Number(c.fc),0,15)||c.fh||c.fv||c.rz||(c.bc!=null&&Number(c.bc)>=0&&Number(c.bc)!==bg))return false;
 }
 return true;
}
function collect(self){
 var ed=self.editor,f=ed.graphic.frames[0],cfg=f.ricoMapScrollV1,ar=f.ricoScrollAreaV1,w=f.ricoWindowDimensionV1,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),dir=DIR[cfg.type],chars=[],colors=[],charset=new Uint8Array(2048);
 for(var y=0;y<ar.height;y++){
  var r=[],c=[];for(var x=0;x<ar.width;x++){var cell=l.getCell({x:ar.x+x,y:ar.y+y,frame:0});r.push(Number(cell.t));c.push(Number(cell.fc));}
  chars.push.apply(chars,r.concat(r));colors.push.apply(colors,c.concat(c));
 }
 for(var i=0;i<256;i++){
  var p=ts.tileData[i]&&ts.tileData[i].data&&ts.tileData[i].data[0];if(!p||p.length!==64)throw Error('TEST457: missing glyph '+i);
  for(var y=0;y<8;y++)for(var x=0;x<8;x++)if(p[y*8+x])charset[i*8+y]|=128>>x;
 }
 return {type:cfg.type,dx:dir[0],dy:dir[1],w:ar.width,h:ar.height,x:w.x-ar.x,y:w.y-ar.y,ticks:Number(cfg.ticksPerStep),pixels:Number(cfg.pixelsPerStep),bg:Number(l.getBackgroundColor(0)),border:Number(l.getBorderColor(0))&15,chars:chars,colors:colors,charset:charset};
}
function viewport(d,x,y){var chars=[],colors=[];for(var r=0;r<25;r++)for(var c=0;c<40;c++){var i=mod(y+r,d.h)*2*d.w+mod(x+c,d.w);chars.push(d.chars[i]);colors.push(d.colors[i]);}return{chars:chars,colors:colors};}
function build(d){
 var out=['; TEST457 PAL large map: prepare hidden screen and matching color shadow ahead of wrap','*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000','src457=$02','col457=$04','dst457=$06','shadow457=$08','row457=$0a','left457=$0b',
 'start457',' sei',' cld',' lda #$35',' sta $01',' lda #$7f',' sta $dc0d',' sta $dd0d',' lda $dc0d',' lda $dd0d',' lda #$00',' sta $d01a',' sta $d015',' sta $d011',
 ' lda $dd02',' ora #$03',' sta $dd02',' lda $dd00',' ora #$03',' sta $dd00',' lda #'+b(d.bg),' sta $d021',' lda #'+b(d.border),' sta $d020',
 ' lda #$00',' sta phase457',' sta tick457',' sta ready457',' sta front457',' sta stalls457',' lda #'+b(d.x),' sta camX457',' lda #'+b(d.y),' sta camY457',
 ' ldx #$00','init457'];
 // Startup view is precomputed, copied with display blank. All 1000 visible cells.
 for(var p=0;p<4;p++){out.push(' lda '+a(0x6000+p*256)+',x',' sta '+a(0x0400+p*256)+',x',' lda '+a(0x6400+p*256)+',x',' sta '+a(0xd800+p*256)+',x');}
 out.push(' inx',' bne init457',' lda #$1c',' sta $d018',' jsr regs457',' lda #$fc',' sta $d012',' lda #<irq457',' sta $fffe',' lda #>irq457',' sta $ffff',' lda #$01',' sta $d019',' sta $d01a',' cli',
 'main457',' lda ready457',' bne main457',' jsr prepare457',' lda #$01',' sta ready457',' jmp main457',
 'irq457',' pha',' txa',' pha',' tya',' pha',' lda #$01',' sta $d019',
 // Saturating tick; an unavailable back buffer holds phase (no skipped pixels).
 ' lda tick457',' cmp #'+b(d.ticks),' bcs tickDue457',' inc tick457',' lda tick457',' cmp #'+b(d.ticks),' bcs tickDue457',' jmp irqDone457',
 'tickDue457',' lda phase457',' clc',' adc #'+b(d.pixels),' cmp #$08',' bcs coarse457',' sta phase457',' jsr regs457',' lda #$00',' sta tick457',' jmp irqDone457',
 'coarse457',' sec',' sbc #$08',' ldx ready457',' bne commit457',' inc stalls457',' jmp irqDone457',
 'commit457',' sta phase457',' lda nextX457',' sta camX457',' lda nextY457',' sta camY457',' lda front457',' eor #$01',' sta front457',' beq flipA457',' lda #$2c',' jmp flip457','flipA457',' lda #$1c','flip457',' sta $d018',' jsr regs457',
 // Commit color rows strictly top-to-bottom. 8 cycles/cell, 320/row.
 // Raster 252 is after visible display; first row written well before next badline.
 ' jsr commitColors457',' lda #$00',' sta ready457',' sta tick457','irqDone457',' pla',' tay',' pla',' tax',' pla',' rti',
 'regs457');
 function reg(dir,base,addr,fixed){if(dir===0)out.push(' lda #'+b(fixed|base));else{out.push(' lda phase457');if(dir<0)out.push(' eor #$07');out.push(' ora #'+b(base));}out.push(' sta '+addr);}
 // Keep 38 columns/24 rows on axes with fine movement, unchanged other axis.
 reg(d.dx,d.dx?0:8,'$d016',0);reg(d.dy,d.dy?0x10:0x18,'$d011',3);out.push(' rts','prepare457',' lda camX457',' sta nextX457',' lda camY457',' sta nextY457');
 function axis(dir,name,limit){if(!dir)return;if(dir<0)out.push(' inc '+name,' lda '+name,' cmp #'+b(limit),' bcc '+name+'OK',' lda #$00',' sta '+name,name+'OK');else out.push(' lda '+name,' bne '+name+'Dec',' lda #'+b(limit),' sta '+name,name+'Dec',' dec '+name);}
 axis(d.dx,'nextX457',d.w);axis(d.dy,'nextY457',d.h);
 out.push(' lda front457',' beq backB457',' lda #$04',' jmp backSet457','backB457',' lda #$08','backSet457',' sta dst457+1',' lda #$00',' sta dst457',' sta shadow457',' lda #$0c',' sta shadow457+1',' lda nextY457',' sta row457',' lda #$19',' sta left457',
 'rowLoop457',' ldx row457',' clc',' lda mapLo457,x',' adc nextX457',' sta src457',' lda mapHi457,x',' adc #$00',' sta src457+1',' clc',' lda colLo457,x',' adc nextX457',' sta col457',' lda colHi457,x',' adc #$00',' sta col457+1',
 ' ldy #$00','cellLoop457',' lda (src457),y',' sta (dst457),y',' lda (col457),y',' sta (shadow457),y',' iny',' cpy #$28',' bne cellLoop457',
 ' clc',' lda dst457',' adc #$28',' sta dst457',' bcc dstNoCarry457',' inc dst457+1','dstNoCarry457',' clc',' lda shadow457',' adc #$28',' sta shadow457',' bcc shadowNoCarry457',' inc shadow457+1','shadowNoCarry457',' inc row457',' lda row457',' cmp #'+b(d.h),' bcc rowOK457',' lda #$00',' sta row457','rowOK457',' dec left457',' bne rowLoop457',' rts');
 ['phase457','tick457','ready457','front457','stalls457','camX457','camY457','nextX457','nextY457'].forEach(function(n){out.push(n,'!byte $00');});
 // Two duplicated world rows make wrap copies contiguous. Disjoint storage.
 var mapBase=0x8000,colBase=0xa000;
 [['mapLo457',mapBase,false],['mapHi457',mapBase,true],['colLo457',colBase,false],['colHi457',colBase,true]].forEach(function(t){out.push(t[0]);bytes(out,Array.from({length:d.h},function(_,i){var addr=t[1]+i*d.w*2;return t[2]?addr>>8:addr&255;}));});
 out.push('signature457','!byte $52,$49,$43,$4f,$34,$35,$37','coreEnd457','*=$3000');bytes(out,d.charset);
 out.push('*=$3800','commitColors457');for(var i=0;i<1000;i++)out.push(' lda '+a(0x0c00+i),' sta '+a(0xd800+i));out.push(' rts','colorEnd457');
 var v=viewport(d,d.x,d.y);while(v.chars.length<1024){v.chars.push(0);v.colors.push(0);}out.push('*=$6000');bytes(out,v.chars);out.push('*=$6400');bytes(out,v.colors);out.push('*='+a(mapBase));bytes(out,d.chars);out.push('*='+a(colBase));bytes(out,d.colors);
 return out.join('\n')+'\n';
}
function assemble(self,d){var asm=g_app&&g_app.assembler;if(!asm||!asm.assemble)throw Error('TEST457 assembler unavailable');var src=build(d),r=asm.assemble(src,0x0801);if(!r||!r.success)throw Error('TEST457 ASM: '+(r&&r.errors||[]).map(function(e){return e.message||String(e);}).slice(0,8).join(' | '));if(r.start!==0x0801||r.end>0xc000||!asm.labels||!asm.labels.coreEnd457||asm.labels.coreEnd457.value>=0x3000||!asm.labels.colorEnd457||asm.labels.colorEnd457.value>=0x6000)throw Error('TEST457 memory layout');var mem=asm.getMemory(),prg=new Uint8Array(r.end-r.start+2);prg[0]=1;prg[1]=8;for(var i=r.start;i<r.end;i++)prg[i-r.start+2]=mem[i];self.prg=prg;return prg;}
ToPRGAdv.prototype.createPRG=function(args){args=args||{};if(!eligible(this,args)){state.route='legacy (outside TEST457 scope)';return previous.apply(this,arguments);}try{var d=collect(this),prg=assemble(this,d);state.route='TEST457 '+d.type+' '+d.pixels+'px/'+d.ticks+'T';state.exports++;state.lastError='';console.info('[TEST457]',state.route);if(args.download!==false){var fn=args.filename||'RICO_TEST457_MAP_SCROLL.prg';if(!/\.prg$/i.test(fn))fn+='.prg';window.download(prg,fn,'application/prg');}return prg;}catch(e){state.lastError=String(e.message||e);state.route='ERROR';console.error('[TEST457]',e);if(window.alert)window.alert('TEST457: '+state.lastError);return false;}};
window.RICO_TEST457_MAP_SYNC={state:state,eligible:eligible,collect:collect,build:build,viewport:viewport,assemble:assemble};
console.info('[TEST457] experimental PAL large-map synchronized renderer installed');
})();
