/* TEST350: static 40x25 EBCM player, 64 shared glyphs, native 9-frame patches.
 * Standalone C64 6510 runtime. No Map Scroll code, TEST342 or TEST344 ASM.
 * Raster IRQ preserves A/X/Y before any operation; row palette slots are
 * changed only when their previous color was UNUSED in the preceding row.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var old=ToPRGAdv.prototype.createPRG;
var VERSION=350;
function h(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function w(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function emit(arr,label,bytes){
 arr.push(label);
 for(var i=0;i<bytes.length;i+=16)arr.push('!byte '+bytes.slice(i,i+16).map(h).join(','));
}
function validColor(v,label){v=Number(v);if(!Number.isInteger(v)||v<0||v>15)throw Error('TEST350: color '+label+' inválido: '+v);return v;}
function getDuration(g,f,i){
 var v;
 try{v=g.getFrameDuration(i);}catch(e){}
 if(v===undefined||v===null)v=f.duration;
 v=Number(v);
 if(!Number.isInteger(v)||v<1||v>65535)
  throw Error('TEST350: duración de frame '+(i+1)+' fuera de 1..65535 ticks.');
 return v;
}
function collect(self,args){
 var ed=self.editor,g=ed&&ed.graphic,
     layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject(),
     frames=g&&g.frames||[],ts=layer&&layer.getTileSet&&layer.getTileSet();
 if(!layer||!ts||!g)throw Error('TEST350: no hay capa/tileset.');
 if(g.getGridWidth()!==40||g.getGridHeight()!==25)
  throw Error('TEST350: esta ruta admite imágenes fijas 40x25, sin Map Scroll.');
 if(frames.length<2||frames.length>10)
  throw Error('TEST350: se admiten 2..10 frames de pantalla fija EBCM (tabla raster de 8 bits).');
 if(ts.getTileWidth()!==8||ts.getTileHeight()!==8||!ts.tileData||ts.tileData.length<64)
  throw Error('TEST350: faltan los 64 glifos C64 de 8x8.');
 if(frames.some(function(f){return f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type;}))
  throw Error('TEST350: hay Map Scroll activo; se preservó la ruta anterior.');
 if(frames.some(function(f){return f&&Number(f.charsetBank)===2;}))
  throw Error('TEST350: BANK 2 no está integrado en esta prueba EBCM de frames fijas.');
 if(args&&(args.sidData||args.music==='sid'||args.music==='yes'))
  throw Error('TEST350: hay SID configurado en Export PRG; no se omitirá.');
 var record=ts.getDocRecord&&ts.getDocRecord(),store=record&&record.data||{},grp=store.ricoGroupAnimationsV1||{};
 if((grp.bank1||[]).some(function(x){return x&&x.type;})||(grp.bank2||[]).some(function(x){return x&&x.type;}))
  throw Error('TEST350: Group Animate activo; la ruta estática no lo omite.');
 var banks=[ts.tileData,store.ricoCharsetBank2&&store.ricoCharsetBank2.tileData];
 if(banks.some(function(tiles){return tiles&&tiles.some(function(x){
  var a=x&&x.props&&x.props.animated;return a&&a!=='none';
 });}))
  throw Error('TEST350: hay caracteres animados individualmente; falta otro scheduler.');
 var patterns=[],glyphBytes=[],tileSolid=[];
 for(var id=0;id<64;id++){
  var pixels=ts.tileData[id]&&ts.tileData[id].data&&ts.tileData[id].data[0];
  if(!pixels||pixels.length!==64)throw Error('TEST350: glifo '+id+' no contiene sus 64 píxeles.');
  var solid=true;
  for(var y=0;y<8;y++){
   var b=0;
   for(var x=0;x<8;x++){if(pixels[y*8+x])b|=128>>>x;else solid=false;}
   glyphBytes.push(b);
  }
  tileSolid.push(solid);
 }
 var noColor=ed.colorPaletteManager&&ed.colorPaletteManager.noColor;
 var all=[],freq=Object.create(null),usesBGOutside3=false;
 for(var i=0;i<frames.length;i++){
  var bg0=validColor(layer.getBackgroundColor?layer.getBackgroundColor(i):0,'BG frame '+(i+1));
  var border=validColor(layer.getBorderColor?layer.getBorderColor(i):0,'borde frame '+(i+1));
  var raw=[],visible=Array.from({length:25},function(){return new Set();});
  for(var ry=0;ry<25;ry++)for(var rx=0;rx<40;rx++){
   var c=layer.getCell({x:rx,y:ry,frame:i})||{};
   var tile=Number(c.t),fg=validColor(c.fc,'FG frame '+(i+1)+' X'+rx+' Y'+ry);
   if(!Number.isInteger(tile)||tile<0||tile>255)
    throw Error('TEST350: índice de carácter inválido en frame '+(i+1)+' X'+rx+' Y'+ry);
   var bc=Number(c.bc);
   if(!Number.isInteger(bc)||bc===noColor||bc<0)bc=bg0;
   if(bc>15)throw Error('TEST350: BG fuera de paleta en frame '+(i+1)+' X'+rx+' Y'+ry);
   // Legacy LVLLVL EBCM cells may store a *logical selector* (0..3)
   // in both t>>6 and bc. In that case bc is NOT palette color #1/#3.
   // Resolve to the actual ECM background register; if the original JSON
   // lacks ECM color registers, the documented global background is used.
   var logicalSlot=tile>>6;
   if(logicalSlot>0&&bc===logicalSlot){
    var setting=layer.frames&&layer.frames[i];
    var actual=setting&&setting['c64ECMColor'+logicalSlot];
    var resolved=Number(actual);
    bc=(actual!==undefined&&actual!==null&&Number.isInteger(resolved)&&resolved>=0&&resolved<=15)
       ?resolved:bg0;
   }
   if(bc>3)usesBGOutside3=true;
   raw.push({id:tile&63,t:tile,bg:bc,fg:fg,y:ry,x:rx});
  }
  all.push({raw:raw,bg0:bg0,border:border,duration:getDuration(g,frames[i],i),
    hasExplicitPalette:!!(layer.frames&&layer.frames[i]&&
      ['c64ECMColor1','c64ECMColor2','c64ECMColor3'].some(function(key){
       return Object.prototype.hasOwnProperty.call(layer.frames[i],key);
      }))});
 }
 // Converted historic JSONs can store direct C64 palette BG colors in bc.
 // Native projects can instead store ECM slot 0..3 (when explicit registers exist).
 var direct=usesBGOutside3||!all.some(function(f){return f.hasExplicitPalette;});
 var count=Object.create(null);
 all.forEach(function(f,i){
  f.required=Array.from({length:25},function(){return new Set();});
  f.raw.forEach(function(c){
   if(!direct&&f.hasExplicitPalette&&c.bg>=0&&c.bg<=3&&layer.getC64ECMColor)
    c.bg=validColor(layer.getC64ECMColor(c.bg,i),'ECM BG slot');
   if(!tileSolid[c.id]){
    f.required[c.y].add(c.bg);
    count[c.bg]=(count[c.bg]||0)+1;
   }
  });
 });
 var initial=Object.keys(count).map(Number).sort(function(a,b){return count[b]-count[a]||a-b;}).slice(0,4);
 if(initial.indexOf(all[0].bg0)===-1)initial[initial.length===4?3:initial.length]=all[0].bg0;
 for(var c=0;initial.length<4&&c<16;c++)if(initial.indexOf(c)<0)initial.push(c);
 // A *single* row-palette scheme across EVERY frame. A blink that only
 // changes one cell must not force 25 other screen codes to be rewritten.
 var unionNeed=Array.from({length:25},function(){return new Set();});
 all.forEach(function(f){f.required.forEach(function(set,row){
  set.forEach(function(c){unionNeed[row].add(c);});
 });});
 for(var ur=0;ur<25;ur++)if(unionNeed[ur].size>4)
  throw Error('TEST350: fila '+ur+' utiliza '+unionNeed[ur].size+
    ' fondos distintos entre frames; requiere un compositor ECM por frame. No se altera la imagen.');
 var currentPal=initial.slice(),previousRow=new Set(),sharedPal=[],events=[];
 for(var ry=0;ry<25;ry++){
  var need=unionNeed[ry],missing=Array.from(need).filter(function(bg){return currentPal.indexOf(bg)===-1;});
  missing.sort(function(a,b){return a-b;});
  missing.forEach(function(bg){
   var choices=[];
   for(var k=0;k<4;k++)if(!need.has(currentPal[k]))choices.push(k);
   if(!choices.length)throw Error('TEST350: faltan slots EBCM en fila '+ry+'.');
   choices.sort(function(a,b){
    function score(idx){
     var v=currentPal[idx],next=25;
     for(var y=ry+1;y<25;y++)if(unionNeed[y].has(v)){next=y;break;}
     return (previousRow.has(v)?0:1000)+next;
    }
    return score(b)-score(a)||a-b;
   });
   var slot=choices[0],old=currentPal[slot];
   if(previousRow.has(old))
    throw Error('TEST350: cambio de fondo raster inseguro en fila '+ry+' (color '+old+').');
   currentPal[slot]=bg;events.push({row:ry,slot:slot,from:old,to:bg});
  });
  sharedPal.push(currentPal.slice());previousRow=need;
 }
 var reports=[],maxWrites=0;
 all.forEach(function(f,fi){
  var screen=[],colors=[];
  for(var row=0;row<25;row++)for(var x=0;x<40;x++){
   var cell=f.raw[row*40+x],slot=sharedPal[row].indexOf(cell.bg);
   if(slot<0){
    if(!tileSolid[cell.id])throw Error('TEST350: BG no representable en frame '+(fi+1)+', fila '+row);
    slot=0;
   }
   screen.push((slot<<6)|cell.id);colors.push(cell.fg);
  }
  f.screen=screen;f.colors=colors;f.rowPal=sharedPal;f.events=events;
  reports.push({frame:fi+1,duration:f.duration,rasterChanges:events.length,
    changedCells:0,changedChars:0,changedColors:0,backgroundsRow0:sharedPal[0]});
 });
 // The display update is a small collection of fixed-address STA instructions
 // at vertical blank; no indirect screen copier or map-scroll engine.
 var patchASM=[],patchBytes=0;
 for(var to=0;to<all.length;to++){
  var before=all[(to+all.length-1)%all.length],after=all[to],lines=['patch_frame_'+to],writes=0,changes=0,cc=0,fgc=0;
  for(var pos=0;pos<1000;pos++){
   var differentChar=before.screen[pos]!==after.screen[pos],differentColor=before.colors[pos]!==after.colors[pos];
   if(!differentChar&&!differentColor)continue;
   changes++;
   if(differentChar){lines.push(' lda #'+h(after.screen[pos]),' sta '+w(0x0400+pos));writes++;cc++;}
   if(differentColor){lines.push(' lda #'+h(after.colors[pos]),' sta '+w(0xd800+pos));writes++;fgc++;}
  }
  lines.push(' rts');
  patchBytes+=writes*5+1;
  reports[to].changedCells=changes;reports[to].changedChars=cc;reports[to].changedColors=fgc;
  var estimatedCycles=writes*6+200;
  if(estimatedCycles>5500)throw Error('TEST350: transición '+(to+1)+' requiere '+estimatedCycles+
   ' ciclos estimados, demasiados para VBlank. No se exporta con tearing.');
  if(estimatedCycles>maxWrites)maxWrites=estimatedCycles;
  patchASM.push(lines.join('\n'));
 }
 if(patchBytes>0x2000)throw Error('TEST350: parches exceden $4000-$5FFF ('+patchBytes+' bytes).');
 return {frames:all,glyphs:glyphBytes,initial:initial,reports:reports,
         patchASM:patchASM,maxCycles:maxWrites,patchBytes:patchBytes,bgInput:direct?'direct palette':'ECM selectors'};
}
function build(plan){
 var fs=plan.frames,n=fs.length,rowPalette=fs[0].rowPal,
     events=fs[0].events,
     eventRows=events.map(function(ev){return ev.row;});
 if(!eventRows.length)throw Error('TEST350: este proyecto no necesita raster; usar modo EBCM de cuatro fondos sin scheduler.');
 if(new Set(eventRows).size!==eventRows.length)
  throw Error('TEST350: esta versión admite solo un cambio de fondo por fila.');
 if(eventRows.some(function(row,i){return !Number.isInteger(row)||row<1||row>24||(i>0&&row<=eventRows[i-1]);}))
  throw Error('TEST350: filas de cambio raster no válidas o desordenadas.');
 for(var fi=1;fi<fs.length;fi++)for(var row=0;row<25;row++)
  for(var slot=0;slot<4;slot++)if(fs[fi].rowPal[row][slot]!==rowPalette[row][slot])
   throw Error('TEST350: paletas no compartidas entre frames.');
 var eventRaster=eventRows.map(function(row){return 0x33+8*(row-1);}),
     eventColors=events.map(function(e){return e.to;}),
     eventSlots=events.map(function(e){return e.slot;});
 eventRaster.push(0xfc); // End of all visible character rows
 var topRaster=eventRaster[0],firstPalette=rowPalette[0];
 var code=[
 '; TEST350 EBCM 40x25 STATIC FRAMES — NO MAP SCROLL',
 '*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000',
 'frame_idx=$02','duration_lo=$03','duration_hi=$04','frame_pal_base=$05','irq_row=$06',
 'start',
 ' sei',' lda #$35',' sta $01',
 ' lda #$0b',' sta $d011',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda $dd00',' and #$fc',' ora #$03',' sta $dd00',
 ' lda #$00',' sta frame_idx',' sta frame_pal_base',' sta irq_row',
 ' lda #'+h(fs[0].duration&255),' sta duration_lo',
 ' lda #'+h(fs[0].duration>>>8),' sta duration_hi',
 ' ldx #$00',
 'frame350_initialize',
 ' lda $6000,x',' sta $0400,x',
 ' lda $6100,x',' sta $0500,x',
 ' lda $6200,x',' sta $0600,x',
 ' lda $6300,x',' sta $0700,x',
 ' lda $6400,x',' sta $d800,x',
 ' lda $6500,x',' sta $d900,x',
 ' lda $6600,x',' sta $da00,x',
 ' lda $6700,x',' sta $db00,x',
 ' inx',' bne frame350_initialize',
 ' lda #'+h(fs[0].rowPal[0][0]),' sta $d021',
 ' lda #'+h(fs[0].rowPal[0][1]),' sta $d022',
 ' lda #'+h(fs[0].rowPal[0][2]),' sta $d023',
 ' lda #'+h(fs[0].rowPal[0][3]),' sta $d024',
 ' lda #'+h(fs[0].border),' sta $d020',
 ' lda #$00',' sta $d015',
 ' lda #$08',' sta $d016',
 ' lda #$1e',' sta $d018',
 ' lda #$5b',' sta $d011',
 ' lda #'+h(topRaster),' sta $d012',
 ' lda #<frame350_irq',' sta $fffe',
 ' lda #>frame350_irq',' sta $ffff',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' cli',
 'frame350_idle',' jmp frame350_idle',
 // Crucial: PUSH ACCUMULATOR before the FIRST LDA/CMP/STA in an interrupt.
 'frame350_irq',
 ' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ' lda irq_row',' cmp #'+h(eventRows.length),' bne frame350_event_irq',
 ' jmp frame350_vblank',
 'frame350_event_irq',
 ' tax',
 ' lda frame350_event_color,x',
 ' ldy frame350_event_slot,x',
 ' sta $d021,y', // only the background register whose previous color is no longer used
 ' inc irq_row',
 ' ldx irq_row',
 ' lda frame350_event_raster,x',' sta $d012',
 ' jmp frame350_exit',
 'frame350_vblank',
 ' lda #$00',' sta irq_row',
 ' lda #'+h(topRaster),' sta $d012',
 ' lda #'+h(firstPalette[0]),' sta $d021',
 ' lda #'+h(firstPalette[1]),' sta $d022',
 ' lda #'+h(firstPalette[2]),' sta $d023',
 ' lda #'+h(firstPalette[3]),' sta $d024',
 ' lda duration_lo',' bne frame350_decrease_lo',
 ' dec duration_hi',
 'frame350_decrease_lo',' dec duration_lo',
 ' lda duration_lo',' ora duration_hi',' bne frame350_exit',
 ' inc frame_idx',' lda frame_idx',' cmp #'+h(n),' bcc frame350_next_frame',
 ' lda #$00',' sta frame_idx',
 'frame350_next_frame',
 ' ldx frame_idx',
 ' lda frame350_dur_lo,x',' sta duration_lo',
 ' lda frame350_dur_hi,x',' sta duration_hi',
 ' lda frame350_border,x',' sta $d020',
 ' jsr frame350_patch',
 'frame350_exit',
 ' pla',' tay',' pla',' tax',' pla',' rti',
 'frame350_patch',
 ' ldx frame_idx'
 ];
 for(var i=0;i<n-1;i++)code.push(' cpx #'+h(i),' bne frame350_try_'+(i+1),' jmp patch_frame_'+i,'frame350_try_'+(i+1));
 code.push(' jmp patch_frame_'+(n-1));
 emit(code,'frame350_dur_lo',fs.map(function(f){return f.duration&255;}));
 emit(code,'frame350_dur_hi',fs.map(function(f){return f.duration>>8;}));
 emit(code,'frame350_border',fs.map(function(f){return f.border;}));
 code.push('*=$3800');
 emit(code,'frame350_charset',plan.glyphs);
 code.push('*=$4000');
 plan.patchASM.forEach(function(s){code.push(s);});
 code.push('*=$6000');
 var screen0=fs[0].screen.slice(),col0=fs[0].colors.slice();
 while(screen0.length<1024)screen0.push(0);
 while(col0.length<1024)col0.push(0);
 emit(code,'frame350_screen',screen0);
 code.push('*=$6400');
 emit(code,'frame350_color',col0);
 code.push('*=$7000');
 emit(code,'frame350_event_raster',eventRaster);
 emit(code,'frame350_event_color',eventColors);
 emit(code,'frame350_event_slot',eventSlots);
 return code.join('\n')+'\n';
}
function assemble(source,plan){
 var app=typeof g_app==='undefined'?null:g_app,assembler=app&&app.assembler;
 if(!assembler||typeof assembler.assemble!=='function')throw Error('TEST350: ensamblador del editor no disponible.');
 var result=assembler.assemble(source,0x0801);
 if(!result||!result.success){
  var msg=((result&&result.errors)||[]).map(function(e){return e.message||String(e);}).join(' | ');
  throw Error('TEST350 ASM: '+(msg||'error de ensamblado sin detalles'));
 }
 var mem=assembler.getMemory();
 for(var gi=0;gi<512;gi++){
  if((mem[0x3800+gi]&255)!==plan.glyphs[gi])
   throw Error('TEST350: charset sobrescrito en $'+(0x3800+gi).toString(16));
 }
 for(var pi=0;pi<1000;pi++){
  if((mem[0x6000+pi]&255)!==plan.frames[0].screen[pi])
   throw Error('TEST350: pantalla inicial sobrescrita en byte '+pi);
  if((mem[0x6400+pi]&255)!==plan.frames[0].colors[pi])
   throw Error('TEST350: color inicial sobrescrito en byte '+pi);
 }
 if(result.start!==0x0801||result.end<=0x7000||result.end>=0x8000)
  throw Error('TEST350: rango de PRG inesperado: '+w(result.start)+'..'+w(result.end));
 var bytes=new Uint8Array(result.end-result.start+2);
 bytes[0]=result.start&255;bytes[1]=(result.start>>8)&255;
 for(var i=result.start;i<result.end;i++)bytes[i-result.start+2]=mem[i]&255;
 return bytes;
}

/* TEST350 NON-BLOCKING ROUTER.
 * Only the proven static 40x25 EBCM subset is handled by this test's tiny
 * renderer. ALL other combinations delegate to the previous exporter with
 * original arguments and project state unmodified.
 */

/* TEST412: Native generic ECM animation exporter, static 40x25 viewport of
   any larger document. 64 physical glyphs, four backgrounds per frame,
   change-only 6510 speedcode. No Map Scroll, no project mutation. */
function eligible412(self){
 var e=self&&self.editor,g=e&&e.graphic,fs=g&&g.frames,
     l=e&&e.layers&&e.layers.getSelectedLayerObject&&e.layers.getSelectedLayerObject();
 if(!g||!l||!fs||fs.length<2||fs.length>255||g.getGridWidth()<40||
    g.getGridHeight()<25||!l.getScreenMode)return false;
 var mode=String(l.getScreenMode()),ecmMode=mode==='c64ecm',textWithECM=mode==='textmode';
 if(!ecmMode&&!textWithECM)return false;
 // Leave the existing short 40x25/<=10-frame exports alone.
 if(g.getGridWidth()===40&&g.getGridHeight()===25&&fs.length<=10)return false;
 if(!fs.every(function(fr){
  var t=String(fr&&fr.ricoMapScrollV1&&fr.ricoMapScrollV1.type||'').toLowerCase();
  return !t||t==='off'||t==='none';
 }))return false;
 if(textWithECM){
  // LVLLVL's Text Mode editor stores background colour per cell.
  // A native VIC-II standard-text PRG cannot display those colours.
  // Route long static projects requiring them through the ECM encoder.
  // Do not intercept normal standard-text projects with global BG only.
  if(fs.length<11||!l.getCell||!l.getBackgroundColor)return false;
  var needsECM=false;
  for(var fi=0;fi<fs.length&&!needsECM;fi++){
   var win=fs[fi].ricoWindowDimensionV1||{},
       ox=Number(win.x),oy=Number(win.y),ww=Number(win.width),hh=Number(win.height),
       W=g.getGridWidth(),H=g.getGridHeight(),globalBG=Number(l.getBackgroundColor(fi));
   if(Number.isInteger(ww)&&ww>40)ox+=Math.floor((ww-40)/2);
   if(Number.isInteger(hh)&&hh>25)oy+=Math.floor((hh-25)/2);
   if(!Number.isInteger(ox)||ox<0||ox+40>W)ox=0;
   if(!Number.isInteger(oy)||oy<0||oy+25>H)oy=0;
   for(var y=0;y<25&&!needsECM;y++)for(var x=0;x<40;x++){
    var cell=l.getCell({frame:fi,x:ox+x,y:oy+y});
    if(cell&&cell.bc!==null&&cell.bc!==undefined&&Number.isInteger(Number(cell.bc))&&
       Number(cell.bc)>=0&&Number(cell.bc)!==globalBG){needsECM=true;break;}
   }
  }
  return needsECM;
 }
 return true;
}
function collect412(self){
 var e=self.editor,g=e.graphic,fs=g.frames,l=e.layers.getSelectedLayerObject(),
     ts=l.getTileSet(),glyphs=[],glyphTypes=[],out=[],last=null,backgroundRepairs=[];
 if(!ts||!ts.tileData||ts.tileData.length<64||ts.getTileWidth()!=8||ts.getTileHeight()!=8)
   throw Error('ECM: charset C64 8x8 incompleto.');
 if(fs.some(function(f){return (f.charsetBank||1)===2;}))
   throw Error('ECM: BANK2 no admitido en frames fijas.');
 var rec=ts.getDocRecord&&ts.getDocRecord(),group=rec&&rec.data&&rec.data.ricoGroupAnimationsV1||{};
 if(Object.keys(group).some(function(k){return Array.isArray(group[k])&&group[k].some(function(v){return v&&v.type;});}))
   throw Error('ECM: Group Animate activo; se requiere compositor combinado.');
 // The editor's tile IDs (0..255) are NOT the VIC-II's physical
 // ECM charset indices (0..63). Build a lossless bitmap-based relocation
 // table for all visible frames. 93 can be a blank tile equivalent to 0;
 // blindly masking 93 & 63 would instead display the artwork of glyph 29.
 var usedIDs=Object.create(null),idList=[],byBitmap=Object.create(null),
     variantsNeeded=Object.create(null),variantSlots=Object.create(null),
     variantPixels=Object.create(null),slotPixels=new Array(64),
     mapping=new Int16Array(ts.tileData.length),assigned=new Uint8Array(64),
     tilesForSlot=new Int16Array(64),aliased=0,relocated=0,uniqueShapes=0,transformedShapes=0;
 mapping.fill(-1);tilesForSlot.fill(-1);
 function viewport412(fr){
   var win=fr.ricoWindowDimensionV1||{},ox=Number(win.x),oy=Number(win.y),
       ww=Number(win.width),hh=Number(win.height);
   if(Number.isInteger(ww)&&ww>40)ox+=Math.floor((ww-40)/2);
   if(Number.isInteger(hh)&&hh>25)oy+=Math.floor((hh-25)/2);
   if(!Number.isInteger(ox)||ox<0||ox+40>g.getGridWidth())ox=0;
   if(!Number.isInteger(oy)||oy<0||oy+25>g.getGridHeight())oy=0;
   return {x:ox,y:oy};
 }
 for(var scan=0;scan<fs.length;scan++){
   var vp=viewport412(fs[scan]);
   for(var ry=0;ry<25;ry++)for(var rx=0;rx<40;rx++){
     var source=l.getCell({frame:scan,x:vp.x+rx,y:vp.y+ry})||{},
         id=Number(source.t);
     if(!Number.isInteger(id)||id<0||id>=ts.tileData.length)
       throw Error('ECM: índice '+id+' fuera del tileset en frame '+(scan+1)+' X'+(vp.x+rx)+' Y'+(vp.y+ry));
     if(!usedIDs[id]){usedIDs[id]=true;idList.push(id);}
     // LVLLVL stores flips per CELL, not in the shared tile bitmap.
     // ECM hardware has no per-cell mirror bit; allocate a physical glyph
     // for each unique transformed bitmap only when needed.
     var fh=Number(source.fh)||0,fv=Number(source.fv)||0,rz=Number(source.rz)||0;
     if(rz)throw Error('ECM: rotación de celda no soportada en frame '+(scan+1)+
                      ' X'+(vp.x+rx)+' Y'+(vp.y+ry)+'.');
     if(fh||fv){
       var variantKey=id+':'+(fh?1:0)+':'+(fv?1:0);
       variantsNeeded[variantKey]={id:id,fh:!!fh,fv:!!fv};
     }
   }
 }
 idList.sort(function(a,b){return (a<64?0:1)-(b<64?0:1)||a-b;});
 // TEST442: report the full unique bitmap count, not the first overflow.
 var allBaseShapes=new Set();
 for(var audit442=0;audit442<idList.length;audit442++){
   var tile442=ts.tileData[idList[audit442]],px442=tile442&&tile442.data&&tile442.data[0];
   if(!px442||px442.length!==64)throw Error('ECM: glifo '+idList[audit442]+' incompleto.');
   if(tile442.props&&tile442.props.animated&&tile442.props.animated!=='none')
     throw Error('ECM: Character Animate del glifo '+idList[audit442]+' requiere compositor combinado.');
   allBaseShapes.add(px442.map(function(value){return value?1:0;}).join(''));
 }
 if(allBaseShapes.size>64){
   var capacity442=Error('ECM: se usan '+allBaseShapes.size+' dibujos distintos entre las frames; sólo entran 64 en el charset ECM.');
   capacity442.code='RICO_ECM_BASE_GLYPH_CAPACITY';
   capacity442.physicalGlyphs=allBaseShapes.size;
   capacity442.usedEditorIndices=idList.length;
   capacity442.hasTransforms=Object.keys(variantsNeeded).length>0;
   throw capacity442;
 }
 for(var ix=0;ix<idList.length;ix++){
   var sourceID=idList[ix],tile=ts.tileData[sourceID],
       px=tile&&tile.data&&tile.data[0];
   if(!px||px.length!==64)throw Error('ECM: glifo '+sourceID+' incompleto.');
   if(tile.props&&tile.props.animated&&tile.props.animated!=='none')
     throw Error('ECM: Character Animate del glifo '+sourceID+' requiere compositor combinado.');
   var signature=px.map(function(value){return value?1:0;}).join('');
   if(Object.prototype.hasOwnProperty.call(byBitmap,signature)){
     mapping[sourceID]=byBitmap[signature];aliased++;continue;
   }
   if(uniqueShapes>=64)
     throw Error('ECM: se usan '+(uniqueShapes+1)+' dibujos distintos entre las frames; sólo entran 64 en el charset ECM.');
   var slot=sourceID<64&&!assigned[sourceID]?sourceID:-1;
   if(slot<0)for(var candidate=0;candidate<64;candidate++)if(!assigned[candidate]){slot=candidate;break;}
   if(slot<0)throw Error('ECM: no queda espacio físico para el glifo '+sourceID);
   assigned[slot]=1;tilesForSlot[slot]=sourceID;mapping[sourceID]=slot;
   slotPixels[slot]=px;
   byBitmap[signature]=slot;uniqueShapes++;
   if(slot!==sourceID)relocated++;
 }
 // Keep original glyphs in their established slots; put mirrored variants
 // into unused slots. Identical mirrored shapes can share an existing slot.
 Object.keys(variantsNeeded).sort().forEach(function(key){
   var v=variantsNeeded[key],px=ts.tileData[v.id].data[0],transformed=new Array(64);
   for(var row=0;row<8;row++)for(var col=0;col<8;col++){
     var srcX=v.fh?7-col:col,srcY=v.fv?7-row:row;
     transformed[row*8+col]=px[srcY*8+srcX]?1:0;
   }
   var signature=transformed.join(''),slot;
   if(Object.prototype.hasOwnProperty.call(byBitmap,signature)){
     slot=byBitmap[signature];
   }else {
     if(uniqueShapes>=64)
       throw Error('ECM: las formas espejadas necesitan '+(uniqueShapes+1)+
         ' caracteres distintos; máximo 64 por banco, sin borrar detalles.');
     slot=-1;
     for(var phys=0;phys<64;phys++)if(!assigned[phys]){slot=phys;break;}
     if(slot<0)throw Error('ECM: sin posición física para glifo espejado '+v.id);
     assigned[slot]=1;slotPixels[slot]=transformed;
     byBitmap[signature]=slot;uniqueShapes++;transformedShapes++;
   }
   variantSlots[key]=slot;
   variantPixels[key]=transformed;
 });
 for(var i=0;i<64;i++){
   var sourceIndex=tilesForSlot[i]>=0?tilesForSlot[i]:i,
       bitmap=slotPixels[i]||
         (ts.tileData[sourceIndex]&&ts.tileData[sourceIndex].data&&ts.tileData[sourceIndex].data[0]);
   if(!bitmap||bitmap.length!==64)throw Error('ECM: banco de 64 glifos incompleto, posición '+i);
   var filled=0;
   for(var y=0;y<8;y++){
     var byte=0;
     for(var x=0;x<8;x++)if(bitmap[y*8+x]){byte|=128>>x;filled++;}
     glyphs.push(byte);
   }
   glyphTypes.push(filled===0?'empty':filled===64?'solid':'mixed');
 }
 // An existing inverted glyph allows the same two pixel colors to be
 // represented without consuming an ECM background register. Only use
 // bitmaps already assigned to physical charset slots. Nothing is deleted
 // or approximated: the per-pixel audit below must still pass.
 var inverseSlot=new Int16Array(64);inverseSlot.fill(-1);
 for(var islot=0;islot<64;islot++)if(assigned[islot]&&slotPixels[islot]){
   var invSig=slotPixels[islot].map(function(v){return v?0:1;}).join('');
   if(Object.prototype.hasOwnProperty.call(byBitmap,invSig))
     inverseSlot[islot]=byBitmap[invSig];
 }
 for(var f=0;f<fs.length;f++){
  var win=fs[f].ricoWindowDimensionV1||{},ox=Number(win.x),oy=Number(win.y),
      W=g.getGridWidth(),H=g.getGridHeight();
  var vw=Number(win.width),vh=Number(win.height);
  // C64 screen is 40x25: center an oversized editor viewport instead of
  // silently taking its left corner (e.g. 52-wide window -> X+6).
  if(Number.isInteger(vw)&&vw>40)ox+=Math.floor((vw-40)/2);
  if(Number.isInteger(vh)&&vh>25)oy+=Math.floor((vh-25)/2);
  if(!Number.isInteger(ox)||ox<0||ox+40>W)ox=0;
  if(!Number.isInteger(oy)||oy<0||oy+25>H)oy=0;
  var bg=Number(l.getBackgroundColor(f)),border=Number(l.getBorderColor(f)),
      cells=[],need=new Set([bg]);
  if(!Number.isInteger(bg)||bg<0||bg>15||!Number.isInteger(border)||border<0||border>15)
    throw Error('ECM: fondo global inválido en frame '+(f+1));
  for(var row=0;row<25;row++)for(var col=0;col<40;col++){
    var c=l.getCell({x:ox+col,y:oy+row,frame:f})||{},
        id=Number(c.t),fg=Number(c.fc),bc=Number(c.bc);
    if(!Number.isInteger(id)||id<0||id>=mapping.length||mapping[id]<0)
      throw Error('ECM: glifo '+id+' sin remapeo en frame '+(f+1)+' X'+(ox+col)+' Y'+(oy+row));
    var flipH=!!Number(c.fh),flipV=!!Number(c.fv),rotate=Number(c.rz)||0;
    if(rotate)throw Error('ECM: rotación no soportada en frame '+(f+1)+' X'+(ox+col)+' Y'+(oy+row));
    var variantKey=(flipH||flipV)?id+':'+(flipH?1:0)+':'+(flipV?1:0):null;
    var physicalID=variantKey?variantSlots[variantKey]:mapping[id];
    if(!Number.isInteger(physicalID)||physicalID<0||physicalID>63)
      throw Error('ECM: falta glifo físico para la transformación en frame '+(f+1));
    var expectedBitmap=variantKey?variantPixels[variantKey]:ts.tileData[id].data[0];
    if(c.bc===undefined||c.bc===null||bc<0)bc=bg;
    if(!Number.isInteger(bc)||bc<0||bc>15||!Number.isInteger(fg)||fg<0||fg>15)
      throw Error('ECM: color de celda inválido en frame '+(f+1));
    // Only visible pixel colors count: a solid glyph hides its background,
    // and an empty glyph hides its foreground. Both canonicalizations keep
    // EVERY rendered pixel unchanged while preventing redundant RAM writes.
    var kind=glyphTypes[physicalID],sourceFg=fg,sourceBg=bc;
    if(kind==='empty')fg=0;
    if(kind==='solid')bc=bg;
    cells.push([physicalID,fg,bc,sourceFg,sourceBg,expectedBitmap]);need.add(bc);
  }
  if(need.size>4){
    // A document may use five or six visible background values yet still
    // render losslessly with four ECM slots if mixed glyphs have an existing
    // inverse. Choose a palette (always including the global background)
    // and invert only cells whose old background is not in that palette.
    var colorsSet=new Set(need);
    for(var qi=0;qi<cells.length;qi++){
      var srcCell=cells[qi];
      if(glyphTypes[srcCell[0]]==='mixed'&&inverseSlot[srcCell[0]]>=0)
        colorsSet.add(srcCell[1]);
    }
    var possible=Array.from(colorsSet).filter(function(v){return v!==bg;}).sort(function(a,b){return a-b;});
    var best=null,seenColors=Array.from(need).sort(function(a,b){return a-b;});
    for(var ca=0;ca<possible.length;ca++)
    for(var cb=ca+1;cb<possible.length;cb++)
    for(var cc=cb+1;cc<possible.length;cc++){
      var palette=[bg,possible[ca],possible[cb],possible[cc]],
          accepted=new Set(palette),changes=[],valid=true;
      for(var pi=0;pi<cells.length;pi++){
        var c0=cells[pi];
        if(accepted.has(c0[2]))continue;
        if(glyphTypes[c0[0]]==='mixed'&&inverseSlot[c0[0]]>=0&&
           accepted.has(c0[1]))changes.push(pi);
        else{valid=false;break;}
      }
      if(valid&&(!best||changes.length<best.changes.length))
        best={palette:palette,changes:changes};
    }
    if(!best)throw Error('ECM: frame '+(f+1)+' tiene '+need.size+
      ' fondos visibles ('+seenColors.join(',')+
      ') y no hay combinación de cuatro fondos con glifos inversos existentes.');
    best.changes.forEach(function(pos){
      var value=cells[pos],oldForeground=value[1],oldBackground=value[2];
      value[0]=inverseSlot[value[0]];
      value[1]=oldBackground;
      value[2]=oldForeground;
    });
    need=new Set(best.palette);
    backgroundRepairs.push({frame:f+1,originalBackgrounds:seenColors,
      palette:best.palette,adjustedCells:best.changes.length});
  }
  var pal=last?last.slice():[bg];pal[0]=bg;
  Array.from(need).sort(function(a,b){return a-b;}).forEach(function(c){
   if(pal.indexOf(c)>=0)return;
   for(var k=1;k<4;k++)if(k>=pal.length||!need.has(pal[k])||
      pal.indexOf(pal[k])<k){pal[k]=c;return;}
   throw Error('ECM: error de asignación de fondos.');
  });
  while(pal.length<4)pal.push(bg);last=pal;
  var screen=[],colors=[];
  cells.forEach(function(c,position){
    var slot=pal.indexOf(c[2]);
    if(slot<0)throw Error('ECM: falta fondo en frame '+(f+1)+', celda '+position);
    var code=c[0]|(slot<<6);
    screen.push(code);colors.push(c[1]);
    // Pixel-by-pixel proof: the C64 charset, foreground and selected
    // $D021-$D024 slot must reproduce the source cell, not merely its colors.
    var glyph=code&63,bgFromReg=pal[code>>>6];
    for(var row=0;row<8;row++){
      var pixels=glyphs[glyph*8+row];
      for(var col=0;col<8;col++){
        var ink=(pixels&(128>>col))!==0,
            sourceInk=!!c[5][row*8+col],
            expected=sourceInk?c[3]:c[4],
            encoded=ink?c[1]:bgFromReg;
        if(expected!==encoded)
          throw Error('ECM: diferencia real de color en frame '+(f+1)+
            ', celda '+position+', píxel '+col+','+row);
      }
    }
  });
  var dur=Number(fs[f].duration);
  try{if(g.getFrameDuration)dur=Number(g.getFrameDuration(f));}catch(ex){}
  if(!Number.isInteger(dur)||dur<1||dur>65535)throw Error('ECM: duración inválida frame '+(f+1));
  out.push({screen:screen,colors:colors,pal:pal,border:border,dur:dur});
 }
 return {frames:out,charset:glyphs,backgroundRepairs:backgroundRepairs,
  remap:{usedEditorIndices:idList.length,physicalGlyphs:uniqueShapes,aliases:aliased,relocations:relocated,
         flippedVariants:Object.keys(variantsNeeded).length,newFlippedGlyphs:transformedShapes,
         highIndices:idList.filter(function(id){return id>=64;}).map(function(id){return {source:id,target:mapping[id]};})},
  frameViewports:fs.map(function(f){
   var win=f.ricoWindowDimensionV1||{},x=Number(win.x),y=Number(win.y),
       width=Number(win.width),height=Number(win.height);
   if(Number.isInteger(width)&&width>40)x+=Math.floor((width-40)/2);
   if(Number.isInteger(height)&&height>25)y+=Math.floor((height-25)/2);
   return {x:x,y:y};
 })};
}
function build412(p){
 var fs=p.frames,N=fs.length,a=[],bytes=0,writes=0;
 function H(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
 function A(v){return '$'+('0000'+(v&65535).toString(16)).slice(-4);}
 function emit(){for(var k=0;k<arguments.length;k++)a.push(arguments[k]);}
 function table(name,v){emit(name);for(var i=0;i<v.length;i+=16)emit('!byte '+v.slice(i,i+16).map(H).join(','));}
 emit('*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
  '*=$2000',
  'fi=$02','tlo=$03','thi=$04','ready=$05','jump_lo=$08','jump_hi=$09',
  'start',' sei',' lda #$35',' sta $01',' lda #$0b',' sta $d011',
  ' lda #$7f',' sta $dc0d',' sta $dd0d',' lda $dc0d',' lda $dd0d',
  ' lda $dd00',' and #$fc',' ora #$03',' sta $dd00',
  ' lda #$00',' sta $d015',' lda #$08',' sta $d016',
  ' lda #$1e',' sta $d018',' ldx #$00',
  'initial_copy',
  ' lda $4000,x',' sta $0400,x',' lda $4100,x',' sta $0500,x',
  ' lda $4200,x',' sta $0600,x',' lda $4300,x',' sta $0700,x',
  ' lda $4400,x',' sta $d800,x',' lda $4500,x',' sta $d900,x',
  ' lda $4600,x',' sta $da00,x',' lda $4700,x',' sta $db00,x',
  ' inx',' bne initial_copy',
  ' lda #$00',' sta fi',' sta ready',' jsr set_palette',' jsr set_duration',
  ' lda #$fc',' sta $d012',
  ' lda #<irq',' sta $fffe',' lda #>irq',' sta $ffff',
  ' lda #$01',' sta $d019',' sta $d01a',' cli',
  ' lda #$5b',' sta $d011',
  'main',' lda ready',' beq main',
  ' lda #$0b',' sta $d011',' lda #$00',' sta ready',
  ' inc fi',' lda fi',' cmp #'+H(N),' bcc frame_ok',
  ' lda #$00',' sta fi',
  'frame_ok',' jsr change_frame',' jsr set_palette',' jsr set_duration',
  ' lda #$5b',' sta $d011',' jmp main',
  'irq',' pha',' txa',' pha',' tya',' pha',' lda #$01',' sta $d019',
  ' lda ready',' bne irq_exit',' lda tlo',' bne dec_low',
  ' lda thi',' beq irq_fire',' dec thi',
  'dec_low',' dec tlo',' lda tlo',' ora thi',' bne irq_exit',
  'irq_fire',' lda #$01',' sta ready',
  'irq_exit',' pla',' tay',' pla',' tax',' pla',' rti',
  'set_palette',' ldx fi',
  ' lda bg0,x',' sta $d021',' lda bg1,x',' sta $d022',
  ' lda bg2,x',' sta $d023',' lda bg3,x',' sta $d024',
  ' lda borders,x',' sta $d020',' rts',
  'set_duration',' ldx fi',' lda dura_lo,x',' sta tlo',
  ' lda dura_hi,x',' sta thi',' rts',
  'change_frame',' ldx fi',' lda ptrlo,x',' sta jump_lo',
  ' lda ptrhi,x',' sta jump_hi',
  // Emit real 6502 indirect JMP ($0008); assembler encoded the label as JMP $0000.
  ' !byte $6c,$08,$00');
 for(var c=0;c<4;c++)table('bg'+c,fs.map(function(f){return f.pal[c];}));
 table('borders',fs.map(function(f){return f.border;}));
 table('dura_lo',fs.map(function(f){return f.dur&255;}));
 table('dura_hi',fs.map(function(f){return f.dur>>8;}));
 // Build the frame-delta bytecode first to compute absolute addresses.
 // The in-editor assembler does not resolve forward '<delta_0'/'>' inside
 // !byte directives, although those labels can be used in instructions.
 // Emit numeric pointer tables from deterministic 6510 instruction sizes.
 var deltaBlocks=[],deltaPointers=[],pc=0x4800;
 fs.forEach(function(f,i){
   var block=[],length=0;
   [{addr:0x400,old:fs[(i+N-1)%N].screen,now:f.screen},
    {addr:0xd800,old:fs[(i+N-1)%N].colors,now:f.colors}].forEach(function(b){
      var groups=Object.create(null);
      for(var j=0;j<1000;j++)if(b.old[j]!==b.now[j]){
        var key=String(b.now[j]);if(!groups[key])groups[key]=[];
        groups[key].push(b.addr+j);writes++;
      }
      Object.keys(groups).map(Number).sort(function(a,b){return a-b;}).forEach(function(v){
        block.push(' lda #'+H(v));length+=2;
        groups[v].forEach(function(addr){block.push(' sta '+A(addr));length+=3;});
      });
   });
   block.push(' rts');length++;
   deltaPointers.push(pc);
   deltaBlocks.push(block);
   pc+=length;bytes+=length;
 });
 if(pc>=0xc000)throw Error('ECM: RAM insuficiente para '+bytes+' bytes de cambios.');
 table('ptrlo',deltaPointers.map(function(address){return address&255;}));
 table('ptrhi',deltaPointers.map(function(address){return address>>>8;}));
 emit('*=$3800');table('chars',p.charset);
 emit('*=$4000');table('screen0',fs[0].screen.concat(Array(24).fill(0)));
 emit('*=$4400');table('color0',fs[0].colors.concat(Array(24).fill(0)));
 emit('*=$4800');
 deltaBlocks.forEach(function(block,i){
   emit('delta_'+i);
   for(var j=0;j<block.length;j++)emit(block[j]);
 });
 return {asm:a.join('\n')+'\n',patchBytes:bytes,writes:writes,deltaAddresses:deltaPointers};
}
function export412(self,args){
 if(args&&(args.sidData||args.musicData||args.music==='sid'))
  throw Error('ECM: el exportador de frames fijas no puede mezclar SID. No se omite la música silenciosamente.');
 var sidState=window.RICO_TEST207_ORIGINAL_SID&&window.RICO_TEST207_ORIGINAL_SID.getState&&
    window.RICO_TEST207_ORIGINAL_SID.getState();
 if(sidState&&sidState.enabled)
  throw Error('ECM: SID activo; este motor de frames fijas aún no admite música.');
 var p=collect412(self),b=build412(p),asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm)throw Error('ECM: falta el ensamblador del editor.');
 var r=asm.assemble(b.asm,0x0801);
 if(!r||!r.success)throw Error('ECM ASM: '+(r&&r.errors||[]).map(function(e){return e.message||String(e);}).join(' | '));
 if(r.start!==0x0801||r.end>=0xc000)throw Error('ECM: memoria PRG fuera de rango.');
 var m=asm.getMemory();
 // Refuse binaries with the previous broken dispatcher or corrupt delta targets.
 var indirectFound=false;
 for(var probe=0x2000;probe+2<0x3800;probe++){
   if((m[probe]&255)===0x6c&&(m[probe+1]&255)===0x08&&(m[probe+2]&255)===0x00)indirectFound=true;
 }
 if(!indirectFound)throw Error('ECM: falta JMP indirecto 6502 ($0008).');
 for(var k=0;k<b.deltaAddresses.length;k++){
   var target=b.deltaAddresses[k],op=m[target]&255;
   if(target<0x4800||target>=r.end||(op!==0xa9&&op!==0x60))
     throw Error('ECM: delta inválido '+(k+1)+' en $'+target.toString(16));
 }
 for(var i=0;i<512;i++)if((m[0x3800+i]&255)!==p.charset[i])throw Error('ECM: charset incorrecto en byte '+i);
 for(i=0;i<1000;i++)if((m[0x4000+i]&255)!==p.frames[0].screen[i]||
                         (m[0x4400+i]&255)!==p.frames[0].colors[i])throw Error('ECM: datos iniciales corruptos en byte '+i);
 var prg=new Uint8Array(2+r.end-r.start);
 prg[0]=r.start&255;prg[1]=r.start>>8;
 for(i=r.start;i<r.end;i++)prg[2+i-r.start]=m[i]&255;
 self.prg=prg;window.RICO_TEST350_LAST_REPORT={status:'TEST419 AUTO-INVERT ECM PIXEL AUDITED — VICE PENDING',
    frames:p.frames.length,palettes:p.frames.map(function(f){return f.pal;}),
    frameViewports:p.frameViewports,pixelExact:true,ecmGlyphRemap:p.remap,
    backgroundRepairs:p.backgroundRepairs,
    patchBytes:b.patchBytes,writes:b.writes,size:prg.length};
 if(args&&args.download===false)return prg;
 if(typeof window.download!=='function')throw Error('ECM: función de descarga no disponible.');
 window.download(prg,String(args&&args.filename||'RICO_BRUJO').replace(/\.prg$/i,'')+'_ECM419.prg','application/prg');
 return prg;
}

function route350(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,
     layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject(),
     frames=g&&g.frames||[],mode=layer&&layer.getScreenMode&&layer.getScreenMode();
 if(mode!=='c64ecm'&&!(typeof TextModeEditor!=='undefined'&&mode===TextModeEditor.Mode.C64ECM))
  return 'different video mode';
 if(!g||!g.getGridWidth||!g.getGridHeight||g.getGridWidth()!==40||g.getGridHeight()!==25)
  return 'different dimensions';
 if(frames.length<2||frames.length>10)return 'different frame count';
 if(frames.some(function(f){
  var t=String(f&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type||'').toLowerCase();
  return !!(t&&t!=='none'&&t!=='off'&&t!=='disabled'&&t!=='false');
 }))return 'Map Scroll';
 if(frames.some(function(f){return f&&Number(f.charsetBank)===2;}))return 'BANK2';
 if(args&&(args.sidData||args.music==='sid'||args.music==='yes'))return 'SID requested';
 var sid=window.RICO_TEST207_ORIGINAL_SID&&window.RICO_TEST207_ORIGINAL_SID.getState&&
  window.RICO_TEST207_ORIGINAL_SID.getState();
 if(sid&&sid.enabled)return 'SID enabled';
 var ts=layer&&layer.getTileSet&&layer.getTileSet();
 if(!ts||!ts.tileData||ts.getTileWidth&&ts.getTileWidth()!==8||
    ts.getTileHeight&&ts.getTileHeight()!==8)return 'different charset';
 var record=ts.getDocRecord&&ts.getDocRecord(),data=record&&record.data||{},
     gr=data.ricoGroupAnimationsV1||{};
 if((gr.bank1||[]).some(function(x){return x&&x.type;})||
    (gr.bank2||[]).some(function(x){return x&&x.type;}))return 'Group Animate';
 var banks=[ts.tileData,data.ricoCharsetBank2&&data.ricoCharsetBank2.tileData];
 if(banks.some(function(b){return b&&b.some(function(t){
  var anim=t&&t.props&&t.props.animated;
  return anim&&anim!=='none';
 });}))return 'individual animation';
 return null;
}
/* TEST442: preserve James's historical frequency-ranked Extended export
 * for plain Text Mode with explicitly requested Extended. It is lossy.
 * Do not bypass true ECM, transformations, SID or unrelated errors.
 */
// TEST449: diagnose the actual gate; logical BANK1 is 256 glyphs even
// when the editor has a retained/virtual BANK2 tail in its backing array.
function capacityReason449(self,args,error){
 var e=self&&self.editor,g=e&&e.graphic,
     l=e&&e.layers&&e.layers.getSelectedLayerObject&&e.layers.getSelectedLayerObject();
 if(!error||error.code!=='RICO_ECM_BASE_GLYPH_CAPACITY')return 'not a base glyph overflow';
 // TEST450: horizontal/vertical mirrors are losslessly reconstructed by HI-RES.
 if(!args||args.mode!=='extended')return 'export mode '+String(args&&args.mode);
 if(!g||!l)return 'no grid layer';
 if(String(l.getScreenMode())!=='textmode')return 'layer mode '+String(l.getScreenMode());
 if(Number(g.getGridWidth())!==40||Number(g.getGridHeight())!==25)return 'grid '+g.getGridWidth()+'x'+g.getGridHeight();
 if(g.frames.some(function(f){return Number(f.charsetBank||1)!==1;}))return 'BANK2 frame';
 var ts=l.getTileSet&&l.getTileSet();
 if(!ts||!ts.tileData||ts.tileData.length<256||Number(ts.getTileWidth())!==8||Number(ts.getTileHeight())!==8)
  return 'charset storage '+(ts&&ts.tileData&&ts.tileData.length)+' / '+(ts&&ts.getTileWidth&&ts.getTileWidth())+'x'+(ts&&ts.getTileHeight&&ts.getTileHeight());
 if(l.getBlockModeEnabled&&l.getBlockModeEnabled())return 'block mode';
 // collect412 has already rejected animation on every used glyph. An
 // unused animated tile or virtual bank tail cannot affect BANK1 pixels.
 return null;
}
function legacyCapacity442(self,args,error){return capacityReason449(self,args,error)===null;}

ToPRGAdv.prototype.createPRG=function(args){
 if(eligible412(this)){
  try{return export412(this,args||{});}
  catch(e){
    var reason449=capacityReason449(this,args,e);
    if(e&&e.code==='RICO_ECM_BASE_GLYPH_CAPACITY'){
      var ed449=this.editor,l449=ed449.layers.getSelectedLayerObject(),ts449=l449.getTileSet();
      window.RICO_TEST449_GATE={reason:reason449,mode:args&&args.mode,type:args&&args.type,
       layerMode:l449.getScreenMode(),width:ed449.graphic.getGridWidth(),height:ed449.graphic.getGridHeight(),
       backingTiles:ts449.tileData.length,logicalTiles:ts449.getTileCount&&ts449.getTileCount(),
       frames:ed449.graphic.frames.length,glyphs:e.physicalGlyphs,transforms:e.hasTransforms};
      console.info('[TEST449] HI-RES routing',window.RICO_TEST449_GATE);
    }
    if(reason449===null){
      window.RICO_TEST350_LAST_ERROR=null;
      if(window.RICO_TEST443_HIRES_VIDEO){
        try{
          var hires443=window.RICO_TEST443_HIRES_VIDEO.run(this,args);
          if(hires443)return hires443;
          if(!(window.location&&/[?&]legacy442=1(?:&|$)/.test(window.location.search||'')))
            throw Error('HI-RES route declined: '+(window.RICO_TEST443_HIRES_VIDEO.lastReject449||'unsupported configuration'));
        }catch(hiresError443){
          window.RICO_TEST350_LAST_ERROR=String(hiresError443&&hiresError443.message||hiresError443);
          console.error('[TEST443]',hiresError443);
          if(window.alert)window.alert('HI-RES: '+window.RICO_TEST350_LAST_ERROR);
          return false;
        }
      }
      window.RICO_TEST350_LAST_ROUTE='TEST442 LEGACY EXTENDED COMPATIBILITY';
      window.RICO_TEST350_LAST_REPORT={status:'TEST442 — LEGACY EXTENDED FALLBACK; PIXEL EXACTNESS NOT GUARANTEED',
        physicalGlyphs:e.physicalGlyphs,usedEditorIndices:e.usedEditorIndices,hardwareLimit:64,
        pixelExact:false,delegated:true};
      console.warn('[RICO TEST442] '+e.message+' Falling back to the previous Extended exporter with unchanged arguments.');
      return old.apply(this,arguments);
    }
    window.RICO_TEST350_LAST_ERROR=String(e&&e.message||e);
    console.error('[GENERIC ECM 412]',e);
    if(typeof window.alert==='function')window.alert(e&&e.code==='RICO_ECM_BASE_GLYPH_CAPACITY'?
      'TEST449 HI-RES not selected: '+reason449+' ('+e.physicalGlyphs+' glyphs).':
      'ECM: '+window.RICO_TEST350_LAST_ERROR);
    return false;}
 }

 var ed=this.editor,layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject(),
     mode=layer&&layer.getScreenMode&&layer.getScreenMode(),
     fs=ed&&ed.graphic&&ed.graphic.frames||[];
 if(mode!=='c64ecm'&&!(typeof TextModeEditor!=='undefined'&&mode===TextModeEditor.Mode.C64ECM)
    ||fs.length<2)return old.apply(this,arguments);
 var notStatic=route350(this,args||{});
 if(notStatic){
  window.RICO_TEST350_LAST_ROUTE='PREVIOUS EXPORTER: '+notStatic;
  return old.apply(this,arguments);
 }
 try{
  var plan;
  try{plan=collect(this,args||{});}
  catch(unsupported){
   window.RICO_TEST350_LAST_ROUTE='PREVIOUS EXPORTER: static renderer cannot represent configuration';
   console.warn('[TEST350 fallback] No added restrictions:',String(unsupported&&unsupported.message||unsupported));
   return old.apply(this,arguments);
  }
  // Generic optional information only. Never assume frame 9 or a special
  // REMISERIA tile: this code is shared by ALL static ECM frame projects.
  window.RICO_TEST350_CHAR_CHECK={
    frameCount:plan.frames.length,
    perFrameChanges:plan.reports.map(function(f){return {frame:f.frame,chars:f.changedChars,colors:f.changedColors};}),
    rasterChanges:plan.frames[0].events.length
  };
  var asm;
  try{asm=build(plan);}
  catch(unsupportedBuild){
   window.RICO_TEST350_LAST_ROUTE='PREVIOUS EXPORTER: static ASM representation not applicable';
   console.warn('[TEST350 fallback] No added restrictions:',String(unsupportedBuild&&unsupportedBuild.message||unsupportedBuild));
   return old.apply(this,arguments);
  }
  var prg=assemble(asm,plan);
  this.prg=prg;
  window.RICO_TEST350_LAST_REPORT={status:'PRG GENERADO; PENDIENTE DE VICE',frames:plan.reports,
    charsetBytes:512,patchBytes:plan.patchBytes,maxTransitionCycles:plan.maxCycles,
    backgroundFormat:plan.bgInput,bytes:prg.length};
  window.RICO_TEST350_LAST_ERROR=null;
  if(args&&args.download===false)return prg;
  var fn=(args&&args.filename||'REMISERIA').replace(/\.prg$/i,'');
  if(!/_TEST350$/i.test(fn))fn+='_TEST350';
  if(typeof window.download!=='function')throw Error('TEST350: función download no disponible.');
  window.download(prg,fn+'.prg','application/prg');
  return prg;
 }catch(e){
  window.RICO_TEST350_LAST_ERROR=String(e&&e.message||e);
  console.error('[TEST350 EBCM STATIC]',e);
  if(typeof window.alert==='function')window.alert(window.RICO_TEST350_LAST_ERROR);
  return false;
 }
};
window.RICO_TEST350_STATIC_ECM={version:VERSION,collect:collect,build:build,generic412:{candidate:eligible412,collect:collect412,build:build412,legacyCapacity442:legacyCapacity442,capacityReason449:capacityReason449}};
console.log('[RICO TEST350] EBCM static delta-frame exporter installed; Map Scroll engines untouched.');

window.RICO_TEST350_BUILD_ID='TEST350 STATIC EBCM 20261109-A1 FREE ROUTING';
try{
 if(typeof document!=='undefined' && document.body){
  var tag=document.createElement('div');
  tag.id='rico-test350-build-marker';
  tag.textContent='TEST350 · RUTAS LIBRES · V350-A1';
  tag.style.cssText='position:fixed;right:12px;bottom:12px;background:#151515;color:#f0f0f0;border:1px solid #b0b0b0;padding:8px 12px;font:600 12px Arial,sans-serif;z-index:999999;pointer-events:none;opacity:.95;border-radius:4px';
  document.body.appendChild(tag);
 }
}catch(e){console.warn('TEST350 UI marker',e);}
})();