export const defaultLoginBranding={title:'AdmiNova',subtitle:'Unesite podatke svojeg Supabase korisničkog računa za AdmiNova.',accent:'#375be8'};
export function loginBranding(value:unknown,projectName:string) {
 const fields=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const text=(key:string,fallback:string,max:number)=>typeof fields[key]==='string'&&fields[key].trim()?fields[key].trim().slice(0,max):fallback;
 return {title:text('title',projectName.slice(0,100),100),subtitle:text('subtitle',defaultLoginBranding.subtitle,240),accent:typeof fields.accent==='string'&&/^#[a-f0-9]{6}$/i.test(fields.accent)?fields.accent:defaultLoginBranding.accent};
}
