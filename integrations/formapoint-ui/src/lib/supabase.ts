import {createClient} from '@supabase/supabase-js';
import type {Session,AuthChangeEvent} from '@supabase/supabase-js';
import publicConfig from '../config/supabase.public.json';
import {bridgeFetch,bridgeSession,bridgeSubscribe,bridgeSignIn,bridgeSignOut,bridgeUpdateUser} from './adminova-bridge';
export const configured=true;
export const db=createClient(publicConfig.url,publicConfig.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:bridgeFetch}});
// SDK compatibility metadata only. Real provider credentials remain in server HttpOnly cookies.
Object.assign(db.auth,{
 getSession:async()=>({data:{session:bridgeSession()},error:null}),
 getUser:async()=>({data:{user:bridgeSession()?.user||null},error:null}),
 onAuthStateChange:(callback:(event:AuthChangeEvent,session:Session|null)=>void)=>bridgeSubscribe(callback as (event:string,session:Session|null)=>void),
 signOut:bridgeSignOut,
 updateUser:bridgeUpdateUser,
 signInWithPassword:({email,password}:{email:string;password:string})=>bridgeSignIn(email,password),
});
export function requireDb() {
  if (!db) throw new Error('Supabase nije konfiguriran. Ova mogućnost trenutačno nije dostupna.');
  return db;
}
export async function rpc<T = unknown>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await requireDb().rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await requireDb().functions.invoke(name, { body });
  if (error) {
    // Prikaži samo unaprijed definirane poslovne poruke, nikada sirove Stripe pogreške.
    if (name === 'checkout' && error.context instanceof Response) {
      try {
        const body = await error.context.clone().json();
        if (
          [
            'checkout_retry',
            'checkout_processing',
            'checkout_not_owner',
            'checkout_admin_required',
            'checkout_reprice_blocked',
            'checkout_price_changed',
            'checkout_change_blocked',
          ].includes(body.code) &&
          typeof body.error === 'string'
        )
          throw new CheckoutMessage(body.error);
      } catch (cause) {
        if (cause instanceof CheckoutMessage) throw cause;
      }
    }
    throw new Error(
      'Zahtjev nije uspio. Provjerite konfiguraciju integracije i pokušajte ponovno.',
    );
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

class CheckoutMessage extends Error {}
