import type { NextConfig } from "next";
const config: NextConfig = {
 poweredByHeader: false,
 agentRules: false,
 async redirects() { return [{source:"/favicon.ico",destination:"/icon.svg",permanent:true},{source:"/formapoint-ui/:path*",destination:"/workspace",permanent:false}]; },
 async headers() { return [{ source: "/:path*", headers: [
 { key: "X-Content-Type-Options", value: "nosniff" },
 { key: "X-Frame-Options", value: "DENY" },
 { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
 { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
 { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://heseilggogbtmqeuwlku.supabase.co/storage/v1/upload/ https://heseilggogbtmqeuwlku.storage.supabase.co/storage/v1/upload/; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" }
 ] }]; }
};
export default config;

