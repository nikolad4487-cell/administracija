// Remote database connections must verify TLS, regardless of URI sslmode overrides.
// Local disposable test servers can run without certificates.
export function databaseTls(url) {
 const host=new URL(url).hostname;
 return ['localhost','127.0.0.1','[::1]'].includes(host) ? false : {rejectUnauthorized:true};
}
