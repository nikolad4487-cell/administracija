'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
export default function ContactDuplicates({endpoint,email,taxId,currentId}:{endpoint:string;email:string;taxId:string;currentId?:string}){
 const query=email.trim().length>4?email.trim():taxId.trim().length>4?taxId.trim():'',project=endpoint.split('/')[4];
 const [rows,setRows]=useState<{id:string;name:string}[]>([]);
 useEffect(()=>{setRows([]);if(!query)return;const abort=new AbortController(),timer=setTimeout(()=>{fetch(endpoint+'?'+new URLSearchParams({resource:'contacts',q:query}),{signal:abort.signal}).then(async response=>{if(!response.ok)return;const body=await response.json();setRows(body.rows.filter((row:{id:string})=>row.id!==currentId).slice(0,5));}).catch(()=>{});},400);return()=>{clearTimeout(timer);abort.abort();};},[endpoint,query,currentId]);
 return rows.length?<div className="wide work-message" role="status"><strong>Mogući duplikati</strong><p>Provjerite postojeće kontakte prije spremanja.</p><ul>{rows.map(row=><li key={row.id}><Link href={'/workspace?'+new URLSearchParams({project,view:'clients',resource:'contacts',record:row.id})}>{row.name}</Link></li>)}</ul></div>:null;
}
