/* TEST428 — 50Hz 8px/1tick horizontal WRAP (Right & Left).
 * Full C64 Standard 40x25, one frame, BANK1, no SID / Group / chars anim.
 * Characters updated on hidden VIC screen in main context.
 * Color RAM updated in PAL bottom border by original-color edge speedcode;
 * visible screen switched only when both character & color are ready.
 * No source JSON or existing modes are modified.
 * The existing TEST427 Ping Pong speedcode remains a separate fallback path.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var previous=ToPRGAdv.prototype.createPRG;
var state={test:428,route:'DELEGATE',exports:0,lastError:null,edges:0,maxCycles:0};
function b(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function a(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function by(out,bytes){
 for(var i=0;i<bytes.length;i+=16){
  var line=[];
  for(var k=i;k<bytes.length&&k<i+16;k++)line.push(b(bytes[k]));
  out.push('!byte '+line.join(','));
 }
}
function simpleRect(r){
 return !r||(Number(r.x||0)===0&&Number(r.y||0)===0&&
  Number(r.width)===40&&Number(r.height)===25);
}
function enabledAnimations(ts){
 if(!ts)return true;
 var rec=ts.getDocRecord&&ts.getDocRecord(),d=rec&&rec.data||{},
     g=d.ricoGroupAnimationsV1||{};
 if((g.bank1&&g.bank1.length)||(g.bank2&&g.bank2.length))return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
  var typ=ts.getAnimatedType(i);
  if(typ!==false&&typ!==null&&typ!==undefined&&typ!=='')return true;
 }
 return false;
}
function canHandle(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,
     l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!fs||fs.length!==1||!l||!g.getGridWidth||!g.getGridHeight||
    g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fs[0],c=f.ricoMapScrollV1||{};
 if(c.type!=='right'&&c.type!=='left')return false;
 if(Number(c.pixelsPerStep)!==8||Number(c.ticksPerStep)!==1||
    Number(f.charsetBank||1)!==1)return false;
 if(!l.getScreenMode||l.getScreenMode()!=='c64standard'||
    !l.getType||l.getType()!=='grid')return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||
   args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,
     sidState=sid&&sid.getState&&sid.getState();
 if(sidState&&sidState.enabled)return false;
 if(!simpleRect(f.ricoWindowDimensionV1)||!simpleRect(f.ricoScrollAreaV1))return false;
 var ts=l.getTileSet&&l.getTileSet();
 return !!(ts&&ts.tileData&&ts.tileData.length>=256&&ts.getTileWidth&&
  ts.getTileWidth()===8&&ts.getTileHeight&&ts.getTileHeight()===8&&
  !enabledAnimations(ts)&&typeof l.getCell==='function');
}
function collect(self){
 var ed=self.editor,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet();
 var characters=new Uint8Array(1024),colors=new Uint8Array(1024),
     charset=new Uint8Array(2048);
 for(var i=0;i<1000;i++){
  var c=l.getCell({x:i%40,y:(i/40)|0,frame:0});
  var ch=Number(c&&c.t),fc=Number(c&&c.fc);
  if(!Number.isInteger(ch)||ch<0||ch>255||
     !Number.isInteger(fc)||fc<0||fc>15)
    throw Error('TEST428: invalid char/color at cell '+i);
  characters[i]=ch;colors[i]=fc;
 }
 for(var n=0;n<256;n++){
  var tile=ts.tileData[n],px=tile&&tile.data&&tile.data[0];
  if(!px||px.length!==64)continue;
  for(var y=0;y<8;y++){
   var bits=0;
   for(var x=0;x<8;x++)if(px[y*8+x])bits|=(128>>x);
   charset[n*8+y]=bits;
  }
 }
 var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0));
 var border=Number(l.getBorderColor&&l.getBorderColor(0));
 if(!Number.isInteger(bg)||bg<0||bg>15)bg=0;
 if(!Number.isInteger(border)||border<0||border>15)border=bg;
 return{characters:characters,colors:colors,charset:charset,
   bg:bg,border:border,type:ed.graphic.frames[0].ricoMapScrollV1.type};
}
function colorEdges(d){
 var edges=[];
 for(var y=0;y<25;y++)for(var x=0;x<40;x++){
  var loc=y*40+x,prior=y*40+((x+39)%40);
  if(d.colors[loc]!==d.colors[prior])
   edges.push({x:x,y:y,old:d.colors[loc],next:d.colors[prior]});
 }
 return edges;
}
function coloredIRQ(out,edges,direction){
 out.push(direction==='right'?'color_patch_right428':'color_patch_left428');
 for(var col=0;col<40;col++){
  var changes=edges.filter(function(e){return e.x===col;});
  if(!changes.length)continue;
  var label=(direction==='right'?'r':'l')+'428col'+col;
  if(col>0){
   // One branch per COLUMN, not one branch per COLOR CELL.
   // The BCC crosses just one JMP, so it can never run out of 6502
   // relative-branch range even for 25 changing rows.
   out.push(' cpx #'+b(40-col));
   out.push(' bcc '+label+'_direct');
   out.push(' jmp '+label+'_wrapped');
   out.push(label+'_direct');
  }
  for(var i=0;i<changes.length;i++){
   var e=changes[i],pos=0xd800+e.y*40+e.x;
   out.push(' lda #'+b(direction==='right'?e.next:e.old));
   out.push(' sta '+a(pos)+',x');
  }
  if(col>0){
   out.push(' jmp '+label+'_done');
   out.push(label+'_wrapped');
   for(var i=0;i<changes.length;i++){
    var e=changes[i],pos=0xd800+e.y*40+e.x-40;
    out.push(' lda #'+b(direction==='right'?e.next:e.old));
    out.push(' sta '+a(pos)+',x');
   }
   out.push(label+'_done');
  }
 }
 out.push(' rts');
}
function makeCopy(out,from,to,direction){
 var name='copy'+(direction==='right'?'r':'l')+(from===0x0400?'ab':'ba')+'428';
 out.push(name);
 // Page-by-page optimized source→hidden copy. Last page copies only
 // 232 bytes, so right-shifting cannot write into the opposite screen.
 for(var page=0;page<4;page++){
  var baseSrc=from+page*256,baseDst=to+page*256;
  var loop=name+'_p'+page;
  out.push(' ldx #$00');
  out.push(loop);
  out.push(' lda '+a(baseSrc+(direction==='right'?0:1))+',x');
  out.push(' sta '+a(baseDst+(direction==='right'?1:0))+',x');
  out.push(' inx');
  if(page<3)out.push(' bne '+loop);
  else {out.push(' cpx #$e8');out.push(' bne '+loop);}
 }
 // Correct row boundary; Right wraps last glyph to first,
 // Left wraps first glyph to last. Includes all 25 rows.
 for(var row=0;row<25;row++){
  var src=from+row*40+(direction==='right'?39:0),
      dst=to+row*40+(direction==='right'?0:39);
  out.push(' lda '+a(src));
  out.push(' sta '+a(dst));
 }
 out.push(' rts');
 return name;
}
function build(d){
 var edges=colorEdges(d),maxCycles=edges.length*7+40*12+250;
 // Border raster at $FA; conservative color writes must finish
 // before next frame's first visible text row. Heavy color scenes
 // stay in their established fallback engine instead of tearing.
 if(maxCycles>6400)
  throw Error('TEST428: '+edges.length+' color edges exceed PAL border budget');
 var source=[
 '; TEST428 C64 native: true 8 px per tick, no 8 fine pixel calls',
 '*=$0801',
 '!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000',
 'start',
 ' sei',
 ' lda #$35',' sta $01',
 ' lda $dd00',' ora #$03',' sta $dd00',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda #$00',' sta $d015',' sta current428',
 ' sta front428',' sta ready428',
 ' lda #'+b(d.bg),' sta $d021',
 ' lda #'+b(d.border),' sta $d020',
 ' lda #$1b',' sta $d011',
 ' lda #$08',' sta $d016',
 ' jsr init428',
 ' lda #$1c',' sta $d018',
 ' lda #$fa',' sta $d012',
 ' lda #<irq428',' sta $fffe',
 ' lda #>irq428',' sta $ffff',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' cli',
 'main428',
 ' lda ready428',' bne main428',
 ' jsr render428',
 ' lda #$01',' sta ready428',
 ' jmp main428',
 'irq428',' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ' lda ready428',' beq irq428_done',
 ' lda #$00',' sta ready428'
 ];
 if(d.type==='right'){
  source.push(' ldx current428',' jsr color_patch_right428',
   ' inc current428',' lda current428',' cmp #$28',
   ' bne irq428_screen',' lda #$00',' sta current428');
 }else{
  source.push(' lda current428',' bne irq428_dec',
   ' lda #$28',' sta current428',
   'irq428_dec',' dec current428',' ldx current428',
   ' jsr color_patch_left428');
 }
 source.push(
  'irq428_screen',
  ' lda front428',' eor #$01',' sta front428',
  ' bne irq428_screen_b',
  ' lda #$1c',' sta $d018',' jmp irq428_done',
  'irq428_screen_b',
  ' lda #$2c',' sta $d018',
  'irq428_done',
  ' pla',' tay',' pla',' tax',' pla',' rti',
  'front428','!byte $00',
  'ready428','!byte $00',
  'current428','!byte $00',
  'init428',
  ' ldx #$00',
  'init428_loop',
  ' lda $4000,x',' sta $0400,x',' sta $0800,x',
  ' lda $4100,x',' sta $0500,x',' sta $0900,x',
  ' lda $4200,x',' sta $0600,x',' sta $0a00,x',
  ' lda $4300,x',' sta $0700,x',' sta $0b00,x',
  ' lda $4400,x',' sta $d800,x',
  ' lda $4500,x',' sta $d900,x',
  ' lda $4600,x',' sta $da00,x',
  ' lda $4700,x',' sta $db00,x',
  ' inx',' bne init428_loop',' rts',
  'render428',
  ' lda front428',' bne render428_ba',
  ' jsr '+(d.type==='right'?'copyrab428':'copylab428'),
  ' rts',
  'render428_ba',
  ' jsr '+(d.type==='right'?'copyrba428':'copylba428'),
  ' rts'
 );
 makeCopy(source,0x0400,0x0800,d.type);
 makeCopy(source,0x0800,0x0400,d.type);
 source.push('test428_code_end');
 source.push('*=$3000');by(source,d.charset);
 source.push('*=$4000');by(source,d.characters);
 source.push('*=$4400');by(source,d.colors);
 source.push('*=$9000');
 coloredIRQ(source,edges,'right');
 coloredIRQ(source,edges,'left');
 source.push('test428_speedcode_end');
 return{source:source.join('\n')+'\n',edges:edges.length,maxCycles:maxCycles};
}
function toPRG(self,buildInfo){
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||typeof asm.assemble!=='function')throw Error('C64 assembler unavailable');
 var result=asm.assemble(buildInfo.source,0x0801);
 if(!result||!result.success){
  var errors=(result&&result.errors||[]).map(function(e){return e.message||String(e)});
  throw Error('TEST428 assembly failed: '+errors.slice(0,6).join(' | '));
 }
 var labels=asm.labels||{},
     core=labels.test428_code_end&&labels.test428_code_end.value,
     endcode=labels.test428_speedcode_end&&labels.test428_speedcode_end.value;
 if(core&&core>=0x3000)throw Error('TEST428 core crossed charset $3000');
 if(endcode&&endcode>=0xd000)throw Error('TEST428 speedcode crossed I/O $d000');
 var start=result.start,end=result.end;
 if(start!==0x0801||end<=0x9000||end>=0xd000)
  throw Error('TEST428 memory layout unexpected: '+a(start)+'..'+a(end));
 var mem=asm.getMemory(),prg=new Uint8Array(2+end-start);
 prg[0]=start&255;prg[1]=(start>>8)&255;
 for(var j=0;j<end-start;j++)prg[j+2]=mem[start+j]&255;
 self.prg=prg;
 return prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 if(!canHandle(this,args))return previous.apply(this,arguments);
 state.lastError=null;state.route='TEST428 BUILDING';
 try{
  var d=collect(this),asm=build(d),prg=toPRG(this,asm);
  state.exports++;
  state.route='TEST428 '+d.type+' 8px/1tick / VICE pending';
  state.edges=asm.edges;state.maxCycles=asm.maxCycles;
  if(window.console&&console.info)
   console.info('[TEST428] Direct 8px horizontal, two VIC buffers, '+asm.edges+' color boundaries');
  var filename=args.filename||'RICO_TEST428_FAST_'+d.type+'.prg';
  if(!/\.prg$/i.test(filename))filename+='.prg';
  if(args.download===false)return prg;
  if(typeof window.download!=='function')throw Error('download() missing');
  window.download(prg,filename,'application/prg');
  return prg;
 }catch(err){
  state.route='ERROR';state.lastError=String(err&&err.message||err);
  console.error('[TEST428]',err);
  // If the scene exceeds the safe raster color budget, do not break Export:
  // leave its previously selected engine in charge. Report the selection.
  if(/^TEST428: [0-9]+ color edges exceed PAL border budget/.test(state.lastError)){
   state.route='FALLBACK — dense Color RAM scene';
   console.warn('[TEST428] Color RAM exceeds safe border window; delegating.');
   return previous.apply(this,arguments);
  }
  if(window.alert)window.alert('TEST428: '+state.lastError);
  return false;
 }
};
window.RICO_TEST428_DOUBLE_BUFFER={eligible:canHandle,collect:collect,
  colorEdges:colorEdges,build:build,state:state};
console.info('[TEST428] 50Hz C64 standard horizontal RIGHT/LEFT double-buffer route installed; all other exports untouched.');
})();