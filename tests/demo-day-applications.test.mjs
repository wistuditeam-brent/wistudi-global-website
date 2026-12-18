import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {categories,interestMap,partnerCategories,partnerSolutions} from '../assets/js/demo-day-application-schema.mjs';
import {applicationLocale} from '../functions/_application-locale.mjs';
import {applicationMessages,BOOKING_URL} from '../functions/_lib/demo-day-application-mail.mjs';
import {validate,onRequest} from '../functions/api/demo-day-applications.js';
const sample=category=>({submission_id:crypto.randomUUID(),category:category.id,locale:'en',name:'Test Applicant',email:'test@example.invalid',organisation:'Example',role:'Manager',country:'Vietnam',website:'https://example.invalid',language:'en',referral:'Demo Day',timeline:'exploring',consent:true,answers:{[category.questions[0].id]:category.questions[0].options?.[0].en||'Example'},interests:[interestMap[category.id][0]]});
const request=data=>new Request('https://global.wistudi.com/api/demo-day-applications',{method:'POST',headers:{'Content-Type':'application/json',origin:'https://global.wistudi.com'},body:JSON.stringify(data)});
test('all ten categories validate and have bilingual prompts',()=>{assert.equal(categories.length,10);for(const c of categories){assert.ok(c.vi&&c.en);assert.ok(c.questions.every(q=>q.en&&q.vi));assert.ok(validate(sample(c)),c.id)}});
test('rejects absent consent, missing required answer, mismatched interest',()=>{const c=categories[0],s=sample(c);assert.equal(validate({...s,consent:false}),null);assert.equal(validate({...s,answers:{}}),null);assert.equal(validate({...s,interests:['distribution']}),null);assert.equal(validate({...s,email:'bad'}),null)});
test('database failure never reports success',async()=>{const r=await onRequest({request:request(sample(categories[0])),env:{}});assert.equal(r.status,503);assert.equal((await r.json()).error,'storage')});
function fakeDB(){
 const rows=new Map(),writes=[];
 return {rows,writes,prepare(sql){return {args:[],bind(...args){this.args=args;return this},async run(){if(sql.startsWith('INSERT')){writes.push(this.args);if(!rows.has(this.args[0]))rows.set(this.args[0],{data_json:this.args[8],confirmation_accepted:0,brent_notification_accepted:0,ami_notification_accepted:0})}if(sql.startsWith('UPDATE'))rows.get(this.args[0])[sql.match(/SET (\w+)=1/)[1]]=1;return {success:true}},async first(){return rows.get(this.args[0])}}}};
}
test('persist, read back, preserve separate applications and idempotent retries',async()=>{const db=fakeDB(),env={DEMO_DAY_REGISTRATIONS_DB:db};const s=sample(categories[4]);const a=await onRequest({request:request(s),env});assert.equal(a.status,200);assert.equal((await a.json()).application_id,s.submission_id);assert.equal(JSON.parse(db.rows.get(s.submission_id).data_json).category,'edtech');await onRequest({request:request(s),env});assert.equal(db.rows.size,1);const changed={...s,notes:'new entry',submission_id:crypto.randomUUID()};await onRequest({request:request(changed),env});assert.equal(db.rows.size,2);const conflict=await onRequest({request:request({...s,notes:'different'}),env});assert.equal(conflict.status,409);assert.equal(db.rows.size,2)});
test('readback failure never confirms submission',async()=>{const db=fakeDB();const prepare=db.prepare.bind(db);db.prepare=sql=>{const p=prepare(sql);p.first=async()=>null;return p};const r=await onRequest({request:request(sample(categories[0])),env:{DEMO_DAY_REGISTRATIONS_DB:db}});assert.equal(r.status,503)});
test('Vietnamese is the universal default, explicit English overrides',()=>{const req=(country,lang='',cookie='',browser='en-US')=>{const r=new Request('https://global.wistudi.com/demo-day-2026/apply/'+(lang?'?lang='+lang:''),{headers:{cookie,'accept-language':browser}});Object.defineProperty(r,'cf',{value:{country}});return r};assert.equal(applicationLocale(req('VN')),'vi');assert.equal(applicationLocale(req('US','','','en-US')),'vi');assert.equal(applicationLocale(req('JP','','','ja-JP')),'vi');assert.equal(applicationLocale(req('VN','en')),'en');assert.equal(applicationLocale(req('VN','','wistudi_application_locale=en')),'vi');assert.equal(applicationLocale(req('XX','','','en-US')),'vi')});
test('both staff recipients notified after persistence; failure does not lose application',async()=>{const db=fakeDB(),s=sample(categories[0]),original=globalThis.fetch,calls=[];globalThis.fetch=async(url,init)=>{assert.ok(db.rows.has(s.submission_id));const body=JSON.parse(init.body);calls.push(body.to[0]);return body.to[0]==='Ami@wistudi.com'?new Response('{}',{status:503}):new Response('{"id":"accepted"}',{status:200})};try{const r=await onRequest({request:request(s),env:{DEMO_DAY_REGISTRATIONS_DB:db,RESEND_API_KEY:'fake-test-key'}});const result=await r.json();assert.equal(result.ok,true);assert.equal(result.brent_notification_accepted,true);assert.equal(result.ami_notification_accepted,false);assert.ok(calls.includes('Brent@wistudi.com'));assert.ok(calls.includes('Ami@wistudi.com'));assert.equal(db.rows.get(s.submission_id).brent_notification_accepted,1);assert.equal(db.rows.get(s.submission_id).ami_notification_accepted,0)}finally{globalThis.fetch=original}});
test('page points to dedicated endpoint and existing Wistudi scheduler',async()=>{const html=await readFile(new URL('../demo-day-2026/apply/index.html',import.meta.url),'utf8');assert.match(html,/action="\/api\/demo-day-applications"/);assert.match(html,/https:\/\/calendly\.com\/wistudi-team\/30min/);assert.match(html,/if\(!submitted\)return/);assert.match(html,/data\.ok!==true/)});

test('partner interests are optional, category-specific and validated',()=>{
 assert.equal(partnerSolutions.length,4);assert.equal(partnerCategories.length,9);
 assert.ok(partnerSolutions.every(p=>p.en&&p.vi));
 for(const c of categories){const s=sample(c);assert.ok(validate({...s,partner_interests:[],partner_other:''}));const withPartners=validate({...s,partner_interests:['zep','other'],partner_other:'My learning platform'});if(c.id==='edtech')assert.equal(withPartners,null);else{assert.deepEqual(withPartners.partner_interests,['zep','other']);assert.equal(withPartners.partner_other,'My learning platform')}}
 const s=sample(categories[0]);assert.ok(validate({...s,partner_interests:['other'],partner_other:''}));assert.equal(validate({...s,partner_interests:['unknown']}),null);assert.equal(validate({...s,partner_interests:[],partner_other:'Hidden text'}),null);assert.equal(validate({...s,partner_interests:['other'],partner_other:'x'.repeat(1501)}),null)
});
test('partner selections and manual response are stored and included in both staff emails',async()=>{
 const db=fakeDB(),s={...sample(categories[0]),partner_interests:['zep','wordwise','noraclass','plumiplay','other'],partner_other:'Another science tool'},original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{assert.ok(db.rows.has(s.submission_id));calls.push(JSON.parse(init.body));return new Response('{"id":"accepted"}',{status:200})};
 try{const r=await onRequest({request:request(s),env:{DEMO_DAY_REGISTRATIONS_DB:db,RESEND_API_KEY:'fake-test-key'}});assert.equal(r.status,200);const row=JSON.parse(db.rows.get(s.submission_id).data_json);assert.deepEqual(row.partner_interests,s.partner_interests);assert.equal(row.partner_other,s.partner_other);for(const to of ['Brent@wistudi.com','Ami@wistudi.com']){const message=calls.find(x=>x.to[0]===to);assert.ok(message);for(const p of partnerSolutions)assert.ok(message.text.includes(p.name));assert.ok(message.text.includes(s.partner_other))}}finally{globalThis.fetch=original}
});
test('partner selection is located on the interests step and wired into payload',async()=>{const html=await readFile(new URL('../demo-day-2026/apply/index.html',import.meta.url),'utf8');assert.match(html,/id="partner-section"/);assert.match(html,/partner_interests:partnerCategories/);assert.match(html,/partner_other:partnerCategories/);assert.match(html,/partnerCommercialCategories.includes/);assert.match(html,/selected.has\('other'\)/)});

test('preferred communication language accepts English, Vietnamese and a specified Other',()=>{
 const s=sample(categories[0]);assert.ok(validate({...s,language:'en',language_other:''}));assert.ok(validate({...s,language:'vi',language_other:''}));assert.equal(validate({...s,language:'other',language_other:'Thai'}).language_other,'Thai');assert.equal(validate({...s,language:'other',language_other:''}),null);assert.equal(validate({...s,language:'en',language_other:'Thai'}),null);assert.equal(validate({...s,language:'ja',language_other:''}),null);assert.equal(validate({...s,language:'other',language_other:'x'.repeat(101)}),null);
});
test('manual communication language is saved and sent to both staff recipients',async()=>{
 const db=fakeDB(),s={...sample(categories[0]),language:'other',language_other:'Thai'},original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{assert.ok(db.rows.has(s.submission_id));calls.push(JSON.parse(init.body));return new Response('{"id":"accepted"}',{status:200})};
 try{const r=await onRequest({request:request(s),env:{DEMO_DAY_REGISTRATIONS_DB:db,RESEND_API_KEY:'fake-test-key'}});assert.equal(r.status,200);assert.equal(JSON.parse(db.rows.get(s.submission_id).data_json).language_other,'Thai');for(const to of ['Brent@wistudi.com','Ami@wistudi.com'])assert.ok(calls.find(x=>x.to[0]===to).text.includes('Other language: Thai'))}finally{globalThis.fetch=original}
});
test('navigation labels, browser translation protection and language selector are present',async()=>{
 const html=await readFile(new URL('../demo-day-2026/apply/index.html',import.meta.url),'utf8');assert.ok(html.includes('next:["Next","Tiếp theo"]'));assert.ok(html.includes('translate="no"'));assert.ok(html.includes("['vi','Vietnamese','Tiếng Việt']"));assert.ok(html.includes("['other','Other','Khác']"));assert.ok(html.includes("function syncOtherLanguage()"));assert.ok(html.includes("language_other:contact.language"));
});

test('Vietnamese is rendered before scripts and English remains selectable',async()=>{const html=await readFile(new URL('../demo-day-2026/apply/index.html',import.meta.url),'utf8');assert.match(html,/<html lang="vi" translate="no"/);assert.ok(html.includes("let locale=params.get('lang')==='en'?'en':'vi'"));assert.ok(html.includes('ĐĂNG KÝ HỢP TÁC WISTUDI'));assert.ok(html.includes('Hãy cùng hợp tác với Wistudi.'));assert.ok(html.includes('>Tiếp theo</button>'));assert.ok(html.includes('>Gửi hồ sơ')||html.includes('submit:["Submit application","Gửi hồ sơ"]'));assert.ok(html.includes("pageTitle:"));assert.ok(!html.includes("navigator.language"));});

test('both applicant languages have matching text and HTML and direct booking link',()=>{
 for(const locale of ['en','vi']){
  const a=validate({...sample(categories[0]),locale}),m=applicationMessages(a,'test-reference','2026-12-17T00:00:00.000Z');
  assert.ok(m.applicant.text.includes(BOOKING_URL));assert.ok(m.applicant.html.includes('href="'+BOOKING_URL+(locale==='en'?'?lang=en':'')+'"'));assert.ok(m.applicant.html.includes('lang="'+locale+'"'));assert.ok(m.applicant.html.includes('test-reference'));assert.ok(m.applicant.html.includes(locale==='vi'?'Đặt lịch trao đổi':'Book a meeting'));assert.ok(!/<img|<script|<iframe/i.test(m.applicant.html));
 }
});
test('HTML escapes user-provided values and both notification formats retain details',()=>{
 const a=validate({...sample(categories[0]),name:'<script>bad</script>',notes:'<img src=x> & details',language:'other',language_other:'Thai',partner_interests:['zep','other'],partner_other:'Custom & tool'});
 const m=applicationMessages(a,'test-reference','2026-12-17T00:00:00.000Z');
 assert.ok(m.staff.html.includes('&lt;script&gt;bad&lt;/script&gt;'));assert.ok(m.staff.html.includes('&lt;img src=x&gt; &amp; details'));assert.ok(!/<script|<img|<iframe/i.test(m.staff.html));assert.ok(m.staff.text.includes('Other language: Thai'));assert.ok(m.staff.text.includes('Custom & tool'));assert.ok(m.staff.html.includes('Custom &amp; tool'));assert.ok(m.staff.text.includes('Consent to contact: Yes'));assert.ok(m.staff.text.includes('test-reference'));assert.ok(m.staff.html.includes('href="'+BOOKING_URL+'"'));
});
test('all three emails send HTML and plain text only after database persistence',async()=>{
 const db=fakeDB(),s={...sample(categories[0]),locale:'vi',language:'vi',notes:'QA full content'},original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{assert.ok(db.rows.has(s.submission_id));calls.push(JSON.parse(init.body));return new Response('{"id":"accepted"}',{status:200})};
 try{const r=await onRequest({request:request(s),env:{DEMO_DAY_REGISTRATIONS_DB:db,RESEND_API_KEY:'fake-test-key'}});const result=await r.json();assert.equal(r.status,200);assert.equal(result.confirmation_email_accepted,true);assert.equal(result.brent_notification_accepted,true);assert.equal(result.ami_notification_accepted,true);assert.equal(calls.length,3);for(const mail of calls){assert.ok(mail.text.includes(BOOKING_URL));assert.ok(mail.html.includes('href="'+BOOKING_URL+'"'));assert.ok(mail.html.includes(s.submission_id))}assert.ok(calls.find(x=>x.to[0]===s.email).html.includes('Đặt lịch trao đổi'));for(const to of ['Brent@wistudi.com','Ami@wistudi.com'])assert.ok(calls.find(x=>x.to[0]===to).html.includes(s.notes))}finally{globalThis.fetch=original}
});

test('standalone booking route embeds Calendly, defaults to Vietnamese and does not require an application',async()=>{
 const html=await readFile(new URL('../demo-day-2026/apply/booking/index.html',import.meta.url),'utf8');
 const middleware=await readFile(new URL('../functions/_middleware.js',import.meta.url),'utf8');
 const app=await readFile(new URL('../demo-day-2026/apply/index.html',import.meta.url),'utf8');
 assert.equal(BOOKING_URL,'https://global.wistudi.com/demo-day-2026/apply/booking/');
 assert.match(html,/<html lang="vi"/);
 assert.match(html,/<iframe id="calendar"[^>]+src="https:\/\/calendly\.com\/wistudi-team\/30min\?/);
 assert.ok(html.includes('calendly.event_scheduled'));
 assert.ok(html.includes("event.origin!=='https://calendly.com'"));
 assert.ok(html.includes("event.source!==frame.contentWindow"));
 assert.ok(!html.includes('<form'));
 assert.ok(!html.includes('/api/demo-day-applications'));
 assert.ok(middleware.includes('apply\\/booking'));
 assert.ok(app.includes('href="/demo-day-2026/apply/booking/"'));
});


test('active application and booking pages offer the bilingual replay link without changing their workflows',async()=>{
 for(const path of ['../demo-day-2026/apply/index.html','../demo-day-2026/apply/booking/index.html']){
  const html=await readFile(new URL(path,import.meta.url),'utf8');
  assert.ok(html.includes('class="replay-prompt"'));
  assert.ok(html.includes('href="https://us06web.zoom.us/rec/share/zeylE5MwGGOHG2hgVrldOWbh2PvLNZTseS5VtVTffnGP90SEajL-7V2BOTuy0fsb.sDmaVaw-OFqg4_p9" target="_blank" rel="noopener noreferrer"'));
  for(const phrase of ['Bạn đã bỏ lỡ Wistudi Demo Day?','Xem lại buổi demo','Missed Wistudi Demo Day?','Watch the demo recording'])assert.ok(html.includes(phrase),phrase);
  assert.ok(html.includes('demo-day-2026-post-event.css'));
 }
});
