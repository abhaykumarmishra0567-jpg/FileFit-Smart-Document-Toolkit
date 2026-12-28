'use strict';
(function(root){
  function pages(value,count){
    if(!Number.isInteger(count)||count<1)throw Error('No pages found.');
    const input=value.trim()||('1-'+count),out=[];
    for(const token of input.split(',')){
      const m=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if(!m)throw Error('Invalid page range: '+token);
      const a=Number(m[1]),b=Number(m[2]||m[1]);
      if(a<1||a>count||b<1||b>count)throw Error('Page range must be within 1–'+count+'.');
      for(let n=a;;n+=a<=b?1:-1){out.push(n-1);if(out.length>200)throw Error('Select at most 200 pages.');if(n===b)break;}
    }
    return out;
  }
  function dimensions(sw,sh,w,h){
    w=w||0;h=h||0;
    if(!w&&!h){w=sw;h=sh;}else if(!w)w=Math.max(1,Math.round(sw*h/sh));else if(!h)h=Math.max(1,Math.round(sh*w/sw));
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>6000||h>6000||w*h>24000000)throw Error('Use dimensions up to 6000 px and 24 megapixels.');
    return [w,h];
  }
  function geometry(sw,sh,w,h,mode,fx=.5,fy=.5){
    if(mode==='cover'){const s=Math.max(w/sw,h/sh),cw=w/s,ch=h/s;return [(sw-cw)*fx,(sh-ch)*fy,cw,ch,0,0,w,h];}
    if(mode==='contain'){const s=Math.min(w/sw,h/sh),dw=sw*s,dh=sh*s;return [0,0,sw,sh,(w-dw)*fx,(h-dh)*fy,dw,dh];}
    return [0,0,sw,sh,0,0,w,h];
  }
  const table=Uint32Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
  function crc32(a){let c=0xffffffff;for(const b of a)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  async function zip(entries){
    const parts=[],central=[];let offset=0,centralSize=0;
    const header=(size,sig)=>{const a=new Uint8Array(size),v=new DataView(a.buffer);v.setUint32(0,sig,true);return [a,v];};
    for(const entry of entries){
      const name=new TextEncoder().encode(entry.name),data=new Uint8Array(await entry.blob.arrayBuffer()),crc=crc32(data),[a,v]=header(30,0x04034b50),[b,k]=header(46,0x02014b50);
      if(offset+data.length>0xffffffff)throw Error('ZIP too large.');
      v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
      k.setUint16(4,20,true);k.setUint16(6,20,true);k.setUint16(8,0x800,true);k.setUint16(14,33,true);k.setUint32(16,crc,true);k.setUint32(20,data.length,true);k.setUint32(24,data.length,true);k.setUint16(28,name.length,true);k.setUint32(42,offset,true);
      parts.push(a,name,data);central.push(b,name);offset+=a.length+name.length+data.length;centralSize+=b.length+name.length;
    }
    const [end,v]=header(22,0x06054b50);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  root.FileFit={pages,dimensions,geometry,zip};
})(globalThis);
