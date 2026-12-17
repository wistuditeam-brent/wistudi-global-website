export function applicationLocale(request) {
 const explicit=new URL(request.url).searchParams.get('lang')?.toLowerCase();
 if(['en','vi'].includes(explicit))return explicit;
 const saved=(request.headers.get('cookie')||'').match(/(?:^|;\s*)wistudi_application_locale=(en|vi)(?:;|$)/i)?.[1];
 if(saved)return saved.toLowerCase();
 const country=String(request.cf?.country||'').toUpperCase();
 if(/^[A-Z]{2}$/.test(country)&&!['XX','T1'].includes(country))return country==='VN'?'vi':'en';
 for(const part of (request.headers.get('accept-language')||'').split(',')){
  const [tag,...params]=part.trim().toLowerCase().split(';');
  if(params.some(p=>/^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(p)))continue;
  if(/^vi(?:-|$)/.test(tag))return 'vi';
  if(/^en(?:-|$)/.test(tag))return 'en';
 }
 return 'en';
}
export async function applicationPageResponse(context){
 const {request}=context, url=new URL(request.url);
 const locale=applicationLocale(request);
 const headers=new Headers({'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vary':'Cookie, Accept-Language, CF-IPCountry'});
 if(url.pathname!=='/demo-day-2026/apply/'){
  url.pathname='/demo-day-2026/apply/';headers.set('Location',url.href);return new Response(null,{status:308,headers});
 }
 const response=await context.next();
 const outputHeaders=new Headers(response.headers);
 for(const [key,value] of headers)outputHeaders.set(key,value);
 outputHeaders.set('Content-Language',locale);
 const explicit=new URL(request.url).searchParams.get('lang')?.toLowerCase();
 if(['en','vi'].includes(explicit))outputHeaders.append('Set-Cookie','wistudi_application_locale='+explicit+'; Path=/demo-day-2026/apply/; Max-Age=31536000; SameSite=Lax; Secure');
 if(request.method==='HEAD'||response.status!==200||!(response.headers.get('content-type')||'').includes('text/html'))return new Response(request.method==='HEAD'?null:response.body,{status:response.status,statusText:response.statusText,headers:outputHeaders});
 const output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:outputHeaders});
 return new HTMLRewriter().on('html',{element(el){el.setAttribute('lang',locale);el.setAttribute('data-application-locale',locale)}}).transform(output);
}
