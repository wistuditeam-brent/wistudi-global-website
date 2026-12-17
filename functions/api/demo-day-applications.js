import {categories, interests, interestMap, partnerSolutions, partnerCategories} from '../../assets/js/demo-day-application-schema.mjs';
import {sendDemoDayEmail} from '../_lib/demo-day-email.js';
const CREATE = `CREATE TABLE IF NOT EXISTS demo_day_application_entries (
 id TEXT PRIMARY KEY, event_key TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL,
 category TEXT NOT NULL, organisation TEXT NOT NULL, country TEXT NOT NULL,
 source TEXT NOT NULL, data_json TEXT NOT NULL, created_at TEXT NOT NULL,
 confirmation_accepted INTEGER NOT NULL DEFAULT 0,
 brent_notification_accepted INTEGER NOT NULL DEFAULT 0,
 ami_notification_accepted INTEGER NOT NULL DEFAULT 0
)`;
const page='https://global.wistudi.com/demo-day-2026/apply/';
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(status===405?{Allow:'POST'}:{})}});
const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
const validURL=v=>{try{return ['https:','http:'].includes(new URL(v).protocol)}catch{return false}};
export function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const category=categories.find(c=>c.id===data.category);
 if(!category||!['en','vi'].includes(data.locale)||data.consent!==true)return null;
 const limits={name:120,email:200,organisation:180,role:120,phone:80,country:100,website:500,language:40,referral:150,timeline:80,notes:1500};
 const result={category:category.id,locale:data.locale,consent:true};
 for(const [key,max] of Object.entries(limits)){
   if(data[key]!==undefined&&(typeof data[key]!=='string'||data[key].trim().length>max))return null;
   result[key]=clean(data[key],max);
 }
 // Preserve legacy submissions without this field, but validate every current-form submission.
 if(data.language_other!==undefined){
   if(typeof data.language_other!=='string'||data.language_other.trim().length>100)return null;
   if(data.language==='other'&&!data.language_other.trim())return null;
   if(data.language!=='other'&&data.language_other.trim())return null;
   result.language_other=data.language_other.trim();
 }
 result.email=result.email.toLowerCase();
 if(!result.name||!result.role||!result.country||!result.referral||!result.timeline||!['en','vi','other'].includes(result.language)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(result.email)||result.email.split('@').length!==2)return null;
 if(category.id!=='educator'&&!result.organisation)return null;
 if(['edtech','lms','distributor'].includes(category.id)&&!result.website)return null;
 if(result.website&&!validURL(result.website))return null;
 if(!['now','month','quarter','halfyear','exploring'].includes(result.timeline))return null;
 if(!data.answers||typeof data.answers!=='object'||Array.isArray(data.answers))return null;
 result.answers={};
 for(const question of category.questions){
   const value=data.answers[question.id];
   if(value!==undefined&&(typeof value!=='string'||value.trim().length>600))return null;
   const answer=clean(value,600);
   if(answer&&question.options&&!question.options.some(o=>o.en===answer))return null;
   if(question.id==='product_url'&&answer&&!validURL(answer))return null;
   result.answers[question.id]=answer;
 }
 if(!result.answers[category.questions[0].id])return null;
 if(!Array.isArray(data.interests)||data.interests.length>interestMap[category.id].length||data.interests.some(x=>!interestMap[category.id].includes(x)))return null;
 result.interests=[...new Set(data.interests)];
 const partnerIds=[...partnerSolutions.map(p=>p.id),'other'];
 const selections=data.partner_interests===undefined?[]:data.partner_interests;
 const other=data.partner_other===undefined?'':data.partner_other;
 if(!Array.isArray(selections)||selections.length>partnerIds.length||selections.some(v=>typeof v!=='string'||!partnerIds.includes(v)))return null;
 if(typeof other!=='string'||other.trim().length>1500)return null;
 if(!partnerCategories.includes(category.id)&&(selections.length||other.trim()))return null;
 if(other.trim()&&!selections.includes('other'))return null;
 // Keep older in-flight submissions idempotent; new forms explicitly send both fields.
 if(data.partner_interests!==undefined||data.partner_other!==undefined){
   result.partner_interests=partnerIds.filter(id=>selections.includes(id));
   result.partner_other=other.trim();
 }
 result.source=['participants','partners','qr','email','direct'].includes(data.source)?data.source:'direct';
 return result;
}
export async function onRequest({request,env}){
 if(request.method!=='POST')return reply(405,{error:'method'});
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return reply(403,{error:'origin'});
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415,{error:'format'});
 if(Number(request.headers.get('content-length'))>24000)return reply(413,{error:'size'});
 let data;
 try{const body=await request.text();if(new TextEncoder().encode(body).byteLength>24000)return reply(413,{error:'size'});data=JSON.parse(body)}catch{return reply(400,{error:'invalid'})}
 if(data?.extra)return reply(400,{error:'invalid'});
 const application=validate(data);
 if(!application)return reply(400,{error:'invalid'});
 const db=env.DEMO_DAY_REGISTRATIONS_DB;
 const id=data.submission_id;
 if(typeof id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return reply(400,{error:'invalid'});
 const now=new Date().toISOString(), serialized=JSON.stringify(application);
 let record;
 try{
   if(!db)throw new Error('Database unavailable');
   const init=await db.prepare(CREATE).run();
   if(init?.success===false)throw new Error('Database initialisation failed');
   const saved=await db.prepare('INSERT INTO demo_day_application_entries (id,event_key,email,name,category,organisation,country,source,data_json,created_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,'demo-day-2026',application.email,application.name,application.category,application.organisation,application.country,application.source,serialized,now).run();
   if(saved?.success!==true)throw new Error('Database write not confirmed');
   record=await db.prepare('SELECT data_json,confirmation_accepted,brent_notification_accepted,ami_notification_accepted FROM demo_day_application_entries WHERE id=?').bind(id).first();
   if(!record)throw new Error('Database readback not confirmed');
   if(record.data_json!==serialized)return reply(409,{error:'submission_conflict'});
 }catch(error){console.error('Demo Day application storage failed',error?.message);return reply(503,{error:'storage'})}
 const category=categories.find(c=>c.id===application.category);
 const confirmation=application.locale==='vi'?`Xin chào ${application.name},\n\nCảm ơn bạn đã gửi hồ sơ đăng ký hợp tác với Wistudi. Chúng tôi đã nhận được hồ sơ và sẽ liên hệ để trao đổi thêm. Bạn cũng có thể chủ động đặt lịch trao đổi tại https://calendly.com/wistudi-team/30min.\n\nWistudi`:`Hi ${application.name},\n\nWe have received your Wistudi application. Our team can follow up with you, or you can book a conversation at https://calendly.com/wistudi-team/30min.\n\nWistudi`;
 const notification=['New Demo Day application',category.en,...Object.entries(application).filter(([k])=>!['answers','interests','consent','partner_interests','partner_other'].includes(k)).map(([k,v])=>k+': '+v),...category.questions.map(q=>q.en+': '+(application.answers[q.id]||'Not provided')),'Interests: '+application.interests.map(id=>interests.find(i=>i.id===id).en).join('; '),'Partner learning solutions: '+((application.partner_interests||[]).map(id=>id==='other'?'Other':partnerSolutions.find(p=>p.id===id).name).join('; ')||'None selected'),'Other requested solution: '+(application.partner_other||'Not provided'),'Application page: '+page].join('\n');
 const deliveries=[
  {column:'confirmation_accepted',to:application.email,subject:application.locale==='vi'?'Đã nhận hồ sơ đăng ký hợp tác của bạn':'application received',text:confirmation,category:'application-confirmation'},
  {column:'brent_notification_accepted',to:'Brent@wistudi.com',replyTo:application.email,subject:'new application',text:notification,category:'application-notification-brent'},
  {column:'ami_notification_accepted',to:'Ami@wistudi.com',replyTo:application.email,subject:'new application',text:notification,category:'application-notification-ami'}
 ];
 const results=await Promise.all(deliveries.map(async ({column,...message})=>{
  if(record[column]===1)return true;
  try{
   const accepted=await sendDemoDayEmail(env,{...message,registration:{...application,submission_id:id}});
   if(accepted){const status=await db.prepare('UPDATE demo_day_application_entries SET '+column+'=1 WHERE id=?').bind(id).run();if(status?.success!==true)console.error('Application notification status write failed',column)}
   return accepted;
  }catch{console.error('Application email processing failed',column);return false}
 }));
 return reply(200,{ok:true,application_id:id,confirmation_email_accepted:results[0],brent_notification_accepted:results[1],ami_notification_accepted:results[2]});
}
