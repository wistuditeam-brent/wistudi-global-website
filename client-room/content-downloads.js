// Download the original published asset without playing or opening the item.
const PDF_LIB_URL='https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
let pdfLibraryPromise;
export function filenameFor(title,url,kind){
 const clean=String(title||'Wistudi').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[. ]+$/,'').trim().slice(0,140)||'Wistudi';
 let ext='';
 try{ext=new URL(url,location.origin).pathname.match(/\.(pdf|mp4|webm|jpg|jpeg|png|webp|gif|avif)$/i)?.[0]||''}catch{}
 if(!ext&&kind==='presentation')ext='.pdf';
 return ext&&!clean.toLowerCase().endsWith(ext.toLowerCase())?clean+ext:clean;
}
function loadPdfLibrary(){
 if(globalThis.PDFLib?.PDFDocument)return Promise.resolve(globalThis.PDFLib);
 if(!pdfLibraryPromise)pdfLibraryPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=PDF_LIB_URL;
  script.onload=()=>globalThis.PDFLib?.PDFDocument?resolve(globalThis.PDFLib):reject(Error('PDF library unavailable'));
  script.onerror=()=>reject(Error('PDF library unavailable'));document.head.append(script);
 }).catch(error=>{pdfLibraryPromise=null;throw error});
 return pdfLibraryPromise;
}
export async function assemblePresentation(base,pages,fetcher=fetch,libraryLoader=loadPdfLibrary){
 if(!Number.isSafeInteger(pages)||pages<1||pages>100||!base?.startsWith('/client-room/'))throw Error('Invalid slide set');
 const {PDFDocument}=await libraryLoader();
 const combined=await PDFDocument.create();
 // Sequential fetches keep memory pressure lower on mobile devices.
 for(let n=1;n<=pages;n++){
  const response=await fetcher(base+'slide-'+String(n).padStart(2,'0')+'.pdf');
  if(!response.ok)throw Error('Slide '+n+' unavailable');
  const source=await PDFDocument.load(await response.arrayBuffer());
  const copies=await combined.copyPages(source,source.getPageIndices());
  for(const page of copies)combined.addPage(page);
 }
 return new Blob([await combined.save()],{type:'application/pdf'});
}
function icon(el){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d','M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4');svg.append(p);el.append(svg);
}
function label(el,value){el.title=value;el.setAttribute('aria-label',value)}
function saveBlob(blob,name){
 const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
}
export function downloadControl({title,url,kind,vi=false,pages=0,base,externalEmbed=false}){
 const normal=(vi?'Tải xuống: ':'Download: ')+title;
 let target=null;try{target=new URL(url,location.origin);if(!['https:','http:'].includes(target.protocol))target=null}catch{}
 const sameOrigin=!!target&&target.origin===location.origin;
 const direct=!!target&&!externalEmbed&&(sameOrigin||/\.(mp4|webm|pdf|jpg|jpeg|png|webp|gif|avif)$/i.test(target.pathname));
 if(!pages&&direct){
  const a=document.createElement('a');a.className='content-download';a.href=target.href;icon(a);
  if(sameOrigin){a.download=filenameFor(title,target.href,kind);label(a,normal)}
  else{a.target='_blank';a.rel='noopener noreferrer';a.download=filenameFor(title,target.href,kind);label(a,(vi?'Mở tệp gốc để lưu: ':'Open original file to save: ')+title)}
  a.addEventListener('click',event=>event.stopPropagation());return a;
 }
 const b=document.createElement('button');b.type='button';b.className='content-download';icon(b);
 if(!pages){b.disabled=true;label(b,vi?'Nhà cung cấp không có tệp tải xuống':'No downloadable file provided by the video host');return b}
 label(b,normal);
 b.addEventListener('click',async event=>{
  event.stopPropagation();if(b.disabled)return;
  b.disabled=true;b.setAttribute('aria-busy','true');label(b,vi?'Đang tạo PDF…':'Preparing PDF…');
  try{saveBlob(await assemblePresentation(base,pages),filenameFor(title,'/presentation.pdf','presentation'))}
  catch(error){console.error('Presentation download failed',error);alert(vi?'Không thể tải bài trình bày. Vui lòng thử lại.':'Unable to download the presentation. Please try again.')}
  finally{b.disabled=false;b.removeAttribute('aria-busy');label(b,normal)}
 });
 return b;
}
