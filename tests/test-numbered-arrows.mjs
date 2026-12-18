import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
globalThis.window=globalThis;globalThis.Trazo={};
for(const f of ['i18n','glyphs','prewriting','decorations','annotations','model','layout','renderer','pdf-writer'])require('../src/'+f+'.js');
const {Glyphs:G,Annotations:A,Model:M,Layout:L,Renderer:R,PdfWriter:P}=Trazo;
const base=M.createDefaultState('es');
assert.equal(base.showMovementNumbers,false);
assert.equal(M.migrateState({...base,showMovementNumbers:true},'es').showMovementNumbers,true);
const numbers=resolved=>resolved.annotations.flatMap(a=>a.movementNumbers.map(n=>Number(n.label)));
const arrowCount=resolved=>resolved.annotations.reduce((sum,a)=>sum+a.arrows.length,0);
let cases=0;
for(const style of Object.keys(G.STYLES))for(const ch of G.supportedChars().filter(c=>c!==' ')){
  const s={...base,style,text:ch,showMovementNumbers:true};
  const d=L.buildDocument(s);
  const cells=d.pages[0].banner?.cells||[];
  assert.ok(cells.length,style+' '+ch);
  assert.deepEqual(d.guideWarnings,[],style+' '+ch);
  assert.ok(cells.every(c=>c.validation.ok),style+' '+ch);
  const seq=cells.flatMap(c=>numbers(c.resolved));
  const ar=cells.reduce((sum,c)=>sum+arrowCount(c.resolved),0);
  assert.equal(seq.length,ar,style+' '+ch+' missing badge');
  assert.deepEqual(seq,Array.from({length:ar},(_,i)=>i+1),style+' '+ch+' not sequential');
  assert.equal(ar,A.countArrowMovements(G.layoutWord(ch,0,0,style,18,1,1).glyphs[0]),style+' '+ch+' missing direction');
  cases++;
}
for(const [ch,stages,expected] of [['R',3,[1,2,3,4]],['M',1,[1,2,3,4]],['A',2,[1,2,3]],['I',3,[1,2,3]]]){
  const s={...base,text:ch,showMovementNumbers:true};
  const d=L.buildDocument(s),cells=d.pages[0].banner.cells;
  assert.equal(cells.length,stages);
  assert.deepEqual(cells.flatMap(c=>numbers(c.resolved)),expected);
  const rw=A.resolveWordAnnotations(ch,0,0,'molde',18,1,1,G,()=>({showArrows:true,showStartDot:true,showEndDot:true,showMovementNumbers:true,showNumbers:true,arrowPlacement:'exterior'}));
  assert.equal(rw.unresolvedCount,0,ch);
  assert.ok(rw.validation.ok,ch);
  assert.deepEqual(numbers(rw.glyphs[0].resolved),expected);
  assert.ok(rw.glyphs[0].resolved.annotations.every(a=>a.number===null),'do not duplicate stroke labels');
}
for(const [ch,pointOrder] of [['i','2'],['j','3']]){
  const s={...base,text:ch,showMovementNumbers:true};
  const d=L.buildDocument(s),cells=d.pages[0].banner.cells;
  assert.deepEqual(d.guideWarnings,[],ch+' point number geometry');
  const points=cells.flatMap(c=>c.resolved.annotations.flatMap(a=>a.pointNumbers||[]));
  assert.equal(points.length,1,ch+' needs one numbered independent point');
  assert.equal(points[0].label,pointOrder,ch+' point follows the stem movement sequence');
  const svg=R.renderPageSvg(d.pages[0],s,{}),pdf=Buffer.from(P.generatePdf(d,s));
  assert.equal((svg.match(/class="arrow-number/g)||[]).length,ch==='i'?2:3,ch+' SVG includes point sequence number');
  assert.ok(pdf.subarray(0,5).toString()==='%PDF-'&&!pdf.toString().includes('NaN'),ch+' PDF includes point sequence safely');
}
for(const text of ['Mamá','Rosa','María','R M A I']){
  const s=M.applyHelpPreset({...base,text,showMovementNumbers:true},'minimal');
  const d=L.buildDocument(s);assert.deepEqual(d.guideWarnings,[],text);
  const items=d.pages[0].rows.filter(r=>r.kind==='text').flatMap(r=>r.renderItems);
  assert.ok(items[0].resolved.glyphs.some(g=>numbers(g.resolved).length));
  if(text.includes(' '))assert.ok(items[0].resolved.glyphs.slice(1).every(g=>numbers(g.resolved).length===0),'scope leaked into another word');
  assert.ok(items.slice(1).every(i=>i.resolved.glyphs.every(g=>numbers(g.resolved).length===0)));
}
const noArrows=M.applyHelpPreset({...base,text:'R',showMovementNumbers:true},'none');
const d=L.buildDocument(noArrows);
assert.ok(d.pages.flatMap(p=>p.rows).flatMap(r=>r.renderItems||[]).every(i=>i.resolved.glyphs.every(g=>numbers(g.resolved).length===0)));
for(const mode of ['color','bw','inkSaver','coloring']){
  const s={...base,text:'R',printMode:mode,showMovementNumbers:true};
  const d=L.buildDocument(s),svg=R.renderPageSvg(d.pages[0],s,{}),pdf=Buffer.from(P.generatePdf(d,s));
  assert.equal((svg.match(/class="arrow-number"/g)||[]).length,4);
  assert.ok(pdf.subarray(0,5).toString()==='%PDF-');
  assert.ok(!svg.includes('NaN')&&!pdf.toString().includes('NaN'));
}
const css=fs.readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');
const menu=css.match(/\.download-dropdown\s*\{([^}]+)\}/)[1];
assert.match(menu,/color:\s*var\(--text\)/);
const theme=selector=>Object.fromEntries([...css.match(selector)[1].matchAll(/--([\w-]+):\s*(#[\da-fA-F]{6})/g)].map(m=>[m[1],m[2]]));
const light=theme(/:root\s*\{([^}]+)\}/),dark={...light,...theme(/\[data-theme="dark"\]\s*\{([^}]+)\}/)};
const lum=hex=>hex.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const t of [light,dark]){
  for(const bg of ['surface','surface-alt','accent-soft'])assert.ok(ratio(t.text,t[bg])>=4.5,'menu main text contrast');
  for(const bg of ['surface','surface-alt','accent-soft'])assert.ok(ratio(t.muted,t[bg])>=4.5,'menu secondary text contrast');
  assert.ok(ratio(t['accent-on'],t.accent)>=4.5,'primary action contrast');
}
console.log('PASS '+cases+' numbered glyph/style combinations; critical letters, order, scope, palette contrast, SVG and PDF');
