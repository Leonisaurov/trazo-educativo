import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
const dir=path.resolve('src'),messages=[];
const env=vm.createContext({console,structuredClone,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,performance,postMessage:r=>messages.push(r)});
env.self=env;env.globalThis=env;env.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),env,{filename:f}));
vm.runInContext(fs.readFileSync(path.join(dir,'render-worker.js'),'utf8'),env);
const T=env.Trazo;
for(const preset of ['progressive','full']){
 const s=T.Model.applyHelpPreset({...T.Model.createDefaultState('es'),text:'Johana Quetzali',targetPages:8},preset);
 const a=T.Layout.buildDocument(s),b=T.Layout.buildDocument(s,{lazy:true});
 assert.equal(b.preparedCount,0);assert.equal(a.pages.length,b.pages.length);
 for(const i of [a.pages.length-1,0,2,0]){
  const p=b.preparePage(i);
  assert.equal(T.Renderer.renderPageSvg(p,s,{}),T.Renderer.renderPageSvg(a.pages[i],s,{}));
  b.releasePage(i);
 }
 assert.equal(b.preparedCount,0);b.prepareAll();assert.equal(b.preparedCount,b.pages.length);
 assert.equal(Buffer.from(T.PdfWriter.generatePdf(a,s)).compare(Buffer.from(T.PdfWriter.generatePdf(b,s))),0);
}
const s={...T.Model.createDefaultState('es'),text:'Johana Quetzali',targetPages:8};
s.guides.arrows={enabled:true,scope:'firstChar'};
const a=T.Layout.buildDocument(s),b=T.Layout.buildDocument(s,{lazy:true});
assert.equal(T.Renderer.renderPageSvg(b.preparePage(3),s,{}),T.Renderer.renderPageSvg(a.pages[3],s,{}));
for(const [i,idx] of [0,3,1,5,0].entries()){
 env.onmessage({data:{id:i,type:'svg',revision:1,state:i===0?s:undefined,index:idx}});
 const r=messages.pop();assert(!r.error,r.error);assert.equal(r.svg,T.Renderer.renderPageSvg(a.pages[idx],s,{showMargins:true}));
}
env.onmessage({data:{id:12,type:'pdf',revision:1}});
const r=messages.pop();assert(!r.error,r.error);assert.equal(Buffer.from(r.bytes).compare(Buffer.from(T.PdfWriter.generatePdf(a,s))),0);
console.log('PASS lazy page parity, first-occurrence guides, worker SVG and PDF byte equality');
