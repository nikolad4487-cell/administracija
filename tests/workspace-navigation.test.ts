import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nativeModuleCodes} from '../src/lib/business/catalog';
import {navigationGroups,navigationModules,navigationResources,workspaceHref,groupForView} from '../src/lib/business/navigation';
test('all native modules have one main area and unreadable modules never enter navigation',()=>{
 for(const code of nativeModuleCodes)assert.equal(navigationGroups.filter(group=>(group.views as readonly string[]).includes(code)).length,1,code);
 assert.deepEqual(navigationModules([{code:'clients',name:'CRM',readable:false},{code:'access',name:'Users',readable:true},{code:'formapoint',name:'Connector'},{code:'documents',name:'Documents'}]).map(module=>module.code),['access']);
 assert.equal(groupForView('clients').id,'users');assert.equal(groupForView('inventory').id,'operations');
});
test('sidebar actions respect source read-only resources and standalone creation contracts',()=>{
 assert.equal(navigationResources({code:'clients',name:'CRM',provider:'formapoint'}).find(resource=>resource.code==='contacts')?.create,false);
 assert.equal(navigationResources({code:'orders',name:'Orders',provider:null}).find(resource=>resource.code==='orders')?.create,true);
 assert.equal(navigationResources({code:'access',name:'Users',provider:null}).some(resource=>resource.code==='source_users'),false);
 assert.equal(navigationResources({code:'access',name:'Users',provider:'formapoint'}).find(resource=>resource.code==='source_users')?.create,false);
});
test('navigation links preserve their own project and encode action/resource arguments',()=>{
 const url=new URL(workspaceHref('project-a','clients',{resource:'contacts',action:'new'}),'https://app.invalid');assert.equal(url.searchParams.get('project'),'project-a');assert.equal(url.searchParams.get('action'),'new');assert.equal(url.searchParams.get('view'),'clients');
 assert.equal(workspaceHref(undefined,'profile'),'/workspace?view=profile');assert.equal(workspaceHref('project-a','overview'),'/workspace');
 const escaped=new URL(workspaceHref('a&view=access','clients'),'https://app.invalid');assert.equal(escaped.searchParams.get('view'),'clients');assert.equal(escaped.searchParams.get('project'),'a&view=access');
});
