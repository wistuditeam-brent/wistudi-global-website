import { renderWatchFirst } from './watch-first.js?v=20261204-flows-centered&release=20261211-downloads';
import { downloadControl } from './content-downloads.js?v=20261211-downloads';
let pdfjsLib=null,pdfjsPromise=null;
async function ensurePdfLib(){
 if(pdfjsLib)return pdfjsLib;
 if(!pdfjsPromise)pdfjsPromise=import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs').then(lib=>{
  lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
  pdfjsLib=lib;return lib;
 });
 return pdfjsPromise;
}

const locale=location.pathname.includes('/vi/')?'vi':'en',vi=locale==='vi';
const W=vi?{
 title:'Phòng Khách hàng',intro:'Tài liệu và thông tin dành cho khách hàng Wistudi.',
 watchFirst:'Xem để bắt đầu',presentations:'Bài thuyết trình',videos:'Video',gallery:'Thư viện ảnh',documents:'Tài liệu tải xuống',partners:'Hệ sinh thái Đối tác',
 empty:'Chưa có nội dung được xuất bản.',unavailable:'Hiện không thể tải nội dung. Vui lòng thử lại sau.',retry:'Thử lại',
 private:'Tài liệu dành cho khách hàng',choose:'Chọn một bài thuyết trình để xem mục lục hoặc bắt đầu trình chiếu.',
 back:'Quay lại danh sách bài trình bày',contents:'Mục lục',start:'Bắt đầu bài trình bày',slides:'trang',
 loading:'Đang tải bài thuyết trình…',slideError:'Không thể tải bài thuyết trình. Vui lòng thử lại.',
 images:'hình ảnh',download:'Tải xuống',more:'Khác'
}:{
 title:'Client Room',intro:'Wistudi resources and materials for clients.',
 watchFirst:'Watch First',presentations:'Presentations',videos:'Videos',gallery:'Gallery',documents:'Downloads',partners:'Partner Ecosystem',
 empty:'No published content is available yet.',unavailable:'Content is temporarily unavailable. Please try again.',retry:'Try again',
 private:'Private materials',choose:'Choose a presentation, then open its contents or start the slides.',
 back:'Back to presentations',contents:'Contents',start:'Start presentation',slides:'slides',
 loading:'Loading presentation…',slideError:'The presentation could not be loaded. Please try again.',
 images:'images',download:'Download',more:'More'
};
const $=id=>document.getElementById(id);
const baseCategories=[['watch-first',W.watchFirst,0],['presentation',W.presentations,10],['video',W.videos,20],['gallery',W.gallery,40],['document',W.documents,50],['partner',W.partners,60]];
let categories=[...baseCategories],customSections=[],sectionExamples=[];
let items=[],videoGroups=[],partners=[],partnerSettings=null,active=new URLSearchParams(location.search).has('presentation')?'presentation':'watch-first',failed=false,currentDeck=null,currentSlide=1,totalSlides=1,pdfDoc=null,rendering=false,queued=null,galleryCategory=null,videoCategory=null;
const viewCache=new Map(),headingCache=new Map();
function viewKey(){if(active==='video')return 'video:'+(videoCategory||'default');if(active==='gallery')return 'gallery:'+(galleryCategory||'default');return active}
const canvas=$('slideCanvas'),ctx=canvas.getContext('2d');

const OVERVIEW_EN=[
 ['01','Wistudi overview','Vision, team and the connected learning environment',1,'Slides 1-3'],
 ['02','Problem & publishing layer','What Wistudi solves, authoring and publishing, and the connected learning core',4,'Slides 4-6'],
 ['03','Learning experiences','Modular lessons, XP Video and interactive + printable learning',7,'Slides 7-9'],
 ['04','Platform positioning & support','How Wistudi complements LMS and EdTech tools, backed by educator-led support',10,'Slides 10-11'],
 ['05','Validation & routes to market','Market validation and creator-led, institutional and partner-led distribution',12,'Slides 12-13'],
 ['06','Commercial model & ecosystem scale','Usage-led growth, partner distribution, institutional scale and next steps',14,'Slides 14-16']
];
const OVERVIEW_VI=[
 ['01','Giới thiệu & nội dung','Tổng quan khung hợp tác và mô hình phân phối Wistudi',1,'Trang 1-2'],
 ['02','Tổng quan khung hợp tác','Cách Wistudi tiếp cận hợp tác, tích hợp và triển khai',3,'Trang 3-4'],
 ['03','Trải nghiệm sản phẩm','Flow, XP Video, nội dung tương tác và tài nguyên in',5,'Trang 5-8'],
 ['04','Mô hình thương mại','Cấp phép, bán lại, đồng bán và mở rộng hệ sinh thái',9,'Trang 9-13']
];
const PATH_EN=[
 ['01','Distribution opportunities','Three ways distributors can bring Wistudi to market',1,'Slide 1'],
 ['02','How distributors work with Wistudi','Commercial pathways for licensing, resale and local selling',2,'Slide 2'],
 ['03','Bringing opportunities to market','Platform, partners and distributors working together locally',3,'Slide 3']
];
const PATH_VI=[
 ['01','Cơ hội phân phối','Ba cách đưa Wistudi ra thị trường',1,'Trang 1'],
 ['02','Mô hình hợp tác','Các cách nhà phân phối hợp tác thương mại với Wistudi',2,'Trang 2'],
 ['03','Đưa cơ hội ra thị trường','Nền tảng, đối tác và nhà phân phối tạo thành hoạt động tại địa phương',3,'Trang 3']
];
const GALLERY=vi?[
 {slug:'wistudi-events',label:'Sự kiện Wistudi',desc:['Bất kỳ ai từng tự mình xây dựng một điều gì đó từ con số không, bằng chính nguồn lực và uy tín của mình, đều hiểu hành trình ấy thực sự có ý nghĩa lớn đến nhường nào.','Mọi người có thể nhìn thấy gian hàng, phần trình bày và những cuộc trò chuyện. Nhưng phía sau đó là nhiều năm ấp ủ ý tưởng, làm việc chăm chỉ, thử nghiệm, vượt qua trở ngại và biến kế hoạch thành hiện thực.','Xây dựng Wistudi chưa bao giờ chỉ đơn thuần là tạo ra một nền tảng. Đó là hành trình biến một tầm nhìn thành điều gì đó có thật, hữu ích và có ý nghĩa với mọi người.','Tự hào về chặng đường đã qua và càng mong chờ những điều sắp tới!'],strong:[]},
 {slug:'real-moments',label:'Khoảnh khắc thực tế',desc:['Tạo một lần. Dạy ở bất cứ đâu.','Từ bài học tương tác đến tài liệu in dùng trong lớp, tất cả được tạo cùng lúc trong Wistudi Publishing.','Trong những hình ảnh này, một giáo viên đã tạo ra trải nghiệm học tập tương tác hoàn chỉnh để giảng dạy trực tiếp trên lớp, chia sẻ cho học viên tự luyện tập tại nhà, đồng thời chuyển ngay thành phiếu bài tập và tài liệu chương trình giảng dạy có thể tải xuống, in ra để thực hành tại lớp.','Một quy trình sáng tạo, nhiều cách dạy và học. Kết nối liền mạch việc học trên nền tảng số với hoạt động giảng dạy thực tế trong lớp học.','Tạo. Dạy. Chia sẻ. Xuất bản. Tất cả trong một nền tảng.'],strong:[0,4]},
 {slug:'classroom-moments',label:'Khoảnh khắc lớp học',desc:['Đưa công cụ xuất bản nội dung tương tác chuyên nghiệp đến tay mọi nhà giáo dục.','Từ chương trình giảng dạy và bài học tương tác hoàn chỉnh đến phiếu bài tập có thể tải xuống và tài liệu giảng dạy có thể in, Wistudi mang những khả năng xuất bản mạnh mẽ vốn thường chỉ dành cho các nhà xuất bản giáo dục thương mại lớn đến với giáo viên hằng ngày.','Với Trợ lý AI Wistudi, nhà giáo dục có thể tạo ra những trải nghiệm học tập tương tác toàn diện chỉ trong vài phút, ngay trên một nền tảng duy nhất.','Tạo. Dạy. Chia sẻ. Xuất bản. Tất cả trong một nền tảng.'],strong:[0,3]}
]:[
 {slug:'wistudi-events',label:'Wistudi Events',desc:['Anyone who has ever truly built something from the ground up with their own resources and name on it will understand the full scale of what it represents.','People may see the booth, the presentation and the conversations, but behind it are years of ideas, hard work, testing, setbacks and execution.','Building Wistudi has never been just about creating a platform. It has been about turning a vision into something real, useful and meaningful for people.','Proud of the journey so far, and even more excited for what comes next!!'],strong:[]},
 {slug:'real-moments',label:'Real Moments',desc:['Create once. Teach anywhere.','From interactive lessons to printable classroom resources, all created together in Wistudi Publishing.','Here, a teacher created a complete interactive learning experience that could be delivered live in the classroom, shared with learners for independent practice at home, and instantly converted into downloadable, printable worksheets and curriculum materials for hands-on classroom activities.','One creation process. Multiple ways to teach and learn. Seamlessly connecting digital learning with real-world classroom teaching.','Create. Teach. Share. Publish. All in one place.'],strong:[0,4]},
 {slug:'classroom-moments',label:'Classroom Moments',desc:['Bringing professional interactive publishing into the hands of every educator.','From complete curricula and interactive lessons to downloadable worksheets and printable teaching resources, Wistudi brings powerful publishing capabilities, traditionally reserved for major commercial educational publishers, to everyday educators.','With the Wistudi AI Assistant, educators can create comprehensive, interactive learning experiences in minutes, all from one platform.','Create. Teach. Share. Publish. All in one place.'],strong:[0,3]}
];

function deckMeta(item){
 const asset=String(item.asset_url||'');
 if(item.id==='seed-pres-en-overview'&&asset==='/client-room/?presentation=seed-pres-en-overview')return {...item,type:'pages',pages:16,base:'/client-room/starter-assets/assets/presentation/overview-en-pages/',chapters:OVERVIEW_EN};
 if(item.id==='seed-pres-vi-overview'&&asset==='/client-room/vi/?presentation=seed-pres-vi-overview')return {...item,type:'pages',pages:13,base:'/client-room/starter-assets/vi/assets/presentation/overview-vi-pages/',chapters:OVERVIEW_VI};
 if(item.id==='seed-pres-en-pathways'&&asset==='/client-room/starter-assets/assets/presentation/Distributor-Pathways-EN.pdf')return {...item,type:'pdf',pages:3,url:asset,chapters:PATH_EN};
 if(item.id==='seed-pres-vi-pathways'&&asset==='/client-room/starter-assets/vi/assets/presentation/Distributor-Pathways-VN.pdf')return {...item,type:'pdf',pages:3,url:asset,chapters:PATH_VI};
 return {...item,type:'pdf',pages:null,url:item.asset_url,chapters:[]};
}
function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e}
function safeUrl(value){try{const u=new URL(value,location.origin);return u.origin===location.origin?u.href:null}catch{return null}}
function renderTabs(){
 $('tabs').replaceChildren();
 for(const [key,label] of categories){
  const b=text('button',label,'tab'+(key===active?' selected':''));
  b.type='button';b.setAttribute('aria-pressed',String(key===active));
  b.onclick=()=>{if(active===key)return;if(active==='watch-first')document.querySelector('.watch-player')?.pause();active=key;currentDeck=null;render()};
  $('tabs').append(b);
 }
}
function render(){
 renderTabs();$('status').textContent='';$('heading').hidden=active==='watch-first';$('status').hidden=active==='watch-first';
 if(failed&&active!=='watch-first'){$('content').replaceChildren();$('heading').textContent='';$('status').textContent=W.unavailable;const b=text('button',W.retry,'retry');b.onclick=load;$('content').append(b);return}
 const initialKey=viewKey(),cached=viewCache.get(initialKey);
 if(cached){$('heading').textContent=headingCache.get(initialKey)||'';$('content').replaceChildren(...cached);return}
 $('content').replaceChildren();$('heading').textContent='';
 if(active==='watch-first')renderWatchFirst($('content'),vi,downloadControl);
  else if(active==='partner')renderPartners();
 else if(active.startsWith('section:'))renderCustomSection(active.slice(8));
 else{
  const shown=items.filter(x=>x.category===active);
  if(!shown.length){$('status').textContent=W.empty;return}
  if(active==='presentation')renderPresentations(shown);
  if(active==='video')renderVideos(shown);
  if(active==='gallery')renderGallery(shown);
  if(active==='document')renderDownloads(shown);
 }
 const finalKey=viewKey();viewCache.set(finalKey,[...$('content').childNodes]);headingCache.set(finalKey,$('heading').textContent||'');
}
function renderPresentations(list){
 const wrap=document.createElement('div');wrap.className='presentation-layout';
 const intro=document.createElement('section');intro.className='presentation-copy';intro.append(text('div',W.private,'kicker'),text('h2',W.presentations,'big-title'),text('p',W.choose,'copy'));
 const rows=document.createElement('div');rows.className='list';
 for(const item of list){const d=deckMeta(item),b=document.createElement('button');b.className='row';const left=document.createElement('span');left.append(text('span',item.title,'row-title'));if(item.description)left.append(text('span',item.description,'row-note'));const meta=text('span',d.pages?d.pages+' '+W.slides:W.presentations,'row-meta');b.append(left,meta);b.onclick=()=>showContents(d);const row=document.createElement('div');row.className='presentation-download-item';row.append(b,downloadControl({title:item.title,url:d.url,pages:d.type==='pages'?d.pages:0,base:d.base,vi,kind:'presentation'}));rows.append(row)}
 wrap.append(intro,rows);$('content').append(wrap);
}
async function showContents(deck){
 currentDeck=deck;pdfDoc=null;currentSlide=1;totalSlides=deck.pages||1;
 const wrap=document.createElement('div');wrap.className='toc-layout';
 const left=document.createElement('section');const back=text('button','← '+W.back,'back-btn');back.onclick=()=>render();left.append(back,text('div',W.contents,'kicker'),text('h2',deck.title,'big-title'),text('p',deck.description||'','copy'));const start=text('button',W.start,'start-btn');start.onclick=()=>openSlide(1);left.append(start);
 const rows=document.createElement('div');rows.className='list';
 let chapters=deck.chapters||[];
 if(!chapters.length){chapters=[['01',deck.title,deck.description||'',1,W.start]]}
 for(const ch of chapters){const b=document.createElement('button');b.className='row chapter-row';b.append(text('span',ch[0],'chapter-num'));const mid=document.createElement('span');mid.append(text('span',ch[1],'row-title'),text('span',ch[2],'row-note'));b.append(mid,text('span',ch[4],'row-meta'));b.onclick=()=>openSlide(ch[3]);rows.append(b)}
 wrap.append(left,rows);$('content').replaceChildren(wrap);$('heading').textContent='';scrollTo({top:$('tabsWrap').offsetTop-68,behavior:'smooth'});
 if(deck.type==='pdf'&&!deck.pages){try{const p=await ensurePdf();deck.pages=p.numPages;totalSlides=p.numPages}catch{}}
}
async function ensurePdf(){
 if(pdfDoc)return pdfDoc;
 if(!currentDeck?.url)throw Error('missing_pdf');
 const lib=await ensurePdfLib();pdfDoc=await lib.getDocument(safeUrl(currentDeck.url)).promise;totalSlides=pdfDoc.numPages;return pdfDoc;
}
async function overviewPage(n){
 const url=currentDeck.base+'slide-'+String(n).padStart(2,'0')+'.pdf';
 const lib=await ensurePdfLib();const doc=await lib.getDocument(url).promise;return doc.getPage(1);
}
async function renderSlide(n){
 if(rendering){queued=n;return}
 rendering=true;queued=null;$('slideLoading').hidden=false;$('slideCanvas').hidden=true;$('slideError').hidden=true;
 try{
  const page=currentDeck.type==='pages'?await overviewPage(n):await (await ensurePdf()).getPage(n);
  const base=page.getViewport({scale:1});const maxW=Math.max(320,innerWidth-140),maxH=Math.max(260,innerHeight-190);const scale=Math.min(maxW/base.width,maxH/base.height,2.2);const vp=page.getViewport({scale});const dpr=Math.min(devicePixelRatio||1,2);
  const buffer=document.createElement('canvas');buffer.width=Math.round(vp.width*dpr);buffer.height=Math.round(vp.height*dpr);
  await page.render({canvasContext:buffer.getContext('2d'),viewport:vp,transform:[dpr,0,0,dpr,0,0]}).promise;
  canvas.width=buffer.width;canvas.height=buffer.height;canvas.style.width=vp.width+'px';canvas.style.height=vp.height+'px';ctx.drawImage(buffer,0,0);canvas.hidden=false;currentSlide=n;updateSlideProgress();
 }catch(e){console.error(e);$('slideError').textContent=W.slideError;$('slideError').hidden=false}
 finally{$('slideLoading').hidden=true;rendering=false;if(queued&&queued!==currentSlide){const q=queued;queued=null;renderSlide(q)}}
}
function openSlide(n){currentSlide=n;$('slideShell').hidden=false;$('slideTitle').textContent=currentDeck.title;renderSlide(n)}
function closeSlides(){$('slideShell').hidden=true;canvas.hidden=true}
function updateSlideProgress(){$('slideCount').textContent=currentSlide+' / '+totalSlides;$('slideProgress').style.width=(currentSlide/totalSlides*100)+'%'}
$('prevSlide').onclick=()=>{if(currentSlide>1)renderSlide(currentSlide-1)};
$('nextSlide').onclick=()=>{if(currentSlide<totalSlides)renderSlide(currentSlide+1);else closeSlides()};
$('backContents').onclick=closeSlides;
$('fullScreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('slideShell').requestFullscreen?.();
addEventListener('keydown',e=>{if(!$('slideShell').hidden){if(e.key==='Escape')closeSlides();if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();$('nextSlide').click()}if(e.key==='ArrowLeft'){$('prevSlide').click()}}});
addEventListener('resize',()=>{if(!$('slideShell').hidden&&currentDeck)renderSlide(currentSlide)});

function videoSource(value){
 try{
  const u=new URL(value,location.origin),host=u.hostname.replace(/^www\./,'').toLowerCase();
  if(host==='youtu.be'){const id=u.pathname.split('/').filter(Boolean)[0];if(id)return {kind:'iframe',url:'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)}}
  if(host==='youtube.com'||host==='m.youtube.com'){let id=u.searchParams.get('v');if(!id&&u.pathname.startsWith('/embed/'))id=u.pathname.split('/')[2];if(id)return {kind:'iframe',url:'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)}}
  if(host==='vimeo.com'||host==='player.vimeo.com'){const id=u.pathname.split('/').filter(Boolean).find(x=>/^\d+$/.test(x));if(id)return {kind:'iframe',url:'https://player.vimeo.com/video/'+id}}
  if(u.origin===location.origin||/\.(mp4|webm)(?:$|[?#])/i.test(u.pathname+u.search))return {kind:'video',url:u.href};
  if(u.protocol==='https:')return {kind:'link',url:u.href};
 }catch{}
 return null;
}
function addVideoPoster(launch,item,source){
 const fallback=()=>{
  if(source.kind==='video'){
   const still=document.createElement('video');
   still.muted=true;still.playsInline=true;still.preload='metadata';still.tabIndex=-1;still.setAttribute('aria-hidden','true');
   still.src=source.url+'#t=0.1';
   still.addEventListener('loadedmetadata',()=>{if(Number.isFinite(still.duration)&&still.duration>0.15){try{still.currentTime=0.1}catch{}}},{once:true});
   launch.prepend(still);
   return;
  }
  const raw=String(item.asset_url||'');
  let id='';
  try{
   const u=new URL(raw,location.origin),host=u.hostname.replace(/^www\./,'').toLowerCase();
   if(host==='youtu.be')id=u.pathname.split('/').filter(Boolean)[0]||'';
   else if(host==='youtube.com'||host==='m.youtube.com')id=u.searchParams.get('v')||u.pathname.match(/^\/embed\/([^/]+)/)?.[1]||'';
  }catch{}
  if(id&&/^[A-Za-z0-9_-]{11}$/.test(id)){
   const thumb=document.createElement('img');thumb.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';thumb.alt='';thumb.loading='lazy';thumb.onerror=()=>thumb.remove();launch.prepend(thumb);
  }else if(source.kind==='iframe'&&source.url.startsWith('https://player.vimeo.com/video/')){
   const frame=document.createElement('iframe');frame.src=source.url+'?autoplay=0&controls=0&title=0&byline=0&portrait=0';frame.title='';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';launch.prepend(frame);
  }
 };
 if(!item.thumbnail_url){fallback();return}
 const thumb=document.createElement('img');thumb.src=item.thumbnail_url;thumb.alt='';thumb.loading='lazy';thumb.onerror=()=>{thumb.remove();fallback()};launch.prepend(thumb);
}
function makeVideoCard(item){
 const source=videoSource(item.asset_url);if(!source)return null;
 const card=document.createElement('article');card.className='media-card';
 if(source.kind==='iframe'||source.kind==='video'){
  const launch=document.createElement('button');launch.type='button';launch.className='video-launch';launch.setAttribute('aria-label',(vi?'Phát video: ':'Play video: ')+item.title);addVideoPoster(launch,item,source)
  launch.onclick=()=>{
   let player;
   if(source.kind==='iframe'){
    player=document.createElement('iframe');player.src=source.url+(source.url.includes('?')?'&':'?')+'autoplay=1';player.title=item.title;player.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';player.allowFullscreen=true;player.referrerPolicy='strict-origin-when-cross-origin';
   }else{
    player=document.createElement('video');player.controls=true;player.playsInline=true;player.preload='auto';player.src=source.url;player.autoplay=true;
   }
   launch.replaceWith(player);
  };
  card.append(launch);
 }
 const body=document.createElement('div');body.className='media-body';body.append(text('h3',item.title));if(item.description)body.append(text('p',item.description));
 if(source.kind==='link'){const a=text('a',vi?'Mở video':'Open video','action');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';body.append(a)}
 body.append(downloadControl({title:item.title,url:item.asset_url,vi,kind:'video',externalEmbed:source.kind!=='video'}));card.classList.add('video-download-item');card.append(body);return card;
}
function renderVideos(list){
 const groups=videoGroups.filter(g=>list.some(i=>i.video_group_id===g.id));
 const uncategorised=list.some(i=>!i.video_group_id||!videoGroups.some(g=>g.id===i.video_group_id));
 if(!groups.length&&!uncategorised){$('heading').textContent=W.videos;return}
 if(!groups.length){
  $('heading').textContent=W.videos;const grid=document.createElement('div');grid.className='video-grid';for(const item of list){const card=makeVideoCard(item);if(card)grid.append(card)}$('content').append(grid);return;
 }
 const available=[...groups];if(uncategorised)available.push({id:'__other',title:vi?'Video khác':'Other videos',description:vi?'Các video chưa được gán vào danh mục.':'Videos that have not been assigned to a category.',sort_order:999999});
 if(!videoCategory||!available.some(g=>g.id===videoCategory))videoCategory=available[0].id;
 const chips=document.createElement('div');chips.className='gallery-tabs';
 for(const g of available){const b=text('button',g.title,'gallery-chip'+(g.id===videoCategory?' active':''));b.onclick=()=>{videoCategory=g.id;render()};chips.append(b)}
 const group=available.find(g=>g.id===videoCategory),shown=list.filter(i=>videoCategory==='__other'?(!i.video_group_id||!videoGroups.some(g=>g.id===i.video_group_id)):i.video_group_id===videoCategory);
 const head=document.createElement('div');head.className='gallery-head';const left=document.createElement('div');left.append(text('div',W.videos,'kicker'),text('h2',group?.title||W.videos));left.append(text('div',shown.length+' '+(vi?'video':'videos'),'gallery-count'));const desc=document.createElement('div');desc.className='gallery-description';if(group?.description){const p=document.createElement('p');p.textContent=group.description;desc.append(p)}head.append(left,desc);
 const grid=document.createElement('div');grid.className='video-grid';for(const item of shown){const card=makeVideoCard(item);if(card)grid.append(card)}
 $('heading').textContent='';$('content').replaceChildren(chips,head,grid);
}
function gallerySlug(item){
 const id=item.id||'';for(const cat of GALLERY)if(id.includes('-'+cat.slug+'-'))return cat.slug;return 'more';
}
function renderGallery(list){
 const available=GALLERY.filter(c=>list.some(i=>gallerySlug(i)===c.slug));const extra=list.some(i=>gallerySlug(i)==='more');if(extra)available.push({slug:'more',label:W.more,desc:[],strong:[]});if(!galleryCategory||!available.some(c=>c.slug===galleryCategory))galleryCategory=available[0]?.slug||'more';
 const chips=document.createElement('div');chips.className='gallery-tabs';
 for(const cat of available){const b=text('button',cat.label,'gallery-chip'+(cat.slug===galleryCategory?' active':''));b.onclick=()=>{galleryCategory=cat.slug;render()};chips.append(b)}
 const cat=available.find(c=>c.slug===galleryCategory)||available[0];const shown=list.filter(i=>gallerySlug(i)===galleryCategory);
 const head=document.createElement('div');head.className='gallery-head';const left=document.createElement('div');left.append(text('div',W.gallery,'kicker'),text('h2',cat?.label||W.gallery));const count=text('div',shown.length+' '+W.images,'gallery-count');left.append(count);const desc=document.createElement('div');desc.className='gallery-description';(cat?.desc||[]).forEach((line,i)=>{const p=document.createElement('p');if(cat.strong?.includes(i)){const strong=document.createElement('strong');strong.textContent=line;p.append(strong)}else p.textContent=line;desc.append(p)});head.append(left,desc);
 const grid=document.createElement('div');grid.className='gallery-grid';
 for(const item of shown){const url=safeUrl(item.asset_url);if(!url)continue;const b=document.createElement('button');b.className='gallery-card';const img=document.createElement('img');img.src=url;img.alt=item.title;img.loading='lazy';const cap=text('span',item.title,'gallery-caption');b.append(img,cap);b.onclick=()=>openLightbox(url,item.title);const tile=document.createElement('div');tile.className='gallery-download-item';tile.append(b,downloadControl({title:item.title,url,vi,kind:'gallery'}));grid.append(tile)}
 $('heading').textContent='';$('content').replaceChildren(chips,head,grid);
}
function openLightbox(url,caption){$('lightboxImage').src=url;$('lightboxImage').alt=caption;$('lightboxCaption').textContent=caption;$('lightbox').hidden=false}
$('lightboxClose').onclick=()=>{$('lightbox').hidden=true;$('lightboxImage').src=''};$('lightbox').onclick=e=>{if(e.target===$('lightbox'))$('lightboxClose').click()};

function renderPartners(){
 const wrap=document.createElement('div'),intro=document.createElement('div');intro.className='partner-intro';
 const left=document.createElement('div');left.append(text('div',vi?'Wistudi + Đối tác':'Wistudi + Partners','kicker'),text('h2',partnerSettings?.title||W.partners));
 const right=document.createElement('p');right.textContent=partnerSettings?.intro||(vi?'Các đối tác chuyên biệt giúp mở rộng khả năng của Wistudi.':'Specialist partners extend the capabilities of Wistudi.');
 intro.append(left,right);wrap.append(intro);
 if(!partners.length){const empty=text('p',W.empty,'status');wrap.append(empty);$('content').replaceChildren(wrap);return}
 const list=document.createElement('div');list.className='partner-list';
 for(const p of partners){const a=document.createElement('a');a.className='partner-row';a.href=(vi?'/client-room/vi/partner/':'/client-room/partner/')+'?slug='+encodeURIComponent(p.slug);
  const img=document.createElement('img');img.src=p.banner_url;img.alt=p.title;img.loading='lazy';img.decoding='async';img.fetchPriority='low';
  const body=document.createElement('div');body.append(text('h3',p.title));if(p.short_description)body.append(text('p',p.short_description));
  if(Array.isArray(p.tags)&&p.tags.length){const tags=document.createElement('div');tags.className='partner-tags';p.tags.forEach(t=>tags.append(text('span',t,'partner-tag')));body.append(tags)}
  a.append(img,body,text('span','›','partner-arrow'));list.append(a)}
 wrap.append(list);$('heading').textContent='';$('content').replaceChildren(wrap);
}
function safeExampleUrl(value){
 try{const u=new URL(value),h=u.hostname.toLowerCase();return u.protocol==='https:'&&(h==='wistudi.com'||h.endsWith('.wistudi.com'))?u.href:null}catch{return null}
}
function renderCustomSection(sectionId){
 const section=customSections.find(x=>x.id===sectionId);if(!section){$('status').textContent=W.empty;return}
 const list=sectionExamples.filter(x=>x.section_id===sectionId);
 const head=document.createElement('div');head.className='example-head';
 const intro=document.createElement('div');intro.append(text('div',vi?'Ví dụ thực tế':'Real learning content','kicker'),text('h2',section.title,'big-title'));
 if(section.description)intro.append(text('p',section.description,'copy'));head.append(intro);$('content').append(head);
 if(!list.length){$('content').append(text('p',W.empty,'status'));return}
 const grid=document.createElement('div');grid.className='example-grid';
 for(const item of list){const url=safeExampleUrl(item.target_url);if(!url)continue;const a=document.createElement('a');a.className='example-card';a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  const media=document.createElement('div');media.className='example-thumb';if(item.thumbnail_url){const img=document.createElement('img');img.src=item.thumbnail_url;img.alt='';img.loading='lazy';media.append(img)}else{media.append(text('span',item.content_type==='xp_video'?'XP':'FLOW','example-fallback'))}
  const body=document.createElement('div');body.className='example-body';const chips=document.createElement('div');chips.className='example-chips';chips.append(text('span',item.content_type==='xp_video'?'XP Video':'Flow','example-type'));if(item.topic)chips.append(text('span',item.topic,'example-topic'));body.append(chips,text('h3',item.title));if(item.description)body.append(text('p',item.description));body.append(text('span',vi?'Mở ví dụ ↗':'Open example ↗','example-link'));a.append(media,body);grid.append(a)}
 $('content').append(grid);$('heading').textContent='';
}
function renderDownloads(list){
 $('heading').textContent=W.documents;const grid=document.createElement('div');grid.className='download-grid';
 for(const item of list){const url=safeUrl(item.asset_url);if(!url)continue;const card=document.createElement('article');card.className='media-card download-card';card.append(text('h3',item.title));if(item.description)card.append(text('p',item.description));const a=text('a',W.download,'action');a.href=url;a.download='';a.target='_blank';a.rel='noopener noreferrer';card.append(a);grid.append(card)}
 $('content').append(grid);
}
async function load(){
 failed=false;$('status').textContent='';
 try{
  const response=await fetch('/api/room-management/published?room=client&locale='+locale+'&partner-release=white-v3',{cache:'default'});
  const raw=await response.text();let data;try{data=JSON.parse(raw)}catch{throw Error(raw||'invalid_response')}
  if(!response.ok||!data.ok||!Array.isArray(data.items))throw Error(data.detail||data.error||'request_failed');
  items=data.items;
  videoGroups=Array.isArray(data.video_groups)?data.video_groups:[];
  partners=Array.isArray(data.partners)?data.partners:[];
  partnerSettings=data.partner_settings||null;
  customSections=Array.isArray(data.sections)?data.sections:[];
  sectionExamples=Array.isArray(data.section_examples)?data.section_examples:[];
  categories=[...baseCategories,...customSections.map(x=>['section:'+x.id,x.title,Number(x.sort_order)||30])].sort((a,b)=>(a[2]||0)-(b[2]||0));
  if(!categories.some(([key])=>key===active))active='watch-first';
  const watchNodes=viewCache.get('watch-first');
   viewCache.clear();headingCache.clear();
   if(watchNodes){viewCache.set('watch-first',watchNodes);headingCache.set('watch-first','')}
  render();
  const requested=new URLSearchParams(location.search).get('presentation');
  if(requested&&active==='presentation'){const item=items.find(x=>x.id===requested);if(item)showContents(deckMeta(item))}
 }catch(e){console.error(e);items=[];partners=[];partnerSettings=null;customSections=[];sectionExamples=[];categories=[...baseCategories];failed=true;render()}
}
$('intro').textContent=W.intro;render();load();
