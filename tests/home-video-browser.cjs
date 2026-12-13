const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2], live=process.argv.includes('--live');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const marker='20261213-gif-autoplay-v3';
const headers={'accept-language':'en-US,en;q=0.9'};
async function verifyPage(){
  if(live){
    let found=false;
    for(let i=0;i<18;i++){
      try{
        const r=await fetch(url+'?media_qa='+Date.now(),{headers,signal:AbortSignal.timeout(12000)});
        const html=await r.text();
        if(r.ok&&html.includes(marker)){found=true;break;}
      }catch(e){console.log('Deployment probe:',e.message);}
      await delay(5000);
    }
    assert.ok(found,'Expected production media version has not been published');
  }
  const browser=await chromium.launch();
  try{
    for(const reducedMotion of ['no-preference','reduce']){
      const context=await browser.newContext({viewport:{width:1440,height:950},locale:'en-US',reducedMotion});
      const page=await context.newPage();
      page.on('pageerror',e=>console.log('Page error:',e.message));
      page.on('requestfailed',r=>{if(r.url().includes('.mp4'))console.log('Media request failed:',r.url(),r.failure());});
      await page.goto(url+(live?'?media_qa='+Date.now():''),{waitUntil:'domcontentloaded',timeout:60000});
      const videos=page.locator('.home-redesign video.autoplay-showcase');
      assert.equal(await videos.count(),6);
      assert.equal(await page.locator('#home-pause-animations').isChecked(),false,'showcases must default to autoplay');
      for(let i=0;i<6;i++){
        const v=videos.nth(i);
        const src=await v.getAttribute('src');
        if(live&&reducedMotion==='no-preference'){
          const response=await fetch(new URL(src,url),{headers:{...headers,range:'bytes=0-63'},signal:AbortSignal.timeout(20000)});
          assert.ok([200,206].includes(response.status),'HTTP media response '+response.status+' '+src);
          assert.match(response.headers.get('content-type')||'',/video\/mp4|application\/octet-stream/i);
          const reader=response.body.getReader();
          const {value}=await reader.read();await reader.cancel();
          assert.ok(Buffer.from(value).subarray(0,64).includes(Buffer.from('ftyp')),'MP4 signature missing: '+src);
          console.log('HTTP MP4',response.status,response.headers.get('content-type'),src);
        }
        // Programmatic scrolling is not a user activation; muted autoplay must work independently.
        await v.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.waitForFunction(i=>{
          const el=document.querySelectorAll('.home-redesign video.autoplay-showcase')[i];
          return el&&el.readyState>=2&&!el.paused&&el.muted&&el.loop&&el.videoWidth>0;
        },i,{timeout:25000}).catch(async e=>{
          console.log('Failed video',src,await v.evaluate(el=>({currentSrc:el.currentSrc,paused:el.paused,readyState:el.readyState,networkState:el.networkState,error:el.error?.message,muted:el.muted,autoplay:el.autoplay,rect:el.getBoundingClientRect().toJSON()})));
          throw e;
        });
        const frames=await v.evaluate(el=>el.getVideoPlaybackQuality().totalVideoFrames);
        await page.waitForFunction(({i,frames})=>{
          const el=document.querySelectorAll('.home-redesign video.autoplay-showcase')[i];
          return el&&!el.paused&&el.getVideoPlaybackQuality().totalVideoFrames>=frames+3;
        },{i,frames},{timeout:12000});
        console.log('PLAYING',reducedMotion,src,await v.evaluate(el=>({time:el.currentTime,frames:el.getVideoPlaybackQuality().totalVideoFrames,muted:el.muted,loop:el.loop})));
      }
      const hero=videos.first();
      await hero.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForFunction(()=>!document.querySelector('.hero-showcase-video').paused,undefined,{timeout:15000});
      console.log('Hero resumes on scroll back:',reducedMotion);
      await context.close();
    }
  }finally{await browser.close();}
}
verifyPage().catch(error=>{console.error(error);process.exitCode=1;});
