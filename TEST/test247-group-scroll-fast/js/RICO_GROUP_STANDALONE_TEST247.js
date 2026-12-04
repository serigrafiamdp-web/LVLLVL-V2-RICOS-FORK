/* TEST246: export Group Animate without enabling Map Scroll.
 * The original TEST143/164 only accepts UP. This isolated wrapper adds
 * a static 40x25 VIC screen and reuses the same ASM group generator
 * as the combined Map Scroll routes, including four reflected Ping Pong modes.
 * No editor data is changed.
 */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var old=ToPRGAdv.prototype.createPRG;
function hex(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function b16(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function bytes(out,items){
  for(var i=0;i<items.length;i+=16){
    var slice=Array.prototype.slice.call(items,i,i+16);
    out.push('!byte '+slice.map(hex).join(','));
  }
}
function getLayer(ed){return ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();}
function getTS(ed){var layer=getLayer(ed);return layer&&layer.getTileSet&&layer.getTileSet();}
function getCfg(ed,n){
  try{if(window.RICO_TEST79_MAP_SCROLL&&window.RICO_TEST79_MAP_SCROLL.getConfig)return window.RICO_TEST79_MAP_SCROLL.getConfig(ed.graphic,n);}
  catch(e){}
  var f=ed.graphic.frames&&ed.graphic.frames[n];return f&&f.ricoMapScrollV1||{};
}
function getWindow(ed){
  try{if(window.RICO_TEST75_WINDOW_DIMENSION&&window.RICO_TEST75_WINDOW_DIMENSION.getConfig)return window.RICO_TEST75_WINDOW_DIMENSION.getConfig(ed.graphic,0);}
  catch(e){}
  return ed.graphic.frames[0].ricoWindowDimensionV1||{x:0,y:0,width:40,height:25};
}
function groupsFrom(ts){
  var rec=ts.getDocRecord&&ts.getDocRecord(),store=rec&&rec.data||{};
  var cfg=store.ricoGroupAnimationsV1||{},result=[];
  [1,2].forEach(function(bank){(cfg['bank'+bank]||[]).forEach(function(g){
    if(g&&g.type)result.push({bank:bank,g:g});
  });});
  return {groups:result,store:store,config:cfg};
}
function isStandalone(self){
  var ed=self&&self.editor;if(!ed||!ed.graphic||!ed.graphic.frames)return false;
  var ts=getTS(ed);if(!ts)return false;
  var active=groupsFrom(ts).groups;
  if(!active.length)return false;
  if(!active.some(function(x){return /^(pingpong-left|pingpong-right|pingpong-up|pingpong-down|ondas-left|ondas-right|ondas-up|ondas-down|left|right|up|down)$/.test(x.g.type);}))return false;
  for(var n=0;n<ed.graphic.frames.length;n++){var c=getCfg(ed,n);if(c&&c.type)return false;}
  return true;
}
function glyphs(tiles){
  var out=new Uint8Array(2048);
  for(var i=0;i<256;i++){
    var pixels=tiles&&tiles[i]&&tiles[i].data&&tiles[i].data[0];
    if(!pixels)continue;
    for(var y=0;y<8;y++){
      var n=0;for(var x=0;x<8;x++)if(pixels[y*8+x])n|=128>>x;
      out[i*8+y]=n;
    }
  }
  return out;
}
// TEST455: export-only allocation for repeated visual references.
// Never modify the editor's group records, tile data or map cells.
function prepare455(ed,layer,ts,state,activeBank){
  if(state.groups.length!==1)return null;
  var entry=state.groups[0],g=entry.g,counts=new Map();
  if(!Array.isArray(g.cells))return null;
  g.cells.forEach(function(c){var id=Number(c.tile);counts.set(id,(counts.get(id)||0)+1);});
  if(!Array.from(counts.values()).some(function(n){return n>1;}))return null;
  function fail(msg){throw new Error('TEST455: '+msg);}
  if(entry.bank!==1||activeBank!==1||! /^(textmode|c64standard)$/.test(layer.getScreenMode())||! /^(left|right|up|down)$/.test(g.type))
    fail('Duplicate references: first test supports BANK 1 / Standard Text Mode / circular Group Scroll only.');
  var w=Number(g.widthTiles),h=Number(g.heightTiles),gridW=Number(ed.graphic.getGridWidth()),gridH=Number(ed.graphic.getGridHeight());
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||h>32||w*h>256||g.cells.length!==w*h)fail('Invalid or incomplete group rectangle.');
  if(!Number.isInteger(gridW)||!Number.isInteger(gridH)||gridW<1||gridH<1)fail('Invalid map dimensions.');
  var matrix=Array.from({length:h},function(){return Array(w).fill(null);});
  g.cells.forEach(function(c){var x=Number(c.x),y=Number(c.y),id=Number(c.tile);
    if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(id)||x<0||x>=w||y<0||y>=h||id<0||id>255||matrix[y][x]!==null)fail('Invalid group cell.');
    matrix[y][x]={x:x,y:y,id:id,key:y*w+x};
  });
  var occupied=new Set([0,32,160,255]); // conservative reserved standard codes
  // All frames, all grid layers, both banks (conservative even if another tileset is used).
  var layers=ed.layers.getLayers&&ed.layers.getLayers();
  if(!Array.isArray(layers))fail('Cannot enumerate project layers safely.');
  var foundSelected=false,gridCount=0,scanCount=0;
  layers.forEach(function(meta){
    var l=ed.layers.getLayerObject(meta.layerId);
    if(!l)fail('Cannot inspect a project layer.');
    if(l.getType&&l.getType()!=='grid')return;
    if(typeof l.getCell!=='function'||typeof l.getGridWidth!=='function'||typeof l.getGridHeight!=='function')fail('Cannot scan a grid layer.');
    gridCount++;if(l===layer)foundSelected=true;
    var lw=l.getGridWidth(),lh=l.getGridHeight();
    if(!Number.isInteger(lw)||!Number.isInteger(lh)||lw<1||lh<1)fail('Invalid layer dimensions.');
    for(var f=0;f<ed.graphic.frames.length;f++)for(var y=0;y<lh;y++)for(var x=0;x<lw;x++){
      var c=l.getCell({x:x,y:y,frame:f});
      if(!c||!Number.isInteger(c.t))fail('Cannot read all map cells safely.');
      if(c.t>=0&&c.t<256)occupied.add(c.t);
      else if(c.t>=256)fail('Multi-bank screen codes not supported in this test.');
      scanCount++;
    }
  });
  if(!foundSelected)fail('Selected grid layer not found.');
  // Existing standalone engine exports one grid and one frame; do not silently flatten layers.
  if(gridCount!==1)fail('Duplicate-reference test supports one grid layer only.');
  counts.forEach(function(n,id){occupied.add(id);});
  var bank2=state.store.ricoCharsetBank2&&state.store.ricoCharsetBank2.tileData;
  [ts.tileData,bank2].forEach(function(tiles){if(tiles)tiles.forEach(function(t,id){
    if(t&&(t.props&&t.props.animated||t.data&&t.data.length>1))occupied.add(id);
  });});
  [1,2].forEach(function(b){(state.config['bank'+b]||[]).forEach(function(other){(other.cells||[]).forEach(function(c){occupied.add(Number(c.tile));});});});
  var tiles=ts.tileData.slice(),copies=new Map(),allocations=[];
  if(tiles.length<256)fail('Incomplete charset.');
  function blank(id){var p=tiles[id]&&tiles[id].data&&tiles[id].data[0];return !!p&&p.length===64&&!p.some(Boolean);}
  var protect=state.config.animateEmptyCharacters!==true;
  // Allocate *every* occurrence of a repeated code. Its original is kept for unrelated map cells.
  g.cells.forEach(function(c){var id=Number(c.tile);if(counts.get(id)<2)return;
    var pixels=tiles[id]&&tiles[id].data&&tiles[id].data[0];if(!pixels||pixels.length!==64)fail('Missing original glyph '+id+'.');
    var free=-1;for(var n=254;n>=1;n--)if(!occupied.has(n)){free=n;break;}
    if(free<0)fail('Not enough unused character codes in the complete project.');
    occupied.add(free);tiles[free]=JSON.parse(JSON.stringify(tiles[id]));
    copies.set(Number(c.y)*w+Number(c.x),free);
    allocations.push({source:id,copy:free,x:Number(c.x),y:Number(c.y)});
  });
  var screen=Array.from({length:gridH},function(_,y){return Array.from({length:gridW},function(_,x){
    var c=layer.getCell({x:x,y:y,frame:0});return c.t;
  });});
  var assigned=new Map(),evidence=new Map();
  function claim(at,slot){
    if(!copies.has(slot.key))return;
    // Protected blank tiles are intentionally not animated. Preserve their original screen code.
    if(protect&&blank(slot.id))return;
    var code=copies.get(slot.key);
    if(assigned.has(at)&&assigned.get(at)!==code)fail('Ambiguous repeated character at map x='+at%gridW+', y='+Math.floor(at/gridW)+'.');
    assigned.set(at,code);evidence.set(slot.id,(evidence.get(slot.id)||0)+1);
  }
  // Match contextual strips or full rectangles. Mirrored arrangement is supported by reversing
  // the scan, not by changing any glyph pixels. Require at least one unique code as an anchor.
  function scan(pattern){
    if(!pattern.some(function(p){return counts.get(p.id)===1;})||!pattern.some(function(p){return copies.has(p.key);}))return;
    var minX=Math.min.apply(null,pattern.map(function(p){return p.x;})),maxX=Math.max.apply(null,pattern.map(function(p){return p.x;}));
    var minY=Math.min.apply(null,pattern.map(function(p){return p.y;})),maxY=Math.max.apply(null,pattern.map(function(p){return p.y;}));
    [1,-1].forEach(function(dx){[1,-1].forEach(function(dy){
      if(maxX===minX&&dx<0||maxY===minY&&dy<0)return;
      var offsets=pattern.map(function(p){return {slot:p,x:dx===1?p.x-minX:maxX-p.x,y:dy===1?p.y-minY:maxY-p.y};});
      for(var y=0;y+maxY-minY<gridH;y++)for(var x=0;x+maxX-minX<gridW;x++){
        if(offsets.every(function(o){return screen[y+o.y][x+o.x]===o.slot.id;}))offsets.forEach(function(o){claim((y+o.y)*gridW+x+o.x,o.slot);});
      }
    });});
  }
  scan([].concat.apply([],matrix));
  function trim(line){
    // Only trim edge blanks if the existing Group Animate protection is ON.
    if(protect){while(line.length&&blank(line[0].id))line.shift();while(line.length&&blank(line[line.length-1].id))line.pop();}
    return line;
  }
  matrix.forEach(function(r){scan(trim(r.slice()));});
  for(var x=0;x<w;x++)scan(trim(matrix.map(function(r){return r[x];})));
  var unmatched={};
  for(var y=0;y<gridH;y++)for(var x=0;x<gridW;x++){
    var id=screen[y][x];if(counts.get(id)>1&&!(protect&&blank(id))&&!assigned.has(y*gridW+x))unmatched[id]=(unmatched[id]||0)+1;
  }
  Object.keys(unmatched).forEach(function(id){if(!evidence.has(Number(id)))fail('No unambiguous pattern found for repeated code '+id+'.');});
  var cloned=Object.assign({},g,{cells:g.cells.map(function(c){var key=Number(c.y)*w+Number(c.x);return Object.assign({},c,{tile:copies.has(key)?copies.get(key):Number(c.tile)});})});
  var nextState=Object.assign({},state,{groups:[{bank:entry.bank,g:cloned}]});
  var plan={mode:'TEST455-EXPORT-ONLY',allocations:allocations,scannedCells:scanCount,remappedCells:assigned.size,unmatchedUnchanged:unmatched};
  window.RICO_TEST455_LAST_PLAN=plan;
  console.log('[TEST455]',plan);
  return {state:nextState,tiles:tiles,assigned:assigned,gridW:gridW,plan:plan};
}

function readGroup(ts,holder,overrideTiles){
  var groups=holder.groups,store=holder.store;
  if(groups.length!==1)throw new Error('TEST246: hay '+groups.length+' grupos activos. Este exportador independiente aún no planifica varios grupos simultáneos.');
  var bank=groups[0].bank,g=groups[0].g;
  // ONDAS keeps the byte-for-byte prior Ping Pong group engine.
  if(/^ondas-/.test(g.type))g=Object.assign({},g,{type:g.type.replace(/^ondas-/,'pingpong-')});
  if(!/^(left|right|up|down|pingpong-left|pingpong-right|pingpong-up|pingpong-down)$/.test(g.type))
    throw new Error('TEST246: efecto de grupo '+g.type+' pendiente en exportación independiente.');
  var w=Number(g.widthTiles),h=Number(g.heightTiles),ticks=Number(g.ticksPerFrame);
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||h>32||w*h>256)
    throw new Error('TEST246: dimensiones de grupo no representables en 256 caracteres.');
  if(!Number.isInteger(ticks)||ticks<1||ticks>255)throw new Error('TEST246: ticks fuera del rango 1..255.');
  var rawPixels=g.pixelsPerTick;
  var standard=/^(up|down|pingpong-up|pingpong-down)$/.test(g.type);
  var pixels=(rawPixels===null||rawPixels===undefined)?(standard?((w===2&&h===8&&ticks===1)?1:2):4):Number(rawPixels);
  if(!Number.isInteger(pixels)||pixels<1||pixels>8)throw new Error('TEST246: píxeles por tick fuera del rango 1..8.');
  var bank1=overrideTiles||ts.tileData,bank2=store.ricoCharsetBank2&&store.ricoCharsetBank2.tileData;
  var tiles=bank===1?bank1:bank2;
  if(!tiles||tiles.length<256)throw new Error('TEST246: falta BANK '+bank+'.');
  var cells=Array.from({length:w},function(){return Array(h).fill(-1);});
  var seen={},ids={};
  if(!Array.isArray(g.cells)||g.cells.length!==w*h)throw new Error('TEST246: selección de grupo incompleta.');
  g.cells.forEach(function(c){
    var x=Number(c.x),y=Number(c.y),id=Number(c.tile);
    if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(id)||x<0||y<0||x>=w||y>=h||id<0||id>255||seen[id]||cells[x][y]!==-1)
      throw new Error('TEST246: grupo con índice repetido o geometría inválida.');
    cells[x][y]=id;ids[id]=true;seen[id]=true;
  });
  if(cells.some(function(col){return col.indexOf(-1)>=0;}))throw new Error('TEST246: grupo con huecos.');
  var protectedVals=[],addresses=[],cols=[],protect=holder.config.animateEmptyCharacters!==true;
  for(var cx=0;cx<w;cx++){
    var column=[];
    for(var cy=0;cy<h;cy++){
      var id=cells[cx][cy],bitmap=tiles[id]&&tiles[id].data&&tiles[id].data[0];
      if(!bitmap||bitmap.length!==64)throw new Error('TEST246: falta bitmap del tile '+id);
      var blank=!bitmap.some(function(n){return !!n;});
      addresses.push((bank===2?0x3800:0x3000)+id*8);
      protectedVals.push(protect&&blank?1:0);
      for(var yy=0;yy<8;yy++){
        var byte=0;
        for(var xx=0;xx<8;xx++)if(bitmap[yy*8+xx])byte|=128>>xx;
        column.push(byte);
      }
    }
    cols.push(column.concat(column));
  }
  return {bank:bank,w:w,h:h,ticks:ticks,pixels:pixels,type:g.type,cells:cells,tiles:tiles,columns:cols,addresses:addresses,protection:protectedVals,codes:ids};
}
function build(self){
  var ed=self.editor,graphic=ed.graphic,frames=graphic.frames,layer=getLayer(ed),ts=getTS(ed);
  if(frames.length!==1)throw new Error('TEST246: para exportar el grupo sin Map Scroll, todavía falta integrar la transición entre varios frames.');
  if(ts.getTileWidth()!==8||ts.getTileHeight()!==8)throw new Error('TEST246: Charset C64 requiere caracteres de 8x8.');
  var state=groupsFrom(ts),windowCfg=getWindow(ed);
  window.RICO_TEST455_LAST_PLAN=null;
  var activeBank=Number(frames[0].charsetBank)===2?2:1;
  var prepared=prepare455(ed,layer,ts,state,activeBank);
  if(prepared)state=prepared.state;
  var group=readGroup(ts,state,prepared&&prepared.tiles);
  var perfect=/^pingpong-/.test(state.groups[0].g.type);
  var sw=Number(graphic.getGridWidth()),sh=Number(graphic.getGridHeight());
  var wx=Number(windowCfg.x)||0,wy=Number(windowCfg.y)||0;
  if(sw===40&&sh===25){wx=0;wy=0;}
  if(wx<0||wy<0||wx+40>sw||wy+25>sh)throw new Error('TEST246: la ventana de exportación 40x25 debe estar dentro del Screen original.');
  var rawBank2=state.store.ricoCharsetBank2&&state.store.ricoCharsetBank2.tileData;
  var bank1=glyphs(prepared?prepared.tiles:ts.tileData),bank2=rawBank2?glyphs(rawBank2):bank1;
  if(perfect){var base=activeBank===2?bank2:bank1;bank1=new Uint8Array(base);bank2=new Uint8Array(base);}
  var map=[],colors=[];
  for(var y=0;y<25;y++)for(var x=0;x<40;x++){
    var cell=layer.getCell({x:wx+x,y:wy+y,frame:0})||{};
    var key=(wy+y)*(prepared?prepared.gridW:sw)+wx+x;
    map.push(prepared&&prepared.assigned.has(key)?prepared.assigned.get(key):(Number(cell.t)||0)&255);
    colors.push((Number(cell.fc)||0)&15);
  }
  var bg=Number(layer.getBackgroundColor(0))&15,border=Number(layer.getBorderColor(0))&15;
  var originalGroupType=state.groups[0].g.type;
  var scroll247=/^(left|right|up|down)$/.test(originalGroupType);
  var pp247=/^pingpong-(left|right|up|down)$/.test(originalGroupType)&&group.pixels!==8;
  if((scroll247||pp247)&&window.RICO_TEST247_SCROLL_REMAP){
    var next=window.RICO_TEST247_SCROLL_REMAP.compile({
      group:group,map:map,colors:colors,bg:bg,border:border,
      bank1:bank1,bank2:bank2,activeBank:activeBank
    });
    if(next&&next.source){
      window.RICO_TEST247_LAST_PLAN={mode:'TEST247-FAST-SCROLL',speed:next.speed,
        direction:next.direction,positions:next.positions,phases:next.phaseCount,
        banks:next.vicBanks,fonts:next.variantCount,cycles:next.estimatedCyclesPerPhase};
      console.log('[TEST247 SCROLL REMAP]',window.RICO_TEST247_LAST_PLAN);
      return next.source;
    }
    window.RICO_TEST247_LAST_PLAN={mode:'TEST247-FALLBACK',speed:group.pixels,
      direction:originalGroupType,reason:next&&next.reason||'Sin datos de remapeo'};
    console.warn('[TEST247 FALLBACK]',window.RICO_TEST247_LAST_PLAN);
  }
  if(prepared)throw new Error('TEST455: fast scroll remap unavailable; export stopped to protect the project. '+(window.RICO_TEST247_LAST_PLAN&&window.RICO_TEST247_LAST_PLAN.reason||''));
  // TEST246 screen remap: prefer the four pre-shifted fonts and change only
  // screen references; no per-tick glyph-buffer copy for eligible groups.
  if(perfect&&group.pixels===8&&window.RICO_TEST246_SCREEN_REMAP){
    var remapped=window.RICO_TEST246_SCREEN_REMAP.compile({
      group:group,map:map,colors:colors,bg:bg,border:border,
      bank1:bank1,bank2:bank2,activeBank:activeBank
    });
    if(remapped&&remapped.source){
      window.RICO_TEST246_LAST_PLAN={mode:remapped.reason,positions:remapped.positions,
        phases:remapped.phaseCount,cycles:remapped.estimatedCyclesPerFrame,
        fonts:4,blank:remapped.blankCode};
      console.log('[TEST246 SCREEN-REMAP]',window.RICO_TEST246_LAST_PLAN);
      return remapped.source;
    }
    window.RICO_TEST246_LAST_PLAN={mode:'fallback TEST245',reason:remapped&&remapped.reason||'Sin fuente'};
    console.warn('[TEST246]',window.RICO_TEST246_LAST_PLAN);
  }
  var out=[
    '; TEST240 standalone Group Animate, no Map Scroll required',
    '*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
    '*=$2000',
    'start',' sei',' lda #$35',' sta $01',' lda #$7f',' sta $dc0d',' sta $dd0d',
    ' lda $dc0d',' lda $dd0d',
    ' lda $dd00',' and #$fc',' ora #$03',' sta $dd00',
    ' lda #$00',' sta $d015',' lda #$1b',' sta $d011',' lda #$08',' sta $d016',
    ' lda #'+hex(activeBank===2?0x1e:0x1c),' sta $d018',
    ' lda #'+hex(bg),' sta $d021',
    ' lda #'+hex(border),' sta $d020',
    ' ldx #$00','draw240',
    ' lda $4000,x',' sta $0400,x',
    ' lda $4100,x',' sta $0500,x',
    ' lda $4200,x',' sta $0600,x',
    ' lda $4300,x',' sta $0700,x',
    ' lda $4400,x',' sta $d800,x',
    ' lda $4500,x',' sta $d900,x',
    ' lda $4600,x',' sta $da00,x',
    ' lda $4700,x',' sta $db00,x',
    ' inx',' bne draw240',
    ' lda #$01',' sta $d01a',' lda #$fa',' sta $d012',
    ' lda #<irq240',' sta $fffe',' lda #>irq240',' sta $ffff',
    ' cli',
    'main240',' lda group182_pending',' beq main240',
    ' jsr group182_step',' jmp main240',
    'irq240',' pha',' txa',' pha',' tya',' pha',
    ' lda #$01',' sta $d019',
    ' jsr group182_irq_tick',
    ' pla',' tay',' pla',' tax',' pla',' rti',
    '*=$3000','charset_bank1'
  ];
  // TEST246: atomic charset flip on raster IRQ. Stage complete groups off-screen.
  if(perfect){
    var start=out.indexOf('main240'),end=out.indexOf('*=$3000');
    if(start<0||end<start)throw new Error('TEST246: no se encontraron etiquetas base del reproductor.');
    var stageBank=activeBank===1?2:1;
    var initXor=group.bank===stageBank?0:8;
    out.splice(start,end-start,
      'main240',' lda group240_swap_request',' bne main240',
      ' lda group182_pending',' beq main240',
      ' jsr group182_step',
      ' lda group182_active',' bne main240',
      ' lda #$01',' sta group240_swap_request',' jmp main240',
      'irq240',' pha',' txa',' pha',' tya',' pha',
      ' lda #$01',' sta $d019',
      ' lda group240_swap_request',' beq group240_no_flip',
      ' lda group240_front',' eor #$02',' sta group240_front',' sta $d018',
      ' lda group240_target_xor',' eor #$08',' sta group240_target_xor',
      ' lda #$00',' sta group240_swap_request',
      'group240_no_flip',' jsr group182_irq_tick',
      ' lda group182_pending',' cmp #$01',' bcc group240_pending_capped',
      ' lda #$01',' sta group182_pending',
      'group240_pending_capped',
      ' pla',' tay',' pla',' tax',' pla',' rti',
      'group240_front','!byte '+hex(activeBank===2?0x1e:0x1c),
      'group240_target_xor','!byte '+hex(initXor),
      'group240_swap_request','!byte $00'
    );
  }
  bytes(out,bank1);
  out.push('*=$3800','charset_bank2');bytes(out,bank2);
  out.push('*=$4000','screen240');bytes(out,map);
  out.push('*=$4400','color240');bytes(out,colors);
  if(!window.RICO_TEST186_HORIZONTAL||typeof window.RICO_TEST186_HORIZONTAL.groupASM!=='function')
    throw new Error('TEST246: groupASM no disponible.');
  var demo245=perfect&&group.pixels===8&&window.RICO_TEST245_DEMO_SPEED
    ?window.RICO_TEST245_DEMO_SPEED.compile(group):null;
  var accelerated245=!!(demo245&&demo245.source);
  var groupASM=accelerated245?demo245.source:
    window.RICO_TEST186_HORIZONTAL.groupASM(group,bank1,bank2);
  if(accelerated245){
    console.log('[TEST245 DEMOSCENE SPEEDCODE]',
      demo245.phaseFrames+' frames',demo245.frameCacheBytes+' cache bytes',
      '~'+demo245.estimatedCopyCycles+' CPU cycles per phase');
  }else if(demo245)console.log('[TEST245 FALLBACK]',demo245.reason,
    'Using proven TEST244 ASM.');
  if(!accelerated245&&perfect&&group.pixels===8&&window.RICO_TEST243_FAST8){
    var fast=window.RICO_TEST243_FAST8.transform(groupASM,group);
    groupASM=fast.source;
    if(window.RICO_TEST244_SPEED){
      var optimized=window.RICO_TEST244_SPEED.transform(groupASM,group);
      groupASM=optimized.source;
      console.log('[TEST244 PING PONG ASM]',fast.mode,'=>',optimized.mode,'glyphs',fast.glyphs||0);
    }else throw new Error('TEST246: rutina ASM de optimización no cargada.');

  }
  if(perfect&&!accelerated245){
    // Only change the destination address on legacy TEST244 path.
    var rewritten=0;
    groupASM=groupASM.replace(/( lda group182_dest_his,[xy]\n)( sta group182_dest_hi)/g,function(_,load,store){rewritten++;return load+' eor group240_target_xor\n'+store;});
    if(rewritten!==1)throw new Error('TEST246: no se pudo aislar escritura del charset de grupo.');
  }
  out.push(groupASM);
  return out.join('\n')+'\n';
}
function assemble(self,source){
  var as=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
  if(!as)throw new Error('TEST246: ensamblador no disponible');
  var result=as.assemble(source,0x0801);
  if(!result||!result.success)throw new Error('TEST240 ASM: '+((result&&result.errors)||[]).map(function(e){return e.message||String(e);}).join(' | '));
  var mem=as.getMemory(),prg=new Uint8Array(2+result.end-result.start);
  prg[0]=result.start&255;prg[1]=(result.start>>8)&255;
  for(var addr=result.start;addr<result.end;addr++)prg[addr-result.start+2]=mem[addr]&255;
  return prg;
}
function announce246(plan){
  if(typeof document==='undefined'||!plan)return;
  var node=document.getElementById('rico246ExportEngineStatus');
  if(!node){
    node=document.createElement('div');
    node.id='rico246ExportEngineStatus';
    node.style.cssText='position:fixed;right:12px;bottom:12px;z-index:99999;max-width:410px;padding:8px 12px;background:#171b23;color:white;border:1px solid #65758e;border-radius:6px;font:12px Arial,sans-serif;box-shadow:0 2px 12px #0007;';
    document.body.appendChild(node);
  }
  if(plan.mode==='TEST247-FAST-SCROLL'){
    node.textContent='TEST247 SCROLL FAST ACTIVO — '+plan.direction+' '+plan.speed+
      'px | '+plan.positions+' celdas | '+plan.phases+' fases | '+plan.banks+' bancos VIC.';
  }else if(plan.mode==='TEST247-FALLBACK'){
    node.textContent='TEST247 FALLBACK — '+plan.direction+' '+plan.speed+'px: '+plan.reason;
  }else if(plan.mode==='screen-remap-4-fonts'){
    node.textContent='TEST246 REMAP ACTIVO — '+plan.positions+' celdas; '+plan.phases+' fases; ~'+plan.cycles+' ciclos estimados/fase.';
  }else{
    node.textContent='TEST246 FALLBACK (sin remapeo) — '+(plan.reason||'No se seleccionó Speedcode.');
  }
}
ToPRGAdv.prototype.createPRG=function(args){
  if(!isStandalone(this))return old.apply(this,arguments);
  try{
    args=args||{};
    window.RICO_TEST246_LAST_PLAN=null;
    window.RICO_TEST247_LAST_PLAN=null;
    var src=build(this),prg=assemble(this,src);this.prg=prg;
    announce246(window.RICO_TEST247_LAST_PLAN||window.RICO_TEST246_LAST_PLAN);
    if(args.download===false)return prg;
    var plan=window.RICO_TEST247_LAST_PLAN||window.RICO_TEST246_LAST_PLAN;
    var defaultName=plan&&plan.mode==='TEST247-FAST-SCROLL'
      ?'RICO_TEST247_'+plan.direction.replace(/[^a-z-]/g,'')+'_'+plan.speed+'PX.prg'
      :plan&&plan.mode==='screen-remap-4-fonts'?'RICO_TEST246_REMAP_8PX.prg'
      :'RICO_TEST247_FALLBACK.prg';
    var filename=args.filename||defaultName;
    if(!/\.prg$/i.test(filename))filename+='.prg';
    if(typeof window.download!=='function')throw new Error('TEST246: download() no disponible.');
    window.download(prg,filename,'application/prg');return prg;
  }catch(e){
    window.RICO_TEST247_LAST_ERROR=e.message;
    console.error('[RICO TEST246 STANDALONE]',e);
    if(typeof window.alert==='function')window.alert('RICO TEST246: '+e.message);
    return false;
  }
};
window.RICO_TEST247_STANDALONE={build:build,readGroup:readGroup,isStandalone:isStandalone,prepare455:prepare455};
console.log('[RICO TEST455] Group-only engine with export-only duplicate reference allocation loaded');
})();