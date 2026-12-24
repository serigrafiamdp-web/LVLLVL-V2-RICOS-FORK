/* TEST473 — one Teletext Level 1 page with native FLASH and DOUBLE HEIGHT from the current grid layer/frame.
 * Native 7-bit alpha/contiguous mosaics, colour/background and FLASH/STEADY codes.
 * No C64 export, animation scheduler, hold mosaics or enhancement packets.
 * Reference masks from charsets/teletext_12x20.png using opaque white pixels.
 */
(function (root) {
  'use strict';
  if(root.RICO_TELETEXT_EXPORT473)return;
  var WIDTH=40, HEIGHT=25, PIXELS=240, STATES=256, INF=1e15, WEIGHT=10000000, FLASH_WEIGHT=1000;
  // LVLLVL palette order is BGR; native Teletext control code ordering is RGB.
  var TO_TT=[0,4,2,6,1,5,3,7];
  var GLYPH_MASKS=(
    '000000000000000000000000000000000000000000000000000000000000 ' +
    '0000000c00c00c00c00c00c00c00c00c00c00000000c00c0000000000000 ' +
    '000000330330330330330330000000000000000000000000000000000000 ' +
    '0000000f01f839c30c300300fc0fc0300300300300ffcffc000000000000 ' +
    '0000003f07f8edcccccc0ec07f03f80dc0cccccedc7f83f0000000000000 ' +
    '000000f00f00f0cf1c0380700e01c0380700e3cc3c03c03c000000000000 ' +
    '000000300780fc0cc0cc0fc0780780fcccfcc78e787fc3cc000000000000 ' +
    '0000000c00c00c00c00c00c0000000000000000000000000000000000000 ' +
    '0000000300700e01c03803003003003003801c00e0070030000000000000 ' +
    '0000003003801c00e00700300300300300700e01c0380300000000000000 ' +
    '0000000c00c0cccedc7f83f00c00c03f07f8edcccc0c00c0000000000000 ' +
    '0000000000000c00c00c00c0ffcffc0c00c00c00c0000000000000000000 ' +
    '0000000000000000000000000000000000000c00c00c01c0380300000000 ' +
    '0000000000000000000000003f03f0000000000000000000000000000000 ' +
    '0000000000000000000000000000000000000000000c00c0000000000000 ' +
    '00000000000000c01c0380700e01c0380700e00c00000000000000000000 ' +
    '0000000c01e03f0738e1cc0cc0cc0cc0ce1c7383f01e00c0000000000000 ' +
    '0000000c00c03c03c00c00c00c00c00c00c00c00c03f03f0000000000000 ' +
    '0000003f07f8e1cc0c00c01c0f81f0380700e00c00ffcffc000000000000 ' +
    '000000ffcffc00c01c0380300f00f801c00cc0ce1c7f83f0000000000000 ' +
    '0000000300300f01f03b0730e30c30ffcffc030030030030000000000000 ' +
    '000000ffcffcc00c00ff0ff801c00c00c00cc0ce1c7f83f0000000000000 ' +
    '0000000f01f0380700e00c00ff0ff8c1cc0cc0ce1c7f83f0000000000000 ' +
    '000000ffcffc00c01c0380700e01c0380300300300300300000000000000 ' +
    '0000003f07f8e1cc0cc0ce1c7f87f8e1cc0cc0ce1c7f83f0000000000000 ' +
    '0000003f07f8e1cc0cc0ce0c7fc3fc00c01c0380703e03c0000000000000 ' +
    '0000000000000000000c00c00000000000000000000c00c0000000000000 ' +
    '0000000000000000000c00c00000000000000c00c00c01c0380300000000 ' +
    '0000000300700e01c0380700e00e007003801c00e0070030000000000000 ' +
    '000000000000000000ffcffc000000ffcffc000000000000000000000000 ' +
    '0000003003801c00e007003801c01c0380700e01c0380300000000000000 ' +
    '0000003f07f8e1cc1c0380700e00c00c00c00000000c00c0000000000000 ' +
    '0000003f07f8e1cc0ccfccfccccccccfccfcc00e007f03f0000000000000 ' +
    '0000000c01e03f0738e1cc0cc0cc0cffcffcc0cc0cc0cc0c000000000000 ' +
    '000000ff0ff8c1cc0cc0cc1cff8ff8c1cc0cc0cc1cff8ff0000000000000 ' +
    '0000003f07f8e1cc0cc00c00c00c00c00c00c0ce1c7f83f0000000000000 ' +
    '000000ff0ff8c1cc0cc0cc0cc0cc0cc0cc0cc0cc1cff8ff0000000000000 ' +
    '000000ffcffcc00c00c00c00ff0ff0c00c00c00c00ffcffc000000000000 ' +
    '000000ffcffcc00c00c00c00ff0ff0c00c00c00c00c00c00000000000000 ' +
    '0000003f07f8e1cc0cc00c00c00c00c3cc3cc0ce0c7fc3fc000000000000 ' +
    '000000c0cc0cc0cc0cc0cc0cffcffcc0cc0cc0cc0cc0cc0c000000000000 ' +
    '0000003f03f00c00c00c00c00c00c00c00c00c00c03f03f0000000000000 ' +
    '00000000c00c00c00c00c00c00c00c00c00cc0ce1c7f83f0000000000000 ' +
    '000000c0cc1cc38c70ce0dc0f80f80dc0ce0c70c38c1cc0c000000000000 ' +
    '000000c00c00c00c00c00c00c00c00c00c00c00c00ffcffc000000000000 ' +
    '000000c0cc0cf3cffcdeccccccccccc0cc0cc0cc0cc0cc0c000000000000 ' +
    '000000c0cc0cc0cc0cf0cf8cdcccecc7cc3cc0cc0cc0cc0c000000000000 ' +
    '0000003f07f8e1cc0cc0cc0cc0cc0cc0cc0cc0ce1c7f83f0000000000000 ' +
    '000000ff0ff8c1cc0cc0cc1cff8ff0c00c00c00c00c00c00000000000000 ' +
    '0000003f07f8e1cc0cc0cc0cc0cc0cccccfcc78e787fc3cc000000000000 ' +
    '000000ff0ff8c1cc0cc0cc1cff8ff0cc0ce0c70c38c1cc0c000000000000 ' +
    '0000003f07f8e1cc0cc00e007f03f801c00cc0ce1c7f83f0000000000000 ' +
    '000000ffcffc0c00c00c00c00c00c00c00c00c00c00c00c0000000000000 ' +
    '000000c0cc0cc0cc0cc0cc0cc0cc0cc0cc0cc0ce1c7f83f0000000000000 ' +
    '000000c0cc0cc0cc0cc0ce1c7383303303f01e00c00c00c0000000000000 ' +
    '000000c0cc0cc0cc0cc0cc0cc0cc0ccccccccccffc7f8330000000000000 ' +
    '000000c0cc0cc0ce1c7383f01e01e03f0738e1cc0cc0cc0c000000000000 ' +
    '000000c0cc0cc0ce1c7383f01e00c00c00c00c00c00c00c0000000000000 ' +
    '000000ffcffc00c01c0380700e01c0380700e00c00ffcffc000000000000 ' +
    '0000000000000c01c0380300ffcffc3003801c00c0000000000000000000 ' +
    '000000c00c00c00c00c00c00c00c00cf0cf801c01c0380700e00c00fc0fc ' +
    '0000000000000c00e0070030ffcffc0300700e00c0000000000000000000 ' +
    '0000000000000c00c03f07f8edcccc0c00c00c00c0000000000000000000 ' +
    '000000330330330330ffcffc330330ffcffc330330330330000000000000 ' +
    '000000000000000000000000ffcffc000000000000000000000000000000 ' +
    '0000000000000000003f03f801c00c3fc7fce0ce0c7fc3fc000000000000 ' +
    '000000c00c00c00c00ff0ff8c1cc0cc0cc0cc0cc1cff8ff0000000000000 ' +
    '0000000000000000003fc7fce00c00c00c00c00e007fc3fc000000000000 ' +
    '00000000c00c00c00c3fc7fce0cc0cc0cc0cc0ce0c7fc3fc000000000000 ' +
    '0000000000000000003f07f8e1cc0cffcffcc00e007f03f0000000000000 ' +
    '0000000300700e00c00c00c03f03f00c00c00c00c00c00c0000000000000 ' +
    '0000000000000000003fc7fce0cc0cc0cc0cc0ce0c7fc3fc00c01c3f83f0 ' +
    '000000c00c00c00c00ff0ff8c1cc0cc0cc0cc0cc0cc0cc0c000000000000 ' +
    '0000000c00c00000003c03c00c00c00c00c00c00c03f03f0000000000000 ' +
    '0000000c00c00000000c00c00c00c00c00c00c00c00c00c00c01c0380300 ' +
    '00000030030030030030c31c3383703e03e037033831c30c000000000000 ' +
    '0000003c03c00c00c00c00c00c00c00c00c00c00c03f03f0000000000000 ' +
    '000000000000000000f30ff8dfcccccccccccccccccccccc000000000000 ' +
    '000000000000000000ff0ff8c1cc0cc0cc0cc0cc0cc0cc0c000000000000 ' +
    '0000000000000000003f07f8e1cc0cc0cc0cc0ce1c7f83f0000000000000 ' +
    '000000000000000000ff0ff8c1cc0cc0cc0cc0cc1cff8ff0c00c00c00c00 ' +
    '0000000000000000003fc7fce0cc0cc0cc0cc0ce0c7fc3fc00c00c00c00c ' +
    '00000000000000000033c37c3e03c0300300300300300300000000000000 ' +
    '0000000000000000003fc7fce00e007f03f801c01cff8ff0000000000000 ' +
    '0000000c00c00c00c03f03f00c00c00c00c00c00e0070030000000000000 ' +
    '000000000000000000c0cc0cc0cc0cc0cc0cc0ce0c7fc3fc000000000000 ' +
    '000000000000000000c0cc0cc0ce1c7383303303f01e00c0000000000000 ' +
    '000000000000000000c0cc0cc0cc0ccccccccccffc7f8330000000000000 ' +
    '000000000000000000c0ce1c7383f01e01e03f0738e1cc0c000000000000 ' +
    '000000000000000000c0cc0cc0cc0cc0cc0cc0ce0c7fc3fc00c01c3f83f0 ' +
    '000000000000000000ffcffc0300700e01c0380300ffcffc000000000000 ' +
    '00000030030030030030030030030030c30c03c07c0ec0cc0fc0fc00c00c ' +
    '000000330330330330330330330330330330330330330330000000000000 ' +
    '000000f00f801c01c0f80f801c01c0f8cf0c03c07c0ec0cc0fc0fc00c00c ' +
    '0000000000000c00c0000000ffcffc0000000c00c0000000000000000000 ' +
    '000000ffcffcffcffcffcffcffcffcffcffcffcffcffcffc000000000000 ' +
    '000000000000000000000000000000000000000000000000000000000000 ' +
    'fc0fc0fc0fc0fc0fc0000000000000000000000000000000000000000000 ' +
    '03f03f03f03f03f03f000000000000000000000000000000000000000000 ' +
    'ffffffffffffffffff000000000000000000000000000000000000000000 ' +
    '000000000000000000fc0fc0fc0fc0fc0fc0fc0fc0000000000000000000 ' +
    'fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0000000000000000000 ' +
    '03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0fc0fc0000000000000000000 ' +
    'fffffffffffffffffffc0fc0fc0fc0fc0fc0fc0fc0000000000000000000 ' +
    '00000000000000000003f03f03f03f03f03f03f03f000000000000000000 ' +
    'fc0fc0fc0fc0fc0fc003f03f03f03f03f03f03f03f000000000000000000 ' +
    '03f03f03f03f03f03f03f03f03f03f03f03f03f03f000000000000000000 ' +
    'ffffffffffffffffff03f03f03f03f03f03f03f03f000000000000000000 ' +
    '000000000000000000ffffffffffffffffffffffff000000000000000000 ' +
    'fc0fc0fc0fc0fc0fc0ffffffffffffffffffffffff000000000000000000 ' +
    '03f03f03f03f03f03fffffffffffffffffffffffff000000000000000000 ' +
    'ffffffffffffffffffffffffffffffffffffffffff000000000000000000 ' +
    '000000000000000000000000000000000000000000fc0fc0fc0fc0fc0fc0 ' +
    'fc0fc0fc0fc0fc0fc0000000000000000000000000fc0fc0fc0fc0fc0fc0 ' +
    '03f03f03f03f03f03f000000000000000000000000fc0fc0fc0fc0fc0fc0 ' +
    'ffffffffffffffffff000000000000000000000000fc0fc0fc0fc0fc0fc0 ' +
    '000000000000000000fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0 ' +
    'fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0 ' +
    '03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0 ' +
    'fffffffffffffffffffc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0 ' +
    '00000000000000000003f03f03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0 ' +
    'fc0fc0fc0fc0fc0fc003f03f03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0 ' +
    '03f03f03f03f03f03f03f03f03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0 ' +
    'ffffffffffffffffff03f03f03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0 ' +
    '000000000000000000fffffffffffffffffffffffffc0fc0fc0fc0fc0fc0 ' +
    'fc0fc0fc0fc0fc0fc0fffffffffffffffffffffffffc0fc0fc0fc0fc0fc0 ' +
    '03f03f03f03f03f03ffffffffffffffffffffffffffc0fc0fc0fc0fc0fc0 ' +
    'fffffffffffffffffffffffffffffffffffffffffffc0fc0fc0fc0fc0fc0 ' +
    '00000000000000000000000000000000000000000003f03f03f03f03f03f ' +
    'fc0fc0fc0fc0fc0fc000000000000000000000000003f03f03f03f03f03f ' +
    '03f03f03f03f03f03f00000000000000000000000003f03f03f03f03f03f ' +
    'ffffffffffffffffff00000000000000000000000003f03f03f03f03f03f ' +
    '000000000000000000fc0fc0fc0fc0fc0fc0fc0fc003f03f03f03f03f03f ' +
    'fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc003f03f03f03f03f03f ' +
    '03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0fc0fc003f03f03f03f03f03f ' +
    'fffffffffffffffffffc0fc0fc0fc0fc0fc0fc0fc003f03f03f03f03f03f ' +
    '00000000000000000003f03f03f03f03f03f03f03f03f03f03f03f03f03f ' +
    'fc0fc0fc0fc0fc0fc003f03f03f03f03f03f03f03f03f03f03f03f03f03f ' +
    '03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f03f ' +
    'ffffffffffffffffff03f03f03f03f03f03f03f03f03f03f03f03f03f03f ' +
    '000000000000000000ffffffffffffffffffffffff03f03f03f03f03f03f ' +
    'fc0fc0fc0fc0fc0fc0ffffffffffffffffffffffff03f03f03f03f03f03f ' +
    '03f03f03f03f03f03fffffffffffffffffffffffff03f03f03f03f03f03f ' +
    'ffffffffffffffffffffffffffffffffffffffffff03f03f03f03f03f03f ' +
    '000000000000000000000000000000000000000000ffffffffffffffffff ' +
    'fc0fc0fc0fc0fc0fc0000000000000000000000000ffffffffffffffffff ' +
    '03f03f03f03f03f03f000000000000000000000000ffffffffffffffffff ' +
    'ffffffffffffffffff000000000000000000000000ffffffffffffffffff ' +
    '000000000000000000fc0fc0fc0fc0fc0fc0fc0fc0ffffffffffffffffff ' +
    'fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0fc0ffffffffffffffffff ' +
    '03f03f03f03f03f03ffc0fc0fc0fc0fc0fc0fc0fc0ffffffffffffffffff ' +
    'fffffffffffffffffffc0fc0fc0fc0fc0fc0fc0fc0ffffffffffffffffff ' +
    '00000000000000000003f03f03f03f03f03f03f03fffffffffffffffffff ' +
    'fc0fc0fc0fc0fc0fc003f03f03f03f03f03f03f03fffffffffffffffffff ' +
    '03f03f03f03f03f03f03f03f03f03f03f03f03f03fffffffffffffffffff ' +
    'ffffffffffffffffff03f03f03f03f03f03f03f03fffffffffffffffffff ' +
    '000000000000000000ffffffffffffffffffffffffffffffffffffffffff ' +
    'fc0fc0fc0fc0fc0fc0ffffffffffffffffffffffffffffffffffffffffff ' +
    '03f03f03f03f03f03fffffffffffffffffffffffffffffffffffffffffff ' +
    'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'
  ).split(' ');
  var refs=Object.create(null), hex='0123456789abcdef';
  function addReference(mask,mode,code){
    var r=refs[mask]||(refs[mask]=[-1,-1]);
    if(r[mode]<0)r[mode]=code;
  }
  for(var i=0;i<96;i++) {
    addReference(GLYPH_MASKS[i],0,i+32);
    if(i+32>=0x40&&i+32<=0x5f)addReference(GLYPH_MASKS[i],1,i+32);
  }
  for(var i=0;i<32;i++){
    addReference(GLYPH_MASKS[96+i],1,0x20+i);
    addReference(GLYPH_MASKS[128+i],1,0x60+i);
  }
  var blank='0'.repeat(60);
  addReference(blank,0,0x20);addReference(blank,1,0x20);
  function maskInfo(bits,flipH,flipV){
    if(!bits||bits.length!==PIXELS)return {mask:blank,ones:0};
    var str='', n=0, accum=0;
    for(var y=0;y<20;y++)for(var x=0;x<12;x++){
      var bit=bits[(flipV?19-y:y)*12+(flipH?11-x:x)]?1:0;
      n+=bit;accum=(accum<<1)|bit;
      if((x&3)===3){str+=hex[accum];accum=0;}
    }
    return {mask:str,ones:n};
  }
  function inverse(mask){var out='';for(var i=0;i<mask.length;i++)out+=hex[15-parseInt(mask[i],16)];return out;}
  function target(mask,ones,fg,bg,flash){
    return {mask:mask,ones:ones,fg:fg,bg:bg,flash:!!flash&&ones>0&&fg!==bg,same:refs[mask]||[-1,-1],inv:refs[inverse(mask)]||[-1,-1]};
  }
  function uniform(color){return target(blank,0,7,color);}
  function pixelCost(c,fg,bg,inverted){
    return (c.ones*((inverted?bg:fg)!==c.fg?1:0))+
      (PIXELS-c.ones)*((inverted?fg:bg)!==c.bg?1:0);
  }
  function solidCost(c,color){return pixelCost(c,color,color,false);}
  // LVLLVL Blink inverts its bitmap; native FLASH instead hides foreground pixels.
  // Compare the native requested hidden phase as well, without sacrificing
  // visible artwork just to insert a flash control into a crowded row.
  function flashCost(c,fg,bg,ones,fl){
    if(c.flash){
      if(fl)return bg===c.bg?0:PIXELS;
      return ones*(fg!==c.bg?1:0)+(PIXELS-ones)*(bg!==c.bg?1:0);
    }
    return fl&&ones>0&&fg!==bg?solidCost(c,bg):0;
  }
  function state(mode,fg,bg,fl,dh){return ((dh||0)<<8)|(fl<<7)|(mode<<6)|(fg<<3)|bg;}
  // All colour and FLASH controls are spacing attributes with Hold off.
  // FLASH is set-after, STEADY set-at, and both reset at the start of a row.
  function encodeRow(cells,strict){
    var hasFlash=cells.some(function(c){return c&&c.flash;});
    var size=strict?512:(hasFlash?STATES:128);
    var costs=new Float64Array(size);costs.fill(INF);costs[state(0,7,0,0)]=0;
    var history=[];
    for(var x=0;x<WIDTH;x++){
      var c=cells[x]||uniform(0);
      var next=new Float64Array(size);next.fill(INF);
      var prev=new Int16Array(size);prev.fill(-1);
      var codes=new Uint8Array(size), errors=new Uint16Array(size), flashErrors=new Uint16Array(size);
      function offer(from,to,code,err,ferr,ctrl){
        if(strict&&(err||ferr||(to&7)!==c.bg))return;
        var score=costs[from]+err*WEIGHT+ferr*FLASH_WEIGHT+ctrl;
        if(score>=next[to])return;
        next[to]=score;prev[to]=from;codes[to]=code;errors[to]=err;flashErrors[to]=ferr;
      }
      for(var k=0;k<size;k++){
        if(costs[k]>=INF)continue;
        var dh=(k>>8)&1,fl=(k>>7)&1,m=(k>>6)&1,fg=(k>>3)&7,bg=k&7;
        var same=c.same[m],inv=c.inv[m];
        // On a double-height row, every requested pair must be emitted in DH mode.
        // A normal visible glyph must be in normal-height mode. Background blanks
        // can carry spacing controls, but never replace the actual DH glyph.
        if(!strict||!!dh===!!c.double){
          if(same>=0)offer(k,k,same,pixelCost(c,fg,bg,false),flashCost(c,fg,bg,c.ones,fl),0);
          if(!strict&&inv>=0)offer(k,k,inv,pixelCost(c,fg,bg,true),flashCost(c,fg,bg,PIXELS-c.ones,fl),0);
        }
        if(strict&&c.double)continue;
        var blankError=solidCost(c,bg),blankFlash=flashCost(c,bg,bg,0,0);
        offer(k,k,0x20,blankError,blankFlash,0);
        if(m===1&&(!strict||!dh))offer(k,k,0x7f,solidCost(c,fg),flashCost(c,fg,bg,PIXELS,fl),0);
        for(var nm=0;nm<2;nm++)for(var nf=1;nf<8;nf++){
          var dest=state(nm,nf,bg,fl,dh);
          if(dest!==k)offer(k,dest,(nm?0x10:0)+nf,blankError,blankFlash,1);
        }
        if(bg!==0)offer(k,state(m,fg,0,fl,dh),0x1c,solidCost(c,0),flashCost(c,0,0,0,0),1);
        if(bg!==fg)offer(k,state(m,fg,fg,fl,dh),0x1d,solidCost(c,fg),flashCost(c,fg,fg,0,0),1);
        if(hasFlash&&!fl)offer(k,state(m,fg,bg,1,dh),0x08,blankError,blankFlash,1);
        if(fl)offer(k,state(m,fg,bg,0,dh),0x09,blankError,blankFlash,1);
        if(strict&&!dh)offer(k,state(m,fg,bg,fl,1),0x0d,blankError,blankFlash,1);
        if(strict&&dh)offer(k,state(m,fg,bg,fl,0),0x0c,blankError,blankFlash,1);
      }
      history.push({prev:prev,codes:codes,errors:errors,flashErrors:flashErrors});
      costs=next;
    }
    var end=0;
    for(var k=1;k<size;k++)if(costs[k]<costs[end])end=k;
    if(costs[end]>=INF)return {impossible:true};
    var row=new Uint8Array(WIDTH), difference=[];
    for(var x=WIDTH-1;x>=0;x--){
      var h=history[x];row[x]=h.codes[end];
      if(h.errors[end]||h.flashErrors[end]){
        var d={x:x,error:h.errors[end]};
        if(h.flashErrors[end])d.flashError=h.flashErrors[end];
        difference.push(d);
      }
      end=h.prev[end];
    }
    difference.reverse();
    return {bytes:row,difference:difference};
  }
  function getLayer(ed){
    return ed&&ed.layers&&ed.layers.getSelectedLayerObject();
  }
  function active(ed){
    try {
      var tt=root.RICO_TEST468_TELETEXT,l=getLayer(ed);
      return !!(tt&&ed&&ed.graphic&&ed.graphic.getType()!=='sprite'&&l&&l.getType()==='grid'&&tt.isTeletext(l.getTileSet()));
    } catch(e) {return false;} // editor layer may not yet be connected during startup
  }
  function colorIndex(n,used,x,y,invalid) {
    if(n===false||n===-1||typeof n==='undefined')n=0;
    if(!Number.isInteger(n)||n<0||n>7){
      if(used)invalid.push({x:x,y:y,color:n});
      n=0;
    }
    return TO_TT[n];
  }
  function readFrame(ed,readCell,diagnostics){
    var tt=root.RICO_TEST468_TELETEXT,l=getLayer(ed);
    if(!active(ed))throw Error('Select the Teletext (12x20) tileset first.');
    if(!tt.isPalette(l.getColorPalette()))throw Error('The active layer must use the 8-color Teletext palette.');
    if(l.getColorPerMode()!=='cell'||l.getBlockModeEnabled()||!/^(textmode|c64standard)$/.test(l.getScreenMode()))
      throw Error('Use Text Mode, Color Per Cell, and Block Mode off.');
    var w=Number(l.getGridWidth()),h=Number(l.getGridHeight());
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||w>WIDTH||h<1||h>HEIGHT)throw Error('Teletext supports up to 40 columns x 25 rows. Resize the artwork before export.');
    var ts=l.getTileSet(),frame=ed.graphic.getCurrentFrame(),fb=l.getBackgroundColor(frame);
    // TEST489: diagnostic-only mode may isolate invalid rows. Normal export
    // never receives diagnostics and must still reject invalid artwork.
    var preview=Array.isArray(diagnostics),invalidRows=Object.create(null);
    function problem(message,ys,x,y){
      if(!preview)throw Error(message);
      var affected=ys.filter(function(n){return n>=0&&n<h;});
      affected.forEach(function(n){invalidRows[n]=true;});
      diagnostics.push({message:message,rows:affected,x:x,y:y});
    }
    var rows=[],bad=[],rotated=[],flip=l.getHasTileFlip&&l.getHasTileFlip(),rotate=l.getHasTileRotate&&l.getHasTileRotate(),cache=Object.create(null);
    for(var y=0;y<h;y++){
      var row=[];
      for(var x=0;x<w;x++){
        var c=readCell?readCell(l,x,y,frame):l.getCell({x:x,y:y,frame:frame});
        if(!c){row.push(uniform(colorIndex(fb,true,x,y,bad)));continue;}
        var code=c.t, fh=!!(flip&&c.fh),fv=!!(flip&&c.fv),key=code+':'+(+fh)+':'+(+fv);
        var mi=cache[key];
        if(!mi){
          var tile=ts.tileData&&ts.tileData[code];
          var blink=!!(tile&&tile.props&&tile.props.animated==='blink');
          // Always export the clean base bitmap, never the inverted blink phase.
          var pixels=blink&&tile.data?tile.data[0]:ts.currentTileData&&ts.currentTileData[code];
          if(!pixels&&tile&&tile.data)pixels=tile.data[0];
          mi=cache[key]=maskInfo(pixels,fh,fv);
          mi.flash=blink;
        }
        var bg=c.bc;
        if(bg===false||bg===-1||typeof bg==='undefined')bg=fb;
        var f=colorIndex(c.fc,mi.ones>0,x,y,bad),b=colorIndex(bg,(mi.ones<PIXELS||mi.flash),x,y,bad);
        if(rotate&&c.rz&&mi.ones>0&&mi.ones<PIXELS&&f!==b)rotated.push({x:x,y:y});
        var item=target(mi.mask,mi.ones,f,b,mi.flash);
        var index=root.RICO_TEST473_INDEX,half=index&&index.half(ts,code);
        if(half){
          if(fh||fv||(rotate&&c.rz))problem('Double-height glyphs cannot be flipped or rotated. Row '+(y+1)+', column '+(x+1)+'.',[y,y+(half.isBottom?-1:1)],x,y);
          var base=ts.tileData[half.source].data[0],source=maskInfo(base);
          if(maskInfo(index.stretched(base,half.isBottom)).mask!==mi.mask)problem('Edited double-height half cannot be represented natively. Row '+(y+1)+', column '+(x+1)+'.',[y,y+(half.isBottom?-1:1)],x,y);
          item.half=half;item.base=source;item.rawFlash=mi.flash;
        }
        row.push(item);
      }
      rows.push(row);
    }
    if(bad.length){
      var b=bad[0];
      if(!preview)throw Error(bad.length+' color value(s) outside 0–7. First: row '+(b.y+1)+', column '+(b.x+1)+' (color '+b.color+'). Recolor these cells using the Teletext palette.');
      bad.forEach(function(b){problem('Color '+b.color+' outside 0–7 at row '+(b.y+1)+', column '+(b.x+1)+'. Use the Teletext palette.',[b.y],b.x,b.y);});
    }
    if(rotated.length){
      if(!preview)throw Error('Rotated glyphs are not supported in this first Level 1 export. First: row '+(rotated[0].y+1)+', column '+(rotated[0].x+1)+'.');
      rotated.forEach(function(b){problem('Rotated glyph at row '+(b.y+1)+', column '+(b.x+1)+'.',[b.y],b.x,b.y);});
    }
    // Resolve pairs to one native glyph. The next scanline row is reserved
    // by Level 1, including columns which did not contain double-height text.
    var reserved=Object.create(null),doubleRows=Object.create(null);
    for(var y=0;y<h;y++){
      if(reserved[y])continue;
      var row=rows[y],hasDouble=row.some(function(c){return !!c.half;});
      if(!hasDouble)continue;
      if(preview&&!row.some(function(c){return c.half&&!c.half.isBottom;})){
        // Orphan lower halves do not consume another, unrelated row.
        row.forEach(function(c,x){if(c.half)problem('Orphan double-height bottom half at row '+(y+1)+', column '+(x+1)+'.',[y],x,y);});
        continue;
      }
      if(y===h-1){problem('Double height needs an entire row below row '+(y+1)+'.',[y],null,y);continue;}
      var lower=rows[y+1];
      for(var x=0;x<w;x++){
        var a=row[x],b=lower[x];
        if(a.half){
          if(a.half.isBottom||!b.half||!b.half.isBottom||b.half.top!==a.half.top||a.fg!==b.fg||a.bg!==b.bg||a.rawFlash!==b.rawFlash){
            problem('Incomplete or inconsistent double-height pair at row '+(y+1)+', column '+(x+1)+'. Paint both halves together with the same colors and Blink.',[y,y+1],x,y);continue;
          }
          var t=target(a.base.mask,a.base.ones,a.fg,a.bg,a.rawFlash);t.double=true;row[x]=t;
        }else if(b.half||solidCost(b,a.bg)!==0){
          problem('Row '+(y+2)+' is reserved by Teletext double height. Remove other artwork at column '+(x+1)+' and match the background above.',[y,y+1],x,y+1);
        }
      }
      if(preview&&(invalidRows[y]||invalidRows[y+1])){invalidRows[y]=true;invalidRows[y+1]=true;}
      else doubleRows[y]=true;
      reserved[y+1]=true;
    }
    var result={rows:rows,width:w,height:h,frame:frame,layer:l,doubleRows:doubleRows,reserved:reserved};
    if(preview)result.invalidRows=invalidRows;
    return result;
  }
  function isVisible(c){return solidCost(c,0)>0;}
  function encodeScreen(src,format,rowEncoder,diagnostics){
    var page=[],diff=[],skippedHeader=false,preview=Array.isArray(diagnostics),invalidRows=Object.assign(Object.create(null),src.invalidRows||{});
    function problem(message,ys,y){
      if(!preview)throw Error(message);
      var affected=ys.filter(function(n){return n>=0&&n<src.height;});
      affected.forEach(function(n){invalidRows[n]=true;});
      diagnostics.push({message:message,rows:affected,y:y,x:null});
    }
    if(!preview&&Object.keys(invalidRows).length)throw Error('Teletext preview contains invalid rows. Correct the artwork before export.');
    var offset=format==='tti'&&src.height<HEIGHT?1:0;
    if(format==='tti'&&src.height===HEIGHT)
      skippedHeader=(src.rows[0]||[]).some(isVisible);
    if(format==='tti'&&offset===0&&src.doubleRows&&src.doubleRows[0])problem('TTI header row cannot contain a double-height glyph. Move it below the header or export RAW BIN.',[0,1],0);
    Object.keys(src.doubleRows||{}).forEach(function(key){var sy=Number(key);if(sy+offset+1>=HEIGHT)problem('Double-height pair exceeds the 25-row Teletext page.',[sy,sy+1],sy);});
    for(var y=0;y<HEIGHT;y++){
      var sy=y-offset;
      var cells=sy>=0&&sy<src.height?src.rows[sy]:[];
      if(format==='tti'&&y===0)cells=[];
      if(src.reserved&&src.reserved[sy])cells=[];
      if(preview&&invalidRows[sy]){page.push(new Uint8Array(WIDTH).fill(0x20));continue;}
      var encoded=(rowEncoder||encodeRow)(cells,!!(src.doubleRows&&src.doubleRows[sy]));
      if(encoded.impossible){
        problem('Row '+(sy+1)+' has no exact Level 1 double-height encoding. Leave blank cells before the first double-height glyph and around color, FLASH or height changes.',[sy,sy+1],sy);
        page.push(new Uint8Array(WIDTH).fill(0x20));continue;
      }
      page.push(encoded.bytes);
      encoded.difference.forEach(function(d){var item={x:d.x,y:sy,error:d.error};if(d.flashError)item.flashError=d.flashError;diff.push(item);});
    }
    var result={page:page,difference:diff,skippedHeader:skippedHeader};
    if(preview)result.invalidRows=invalidRows;
    return result;
  }
  function rawBytes(page){
    var bytes=new Uint8Array(WIDTH*HEIGHT);
    for(var y=0;y<HEIGHT;y++)bytes.set(page[y],y*WIDTH);
    return bytes;
  }
  function ttiBytes(page){
    var b=[];
    function ascii(s){for(var i=0;i<s.length;i++)b.push(s.charCodeAt(i));}
    // Page 100, one subpage, transmit + erase. CRLF and 8-bit MRG escapes.
    ascii('DE,LVLLVL RICO\r\nPN,10000\r\nSC,0000\r\nPS,C000\r\n');
    for(var row=1;row<HEIGHT;row++){
      ascii('OL,'+row+',');
      page[row].forEach(function(ch){b.push(ch<0x20?ch|0x80:ch);});
      ascii('\r\n');
    }
    return Uint8Array.from(b);
  }
  var status={version:473,last:null};
  function run(ed,format){
    try{
      var strict=root.RICO_TEST490_STRICT;
      if(strict&&strict.enabled(ed)){
        var check=strict.analyze(ed,format);
        if(!check.exact){status.last={downloaded:false,error:strict.reason(check)};root.alert('Strict Teletext: '+status.last.error+'\nCorrect the artwork or explicitly disable Strict to export an approximation.');return;}
      }
      var src=readFrame(ed), enc=encodeScreen(src,format);
      var notes=[];
      if(enc.skippedHeader)notes.push('TTI reserves row 0 for the receiver header. Your first artwork row will not be transmitted. Use RAW BIN to retain all 25 rows.');
      var flashDiff=enc.difference.filter(function(d){return d.flashError;});
      if(flashDiff.length)notes.push(flashDiff.length+' cell(s) could not preserve requested FLASH/STEADY behavior. Leave a spare background-colored cell before and after flashing groups. Each control takes one column.');
      if(enc.difference.length){
        notes.push(enc.difference.length+' cell(s) cannot be reproduced exactly with basic Level 1 spacing attributes. First positions (row,column): '+enc.difference.slice(0,8).map(function(d){return '('+(d.y+1)+','+(d.x+1)+')';}).join(' ')+'.');
      }
      if(ed.layers.getLayerCount&&ed.layers.getLayerCount()>1)notes.push('Only the selected grid layer is exported; other layers are not composited.');
      status.last={frame:src.frame,format:format,changed:enc.difference,headerOmitted:enc.skippedHeader,downloaded:false};
      if(notes.length&&!root.confirm(notes.join('\n\n')+'\n\nExport this preview anyway? Artwork will not be changed.'))return;
      var bytes=format==='tti'?ttiBytes(enc.page):rawBytes(enc.page);
      var f=(root.g_app&&g_app.fileManager&&g_app.fileManager.getFilename?g_app.fileManager.getFilename():'RICO')||'RICO';
      f=f.replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/ig,'_')||'RICO';
      var name=f+'_TELETEXT_F'+(src.frame+1)+'.'+format;
      download(new Blob([bytes],{type:'application/octet-stream'}),name,'application/octet-stream');
      status.last.downloaded=true;status.last.bytes=bytes.length;
      console.info('[TEST473] '+name+': '+bytes.length+' bytes, '+enc.difference.length+' differing cells');
    }catch(e){status.last={error:String(e&&e.message||e)};root.alert('Teletext export: '+status.last.error);}
  }

  var ids=['rico-export-teletext-tti','rico-export-teletext-bin'];
  function menuFor(app){
    var bar=app&&app.menuBar;
    if(!bar||!bar.menus)return null;
    return bar.menus.find(function(m){return m.getItem&&m.getItem('export-prg');});
  }
  function installMenu(app){
    var m=menuFor(app);if(!m)return;
    if(!m.getItem(ids[0]))m.addItem({id:ids[0],label:'Teletext Level 1 (TTI)...',visible:active(app.textModeEditor)});
    if(!m.getItem(ids[1]))m.addItem({id:ids[1],label:'Teletext 40x25 (RAW BIN)...',visible:active(app.textModeEditor)});
    refreshMenu(app);
  }
  function refreshMenu(app){
    var m=menuFor(app);if(!m)return;
    var on=active(app.textModeEditor);
    ids.forEach(function(id){var item=m.getItem(id);if(item&&item.setVisible)item.setVisible(on);});
  }
  function refreshApp(){if(root.g_app)refreshMenu(g_app);}
  function after(proto,name,cb){
    var old=proto[name];if(typeof old!=='function')return;
    proto[name]=function(){var r=old.apply(this,arguments);cb.call(this);return r;};
  }
  if(typeof Editor!=='undefined'){
    after(Editor.prototype,'buildInterface',function(){installMenu(this);});
    var nativeClick=Editor.prototype.menuClick;
    Editor.prototype.menuClick=function(id){
      if(id===ids[0]||id===ids[1]){run(this.textModeEditor,id===ids[0]?'tti':'bin');return;}
      return nativeClick.apply(this,arguments);
    };
    if(typeof UI!=='undefined')UI.on('ready',function(){if(root.g_app)installMenu(g_app);});
    if(typeof TileSetManager!=='undefined')after(TileSetManager.prototype,'tileSetUpdated',refreshApp);
    if(typeof Layers!=='undefined')after(Layers.prototype,'selectLayer',refreshApp);
    if(typeof TextModeEditor!=='undefined')after(TextModeEditor.prototype,'loadScreen',refreshApp);
  }
  root.RICO_TELETEXT_EXPORT473={version:473,encodeRow:encodeRow,encodeScreen:encodeScreen,
    rawBytes:rawBytes,ttiBytes:ttiBytes,readFrame:readFrame,target:target,uniform:uniform,
    masks:GLYPH_MASKS.slice(),maskInfo:maskInfo,status:status,run:run,refreshMenu:refreshMenu};
  console.info('[TEST473] Single-frame Teletext Level 1 TTI / RAW BIN export with native FLASH and DOUBLE HEIGHT.');
})(typeof window!=='undefined'?window:globalThis);
