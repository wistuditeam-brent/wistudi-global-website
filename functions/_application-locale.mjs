export function applicationLocale(request) {
 const explicit=new URL(request.url).searchParams.get('lang')?.toLowerCase();
 // Vietnamese is the universal default. Only an explicit language link overrides it.
 return explicit==='en'?'en':'vi';
}
export async function applicationPageResponse(context){
 const {request}=context, url=new URL(request.url);
 const locale=applicationLocale(request);
 const headers=new Headers({'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vary':'Accept-Encoding'});
 if(url.pathname!=='/demo-day-2026/apply/'){
  url.pathname='/demo-day-2026/apply/';headers.set('Location',url.href);return new Response(null,{status:308,headers});
 }
 const response=await context.next();
 const outputHeaders=new Headers(response.headers);
 for(const [key,value] of headers)outputHeaders.set(key,value);
 outputHeaders.set('Content-Language',locale);

 if(request.method==='HEAD'||response.status!==200||!(response.headers.get('content-type')||'').includes('text/html'))return new Response(request.method==='HEAD'?null:response.body,{status:response.status,statusText:response.statusText,headers:outputHeaders});
 const output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:outputHeaders});
 return new HTMLRewriter().on('html',{element(el){el.setAttribute('lang',locale);el.setAttribute('data-application-locale',locale)}}).transform(output);
}
