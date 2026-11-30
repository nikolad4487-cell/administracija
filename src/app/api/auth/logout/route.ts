import {NextResponse} from 'next/server';
import {sameOrigin,SESSION_COOKIE} from '@/lib/server/login-security';
export async function POST(request:Request) {
 if(!sameOrigin(request))return NextResponse.json({error:'Zahtjev nije dopušten.'},{status:403});
 const response=NextResponse.redirect(new URL('/login',request.url),303);
 response.cookies.set(SESSION_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});
 response.headers.set('Cache-Control','no-store');return response;
}
