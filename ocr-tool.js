'use strict';
globalThis.FileFitOCR=(()=>{
  let library;
  function load(){if(!library)library=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./ocr/tesseract.min.js';script.onload=()=>resolve(globalThis.Tesseract);script.onerror=()=>{library=null;reject(Error('Local OCR library could not load. Open FileFit online.'));};document.head.append(script);});return library;}
  function parseTSV(tsv){return String(tsv||'').split(/\r?\n/).slice(1).map(line=>line.split('\t')).filter(r=>r[0]==='5'&&r.length>=12&&r[11].trim()).map(r=>({left:Number(r[6]),top:Number(r[7]),width:Number(r[8]),height:Number(r[9]),text:r.slice(11).join('\t')})).filter(r=>r.width>0&&r.height>0);}
  async function run(file,opt,check,progress){const api=await load(),base=new URL('./ocr/',location.href),path=n=>new URL(n,base).href,source=await DocTools.open(file),out=await PDFLib.PDFDocument.create(),pages=DocTools.selected(opt.pages,source.numPages),font=await out.embedFont(PDFLib.StandardFonts.Helvetica),texts=[];let worker;try{
      worker=await api.createWorker('eng',1,{workerPath:path('worker.min.js'),corePath:path('tesseract-core-lstm.js'),langPath:base.href,workerBlobURL:false,logger:m=>{if(m.status==='recognizing text')progress(Math.round(m.progress*100),100,'Recognizing text');}});
      for(const [n,i] of pages.entries()){check();progress(n+1,pages.length,'Rendering page');const {c,w,h}=await DocTools.canvasPage(source,i+1,Number(opt.dpi)/72);try{const {data}=await worker.recognize(c,{}, {text:true,tsv:true});check();texts.push('Page '+(i+1)+'\n'+data.text);const img=await out.embedJpg(await (await DocTools.encoded(c,'image/jpeg',.9)).arrayBuffer()),p=out.addPage([w,h]);p.drawImage(img,{x:0,y:0,width:w,height:h});const sx=w/c.width,sy=h/c.height;for(const r of parseTSV(data.tsv)){const word=r.text.replace(/[^\x20-\x7E\xA0-\xFF]/g,'');if(!word.trim())continue;const size=Math.max(1,Math.min(r.height*sy,r.width*sx/(font.widthOfTextAtSize(word,1)||1)));p.drawText(word,{font,size,x:r.left*sx,y:h-(r.top+r.height)*sy,opacity:0});}}finally{c.width=c.height=1;}
      }
      return {doc:out,text:texts.join('\n\n')};
    }finally{if(worker)await worker.terminate();await source.destroy();}
  }
  return {run,parseTSV};
})();
