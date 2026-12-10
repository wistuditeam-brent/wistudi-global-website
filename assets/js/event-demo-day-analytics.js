(()=>{
  const form=document.getElementById('attendee-form')||document.getElementById('partner-form');
  if(!form||window.__WS_DEMO_ANALYTICS__)return;
  const kind=form.id==='attendee-form'?'attendee':'partner';
  const allowed=()=>window.__WS_ANALYTICS_ALLOWED__===true&&window.WistudiConsent?.get?.()!=='denied'&&navigator.globalPrivacyControl!==true;
  const visit=crypto.randomUUID();
  let session,viewSent=false,clicked=false,started=false;
  function track(event){
    if(!allowed())return;
    if(!session){try{session=sessionStorage.getItem('wistudi_demo_day_session')||crypto.randomUUID();sessionStorage.setItem('wistudi_demo_day_session',session);}catch{session=crypto.randomUUID();}}
    const q=new URLSearchParams(location.search);
    let ref='';try{ref=new URL(document.referrer).hostname;}catch{}
    const body=JSON.stringify({form:kind,visit,session,kind:event,source:q.get('utm_source')||ref||'direct / unknown',medium:q.get('utm_medium')||'',campaign:q.get('utm_campaign')||''});
    fetch('/api/demo-day-analytics',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
  }
  function view(){if(!viewSent&&allowed()){viewSent=true;track('view');}}
  window.__WS_DEMO_ANALYTICS__={visit:()=>allowed()&&viewSent?visit:''};
  window.addEventListener('wistudi:analytics-ready',view);
  if(document.readyState==='complete')view();else window.addEventListener('load',view,{once:true});
  view();
  document.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href="#register"]');
    if(link&&!clicked&&allowed()){view();clicked=true;track('click');}
  });
  form.addEventListener('input',()=>{if(!started&&allowed()){view();started=true;track('start');}});
})();
