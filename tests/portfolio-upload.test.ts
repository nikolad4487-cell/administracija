import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import SourceFiles from '../src/app/workspace/business/source-files';
test('FormaPoint portfolio file picker accepts arbitrary formats and keeps its size guidance',()=>{
 const html=renderToStaticMarkup(createElement(SourceFiles,{projectId:'cba6b7cd-5090-4576-9f4e-0400c388c6da',portfolio:true,onDone:()=>{}}));
 const input=html.match(/<input[^>]*type="file"[^>]*>/)?.[0];assert.ok(input);assert.ok(!/\baccept=/.test(input));assert.ok(html.includes('Nove Portfolio datoteke'));assert.ok(html.includes('50 MB'));assert.ok(!html.includes('Novi portfolio PDF'));
});
