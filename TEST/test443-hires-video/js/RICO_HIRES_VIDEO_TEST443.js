/* TEST443: experimental lossless PETSCII -> VIC-II HI-RES bitmap video.
 * Independent 6510 player, no ECM, no editor mutation, no assembler dependency.
 * Bank 3: screen $c000, eight glyph planes $c400-$cbff, bitmap $e000-$ff3f.
 * Stream $1000-$bfff. Single-buffer delta rendering; PAL/NTSC timing experimental.
 */
(function(){
'use strict';
if(window.RICO_TEST443_HIRES_VIDEO)return;
var MAX=0xb000;
function bytes(tile){
 var p=tile&&tile.data&&tile.data[0],r=[];
 if(!p||p.length!==64)throw Error('HI-RES: invalid glyph');
 for(var y=0;y<8;y++){var b=0;for(var x=0;x<8;x++)if(p[y*8+x])b|=128>>x;r.push(b);}
 return r;
}
function reject449(reason){
 window.RICO_TEST443_HIRES_VIDEO.lastReject449=reason;
 return null;
}
function collect(self,args){
 window.RICO_TEST443_HIRES_VIDEO.lastReject449=null;
 var ed=self.editor,g=ed.graphic,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),fs=g.frames;
 if(!args||args.mode!=='extended'||(args.type&&args.type!=='prg')||args.layers==='merge')
  return reject449('export options: '+JSON.stringify({mode:args&&args.mode,type:args&&args.type,layers:args&&args.layers}));
 if(args.sidData||args.musicData||args.music==='sid'||args.music==='yes'||
    (args.keyTriggers&&args.keyTriggers.length)||(args.instrTriggers&&args.instrTriggers.length))
  return reject449('SID/music data or triggers requested');
 if(String(l.getScreenMode())!=='textmode'||Number(g.getGridWidth())!==40||Number(g.getGridHeight())!==25)
  return reject449('layer mode or dimensions');
 if(!ts.tileData||ts.tileData.length<256||Number(ts.getTileWidth())!==8||Number(ts.getTileHeight())!==8)
  return reject449('incomplete BANK1 charset');
 if(l.getBlockModeEnabled&&l.getBlockModeEnabled())return reject449('block mode');
 if(l.getColorPerMode&&l.getColorPerMode()!=='cell')return reject449('color mode '+l.getColorPerMode());
 var cp=l.getColorPalette&&l.getColorPalette();if(cp&&cp.getColorCount&&Number(cp.getColorCount())!==16)return reject449('palette size '+cp.getColorCount());
 var from=0,to=fs.length-1;
 if(args.entries){
  var es=args.entries,a=es[0],b=es[1];
  if(es.length!==2||!a||!b||a.type!=='frameRange'||b.type!=='frameJump'||Number(b.jumpTo)!==1)return reject449('unsupported frame schedule');
  from=Number(a.from)-1;to=Number(a.to)-1;
 }
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to>=fs.length||from>=to)return reject449('invalid frame range '+(from+1)+'–'+(to+1));
 var glyphs=ts.tileData.slice(0,256).map(bytes),lookup=Object.create(null),planes=new Uint8Array(2048);
 for(var i=255;i>=0;i--)lookup[glyphs[i].join(',')]=i;
 for(i=0;i<256;i++)for(var j=0;j<8;j++)planes[j*256+i]=glyphs[i][j];
 // TEST450: retain the original dictionary for untransformed exports.
 var mirrorCount450=0,mirrorIDs450=new Set();
 for(var scan450=from;scan450<=to;scan450++)for(var cell450=0;cell450<1000;cell450++){
  var sc450=l.getCell({frame:scan450,x:cell450%40,y:Math.floor(cell450/40)});
  if(sc450&&(Number(sc450.fh)||Number(sc450.fv))){
   mirrorCount450++;mirrorIDs450.add(Number(sc450.t)+':'+(Number(sc450.fh)?1:0)+':'+(Number(sc450.fv)?1:0));
  }
 }
 var compact450=mirrorCount450>0,compactGlyphs450=[],compactMap450=new Map(),mirrorCache450=new Map();
 function mirror450(id,h,v){
  var key=id+':'+(h?1:0)+':'+(v?1:0);
  if(mirrorCache450.has(key))return mirrorCache450.get(key);
  var a=glyphs[id],out=[];
  for(var y=0;y<8;y++){
   var n=a[v?7-y:y];
   if(h){var r=0;for(var x=0;x<8;x++)if(n&(128>>x))r|=1<<x;n=r;}
   out.push(n);
  }
  mirrorCache450.set(key,out);return out;
 }
 function intern450(shape){
  var key=shape.join(',');
  if(compactMap450.has(key))return compactMap450.get(key);
  if(compactGlyphs450.length===256)throw Error('TEST450: transformed/inverted artwork needs more than 256 distinct bitmap patterns. Export a shorter range.');
  var id=compactGlyphs450.length;compactGlyphs450.push(shape);compactMap450.set(key,id);return id;
 }
 var zero=lookup['0,0,0,0,0,0,0,0'],frames=[],stream=[],counts=[];
 function color(n){return Number.isInteger(n)&&n>=0&&n<16;}
 for(var f=from;f<=to;f++){
  var fr=fs[f],w=fr.ricoWindowDimensionV1||{},scroll=fr.ricoMapScrollV1||{};
  if(Number(fr.charsetBank||1)!==1|| (scroll.type&&scroll.type!=='none'&&scroll.type!=='off')||
     (w.width!=null&&(Number(w.width)!==40||Number(w.height)!==25||Number(w.x)!==0||Number(w.y)!==0||w.clearOutside)))return reject449('frame '+(f+1)+' window, BANK or Map Scroll');
  var dur=Number(g.getFrameDuration?g.getFrameDuration(f):fr.duration),bg=Number(l.getBackgroundColor(f)),border=Number(l.getBorderColor(f));
  if(!Number.isInteger(dur)||dur<1||dur>255||!color(bg)||!color(border))return reject449('frame '+(f+1)+' duration or background/border');
  var pair=new Uint8Array(2000);
  for(var n=0;n<1000;n++){
   var c=l.getCell({frame:f,x:n%40,y:Math.floor(n/40)}),id=Number(c&&c.t),fg=Number(c&&c.fc),
       bc=c&&c.bc!=null&&Number(c.bc)>=0?Number(c.bc):bg;
   if(!c||!Number.isInteger(id)||id<0||id>255||!color(fg)||!color(bc)||Number(c.rz))return reject449('frame '+(f+1)+' cell '+n+' glyph/color/rotation');
   var anim449=ts.tileData[id].props&&ts.tileData[id].props.animated;
   if(anim449&&anim449!=='none')return reject449('animated glyph '+id);
   var orig=compact450?mirror450(id,!!Number(c.fh),!!Number(c.fv)):glyphs[id],of=fg,ob=bc,shape=orig;
   if(compact450){
    // Complementary glyphs share one dictionary entry; swap colors when inverted.
    if(fg===bc||orig.every(function(v){return v===0;})){fg=bc;shape=[0,0,0,0,0,0,0,0];}
    else if(orig.every(function(v){return v===255;})){bc=fg;shape=[0,0,0,0,0,0,0,0];}
    else if(orig[0]&128){shape=orig.map(function(v){return v^255;});var tmp450=fg;fg=bc;bc=tmp450;}
    id=intern450(shape);
   }else{
   if(zero!==undefined&&(fg===bc||orig.every(function(v){return v===0;}))){fg=bc;shape=glyphs[zero];}
   else if(zero!==undefined&&orig.every(function(v){return v===255;})){bc=fg;shape=glyphs[zero];}
   else if(fg<bc){
    var inv=orig.map(function(v){return v^255;});
    if(lookup[inv.join(',')]!==undefined){var tmp=fg;fg=bc;bc=tmp;shape=inv;}
   }
   id=lookup[shape.join(',')];
   }
   var auditShape450=compact450?compactGlyphs450[id]:glyphs[id];
   // Verify the canonical glyph and colour pair against every source pixel.
   for(var y=0;y<8;y++)for(var x=0;x<8;x++){
    var bit=128>>x;
    if(((orig[y]&bit)?of:ob)!==((auditShape450[y]&bit)?fg:bc))throw Error('HI-RES pixel audit failed');
   }
   pair[n*2]=id;pair[n*2+1]=fg*16+bc;
  }
  frames.push({pairs:pair,dur:dur,border:border});
 }
 if(compact450){
  planes.fill(0);
  for(var gi450=0;gi450<compactGlyphs450.length;gi450++)for(var gy450=0;gy450<8;gy450++)
   planes[gy450*256+gi450]=compactGlyphs450[gi450][gy450];
 }
 window.RICO_TEST450_MIRRORS={cells:mirrorCount450,variants:mirrorIDs450.size,patterns:compact450?compactGlyphs450.length:256,compact:compact450};
 function encode(cur,prev){
  stream.push(cur.dur,cur.border);
  var a=cur.pairs,b=prev&&prev.pairs,k=0,changed=0;
  function diff(p){return !b||a[p*2]!==b[p*2]||a[p*2+1]!==b[p*2+1];}
  while(k<1000){
   var d=diff(k),end=k+1;
   while(end<1000&&end-k<127&&diff(end)===d)end++;
   stream.push((end-k)|(d?128:0));
   if(d){changed+=end-k;for(var z=k*2;z<end*2;z++)stream.push(a[z]);}
   k=end;
  }
  stream.push(0);counts.push(changed);
 }
 frames.forEach(function(f,i){encode(f,i?frames[i-1]:null);});
 stream.push(0);
 // TEST448: single-buffer capacity is independent of the double-buffer encoding.
 var tooLarge=stream.length>MAX;
 // Independent stream decode, including the first complete frame.
 var at=0,decoded=new Uint8Array(2000);
 frames.forEach(function(f){
  if(stream[at++]!==f.dur||stream[at++]!==f.border)throw Error('HI-RES header audit');
  var pos=0,token;
  while((token=stream[at++])!==0){
   var run=token&127;
   if(token&128)for(var j=0;j<run*2;j++)decoded[pos*2+j]=stream[at++];
   pos+=run;
  }
  if(pos!==1000||!decoded.every(function(v,i){return v===f.pairs[i];}))throw Error('HI-RES stream audit');
 });
 if(stream[at]!==0||at!==stream.length-1)throw Error('HI-RES end marker audit');
 return {stream:stream,planes:planes,frames:frames,changes:counts,from:from+1,to:to+1,tooLarge:tooLarge,bytes:stream.length,max:MAX};
}
function runtime(){
 // Compact label assembler, emitting only explicit 6502 opcodes.
 var base=0x080d,b=[],labels={},fix=[];
 function e(){for(var i=0;i<arguments.length;i++)b.push(arguments[i]&255);}
 function label(s){if(labels[s]!==undefined)throw Error('duplicate '+s);labels[s]=base+b.length;}
 function abs(op,a){e(op,a,a>>8);}
 function target(op,s,rel){e(op);fix.push({at:b.length,s:s,rel:rel});e(0);if(!rel)e(0);}
 function branch(op,s){target(op,s,true);}
 function jump(s){target(0x4c,s,false);}
 function call(s){target(0x20,s,false);}
 function immediate(a){e(0xa9,a);}
 function sta(a){abs(0x8d,a);}
 // zp stream $02/03, screen $04/05, bitmap $06/07,
 // count $08, skip $09, skip-hi $0a, ticks $0b, duration $0c.
 e(0x78,0xd8,0xa2,0xff,0x9a);immediate(0x35);e(0x85,1);
 immediate(0x7f);sta(0xdc0d);sta(0xdd0d);abs(0xad,0xdc0d);abs(0xad,0xdd0d);
 immediate(0);sta(0xd01a);sta(0xd015);sta(0xd012);sta(0xd020);sta(0xd021);
 immediate(0x2b);sta(0xd011);immediate(8);sta(0xd016);sta(0xd018);
 abs(0xad,0xdd02);e(0x09,3);sta(0xdd02);abs(0xad,0xdd00);e(0x29,0xfc);sta(0xdd00);
 // Vectors installed with ROM disabled. Their addresses are outside bitmap.
 e(0xa9);fix.push({at:b.length,s:'irq',part:0});e(0);sta(0xfffe);
 e(0xa9);fix.push({at:b.length,s:'irq',part:1});e(0);sta(0xffff);
 e(0xa9);fix.push({at:b.length,s:'nmi',part:0});e(0);sta(0xfffa);
 e(0xa9);fix.push({at:b.length,s:'nmi',part:1});e(0);sta(0xfffb);
 call('reset');call('next');
 immediate(0x3b);sta(0xd011);immediate(1);sta(0xd019);sta(0xd01a);
 immediate(0);e(0x85,0x0b,0x58);
 label('wait');e(0xa5,0x0b,0xc5,0x0c);branch(0x90,'wait');
 immediate(0);e(0x85,0x0b);call('next');jump('wait');
 label('irq');e(0x48,0xe6,0x0b);immediate(1);sta(0xd019);e(0x68,0x40);
 label('nmi');e(0x40);
 label('reset');immediate(0);e(0x85,2);immediate(0x10);e(0x85,3,0x60);
 label('get');e(0xa0,0,0xb1,2,0xe6,2);branch(0xd0,'got');e(0xe6,3);label('got');e(0xc9,0,0x60); // restore N/Z from the byte, not the pointer increment
 label('next');call('get');branch(0xd0,'header');call('reset');call('get');
 label('header');e(0x85,0x0c);call('get');sta(0xd020);
 immediate(0);e(0x85,4,0x85,6);immediate(0xc0);e(0x85,5);immediate(0xe0);e(0x85,7);
 label('token');call('get');branch(0xd0,'nonzero');e(0x60);
 label('nonzero');branch(0x30,'literal');
 // Positive token: skip N cells, advancing both screen and bitmap pointers.
 e(0x85,9,0x18,0x65,4,0x85,4);branch(0x90,'screenSkip');e(0xe6,5);
 label('screenSkip');e(0xa5,9,0x4a,0x4a,0x4a,0x4a,0x4a,0x85,0x0a,
  0xa5,9,0x0a,0x0a,0x0a,0x18,0x65,6,0x85,6,0xa5,7,0x65,0x0a,0x85,7);
 jump('token');
 label('literal');e(0x29,0x7f,0x85,8);
 label('cell');call('get');e(0xaa,0xa0,0);
 // Each glyph plane is page-aligned: no per-character pointer multiplication.
 for(var y=0;y<8;y++){abs(0xbd,0xc400+y*256);e(0x91,6);if(y!==7)e(0xc8);}
 call('get');e(0x91,4,0xe6,4);branch(0xd0,'screenNext');e(0xe6,5);
 label('screenNext');e(0x18,0xa5,6,0x69,8,0x85,6);branch(0x90,'bitmapNext');e(0xe6,7);
 label('bitmapNext');e(0xc6,8);branch(0xd0,'cell');jump('token');
 fix.forEach(function(f){
  var a=labels[f.s];if(a===undefined)throw Error('missing label '+f.s);
  if(f.part!==undefined)b[f.at]=(a>>(8*f.part))&255;
  else if(f.rel){var d=a-(base+f.at+1);if(d<-128||d>127)throw Error('branch range '+f.s);b[f.at]=d&255;}
  else{b[f.at]=a&255;b[f.at+1]=a>>8;}
 });
 if(base+b.length>0x1000)throw Error('runtime overlap');
 return {code:b,labels:labels};
}
function build(plan){
 var rt=runtime(),load=0x0801,end=0xcc00,prg=new Uint8Array(2+end-load);
 prg[0]=1;prg[1]=8;
 function put(addr,data){prg.set(data,2+addr-load);}
 put(load,[0x0b,0x08,0x0a,0,0x9e,0x32,0x30,0x36,0x31,0,0,0]);
 put(0x080d,rt.code);put(0x1000,plan.stream);put(0xc400,plan.planes);
 return prg;
}
function run(self,args){
 if(window.location&&/[?&]legacy442=1(?:&|$)/.test(window.location.search||''))return null;
 var ping447=window.RICO_TEST447_PINGPONG;
 if(ping447&&ping447.request(args)){
  // Collect the same selected frames as Loop, but use reversible data.
  var forwardArgs447=Object.assign({},args,{entries:[args.entries[0],args.entries[2]]});
  var p447=collect(self,forwardArgs447);
  if(!p447)throw Error('HI-RES Ping Pong: '+(window.RICO_TEST443_HIRES_VIDEO.lastReject449||'unsupported project'));
  return ping447.run(self,args,p447);
 }
 var p=collect(self,args);
 if(!p)return null;
 if(window.RICO_TEST444_DOUBLE_BUFFER){
  var double444=window.RICO_TEST444_DOUBLE_BUFFER.run(self,args,p);
  if(double444)return double444;
 }
 if(p.tooLarge)throw Error('HI-RES: animation exceeds both compressed stream capacities. Try a shorter frame range.');
 var prg=build(p);
 var report={status:'TEST443 HI-RES BITMAP — PIXEL AUDIT PASS; VICE PENDING',
  from:p.from,to:p.to,frames:p.frames.length,streamBytes:p.stream.length,
  freeStreamBytes:MAX-p.stream.length,changedCells:p.changes,pixelExact:true,
  singleBuffer:true,prgBytes:prg.length};
 window.RICO_TEST443_HIRES_VIDEO.last=report;
 window.RICO_TEST350_LAST_REPORT=report;window.RICO_TEST350_LAST_ROUTE='TEST443 HI-RES VIDEO';
 self.prg=prg;
 if(args.download!==false){
  if(typeof window.download!=='function')throw Error('HI-RES download unavailable');
  window.download(prg,String(args.filename||'video').replace(/\.prg$/i,'')+'_HIRES443.prg','application/prg');
 }
 console.log('[TEST443]',report);return prg;
}
window.RICO_TEST443_HIRES_VIDEO={collect:collect,build:build,runtime:runtime,run:run,last:null};
})();