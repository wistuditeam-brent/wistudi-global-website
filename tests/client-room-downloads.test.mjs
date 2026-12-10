import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../client-room/content-downloads.js',import.meta.url),'utf8');
const {filenameFor,assemblePresentation,downloadControl}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
globalThis.location={origin:'https://global.wistudi.com'};
const fakeElement=tag=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)},addEventListener(k,fn){this[k]=fn}});
globalThis.document={createElement:fakeElement,createElementNS:(_,tag)=>fakeElement(tag)};
test('original video and gallery use independent native download anchors',()=>{
 for(const [url,kind,expected] of [['/movie.mp4','video','Title.mp4'],['/photo.webp','gallery','Title.webp'],['/deck.pdf','presentation','Title.pdf']]){
  const el=downloadControl({title:'Title',url,kind});assert.equal(el.tag,'a');assert.equal(el.download,expected);assert.equal(el.href,'https://global.wistudi.com'+url);assert.match(el.attrs['aria-label'],/Download/);let stopped=false;el.click({stopPropagation(){stopped=true}});assert.ok(stopped);
 }
 assert.equal(filenameFor('A/B: C','/p.pdf','presentation'),'A-B- C.pdf');
});
test('provider embeds do not advertise a nonexistent downloadable source',()=>{
 const el=downloadControl({title:'External',url:'https://youtu.be/abc',kind:'video',externalEmbed:true});assert.equal(el.tag,'button');assert.ok(el.disabled);
});
test('PDF deck assembly fetches every original slide in order and produces one PDF',async()=>{
 const fetched=[],added=[];
 const libraryLoader=async()=>({PDFDocument:{create:async()=>({copyPages:async(source,indices)=>indices.map(i=>source.n+':'+i),addPage:p=>added.push(p),save:async()=>new Uint8Array([37,80,68,70])}),load:async(bytes)=>({n:new Uint8Array(bytes)[0],getPageIndices:()=>[0]})}});
 const fetcher=async url=>{fetched.push(url);return {ok:true,arrayBuffer:async()=>new Uint8Array([fetched.length]).buffer}};
 const blob=await assemblePresentation('/client-room/slides/',3,fetcher,libraryLoader);
 assert.deepEqual(fetched,['/client-room/slides/slide-01.pdf','/client-room/slides/slide-02.pdf','/client-room/slides/slide-03.pdf']);
 assert.deepEqual(added,['1:0','2:0','3:0']);assert.equal(blob.type,'application/pdf');assert.equal(await blob.text(),'%PDF');
});
test('a missing slide fails rather than downloading an incomplete PDF',async()=>{
 const libraryLoader=async()=>({PDFDocument:{create:async()=>({})}});
 await assert.rejects(assemblePresentation('/client-room/slides/',1,async()=>({ok:false}),libraryLoader),/Slide 1 unavailable/);
});
test('both locales load the same updated controls and only Client Room enables Watch First downloads',async()=>{
 const read=path=>readFile(new URL(path,import.meta.url),'utf8');
 for(const page of ['../client-room/index.html','../client-room/vi/index.html']){const html=await read(page);assert.match(html,/content-downloads\.css\?v=20261211-downloads/);assert.match(html,/release=20261211-downloads/)}
 const cms=await read('../client-room/cms.js'),watch=await read('../client-room/watch-first.js');
 assert.match(cms,/renderWatchFirst\(\$\('content'\),vi,downloadControl\)/);
 for(const cls of ['presentation-download-item','video-download-item','gallery-download-item'])assert.ok(cms.includes(cls));
 assert.match(watch,/downloadControl = null/);assert.match(watch,/watch-download-item/);
});
