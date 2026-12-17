import {categories, interests, interestMap} from '../../assets/js/demo-day-application-schema.mjs';
import {sendDemoDayEmail} from '../_lib/demo-day-email.js';
const CREATE = `CREATE TABLE IF NOT EXISTS demo_day_applications (
 id TEXT PRIMARY KEY, event_key TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL,
 category TEXT NOT NULL, organisation TEXT NOT NULL, country TEXT NOT NULL,
 source TEXT NOT NULL, data_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 UNIQUE(event_key,email,category)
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
 const id=crypto.randomUUID(), now=new Date().toISOString();
 try{
   if(!db)throw new Error('Database unavailable');
   const init=await db.prepare(CREATE).run();
   if(init?.success===false)throw new Error('Database initialisation failed');
   const saved=await db.prepare('INSERT INTO demo_day_applications (id,event_key,email,name,category,organisation,country,source,data_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(event_key,email,category) DO UPDATE SET name=excluded.name,organisation=excluded.organisation,country=excluded.country,source=excluded.source,data_json=excluded.data_json,updated_at=excluded.updated_at').bind(id,'demo-day-2026',application.email,application.name,application.category,application.organisation,application.country,application.source,JSON.stringify(application),now,now).run();
   if(saved?.success!==true)throw new Error('Database write not confirmed');
 }catch(error){console.error('Demo Day application storage failed',error?.message);return reply(503,{error:'storage'})}
 const category=categories.find(c=>c.id===application.category);
 const confirmation=application.locale==='vi'?`Xin chào ${application.name},\n\nWistudi đã nhận được thông tin của bạn. Chúng tôi sẽ liên hệ để trao đổi thêm. Bạn có thể đặt lịch trực tiếp tại https://calendly.com/wistudi-team/30min.\n\nWistudi`:`Hi ${application.name},\n\nWe have received your Wistudi application. Our team can follow up with you, or you can book a conversation at https://calendly.com/wistudi-team/30min.\n\nWistudi`;
 const notification=['New Demo Day application',category.en,...Object.entries(application).filter(([k])=>!['answers','interests','consent'].includes(k)).map(([k,v])=>k+': '+v),...category.questions.map(q=>q.en+': '+(application.answers[q.id]||'Not provided')),'Interests: '+application.interests.map(id=>interests.find(i=>i.id===id).en).join('; '),'Application page: '+page].join('\n');
 let confirmationAccepted=false,notificationAccepted=false;
 try{[confirmationAccepted,notificationAccepted]=await Promise.all([sendDemoDayEmail(env,{to:application.email,subject:application.locale==='vi'?'đã nhận thông tin của bạn':'application received',text:confirmation,category:'application-confirmation',registration:application}),sendDemoDayEmail(env,{to:env.DEMO_DAY_APPLICATIONS_TO_EMAIL||env.DEMO_DAY_PARTNERS_TO_EMAIL||'partner@wistudi.com',replyTo:application.email,subject:'new application',text:notification,category:'application-notification',registration:application})])}catch(error){console.error('Application email failed',error?.name)}
 return reply(200,{ok:true,confirmation_email_accepted:confirmationAccepted,notification_email_accepted:notificationAccepted});
}
