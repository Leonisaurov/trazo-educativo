// Execute the actual controller scheduling functions with a deterministic clock.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const section=source.slice(source.indexOf('  let previewTimer'),source.indexOf('  const $ ='));
const regenerate=source.slice(source.indexOf('  function regenerate()'),source.indexOf('  function computeFitZoom'));
const ctx=vm.createContext({console});
vm.runInContext(`let documentState=null,remoteWarnings=null;const renderClient=null;let currentDoc=null,currentPage=0,state={text:'a'},builds=0,svgs=0,saves=0,tab='editor',tasks=new Map(),seq=0; const document={hidden:false}; const window={matchMedia:()=>({matches:true})}; const $=()=>({dataset:{mobileTab:tab}}); const Model={syncLegacyGuideFlags(){}}; const Layout={buildDocument(s){builds++;return {pages:[{text:s.text}]}}}; const Renderer={renderPageSvg(p){svgs++;return p.text}}; function setTimeout(f,d){tasks.set(++seq,f);return seq} function clearTimeout(i){tasks.delete(i)} function scheduleSave(){saves++} function renderPreview(){ensureDocument();previewSvg(currentDoc.pages[0],0)} function flush(){for(const f of [...tasks.values()])f();tasks.clear()} ${section} ${regenerate}`,ctx);
const run=s=>vm.runInContext(s,ctx);
run(`for(let i=0;i<20;i++){state.text='a'+i;regenerate()} flush()`);assert.equal(run('builds'),0);assert.equal(run('svgs'),0);
run(`tab='preview';queuePreview(30);flush()`);assert.equal(run('builds'),1);assert.equal(run('svgs'),1);
run(`renderPreview();renderPreview()`);assert.equal(run('builds'),1);assert.equal(run('svgs'),1);
run(`mobileQuery.matches=false;for(let i=0;i<20;i++){state.text='b'+i;regenerate()} `);assert.equal(run('tasks.size'),1);run('flush()');assert.equal(run('builds'),2);assert.equal(run('svgs'),2);
run(`mobileQuery.matches=true;tab='editor';state.text='latest';regenerate();ensureDocument();flush()`);assert.equal(run('builds'),3);assert.equal(run('svgs'),2);assert.equal(run('currentDoc.pages[0].text'),'latest');
run(`tab='preview';queuePreview();document.hidden=true;cancelPreview();flush()`);assert.equal(run('builds'),3);
console.log('PASS mobile hidden: 0 builds/0 SVG; desktop burst: 1 build; cached preview; latest export; hidden cancellation');
