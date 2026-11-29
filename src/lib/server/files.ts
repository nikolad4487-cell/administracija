import { z } from 'zod';
export const MAX_FILE_SIZE=2*1024*1024;
export class FileError extends Error {}
export function validateFile(filename: string, contentType: string, bytes: Uint8Array) {
 if(!z.string().min(1).max(200).safeParse(filename).success || /[\\/\u0000-\u001f\u007f]/.test(filename)) throw new FileError('Neispravan naziv datoteke.');
 if(bytes.length===0 || bytes.length>MAX_FILE_SIZE) throw new FileError('Datoteka mora imati između 1 bajta i 2 MiB.');
 const mime=contentType.split(';')[0].trim().toLowerCase();
 const ext=filename.split('.').at(-1)?.toLowerCase();
 const begins=(signature:number[])=>signature.every((n,i)=>bytes[i]===n);
 const allowed=(mime==='application/pdf' && ext==='pdf' && begins([37,80,68,70,45]))
 ||(mime==='image/png' && ext==='png' && begins([137,80,78,71,13,10,26,10]))
 ||(mime==='image/jpeg' && ['jpg','jpeg'].includes(ext||'') && begins([255,216,255]))
 ||(['text/plain','text/csv'].includes(mime) && ext===(mime==='text/plain'?'txt':'csv') && validText(bytes));
 if(!allowed) throw new FileError('Vrsta, nastavak ili sadržaj datoteke nisu podržani.');
 return mime;
}
function validText(bytes: Uint8Array) {
 try { const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text); } catch {return false;}
}
export async function readBoundedBody(request: Request) {
 const length=request.headers.get('content-length');
 if(length && (!/^\d+$/.test(length) || Number(length)>MAX_FILE_SIZE)) throw new FileError('Datoteka prelazi dopuštenu veličinu.');
 const reader=request.body?.getReader(); if(!reader) throw new FileError('Datoteka je prazna.');
 const chunks:Uint8Array[]=[];let size=0;
 try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_FILE_SIZE){await reader.cancel();throw new FileError('Datoteka prelazi dopuštenu veličinu.');}chunks.push(value);}}
 finally {reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
