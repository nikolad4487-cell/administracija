export function tokenIssuedAt(token:string):number|null {
 try{const data=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));return typeof data.iat==='number'&&Number.isSafeInteger(data.iat)&&data.iat>0?data.iat:null;}catch{return null;}
}
// Token payload is only inspected AFTER Supabase has verified that exact token.
export function sessionAllowed(token:string,cutoff:Date|string) {
 const iat=tokenIssuedAt(token),timestamp=new Date(cutoff).getTime();
 return iat!==null&&Number.isFinite(timestamp)&&iat*1000>=timestamp;
}
export function tokenSessionId(token:string):string|null {
 try{const id=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8')).session_id;return typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)?id:null;}catch{return null;}
}
export function mfaSatisfied(user:unknown,token:string){
 if(!user||typeof user!=='object')return false;
 const factors='factors' in user?user.factors:undefined;
 if(factors!==undefined&&!Array.isArray(factors))return false;
 if(!Array.isArray(factors)||!factors.some(f=>f&&typeof f==='object'&&f.status==='verified'))return true;
 try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8')).aal==='aal2';}catch{return false;}
}
