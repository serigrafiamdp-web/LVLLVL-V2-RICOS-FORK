/* TEST444: two VIC banks, lossless n-2 deltas and atomic raster swap.
 * $0400/$2000 bank 0, $c000/$e000 bank 3. Stream $1000-$1fff + $4000-$bfff.
 * Glyph planes $c400-$cbff, dictionaries $cc00-$cdff.
 */
(function(){
'use strict';
if(window.RICO_TEST444_DOUBLE_BUFFER)return;
var LIMIT=0x9000, LIMIT448=0xa400;
function encode(p){
 var fs=p.frames,counts=new Map(),colors=new Set();
 fs.forEach(function(f,i){
  var a=f.pairs,b=i>=2?fs[i-2].pairs:null;
  for(var k=0;k<2000;k+=2){
   colors.add(a[k+1]);
   if(!b||(a[k]!==b[k]&&a[k+1]!==b[k+1])){
    var key=a[k]*256+a[k+1];counts.set(key,(counts.get(key)||0)+1);
   }
  }
 });
 if(colors.size>128)return null;
 var common=Array.from(counts).sort(function(a,b){return b[1]-a[1]||a[0]-b[0];}).slice(0,128).map(function(x){return x[0];}),
     cm=new Map(common.map(function(k,i){return [k,i];})),cl=Array.from(colors).sort(function(a,b){return a-b;}),
     ci=new Map(cl.map(function(k,i){return [k,i];})),dict=new Uint8Array(512),s=[],changes=[];
 common.forEach(function(k,i){dict[i]=k>>8;dict[128+i]=k&255;});
 cl.forEach(function(c,i){dict[256+i]=c;});
 fs.forEach(function(f,i){
  var a=f.pairs,b=i>=2?fs[i-2].pairs:null,k=0,changed=0;
  function kind(n){return (!b||a[n*2]!==b[n*2]?1:0)|(!b||a[n*2+1]!==b[n*2+1]?2:0);}
  s.push(f.dur,f.border);
  while(k<1000){
   var t=kind(k),end=k+1;
   while(end<1000&&end-k<63&&kind(end)===t)end++;
   s.push(t*64+end-k);
   if(t)changed+=end-k;
   for(var n=k;n<end;n++){
    var g=a[n*2],c=a[n*2+1];
    if(t===1)s.push(g);
    else if(t===2)s.push(c);
    else if(t===3){
     var key=g*256+c;if(cm.has(key))s.push(cm.get(key));
     else s.push(128+ci.get(c),g);
    }
   }
   k=end;
  }
  s.push(0);changes.push(changed);
 });
 s.push(0);
 if(s.length>LIMIT448)return null;
 var expanded448=s.length>LIMIT;
 var buffers=[new Uint8Array(2000),new Uint8Array(2000)],target=0;
 for(var loop=0;loop<2;loop++){
  var pos=0;
  fs.forEach(function(f){
   var a=buffers[target],k=0,token;
   if(s[pos++]!==f.dur||s[pos++]!==f.border)throw Error('TEST444 header audit');
   while((token=s[pos++])!==0){
    var t=token>>>6,len=token&63;
    if(!len||k+len>1000)throw Error('TEST444 bad token');
    for(var n=0;n<len;n++,k++){
     if(t===1)a[k*2]=s[pos++];
     else if(t===2)a[k*2+1]=s[pos++];
     else if(t===3){
      var v=s[pos++];
      if(v<128){a[k*2]=dict[v];a[k*2+1]=dict[128+v];}
      else{a[k*2+1]=dict[256+(v&127)];a[k*2]=s[pos++];}
     }
    }
   }
   if(k!==1000||!a.every(function(v,j){return v===f.pairs[j];}))throw Error('TEST444 double-buffer data audit');
   target^=1;
  });
  if(s[pos]!==0||pos!==s.length-1)throw Error('TEST444 stream end audit');
 }
 return {stream:s,dict:dict,planes:p.planes,changes:changes,frames:fs.length,expanded448:expanded448};
}
function runtime(expanded448){
 var base=0x080d,b=[],labels={},fix=[];
 function e(){for(var i=0;i<arguments.length;i++)b.push(arguments[i]&255);}
 function L(s){if(labels[s]!==undefined)throw Error('duplicate '+s);labels[s]=base+b.length;}
 function abs(op,a){e(op,a,a>>8);}
 function addr(op,s,offset){e(op);fix.push({at:b.length,s:s,offset:offset||0});e(0,0);}
 function part(s,k){e(0xa9);fix.push({at:b.length,s:s,part:k});e(0);}
 function rel(op,s){e(op);fix.push({at:b.length,s:s,rel:true});e(0);}
 function j(s){addr(0x4c,s);}function call(s){addr(0x20,s);}
 function imm(v){e(0xa9,v);}function sta(a){abs(0x8d,a);}
 // ZP $04/05 screen, $06/07 bitmap, $08 count, $09 skip,
 // $0a skip high, $0b elapsed, $0c shown duration, $0d pending duration,
 // $0e pending border, $0f ready, $10 hidden target (0 bank3, 1 bank0),
 // $11 CIA2 high bits, $12 token kind.
 e(0x78,0xd8,0xa2,0xff,0x9a);imm(0x35);e(0x85,1);
 imm(0x7f);sta(0xdc0d);sta(0xdd0d);abs(0xad,0xdc0d);abs(0xad,0xdd0d);
 imm(0);sta(0xd01a);sta(0xd015);sta(0xd020);sta(0xd021);
 e(0x85,0x0b,0x85,0x0f,0x85,0x10);
 imm(0x2b);sta(0xd011);imm(8);sta(0xd016);
 abs(0xad,0xdd02);e(0x09,3);sta(0xdd02);
 abs(0xad,0xdd00);e(0x29,0xfc,0x85,0x11);
 part('irq',0);sta(0xfffe);part('irq',1);sta(0xffff);
 part('nmi',0);sta(0xfffa);part('nmi',1);sta(0xfffb);
 // TEST448: stash extension data under I/O before the bank-0 bitmap is used.
 if(expanded448){
  imm(0x2f);e(0x85,0);imm(0x34);e(0x85,1,0xa2,0);
  L('stage448');for(var p=0;p<16;p++){abs(0xbd,0x2000+p*256);abs(0x9d,0xd000+p*256);}
  e(0xe8);rel(0xd0,'stage448');imm(0x35);e(0x85,1);
 }
 call('reset');call('decode');call('show');
 imm(252);sta(0xd012);imm(0x3b);sta(0xd011);
 imm(1);sta(0xd019);sta(0xd01a);e(0x58);
 L('main');call('decode');imm(1);e(0x85,0x0f);
 L('wait');e(0xa5,0x0f);rel(0xd0,'wait');j('main');
 L('irq');e(0x48);
 if(expanded448){e(0xa5,1,0x48);imm(0x35);e(0x85,1);}
 e(0xa5,0x0b,0xc9,255);rel(0xf0,'tickDone');e(0xe6,0x0b);
 L('tickDone');e(0xa5,0x0f);rel(0xf0,'irqDone');e(0xa5,0x0b,0xc5,0x0c);rel(0x90,'irqDone');call('show');
 L('irqDone');imm(1);sta(0xd019);if(expanded448)e(0x68,0x85,1);e(0x68,0x40);
 L('nmi');e(0x40);
 L('show');e(0xa5,0x10);rel(0xd0,'show0');
 e(0xa5,0x11);sta(0xdd00);imm(8);sta(0xd018);j('showDone');
 L('show0');e(0xa5,0x11,0x09,3);sta(0xdd00);imm(0x18);sta(0xd018);
 L('showDone');e(0xa5,0x0e);sta(0xd020);e(0xa5,0x0d,0x85,0x0c,0xa5,0x10,0x49,1,0x85,0x10);
 imm(0);e(0x85,0x0b,0x85,0x0f,0x60);
 L('reset');imm(0);addr(0x8d,'get',1);imm(expanded448?0x0c:0x10);addr(0x8d,'get',2);e(0x60);
 L('get');abs(0xad,expanded448?0x0c00:0x1000);addr(0xee,'get',1);rel(0xd0,'got');
 addr(0xee,'get',2);e(0x48);addr(0xad,'get',2);e(0xc9,0x20);rel(0xd0,expanded448?'check448':'getPage');imm(0x40);addr(0x8d,'get',2);
 if(expanded448){j('getPage');L('check448');e(0xc9,0xc0);rel(0xd0,'getPage');imm(0xd0);addr(0x8d,'get',2);}
 L('getPage');e(0x68);L('got');e(0xc9,0,0x60);
 L('decode');if(expanded448){imm(0x34);e(0x85,1);}call('get');rel(0xd0,'header');call('reset');call('get');
 L('header');e(0x85,0x0d);call('get');e(0x85,0x0e);
 imm(0);e(0x85,4,0x85,6,0xa5,0x10);rel(0xd0,'target0');
 imm(0xc0);e(0x85,5);imm(0xe0);e(0x85,7);j('token');
 L('target0');imm(4);e(0x85,5);imm(0x20);e(0x85,7);
 L('token');call('get');rel(0xd0,'nonzero');if(expanded448){imm(0x35);e(0x85,1);}e(0x60);
 L('nonzero');e(0x85,0x12,0x29,0x3f,0x85,8,0xa5,0x12,0x29,0xc0);
 rel(0xd0,'literal');e(0xa5,8);j('advanceMany');
 L('literal');e(0x85,0x12);
 L('cell');e(0xa5,0x12,0xc9,0x40);rel(0xd0,'notGlyph');
 call('get');e(0xaa);call('paint');j('advanceOne');
 L('notGlyph');e(0xc9,0x80);rel(0xd0,'both');
 call('get');e(0xa0,0,0x91,4);j('advanceOne');
 L('both');call('get');rel(0x30,'escaped');e(0xaa);
 abs(0xbd,0xcc80);e(0xa0,0,0x91,4);abs(0xbd,0xcc00);e(0xaa);j('bothPaint');
 L('escaped');e(0x29,0x7f,0xaa);abs(0xbd,0xcd00);e(0xa0,0,0x91,4);call('get');e(0xaa);
 L('bothPaint');call('paint');
 L('advanceOne');e(0xe6,4);rel(0xd0,'screenNext');e(0xe6,5);
 L('screenNext');e(0x18,0xa5,6,0x69,8,0x85,6);rel(0x90,'bitmapNext');e(0xe6,7);
 L('bitmapNext');e(0xc6,8);rel(0xd0,'cell');j('token');
 L('advanceMany');e(0x85,9,0x18,0x65,4,0x85,4);rel(0x90,'skipScreen');e(0xe6,5);
 L('skipScreen');e(0xa5,9,0x4a,0x4a,0x4a,0x4a,0x4a,0x85,0x0a,
  0xa5,9,0x0a,0x0a,0x0a,0x18,0x65,6,0x85,6,0xa5,7,0x65,0x0a,0x85,7);j('token');
 L('paint');e(0xa0,0);
 for(var y=0;y<8;y++){abs(0xbd,0xc400+y*256);e(0x91,6);if(y!==7)e(0xc8);}
 e(0x60);
 fix.forEach(function(f){var a=labels[f.s];if(a===undefined)throw Error('missing '+f.s);a+=f.offset||0;
  if(f.part!==undefined)b[f.at]=(a>>(8*f.part))&255;
  else if(f.rel){var d=a-(base+f.at+1);if(d<-128||d>127)throw Error('branch range '+f.s+' '+d);b[f.at]=d&255;}
  else{b[f.at]=a&255;b[f.at+1]=a>>8;}
 });
 if(base+b.length>(expanded448?0x0c00:0x1000))throw Error('TEST444 code overlap');
 return {code:b,labels:labels};
}
function build(p){
 var rt=runtime(p.expanded448),load=0x0801,end=0xce00,prg=new Uint8Array(2+end-load);
 prg[0]=1;prg[1]=8;
 function put(a,d){prg.set(d,2+a-load);}
 put(load,[0x0b,0x08,0x0a,0,0x9e,0x32,0x30,0x36,0x31,0,0,0]);
 put(0x080d,rt.code);
 if(p.expanded448){
  put(0x0c00,p.stream.slice(0,0x1400));
  put(0x4000,p.stream.slice(0x1400,0x9400));
  put(0x2000,p.stream.slice(0x9400)); // startup staging, copied under I/O
 }else{put(0x1000,p.stream.slice(0,4096));put(0x4000,p.stream.slice(4096));}
 put(0xc400,p.planes);put(0xcc00,p.dict);return prg;
}
function run(self,args,p){
 if(window.location&&/[?&]single443=1(?:&|$)/.test(window.location.search||''))return null;
 var data=encode(p);if(!data)return null;
 var prg=build(data),report={status:(data.expanded448?'TEST448 EXPANDED':'TEST444')+' DOUBLE BUFFER — DATA AUDIT PASS; VICE PENDING',
  frames:data.frames,from:p.from,to:p.to,streamBytes:data.stream.length,freeStreamBytes:(data.expanded448?LIMIT448:LIMIT)-data.stream.length,
  changedCells:data.changes,pixelExact:true,singleBuffer:false,prgBytes:prg.length};
 self.prg=prg;window.RICO_TEST444_DOUBLE_BUFFER.last=report;
 window.RICO_TEST443_HIRES_VIDEO.last=report;window.RICO_TEST350_LAST_REPORT=report;
 window.RICO_TEST350_LAST_ROUTE=(data.expanded448?'TEST448':'TEST444')+' HI-RES DOUBLE BUFFER';
 if(args.download!==false){if(typeof window.download!=='function')throw Error('TEST444 download unavailable');
  window.download(prg,String(args.filename||'video').replace(/\.prg$/i,'')+(data.expanded448?'_HIRES448.prg':'_HIRES444.prg'),'application/prg');}
 console.log('[TEST444]',report);return prg;
}
window.RICO_TEST444_DOUBLE_BUFFER={encode:encode,runtime:runtime,build:build,run:run,last:null};
})();