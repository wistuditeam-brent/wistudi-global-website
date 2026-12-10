import { ensureWordWisePartner } from './_ecosystem.js';
import { ensureClientStarter } from './starter-content.js';
import { ensureVideoSchema,ensureClientVideoGroups } from './_video-groups.js';
import { ensureVideoThumbnailSchema } from './_video-thumbnails.js';
import { ensureClientSections } from './sections.js';
const parseList=text=>{try{const v=JSON.parse(text||'[]');return Array.isArray(v)?v:[]}catch{return[]}};
export async function onRequestGet({request,env}){
 const url=new URL(request.url),room=url.searchParams.get('room')||'client',locale=url.searchParams.get('locale')||'en';
 const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'public,max-age=30,stale-while-revalidate=300'}});
 if(!['client','distributor','investor'].includes(room)||!['en','vi'].includes(locale))return json({error:'invalid_parameters'},400);
 if(!env.ROOM_DB)return json({error:'not_configured'},503);
 if(room==='client')await ensureClientStarter(env);
 await ensureVideoSchema(env);if(room==='client')await ensureClientVideoGroups(env);await ensureVideoThumbnailSchema(env);if(room==='client')await ensureClientSections(env);

 const contentQ=env.ROOM_DB.prepare("SELECT c.id,c.category,c.title,c.description,c.asset_url,c.locale,c.sort_order,m.group_id AS video_group_id,COALESCE(vt.thumbnail_url,'') AS thumbnail_url FROM room_content c LEFT JOIN room_video_group_membership m ON m.content_id=c.id LEFT JOIN room_video_thumbnails vt ON vt.target_type='content' AND vt.target_id=c.id WHERE c.room_id=? AND c.locale=? AND c.status='published' AND c.asset_url<>'' ORDER BY c.category,c.sort_order,c.created_at").bind(room,locale);
 const groupsQ=env.ROOM_DB.prepare("SELECT g.id,g.title,g.description,g.sort_order FROM room_video_groups g WHERE g.room_id=? AND g.locale=? ORDER BY g.sort_order,g.created_at").bind(room,locale);
 let partners=[],partnerSettings=null,sections=[],sectionExamples=[],result,groups;
 if(room==='client'){
  try{
   await ensureWordWisePartner(env);
   const settingsQ=env.ROOM_DB.prepare("SELECT title,intro FROM room_partner_settings WHERE room_id=? AND locale=? LIMIT 1").bind(room,locale);
   const partnersQ=env.ROOM_DB.prepare("SELECT id,slug,title,short_description,banner_url,tags,sort_order FROM room_partners WHERE room_id=? AND locale=? AND status='published' ORDER BY sort_order,created_at").bind(room,locale);
   const sectionsQ=env.ROOM_DB.prepare("SELECT id,slug,title,description,sort_order FROM room_sections WHERE room_id=? AND locale=? AND status='published' ORDER BY sort_order,created_at").bind(room,locale);
   const examplesQ=env.ROOM_DB.prepare("SELECT id,section_id,content_type,title,description,topic,thumbnail_url,target_url,sort_order FROM room_section_examples WHERE room_id=? AND locale=? AND status='published' ORDER BY sort_order,created_at").bind(room,locale);
   const batch=await env.ROOM_DB.batch([contentQ,groupsQ,settingsQ,partnersQ,sectionsQ,examplesQ]);
   result=batch[0];groups=batch[1];partnerSettings=(batch[2]?.results||[])[0]||null;
   partners=(batch[3]?.results||[]).map(x=>({...x,tags:parseList(x.tags)}));sections=batch[4]?.results||[];sectionExamples=batch[5]?.results||[];
  }catch(error){
   console.error('published partner bundle fallback',String(error));
   const batch=await env.ROOM_DB.batch([contentQ,groupsQ]);result=batch[0];groups=batch[1];
  }
 }else{
  const batch=await env.ROOM_DB.batch([contentQ,groupsQ]);result=batch[0];groups=batch[1];
 }
 return json({ok:true,items:result?.results||[],video_groups:groups?.results||[],partners,partner_settings:partnerSettings,sections,section_examples:sectionExamples});
}
