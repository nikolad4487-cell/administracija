export class InputError extends Error{constructor(message:string,public status=400){super(message);}}
export async function boundedJson(request:Request,max=4096):Promise<unknown>{
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw new InputError('Potreban je JSON zahtjev.',415);
 const reader=request.body?.getReader();if(!reader)throw new InputError('Zahtjev je prazan.');
 const parts:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new InputError('Zahtjev je prevelik.',413);}parts.push(value);}}
 finally{reader.releaseLock();}
 const data=new Uint8Array(size);let offset=0;for(const p of parts){data.set(p,offset);offset+=p.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));}catch{throw new InputError('Neispravan JSON zahtjev.');}
}
