/* TEST447: lossless reversible HI-RES frame Ping Pong, independent of Loop444.
 * XOR deltas between frames n and n-2; first two against zero.
 * Shadow glyph indices: RAM under I/O $d000/$d400. IRQ banks I/O in briefly.
 * Stream $0c00-$1fff, $4000-$bfff, $ce00-$cfff; never loaded into I/O.
 * VIC screens $0400/$c000, bitmaps $2000/$e000. Raster swaps completed buffers.
 */
(function(){
'use strict';
if(window.RICO_TEST447_PINGPONG)return;
var LIMIT=0x9600;
function request(args){
 var e=args&&args.entries,a=e&&e[0],b=e&&e[1],c=e&&e[2];
 return !!(e&&e.length===3&&a&&b&&c&&a.type==='frameRange'&&b.type==='frameRange'&&
  c.type==='frameJump'&&Number(c.jumpTo)===1&&Number(b.from)===Number(a.to)-1&&
  Number(b.to)===Number(a.from)+1);
}
function physical(n){
 return n<0x1400?0x0c00+n:n<0x9400?0x4000+n-0x1400:0xce00+n-0x9400;
}
function encode(p){
 var fs=p.frames,N=fs.length;
 if(N<2||N>32)throw Error('HI-RES Ping Pong supports 2–32 selected frames in this experimental player.');
 var deltas=[],counts=new Map(),colors=new Set(),zeros=new Uint8Array(2000);
 for(var i=0;i<N;i++){
  var a=fs[i].pairs,b=i<2?zeros:fs[i-2].pairs,d=new Uint8Array(2000),kinds=new Uint8Array(1000);
  for(var k=0;k<1000;k++){
   var g=a[k*2]^b[k*2],c=a[k*2+1]^b[k*2+1],t=i<2?3:(g?1:0)|(c?2:0);
   d[k*2]=g;d[k*2+1]=c;kinds[k]=t;
   if(t===3){var key=g*256+c;counts.set(key,(counts.get(key)||0)+1);colors.add(c);}
  }
  deltas.push({data:d,kinds:kinds});
 }
 if(colors.size>128)throw Error('HI-RES Ping Pong: more than 128 XOR color codes.');
 var common=Array.from(counts).sort(function(a,b){return b[1]-a[1]||a[0]-b[0];}).slice(0,128).map(function(x){return x[0];});
 var cm=new Map(common.map(function(k,i){return [k,i];})),cl=Array.from(colors).sort(function(a,b){return a-b;}),
     ci=new Map(cl.map(function(k,i){return [k,i];})),dict=new Uint8Array(512),stream=[],offsets=[],changes=[];
 common.forEach(function(k,i){dict[i]=k>>8;dict[128+i]=k&255;});
 cl.forEach(function(c,i){dict[256+i]=c;});
 deltas.forEach(function(f){
  offsets.push(stream.length);
  var k=0,changed=0;
  while(k<1000){
   var t=f.kinds[k],end=k+1;
   while(end<1000&&end-k<63&&f.kinds[end]===t)end++;
   stream.push(t*64+end-k);if(t)changed+=end-k;
   for(var n=k;n<end;n++){
    var g=f.data[n*2],c=f.data[n*2+1];
    if(t===1)stream.push(g);
    else if(t===2)stream.push(c);
    else if(t===3){var key=g*256+c;
     if(cm.has(key))stream.push(cm.get(key));else stream.push(128+ci.get(c),g);}
   }
   k=end;
  }
  stream.push(0);changes.push(changed);
 });
 if(stream.length>LIMIT)throw Error('HI-RES Ping Pong: '+stream.length+' bytes exceed '+LIMIT+' bytes of available reversible stream RAM.');
 var addresses=offsets.map(physical);
 // Verify the actual reversible records, no-op endpoint turns, both buffers
 // and three complete round trips. Initial glyph 0 is painted explicitly.
 var bufs=[new Uint8Array(2000),new Uint8Array(2000)],target=0,shown=-1,dir=1,verified=0,sequence=[];
 function apply(edge){
  var at=offsets[edge],k=0,token,buf=bufs[target];
  while((token=stream[at++])!==0){
   var t=token>>>6,len=token&63;
   if(!len||k+len>1000)throw Error('TEST447 invalid token');
   for(var n=0;n<len;n++,k++){
    if(t===1)buf[k*2]^=stream[at++];
    else if(t===2)buf[k*2+1]^=stream[at++];
    else if(t===3){
     var v=stream[at++];if(v<128){buf[k*2]^=dict[v];buf[k*2+1]^=dict[128+v];}
     else{buf[k*2+1]^=dict[256+(v&127)];buf[k*2]^=stream[at++];}
    }
   }
  }
  if(k!==1000||at!==(offsets[edge+1]===undefined?stream.length:offsets[edge+1]))throw Error('TEST447 stream boundary audit');
 }
 for(var n=0;n<1+3*2*(N-1);n++){
  var next,edge=-1;
  if(shown<0){next=0;edge=0;}
  else if(dir===1&&shown===N-1){dir=-1;next=shown-1;}
  else if(dir===-1&&shown===0){dir=1;next=1;}
  else if(dir===1){next=shown+1;edge=next;}
  else{next=shown-1;edge=shown+1;}
  if(edge>=0)apply(edge);
  if(!bufs[target].every(function(v,i){return v===fs[next].pairs[i];}))throw Error('TEST447 reverse pixel-data audit frame '+next);
  sequence.push(next);verified++;shown=next;target^=1;
 }
 // Tables fit into $cd80-$cdff: 32 pointers + 32 durations + 32 borders.
 for(var i=0;i<N;i++){dict[384+i]=addresses[i]&255;dict[416+i]=addresses[i]>>8;dict[448+i]=fs[i].dur;dict[480+i]=fs[i].border;}
 return {stream:stream,dict:dict,planes:p.planes,frames:N,changes:changes,verified:verified,sequence:sequence,addresses:addresses};
}
function runtime(N){
 var base=0x080d,b=[],labels={},fix=[];
 function e(){for(var i=0;i<arguments.length;i++)b.push(arguments[i]&255);}
 function L(s){if(labels[s]!==undefined)throw Error('duplicate '+s);labels[s]=base+b.length;}
 function abs(op,a){e(op,a,a>>8);}
 function addr(op,s,o){e(op);fix.push({at:b.length,s:s,offset:o||0});e(0,0);}
 function part(s,k){e(0xa9);fix.push({at:b.length,s:s,part:k});e(0);}
 function rel(op,s){e(op);fix.push({at:b.length,s:s,rel:true});e(0);}
 function j(s){addr(0x4c,s);}function call(s){addr(0x20,s);}
 function imm(v){e(0xa9,v);}function sta(a){abs(0x8d,a);}
 // $04/05 screen, $06/07 bitmap, $08 count, $09 skip, $0a skip high,
 // $0b elapsed, $0c duration, $0d pending duration, $0e pending border,
 // $0f ready, $10 hidden target, $11 CIA2 bank bits, $12 kind,
 // $14/15 glyph index shadow pointer, $17 shown index, $18 next index,
 // $19 edge record, $1a direction (0 forward, 1 backward).
 e(0x78,0xd8,0xa2,0xff,0x9a);imm(0x2f);e(0x85,0);imm(0x35);e(0x85,1);
 imm(0x7f);sta(0xdc0d);sta(0xdd0d);abs(0xad,0xdc0d);abs(0xad,0xdd0d);
 imm(0);sta(0xd01a);sta(0xd015);sta(0xd020);sta(0xd021);
 e(0x85,0x0b,0x85,0x0f,0x85,0x10,0x85,0x18,0x85,0x19,0x85,0x1a);
 imm(0x2b);sta(0xd011);imm(8);sta(0xd016);
 abs(0xad,0xdd02);e(0x09,3);sta(0xdd02);abs(0xad,0xdd00);e(0x29,0xfc,0x85,0x11);
 part('irq',0);sta(0xfffe);part('irq',1);sta(0xffff);
 part('nmi',0);sta(0xfffa);part('nmi',1);sta(0xfffb);
 // Initialize both color screens and hidden glyph shadows before first decode.
 imm(0x34);e(0x85,1);imm(0);e(0xa2,0);
 L('clear');for(var i=0;i<4;i++){abs(0x9d,0xc000+256*i);abs(0x9d,0x0400+256*i);abs(0x9d,0xd000+256*i);abs(0x9d,0xd400+256*i);}
 e(0xe8);rel(0xd0,'clear');imm(0x35);e(0x85,1);
 call('metadata');call('decode');call('show');
 imm(252);sta(0xd012);imm(0x3b);sta(0xd011);imm(1);sta(0xd019);sta(0xd01a);e(0x58);
 L('main');call('schedule');imm(1);e(0x85,0x0f);
 L('wait');e(0xa5,0x0f);rel(0xd0,'wait');j('main');
 L('schedule');e(0xa5,0x1a);rel(0xd0,'reverse');
 e(0xa5,0x17,0xc9,N-1);rel(0xf0,'turnBack');
 e(0x18,0x69,1,0x85,0x18,0x85,0x19);j('prepare');
 L('turnBack');imm(1);e(0x85,0x1a);imm(N-2);e(0x85,0x18);j('metadata');
 L('reverse');e(0xa5,0x17);rel(0xf0,'turnForward');
 e(0x18,0x69,1,0x85,0x19,0xa5,0x17,0x38,0xe9,1,0x85,0x18);j('prepare');
 L('turnForward');imm(0);e(0x85,0x1a);imm(1);e(0x85,0x18);j('metadata');
 L('prepare');call('metadata');j('decode');
 L('metadata');e(0xa6,0x18);abs(0xbd,0xcdc0);e(0x85,0x0d);abs(0xbd,0xcde0);e(0x85,0x0e,0x60);
 // Preserve $01 and A. I/O is accessible inside IRQ even if a decoder
 // instruction was reading/writing the RAM underneath it. No X/Y clobber.
 L('irq');e(0x48,0xa5,1,0x48);imm(0x35);e(0x85,1,0xa5,0x0b,0xc9,255);rel(0xf0,'tickDone');e(0xe6,0x0b);
 L('tickDone');e(0xa5,0x0f);rel(0xf0,'irqDone');e(0xa5,0x0b,0xc5,0x0c);rel(0x90,'irqDone');call('show');
 L('irqDone');imm(1);sta(0xd019);e(0x68,0x85,1,0x68,0x40);
 L('nmi');e(0x40);
 L('show');e(0xa5,0x10);rel(0xd0,'show0');
 e(0xa5,0x11);sta(0xdd00);imm(8);sta(0xd018);j('showDone');
 L('show0');e(0xa5,0x11,0x09,3);sta(0xdd00);imm(0x18);sta(0xd018);
 L('showDone');e(0xa5,0x0e);sta(0xd020);e(0xa5,0x0d,0x85,0x0c,0xa5,0x18,0x85,0x17,0xa5,0x10,0x49,1,0x85,0x10);
 imm(0);e(0x85,0x0b,0x85,0x0f,0x60);
 L('get');abs(0xad,0x0c00);addr(0xee,'get',1);rel(0xd0,'got');
 addr(0xee,'get',2);e(0x48);addr(0xad,'get',2);e(0xc9,0x20);rel(0xd0,'checkC0');imm(0x40);j('setPage');
 L('checkC0');e(0xc9,0xc0);rel(0xd0,'getPage');imm(0xce);
 L('setPage');addr(0x8d,'get',2);
 L('getPage');e(0x68);L('got');e(0xc9,0,0x60);
 L('decode');imm(0x34);e(0x85,1,0xa6,0x19);
 abs(0xbd,0xcd80);addr(0x8d,'get',1);abs(0xbd,0xcda0);addr(0x8d,'get',2);
 imm(0);e(0x85,4,0x85,6,0x85,0x14,0xa5,0x10);rel(0xd0,'target0');
 imm(0xc0);e(0x85,5);imm(0xe0);e(0x85,7);imm(0xd0);e(0x85,0x15);j('token');
 L('target0');imm(4);e(0x85,5);imm(0x20);e(0x85,7);imm(0xd4);e(0x85,0x15);
 L('token');call('get');rel(0xd0,'nonzero');imm(0x35);e(0x85,1,0x60);
 L('nonzero');e(0x85,0x12,0x29,0x3f,0x85,8,0xa5,0x12,0x29,0xc0);
 rel(0xd0,'literal');e(0xa5,8);j('advanceMany');
 L('literal');e(0x85,0x12);
 L('cell');e(0xa5,0x12,0xc9,0x40);rel(0xd0,'notGlyph');
 call('get');call('xorGlyph');j('advanceOne');
 L('notGlyph');e(0xc9,0x80);rel(0xd0,'both');
 call('get');call('xorColor');j('advanceOne');
 L('both');call('get');rel(0x30,'escaped');e(0xaa);
 abs(0xbd,0xcc80);call('xorColor');abs(0xbd,0xcc00);j('bothPaint');
 L('escaped');e(0x29,0x7f,0xaa);abs(0xbd,0xcd00);call('xorColor');call('get');
 L('bothPaint');call('xorGlyph');
 L('advanceOne');e(0xe6,4);rel(0xd0,'screenNext');e(0xe6,5);
 L('screenNext');e(0xe6,0x14);rel(0xd0,'shadowNext');e(0xe6,0x15);
 L('shadowNext');e(0x18,0xa5,6,0x69,8,0x85,6);rel(0x90,'bitmapNext');e(0xe6,7);
 L('bitmapNext');e(0xc6,8);rel(0xd0,'cell');j('token');
 L('advanceMany');e(0x85,9,0x18,0x65,4,0x85,4);rel(0x90,'skipScreen');e(0xe6,5);
 L('skipScreen');e(0xa5,9,0x18,0x65,0x14,0x85,0x14);rel(0x90,'skipShadow');e(0xe6,0x15);
 L('skipShadow');e(0xa5,9,0x4a,0x4a,0x4a,0x4a,0x4a,0x85,0x0a,
  0xa5,9,0x0a,0x0a,0x0a,0x18,0x65,6,0x85,6,0xa5,7,0x65,0x0a,0x85,7);j('token');
 L('xorColor');e(0xa0,0,0x51,4,0x91,4,0x60);
 L('xorGlyph');e(0xa0,0,0x51,0x14,0x91,0x14,0xaa);
 for(var y=0;y<8;y++){abs(0xbd,0xc400+y*256);e(0x91,6);if(y!==7)e(0xc8);}
 e(0x60);
 fix.forEach(function(f){var a=labels[f.s];if(a===undefined)throw Error('missing '+f.s);a+=f.offset||0;
  if(f.part!==undefined)b[f.at]=(a>>(8*f.part))&255;
  else if(f.rel){var d=a-(base+f.at+1);if(d<-128||d>127)throw Error('branch range '+f.s+' '+d);b[f.at]=d&255;}
  else{b[f.at]=a&255;b[f.at+1]=a>>8;}
 });
 if(base+b.length>0x0c00)throw Error('TEST447 runtime overlaps stream');
 return {code:b,labels:labels};
}
function build(p){
 var rt=runtime(p.frames),load=0x0801,end=0xd000,prg=new Uint8Array(2+end-load);
 prg[0]=1;prg[1]=8;
 function put(a,d){prg.set(d,2+a-load);}
 put(load,[0x0b,0x08,0x0a,0,0x9e,0x32,0x30,0x36,0x31,0,0,0]);
 put(0x080d,rt.code);put(0x0c00,p.stream.slice(0,0x1400));put(0x4000,p.stream.slice(0x1400,0x9400));put(0xce00,p.stream.slice(0x9400));
 put(0xc400,p.planes);put(0xcc00,p.dict);
 return prg;
}
function run(self,args,p){
 var data=encode(p),prg=build(data),report={status:'TEST447 REVERSIBLE HI-RES PING PONG — DATA AUDIT PASS; VICE PENDING',
  frames:data.frames,from:p.from,to:p.to,streamBytes:data.stream.length,freeStreamBytes:LIMIT-data.stream.length,
  verifiedFrames:data.verified,pixelExact:true,singleBuffer:false,prgBytes:prg.length};
 self.prg=prg;window.RICO_TEST447_PINGPONG.last=report;window.RICO_TEST443_HIRES_VIDEO.last=report;
 window.RICO_TEST350_LAST_REPORT=report;window.RICO_TEST350_LAST_ROUTE='TEST447 HI-RES FRAME PING PONG';
 if(args.download!==false){if(typeof window.download!=='function')throw Error('TEST447 download unavailable');
  window.download(prg,String(args.filename||'video').replace(/\.prg$/i,'')+'_HIRES447_PINGPONG.prg','application/prg');}
 console.log('[TEST447]',report);return prg;
}
window.RICO_TEST447_PINGPONG={request:request,encode:encode,runtime:runtime,build:build,run:run,last:null};
})();