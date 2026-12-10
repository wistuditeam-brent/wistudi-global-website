const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEEDS_CONSENT=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' '));
const clean=v=>typeof v==='string'&&/^[a-z0-9_. -]{1,80}$/i.test(v)?v.toLowerCase():'';
const response=(status)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequest({request,env}){
  if(request.method!=='POST')return response(405);
  if(request.headers.get('origin')!==new URL(request.url).origin)return response(403);
  const consent=(request.headers.get('cookie')||'').match(/(?:^|;\s*)wistudi_analytics_consent=(granted|denied)(?:;|$)/)?.[1];
  const country=request.cf?.country;
  if(consent==='denied'||((!country||NEEDS_CONSENT.has(country))&&consent!=='granted'))return response(204);
  if(request.headers.get('sec-gpc')==='1')return response(204);
  try{
    if(Number(request.headers.get('content-length'))>2048)return response(413);
    const body=await request.text();if(body.length>2048)return response(413);
    const d=JSON.parse(body);
    if(!['attendee','partner'].includes(d.form)||!UUID.test(d.visit||'')||!UUID.test(d.session||'')||!['view','click','start'].includes(d.kind))return response(400);
    const db=env.DEMO_DAY_REGISTRATIONS_DB;
    if(!db)return response(503);
    await db.prepare("INSERT INTO demo_day_analytics_visits(form_type,visit_id,session_id,created_at,source,medium,campaign,clicked,started) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(form_type,visit_id) DO UPDATE SET clicked=MAX(clicked,excluded.clicked),started=MAX(started,excluded.started)").bind(d.form,d.visit,d.session,new Date().toISOString(),clean(d.source)||'direct / unknown',clean(d.medium)||'',clean(d.campaign)||'',d.kind==='click'?1:0,d.kind==='start'?1:0).run();
    return response(204);
  }catch{return response(503);}
}
