/* TEST492 — protected PSID playback in the synchronized TEST462/491 player.
 * Keep the SID's original LOAD/INIT/PLAY bytes. Do not change camera geometry
 * or the document. Retain existing multiframe, group and other export routes.
 */
(function(root){
'use strict';
var map=root.RICO_TEST462_STABLE_SCROLL,audio=root.RICO_TEST207_ORIGINAL_SID;
if(typeof ToPRGAdv==='undefined'||!map||!audio||root.RICO_MAP_SCROLL_SID492)return;
var prior=ToPRGAdv.prototype.createPRG;
var state={version:492,phase:'ready',lastError:null,lastExport:null};
function b(n){return '$'+(n&255).toString(16).padStart(2,'0');}
function a(n){return '$'+(n&65535).toString(16).padStart(4,'0');}
function bytes(arr){var o=[];for(var i=0;i<arr.length;i+=16)o.push('!byte '+Array.from(arr.slice(i,i+16)).map(b).join(','));return o.join('\n');}
function once(s,k,v){if(s.split(k).length!==2)throw Error('TEST492 ASM anchor: '+k);return s.replace(k,v);}
function timing(sid,args){
 var st=audio.getState(),ctl=typeof document!=='undefined'&&document.getElementById('ricoSid207Speed');
 var chosen=ctl?Number(ctl.value):Number(st.speed);
 if(args&&Object.prototype.hasOwnProperty.call(args,'sidPlaybackMode212'))chosen=Number(args.sidPlaybackMode212);
 if(chosen!==1&&chosen!==2)chosen=0;
 var cia=chosen===0&&sid.ciaTiming&&!!sid.ciaTimer;
 return {requested:chosen,cia:cia,hz:cia?sid.ciaTimer.hz:chosen===2?100:chosen===1?50:sid.ciaTiming?60:50};
}
function helpers(sid,t){
 var out=['sid492_init',' jsr sid492_enter',' lda #'+b(sid.subtune),' jsr '+a(sid.init),' jsr sid492_leave',' rts',
  'sid492_play',' inc sid492_audioLo',' bne sid492_audioCounted',' inc sid492_audioHi','sid492_audioCounted',
  ' jsr sid492_enter',' cld',' jsr '+a(sid.play),' cld',' jsr sid492_leave',' rts',
  'sid492_enter'];
 // TEST462 worker uses $02-$0B and may be interrupted during a copy.
 // Isolate those ten bytes (and SID's conventional $F0-$FF) for INIT/PLAY.
 [[2,10,'head'],[0xf0,16,'tail']].forEach(function(z){
  out.push(' ldx #$00','sid492_swap_'+z[2],
   ' lda '+b(z[0])+',x',' sta sid492_engine_'+z[2]+',x',
   ' lda sid492_music_'+z[2]+',x',' sta '+b(z[0])+',x',' inx',' cpx #'+b(z[1]),' bne sid492_swap_'+z[2]);
 });
 out.push(' rts','sid492_leave');
 [[2,10,'head'],[0xf0,16,'tail']].forEach(function(z){
  out.push(' ldx #$00','sid492_restore_'+z[2],
   ' lda '+b(z[0])+',x',' sta sid492_music_'+z[2]+',x',
   ' lda sid492_engine_'+z[2]+',x',' sta '+b(z[0])+',x',' inx',' cpx #'+b(z[1]),' bne sid492_restore_'+z[2]);
 });
 out.push(' lda #$35',' sta $01',' rts');
 ['head','tail'].forEach(function(k){['engine','music'].forEach(function(v){
  out.push('sid492_'+v+'_'+k,bytes(new Uint8Array(k==='head'?10:16)));
 });});
 ['audioLo','audioHi','videoLo','videoHi','phase','pending','gate'].forEach(function(k){out.push('sid492_'+k,'!byte $00');});
 return out.join('\n');
}
function build(d,sid,t){
 var s=map.build(d),core=sid.load+sid.bytes.length>0x2000?0x5000:0x2000;
 // $5000-$5FFF follows the upper bound of the unrolled color-copy routine
 // ($3800+6001 bytes) and precedes the initial screen at $6000.
 if(core!==0x2000){
  var digits=Array.from(String(core)).map(function(x){return b(x.charCodeAt(0));});
  var next=0x0801+6+digits.length;
  s=once(s,'!byte $0b,$08,$0a,$00,$9e,$38,$31,$39,$32,$00,$00,$00',
   '!byte '+[b(next),b(next>>8),'$0a','$00','$9e'].concat(digits,['$00','$00','$00']).join(','));
 }
 s=once(s,'*=$2000\n','*='+a(sid.load)+'\nSID_ORIGINAL_TEST492\n'+bytes(sid.bytes)+'\n*='+a(core)+'\n');
 // Run INIT during blank setup. Then restore C64 memory and CIA control.
 s=once(s,' lda $dc0d\n lda $dd0d\n lda #$00\n sta $d01a',
  ' lda $dc0d\n lda $dd0d\n lda #$00\n sta $d01a\n sta $d011\n jsr sid492_init\n sei\n cld\n lda #$35\n sta $01\n lda #$7f\n sta $dc0d\n sta $dd0d\n lda $dc0d\n lda $dd0d\n lda #$00\n sta $dc0e\n sta $d01a');
 var head='irq462\n pha\n txa\n pha\n tya\n pha\n lda #$01\n sta $d019';
 if(t.cia)s=once(s,head,'irq462\n pha\n txa\n pha\n tya\n pha\n cld\n lda $dc0d\n and #$01\n sta sid492_pending\n lda $d019\n and #$01\n bne sid492_video\n jmp sid492_audio\nsid492_video\n lda #$01\n sta $d019');
 else s=once(s,head,head+'\n cld');
 // Audio is deliberately placed AFTER all raster-sensitive screen/color
 // commits, so a PLAY call never postpones the screen flip or color starts.
 var tail=['irqDone462',' inc sid492_videoLo',' bne sid492_videoCounted',' inc sid492_videoHi','sid492_videoCounted'];
 if(t.cia)tail.push(' lda sid492_gate',' bne sid492_audio',' lda $dc0d',' lda #$81',' sta $dc0d',' lda #$11',' sta $dc0e',' lda #$01',' sta sid492_gate',
  'sid492_audio',' lda sid492_pending',' beq sid492_return',' jsr sid492_play','sid492_return');
 else{
  tail.push(' jsr sid492_play');
  if(t.hz===100)tail.push(' jsr sid492_play');
  if(t.hz===60)tail.push(' lda sid492_phase',' clc',' adc #$0a',' cmp #$32',' bcc sid492_notDue',' sec',' sbc #$32',' sta sid492_phase',' jsr sid492_play',' jmp sid492_extraDone','sid492_notDue',' sta sid492_phase','sid492_extraDone');
 }
 tail.push(' pla',' tay',' pla',' tax',' pla',' rti');
 s=once(s,'irqDone462\n pla\n tay\n pla\n tax\n pla\n rti',tail.join('\n'));
 s=once(s,'coreEnd462\n*=$3000',helpers(sid,t)+'\ncoreEnd462\n*=$3000');
 return {source:s,core:core};
}
function assemble(self,d,sid,t){
 var asm=typeof g_app!=='undefined'&&g_app.assembler,doc=build(d,sid,t);
 if(!asm||!asm.assemble)throw Error('Ensamblador no disponible.');
 var r=asm.assemble(doc.source,0x0801);
 if(!r||!r.success)throw Error('ASM: '+(r&&r.errors||[]).map(function(e){return e.message||String(e);}).slice(0,8).join(' | '));
 var q=asm.labels,coreEnd=q&&q.coreEnd462&&q.coreEnd462.value,colorEnd=q&&q.colorEnd462&&q.colorEnd462.value;
 if(r.start!==0x0801||r.end>(d.schedule494?0xd000:0xc000)||!(coreEnd>doc.core&&coreEnd<doc.core+0x1000)||!(colorEnd>0x3800&&colorEnd<=0x5000)||
   (d.group466&&d.group466.present&&(!q.groupEnd462||q.groupEnd462.value>0x8000)))throw Error('SID y video no caben sin solapar sus bancos de memoria.');
 var mem=asm.getMemory();
 for(var i=0;i<sid.bytes.length;i++)if(mem[sid.load+i]!==sid.bytes[i])throw Error('Los bytes originales del PSID no coinciden en RAM.');
 if(q.SID_ORIGINAL_TEST492.value!==sid.load)throw Error('Dirección de carga PSID alterada.');
 var out=new Uint8Array(r.end-r.start+2);out[0]=1;out[1]=8;out.set(mem.slice(r.start,r.end),2);self.prg=out;return {prg:out,core:doc.core,source:doc.source};
}
function selected(args){
 var st=audio.getState&&audio.getState();
 return !!(args&&(args.sidData||args.music==='sid')||st&&st.enabled);
}
function candidate(self,args){
 var ed=self&&self.editor,g=ed&&ed.graphic,f=g&&g.frames&&g.frames[0];
 if(!f||g.frames.length!==1)return null;
 var cfg=f.ricoMapScrollV1,kind=String(cfg&&cfg.type||'').toLowerCase(),still=!kind||['none','off','disabled','false'].includes(kind),fake=self;
 if(still){
  // Same viewer with neither axis moving; no document mutation.
  var virtual=Object.create(g);virtual.frames=[Object.assign({},f,{ricoMapScrollV1:{type:'right',pixelsPerStep:1,ticksPerStep:1}})];
  var editor=Object.create(ed);editor.graphic=virtual;fake=Object.create(self);fake.editor=editor;
 }
 var check=map.assess(fake,args,true);
 if(!check.ok&&!check.minimumTicks&&!check.hard)return null;
 return {self:fake,check:check,still:still};
}
function run(self,args,raw,c){
 var sid=audio.parseSID(raw),t=timing(sid,args),check=c.check;
 if(check.hard)throw Error(check.reason);
 var d=map.collect(c.self,args,check);
 if(c.still){d.dx=0;d.dy=0;d.type='static';d.pixels=0;d.ticks=1;}
 else{
  // Additional CPU headroom for original PLAY and ZP isolation. On
  // 1px/1T maps there are eight raster frames between coarse updates.
  var frames=(d.uniform?3:4)+(t.hz>=100?1:0),min=Math.max(check.minimumTicks||1,Math.ceil(frames/Math.floor(8/d.pixels)));
  if(d.ticks<min){
   // Keep original project and speed. Never silently slow a PRG.
   var msg='Map Scroll + SID: '+d.pixels+' px/tick necesitan al menos '+min+' ticks para el margen de CPU PAL. Exportar con '+min+' ticks sin modificar el proyecto?';
   if(args.download===false||typeof root.confirm!=='function'||!root.confirm(msg)){state.phase='cancelled';state.lastError=msg;return false;}
   d.ticks=min;
  }
 }
 var result=assemble(self,d,sid,t);
 state.phase='assembled';state.lastError=null;
 state.lastExport={mode:'TEST492 synchronized Map Scroll + SID',direction:d.type,pixels:d.pixels,ticks:d.ticks,source:[d.w,d.h],ecm:d.ecm,glyphs:d.glyphs,
  sidLoad:a(sid.load),sidInit:a(sid.init),sidPlay:a(sid.play),sidBytes:sid.bytes.length,core:a(result.core),rateHz:t.hz,hardwareCIA:t.cia,bytes:result.prg.length};
 root.RICO_TEST228_LAST_EXPORT=Object.assign({integrated:true,frames:1,patches:1,requestedMode:t.requested===0?'AUTO':t.requested===1?'MANUAL_50':'MANUAL_100'},state.lastExport);
 root.RICO_TEST212_LAST_EXPORT=root.RICO_TEST228_LAST_EXPORT;
 root.RICO_TEST207_LAST_ERROR=null;
 console.info('[TEST492]',state.lastExport);
 var status=typeof document!=='undefined'&&document.getElementById('ricoSid207Status');
 if(status)status.textContent='TEST492 '+d.type+' + PSID · '+(t.cia?'CIA original':t.hz+' Hz')+' · '+(d.ecm?'ECM':'Standard');
 if(args.download!==false)root.download(result.prg,(args.filename||'C64').replace(/\.prg$/i,'')+'_RICO492_SID.prg','application/prg');
 return result.prg;
}
ToPRGAdv.prototype.createPRG=function(args){
 args=args||{};
 if(!selected(args))return prior.apply(this,arguments);
 var c=candidate(this,args);
 if(!c)return prior.apply(this,arguments);
 // Preserve earlier exact-size fast paths for high-cadence standard maps
 // (and ping-pong/multiframe/specialized cases outside TEST462).
 if(!c.still&&c.check.minimumTicks&&!c.check.ecm&&!c.check.geometry.normalized&&c.check.geometry.W===40&&c.check.geometry.H===25)return prior.apply(this,arguments);
 var raw=args.sidData||audio.getSelectedBytes&&audio.getSelectedBytes();
 if(!raw)return prior.apply(this,arguments);
 try{return run(this,args,raw,c);}
 catch(e){state.phase='error';state.lastError=String(e&&e.message||e);root.RICO_TEST207_LAST_ERROR=state.lastError;console.error('[TEST492]',e);if(root.alert)root.alert('Map Scroll + SID: '+state.lastError);return false;}
};
root.RICO_MAP_SCROLL_SID492={version:492,state:state,candidate:candidate,timing:timing,build:build,assemble:assemble,run:run};
console.info('[TEST492] Original PSID is now integrated into synchronized single-frame map exports.');
})(window);
