import {X509Certificate} from 'node:crypto';
// Remote database connections must verify TLS, regardless of URI sslmode overrides.
// Local disposable test servers can run without certificates.
export function databaseTls(url, ca=process.env.DATABASE_SSL_CA) {
 const host=new URL(url).hostname;
 if(['localhost','127.0.0.1','[::1]'].includes(host))return false;
 if(!ca)return {rejectUnauthorized:true};
 const pem=ca.replaceAll('\\n','\n').trim();
 const certificate=new X509Certificate(pem);
 if(!certificate.ca)throw new Error('database_ca_required');
 return {rejectUnauthorized:true,ca:pem};
}
