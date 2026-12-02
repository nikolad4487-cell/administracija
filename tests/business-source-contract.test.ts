import {test} from 'node:test';import assert from 'node:assert/strict';
import {resources} from '../src/lib/business/catalog';import {businessActions} from '../src/lib/business/actions';import {formapointResource,sourceAliases} from '../src/lib/business/formapoint-contracts';import schema from './support/formapoint-schema-contract.json';
test('native FormaPoint contracts use actual columns from the original migrated PostgreSQL schema',()=>{
 for(const resource of resources.filter(r=>r.source&&!r.source.startsWith('@')).map(formapointResource)){
  const columns=schema.tables[resource.source! as keyof typeof schema.tables];assert.ok(columns,resource.source);
  for(const field of new Set([...resource.fields.map(f=>f.key),...(resource.readFields||[]).map(f=>f.key),...resource.columns]))assert.ok(columns.includes(sourceAliases[resource.code]?.[field]||field),resource.code+': '+field);
 }
});
test('native workflow parameter names match the original source RPC declarations',()=>{
 for(const action of businessActions.filter(a=>a.source?.kind==='rpc')){
  const args=schema.functions[action.source!.name as keyof typeof schema.functions];if(!action.fields.length)continue;assert.ok(args,action.code);
  for(const field of action.fields)assert.ok(args.includes(field.key),action.code+': '+field.key);
 }
});
