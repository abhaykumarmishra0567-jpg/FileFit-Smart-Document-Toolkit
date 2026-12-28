'use strict';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const bytes=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const stem=name=>name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,100)||'file';
const ext=type=>({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type]);
const urls=new Map();let images=[],pdfs=[],imageOutputs=[],locked=false;
function url(blob,area){const u=URL.createObjectURL(blob);if(!urls.has(area))urls.set(area,[]);urls.get(area).push(u);return u;}
function clear(area){for(const u of urls.get(area)||[])URL.revokeObjectURL(u);urls.delete(area);$(area).replaceChildren();}
function download(blob,name,area){const a=el('a','Download '+name,'download');a.href=url(blob,area);a.download=name;return a;}
function result(area,name,blob,info){const r=el('article',undefined,'result');r.append(el('h3',name),el('p',info+' · '+bytes(blob.size)),download(blob,name,area));$(area).append(r);return r;}
function button(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;return b;}
function controls(){for(const id of ['process','makePdf'])$(id).disabled=locked||!images.length;for(const id of ['merge','split','renderPdf'])$(id).disabled=locked||!pdfs.length;$('imageZip').disabled=locked||!imageOutputs.length;for(const id of ['images','pdfs'])$(id).disabled=locked;document.querySelectorAll('.file button,.file input,.file select').forEach(e=>e.disabled=locked);}
async function run(status,task){if(locked)return;locked=true;controls();try{await task();}catch(e){$(status).textContent=e.message||String(e);}finally{locked=false;controls();}}
function move(list,i,delta,refresh){if(i+delta<0||i+delta>=list.length)return;[list[i],list[i+delta]]=[list[i+delta],list[i]];refresh();}
function row(list,i,refresh){const file=list[i],r=el('div',undefined,'file'),head=el('div',undefined,'filehead'),a=el('div',undefined,'actions');
  head.append(el('b',file.name),a);a.append(button('↑',()=>move(list,i,-1,refresh)),button('↓',()=>move(list,i,1,refresh)),button('×',()=>{list.splice(i,1);refresh();}));r.append(head,el('small',bytes(file.size)));return r;}
function refreshImages(){ $('imageFiles').replaceChildren();images.forEach((f,i)=>$('imageFiles').append(row(images,i,refreshImages)));controls();}
function refreshPdfs(){ $('pdfFiles').replaceChildren();pdfs.forEach((f,i)=>{const r=row(pdfs,i,refreshPdfs);r.append(el('small',' · '+f.count+' pages'));const p=el('input');p.placeholder='All pages';p.value=f.range;p.setAttribute('aria-label','Page range for '+f.name);p.oninput=()=>f.range=p.value;const s=el('select');s.setAttribute('aria-label','Rotate '+f.name);for(const n of [0,90,180,270]){const o=el('option',n+'° rotation');o.value=n;s.append(o);}s.value=f.rotation;s.onchange=()=>f.rotation=Number(s.value);const l=el('label','Page order / selection');l.append(p);r.append(l,s);$('pdfFiles').append(r);});controls();}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(t=>{const active=t===b;t.setAttribute('aria-pressed',active);$(t.dataset.tab).hidden=!active;});});
$('preset').onchange=()=>{const [w='',h='']=$('preset').value.split(',');$('width').value=w;$('height').value=h;};
$('quality').oninput=()=>$('qualityLabel').value=$('quality').value+'%';
$('images').onchange=()=>{const allowed=[...$('images').files].filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type)&&f.size<=30*1024*1024);if(allowed.length!==$('images').files.length)$('imageStatus').textContent='Some files were skipped. Use JPG, PNG or WebP up to 30 MB.';images.push(...allowed.slice(0,30-images.length));$('images').value='';refreshImages();};
async function decode(f){if(typeof createImageBitmap==='function'){try{return await createImageBitmap(f);}catch{}}
  const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();return i;}finally{URL.revokeObjectURL(u);}}
function encode(canvas,type,q){return new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.type===type?resolve(b):reject(Error('This browser cannot encode '+type+'.')),type,q));}
function draw(img,w,h,mode,fx,fy,type){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}ctx.imageSmoothingQuality='high';ctx.drawImage(img,...FileFit.geometry(img.width,img.height,w,h,mode,fx,fy));return c;}
function number(id){const e=$(id);if(e.value&&!e.checkValidity())throw Error('Check '+id+' value.');return e.value?Number(e.value):0;}
async function compress(img,w,h,opt){let best;
  for(let step=0;step<16;step++){
    const c=draw(img,w,h,opt.mode,opt.fx,opt.fy,opt.type);let b=await encode(c,opt.type,opt.q);
    if(opt.target&&b.size>opt.target&&opt.type!=='image/png'){
      let low=.01,high=opt.q;const minimum=await encode(c,opt.type,low);
      if(minimum.size<b.size)b=minimum;
      if(minimum.size<=opt.target){for(let i=0;i<10;i++){const mid=(low+high)/2,t=await encode(c,opt.type,mid);if(t.size<=opt.target){b=t;low=mid;}else high=mid;}}
    }
    c.width=c.height=1;
    if(!best||b.size<best.blob.size)best={blob:b,w,h};
    if(!opt.target||b.size<=opt.target)return {blob:b,w,h};
    if(!opt.shrink||(w===1&&h===1))break;
    const ratio=Math.max(.25,Math.min(.85,Math.sqrt(opt.target/b.size)*.95));
    w=Math.max(1,Math.floor(w*ratio));h=Math.max(1,Math.floor(h*ratio));
  }return best;
}
$('process').onclick=()=>run('imageStatus',async()=>{
  const w=number('width'),h=number('height'),target=number('target')*1024,opt={type:$('format').value,mode:$('mode').value,fx:Number($('focusX').value),fy:Number($('focusY').value),q:Number($('quality').value)/100,target,shrink:$('shrink').checked};
  clear('imageResults');imageOutputs=[];let failed=0;
  for(let n=0;n<images.length;n++){const f=images[n];$('imageStatus').textContent='Processing '+(n+1)+' of '+images.length+'…';let img;
    try{img=await decode(f);if(img.width*img.height>48000000)throw Error('Input exceeds 48 megapixels.');const [tw,th]=FileFit.dimensions(img.width,img.height,w,h),out=await compress(img,tw,th,opt),name=(n+1)+'-'+stem(f.name)+'.'+ext(opt.type);
      imageOutputs.push({name,blob:out.blob});const r=result('imageResults',name,out.blob,out.w+' × '+out.h+' px');const pair=el('div',undefined,'pair');for(const [label,blob] of [['Original',f],['Output',out.blob]]){const box=el('div'),i=new Image();i.alt=label;i.src=url(blob,'imageResults');box.append(i,el('small',label+' · '+bytes(blob.size)));pair.append(box);}r.insertBefore(pair,r.children[1]);
      if(target)r.append(el('p',out.blob.size<=target?'Target met.':'Target not met. Try a higher limit or allow smaller dimensions.',out.blob.size<=target?'ok':'warn'));
    }catch(e){failed++;$('imageResults').append(el('p',f.name+': '+e.message,'warn'));}finally{img?.close?.();}
  }$('imageStatus').textContent=imageOutputs.length+' image(s) ready'+(failed?' · '+failed+' failed.':'.');
});
$('imageZip').onclick=()=>run('imageStatus',async()=>{const blob=await FileFit.zip(imageOutputs);const a=download(blob,'filefit-images.zip','imageResults');$('imageResults').append(a);a.click();});
$('makePdf').onclick=()=>run('imageStatus',async()=>{
  const doc=await PDFLib.PDFDocument.create();$('imageStatus').textContent='Creating PDF…';
  for(const f of images){const img=await decode(f);try{if(img.width*img.height>48000000)throw Error('Input exceeds 48 megapixels.');const ratio=Math.min(1,2500/Math.max(img.width,img.height));const c=draw(img,Math.max(1,Math.round(img.width*ratio)),Math.max(1,Math.round(img.height*ratio)),'contain',.5,.5,'image/jpeg'),blob=await encode(c,'image/jpeg',.92);c.width=c.height=1;
    const pic=await doc.embedJpg(await blob.arrayBuffer()),page=doc.addPage([595.28,841.89]),s=Math.min((595.28-48)/pic.width,(841.89-48)/pic.height),w=pic.width*s,h=pic.height*s;page.drawImage(pic,{x:(595.28-w)/2,y:(841.89-h)/2,width:w,height:h});
  }finally{img.close?.();}}
  const blob=new Blob([await doc.save()],{type:'application/pdf'});result('imageResults','filefit-images.pdf',blob,doc.getPageCount()+' A4 pages');$('imageStatus').textContent='PDF ready.';
});
$('pdfs').onchange=()=>{const files=[...$('pdfs').files];$('pdfs').value='';run('pdfStatus',async()=>{let skipped=[];for(const file of files){if(pdfs.length>=20){skipped.push(file.name+': 20-file limit');continue;}try{if(file.size>40*1024*1024)throw Error('40 MB limit');const data=await file.arrayBuffer(),doc=await PDFLib.PDFDocument.load(data);pdfs.push({name:file.name,size:file.size,file,count:doc.getPageCount(),range:'',rotation:0});}catch(e){skipped.push(file.name+': '+e.message);}}refreshPdfs();$('pdfStatus').textContent=pdfs.length+' PDF(s) selected.'+(skipped.length?' Skipped: '+skipped.join('; '):'');});};
function selections(){let n=0;const list=pdfs.map(f=>{const indices=FileFit.pages(f.range,f.count);n+=indices.length;return {f,indices};});if(n>200)throw Error('Select at most 200 pages total.');return list;}
function rotate(page,angle){page.setRotation(PDFLib.degrees((page.getRotation().angle+angle)%360));}
async function copyPdf(split){const selectionsList=selections();clear('pdfResults');$('pdfStatus').textContent='Preparing pages…';const merged=await PDFLib.PDFDocument.create(),entries=[];let total=0;
  for(const {f,indices} of selectionsList){const src=await PDFLib.PDFDocument.load(await f.file.arrayBuffer());if(split){for(const i of indices){const doc=await PDFLib.PDFDocument.create(),[p]=await doc.copyPages(src,[i]);rotate(p,f.rotation);doc.addPage(p);entries.push({name:(++total)+'-'+stem(f.name)+'-page-'+(i+1)+'.pdf',blob:new Blob([await doc.save()],{type:'application/pdf'})});}}else{for(const p of await merged.copyPages(src,indices)){rotate(p,f.rotation);merged.addPage(p);total++;}}}
  if(split)result('pdfResults','filefit-pages.zip',await FileFit.zip(entries),total+' PDF files');else result('pdfResults','filefit-document.pdf',new Blob([await merged.save()],{type:'application/pdf'}),total+' pages');$('pdfStatus').textContent='Done · '+total+' pages.';
}
$('merge').onclick=()=>run('pdfStatus',()=>copyPdf(false));$('split').onclick=()=>run('pdfStatus',()=>copyPdf(true));
$('renderPdf').onclick=()=>run('pdfStatus',async()=>{
  const picked=selections(),pdfjs=await import('./vendor/pdfjs/pdf.min.mjs'),base=new URL('./vendor/pdfjs/',location.href);pdfjs.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',base).href;
  const type=$('pdfFormat').value,scale=Number($('dpi').value)/72,entries=[];let total=0,outputSize=0;clear('pdfResults');
  for(const {f,indices} of picked){const doc=await pdfjs.getDocument({data:new Uint8Array(await f.file.arrayBuffer()),cMapUrl:new URL('cmaps/',base).href,cMapPacked:true,standardFontDataUrl:new URL('standard_fonts/',base).href,wasmUrl:new URL('wasm/',base).href,iccUrl:new URL('iccs/',base).href,isEvalSupported:false}).promise;
    try{for(const i of indices){$('pdfStatus').textContent='Rendering page '+(total+1)+'…';const p=await doc.getPage(i+1),view=p.getViewport({scale,rotation:(p.rotate+f.rotation)%360}),c=document.createElement('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);if(c.width*c.height>24000000)throw Error('Page too large at selected resolution. Lower DPI.');await p.render({canvasContext:c.getContext('2d'),canvas:c,viewport:view}).promise;const blob=await encode(c,type,.92);c.width=c.height=1;p.cleanup();outputSize+=blob.size;if(outputSize>200*1024*1024)throw Error('Image output exceeds 200 MB. Select fewer pages or lower DPI.');entries.push({name:(++total)+'-'+stem(f.name)+'-page-'+(i+1)+'.'+ext(type),blob});}}finally{await doc.destroy();}
  }result('pdfResults','filefit-pdf-images.zip',await FileFit.zip(entries),total+' images');$('pdfStatus').textContent='Done · '+total+' images.';
});
let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true;}};window.addEventListener('appinstalled',()=>{$('install').hidden=true;});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.warn);
