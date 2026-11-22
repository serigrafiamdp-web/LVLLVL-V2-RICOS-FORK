/* TEST408 -- 9-frame variable per-frame ECM palettes; based on TEST406 and TEST206. */
/* TEST408 - Direct C64 ECM export of verified NINE OK-compatible projects.
 * No more indirect ToPRGAdv -> TEST205/TEST206 -> TEST186 hook dependency.
 * Call tested TEST206.collect/pack/build directly, encode per-cell backgrounds
 * into character-code bits 6..7 BEFORE the compact frames are packed, then
 * patch the final assembled code to enable ECM and initialize D021..D024.
 * All actual editor frames, scroll, window, and glyph pixels remain unchanged.
 * Restricted to 2..32 frames, 52x25 Screen, all still except the last horizontal frame,
 * <=64 physical C64 glyphs, no music or group effects, exactly four BG colors.
 */
(function(){
'use strict';
if(window.RICO_TEST408_FLEX_ECM)return;
var engine=window.RICO_TEST206_COMPACT_FRAMES;
var state={version:406,route:'FLEX ECM using TEST206',attempts:0,success:0,
  phase:'READY',last:null,lastError:null};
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
 if(!g||!fs||fs.length!==9||g.getGridWidth()!==52||g.getGridHeight()!==25||!l)return null;
 var mode=l.getScreenMode&&l.getScreenMode();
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
  if(win.height!==25||(win.width!==40&&win.width!==41)||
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
       world=fs[n].ricoScrollAreaV1||{},x0=n===frames.length-1?world.x:ww.x,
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
    !Array.isArray(packed.entries)||packed.entries.length!==2*expected.perFrameSlots.length)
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
  var raw=packed.refs[f].map.bytes;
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
  if(count>60)return null;
  if(count>max)max=count;
  counts.push(count);parts.push(delta);total+=delta.length;
 }
 var origin=0xe000;
 for(var k=0;k<packed.entries.length;k++){
  var entry=packed.entries[k],end=entry.address+entry.bytes.length;
  if(entry.address>=0xe000&&entry.address<0xff00)origin=Math.max(origin,end);
 }
 var required=3*n+total;
 if(origin+required>0xff00)return null;
 var low=[],high=[],payload=[],addr=origin+3*n;
 for(var i=0;i<n;i++){
  var pointer=addr+payload.length;
  low.push(pointer&255);high.push(pointer>>8);
  Array.prototype.push.apply(payload,parts[i]);
 }
 function byteRows(data){
  var lines=[];for(var j=0;j<data.length;j+=16)
   lines.push('!byte '+data.slice(j,j+16).map(hex).join(','));
  return lines.join('\n');
 }
 var str='*=$'+('0000'+origin.toString(16)).slice(-4)+
  '\ncolor405_count\n'+byteRows(counts)+
  '\ncolor405_ptr_lo\n'+byteRows(low)+
  '\ncolor405_ptr_hi\n'+byteRows(high)+
  '\ncolor405_entries\n'+byteRows(payload)+'\n';
 return {colors:str,bytes:required,poolStart:origin,
  maxChanges:max,averageChanges:total/(3*n),width:n,direction:dir};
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
function install(){
 if(typeof ToPRGAdv==='undefined'||!engine||!engine.collect||
   !engine.pack||!engine.build){state.phase='ENGINE UNAVAILABLE';return false;}
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var profile=identify(this,args||{});
  // TEST408 is restricted to 9-frame ECM; native 11-frame TEST402 remains untouched.
  if(!profile){
    var g=this&&this.editor&&this.editor.graphic,
        fs=g&&g.frames||[];
    // A copy of NINE OK may have been switched to an unsupported editor
    // screen mode. Report that explicitly instead of silently exporting
    // another 2-colour PRG from the older routes.
    if(g&&g.getGridWidth&&g.getGridHeight&&
       g.getGridWidth()===52&&g.getGridHeight()===25&&fs.length>=2&&fs.length<=32&&fs.length!==11&&
       fs.slice(0,-1).every(function(f){return !f.ricoMapScrollV1||!f.ricoMapScrollV1.type;})&&
       fs[fs.length-1]&&fs[fs.length-1].ricoMapScrollV1&&
       (fs[fs.length-1].ricoMapScrollV1.type==='right'||fs[fs.length-1].ricoMapScrollV1.type==='left')){
      state.phase='UNSUPPORTED VIDEO MODE';
      state.lastError='This project matches NINE OK layout, but the Grid layer is not C64 Standard or C64 ECM. No monochrome PRG was exported.';
      if(window.alert)window.alert('TEST408 ECM Export: '+state.lastError);
      return false;
    }
    return previous.apply(this,arguments);
  }
  if(sidActive(args)){
   state.phase='UNSUPPORTED SID COMBINATION';
   state.lastError='TEST408: ECM horizontal variable-frame output with SID is not verified; export cancelled instead of using an older monochrome route.';
   if(window.alert)window.alert(state.lastError);
   return false;
  }
  // This project's intention is full colour; ignore the legacy
  // PRG dialog's Standard/Multicolor/Monochrome setting for this exact
  // 4-background-compatible design. No editor mode is changed.
  state.attempts++;state.lastError=null;state.phase='ANALYZING';
  try{
   var p=analyze(profile);
   state.phase='COLLECTING';
   var frames=engine.collect(this);
   state.phase='ENCODING ECM';
   var stats=encodeCollected(profile,p,frames);
   state.phase='PACKING';
   var packed=engine.pack(frames);
   state.phase='BUILDING ECM ASM';
   var asm=patchASM(engine.build({frames:frames,packed:packed}),p.palettes);
   // TEST408 is outside TEST403's export wrapper: apply its identical
   // already-approved Ping Pong scheduler explicitly when requested.
   var pp=window.RICO_TEST403_FRAME_PINGPONG,pingpong406=false;
   if(pp&&pp.request&&pp.patch){
    var spec406=pp.request(args,frames.length);
    if(spec406){
     var ppr=pp.patch(asm,spec406);
     if(ppr.route!=='TEST205/206/402')throw Error('TEST408: Ping Pong scheduler missing.');
     asm=ppr.source;pingpong406=true;
    }
   }
   // Prefer TEST405 incremental scrolling when the sparse Color RAM table
   // fits in safe memory; still export ECM if optimization is not feasible.
   var engine405=window.RICO_TEST405_INCREMENTAL_HORIZONTAL,
       colorPlan406=incrementalPlan406(frames,packed),optimized406=false;
   if(engine405&&engine405.patch&&colorPlan406){
    var result405=engine405.patch(asm,colorPlan406);
    if(result405.applied){asm=result405.source;optimized406=true;}
   }
   state.phase='ASSEMBLING';
   var prg=assemble(asm),audit=auditBinary(prg,p.palettes),dataAudit=auditPacked(prg,packed,stats);
   if(!audit.valid||!dataAudit.valid)
    throw Error('Generated PRG failed VIC-II or packed-frame ECM verification.');
   this.prg=prg;state.success++;state.phase='ASSEMBLED AND VERIFIED';
   state.last={route:state.route,frames:profile.frames.length,ecm:true,pingpong403:pingpong406,incremental405:optimized406,
     palettes:p.palettes,glyphCount:p.glyphs,screen:'52x25',window:'40x25',
     actualCells:stats.encodedCells,remappedCodes:stats.changedCellCodes,
     prgBytes:prg.length,scrollType:profile.frames[profile.frames.length-1].ricoMapScrollV1.type,
     binaryAudit:audit,packedDataAudit:dataAudit,slotCounts:stats.slotCounts,
     filename:'RICO_TEST408_ECM_VARIABLE_PALETTES.prg',
     selectedDialogMode:args&&args.mode||'unspecified'};
   console.info('[RICO TEST408] ECM PRG verified',state.last);
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('The PRG download function is unavailable.');
    window.download(prg,'RICO_TEST408_ECM_VARIABLE_PALETTES.prg','application/prg');
   }
   return prg;
  }catch(e){
   state.phase='FAILED';state.lastError=String(e&&e.message||e);
   console.error('[RICO TEST408] Direct ECM export failed',e);
   if(window.alert)window.alert('TEST408 ECM Export: '+state.lastError);
   // Never silently fall back to monochrome for this design.
   return false;
  }
 };
 state.phase='READY';return true;
}
window.RICO_TEST408_FLEX_ECM={version:406,state:state,incrementalPlan:incrementalPlan406,
 identify:identify,analyze:analyze,encode:encodeCollected,patchASM:patchASM,
 auditBinary:auditBinary,auditPacked:auditPacked,sidActive:sidActive,install:install};
if(!install())console.warn('[RICO TEST408] TEST206 engine unavailable');
})();
