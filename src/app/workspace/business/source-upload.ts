export async function uploadSourceFile(project:string,path:string,form:FormData,signal?:AbortSignal){
 const root=`/api/v1/projects/${project}/formapoint/bridge`,request=new Request(new URL(root,location.origin),{method:'POST',body:form}),type=request.headers.get('content-type')!,bytes=await request.arrayBuffer();
 if(bytes.byteLength<=3*1024*1024)return fetch(root+'?'+new URLSearchParams({target:'supabase',path}),{method:'POST',signal,headers:{'Content-Type':type},body:bytes});
 const start=await fetch(root+'/uploads',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({target:'supabase',path,method:'POST',contentType:type,length:bytes.byteLength})}),body=await start.json();if(!start.ok)throw Error(body.error);
 try{for(let part=0;part*3*1024*1024<bytes.byteLength;part++){const r=await fetch(root+'/uploads/'+body.id+'?part='+part,{method:'POST',signal,headers:{'Content-Type':'application/octet-stream'},body:bytes.slice(part*3*1024*1024,(part+1)*3*1024*1024)});if(!r.ok)throw Error((await r.json()).error);}
  return await fetch(root+'/uploads/'+body.id,{method:'POST',signal,headers:{'Content-Type':'application/json'},body:'{"complete":true}'});
 }finally{await fetch(root+'/uploads/'+body.id,{method:'DELETE'}).catch(()=>{});}
}
