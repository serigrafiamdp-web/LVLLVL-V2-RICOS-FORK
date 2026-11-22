/* TEST407B — four one-frame diagonal Map Scroll directions in C64 ECM.
 * Reuses the current TEST196/332 diagonal render, color pipeline and
 * optimizers, without altering the diagonal scroll timing or frame data.
 * Loaded in experimental TEST407 after the 40x25 cardinal ECM adapter.
 */
(function(){
'use strict';
if(window.RICO_TEST407_DIAGONAL_ECM)return;
var D=window.RICO_TEST196_DIAGONAL,core=window.RICO_TEST407_MAP_ECM;
var st={version:'407B',status:'READY',attempts:0,success:0,last:null,error:null};
var dirs={'diag-up-left':1,'diag-up-right':1,'diag-down-left':1,'diag-down-right':1};
function h(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function color(v,desc){v=Number(v);
 if(!Number.isInteger(v)||v<0||v>15)throw Error('TEST407 diagonal: invalid '+desc+' color '+v);
 return v;
}
function effectiveBG(layer,mode,c){
 var base=color(layer.getBackgroundColor(0),'base'),t=Number(c.t),v=c.bc;
 if(v===undefined||v===null||v===-1||v===false){
  if(mode==='c64ecm'&&t>=64){
   var slot=(t>>6)&3;
   return color(layer.getC64ECMColor&&layer.getC64ECMColor(slot,0),'native BG');
  }
  return base;
 }
 if(mode==='c64ecm'&&Number(v)>=0&&Number(v)<=3){
  if(Number(v)===0)return base;
  return color(layer.getC64ECMColor&&layer.getC64ECMColor(Number(v),0),'ECM BG');
 }
 return color(v,'cell BG');
}
function candidate(self,args){
 var e=self&&self.editor,g=e&&e.graphic,fs=g&&g.frames,
     layer=e&&e.layers&&e.layers.getSelectedLayerObject&&e.layers.getSelectedLayerObject();
 if(!D||!D.collect||!D.build||!fs||fs.length!==1||!layer||!layer.getCell||!layer.getTileSet)return null;
 var type=fs[0]&&fs[0].ricoMapScrollV1&&fs[0].ricoMapScrollV1.type||'';
 if(!dirs[type])return null;
 var mode=layer.getScreenMode&&layer.getScreenMode();
 if(mode!=='c64standard'&&mode!=='c64ecm')return null;
 return{layer:layer,mode:mode,type:type,frame:fs[0],args:args||{}};
}
function plan(self,p){
 var t=p.layer.getTileSet(),data=t.getDocRecord&&t.getDocRecord().data||{},
     groups=data.ricoGroupAnimationsV1||{},banks=[t.tileData,data.ricoCharsetBank2&&data.ricoCharsetBank2.tileData],
     sid=window.RICO_TEST402_DIRECT_ECM;
 if(sid&&sid.sidActive&&sid.sidActive(p.args))
  throw Error('TEST407 diagonal + SID needs an independent combined exporter.');
 if(p.frame.charsetBank===2||Object.keys(groups).some(function(k){
  return Array.isArray(groups[k])&&groups[k].some(function(g){return g&&g.type;});})||
   banks.some(function(arr){return arr&&arr.some(function(q){var v=q&&q.props&&q.props.animated;
      return v!==undefined&&v!==null&&v!==false&&v!==''&&v!=='none';});}))
  throw Error('TEST407 diagonal: Group/Individual/BANK2 requires separate ECM integration; no effects silently removed.');
 var d=D.collect(self);
 if(d.group||d.bank!==1||d.packedLarge332)
  throw Error('TEST407 diagonal: unsupported group/bank or packed large map; no invalid PRG.');
 var sourceRect=p.frame.ricoScrollAreaV1||{x:0,y:0,width:d.areaWidth,height:d.areaHeight};
 if(d.areaWidth!==sourceRect.width||d.areaHeight!==sourceRect.height||
    d.map.length!==(d.fastRows?2:1)*d.areaWidth*d.areaHeight)
  throw Error('TEST407 diagonal: source geometry mismatch.');
 var global=color(p.layer.getBackgroundColor(0),'global BG'),
     colors={};colors[global]=true;
 var counts={},originals=[],backgrounds=[];
 for(var y=0;y<d.areaHeight;y++){
  var codes=[],bgs=[];
  for(var x=0;x<d.areaWidth;x++){
   var c=p.layer.getCell({frame:0,x:sourceRect.x+x,y:sourceRect.y+y})||{},
       raw=Number(c.t),id=p.mode==='c64ecm'?raw&63:raw;
   if(!Number.isInteger(raw)||raw<0||raw>255)throw Error('TEST407 diagonal: invalid glyph at '+x+','+y);
   var bg=effectiveBG(p.layer,p.mode,c);codes.push(id);bgs.push(bg);colors[bg]=true;
   counts[id]=(counts[id]||0)+1;
  }
  originals.push.apply(originals,codes);backgrounds.push.apply(backgrounds,bgs);
  if(d.fastRows){originals.push.apply(originals,codes);backgrounds.push.apply(backgrounds,bgs);}
 }
 if(originals.length!==d.map.length)throw Error('TEST407 diagonal: duplicate-row map source mismatch.');
 var usedColors=Object.keys(colors).map(Number).sort(function(a,b){return a-b;});
 if(usedColors.length>4)throw Error('TEST407 diagonal: '+usedColors.length+' backgrounds exceeds VIC-II ECM limit four.');
 var palette=[global].concat(usedColors.filter(function(v){return v!==global;}));
 while(palette.length<4)palette.push(palette[palette.length-1]);
 var slot={};palette.forEach(function(v,i){if(slot[v]===undefined)slot[v]=i;});
 var codes=Object.keys(counts).map(Number).sort(function(a,b){return counts[b]-counts[a]||a-b;});
 var map={},reps=[],keys={};
 for(var j=0;j<codes.length;j++){
  var code=codes[j],signature='';
  for(var row=0;row<8;row++)
   signature+=String.fromCharCode(d.bank1[code*8+row],d.bank2[code*8+row]);
  if(keys[signature]===undefined){keys[signature]=reps.length;reps.push(code);}
  map[code]=keys[signature];
 }
 if(reps.length>64)throw Error('TEST407 diagonal: '+reps.length+' glyph shapes; ECM allows 64.');
 var a=new Uint8Array(2048),b=new Uint8Array(2048);
 for(var j=0;j<reps.length;j++)for(var row=0;row<8;row++){
  a[j*8+row]=d.bank1[reps[j]*8+row];
  b[j*8+row]=d.bank2[reps[j]*8+row];
 }
 for(var k=1;k<4;k++){a.set(a.subarray(0,512),k*512);b.set(b.subarray(0,512),k*512);}
 var result=new Array(d.map.length);
 for(var i=0;i<result.length;i++){
  var phys=map[originals[i]],s=slot[backgrounds[i]];
  if(phys===undefined||s===undefined)throw Error('TEST407 diagonal: missing glyph/background slot.');
  result[i]=phys|(s<<6);
 }
 d.map=result;d.bank1=a;d.bank2=b;d.bg=palette[0];
 return{data:d,palette:palette,used:reps.length,direction:p.type};
}
function patch(asm,p){
 var expected=' lda fine_y\n and #$07\n ora #'+h(p.data.edgeMask?0x10:0x18)+'\n sta $d011';
 var replace=' lda fine_y\n and #$07\n ora #'+h(p.data.edgeMask?0x50:0x58)+'\n sta $d011';
 if(asm.split(expected).length!==2)throw Error('TEST407 diagonal: $D011 fine-scroll anchor changed.');
 asm=asm.replace(expected,replace);
 var from=' sta $d021\n';
 if(asm.split(from).length!==2)throw Error('TEST407 diagonal: background initializer anchor changed.');
 var extra=' lda #'+h(p.palette[1])+'\n sta $d022\n'+
  ' lda #'+h(p.palette[2])+'\n sta $d023\n'+
  ' lda #'+h(p.palette[3])+'\n sta $d024\n';
 return asm.replace(from,from+extra);
}
function assemble(self,source){
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||!asm.assemble)throw Error('TEST407 diagonal: LVLLVL Assembler unavailable.');
 var out=asm.assemble(source,0x0801);
 if(!out||!out.success)throw Error('TEST407 diagonal ASM: '+(out&&out.errors||[]).map(function(e){return e.message||String(e);}).join('; '));
 var mem=asm.getMemory(),prg=new Uint8Array(2+out.end-out.start);
 prg[0]=out.start&255;prg[1]=out.start>>8;
 for(var i=out.start;i<out.end;i++)prg[2+i-out.start]=mem[i]&255;
 self.prg=prg;return prg;
}
function install(){
 if(!D||typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var previous=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=candidate(this,args);
  if(!p)return previous.apply(this,arguments);
  st.attempts++;st.error=null;st.status='BUILDING';
  try{
   var e=plan(this,p),code=patch(D.build(e.data),e),prg=assemble(this,code);
   st.success++;st.status='ASSEMBLED / VICE PENDING';
   st.last={mode:'ECM',direction:e.direction,palette:e.palette,glyphs:e.used,
     prgBytes:prg.length};
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('TEST407 diagonal: missing download.');
    window.download(prg,'RICO_TEST407_ECM_DIAGONAL.prg','application/prg');
   }
   return prg;
  }catch(err){
   st.error=String(err&&err.message||err);st.status='FAILED';
   if(window.console&&window.console.error)window.console.error('[TEST407 diagonal]',err);
   if(window.alert)window.alert('TEST407 ECM diagonal: '+st.error);
   return false;
  }
 };
 return true;
}
window.RICO_TEST407_DIAGONAL_ECM={state:st,candidate:candidate,plan:plan,patch:patch,install:install};
install();
})();
