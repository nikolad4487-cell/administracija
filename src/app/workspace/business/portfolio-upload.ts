import {portfolioReadiness,PORTFOLIO_ACTIVATION_MESSAGE} from './portfolio-readiness';
import {uploadSourceFile} from './source-upload';
import {transferPortfolioFile} from '@/lib/business/portfolio-transfer';
const LEGACY_PORTFOLIO_MAX_SIZE=20*1024*1024;
async function uploadLegacyPortfolio(projectId:string,file:File,title:string,description:string,signal:AbortSignal,onProgress:(sent:number,total:number)=>void){
 if(file.size>LEGACY_PORTFOLIO_MAX_SIZE)throw Error(PORTFOLIO_ACTIVATION_MESSAGE);
 const form=new FormData();form.set('action','portfolio-upload');form.set('file',file);form.set('title',title);form.set('description',description);
 const response=await uploadSourceFile(projectId,'/functions/v1/admin-tools',form,signal),result=await response.json();if(!response.ok)throw Error(result.error||'Prijenos nije potvrđen.');onProgress(file.size,file.size);return result;
}
export async function uploadPortfolio(projectId:string,file:File,title:string,description:string,onProgress:(sent:number,total:number)=>void,signal:AbortSignal){
 title=title.trim();description=description.trim();
 if(title.length<3||title.length>150||description.length<10||description.length>10000)throw Error('Naslov treba imati 3–150 znakova, a opis 10–10000 znakova bez početnih i završnih razmaka.');
 const endpoint=`/api/v1/projects/${projectId}/portfolio/uploads`;
 const call=async(body:object,abort?:AbortSignal)=>{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:abort});const value=await response.json();if(!response.ok)throw Object.assign(Error(value.error||'Portfolio prijenos nije potvrđen.'),{code:value.code});return value;};
 let cap;
 try{
  const state=await portfolioReadiness(projectId,signal);
  if(!state.ready||file.size>state.maxBytes)throw Object.assign(Error(PORTFOLIO_ACTIVATION_MESSAGE),{code:'portfolio_upgrade_required'});
  // Use the existing authenticated server-side path for files within its 20 MiB limit.
  if(file.size<=LEGACY_PORTFOLIO_MAX_SIZE)return await uploadLegacyPortfolio(projectId,file,title,description,signal,onProgress);
  cap=await call({action:'start',name:file.name,size:file.size,title,description});
 }
 catch(error){
  if(!(error instanceof Error)||!('code' in error)||error.code!=='portfolio_upgrade_required'||file.size>20*1024*1024)throw error;
  if(signal.aborted)throw new DOMException('Prijenos je otkazan.','AbortError');
  if(await file.slice(0,5).text()!=='%PDF-')throw Error(PORTFOLIO_ACTIVATION_MESSAGE);
  return uploadLegacyPortfolio(projectId,file,title,description,signal,onProgress);
 }
 let transferred=false;
 try{await transferPortfolioFile(file,cap,onProgress,signal);transferred=true;return await call({action:'complete',ticket:cap.ticket},signal);}
 catch(error){
  // Once all bytes are stored, completion is idempotent and can be retried after a lost response.
  if(transferred&&!signal.aborted){try{return await call({action:'complete',ticket:cap.ticket},signal);}catch{}}
  await call({action:'cancel',ticket:cap.ticket}).catch(()=>{});throw error;
 }
}

