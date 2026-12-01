import type { NextConfig } from "next";
const config: NextConfig = {
 poweredByHeader: false,
 agentRules: false,
 async headers() { return [{ source: "/:path*", headers: [
 { key: "X-Content-Type-Options", value: "nosniff" },
 { key: "X-Frame-Options", value: "DENY" },
 { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
 { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
 { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" }
 ] },{source:'/formapoint-ui/:path*',headers:[
 {key:'X-Frame-Options',value:'SAMEORIGIN'},
 {key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://heseilggogbtmqeuwlku.supabase.co; frame-src 'self' blob: https://heseilggogbtmqeuwlku.supabase.co; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'"},
 {key:'Cache-Control',value:'no-store'}
 ]}]; }
};
export default config;
