// Local browser fixture only. Main Auth remains real; Source HTTP is explicitly synthetic.
const raw=process.env.DATABASE_URL;
if(process.env.PORTFOLIO_BROWSER_MOCK!=='1'||!raw||!['localhost','127.0.0.1'].includes(new URL(raw).hostname)||!new URL(raw).pathname.endsWith('_test'))throw Error('Local portfolio browser fixture required');
const original=globalThis.fetch;
globalThis.fetch=async(input,init)=>{
 const url=new URL(input instanceof Request?input.url:String(input));
 if(url.origin!=='https://heseilggogbtmqeuwlku.supabase.co')return original(input,init);
 if(url.pathname==='/auth/v1/user')return Response.json({id:process.env.SOURCE_FIXTURE_REMOTE_USER,email:'admin@example.invalid',factors:[]});
 if(url.pathname==='/rest/v1/user_roles')return Response.json([{role:'ADMIN'}]);
 if(url.pathname==='/rest/v1/portfolio_items')return Response.json([]);
 if(url.pathname==='/functions/v1/admin-tools'){
  const request=new Request(input,{...init,duplex:'half'});
  if(request.headers.get('content-type')?.startsWith('multipart/form-data')){
   const form=await request.formData(),file=form.get('file');
   if(!(file instanceof File)||await file.slice(0,5).text()!=='%PDF-')return Response.json({error:'Legacy PDF-only fixture'},{status:400});
   return Response.json({ok:true});
  }
  if((await request.json()).action==='health')return Response.json({email_configured:true,invites_available:true});
 }
 throw Error('Unexpected synthetic Source endpoint '+url.pathname);
};
