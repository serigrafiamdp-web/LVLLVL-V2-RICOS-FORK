/* TEST427 — C64 PAL speedcode for a single, full-color 40x25
 * pingpong-right map, exactly 8px/1 tick. No JSON changes.
 * Replaces the general 8 one-pixel/step staging pipeline with a single
 * screen-column transition per IRQ. Original charset/screen/colors retained.
 * Static per-column EDGE speedcode writes only cells which actually change.
 * Intentional eligibility fence: no ECM, SID, group, glyph animation,
 * multi-frame, >40 maps, BANK2 or other direction. Everything else delegates.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var old=ToPRGAdv.prototype.createPRG;
var last={version:427,phase:'READY',eligible:false,changes:null,cycles:null,bytes:null,error:null};
function H(n){return '$'+('0000'+((n>>>0)&65535).toString(16)).slice(-4)}
function B(n){return '$'+('0'+(n&255).toString(16)).slice(-2)}
function printData(out,bytes){for(var i=0;i<bytes.length;i+=16){var line=[];for(var j=i;j<bytes.length&&j<i+16;j++)line.push(B(bytes[j]));out.push('!byte '+line.join(','));}}
function validRectangle(r){return !r||(Number(r.x||0)===0&&Number(r.y||0)===0&&
     Number(r.width)===40&&Number(r.height)===25);}
function hasAnimations(ts){
 if(!ts)return true;
 var rec=ts.getDocRecord&&ts.getDocRecord(),data=rec&&rec.data||{},g=data.ricoGroupAnimationsV1||{};
 if((g.bank1&&g.bank1.length)||(g.bank2&&g.bank2.length))return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
  var v=ts.getAnimatedType(i);
  if(v!==false&&v!==null&&v!==undefined&&v!=='')return true;
 }
 if(data.ricoCharsetBank2&&data.ricoCharsetBank2.switchBank)return true;
 return false;
}
function candidate(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames||[],
     layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!g||!layer||fs.length!==1||!g.getGridWidth||!g.getGridHeight||
    g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fs[0],sc=f&&f.ricoMapScrollV1||{};
 if(sc.type!=='pingpong-right'||Number(sc.pixelsPerStep)!==8||
    Number(sc.ticksPerStep)!==1||Number(f.charsetBank||1)!==1)return false;
 if(!layer.getType||layer.getType()!=='grid'||
    !layer.getScreenMode||layer.getScreenMode()!=='c64standard')return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||
   args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,
     sidState=sid&&sid.getState&&sid.getState();
 if(sidState&&sidState.enabled)return false;
 if(!validRectangle(f.ricoWindowDimensionV1)||!validRectangle(f.ricoScrollAreaV1))return false;
 var ts=layer.getTileSet&&layer.getTileSet();
 if(!ts||!ts.tileData||ts.tileData.length<256||!ts.getTileWidth||!ts.getTileHeight||
    ts.getTileWidth()!==8||ts.getTileHeight()!==8||hasAnimations(ts))return false;
 return typeof layer.getCell==='function';
}
function collect(self){
 var ed=self.editor,ly=ed.layers.getSelectedLayerObject(),ts=ly.getTileSet(),
     screen=new Uint8Array(1000),colors=new Uint8Array(1000),
     charset=new Uint8Array(2048),used=new Uint8Array(256);
 for(var i=0;i<1000;i++){
  var c=ly.getCell({x:i%40,y:Math.floor(i/40),frame:0});
  var t=Number(c&&c.t),fc=Number(c&&c.fc);
  if(!Number.isInteger(t)||t<0||t>255)throw Error('TEST427: invalid glyph at cell '+i);
  if(!Number.isInteger(fc)||fc<0||fc>15)throw Error('TEST427: invalid color at cell '+i);
  screen[i]=t;colors[i]=fc;used[t]=1;
 }
 var blank=-1;
 for(var b=255;b>=0;b--)if(!used[b]){blank=b;break;}
 if(blank<0)throw Error('TEST427: no unused glyph to reserve as background');
 for(var n=0;n<256;n++){
  if(n===blank)continue;
  var tile=ts.tileData[n],pixels=tile&&tile.data&&tile.data[0];
  if(!pixels||pixels.length!==64)throw Error('TEST427: 8x8 glyph '+n+' unavailable');
  for(var y=0;y<8;y++){
   var bits=0;for(var x=0;x<8;x++)if(pixels[y*8+x])bits|=(128>>x);
   charset[n*8+y]=bits;
  }
 }
 var bg=Number(ly.getBackgroundColor&&ly.getBackgroundColor(0));
 var border=Number(ly.getBorderColor&&ly.getBorderColor(0));
 if(!Number.isInteger(bg)||bg<0||bg>15)bg=0;
 if(!Number.isInteger(border)||border<0||border>15)border=bg;
 return{screen:screen,colors:colors,charset:charset,blank:blank,bg:bg,border:border};
}
function edges(d){
 var o=[],countChars=0,countColors=0;
 for(var col=0;col<40;col++){
  var a=[];
  for(var row=0;row<25;row++){
   var pos=row*40+col,prev=col?pos-1:-1,
       leftChar=prev<0?d.blank:d.screen[prev],
       leftColor=prev<0?0:d.colors[prev];
   if(d.screen[pos]!==leftChar){
    countChars++;
    a.push({address:0x0400+pos,right:leftChar,left:d.screen[pos],isColor:false});
   }
   if(d.colors[pos]!==leftColor){
    countColors++;
    a.push({address:0xd800+pos,right:leftColor,left:d.colors[pos],isColor:true});
   }
  }
  o.push(a);
 }
 return{columns:o,chars:countChars,colors:countColors};
}
function patchRoutine(out,e,direction){
 out.push(direction==='right'?'patch_427_right':'patch_427_left');
 for(var col=0;col<40;col++){
  if(!e.columns[col].length)continue;
  var id=(direction==='right'?'r':'l')+'427_'+col,
      limit=40-col;
  out.push(' cpx #'+B(limit));
  out.push(' bcc '+id+'_go');
  out.push(' jmp '+id+'_skip');
  out.push(id+'_go');
  for(var k=0;k<e.columns[col].length;k++){
   var p=e.columns[col][k];
   out.push(' lda #'+B(p[direction]));
   out.push(' sta '+H(p.address)+',x');
  }
  out.push(id+'_skip');
 }
 out.push(' rts');
}
function build(d){
 var e=edges(d);
 // The first and final column steps change the most cells; keep even the
 // worst-case 6502 IRQ under the available PAL lower-border timing budget.
 var worst=Math.max(0,e.chars+e.colors)*7+40*7+190;
 if(worst>6900)throw Error('TEST427: '+worst+' estimated cycles > PAL safe budget; use prior engine');
 var out=[
 '; RICO TEST427 C64 PAL — 1 character per 1 IRQ, exact full color edges',
 '*=$0801',
 '!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000',
 'start',
 ' sei',
 ' lda #$35',' sta $01',
 ' lda $dd00',' ora #$03',' sta $dd00',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda #$00',' sta $d015',' sta step427_pos',' sta step427_reverse',
 ' lda #'+B(d.border),' sta $d020',
 ' lda #'+B(d.bg),' sta $d021',
 ' lda #$1b',' sta $d011',
 ' lda #$08',' sta $d016',
 ' lda #$1c',' sta $d018',
 ' jsr copy427_initial',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' lda #$fa',' sta $d012',
 ' lda #<irq427',' sta $fffe',
 ' lda #>irq427',' sta $ffff',
 ' cli',
 'idle427',' jmp idle427',
 'copy427_initial',
 ' ldx #$00',
 'copy427_initial_loop',
 ' lda $4000,x',' sta $0400,x',' lda $4400,x',' sta $d800,x',
 ' lda $4100,x',' sta $0500,x',' lda $4500,x',' sta $d900,x',
 ' lda $4200,x',' sta $0600,x',' lda $4600,x',' sta $da00,x',
 ' lda $4300,x',' sta $0700,x',' lda $4700,x',' sta $db00,x',
 ' inx',' bne copy427_initial_loop',' rts',
 'irq427',
 ' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ' lda step427_reverse',' bne irq427_reverse',
 ' ldx step427_pos',
 ' cpx #$28',' bne irq427_right',
 ' lda #$01',' sta step427_reverse',
 ' jmp irq427_left',
 'irq427_right',
 ' jsr patch_427_right',
 ' inc step427_pos',
 ' jmp irq427_done',
 'irq427_reverse',
 ' ldx step427_pos',
 ' bne irq427_left',
 ' lda #$00',' sta step427_reverse',
 ' jmp irq427_right',
 'irq427_left',
 ' ldx step427_pos',
 ' dex',
 ' jsr patch_427_left',
 ' stx step427_pos',
 'irq427_done',
 ' pla',' tay',' pla',' tax',' pla',' rti',
 'step427_pos','!byte $00',
 'step427_reverse','!byte $00',
 'test427_code_end',
 '*=$3000'
 ];
 printData(out,d.charset);
 out.push('*=$4000');printData(out,d.screen);printData(out,new Uint8Array(24));
 out.push('*=$4400');printData(out,d.colors);printData(out,new Uint8Array(24));
 out.push('*=$a000');
 patchRoutine(out,e,'right');patchRoutine(out,e,'left');
 out.push('test427_speedcode_end');
 return{source:out.join('\n')+'\n',estCycles:worst,edges:e,charsetEnd:0x3800};
}
function assemble(self,asm){
 var assembler=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!assembler||typeof assembler.assemble!=='function')throw Error('TEST427: assembler unavailable');
 var result=assembler.assemble(asm.source,0x0801);
 if(!result||!result.success){
  var errs=(result&&result.errors||[]).map(function(e){return e.message||String(e)});
  throw Error('TEST427 assembler: '+errs.slice(0,6).join(' | '));
 }
 var marks=assembler.labels||{},
     codeEnd=marks.test427_code_end&&marks.test427_code_end.value,
     fastEnd=marks.test427_speedcode_end&&marks.test427_speedcode_end.value;
 if(codeEnd&&codeEnd>=0x3000)throw Error('TEST427: start kernel overlaps charset');
 if(fastEnd&&fastEnd>=0xd000)throw Error('TEST427: generated speedcode overlaps I/O');
 var mem=assembler.getMemory(),start=result.start,end=result.end;
 if(start!==0x0801||end<=0xa000||end>=0xd000)throw Error('TEST427: unexpected PRG memory layout '+H(start)+'..'+H(end));
 var prg=new Uint8Array(2+end-start);prg[0]=start&255;prg[1]=(start>>8)&255;
 for(var p=0;p<end-start;p++)prg[p+2]=mem[start+p]&255;
 self.prg=prg;return prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 if(!candidate(this,args))return old.apply(this,arguments);
 last.eligible=true;last.phase='COLLECTING';last.error=null;
 try{
  var d=collect(this),code=build(d),prg;
  last.phase='ASSEMBLING';
  prg=assemble(this,code);
  last.changes={characters:code.edges.chars,colors:code.edges.colors};
  last.cycles=code.estCycles;last.bytes=prg.length;
  last.phase='GENERATED — VICE PENDING';
  var filename=args.filename||'RICO_TEST427_FAST_PINGPONG.prg';
  if(!/\.prg$/i.test(filename))filename+='.prg';
  if(args.download===false)return prg;
  if(typeof window.download!=='function')throw Error('TEST427 download() unavailable');
  window.download(prg,filename,'application/prg');
  return prg;
 }catch(err){
  last.phase='ERROR';last.error=String(err&&err.message||err);
  if(window.console)console.error('[RICO TEST427]',err);
  if(window.alert)window.alert('TEST427: '+last.error);
  return false;
 }
};
window.RICO_TEST427_FAST_8PX={candidate:candidate,collect:collect,edges:edges,
  build:build,state:last};
console.log('[RICO TEST427] Single-frame Standard 40x25 pingpong-right 8px/1T fast edge speedcode installed.');
})();