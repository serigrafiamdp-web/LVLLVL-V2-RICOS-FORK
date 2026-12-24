/* TEST466 — bounded charset worker for the existing synchronized Map Scroll engines. */
(function(){
'use strict';
if(window.RICO_GROUP466)return;
function b(n){return '$'+(n&255).toString(16).padStart(2,'0');}
function a(n){return '$'+(n&65535).toString(16).padStart(4,'0');}
function mod(n,m){return (n%m+m)%m;}
function gcd(a,b){while(b){var r=a%b;a=b;b=r;}return a;}
function plan(ts){
 var rec=ts&&ts.getDocRecord&&ts.getDocRecord(),data=rec&&rec.data||{},store=data.ricoGroupAnimationsV1||{},one=store.bank1||[],two=store.bank2||[];
 if(!one.length&&!two.length)return {present:false,ok:true,cycles:0};
 function no(reason){return {present:true,ok:false,reason:reason};}
 if(one.length!==1||two.length)return no('requires one BANK 1 group');
 var g=one[0],w=Number(g.widthTiles),h=Number(g.heightTiles),ticks=Number(g.ticksPerFrame),step=Number(g.pixelsPerTick),type=g.type;
 var ping=/^(pingpong|ondas)-(left|right|up|down)$/.test(type),dir=type.replace(/^(pingpong|ondas)-/,'');
 if(!['left','right','up','down'].includes(dir))return no('unsupported group direction');
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16||!Number.isInteger(ticks)||ticks<1||ticks>255||!Array.isArray(g.cells)||g.cells.length!==w*h)return no('group dimensions or cadence outside scope');
 if(g.pixelsPerTick==null)step=(dir==='left'||dir==='right')?4:(w===2&&h===8&&ticks===1?1:2);
 if(!Number.isInteger(step)||step<1||step>8)return no('group step invalid');
 var W=w*8,H=h*8,dx=dir==='left'?1:dir==='right'?-1:0,dy=dir==='up'?1:dir==='down'?-1:0,len=dx?W:H,cycle=ping?2*(len-1):len,period=cycle/gcd(cycle,step),grid=new Uint8Array(W*H),seen=new Set(),positions=new Set(),cells=[];
 for(var c of g.cells){var x=Number(c.x),y=Number(c.y),id=Number(c.tile),p=ts.tileData[id]&&ts.tileData[id].data&&ts.tileData[id].data[0];
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=w||y>=h||!Number.isInteger(id)||id<0||id>255||seen.has(id)||positions.has(y*w+x)||!p||p.length!==64)return no('group must use distinct glyphs in a complete rectangle');
  seen.add(id);positions.add(y*w+x);cells.push({x:x,y:y,id:id,protect:store.animateEmptyCharacters!==true&&!p.some(Boolean)});
  for(var yy=0;yy<8;yy++)for(var xx=0;xx<8;xx++)grid[(y*8+yy)*W+x*8+xx]=p[yy*8+xx]?1:0;
 }
 var phaseIndex=Array.from({length:period},function(_,k){var phase=mod(k*step,cycle);return ping&&phase>=len?cycle-phase:phase;});
 var phases=Array.from(new Set(phaseIndex));phaseIndex=phaseIndex.map(function(p){return phases.indexOf(p);});
 var tables=[],writes=[],keys=new Map();
 for(var cell of cells){if(cell.protect)continue;for(var row=0;row<8;row++){
  var values=[];for(var k=0;k<phases.length;k++){var v=0,phase=phases[k];for(var bit=0;bit<8;bit++){var sx=cell.x*8+bit+dx*phase,sy=cell.y*8+row+dy*phase;if(ping&&(sx<0||sx>=W||sy<0||sy>=H))continue;if(grid[mod(sy,H)*W+mod(sx,W)])v|=128>>bit;}values.push(v);}
  if(values.every(function(v){return v===values[0];}))continue;
  var key=values.join(','),idx=keys.get(key);if(idx===undefined){idx=tables.length;keys.set(key,idx);tables.push(values);}writes.push({addr:0x3000+cell.id*8+row,table:idx});
 }}
 var cycles=90+writes.length*9,size=90+writes.length*6+tables.length*phases.length+period;
 if(cycles>1250||size>6000)return no('group worker exceeds conservative cycle or memory budget');
 return {present:true,ok:true,cycles:cycles,size:size,period:period,ticks:ticks,step:step,type:type,cells:cells.length,tables:tables,writes:writes,phaseIndex:phaseIndex};
}
function emit(p){
 if(!p||!p.present||!p.ok)return [];
 var out=['group466_tick',' dec group466_counter',' beq group466_step',' rts','group466_step',' lda #'+b(p.ticks),' sta group466_counter',' ldx group466_phase',' inx',' cpx #'+b(p.period),' bcc group466_next',' ldx #$00','group466_next',' stx group466_phase',' lda group466_index,x',' tax'];
 p.writes.forEach(function(w){out.push(' lda group466_data'+w.table+',x',' sta '+a(w.addr));});
 out.push(' rts','group466_counter','!byte '+b(p.ticks),'group466_phase','!byte $00');
 out.push('group466_index');for(var j=0;j<p.phaseIndex.length;j+=16)out.push('!byte '+p.phaseIndex.slice(j,j+16).map(b).join(','));
 p.tables.forEach(function(t,i){out.push('group466_data'+i);for(var j=0;j<t.length;j+=16)out.push('!byte '+t.slice(j,j+16).map(b).join(','));});
 return out;
}
window.RICO_GROUP466={plan:plan,emit:emit};
})();
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined')return;
var previous=ToPRGAdv.prototype.createPRG;
var state={test:431,route:'DELEGATE',lastError:'',exports:0,mode:'',colorPatches:0,sourceBytes:0};
var DIR={
 'right':[1,0,0],'left':[-1,0,0],'down':[0,1,0],'up':[0,-1,0],
 'pingpong-right':[1,0,1],'pingpong-left':[-1,0,1],
 'pingpong-down':[0,1,1],'pingpong-up':[0,-1,1],
 'down-right':[1,1,0],'down-left':[-1,1,0],
 'up-right':[1,-1,0],'up-left':[-1,-1,0],
 'diag-down-right':[1,1,0],'diag-down-left':[-1,1,0],
 'diag-up-right':[1,-1,0],'diag-up-left':[-1,-1,0]
};
function B(n){return '$'+('0'+(n&255).toString(16)).slice(-2);}
function A(n){return '$'+('0000'+(n&65535).toString(16)).slice(-4);}
function mod(n,d){return (n%d+d)%d;}
function bytes(out,src){for(var i=0;i<src.length;i+=16){
 var c=[];for(var j=i;j<src.length&&j<i+16;j++)c.push(B(src[j]));
 out.push('!byte '+c.join(','));
}}
function rect(r){return !r||Number(r.x||0)===0&&Number(r.y||0)===0&&
 Number(r.width)===40&&Number(r.height)===25;}
function hasAnimation(ts){
 if(!ts)return true;
 var rec=ts.getDocRecord&&ts.getDocRecord(),dt=rec&&rec.data||{},
 g=dt.ricoGroupAnimationsV1||{};
 if((g.bank1&&g.bank1.length||g.bank2&&g.bank2.length)&&!window.RICO_GROUP466.plan(ts).ok)return true;
 if(ts.getAnimatedType)for(var i=0;i<256;i++){
 var x=ts.getAnimatedType(i);
 if(x!==false&&x!==null&&x!==undefined&&x!=='')return true;
 }
 return false;
}
function eligible(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fr=g&&g.frames,
 l=ed&&ed.layers&&ed.layers.getSelectedLayerObject&&ed.layers.getSelectedLayerObject();
 if(!fr||fr.length!==1||!l||!g.getGridWidth||!g.getGridHeight||
 g.getGridWidth()!==40||g.getGridHeight()!==25)return false;
 var f=fr[0],c=f&&f.ricoMapScrollV1||{},t=String(c.type||'').toLowerCase();
 var px=Number(c.pixelsPerStep),fine446=px===4&&['left','right','up','down'].includes(t);
 if(!DIR[t]||(px!==8&&!fine446)||
 !Number.isInteger(Number(c.ticksPerStep))||Number(c.ticksPerStep)<1||
 Number(c.ticksPerStep)>255||Number(f.charsetBank||1)!==1||
 !rect(f.ricoWindowDimensionV1)||!rect(f.ricoScrollAreaV1))return false;
 if(!l.getType||l.getType()!=='grid'||!l.getCell||!l.getScreenMode||
 ['c64standard','textmode'].indexOf(l.getScreenMode())<0)return false;
 if(args&&((args.mode&&args.mode!=='standard'&&args.mode!=='c64standard')||
 args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))return false;
 var sid=window.RICO_TEST207_ORIGINAL_SID,st=sid&&sid.getState&&sid.getState();
 if(st&&st.enabled)return false;
 if(fine446){
  if(args&&args.type&&args.type!=='prg')return false;
  if(l.getColorPerMode&&l.getColorPerMode()!=='cell')return false;
  if(l.getBlockModeEnabled&&l.getBlockModeEnabled())return false;
  var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0));
  for(var i=0;i<1000;i++){
   var cell=l.getCell({x:i%40,y:(i/40)|0,frame:0});
   if(!cell||cell.fh||cell.fv||cell.rz||
      (cell.bc!=null&&Number(cell.bc)>=0&&Number(cell.bc)!==bg))return false;
  }
 }
 var ts=l.getTileSet&&l.getTileSet();
 if(ts){var gp=window.RICO_GROUP466.plan(ts);if(gp.present){if(!gp.ok||!['left','right','up','down'].includes(t)||!ed.layers.getLayers||ed.layers.getLayers().filter(function(k){return k&&k.type==='grid';}).length!==1||l.getColorPerMode&&l.getColorPerMode()!=='cell'||l.getBlockModeEnabled&&l.getBlockModeEnabled()||args&&args.type&&args.type!=='prg')return false;var bg466=Number(l.getBackgroundColor(0));for(var i466=0;i466<1000;i466++){var c466=l.getCell({x:i466%40,y:(i466/40)|0,frame:0});if(!c466||c466.fh||c466.fv||c466.rx||c466.ry||c466.rz||(c466.bc!=null&&Number(c466.bc)>=0&&Number(c466.bc)!==bg466))return false;}}}
 return !!(ts&&ts.tileData&&ts.tileData.length>=256&&ts.getTileWidth&&
 ts.getTileHeight&&ts.getTileWidth()===8&&ts.getTileHeight()===8&&!hasAnimation(ts));
}
function collect(self){
 var ed=self.editor,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),
 cfg=ed.graphic.frames[0].ricoMapScrollV1,kind=String(cfg.type).toLowerCase(),
 v=DIR[kind],chars=new Uint8Array(1024),colors=new Uint8Array(1024),
 charset=new Uint8Array(2048),used=new Uint8Array(256);
 for(var i=0;i<1000;i++){
 var c=l.getCell({x:i%40,y:(i/40)|0,frame:0}),t=Number(c&&c.t),fc=Number(c&&c.fc);
 if(!Number.isInteger(t)||t<0||t>255||!Number.isInteger(fc)||fc<0||fc>15)
 throw Error('TEST431 invalid glyph/color at '+i);
 chars[i]=t;colors[i]=fc;used[t]=1;
 }
 var blank=0;
 if(v[2]){
 blank=-1;for(var k=255;k>=0;k--)if(!used[k]){blank=k;break;}
 if(blank<0)throw Error('TEST431 no unused blank glyph');
 }
 for(var i=0;i<256;i++){
 if(v[2]&&i===blank)continue;
 var glyph=ts.tileData[i],p=glyph&&glyph.data&&glyph.data[0];
 if(!p||p.length!==64){if(used[i])throw Error('TEST431 missing glyph '+i);continue;}
 for(var y=0;y<8;y++){
 var n=0;for(var x=0;x<8;x++)if(p[8*y+x])n|=128>>x;
 charset[8*i+y]=n;
 }
 }
 var bg=Number(l.getBackgroundColor&&l.getBackgroundColor(0)),
 border=Number(l.getBorderColor&&l.getBorderColor(0));
 if(!Number.isInteger(bg)||bg<0||bg>15)bg=0;
 if(!Number.isInteger(border)||border<0||border>15)border=bg;
 return {kind:kind,dx:v[0],dy:v[1],ping:!!v[2],
 ticks:Number(cfg.ticksPerStep),pixels:Number(cfg.pixelsPerStep),chars:chars,colors:colors,charset:charset,
 blank:blank,bg:bg,border:border,group466:window.RICO_GROUP466.plan(ts)};
}
function screenRule(d,dx,dy,x,y){
 var sx=x-dx,sy=y-dy;
 if(!d.ping)return{type:'mem',offset:40*mod(sy,25)+mod(sx,40)};
 if(sx>=0&&sx<40&&sy>=0&&sy<25)return{type:'mem',offset:40*sy+sx};
 if(dx===d.dx&&dy===d.dy)return{type:'blank'};
 if(d.dx!==0)return{type:'restorecol',row:y};
 return{type:'restorerow',col:x};
}
function patchRecords(d,dx,dy){
 var p=[];
 for(var y=0;y<25;y++)for(var x=0;x<40;x++){
 var px=x+dx,py=y+dy,old;
 if(d.ping&&(px<0||px>=40||py<0||py>=25))old=0;
 else old=d.colors[40*mod(py,25)+mod(px,40)];
 var color=d.colors[40*y+x];if(color!==old)p.push({x:x,y:y,color:color});
 }
 if(d.ping&&(dx===d.dx&&dy===d.dy)){
 if(dx===1)for(var y=0;y<25;y++)if(d.colors[40*y]!==0)p.push({x:-1,y:y,color:0});
 if(dx===-1)for(var y=0;y<25;y++)if(d.colors[40*y+39]!==0)p.push({x:40,y:y,color:0});
 if(dy===1)for(var x=0;x<40;x++)if(d.colors[x]!==0)p.push({x:x,y:-1,color:0});
 if(dy===-1)for(var x=0;x<40;x++)if(d.colors[960+x]!==0)p.push({x:x,y:25,color:0});
 }
 return p;
}
function emitScreen(out,d,from,to,dx,dy,label){
 out.push(label);
 var back=d.ping&&(dx!==d.dx||dy!==d.dy);
 if(back&&d.dx){
  if(d.dx>0)out.push(' lda #$27',' sec',' sbc nextX',' tax');
  else out.push(' ldx nextX');
 }
 if(back&&d.dy){
  if(d.dy>0)out.push(' lda #$18',' sec',' sbc nextY',' tax');
  else out.push(' ldx nextY');
  out.push(' lda origRowLo,x',' sta $40',' lda origRowHi,x',' sta $41');
 }
 for(var y=0;y<25;y++)for(var x=0;x<40;x++){
 var r=screenRule(d,dx,dy,x,y);
 if(r.type==='mem')out.push(' lda '+A(from+r.offset));
 else if(r.type==='blank')out.push(' lda #'+B(d.blank));
 else if(r.type==='restorecol')out.push(' lda '+A(0x4000+40*y)+',x');
 else out.push(' ldy #'+B(x),' lda ($40),y');
 out.push(' sta '+A(to+40*y+x));
 }
 out.push(' rts');
}
// All rows of Color RAM are addressed using 25 ZP pointer pairs.
// The screen's x-offset is folded into these pointers once in main.
// Therefore each raster color change is an LDA #colour + STA (zp),Y.
function ptrs(out,d){
 out.push('prepare_ptrs431');
 for(var v=0;v<25;v++){
 var label='ptr431_'+v;
 if(d.ping&&d.dy!==0){
  if(d.dy>0)out.push(' lda nextY',' clc',' adc #'+B(v));
  else out.push(' lda #'+B(v),' sec',' sbc nextY');
  out.push(' cmp #$19',' bcc '+label+'_valid',
   ' lda #$00',label+'_valid');
 }else{
  out.push(' lda nextY',' clc',' adc #'+B(v));
  out.push(' cmp #$19',' bcc '+label+'_valid',
   ' sec',' sbc #$19',label+'_valid');
 }
 out.push(' tax',' lda rowLo,x');
 if(d.ping&&d.dx<0)out.push(' sec',' sbc nextX');
 else out.push(' clc',' adc nextX');
 out.push(' sta '+B(0x80+2*v),' lda rowHi,x');
 if(d.ping&&d.dx<0)out.push(' sbc #$00');
 else out.push(' adc #$00');
 out.push(' sta '+B(0x81+2*v));
 out.push(' lda '+B(0x80+2*v),' sec',' sbc #$28',
 ' sta '+B(0xb2+2*v),
 ' lda '+B(0x81+2*v),' sbc #$00',
 ' sta '+B(0xb3+2*v));
 }
 if(d.ping&&d.dy){
  if(d.dy>0)out.push(' lda nextY',' sec',' sbc #$01');
  else out.push(' lda #$19',' sec',' sbc nextY');
  out.push(' tax',' lda rowLo,x',' sta $e4',
   ' lda rowHi,x',' sta $e5');
 }
 out.push(' rts');
}
// TEST465: group writes by color inside a column. The set of addresses is
// unchanged. A is loaded once per distinct color; Y and wrap pointers are fixed.
function grouped465(out,cells,base){
 var groups=Array.from({length:16},function(){return [];});
 cells.forEach(function(c){groups[c.color].push(c);});
 groups.forEach(function(cs,k){if(!cs.length)return;out.push(' lda #'+B(k));cs.forEach(function(c){out.push(' sta ('+B(base+2*c.y)+'),y');});});
}
function colorBudget465(d,dx,dy){
 var p=patchRecords(d,dx,dy),cycles=6;
 if(d.ping)return p.length*(d.dy?10:9)+800;
 for(var u=0;u<40;u++){
  var cs=p.filter(function(c){return c.x===u;});if(!cs.length)continue;
  // Worst of both column paths, including branch page-cross penalty.
  cycles+=(dx?16:2)+6*cs.length+2*new Set(cs.map(function(c){return c.color;})).size;
 }
 // reserve for IRQ entry/exit, screen-register writes and raster margin.
 return cycles+400;
}
function emitColors(out,d,dx,dy,label){
 var patches=patchRecords(d,dx,dy),normal=!d.ping;
 out.push(label);
 if(d.ping&&d.dy!==0){
  // Whole-row clipping once per original row, not once per cell.
  for(var v=-1;v<=25;v++){
   var cells=patches.filter(function(p){return p.y===v;});
   if(!cells.length)continue;
   var lab=label+'_v'+(v<0?'n':v);
   if(v>=0&&v<25){
    if(d.dy>0)out.push(' lda nextY',' cmp #'+B(25-v));
    else out.push(' lda nextY',' cmp #'+B(v+1));
    // Skip the entire row using JMP; an 8-bit relative branch cannot
    // jump across 40 full-color 6502 writes.
    out.push(' bcc '+lab+'_in',' jmp '+lab+'_end',lab+'_in');
   }
   for(var j=0;j<cells.length;j++){
    out.push(' ldy #'+B(cells[j].x),' lda #'+B(cells[j].color),
      ' sta ('+B(v<0||v===25?0xe4:0x80+2*v)+'),y');
   }
   if(v>=0&&v<25)out.push(lab+'_end');
  }
 }else{
  for(var u=-1;u<=40;u++){
   var cells=patches.filter(function(p){return p.x===u;});
   if(!cells.length)continue;
   var lab=label+'_u'+(u<0?'n':u);
   if(u===-1){
    out.push(' ldy #$27');
    for(var j=0;j<cells.length;j++)out.push(' lda #'+B(cells[j].color),
       ' sta ('+B(0xb2+2*cells[j].y)+'),y');
    continue;
   }
   if(u===40){
    out.push(' ldy #$28');
    for(var j=0;j<cells.length;j++)out.push(' lda #'+B(cells[j].color),
       ' sta ('+B(0x80+2*cells[j].y)+'),y');
    continue;
   }
   if(d.dx){
    if(d.ping){
     if(d.dx>0)out.push(' lda nextX',' cmp #'+B(40-u));
     else out.push(' lda nextX',' cmp #'+B(u+1));
     // A color column can have up to 25 writes; skip via a long JMP,
     // never a branch whose +/-127 byte range depends on the artwork.
     out.push(' bcc '+lab+'_in',' jmp '+lab+'_end',lab+'_in');
    }else out.push(' lda nextX',' cmp #'+B(40-u),
      ' bcc '+lab+'_direct',' jmp '+lab+'_wrapped',lab+'_direct');
   }
   out.push(' ldy #'+B(u));
   if(!d.ping)grouped465(out,cells,0x80);
   else for(var j=0;j<cells.length;j++){
    var cell=cells[j];
    out.push(' lda #'+B(cell.color),
     ' sta ('+B(0x80+2*cell.y)+'),y');
   }
   if(d.dx&&!d.ping){
    out.push(' jmp '+lab+'_end',lab+'_wrapped',' ldy #'+B(u));
    grouped465(out,cells,0xb2);
   }
   if(d.dx)out.push(lab+'_end');
  }
 }
 out.push(' rts');
 return patches.length;
}
function build(d){
 var directions=d.ping?[[d.dx,d.dy],[-d.dx,-d.dy]]:[[d.dx,d.dy]],out=[
 '; TEST431 unified raster-synced C64 8px map scroll',
 '*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000','start431',
 ' sei',' lda #$35',' sta $01',
 ' lda $dd00',' ora #$03',' sta $dd00',
 ' lda #$7f',' sta $dc0d',' sta $dd0d',
 ' lda $dc0d',' lda $dd0d',
 ' lda #$00',' sta $d015',' sta front431',' sta posX',
 ' sta posY',' sta ready431',' sta reversed431',' sta tick431',
 ' lda #'+B(d.bg),' sta $d021',
 ' lda #'+B(d.border),' sta $d020',
 ' lda #$1b',' sta $d011',
 ' lda #$08',' sta $d016',
 ' ldx #$00','init431',
 ' lda $4000,x',' sta $0400,x',
 ' lda $4100,x',' sta $0500,x',
 ' lda $4200,x',' sta $0600,x',
 ' lda $4300,x',' sta $0700,x',
 ' lda $4400,x',' sta $d800,x',
 ' lda $4500,x',' sta $d900,x',
 ' lda $4600,x',' sta $da00,x',
 ' lda $4700,x',' sta $db00,x',
 ' inx',' bne init431',
 ' lda #$1c',' sta $d018',
 ' lda #$fa',' sta $d012',
 ' lda #<irq431',' sta $fffe',
 ' lda #>irq431',' sta $ffff',
 ' lda #$01',' sta $d019',' sta $d01a',
 ' cli',
 'main431',' lda ready431',' bne main431',
 ' jsr choose431',' jsr prepare_ptrs431',
 ' jsr render431',' lda #$01',' sta ready431',
 ' jmp main431',
 'irq431',' pha',' txa',' pha',' tya',' pha',
 ' lda #$01',' sta $d019',
 ...(d.group466&&d.group466.present?[' jsr group466_tick']:[]),
 ' inc tick431',' lda tick431',' cmp #'+B(d.ticks),
 ' bcc irq431_end',
 ' lda ready431',' beq irq431_end',
 ' lda #$00',' sta tick431',
 ' lda reversedNext431',' beq color431_forward'
 ];
 if(d.ping)out.push(' jsr color431_b',' jmp color431_end');
 else out.push(' jmp color431_forward');
 out.push('color431_forward',' jsr color431_f','color431_end',
 ' lda nextX',' sta posX',
 ' lda nextY',' sta posY',
 ' lda reversedNext431',' sta reversed431',
 ' lda front431',' eor #$01',' sta front431',
 ' bne flip431_b',
 ' lda #$1c',' sta $d018',' jmp flip431_end',
 'flip431_b',' lda #$2c',' sta $d018',
 'flip431_end',' lda #$00',' sta ready431',
 'irq431_end',' pla',' tay',' pla',' tax',' pla',' rti',
 'choose431'
 );
 if(d.ping){
  var limit=d.dx?40:25;
  out.push(' lda '+(d.dx?'posX':'posY'),
  ' bne choose431_notzero',
  ' lda #$00',' sta reversedNext431',
  ' jmp choose431_set',
  'choose431_notzero',
  ' cmp #'+B(limit),' bne choose431_middle',
  ' lda #$01',' sta reversedNext431',
  ' jmp choose431_set',
  'choose431_middle',' lda reversed431',
  ' sta reversedNext431','choose431_set');
 }else out.push(' lda #$00',' sta reversedNext431');
 out.push(' lda posX',' sta nextX',' lda posY',' sta nextY');
 if(d.ping)out.push(' lda reversedNext431',
   ' bne choose431_back',' jsr advance431_f',' rts',
   'choose431_back',' jsr advance431_b',' rts');
 else out.push(' jsr advance431_f',' rts');
 function advance(dx,dy,label){
  out.push(label);
  function axis(delta,name,bound,suffix){
   if(!delta)return;
   if(d.ping){out.push(label==='advance431_f'?' inc '+name:' dec '+name);return;}
   if(delta>0)out.push(' inc '+name,' lda '+name,
     ' cmp #'+B(bound),' bne '+label+suffix+'_done',
     ' lda #$00',' sta '+name,label+suffix+'_done');
   else out.push(' lda '+name,' bne '+label+suffix+'_dec',
     ' lda #'+B(bound),' sta '+name,label+suffix+'_dec',' dec '+name);
  }
  axis(dx,'nextX',40,'x');axis(dy,'nextY',25,'y');out.push(' rts');
 }
 advance(d.dx,d.dy,'advance431_f');
 if(d.ping)advance(-d.dx,-d.dy,'advance431_b');
 out.push('render431');
 if(d.ping)out.push(' lda reversedNext431',' bne render431_back');
 out.push(' lda front431',' bne render431_fb',
   ' jsr copy431_f_800',' rts',
   'render431_fb',' jsr copy431_f_400',' rts');
 if(d.ping)out.push('render431_back',
   ' lda front431',' bne render431_bb',
   ' jsr copy431_b_800',' rts',
   'render431_bb',' jsr copy431_b_400',' rts');
 ptrs(out,d);
 out.push('front431','!byte $00','ready431','!byte $00',
 'tick431','!byte $00','posX','!byte $00','posY','!byte $00',
 'nextX','!byte $00','nextY','!byte $00',
 'reversed431','!byte $00','reversedNext431','!byte $00','rowLo');
 var lows=[],highs=[];
 for(var i=0;i<25;i++){lows.push((0xd800+40*i)&255);highs.push((0xd800+40*i)>>8);}
 bytes(out,lows);out.push('rowHi');bytes(out,highs);
 lows=[];highs=[];
 for(var i=0;i<25;i++){lows.push((0x4000+40*i)&255);highs.push((0x4000+40*i)>>8);}
 out.push('origRowLo');bytes(out,lows);out.push('origRowHi');bytes(out,highs);
 out.push('test431_signature','!byte $52,$49,$43,$4f,$34,$33,$31');
 out.push('test431_core_end','*=$3000');bytes(out,d.charset);
 out.push('*=$4000');bytes(out,d.chars);
 out.push('*=$4400');bytes(out,d.colors);
 out.push('*=$4800');
 for(var i=0;i<directions.length;i++){
  var dx=directions[i][0],dy=directions[i][1],tag=i?'b':'f';
  emitScreen(out,d,0x0400,0x0800,dx,dy,'copy431_'+tag+'_800');
  emitScreen(out,d,0x0800,0x0400,dx,dy,'copy431_'+tag+'_400');
 }
 var colorCount=0;
 for(var i=0;i<directions.length;i++){
  colorCount+=emitColors(out,d,directions[i][0],directions[i][1],
    'color431_'+(i?'b':'f'));
 }
 if(d.group466&&d.group466.present)out.push.apply(out,window.RICO_GROUP466.emit(d.group466));
 out.push('test431_speed_end');
 // TEST432: the bundled LVLLVL assembler inadvertently alerts the decimal
 // value for literal indirect-Y addresses, e.g. ($98),Y => alert(152).
 // Symbolic zero-page aliases produce identical machine code, zero popups.
 var aliasText431='';
 for(var zp431=0;zp431<256;zp431++){
   var hx431=zp431.toString(16).padStart(2,'0');
   aliasText431+='ZP431_'+hx431.toUpperCase()+'=$'+hx431+'\n';
 }
 var source431=out.join('\n')+'\n';
 // TEST446: 4px horizontal fine scroll, 38-column hardware clipping.
 // Prepare the next coarse screen immediately, keep it hidden through the
 // first half-step, and commit sparse colors + screen + phase at raster 252.
 // Do not modify the established 8px code path.
 if(d.pixels===4&&!d.ping&&((!!d.dx)!=(!!d.dy))){
  function once446(a,z){
   if(source431.split(a).length!==2)throw Error('TEST446 missing ASM anchor '+a);
   source431=source431.replace(a,z);
  }
  var initial446=(d.dx||d.dy)>0?'$00':'$07';
  var phaseReg465=d.dx?' sta $d016':' ora #$10\n sta $d011';
  if(d.dx)once446(' lda #$08\n sta $d016',' lda #'+initial446+'\n sta fine446\n sta $d016');
  else once446(' lda #$1b\n sta $d011',' lda #'+initial446+'\n sta fine446\n'+phaseReg465);
  once446(' lda #$fa\n sta $d012',' lda #$fc\n sta $d012');
  once446(' inc tick431\n lda tick431\n cmp #'+B(d.ticks)+'\n bcc irq431_end\n lda ready431\n beq irq431_end',
   ' lda tick431\n cmp #'+B(d.ticks)+'\n bcs fineTick446\n inc tick431\n lda tick431\n cmp #'+B(d.ticks)+'\n bcs fineTick446\n jmp irq431_end\nfineTick446\n lda fine446\n'+
   ((d.dx||d.dy)>0?' clc\n adc #$04\n cmp #$08\n bcc fineOnly446\n sec\n sbc #$08':' sec\n sbc #$04\n bcs fineOnly446\n clc\n adc #$08')+
   '\n sta fineNext446\n lda ready431\n bne fineCommit446\n jmp irq431_end\nfineOnly446\n sta fine446\n'+phaseReg465+'\n lda #$00\n sta tick431\n jmp irq431_end\nfineCommit446');
  once446('flip431_end\n lda #$00\n sta ready431','flip431_end\n lda fineNext446\n sta fine446\n'+phaseReg465+'\n lda #$00\n sta ready431');
  once446('rowLo\n','fine446\n!byte $00\nfineNext446\n!byte $00\nrowLo\n');
 }
 source431=source431.replace(/\(\$([0-9a-f]{2})\),y/gi,function(all,h){
   return '(ZP431_'+h.toUpperCase()+'),y';
 });
 return{source:aliasText431+source431,patches:colorCount,
  estColor:(d.ping?Math.round(colorCount/directions.length)*(d.ping&&d.dy?10:9)+800:colorBudget465(d,d.dx,d.dy))+(d.group466&&d.group466.present?d.group466.cycles:0),
  estChars:8400+(d.ping?440:0)};
}
function toPRG(self,doc){
 var asm=typeof g_app!=='undefined'&&g_app&&g_app.assembler;
 if(!asm||typeof asm.assemble!=='function')throw Error('TEST431 assembler unavailable');
 var result=asm.assemble(doc.source,0x0801);
 if(!result||!result.success){
  var ee=(result&&result.errors||[]).map(function(e){return e.message||String(e)});
  throw Error('TEST431: '+ee.slice(0,6).join(' | '));
 }
 var core=asm.labels&&asm.labels.test431_core_end&&asm.labels.test431_core_end.value,
 end=asm.labels&&asm.labels.test431_speed_end&&asm.labels.test431_speed_end.value;
 if(core&&core>=0x3000)throw Error('TEST431 core overlaps charset');
 if(end&&end>=0xd000)throw Error('TEST431 speedcode overlaps VIC I/O');
 if(result.start!==0x0801||result.end<=0x4800||result.end>=0xd000)
  throw Error('TEST431 invalid PRG layout '+A(result.start)+'..'+A(result.end));
 var mem=asm.getMemory(),prg=new Uint8Array(2+result.end-result.start);
 prg[0]=result.start&255;prg[1]=(result.start>>8)&255;
 for(var i=0;i<result.end-result.start;i++)prg[2+i]=mem[result.start+i]&255;
 self.prg=prg;return prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};if(!eligible(this,args))return previous.apply(this,arguments);
 state.route='TEST431 building';state.lastError='';
 try{
  var d=collect(this);
  // TEST465: 4px cardinal route shares the same conservative cycle cap as 8px.
  var doc=build(d);
  if(doc.estColor>6300)throw Error('TEST431 raster cost exceeds PAL budget');
  var prg=toPRG(this,doc);
  state.mode=d.kind;state.colorPatches=doc.patches;state.sourceBytes=prg.length;
  state.route=(d.pixels===4?'TEST446 ':'TEST431 ')+d.kind+' '+d.pixels+'px/'+d.ticks+'T'+(d.group466&&d.group466.present?' + GROUP466':'')+' — VICE pending';state.exports++;
  var fn=args.filename||'RICO_TEST431_MAP_SCROLL.prg';
  if(!/\.prg$/i.test(fn))fn+='.prg';
  if(args.download===false)return prg;
  if(typeof window.download!=='function')throw Error('download missing');
  window.download(prg,fn,'application/prg');
  return prg;
 }catch(e){
  state.lastError=String(e&&e.message||e);state.route='ERROR';
  if(window.console)console.error('[TEST431]',e);
  if(window.alert)window.alert('TEST431: '+state.lastError);
  return false;
 }
};
window.RICO_TEST431_UNIFIED={eligible:eligible,collect:collect,build:build,
 screenRule:screenRule,patchRecords:patchRecords,state:state};
console.info('[TEST431] unified single-screen-source C64 scroll, all cardinal/pingpong/diagonal directions');
})();

/* TEST462 — isolated PAL slow/fine scroll: prefetch, uniform-color fast path and bounded cadence.
 * Appended after TEST431. Leaves all other export routes unchanged.
 * No writes to editor data, charset or group definitions. */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined'||window.RICO_TEST462_STABLE_SCROLL)return;
var previous=ToPRGAdv.prototype.createPRG;
var state={route:'idle',lastError:'',exports:0,reason:'',decision:null};
// TEST491 — a larger editor viewport remains a larger source, but the VIC-II
// displays 40x25 cells. Use an export-only camera, never resize the document.
function geometry(self){
 var g=self.editor.graphic,f=g.frames[0],W=g.getGridWidth(),H=g.getGridHeight();
 var w=f.ricoWindowDimensionV1,ar=f.ricoScrollAreaV1,implicit=[],normalized=null;
 var cfg=f.ricoMapScrollV1||{},dir=DIR[cfg.type],minH=dir?24:25;
 if(W>=40&&H>=minH){
  if(w==null){w={x:0,y:0,width:W,height:H};implicit.push('Window');}
  if(ar==null){ar={x:0,y:0,width:W,height:H};implicit.push('Scroll Area');}
 }
 if(w&&[w.x,w.y,w.width,w.height].every(Number.isInteger)&&w.width>=40&&w.height>=minH&&
    w.x>=0&&w.y>=0&&w.x+w.width<=W&&w.y+w.height<=H&&(w.width!==40||w.height!==25)){
  normalized=Object.assign({},w);
  // Preserve TEST397's one-column horizontal preview guard. For all other
  // larger canvases the original camera origin is the start of the C64 view.
  var guard=w.width===41&&w.height===25&&f.ricoMapScrollV1&&f.ricoMapScrollV1.type==='left'?1:0;
  w=Object.assign({},w,{x:w.x+guard,width:40,height:25,clearOutside:false});
 }
 return {w:w,ar:ar,W:W,H:H,implicit:implicit,normalized:normalized,minH:minH,visibleHeight:normalized&&normalized.height===24?24:25};
}
var DIR={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],
 'diag-up-left':[-1,-1],'diag-up-right':[1,-1],'diag-down-left':[-1,1],'diag-down-right':[1,1],
 'up-left':[-1,-1],'up-right':[1,-1],'down-left':[-1,1],'down-right':[1,1]};
function mod(n,m){return (n%m+m)%m;}
function b(n){return '$'+(n&255).toString(16).padStart(2,'0');}
function a(n){return '$'+(n&65535).toString(16).padStart(4,'0');}
function bytes(out,arr){for(var i=0;i<arr.length;i+=16)out.push('!byte '+Array.from(arr.slice(i,i+16)).map(b).join(','));}
function valid(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi;}
// Exact text-mode -> native extended-background encoding.
// This changes only export bytes, not the artwork or the character index.
// A mixed cell must have at least one color in the four-register palette.
function ecm491(l,ts,ar,bg){
 var pixels=new Map(),raw=[],bgNeed=new Set(),pairs=[],solidCount=new Map();
 var zero=Array(8).fill(0),full=Array(8).fill(255);
 function mask(t){
  if(pixels.has(t))return pixels.get(t);
  var p=ts.tileData[t]&&ts.tileData[t].data&&ts.tileData[t].data[0];
  if(!p||p.length!==64)throw Error('missing 8x8 glyph '+t);
  var b=Array.from({length:8},function(_,y){var v=0;for(var x=0;x<8;x++)if(p[y*8+x])v|=128>>x;return v;});
  pixels.set(t,b);return b;
 }
 for(var y=0;y<ar.height;y++)for(var x=0;x<ar.width;x++){
  var c=l.getCell({x:ar.x+x,y:ar.y+y,frame:0}),fg=Number(c.fc),bc=c.bc==null||c.bc===false||Number(c.bc)<0?bg:Number(c.bc),m=mask(Number(c.t)),solid=null;
  if(fg===bc||m.every(function(v){return v===0;}))solid=bc;
  else if(m.every(function(v){return v===255;}))solid=fg;
  if(solid===null){bgNeed.add(bc);pairs.push([fg,bc]);}
  else solidCount.set(solid,(solidCount.get(solid)||0)+1);
  raw.push({m:m,fg:fg,bg:bc,solid:solid});
 }
 // Prefer original background colors. If they exceed the hardware limit,
 // allow only an exact inverse-glyph representation with a 4-color cover.
 var pal=Array.from(bgNeed).sort(function(a,b){return (a===bg?-1:b===bg?1:a-b);});
 if(pal.length>4){
  var edges=Array.from(new Set(pairs.map(function(p){return p.slice().sort(function(a,b){return a-b;}).join(',');}))).map(function(k){return k.split(',').map(Number);});
  function cover(chosen){
   var edge=edges.find(function(e){return !chosen.includes(e[0])&&!chosen.includes(e[1]);});
   if(!edge)return chosen;
   if(chosen.length===4)return null;
   return cover(chosen.concat(edge[0]))||cover(chosen.concat(edge[1]));
  }
  pal=cover([]);if(!pal)throw Error('the map needs more than four simultaneous ECM background colors');
 }
 if(pal.length<4&&!pal.includes(bg))pal.unshift(bg);
 Array.from(solidCount).sort(function(a,b){return b[1]-a[1]||a[0]-b[0];}).forEach(function(s){if(pal.length<4&&!pal.includes(s[0]))pal.push(s[0]);});
 for(var i=0;pal.length<4&&i<16;i++)if(!pal.includes(i))pal.push(i);
 var options=raw.map(function(c){
  if(c.solid!==null)return pal.includes(c.solid)?[{m:zero,fg:c.fg,bg:c.solid}]:[{m:full,fg:c.solid,bg:pal[0]}];
  var r=[];
  if(pal.includes(c.bg))r.push({m:c.m,fg:c.fg,bg:c.bg});
  if(pal.includes(c.fg))r.push({m:c.m.map(function(v){return v^255;}),fg:c.bg,bg:c.fg});
  if(!r.length)throw Error('a cell has no exact ECM color combination');
  return r;
 });
 var ids=new Map(),charset=new Uint8Array(2048);
 function key(o){return o.m.join(',');}
 function add(o){
  var k=key(o);
  if(!ids.has(k)){var id=ids.size;if(id>=64)throw Error('ECM requires more than 64 unique glyphs after exact remapping');ids.set(k,id);charset.set(o.m,id*8);}
  return ids.get(k);
 }
 // Allocate the non-invertible glyphs first, then reuse any already
 // allocated complementary mask before allocating a new slot.
 options.forEach(function(o){if(o.length===1)add(o[0]);});
 var chars=[],colors=[];
 options.forEach(function(o){
  var best=o.find(function(q){return ids.has(key(q));});
  if(!best)best=o.slice().sort(function(a,b){return key(a).localeCompare(key(b));})[0];
  chars.push((pal.indexOf(best.bg)<<6)|add(best));colors.push(best.fg);
 });
 // Independent decode check over every source pixel. Never export
 // a lossy remapping under the native ECM route.
 raw.forEach(function(c,i){
  var code=chars[i],back=pal[code>>6],fore=colors[i];
  for(var yy=0;yy<8;yy++)for(var xx=0;xx<8;xx++){
   var expected=c.m[yy]&(128>>xx)?c.fg:c.bg,got=charset[(code&63)*8+yy]&(128>>xx)?fore:back;
   if(expected!==got)throw Error('ECM pixel mismatch at source cell '+i);
  }
 });
 return {backgrounds:pal,chars:chars,colors:colors,charset:charset,glyphs:ids.size};
}
function assess(self,args,withSID){
 function no(reason){return {ok:false,reason:reason};}
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames,l=ed&&ed.layers&&ed.layers.getSelectedLayerObject();
 if(!fs||fs.length!==1||!l||!l.getType||l.getType()!=='grid'||!l.getScreenMode||!['textmode','c64standard'].includes(l.getScreenMode()))return no('requires single-frame standard text grid');
 if(!ed.layers.getLayers||!Array.isArray(ed.layers.getLayers())||ed.layers.getLayers().filter(function(k){return k&&k.type==='grid';}).length!==1)return no('requires exactly one grid layer');
 var f=fs[0],cfg=f.ricoMapScrollV1||{},geo=geometry(self),w=geo.w,ar=geo.ar,W=geo.W,H=geo.H;
 if(!DIR[cfg.type]||((DIR[cfg.type][0]&&DIR[cfg.type][1])&&cfg.diagonalEdgeMask===false&&Number(cfg.pixelsPerStep)<8)||!valid(Number(cfg.pixelsPerStep),1,8)||!valid(Number(cfg.ticksPerStep),1,255)||Number(f.charsetBank||1)!==1)return no('direction, step, ticks or bank unsupported');
 if(!w||!ar||w.width!==40||w.height!==25||!valid(ar.width,40,127)||!valid(ar.height,geo.minH,127)||ar.width*ar.height>4096)return no('requires 40x25 viewport and valid source dimensions');
 if(![w.x,w.y,ar.x,ar.y].every(Number.isInteger)||ar.x<0||ar.y<0||ar.x+ar.width>W||ar.y+ar.height>H||w.x<ar.x||w.y<ar.y||w.x+40>ar.x+ar.width||w.y+geo.visibleHeight>ar.y+ar.height)return no('invalid or out-of-bounds rectangles');
 if(args&&((args.gridWidth&&Number(args.gridWidth)!==40&&!(geo.normalized&&Number(args.gridWidth)===geo.normalized.width))||(args.gridHeight&&Number(args.gridHeight)!==25&&!(geo.normalized&&Number(args.gridHeight)===geo.normalized.height))||(args.mode&&!['standard','c64standard','extended'].includes(args.mode))||(args.type&&args.type!=='prg')||(!withSID&&(args.sidData||args.musicData||args.music==='sid'||args.music==='yes'))))return no('export format, mode or SID request outside scope');
 var sid=window.RICO_TEST207_ORIGINAL_SID,st=sid&&sid.getState&&sid.getState();if(!withSID&&st&&st.enabled)return no('SID active');
 if(l.getColorPerMode&&l.getColorPerMode()!=='cell'||l.getBlockModeEnabled&&l.getBlockModeEnabled())return no('requires per-cell color and no block mode');
 var ts=l.getTileSet&&l.getTileSet();if(!ts||!ts.tileData||ts.tileData.length<256||ts.getTileWidth()!==8||ts.getTileHeight()!==8)return no('requires 8x8 charset');
 var rec=ts.getDocRecord&&ts.getDocRecord(),dt=rec&&rec.data||{},groups=dt.ricoGroupAnimationsV1||{};
 var gp=window.RICO_GROUP466.plan(ts);
 if(gp.present&&(!gp.ok||Number(cfg.pixelsPerStep)!==1||W!==40||H!==25||ar.width!==40||ar.height!==25||!['left','right','up','down'].includes(cfg.type)))return no('group animations active: '+(gp.reason||'outside 1px cardinal scope'));
 for(var i=0;i<256;i++){var p=ts.tileData[i]&&ts.tileData[i].props,t=p&&p.animated;if(t!==undefined&&t!==null&&t!==false&&t!=='')return no('native glyph animation active');}
 if(ts.getAnimatedType)for(var j=0;j<256;j++){var at=ts.getAnimatedType(j);if(at!==false&&at!==null&&at!==undefined&&at!=='')return no('native glyph animation active');}
 var bg=Number(l.getBackgroundColor(0));
 if(!valid(bg,0,15))return no('invalid background');
 var firstColor=null,uniform=true,needsECM=!!(args&&args.mode==='extended');
 for(var y=0;y<ar.height;y++)for(var x=0;x<ar.width;x++){
  var c=l.getCell({x:ar.x+x,y:ar.y+y,frame:0});
  if(!c||!valid(Number(c.t),0,255)||!valid(Number(c.fc),0,15)||c.fh||c.fv||c.rx||c.ry||c.rz||(c.bc!=null&&c.bc!==false&&Number(c.bc)>=0&&!valid(Number(c.bc),0,15)))return no('cell code, color, transform or background unsupported');
  if(c.bc!=null&&c.bc!==false&&Number(c.bc)>=0&&Number(c.bc)!==bg)needsECM=true;
  if(firstColor===null)firstColor=Number(c.fc);else if(firstColor!==Number(c.fc))uniform=false;
 }
 var plan=null;
 if(needsECM){
  if(gp.present)return no('ECM remapping and group animation need a dedicated route');
  try{plan=ecm491(l,ts,ar,bg);uniform=plan.colors.every(function(c){return c===plan.colors[0];});}
  catch(e){return {ok:false,hard:true,reason:'native ECM: '+String(e.message||e),geometry:geo};}
 }
 // Minimum whole PAL frames between coarse steps, including worst-case phase remainder.
 // Conservative admission: a uniform map needs 2 frames; mixed colors need 3.
 // Outside this envelope keep the original engine, not a silently slowed export.
 var minimumTicks=Math.ceil((uniform?2:3)/Math.floor(8/Number(cfg.pixelsPerStep)));
 if(Number(cfg.ticksPerStep)<minimumTicks)return {ok:false,reason:'cadence exceeds conservative CPU budget',minimumTicks:minimumTicks,geometry:geo,ecm:plan};
 return {ok:true,reason:(plan?'native ECM, '+plan.glyphs+' glyphs; ':'')+(uniform?'uniform colors':'mixed colors'),geometry:geo,ecm:plan};
}
function eligible(self,args){return assess(self,args).ok;}
function collect(self,args,check){
 check=check||assess(self,args||{});
 var ed=self.editor,f=ed.graphic.frames[0],cfg=f.ricoMapScrollV1,geo=geometry(self),ar=geo.ar,w=geo.w,l=ed.layers.getSelectedLayerObject(),ts=l.getTileSet(),dir=DIR[cfg.type],chars=[],colors=[],charset=new Uint8Array(2048);
 for(var y=0;y<ar.height;y++){
  var r=[],c=[];for(var x=0;x<ar.width;x++){var cell=l.getCell({x:ar.x+x,y:ar.y+y,frame:0}),i=y*ar.width+x;r.push(check.ecm?check.ecm.chars[i]:Number(cell.t));c.push(check.ecm?check.ecm.colors[i]:Number(cell.fc));}
  chars.push.apply(chars,r.concat(r));colors.push.apply(colors,c.concat(c));
 }
 if(check.ecm)charset=check.ecm.charset;
 else for(var i=0;i<256;i++){
  var p=ts.tileData[i]&&ts.tileData[i].data&&ts.tileData[i].data[0];if(!p||p.length!==64)throw Error('TEST462: missing glyph '+i);
  for(var y=0;y<8;y++)for(var x=0;x<8;x++)if(p[y*8+x])charset[i*8+y]|=128>>x;
 }
 return {type:cfg.type,dx:dir[0],dy:dir[1],w:ar.width,h:ar.height,x:w.x-ar.x,y:w.y-ar.y,ticks:Number(cfg.ticksPerStep),pixels:Number(cfg.pixelsPerStep),bg:Number(l.getBackgroundColor(0)),border:Number(l.getBorderColor(0))&15,chars:chars,colors:colors,uniform:colors.every(function(c){return c===colors[0];}),charset:charset,ecm:!!check.ecm,backgrounds:check.ecm&&check.ecm.backgrounds,glyphs:check.ecm&&check.ecm.glyphs,normalized:geo.normalized,visibleHeight:geo.visibleHeight,group466:window.RICO_GROUP466.plan(ts)};
}
function viewport(d,x,y){var chars=[],colors=[];for(var r=0;r<25;r++)for(var c=0;c<40;c++){var i=mod(y+r,d.h)*2*d.w+mod(x+c,d.w);chars.push(d.chars[i]);colors.push(d.colors[i]);}return{chars:chars,colors:colors};}
// TEST493: prefetch the correct origin/direction before the next frame starts.
// Only used for validated, identical-artwork schedules of fine scrolling.
function schedule493(out,d){
 var sc=d.schedule;
 out.push('scheduleNext493',' ldx scheduleFrame493',' stx nextFrame493',
  ' lda remainHi493',' bne scheduleMove493',' lda remainLo493',' cmp #$01',' bne scheduleMove493',
  ' inx',' cpx #'+b(sc.length),' bcc scheduleWrap493',' ldx #$00','scheduleWrap493',' stx nextFrame493',
  ' lda #'+b(d.x),' sta nextX462',' lda #'+b(d.y),' sta nextY462',' rts',
  'scheduleMove493');
 function move(axis,name,limit){
  out.push(' lda phase'+axis+'493,x',' beq scheduleDec'+axis,
    ' inc '+name,' lda '+name,' cmp #'+b(limit),' bcc scheduleDone'+axis,
    ' lda #$00',' sta '+name,' jmp scheduleDone'+axis,
    'scheduleDec'+axis,' lda '+name,' bne scheduleDoDec'+axis,' lda #'+b(limit),' sta '+name,
    'scheduleDoDec'+axis,' dec '+name,'scheduleDone'+axis);
 }
 move('X','nextX462',d.w);move('Y','nextY462',d.h);
 out.push(' rts','scheduleCommit493',' lda nextFrame493',' cmp scheduleFrame493',' beq scheduleCount493',
  ' sta scheduleFrame493',' tax',' lda durLo493,x',' sta remainLo493',' lda durHi493,x',' sta remainHi493',' rts',
  'scheduleCount493',' lda remainLo493',' bne scheduleLow493',' dec remainHi493','scheduleLow493',' dec remainLo493',' rts',
  'scheduleFrame493','!byte $00','nextFrame493','!byte $00',
  'remainLo493','!byte '+b(sc[0].steps),'remainHi493','!byte '+b(sc[0].steps>>8),
  'phaseX493');bytes(out,sc.map(function(f){return f.dx<0?7:0;}));
 out.push('phaseY493');bytes(out,sc.map(function(f){return f.dy<0?7:0;}));
 out.push('durLo493');bytes(out,sc.map(function(f){return f.steps&255;}));
 out.push('durHi493');bytes(out,sc.map(function(f){return f.steps>>8;}));
}
// TEST494: frame time is independent of the pixel/coarse scroll timer.
// A permanent origin screen in VIC bank 1 makes every frame boundary atomic,
// even if an old screen prefetch was interrupted. Two mutable screen slots
// remain available for scrolling; a generation token rejects stale work.
function build494(d){
 var sc=d.schedule,base=build(Object.assign({},d,{schedule:null,schedule494:false})),s=base;
 function once(k,v){if(s.split(k).length!==2)throw Error('TEST494 ASM anchor: '+k.slice(0,80));s=s.replace(k,v);}
 function splice(start,end,v){var a=s.indexOf(start),z=s.indexOf(end,a+start.length);if(a<0||z<0)throw Error('TEST494 ASM range: '+start);s=s.slice(0,a)+(start[0]==='\n'?'\n':'')+v+(end[0]==='\n'?'':'\n')+s.slice(z);}
 var bgY=(d.ecm?0x40:0)|0x10,stillY=bgY|(d.h===24||d.visibleHeight===24?0:8)|3;
 once(' lda $dd00\n ora #$03\n sta $dd00',' lda $dd00\n and #$fc\n ora #$02\n sta $dd00');
 once(' inx\n bne init462\n jsr prepare462\n lda #$01\n sta ready462\n lda #$1c',' inx\n bne init462\n jsr init494\n jsr prepare462\n lda #$01\n sta ready462\n lda #$8c');
 splice('\nmain462\n','\nirq462\n',[
  'main462',' lda ready462',' bne main462',' lda generation494',' sta workerGen494',' jsr prepare462',
  ' sei',' lda workerGen494',' cmp generation494',' bne discard494',' lda #$01',' sta ready462',
  'discard494',' cli',' jmp main462'].join('\n'));
 splice(' lda tick462\n','\nirqDone462\n',' jsr tick494');
 splice('\nregs462\n','\nprepare462\n',[
  'regs462',' ldx scheduleFrame493',' lda pixels494,x',' cmp #$08',' beq whole494',
  ' lda moveX494,x',' beq fixedX494',' lda phase462',' eor phaseX494,x',' jmp storeX494',
  'fixedX494',' lda #$08','storeX494',' sta $d016',
  ' lda moveY494,x',' beq fixedY494',' lda phase462',' eor phaseY494,x',' ora #'+b(bgY),' jmp storeY494',
  'fixedY494',' lda #'+b(stillY),'storeY494',' sta $d011',' rts',
  'whole494',' lda #$08',' sta $d016',' lda #'+b(stillY),' sta $d011',' rts'].join('\n'));
 splice('\nprepare462\n',' lda front462\n',[
  'prepare462',' lda camX462',' sta nextX462',' lda camY462',' sta nextY462',' jsr next494'].join('\n'));
 splice(' lda front462\n','\nbackSet462\n',[
  ' lda front462',' beq chooseB494',' lda #$00',' sta nextFront494',' lda #$68',' jmp backSet462',
  'chooseB494',' lda #$01',' sta nextFront494',' lda #$6c'].join('\n'));
 var o=[
  'init494',' lda #$00',' sta scheduleFrame493',' sta generation494',' sta workerGen494',' jsr reset494',' rts',
  'reset494',' ldx scheduleFrame493',' lda durLo494,x',' sta remainLo494',' lda durHi494,x',' sta remainHi494',
  ' lda #$00',' sta phase462',' sta tick462',' sta ready462',' lda #'+b(d.x),' sta camX462',' lda #'+b(d.y),' sta camY462',' lda #$02',' sta front462',' rts',
  'tick494',' lda remainLo494',' bne dec494',' dec remainHi494','dec494',' dec remainLo494',
  ' lda remainLo494',' ora remainHi494',' bne moveTick494',
  // Frame boundaries have precedence over coarse updates. Always display the
  // immutable origin; no worker completion is necessary to change frames.
  ' inc generation494',' ldx scheduleFrame493',' inx',' cpx #'+b(sc.length),' bcc frameOK494',' ldx #$00',
  'frameOK494',' stx scheduleFrame493',' jsr reset494',' lda #$8c',' sta $d018',' jsr regs462',
  ...(d.uniform?[]:[' jsr originColors494']),' rts',
  'moveTick494',' ldx scheduleFrame493',' lda tick462',' cmp ticks494,x',' bcs due494',
  ' inc tick462',' lda tick462',' cmp ticks494,x',' bcc noTick494',
  'due494',' lda phase462',' clc',' adc pixels494,x',' cmp #$08',' bcs coarse494',' sta phase462',' jsr regs462',' lda #$00',' sta tick462',' rts',
  'coarse494',' sec',' sbc #$08',' ldx ready462',' bne commit494',' inc stalls462','noTick494',' rts',
  'commit494',' sta phase462',' lda nextX462',' sta camX462',' lda nextY462',' sta camY462',
  ' lda nextFront494',' sta front462',' beq flipA494',' lda #$bc',' jmp flip494','flipA494',' lda #$ac','flip494',' sta $d018',' jsr regs462',
  ...(d.uniform?[]:[' jsr commitColors462']),' lda #$00',' sta ready462',' sta tick462',' rts',
  'next494',' ldx scheduleFrame493'
 ];
 function move(ax,name,limit){
  o.push(' lda move'+ax+'494,x',' beq done'+ax+'494',' lda phase'+ax+'494,x',' beq dec'+ax+'494',
   ' inc '+name,' lda '+name,' cmp #'+b(limit),' bcc done'+ax+'494',' lda #$00',' sta '+name,' jmp done'+ax+'494',
   'dec'+ax+'494',' lda '+name,' bne doDec'+ax+'494',' lda #'+b(limit),' sta '+name,'doDec'+ax+'494',' dec '+name,'done'+ax+'494');
 }
 move('X','nextX462',d.w);move('Y','nextY462',d.h);o.push(' rts');
 ['scheduleFrame493','generation494','workerGen494','remainLo494','remainHi494','nextFront494'].forEach(function(k){o.push(k,'!byte $00');});
 [['moveX494',function(f){return f.dx?1:0;}],['moveY494',function(f){return f.dy?1:0;}],
  ['phaseX494',function(f){return f.dx<0?7:0;}],['phaseY494',function(f){return f.dy<0?7:0;}],
  ['ticks494',function(f){return f.ticks;}],['pixels494',function(f){return f.pixels;}],
  ['durLo494',function(f){return f.duration&255;}],['durHi494',function(f){return f.duration>>8;}]].forEach(function(t){o.push(t[0]);bytes(o,sc.map(t[1]));});
 once('signature462\n',o.join('\n')+'\nsignature462\n');
 // Origin screen and worker screens reside in VIC bank 1. The original
 // charset is still present at $3000 for the established SID memory layout.
 var cs=['*=$7000'];bytes(cs,d.charset);
 once('*=$8000\n',cs.join('\n')+'\n*=$8000\n');
 // Split the immutable color copy between spare $7800-$7FFF and
 // $C000-$CFFF. Never execute through the VIC/SID I/O window at $D000.
 if(!d.uniform){
  var cc=['*=$c000','originColors494'],tail=['*=$7800','originTail494'];
  for(var i=0;i<1000;i++)(i<666?cc:tail).push(' lda '+a(0x6400+i),' sta '+a(0xd800+i));
  cc.push(' jmp originTail494','originEnd494');tail.push(' rts','originTailEnd494');
  once('*=$8000\n',tail.join('\n')+'\n*=$8000\n');s+=cc.join('\n')+'\n';
 }
 return s;
}
function build(d){
 if(d.schedule494&&d.schedule)return build494(d);
 var out=['; TEST462 PAL: prefetch hidden screen, uniform color fast path, raster-safe coarse commit','*=$0801','!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
 '*=$2000','src462=$02','col462=$04','dst462=$06','shadow462=$08','row462=$0a','left462=$0b',
 'start462',' sei',' cld',' lda #$35',' sta $01',' lda #$7f',' sta $dc0d',' sta $dd0d',' lda $dc0d',' lda $dd0d',' lda #$00',' sta $d01a',' sta $d015',' sta $d011',
 ' lda $dd02',' ora #$03',' sta $dd02',' lda $dd00',' ora #$03',' sta $dd00',' lda #'+b(d.bg),' sta $d021',' lda #'+b(d.border),' sta $d020',
 ...(d.ecm?d.backgrounds.flatMap(function(c,i){return [' lda #'+b(c),' sta '+a(0xd021+i)];}):[]),
 ' lda #$00',' sta phase462',' sta tick462',' sta ready462',' sta front462',' sta stalls462',' lda #'+b(d.x),' sta camX462',' lda #'+b(d.y),' sta camY462',
 ...(d.schedule?[' lda #$00',' sta scheduleFrame493',' sta nextFrame493',' lda #'+b(d.schedule[0].steps),' sta remainLo493',' lda #'+b(d.schedule[0].steps>>8),' sta remainHi493']:[]),
 ' ldx #$00','init462'];
 // Startup view is precomputed, copied with display blank. All 1000 visible cells.
 for(var p=0;p<4;p++){out.push(' lda '+a(0x6000+p*256)+',x',' sta '+a(0x0400+p*256)+',x',' lda '+a(0x6400+p*256)+',x',' sta '+a(0xd800+p*256)+',x');}
 out.push(' inx',' bne init462',' jsr prepare462',' lda #$01',' sta ready462',' lda #$1c',' sta $d018',' jsr regs462',' lda #$fc',' sta $d012',' lda #<irq462',' sta $fffe',' lda #>irq462',' sta $ffff',' lda #$01',' sta $d019',' sta $d01a',' cli',
 'main462',' lda ready462',' bne main462',' jsr prepare462',' lda #$01',' sta ready462',' jmp main462',
 'irq462',' pha',' txa',' pha',' tya',' pha',' lda #$01',' sta $d019',
 ...(d.group466&&d.group466.present?[' jsr group466_tick']:[]),
 // Saturating tick; an unavailable back buffer holds phase (no skipped pixels).
 ' lda tick462',' cmp #'+b(d.ticks),' bcs tickDue462',' inc tick462',' lda tick462',' cmp #'+b(d.ticks),' bcs tickDue462',' jmp irqDone462',
 'tickDue462',' lda phase462',' clc',' adc #'+b(d.pixels),' cmp #$08',' bcs coarse462',' sta phase462',' jsr regs462',' lda #$00',' sta tick462',' jmp irqDone462',
 'coarse462',' sec',' sbc #$08',' ldx ready462',' bne commit462',' inc stalls462',' jmp irqDone462',
 'commit462',' sta phase462',' lda nextX462',' sta camX462',' lda nextY462',' sta camY462',...(d.schedule?[' jsr scheduleCommit493']:[]),' lda front462',' eor #$01',' sta front462',' beq flipA462',' lda #$2c',' jmp flip462','flipA462',' lda #$1c','flip462',' sta $d018',' jsr regs462',
 // Commit color rows strictly top-to-bottom. 8 cycles/cell, 320/row.
 // Raster 252 is after visible display; first row written well before next badline.
 ...(d.uniform?[]:[' jsr commitColors462']),' lda #$00',' sta ready462',' sta tick462','irqDone462',' pla',' tay',' pla',' tax',' pla',' rti',
 'regs462');
 function reg(dir,base,addr,fixed){if(dir===0)out.push(' lda #'+b(fixed|base));else{out.push(' lda phase462');if(dir<0)out.push(' eor #$07');out.push(' ora #'+b(base));}out.push(' sta '+addr);}
 // Keep 38 columns/24 rows on axes with fine movement, unchanged other axis.
 // TEST464: whole-character steps need no fine-scroll clipping.
 if(d.schedule)out.push(' ldx scheduleFrame493',' lda phase462',' eor phaseX493,x',' sta $d016',' lda phase462',' eor phaseY493,x',' ora #'+b(d.ecm?0x50:0x10),' sta $d011');
 else if(d.pixels===8)out.push(' lda #$08',' sta $d016',' lda #'+b((d.ecm?0x40:0)|(d.visibleHeight===24?0x13:0x1b)),' sta $d011');
 else {reg(d.dx,d.dx?0:8,'$d016',0);reg(d.dy,(d.dy||d.visibleHeight===24?0x10:0x18)|(d.ecm?0x40:0),'$d011',3);}out.push(' rts','prepare462',' lda camX462',' sta nextX462',' lda camY462',' sta nextY462');
 function axis(dir,name,limit){if(!dir)return;if(dir<0)out.push(' inc '+name,' lda '+name,' cmp #'+b(limit),' bcc '+name+'OK',' lda #$00',' sta '+name,name+'OK');else out.push(' lda '+name,' bne '+name+'Dec',' lda #'+b(limit),' sta '+name,name+'Dec',' dec '+name);}
 if(d.schedule)out.push(' jsr scheduleNext493');else {axis(d.dx,'nextX462',d.w);axis(d.dy,'nextY462',d.h);}
 out.push(' lda front462',' beq backB462',' lda #$04',' jmp backSet462','backB462',' lda #$08','backSet462',' sta dst462+1',' lda #$00',' sta dst462',' sta shadow462',' lda #$0c',' sta shadow462+1',' lda nextY462',' sta row462',' lda #$19',' sta left462',
 'rowLoop462',' ldx row462',' clc',' lda mapLo462,x',' adc nextX462',' sta src462',' lda mapHi462,x',' adc #$00',' sta src462+1',' clc',' lda colLo462,x',' adc nextX462',' sta col462',' lda colHi462,x',' adc #$00',' sta col462+1',
 ' ldy #$27','cellLoop462',
 ...Array.from({length:4},function(){return [' lda (src462),y',' sta (dst462),y'].concat(d.uniform?[]:[' lda (col462),y',' sta (shadow462),y'],[' dey']);}).flat(),
 ' bpl cellLoop462',
 ' clc',' lda dst462',' adc #$28',' sta dst462',' bcc dstNoCarry462',' inc dst462+1','dstNoCarry462',' clc',' lda shadow462',' adc #$28',' sta shadow462',' bcc shadowNoCarry462',' inc shadow462+1','shadowNoCarry462',' inc row462',' lda row462',' cmp #'+b(d.h),' bcc rowOK462',' lda #$00',' sta row462','rowOK462',' dec left462',' bne rowLoop462',' rts');
 ['phase462','tick462','ready462','front462','stalls462','camX462','camY462','nextX462','nextY462'].forEach(function(n){out.push(n,'!byte $00');});
 // Two duplicated world rows make wrap copies contiguous. Disjoint storage.
 var mapBase=0x8000,colBase=0xa000;
 [['mapLo462',mapBase,false],['mapHi462',mapBase,true],['colLo462',colBase,false],['colHi462',colBase,true]].forEach(function(t){out.push(t[0]);bytes(out,Array.from({length:d.h},function(_,i){var addr=t[1]+i*d.w*2;return t[2]?addr>>8:addr&255;}));});
 if(d.schedule)schedule493(out,d);
 out.push('signature462','!byte $52,$49,$43,$4f,$34,$36,$32','coreEnd462','*=$3000');bytes(out,d.charset);
 out.push('*=$3800','commitColors462');if(!d.uniform)for(var i=0;i<1000;i++)out.push(' lda '+a(0x0c00+i),' sta '+a(0xd800+i));out.push(' rts','colorEnd462');
 var v=viewport(d,d.x,d.y);while(v.chars.length<1024){v.chars.push(0);v.colors.push(0);}out.push('*=$6000');bytes(out,v.chars);out.push('*=$6400');bytes(out,v.colors);if(d.group466&&d.group466.present){out.push('*=$6800');out.push.apply(out,window.RICO_GROUP466.emit(d.group466));out.push('groupEnd462');}out.push('*='+a(mapBase));bytes(out,d.chars);out.push('*='+a(colBase));bytes(out,d.colors);
 return out.join('\n')+'\n';
}
function assemble(self,d){var asm=g_app&&g_app.assembler;if(!asm||!asm.assemble)throw Error('TEST462 assembler unavailable');var src=build(d),r=asm.assemble(src,0x0801);if(!r||!r.success)throw Error('TEST462 ASM: '+(r&&r.errors||[]).map(function(e){return e.message||String(e);}).slice(0,8).join(' | '));if(r.start!==0x0801||r.end>(d.schedule494?0xd000:0xc000)||!asm.labels||!asm.labels.coreEnd462||asm.labels.coreEnd462.value>=0x3000||!asm.labels.colorEnd462||asm.labels.colorEnd462.value>=0x6000||(d.group466&&d.group466.present&&(!asm.labels.groupEnd462||asm.labels.groupEnd462.value>0x8000)))throw Error('TEST462 memory layout');var mem=asm.getMemory(),prg=new Uint8Array(r.end-r.start+2);prg[0]=1;prg[1]=8;for(var i=r.start;i<r.end;i++)prg[i-r.start+2]=mem[i];self.prg=prg;return prg;}
// Preserve the existing TEST431 / TEST446 route where it would actually build.
// TEST462 handles the remaining compatible fine-scroll projects. No new renderer.
function choose(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,fs=g&&g.frames||[],f=fs[0]||{},cfg=f.ricoMapScrollV1||{},l=ed&&ed.layers&&ed.layers.getSelectedLayerObject();
 var scroll=fs.some(function(frame){return frame&&frame.ricoMapScrollV1&&frame.ricoMapScrollV1.type;});
 if(!scroll)return {engine:'existing chain',reason:'not Map Scroll',map:false};
 var old=window.RICO_TEST431_UNIFIED,oldReason='outside TEST431/446 eligibility',check=assess(self,args);
 if(check.hard)return {engine:'blocked',reason:check.reason,map:true};
 if(old&&!check.ecm&&old.eligible(self,args)){
  // Replicate the established TEST446 color-patch guard exactly.
  if(Number(cfg.pixelsPerStep)===8){
   try{var d8=old.collect(self),doc8=old.build(d8);
    if(doc8.estColor<=6300)return {engine:'TEST431',reason:'existing 8px route within color budget',map:true,estimatedColorCycles:doc8.estColor};
    oldReason='TEST431 raster color cost '+doc8.estColor+' exceeds 6300-cycle budget';
   }catch(e){oldReason='TEST431 preflight failed: '+String(e.message||e);}
  }else{
  try{var d=old.collect(self),doc4=old.build(d);if(doc4.estColor<=6300)return {engine:'TEST446',reason:'4px cardinal route within grouped color budget',map:true,estimatedColorCycles:doc4.estColor};oldReason='TEST446 raster color cost '+doc4.estColor+' exceeds 6300-cycle budget';}
  catch(e){oldReason='TEST446 preflight failed: '+String(e.message||e);}
  }
 }
 if(check.ok)return {engine:'TEST462',reason:check.reason,map:true,implicit:check.geometry.implicit,normalized:check.geometry.normalized,viewport:check.geometry.w,source:check.geometry.ar,ecm:!!check.ecm,glyphs:check.ecm&&check.ecm.glyphs,previous:oldReason};
 if(check.minimumTicks&&(check.ecm||check.geometry.normalized))return {engine:'TEST462 cadence choice',reason:check.reason,map:true,requestedTicks:Number(cfg.ticksPerStep),minimumTicks:check.minimumTicks};
 // Do not re-enter TEST431 after its own preflight rejected the 8px project.
 if((Number(cfg.pixelsPerStep)===8&&oldReason.indexOf('TEST431')===0)||(Number(cfg.pixelsPerStep)===4&&oldReason.indexOf('TEST446')===0)){
  if(check.minimumTicks)return {engine:'TEST462 cadence choice',reason:oldReason+'; '+check.reason,map:true,requestedTicks:Number(cfg.ticksPerStep),minimumTicks:check.minimumTicks};
  return {engine:'blocked',reason:oldReason+'; TEST462 unavailable: '+check.reason,map:true};
 }
 // Do not claim that a legacy chain selected a particular engine before it runs.
 // Preserve specialized SID, ECM, multiframe, animation and other established routes.
 var risky=fs.length===1&&l&&l.getScreenMode&&['textmode','c64standard'].includes(l.getScreenMode())&&Number(cfg.pixelsPerStep)>=1&&Number(cfg.pixelsPerStep)<8&&!!DIR[cfg.type]&&['cadence exceeds conservative CPU budget','invalid or out-of-bounds rectangles','requires 40x25 viewport and valid source dimensions'].includes(check.reason);
 return {engine:'existing chain',reason:check.reason,map:true,previous:oldReason,risky:!!risky};
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};state.lastError='';var choice=choose(this,args);state.decision=choice;state.reason=choice.reason;state.route=choice.engine;
 if(choice.map)console.info('[RICO MAP SCROLL ROUTER]',choice);
 var overrideTicks=null;
 if(choice.engine==='blocked'){state.lastError=choice.reason;console.warn('[RICO MAP SCROLL ROUTER]',choice.reason);if(args.download!==false&&window.alert)window.alert('Map Scroll: '+choice.reason);return false;}
 if(choice.engine==='TEST462 cadence choice'){
  var msg='Map Scroll: '+choice.reason+'. Keep '+this.editor.graphic.frames[0].ricoMapScrollV1.pixelsPerStep+' pixels per step and export at '+choice.minimumTicks+' ticks instead of '+choice.requestedTicks+'? The project will not be modified.';
  if(args.download===false||typeof window.confirm!=='function'||!window.confirm(msg)){state.route='cancelled';state.lastError=msg;return false;}
  overrideTicks=choice.minimumTicks;
 }else if(choice.engine!=='TEST462'){
  if(choice.risky){
   var message='Map Scroll: synchronized TEST462 route unavailable ('+choice.reason+'). The existing exporter may show raster/color glitches at these settings. Continue with the existing exporter?';
   console.warn('[RICO MAP SCROLL ROUTER]',message);
   if(args.download!==false&&typeof window.confirm==='function'&&!window.confirm(message)){state.route='cancelled';return false;}
  }
  return previous.apply(this,arguments);
 }
 try{
  var data=collect(this,args);if(overrideTicks!==null)data.ticks=overrideTicks;var prg=assemble(this,data);
  state.route=(data.ecm||data.normalized?'TEST491 ':'TEST462 ')+data.type+' '+data.pixels+'px/'+data.ticks+'T '+(data.uniform?'uniform':'mixed colors')+(data.ecm?' ECM '+data.glyphs+'/64 glyphs':'')+(data.group466&&data.group466.present?' + GROUP466':'');state.exports++;
  console.info('[RICO MAP SCROLL ROUTER]',state.route);
  if(args.download!==false){var fn=args.filename||'RICO_MAP_SCROLL.prg';fn=fn.replace(/\.prg$/i,'')+(data.ecm||data.normalized?'_RICO491.prg':'_RICO462.prg');window.download(prg,fn,'application/prg');}
  return prg;
 }catch(e){state.lastError=String(e.message||e);state.route='ERROR';console.error('[RICO MAP SCROLL ROUTER]',e);if(window.alert)window.alert('Map Scroll: '+state.lastError);return false;}
};
window.RICO_MAP_SCROLL_ROUTER={choose:choose,geometry:geometry,state:state};
window.RICO_TEST462_STABLE_SCROLL={state:state,eligible:eligible,assess:assess,collect:collect,build:build,viewport:viewport,assemble:assemble,ecm491:ecm491};
console.info('[TEST491] synchronized large-map renderer with export-only viewport and exact native ECM remapping installed');
})();

/* TEST467: large horizontal clipped group, hidden charset worker on existing TEST462 map renderer. */
(function(){
'use strict';
if(typeof ToPRGAdv==='undefined'||window.RICO_GROUP467)return;
var old=ToPRGAdv.prototype.createPRG;
function b(n){return '$'+(n&255).toString(16).padStart(2,'0');}
function a(n){return '$'+(n&65535).toString(16).padStart(4,'0');}
function bytes(out,arr){for(var i=0;i<arr.length;i+=16)out.push('!byte '+Array.from(arr.slice(i,i+16)).map(b).join(','));}
function plan(ts){
 var rec=ts&&ts.getDocRecord&&ts.getDocRecord(),store=rec&&rec.data&&rec.data.ricoGroupAnimationsV1||{},groups=store.bank1||[];
 if(groups.length!==1||(store.bank2||[]).length)return null;
 var g=groups[0],w=Number(g.widthTiles),h=Number(g.heightTiles),ticks=Number(g.ticksPerFrame),step=Number(g.pixelsPerTick==null?4:g.pixelsPerTick),type=g.type,n=w*h;
 if(!/^(pingpong|ondas)-(left|right)$/.test(type)||![w,h,ticks,step].every(Number.isInteger)||w<1||w>16||h<1||n<=16||n>128||ticks<6||ticks>255||step<1||step>8||!Array.isArray(g.cells)||g.cells.length!==n)return null;
 var W=w*8,H=h*8,stride=w+2,plane=H*stride,grid=new Uint8Array(W*H),seen=new Set(),pos=new Set(),cells=[];
 if(plane*8>0x3000)return null;
 for(var c of g.cells){var x=Number(c.x),y=Number(c.y),id=Number(c.tile),p=ts.tileData[id]&&ts.tileData[id].data&&ts.tileData[id].data[0];if(![x,y,id].every(Number.isInteger)||x<0||x>=w||y<0||y>=h||id<0||id>255||seen.has(id)||pos.has(y*w+x)||!p||p.length!==64)return null;seen.add(id);pos.add(y*w+x);if(store.animateEmptyCharacters===true||p.some(Boolean))cells.push({x:x,y:y,id:id});for(var yy=0;yy<8;yy++)for(var xx=0;xx<8;xx++)grid[(y*8+yy)*W+x*8+xx]=p[yy*8+xx]?1:0;}
 if(!cells.length)return null;
 var data=[],planes=[],offset=[],phase=0,cycle=2*(W-1),sign=/-right$/.test(type)?-1:1;
 do{var shift=sign*(phase<W?phase:cycle-phase),coarse=Math.floor(shift/8),fine=shift-coarse*8;offset.push(coarse+32);planes.push(0x9000+fine*plane);phase=(phase+step)%cycle;}while(phase!==0);
 for(var fine=0;fine<8;fine++)for(var y=0;y<H;y++)for(var x=-1;x<=w;x++){var v=0;for(var bit=0;bit<8;bit++){var sx=x*8+bit+fine;if(sx>=0&&sx<W&&grid[y*W+sx])v|=128>>bit;}data.push(v);}
 return {w:w,h:h,ticks:ticks,step:step,type:type,n:n,cells:cells,stride:stride,data:data,planes:planes,offset:offset};
}
function emit(p){
 var o=['*=$6800','gs467=$10','gd467=$12','g467_tick',' dec g467_timer',' beq g467_due',' rts','g467_due',' lda g467_ready',' bne g467_commit',' inc g467_stalls',' lda #$01',' sta g467_timer',' rts','g467_commit',' lda #'+b(p.ticks),' sta g467_timer',' lda g467_charset',' eor #$08',' sta g467_charset',' lda $d018',' and #$f0',' ora g467_charset',' sta $d018',' lda #$00',' sta g467_ready',' rts',
 'g467_work',' lda g467_ready',' beq g467_work_active',' rts','g467_work_active',' ldx g467_index',' bne g467_tile',' ldy g467_phase',' iny',' cpy #'+b(p.offset.length),' bcc g467_phase_ok',' ldy #$00','g467_phase_ok',' sty g467_phase',' lda g467_offsets,y',' sta g467_offset',' lda g467_plane_lo,y',' sta g467_plane',' lda g467_plane_hi,y',' sta g467_plane+1',
 'g467_tile',' lda g467_dst_lo,x',' sta gd467',' lda g467_dst_hi,x',' clc',' adc #$10',' ldy g467_charset',' cpy #$0c',' beq g467_dst_ok',' adc #$20','g467_dst_ok',' sta gd467+1',
 ' lda g467_x,x',' clc',' adc g467_offset',' cmp #$1f',' bcc g467_blank_jump',' cmp #'+b(p.w+32),' bcc g467_source','g467_blank_jump',' jmp g467_blank','g467_source',' sec',' sbc #$1f',' clc',' adc g467_row_lo,x',' sta gs467',' lda g467_row_hi,x',' adc #$00',' sta gs467+1',' lda gs467',' clc',' adc g467_plane',' sta gs467',' lda gs467+1',' adc g467_plane+1',' sta gs467+1'];
 for(var y=0;y<8;y++)o.push(' ldy #'+b(y*p.stride),' lda (gs467),y',' ldy #'+b(y),' sta (gd467),y');
 o.push(' jmp g467_next','g467_blank',' lda #$00');for(var y=0;y<8;y++)o.push(' ldy #'+b(y),' sta (gd467),y');
 o.push('g467_next',' inc g467_index',' lda g467_index',' cmp #'+b(p.cells.length),' bne g467_done',' lda #$00',' sta g467_index',' lda #$01',' sta g467_ready','g467_done',' rts','g467_charset','!byte $0c','g467_timer','!byte '+b(p.ticks),'g467_ready','!byte $00','g467_stalls','!byte $00','g467_phase','!byte $00','g467_index','!byte $00','g467_offset','!byte $00','g467_plane','!byte $00,$00');
 var tables={g467_offsets:p.offset,g467_plane_lo:p.planes.map(v=>v&255),g467_plane_hi:p.planes.map(v=>v>>8),g467_dst_lo:p.cells.map(c=>c.id*8&255),g467_dst_hi:p.cells.map(c=>c.id*8>>8),g467_x:p.cells.map(c=>c.x),g467_row_lo:p.cells.map(c=>c.y*8*p.stride&255),g467_row_hi:p.cells.map(c=>c.y*8*p.stride>>8)};
 for(var k of Object.keys(tables)){o.push(k);bytes(o,tables[k]);}o.push('g467_end','*=$9000');bytes(o,p.data);o.push('g467_data_end');return o.join('\n')+'\n';
}
function build(map,d,p){
 var s=map.build(d);function replace(x,y){if(s.split(x).length!==2)throw Error('TEST467 source anchor: '+x);s=s.replace(x,y);}
 var alt=['*=$1000'];bytes(alt,d.charset);replace('*=$2000',alt.join('\n')+'\n*=$2000');
 replace('main462\n lda ready462\n bne main462','main462\n lda ready462\n beq g467_map\n jsr g467_work\n jmp main462\ng467_map');
 replace('irq462\n pha\n txa\n pha\n tya\n pha\n lda #$01\n sta $d019','irq462\n pha\n txa\n pha\n tya\n pha\n lda #$01\n sta $d019\n jsr g467_tick');
 replace('flip462\n sta $d018','flip462\n and #$f0\n ora g467_charset\n sta $d018');
 var c=['colLo462'];bytes(c,Array.from({length:25},(_,i)=>(0x8800+i*80)&255));c.push('colHi462');bytes(c,Array.from({length:25},(_,i)=>(0x8800+i*80)>>8));
 var start=s.indexOf('\ncolLo462\n'),end=s.indexOf('\nsignature462\n',start);if(start<0||end<0)throw Error('TEST467 map color tables missing');s=s.slice(0,start+1)+c.join('\n')+s.slice(end);
 replace('*=$a000','*=$8800');return s+'\n'+emit(p);
}
function proxy(self,l,ts){var t=Object.create(ts),rec=ts.getDocRecord();t.getDocRecord=function(){return Object.assign({},rec,{data:Object.assign({},rec.data,{ricoGroupAnimationsV1:{}})});};var layer=Object.create(l);layer.getTileSet=function(){return t;};var ed=Object.create(self.editor),layers=Object.create(ed.layers);layers.getSelectedLayerObject=function(){return layer;};ed.layers=layers;var fake=Object.create(self);fake.editor=ed;return fake;}
function assemble(self,s){var asm=g_app.assembler,r=asm.assemble(s,0x0801);if(!r||!r.success)throw Error('TEST467 ASM: '+(r&&r.errors||[]).map(e=>e.message||String(e)).slice(0,8).join(' | '));var q=asm.labels;if(!q||q.coreEnd462.value>=0x3000||q.colorEnd462.value>=0x6000||q.g467_end.value>0x8000||q.g467_data_end.value>0xc000||r.start!==0x0801||r.end>0xc000)throw Error('TEST467 memory layout');var prg=new Uint8Array(r.end-r.start+2);prg[0]=1;prg[1]=8;prg.set(asm.getMemory().slice(r.start,r.end),2);self.prg=prg;return prg;}
ToPRGAdv.prototype.createPRG=function(args){args=args||{};var ed=this.editor,g=ed&&ed.graphic,f=g&&g.frames&&g.frames[0],cfg=f&&f.ricoMapScrollV1,l=ed&&ed.layers&&ed.layers.getSelectedLayerObject(),ts=l&&l.getTileSet&&l.getTileSet(),map=window.RICO_TEST462_STABLE_SCROLL,p=ts&&plan(ts);if(!p||!map||!cfg||Number(cfg.pixelsPerStep)!==1||!['up','down','left','right'].includes(cfg.type)||g.getGridWidth()!==40||g.getGridHeight()!==25)return old.apply(this,arguments);
 var fake=proxy(this,l,ts),check=map.assess(fake,args);if(!check.ok)return old.apply(this,arguments);try{var d=map.collect(fake);if(d.w!==40||d.h!==25)return old.apply(this,arguments);var prg=assemble(this,build(map,d,p));console.info('[RICO467] TEST462 + hidden charset group',p.w,p.h,p.type,p.ticks,p.step);if(args.download!==false)window.download(prg,(args.filename||'MAP').replace(/\.prg$/i,'')+'_RICO467.prg','application/prg');return prg;}catch(e){console.error('[RICO467]',e);if(window.alert)window.alert(String(e.message||e));return false;}};
window.RICO_GROUP467={plan:plan,build:build,assemble:assemble};
})();


