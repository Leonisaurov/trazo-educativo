import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./index.html');
for(const icon of manifest.icons){const p=path.join(root,icon.src);assert(fs.statSync(p).isFile(),p);}
const handlers={},stores=new Map();const scope='https://example.test/trazo/';
const key=x=>new URL(typeof x==='string'?x:x.url,scope).href;
const makeCache=()=>{let entries=new Map(); return {entries,addAll:async xs=>{for(const x of xs){assert(fs.existsSync(path.join(root,x)));entries.set(key(x),{ok:true,type:'basic',value:x,clone(){return this;}});}},match:async x=>entries.get(key(x)),put:async(x,y)=>entries.set(key(x),y)};};
const caches={open:async name=>{if(!stores.has(name))stores.set(name,makeCache());return stores.get(name);},keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name)};
const self={registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>{}},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>{}};
stores.set('other-app-cache',makeCache());stores.set('trazo:https://example.test/otra/:6.0.1',makeCache());stores.set('trazo:'+scope+':old',makeCache());
vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,caches,URL,Response,fetch:async()=>{throw Error('offline');}});
async function lifecycle(name){let p;handlers[name]({waitUntil:x=>p=x});await p;}
await lifecycle('install');await lifecycle('activate');
assert(stores.has('other-app-cache'));assert(stores.has('trazo:https://example.test/otra/:6.0.1'));assert(!stores.has('trazo:'+scope+':old'));
async function fetchThrough(url,mode='navigate'){let p;handlers.fetch({request:{url,method:'GET',mode},respondWith:x=>p=x});return p?await p:undefined;}
assert((await fetchThrough(scope)).ok);assert((await fetchThrough(scope+'src/glyphs.js','same-origin')).ok);
assert((await fetchThrough(scope+'?offline=1')).ok,'offline navigation falls back to cached index');
assert.equal(await fetchThrough('https://example.test/other'),undefined,'scope isolation');
console.log('PASS manifest, assets, install/activate, offline navigation, cached JavaScript, cross-scope cache isolation (mock Service Worker)');
