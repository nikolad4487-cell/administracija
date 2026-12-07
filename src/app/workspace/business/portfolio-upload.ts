import {transferPortfolioFile} from '@/lib/business/portfolio-transfer';
export async function uploadPortfolio(projectId:string,file:File,title:string,description:string,onProgress:(sent:number,total:number)=>void,signal:AbortSignal){
 const endpoint=`/api/v1/projects/${projectId}/portfolio/uploads`;
 const call=async(body:object,abort?:AbortSignal)=>{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:abort});const value=await response.json();if(!response.ok)throw Error(value.error||'Portfolio prijenos nije potvrđen.');return value;};
 const cap=await call({action:'start',name:file.name,size:file.size,title,description});
 let transferred=false;
 try{await transferPortfolioFile(file,cap,onProgress,signal);transferred=true;return await call({action:'complete',ticket:cap.ticket},signal);}
 catch(error){
  // Once all bytes are stored, completion is idempotent and can be retried after a lost response.
  if(transferred&&!signal.aborted){try{return await call({action:'complete',ticket:cap.ticket},signal);}catch{}}
  await call({action:'cancel',ticket:cap.ticket}).catch(()=>{});throw error;
 }
}
