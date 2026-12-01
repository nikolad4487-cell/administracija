import {randomBytes,createHash} from 'node:crypto';
export function pkcePair(){const verifier=randomBytes(32).toString('base64url');return {verifier,challenge:createHash('sha256').update(verifier).digest('base64url')};}
// Only call after Supabase has verified/issued this JWT.
export function recoveryToken(token:string){try{const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));return Array.isArray(claims.amr)&&claims.amr.some((a:{method?:string})=>a?.method==='recovery');}catch{return false;}}
