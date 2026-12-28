'use strict';
/* QR Model 2, byte mode, error correction L, versions 1–5, mask 0. */
globalThis.FileFitQR=(()=>{
  const specs=[[19,7],[34,10],[55,15],[80,20],[108,26]];
  const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((b>>>i)&1)*a;}return z;};
  function ecc(data,n){const gen=new Uint8Array(n);gen[n-1]=1;let root=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){gen[j]=mul(gen[j],root);if(j+1<n)gen[j]^=gen[j+1];}root=mul(root,2);}const r=new Uint8Array(n);for(const x of data){const factor=x^r[0];r.copyWithin(0,1);r[n-1]=0;for(let j=0;j<n;j++)r[j]^=mul(gen[j],factor);}return r;}
  function matrix(text){const bytes=new TextEncoder().encode(text);if(bytes.length>106)throw Error('URL exceeds the 106-byte local QR limit. Use a shorter public URL.');const version=specs.findIndex(s=>bytes.length+2<=s[0])+1,[dataLen,ecLen]=specs[version-1],bits=[];const push=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};push(4,4);push(bytes.length,8);for(const b of bytes)push(b,8);push(0,Math.min(4,dataLen*8-bits.length));while(bits.length%8)bits.push(0);const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;data.length<dataLen;i++)data.push(i%2?0x11:0xec);const stream=[...data,...ecc(data,ecLen)].flatMap(b=>Array.from({length:8},(_,i)=>(b>>>(7-i))&1));const n=version*4+17,M=Array.from({length:n},()=>Array(n).fill(null));
    const set=(x,y,v)=>{if(x>=0&&y>=0&&x<n&&y<n)M[y][x]=v?1:0;};
    for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
    for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
    if(version>1){const a=n-7;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,a+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
    const fmt=0x77c4,bit=i=>(fmt>>>i)&1;
    for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,1);
    let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++){const y=((right+1)&2)===0?n-1-vert:vert;for(let j=0;j<2;j++){const x=right-j;if(M[y][x]===null)set(x,y,(stream[k++]||0)^((x+y)%2===0?1:0));}}}return M;
  }
  function svg(m,fg='#000000',bg='#ffffff'){const n=m.length+8;let d='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';}));return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><path fill="'+bg+'" d="M0 0h'+n+'v'+n+'H0z"/><path fill="'+fg+'" d="'+d+'"/></svg>';}
  return {matrix,svg};
})();
