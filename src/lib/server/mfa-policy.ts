import {z} from 'zod';
export const factorSchema=z.object({id:z.string().uuid(),factor_type:z.string(),status:z.string(),friendly_name:z.string().nullable().optional()});
export function factorsFor(user:unknown){
 const result=z.object({factors:z.array(factorSchema).optional()}).safeParse(user);
 return result.success?(result.data.factors||[]).filter(f=>f.factor_type==='totp'):[];
}
export function assuranceLevel(token:string){try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8')).aal;}catch{return null;}}
export const mfaAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('enroll')}),
 z.object({action:z.literal('verify'),factor_id:z.string().uuid(),code:z.string().regex(/^\d{6}$/)}),
 z.object({action:z.literal('remove'),factor_id:z.string().uuid()})
]);
// Supabase's XML SVG can exceed 400 KB. Bound it without rejecting valid provider output.
export const enrollmentSchema=z.object({id:z.string().uuid(),totp:z.object({qr_code:z.string().max(1024*1024),secret:z.string().max(256)})});
