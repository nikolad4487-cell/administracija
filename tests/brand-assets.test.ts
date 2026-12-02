import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brandSvg} from '../src/lib/business/brand-assets';
test('exported brand SVG uses bounded dimensions and escapes names without executable markup',()=>{
 const svg=brandSvg({name:'<script>alert("test")</script>',square:false,transparent:false,formapoint:false,primary:'" onload="alert(1)',secondary:'#112233'});
 assert.ok(svg.includes('width="1800" height="560"'));assert.ok(svg.includes('&lt;script&gt;'));assert.equal(svg.includes('<script>'),false);assert.equal(svg.includes('onload='),false);assert.ok(svg.includes('#3159ee'));assert.ok(svg.includes('#112233'));
});
test('FormaPoint exports retain the original mark and support transparent profile assets',()=>{
 const square=brandSvg({name:'FormaPoint',square:true,transparent:true,formapoint:true}),full=brandSvg({name:'FormaPoint',square:false,transparent:false,formapoint:true});
 assert.ok(square.includes('width="1024" height="1024"'));assert.equal((square.match(/<path /g)||[]).length,5);assert.equal(square.includes('<rect width="100%"'),false);assert.ok(full.includes('<rect width="100%"'));assert.ok(full.includes('FormaPoint'));
});
