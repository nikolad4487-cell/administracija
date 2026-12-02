import {spawnSync} from 'node:child_process';
// Vercel may omit devDependencies in production; Vite and TypeScript are build tools.
for(const args of [['ci','--include=dev','--prefix','integrations/formapoint-ui','--cache','/tmp/adminova-fp-npm'],['run','build','--prefix','integrations/formapoint-ui']]){
 const result=spawnSync('npm',args,{stdio:'inherit',env:process.env});if(result.status!==0)process.exit(result.status||1);
}
import {readdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const modules='integrations/formapoint-ui/node_modules';let notices='Third-party notices for the FormaPoint UI integrated into AdmiNova.\n';
for(const entry of await readdir(modules,{withFileTypes:true})){
 if(!entry.isDirectory()||entry.name.startsWith('.'))continue;
 const roots=entry.name.startsWith('@')?(await readdir(modules+'/'+entry.name)).map(p=>modules+'/'+entry.name+'/'+p):[modules+'/'+entry.name];
 for(const root of roots){try{const p=JSON.parse(await readFile(root+'/package.json','utf8'));for(const file of ['LICENSE','LICENSE.md','LICENSE.txt','license','COPYING','OFL.txt']){try{const content=await readFile(root+'/'+file,'utf8');notices+='\n\n'+p.name+' '+p.version+'\n'+content;break;}catch{}}}catch{}}
}
await writeFile('public/formapoint-ui/THIRD_PARTY_NOTICES.txt',notices);
await copyFile('integrations/formapoint-ui/PROVENANCE.md','public/formapoint-ui/PROVENANCE.txt');
