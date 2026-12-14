(()=>{'use strict';
const mq=matchMedia('(prefers-reduced-motion: reduce)');
function rotator(root,selector,button,interval,update){
 if(!root)return null;
 const slides=[...root.querySelectorAll(selector)];if(!slides.length)return null;
 let index=0,timer=null,paused=mq.matches,visible=true,revision=0;
 function stop(){clearTimeout(timer);timer=null}
 function schedule(){stop();if(!paused&&!mq.matches&&!document.hidden&&visible)timer=setTimeout(()=>show((index+1)%slides.length),interval)}
 function state(){if(!button)return;button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',(paused?'Resume ':'Pause ')+(root.classList.contains('org-showcase')?'product showcase':'screenshot transitions'));button.textContent=paused?'▶':'Ⅱ'}
 async function show(next){stop();const token=++revision;const slide=slides[next];try{slide.loading='eager';await slide.decode()}catch{schedule();return}if(token!==revision)return;slides[index].classList.remove('is-active');slides[index].setAttribute('aria-hidden','true');index=next;slide.classList.add('is-active');slide.removeAttribute('aria-hidden');update?.(slide,index,slides.length);schedule()}
 function setPaused(value){paused=value;state();schedule()}
 button?.addEventListener('click',()=>setPaused(!paused));
 document.addEventListener('visibilitychange',schedule);mq.addEventListener('change',()=>{if(mq.matches)setPaused(true);else schedule()});
 if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;schedule()},{threshold:.05}).observe(root);
 state();schedule();
 return {slides,show,setPaused,next:()=>show((index+1)%slides.length)};
}
const hero=document.querySelector('.org-hero-art');
if(hero){const button=hero.querySelector('.org-motion-toggle');let paused=mq.matches;function update(){hero.dataset.heroPaused=String(paused);button?.setAttribute('aria-pressed',String(paused));button?.setAttribute('aria-label',paused?'Resume screenshot transitions':'Pause screenshot transitions');if(button)button.textContent=paused?'▶ Play preview':'Ⅱ Pause preview'}button?.addEventListener('click',()=>{paused=!paused;update()});mq.addEventListener('change',()=>{paused=mq.matches;update()});update()}
const showcase=document.querySelector('.org-showcase');
if(showcase){
 const tabs=[...showcase.querySelectorAll('.org-showcase-tab')],caption=showcase.querySelector('.org-showcase-caption'),count=showcase.querySelector('.org-showcase-count');
 const controller=rotator(showcase,'.org-showcase-screen',showcase.querySelector('.org-showcase-pause'),5000,(slide,i,total)=>{tabs.forEach(t=>{const active=t.dataset.product===slide.dataset.product;t.classList.toggle('is-selected',active);t.setAttribute('aria-pressed',String(active))});caption.textContent=slide.alt;count.textContent=String(i+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')});
 tabs.forEach(t=>t.addEventListener('click',()=>{controller.setPaused(true);controller.show(controller.slides.findIndex(s=>s.dataset.product===t.dataset.product))}));
 showcase.querySelector('.org-showcase-next')?.addEventListener('click',()=>{controller.setPaused(true);controller.next()});
}
const links=[...document.querySelectorAll('.org-subnav a')];const sections=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);let ticking=false;function sync(){ticking=false;if(!sections.length)return;const y=Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ws-header-height'))||72;let active=sections[0];for(const s of sections){if(s.getBoundingClientRect().top<=y+150)active=s}links.forEach(a=>{const yes=a.hash==='#'+active.id;a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(sync)}},{passive:true});sync();
})();