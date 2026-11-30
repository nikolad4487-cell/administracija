export type Probe = () => Promise<void>;
// Only fixed categories leave this function; never expose exception messages or SQL URLs.
export function databaseFailure(error:unknown) {
 const code=typeof error==='object'&&error!==null&&'code' in error?String(error.code):'';
 if(['28P01','28000'].includes(code))return 'authentication_failed';
 if(['SELF_SIGNED_CERT_IN_CHAIN','DEPTH_ZERO_SELF_SIGNED_CERT','UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY'].includes(code))return 'tls_ca_untrusted';
 if(code==='CERT_HAS_EXPIRED')return 'tls_certificate_expired';
 if(code==='ERR_TLS_CERT_ALTNAME_INVALID')return 'tls_hostname_mismatch';
 if(['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ETIMEDOUT','CONNECT_TIMEOUT','ECONNRESET','CONNECTION_CLOSED'].includes(code))return 'connection_failed';
 if(['42P01','3F000'].includes(code))return 'schema_missing';
 if(code==='RUNTIME_ROLE_DENIED')return 'runtime_role_denied';
 if(code==='DOMAIN_HOST_INVALID')return 'request_domain_invalid';
 if(code==='DOMAIN_CONFIGURATION_INVALID')return 'central_domains_invalid';
 if(code==='42501')return 'permission_denied';
 if(code==='3D000')return 'database_missing';
 return 'database_unavailable';
}
export async function readiness(probe?: Probe) {
 if (!probe) return { status: "not_configured", database: "not_configured" } as const;
 try { await probe(); return { status: "ready", database: "connected" } as const; }
 catch(error) { return { status: "unavailable", database: "unavailable", reason:databaseFailure(error) } as const; }
}
