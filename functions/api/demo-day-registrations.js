import { constantTimeEqual, csvResponse, parseRegistration } from '../_lib/demo-day-registration-admin.js';

function json(payload,status=200) {
  return new Response(JSON.stringify(payload),{status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
  }});
}

export async function onRequest({request,env}) {
  if(request.method!=='GET') return new Response('',{status:405,headers:{Allow:'GET','Cache-Control':'no-store'}});
  const token=String(env.DEMO_DAY_REGISTRATIONS_ADMIN_TOKEN||'');
  const authorization=request.headers.get('authorization')||'';
  const supplied=authorization.startsWith('Bearer ')?authorization.slice(7).trim():'';
  if(!token||!await constantTimeEqual(token,supplied)) return json({ok:false,error:'Registration export access was denied.'},token?401:503);
  const db=env.DEMO_DAY_REGISTRATIONS_DB;
  if(!db||typeof db.prepare!=='function') return json({ok:false,error:'Registration storage is not configured.'},503);
  const url=new URL(request.url),type=url.searchParams.get('type')||'all';
  if(!['all','attendee','partner'].includes(type)) return json({ok:false,error:'Choose all, attendee or partner registrations.'},400);
  try {
    const result=type==='all'
      ? await db.prepare('SELECT id,event_key,event_name,form_type,source_page,email,name,data_json,created_at,updated_at FROM demo_day_registrations WHERE event_key=? ORDER BY created_at DESC').bind('demo-day-2026').all()
      : await db.prepare('SELECT id,event_key,event_name,form_type,source_page,email,name,data_json,created_at,updated_at FROM demo_day_registrations WHERE event_key=? AND form_type=? ORDER BY created_at DESC').bind('demo-day-2026',type).all();
    const registrations=(result?.results||[]).map(parseRegistration);
    if(url.searchParams.get('format')==='csv') return csvResponse(registrations,type);
    return json({ok:true,registrations});
  } catch(error) {
    console.error('Demo Day registration export failed:',error?.message||'database unavailable');
    return json({ok:false,error:'Could not load Demo Day registrations.'},503);
  }
}
