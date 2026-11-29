import { domainToASCII } from 'node:url';
export function normalizeHostname(value: string): string {
 if (!value || /[\s/@\\?#:%]/.test(value)) throw new Error('Neispravna domena.');
 const hostname=domainToASCII(value.toLowerCase().replace(/\.$/,''));
 if (hostname.length>253 || !hostname.includes('.') || hostname.split('.').some(label=> !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) throw new Error('Neispravna domena.');
 return hostname;
}
export function hasVerification(records: string[][], token: string) {
 return records.some(record=>record.join('')===`adminpoint-verification=${token}`);
}
