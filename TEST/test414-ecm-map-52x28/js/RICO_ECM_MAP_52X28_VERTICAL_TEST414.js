/* TEST414 — bridge actual 52x28, nine-frame ECM project to the
 * verified 40x25 C64 viewport with a true 48x28 circular source map.
 * The original user JSON is NEVER edited, resized, or clipped in storage.
 *
 * The editor's 40x28 Window is a *preview/workspace* dimension; hardware
 * screen stays 40x25. Exactly 28 map rows remain scrollable.
 *
 * Reuse TEST378's multiframe map+color renderer and TEST408's faithful ECM
 * repacker and VIC-II four background colors. Convert the last virtual
 * direction from Up/Down to a vertical-only version of TEST378 plan_step.
 */
(function(){
'use strict';
if(window.RICO_TEST414_ECM_52X28)return;
var state={version:'414B',status:'READY',attempts:0,success:0,delegated:0,last:null,error:null};
var R=window.RICO_TEST408_ECM_ROUTE,D=window.RICO_TEST363_DIAGONAL_MULTIFRAME;
function rect(a,x,y,w,h){
 return !!a&&Number(a.x)===x&&Number(a.y)===y&&
 Number(a.width)===w&&Number(a.height)===h;
}
function candidate(self){
 var p=R&&R.baseline&&R.baseline(self);
 if(!p||!D||!D.collect||!D.build||!R.commonRepack||!R.patchDiagonal||
  p.mode!=='c64ecm'||p.width!==52||p.height!==28||
  p.fs.length<2||p.fs.length>11)return null;
 var n=p.fs.length-1,f=p.fs[n],cfg=f&&f.ricoMapScrollV1||{};
 if(cfg.type!=='up'&&cfg.type!=='down')return null;
 var px=Number(cfg.pixelsPerStep),ticks=Number(cfg.ticksPerStep);
 if(!Number.isInteger(px)||px<1||px>8||
  !Number.isInteger(ticks)||ticks<1||ticks>65535)return null;
 if(!rect(f.ricoWindowDimensionV1,6,0,40,28)||
    !rect(f.ricoScrollAreaV1,0,0,48,28))return null;
 for(var i=0;i<n;i++){
  if(p.types[i])return null;
  if(!rect(p.fs[i].ricoWindowDimensionV1,6,0,40,25)||
     !rect(p.fs[i].ricoScrollAreaV1,6,0,40,25))return null;
 }
 if(p.fs.some(function(fr){return Number(fr.charsetBank||1)!==1;}))return null;
 return{p:p,last:n,scroll:cfg.type,pixels:px,ticks:ticks};
}
function effects(p,args){
 var ts=p.layer.getTileSet(),doc=ts.getDocRecord&&ts.getDocRecord(),
  store=doc&&doc.data||{},groups=store.ricoGroupAnimationsV1||{};
 if(Object.keys(groups).some(function(k){
  return Array.isArray(groups[k])&&groups[k].some(function(g){return !!(g&&g.type);});
 }))throw Error('TEST414: Group Animate + large ECM needs separate verification.');
 var banks=[ts.tileData,store.ricoCharsetBank2&&store.ricoCharsetBank2.tileData];
 if(banks.some(function(b){return !!b&&b.some(function(tile){
  var a=tile&&tile.props&&tile.props.animated;
  return a!==undefined&&a!==null&&a!==false&&a!==''&&a!=='none';
 });}))throw Error('TEST414: individual animated glyph + ECM requires separate verification.');
 var SID=window.RICO_TEST402_DIRECT_ECM;
 if(SID&&SID.sidActive&&SID.sidActive(args||{}))
  throw Error('TEST414: SID + large ECM map not yet verified.');
}
/* Obtain cells from the actual per-frame grid, not a stale editor
 * viewport. After a 52x28 resize LVLLVL's getCell may return false even when
 * frames[f].data[y][x] contains the saved character. Never fill with
 * invented blanks: preserve the original glyph or give an exact error. */
function sourceLayer(p){
 var original=p.layer,layer=Object.create(original);
 layer.getCell=function(pos){
  var f=Number(pos&&pos.frame),x=Number(pos&&pos.x),y=Number(pos&&pos.y);
  if(!Number.isInteger(f)||!Number.isInteger(x)||!Number.isInteger(y)||
    f<0||f>=p.fs.length||x<0||x>=p.width||y<0||y>=p.height)
   throw Error('TEST414: invalid source cell F'+(f+1)+' '+x+','+y);
  var frame=original.frames&&original.frames[f],
      rows=frame&&frame.data,cell=rows&&rows[y]&&rows[y][x];
  if(cell&&typeof cell.t!=='undefined'&&Number.isInteger(Number(cell.t))&&
     Number(cell.t)>=0&&Number(cell.t)<=255)return cell;
  cell=original.getCell.call(original,pos);
  if(cell&&typeof cell.t!=='undefined'&&Number.isInteger(Number(cell.t))&&
     Number(cell.t)>=0&&Number(cell.t)<=255)return cell;
  throw Error('TEST414: source cell F'+(f+1)+' '+x+','+y+
    ' is absent from the live grid; JSON was not modified.');
 };
 return layer;
}
function virtual(self,c,exactLayer){
 var p=c.p,ed=Object.create(p.e),graphic=Object.create(p.g),
  layer=Object.create(exactLayer||p.layer),layers=Object.create(p.e.layers);
 graphic.frames=p.fs.map(function(f,i){
  var out=Object.assign({},f);
  if(i===c.last){
   // Only the transient rendering viewport is reduced to VIC-II 40x25.
   // Scroll Area remains the full 48x28 from user's actual JSON.
   out.ricoWindowDimensionV1=Object.assign({},f.ricoWindowDimensionV1,{height:25});
   out.ricoMapScrollV1=Object.assign({},f.ricoMapScrollV1,{
    type:c.scroll==='up'?'diag-up-left':'diag-down-left'});
  }
  return out;
 });
 layer.getScreenMode=function(){return 'textmode';};
 layers.getSelectedLayerObject=function(){return layer;};
 ed.graphic=graphic;ed.layers=layers;
 var holder=Object.create(self);holder.editor=ed;
 return holder;
}
function replaceOnce(s,a,b,why){
 var i=s.indexOf(a);
 if(i<0||s.indexOf(a,i+a.length)>=0)
  throw Error('TEST414: 6502 vertical-only anchor changed: '+why);
 return s.slice(0,i)+b+s.slice(i+a.length);
}
function verticalOnly(s){
 // TEST378's plan_step advances X and Y for a diagonal; replace only
 // its horizontal decision block. Keep the original complete Y camera
 // and fine-scroll computation (with 28-row wrap), including frame scheduler.
 var first='\nplan_step\n';
 var x=' lda f342_dirx\n beq frame342_xleft';
 var y=' lda f342_diry\n beq frame342_yup';
 var a=s.indexOf(first),b=s.indexOf(x,a),c=s.indexOf(y,b);
 if(a<0||b<0||c<0||s.indexOf(x,b+1)!==-1||s.indexOf(y,c+1)!==-1)
  throw Error('TEST414: TEST378 native Up/Down plan_step contract changed.');
 s=s.slice(0,b)+' lda fine_x\n sta next_fx\n'+s.slice(c);
 // Save original X camera (starts at window.x-area.x=6), never move it;
 // this is a vertical screen shift, *not* a diagonal.
 return s;
}
function assemble(self,source){
 var a=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!a||!a.assemble)throw Error('TEST414: C64 assembler unavailable.');
 var result=a.assemble(source,0x0801);
 if(!result||!result.success)throw Error('TEST414: assembler '+(result&&result.errors||[]).map(function(e){return e.message||String(e);}).join('; '));
 var memory=a.getMemory(),prg=new Uint8Array(2+result.end-result.start);
 prg[0]=result.start&255;prg[1]=(result.start>>8)&255;
 for(var n=result.start;n<result.end;n++)prg[2+n-result.start]=memory[n]&255;
 self.prg=prg;
 return prg;
}
function build(self,c){
 var p=c.p,exact=sourceLayer(p),v=virtual(self,c,exact),plan=D.collect(v);
 if(!plan||!plan.frames||plan.frames.length!==p.fs.length||
  plan.bytesPerBank>0x3000)
  throw Error('TEST414: 9-frame 48x28 map exceeds verified memory budget.');
 if(plan.frames.some(function(f,i){return f.bank!==1||f.group||
  f.areaWidth!==(i===c.last?48:40)||
  f.areaHeight!==(i===c.last?28:25)}))
  throw Error('TEST414: source map geometry changed during collection.');
 var items=plan.frames.map(function(data,i){
  var fr=p.fs[i],window=fr.ricoWindowDimensionV1,
    area=i===c.last?fr.ricoScrollAreaV1:{x:window.x,y:window.y,width:40,height:25};
  if(data.rowStride<data.areaWidth||data.map.length!==data.rowStride*data.areaHeight)
   throw Error('TEST414: inconsistent frame '+(i+1)+' data.');
  return{data:data,rect:area};
 });
 var repack=R.commonRepack(Object.assign({},p,{layer:exact}),items),code=D.build(plan);
 code=R.patchDiagonal(code,repack.palette);
 code=verticalOnly(code);
 var prg=assemble(self,code);
 state.last={route:'TEST414 ECM 52x28 real scroll -> TEST378 40x25 VIC viewport',
  frames:p.fs.length,direction:c.scroll,screen:[p.width,p.height],
  editorWindow:[40,28],vicWindow:[40,25],sourceArea:[48,28],
  viewportStart:[6,0],pixels:c.pixels,ticks:c.ticks,
  sourceBytesPerBank:plan.bytesPerBank,colors:repack.palette,
  physicalGlyphs:repack.glyphs,prgBytes:prg.length};
 return prg;
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype)return false;
 var old=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var c=candidate(this);
  if(!c){state.delegated++;return old.apply(this,arguments);}
  state.attempts++;state.status='BUILDING';state.error=null;
  try{
   effects(c.p,args);
   var prg=build(this,c);
   if(!args||args.download!==false){
    if(typeof window.download!=='function')throw Error('TEST414: download is unavailable.');
    window.download(prg,'RICO_TEST414_ECM_'+c.scroll.toUpperCase()+'_52X28.prg','application/prg');
   }
   state.success++;state.status='ASSEMBLED / VICE PENDING';
   return prg;
  }catch(e){
   state.status='ERROR';state.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST414]',e);
   if(window.alert)window.alert('TEST414 ECM 52x28: '+state.error);
   return false;
  }
 };
 return true;
}
window.RICO_TEST414_ECM_52X28={
 state:state,candidate:candidate,sourceLayer:sourceLayer,virtual:virtual,verticalOnly:verticalOnly,
 build:build,install:install};
install();
})();
