/* TEST407C — C64 ECM for the verified TEST168 40xN large vertical
 * Up/Down engine. Uses the existing exporter's big-map scheduler and its
 * optimized color compositor, changing only screen-code background selectors,
 * glyph allocation, and VIC ECM registers.
 * No separate map-speed algorithms or dropped animation groups.
 */
(function(){
'use strict';
if(window.RICO_TEST407_VERTICAL_ECM)return;
var V=window.RICO_TEST168_PRG_LARGE_MAP,
    status={version:'407C',status:'READY',attempts:0,success:0,last:null,error:null};
function h(v){return '$'+('0'+(v&255).toString(16)).slice(-2);}
function color(v,label){v=Number(v);
 if(!Number.isInteger(v)||v<0||v>15)throw Error('TEST407 large vertical: invalid '+label+' '+v);
 return v;
}
function bg(layer,mode,cell,frame){
 var base=color(layer.getBackgroundColor(frame),'global background'),
     t=Number(cell.t),raw=cell.bc;
 if(raw===undefined||raw===null||raw===false||raw===-1){
  if(mode==='c64ecm'&&t>=64){
   var n=(t>>6)&3;
   return color(layer.getC64ECMColor&&layer.getC64ECMColor(n,frame),'native ECM background');
  }
  return base;
 }
 if(mode==='c64ecm'&&Number(raw)>=0&&Number(raw)<=3){
  if(Number(raw)===0)return base;
  return color(layer.getC64ECMColor&&layer.getC64ECMColor(Number(raw),frame),'ECM slot');
 }
 return color(raw,'cell background');
}
function candidate(self){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,
  layer=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!V||!V.buildSource||!g||!fs||fs.length!==1||!g.getGridWidth||!g.getGridHeight||
    g.getGridWidth()!==40||g.getGridHeight()<=25||!layer||!layer.getCell)return null;
 var cfg=fs[0]&&fs[0].ricoMapScrollV1||{},mode=layer.getScreenMode&&layer.getScreenMode();
 if((cfg.type!=='up'&&cfg.type!=='down')||(mode!=='c64standard'&&mode!=='c64ecm'))
  return null;
 return{ed:ed,frame:fs[0],layer:layer,mode:mode,type:cfg.type};
}
function remap(d,profile){
 if(!d||!d.map||d.width!==40||d.height<=25||d.map.length!==d.height*40||
    d.type!==profile.type||d.bank!==1||!d.editor)
  throw Error('TEST407 large vertical: 40xN geometry/BANK1 mismatch.');
 var ts=profile.layer.getTileSet(),record=ts.getDocRecord&&ts.getDocRecord(),
     settings=record&&record.data||{},groups=settings.ricoGroupAnimationsV1||{},
     banks=[ts.tileData,settings.ricoCharsetBank2&&settings.ricoCharsetBank2.tileData];
 if(Object.keys(groups).some(function(k){return Array.isArray(groups[k])&&groups[k].some(function(q){return q&&q.type;});})||
    banks.some(function(bank){return bank&&bank.some(function(t){var a=t&&t.props&&t.props.animated;
     return a!==null&&a!==undefined&&a!==false&&a!==''&&a!=='none';});})||
    d.anim175&&((d.anim175.records&&d.anim175.records.length)||d.anim175.group||d.anim175.switchTicks))
  throw Error('TEST407 large vertical: Group/Individual animation needs its own ECM combined scheduler.');
 var originals=[],backgrounds=[],counts={},all={},main=color(profile.layer.getBackgroundColor(0),'main');
 all[main]=true;
 for(var y=0;y<d.height;y++)for(var x=0;x<40;x++){
  var c=profile.layer.getCell({frame:0,x:x,y:y})||{},
      t=Number(c.t),id=profile.mode==='c64ecm'?t&63:t;
  if(!Number.isInteger(t)||t<0||t>255)throw Error('TEST407 vertical: bad tile at '+x+','+y);
  var b=bg(profile.layer,profile.mode,c,0);
  originals.push(id);backgrounds.push(b);counts[id]=(counts[id]||0)+1;all[b]=true;
 }
 var found=Object.keys(all).map(Number).sort(function(a,b){return a-b;});
 if(found.length>4)throw Error('TEST407 large vertical: '+found.length+' backgrounds, ECM allows 4.');
 var palette=[main].concat(found.filter(function(v){return v!==main;}));
 while(palette.length<4)palette.push(palette[palette.length-1]);
 var slots={};palette.forEach(function(c,i){if(slots[c]===undefined)slots[c]=i;});
 var glyphs=Object.keys(counts).map(Number).sort(function(a,b){return counts[b]-counts[a]||a-b;});
 var byCode={},seen={},rep=[];
 for(var i=0;i<glyphs.length;i++){
  var id=glyphs[i],key='';
  for(var r=0;r<8;r++)key+=String.fromCharCode(d.bank1[id*8+r],d.bank2[id*8+r]);
  if(seen[key]===undefined){seen[key]=rep.length;rep.push(id);}
  byCode[id]=seen[key];
 }
 if(rep.length>64)throw Error('TEST407 large vertical: '+rep.length+' physical glyph shapes; ECM allows 64.');
 var bank1=new Uint8Array(2048),bank2=new Uint8Array(2048);
 for(var i=0;i<rep.length;i++)for(var r=0;r<8;r++){
  bank1[i*8+r]=d.bank1[rep[i]*8+r];
  bank2[i*8+r]=d.bank2[rep[i]*8+r];
 }
 for(var q=1;q<4;q++){bank1.set(bank1.subarray(0,512),q*512);bank2.set(bank2.subarray(0,512),q*512);}
 for(var i=0;i<d.map.length;i++)d.map[i]=byCode[originals[i]]|(slots[backgrounds[i]]<<6);
 d.bank1=bank1;d.bank2=bank2;d.bg=palette[0];
 return{data:d,palette:palette,glyphs:rep.length,area:d.area.height,dir:d.type};
}
function patch(source,p){
 var from=' lda fine_pos\n and #$07\n ora #'+h(p.data.window.height<=24?0x10:0x18)+'\n sta $d011';
 var to=' lda fine_pos\n and #$07\n ora #'+h(p.data.window.height<=24?0x50:0x58)+'\n sta $d011';
 if(source.split(from).length!==2)
  throw Error('TEST407 vertical: EBCM $D011 fine-phase anchor not found.');
 source=source.replace(from,to);
 var marker=' sta $d021\n';
 if(source.split(marker).length!==2)
  throw Error('TEST407 vertical: $D021 init anchor missing.');
 var addon=' lda #'+h(p.palette[1])+'\n sta $d022\n'+
  ' lda #'+h(p.palette[2])+'\n sta $d023\n'+
  ' lda #'+h(p.palette[3])+'\n sta $d024\n';
 return source.replace(marker,marker+addon);
}
function install(){
 if(typeof ToPRGAdv==='undefined'||!ToPRGAdv.prototype||!V)return false;
 var prev=ToPRGAdv.prototype.createPRG;
 ToPRGAdv.prototype.createPRG=function(args){
  var p=candidate(this),oldBuild=V.buildSource,that=this;
  if(!p)return prev.apply(this,arguments);
  var sid=window.RICO_TEST402_DIRECT_ECM;
  if(sid&&sid.sidActive&&sid.sidActive(args||{})){
   status.status='BLOCKED SID';status.error='TEST407 vertical + SID not verified';
   if(window.alert)window.alert(status.error);
   return false;
  }
  status.attempts++;status.error=null;status.status='BUILDING';
  var built=0,ctx=null;
  V.buildSource=function(data){
   var converted=remap(data,p);ctx=converted;
   var out=patch(oldBuild(converted.data),converted);
   built++;return out;
  };
  try{
   var prg=prev.apply(that,arguments);
   if(prg===false||built<1){
    status.status='FAILED';
    status.error='Vertical exporter did not use the selected TEST168 ECM path.';
    return false;
   }
   status.success++;status.status='ASSEMBLED / VICE PENDING';
   status.last={direction:p.type,backgrounds:ctx&&ctx.palette,glyphs:ctx&&ctx.glyphs,areaHeight:ctx&&ctx.area};
   return prg;
  }catch(e){
   status.status='FAILED';status.error=String(e&&e.message||e);
   if(window.console&&window.console.error)window.console.error('[TEST407 large vertical]',e);
   if(window.alert)window.alert('TEST407 large vertical: '+status.error);
   return false;
  }finally{V.buildSource=oldBuild;}
 };
 return true;
}
window.RICO_TEST407_VERTICAL_ECM={state:status,candidate:candidate,remap:remap,patch:patch,install:install};
install();
})();
