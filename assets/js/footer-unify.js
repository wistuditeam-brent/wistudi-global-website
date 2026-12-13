(function footerRuntime(){
  'use strict';
  if(window.__wsGlobalFooterV2) return;
  window.__wsGlobalFooterV2=true;
  const css=`
footer.ws-site-footer.ws-footer-v2{box-sizing:border-box!important;display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:44px 0 25px!important;background:#141820!important;color:#d2d5db!important;border:0!important;border-top:1px solid #292e38!important;border-radius:0!important;font-family:"Be Vietnam Pro",Inter,system-ui,sans-serif!important;font-size:14px!important;line-height:1.65!important;text-align:start!important}
.ws-footer-v2 *{box-sizing:border-box}
.ws-footer-v2 .ws-footer-frame{width:min(1320px,calc(100% - 80px));margin-inline:auto}
.ws-footer-v2 .ws-footer-main{display:grid;grid-template-columns:1.05fr .85fr .55fr 1.45fr 1.45fr;gap:clamp(18px,2.2vw,36px);align-items:start}
.ws-footer-v2 .ws-footer-main>*{min-width:0}
.ws-footer-v2 .ws-footer-brand-panel{padding-inline-end:22px;border-inline-end:1px solid #383d47}
.ws-footer-v2 .ws-footer-brand{display:block;position:relative;width:min(100%,175px);line-height:0;direction:ltr}
.ws-footer-v2 .ws-footer-brand img{display:block!important;width:100%!important;max-width:100%!important;height:auto!important;margin:0!important}
.ws-footer-v2 .ws-footer-brand .ws-footer-logo-light{position:absolute;inset:0;filter:brightness(0) invert(1);clip-path:inset(0 0 0 38%);pointer-events:none}
.ws-footer-v2 .ws-footer-tagline{margin:10px 0 0!important;font-size:13px!important;color:#d2d5db!important;line-height:1.6!important}
.ws-footer-v2 .ws-footer-heading{margin:0 0 13px!important;color:#ff913a!important;font:700 15px/1.4 "Be Vietnam Pro",Inter,system-ui,sans-serif!important;letter-spacing:0!important;text-transform:none!important}
.ws-footer-v2 .ws-footer-company .ws-footer-heading{color:#f5f6f8!important}
.ws-footer-v2 .ws-footer-list{display:flex!important;flex-direction:column!important;align-items:flex-start!important;gap:8px!important;margin:0!important;padding:0!important}
.ws-footer-v2 a,.ws-footer-v2 span{font-size:inherit;line-height:inherit}
.ws-footer-v2 a{color:#d2d5db!important;text-decoration:none!important;overflow-wrap:anywhere;transition:color .15s ease}
.ws-footer-v2 a:hover,.ws-footer-v2 a:focus-visible{color:#ff913a!important}
.ws-footer-v2 a:focus-visible{outline:2px solid #ff913a;outline-offset:4px;border-radius:3px}
.ws-footer-v2 .ws-footer-contact-line{display:flex;align-items:flex-start;gap:9px;min-width:0}
.ws-footer-v2 .ws-footer-contact-line svg{width:17px;height:17px;flex:0 0 17px;margin-top:3px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ws-footer-v2 .ws-footer-company{border-inline-start:1px solid #383d47;padding-inline-start:22px}
.ws-footer-v2 .ws-footer-socials{display:flex;gap:9px;margin-top:15px}
.ws-footer-v2 .ws-footer-social{display:grid!important;place-items:center;width:38px!important;height:38px!important;border:1px solid #414651!important;border-radius:9px!important;background:transparent!important;color:#f5f6f8!important}
.ws-footer-v2 .ws-footer-social svg{width:19px;height:19px;fill:currentColor}
.ws-footer-v2 .ws-footer-social:hover{border-color:#ff913a!important;color:#ff913a!important}
.ws-footer-v2 .ws-footer-legal{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-top:32px;padding-top:20px;border-top:1px solid #414651;font-size:12px!important}
.ws-footer-v2 .ws-footer-policies{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px 0!important}
.ws-footer-v2 .ws-footer-policies a{padding-inline:15px;border-inline-end:1px solid #555b65}
.ws-footer-v2 .ws-footer-policies a:first-child{padding-inline-start:0}
.ws-footer-v2 .ws-footer-policies a:last-child{border-inline-end:0}
.ws-footer-v2 .ws-footer-copyright{white-space:nowrap;color:#b9bec7}
@media(max-width:1100px){.ws-footer-v2 .ws-footer-frame{width:calc(100% - 48px)}.ws-footer-v2 .ws-footer-main{grid-template-columns:1.1fr 1fr 1fr;gap:26px}.ws-footer-v2 .ws-footer-brand-panel,.ws-footer-v2 .ws-footer-company{border:0;padding:0}.ws-footer-v2 .ws-footer-brand-panel{grid-column:1/-1}.ws-footer-v2 .ws-footer-company{grid-column:2/-1}}
@media(max-width:640px){footer.ws-site-footer.ws-footer-v2{padding:32px 0 22px!important;font-size:13px!important}.ws-footer-v2 .ws-footer-frame{width:calc(100% - 36px)}.ws-footer-v2 .ws-footer-main{grid-template-columns:1fr 1fr;gap:24px 18px}.ws-footer-v2 .ws-footer-brand-panel,.ws-footer-v2 .ws-footer-contact-panel,.ws-footer-v2 .ws-footer-company{grid-column:1/-1}.ws-footer-v2 .ws-footer-company{padding-top:18px;border-top:1px solid #383d47}.ws-footer-v2 .ws-footer-legal{align-items:flex-start;flex-direction:column;margin-top:24px}.ws-footer-v2 .ws-footer-policies{gap:8px 14px!important}.ws-footer-v2 .ws-footer-policies a{padding:0;border:0}}
`;
  const logo='/assets/images/wistudi-logo.png';
  const company='https://find-and-update.company-information.service.gov.uk/company/17458982';
  const emailIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  const phoneIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3 4 5c-2 2 2 9 5 12s10 7 12 5l2-3-5-4-3 3c-3-1-6-4-7-7l3-3z" transform="translate(0 -1) scale(.95)"/></svg>';
  const discord='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 4.4a19 19 0 0 0-4.7-1.5l-.6 1.2a17 17 0 0 0-6 0l-.6-1.2a19 19 0 0 0-4.7 1.5C.7 8.8-.1 13.1.3 17.4a19 19 0 0 0 5.8 3l1.2-2a12 12 0 0 1-1.8-.9l.4-.3a15 15 0 0 0 12.2 0l.4.3a12 12 0 0 1-1.8.9l1.2 2a19 19 0 0 0 5.8-3c.5-5-.9-9.2-3.4-13zM8.3 14.6c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3-.9 2.3-2.1 2.3zm7.4 0c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3-.9 2.3-2.1 2.3z"/></svg>';
  const facebook='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.3l-.5 3.5h-2.8v8.4A12 12 0 0 0 24 12z"/></svg>';
  const languages={
    en:['Learning is better together.','Explore','Help','Get in touch','Platform','Blocks & Activities','Organisations','Resources','Support','Contact','Operating out of Vietnam','Company Number','Terms and Conditions','Privacy Policy','Cookie Policy','Credit Usage Policy'],
    vi:['Học tập tốt hơn khi cùng nhau.','Khám phá','Trợ giúp','Liên hệ','Nền tảng','Khối & Hoạt động','Tổ chức','Tài nguyên','Hỗ trợ','Liên hệ','Hoạt động tại Việt Nam','Mã số công ty','Điều khoản và điều kiện','Chính sách quyền riêng tư','Chính sách cookie','Chính sách sử dụng tín dụng'],
    'zh-cn':['共同学习，更进一步。','探索','帮助','联系我们','平台','模块与活动','组织','资源','支持','联系','在越南运营','公司注册号','条款和条件','隐私政策','Cookie 政策','点数使用政策'],
    th:['การเรียนรู้ดีขึ้นเมื่อไปด้วยกัน','สำรวจ','ความช่วยเหลือ','ติดต่อเรา','แพลตฟอร์ม','บล็อกและกิจกรรม','องค์กร','แหล่งข้อมูล','การสนับสนุน','ติดต่อ','ดำเนินงานจากเวียดนาม','เลขทะเบียนบริษัท','ข้อกำหนดและเงื่อนไข','นโยบายความเป็นส่วนตัว','นโยบายคุกกี้','นโยบายการใช้เครดิต'],
    id:['Belajar lebih baik bersama.','Jelajahi','Bantuan','Hubungi kami','Platform','Blok & Aktivitas','Organisasi','Sumber daya','Dukungan','Kontak','Beroperasi dari Vietnam','Nomor perusahaan','Syarat dan Ketentuan','Kebijakan Privasi','Kebijakan Cookie','Kebijakan Penggunaan Kredit'],
    ms:['Pembelajaran lebih baik bersama.','Terokai','Bantuan','Hubungi kami','Platform','Blok & Aktiviti','Organisasi','Sumber','Sokongan','Hubungi','Beroperasi dari Vietnam','Nombor syarikat','Terma dan Syarat','Dasar Privasi','Dasar Kuki','Dasar Penggunaan Kredit'],
    ar:['التعلم أفضل معًا.','استكشف','المساعدة','تواصل معنا','المنصة','الوحدات والأنشطة','المؤسسات','الموارد','الدعم','اتصل بنا','نعمل من فيتنام','رقم الشركة','الشروط والأحكام','سياسة الخصوصية','سياسة ملفات تعريف الارتباط','سياسة استخدام الأرصدة']
  };
  function init(){
    const demo=/^\/demo-day-2026(?:\/|$)/.test(location.pathname);
    const footers=document.querySelectorAll(demo?'footer.ws-site-footer, footer.wrap.footer':'footer.ws-site-footer');
    if(!footers.length)return;
    if(!document.getElementById('ws-footer-v2-style')){
      const style=document.createElement('style');style.id='ws-footer-v2-style';style.textContent=css;document.head.appendChild(style);
    }
    const query=(new URLSearchParams(location.search).get('lang')||'').toLowerCase();
    const htmlLang=(document.documentElement.lang||'en').toLowerCase();
    const locale=languages[query]?query:languages[htmlLang]?htmlLang:'en';
    const t=languages[locale];
    const local=path=>path+(locale==='en'?'':'?lang='+locale);
    const link=(path,i)=>'<a href="'+local(path)+'">'+t[i]+'</a>';
    const external=' target="_blank" rel="noopener noreferrer"';
    footers.forEach(footer=>{
      if(footer.dataset.wsFooterVersion==='2')return;
      footer.classList.remove('wrap','footer');footer.classList.add('ws-site-footer','ws-footer-v2');
      footer.dataset.wsFooterVersion='2';
      footer.setAttribute('aria-label','Wistudi');
      footer.innerHTML='<div class="ws-footer-frame"><div class="ws-footer-main">'+
      '<div class="ws-footer-brand-panel"><a class="ws-footer-brand" href="'+local('/')+'" aria-label="Wistudi"><img src="'+logo+'" alt="Wistudi"><img class="ws-footer-logo-light" src="'+logo+'" alt="" aria-hidden="true"></a><p class="ws-footer-tagline">'+t[0]+'</p></div>'+
      '<nav aria-label="'+t[1]+'"><h2 class="ws-footer-heading">'+t[1]+'</h2><div class="ws-footer-list">'+link('/',4)+link('/blocks-activities/',5)+link('/organisations/',6)+link('/resources/',7)+'</div></nav>'+
      '<nav aria-label="'+t[2]+'"><h2 class="ws-footer-heading">'+t[2]+'</h2><div class="ws-footer-list">'+link('/support/',8)+link('/contact/',9)+'</div></nav>'+
      '<div class="ws-footer-contact-panel"><h2 class="ws-footer-heading">'+t[3]+'</h2><div class="ws-footer-list">'+
      '<a class="ws-footer-contact-line" href="mailto:support@wistudi.com">'+emailIcon+'<bdi>support@wistudi.com</bdi></a>'+
      '<a class="ws-footer-contact-line" href="mailto:partnerships@wistudi.com">'+emailIcon+'<bdi>partnerships@wistudi.com</bdi></a>'+
      '<a class="ws-footer-contact-line" href="tel:+84879876624">'+phoneIcon+'<bdi>+84 879 876 624</bdi></a></div>'+
      '<div class="ws-footer-socials"><a class="ws-footer-social discord" href="https://discord.gg/ehnSMW6cD"'+external+' aria-label="Discord">'+discord+'</a><a class="ws-footer-social facebook" href="https://www.facebook.com/profile.php?id=61590336100890"'+external+' aria-label="Facebook">'+facebook+'</a></div></div>'+
      '<div class="ws-footer-company"><h2 class="ws-footer-heading"><a href="'+company+'"'+external+'>Wistudi Publishing LTD</a></h2><div class="ws-footer-list"><a href="'+company+'"'+external+'>'+t[11]+' 17458982</a><span>'+t[10]+'</span><a href="'+company+'"'+external+'>128 City Road, London, United Kingdom, EC1V 2NX</a></div></div></div>'+
      '<div class="ws-footer-legal"><nav class="ws-footer-policies" aria-label="'+t[12]+'">'+link('/terms-and-conditions/',12)+link('/privacy/',13)+link('/cookie-policy/',14)+link('/credit-usage-policy/',15)+'</nav><span class="ws-footer-copyright">© '+new Date().getFullYear()+' Wistudi</span></div></div>';
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
