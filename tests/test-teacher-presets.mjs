import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
globalThis.window=globalThis;globalThis.Trazo={};
for(const f of ['i18n','glyphs','prewriting','decorations','annotations','model','layout','templates','renderer','pdf-writer']) require('../src/'+f+'.js');
const {Model:M,Layout:L,Templates:T,Glyphs:G,Annotations:A,Decor,Renderer:R,PdfWriter:P}=Trazo;
const rows=doc=>doc.pages.flatMap(p=>p.rows);
let count=0;
for(const lang of ['es','en'])for(const t of T){
  const previous=M.setPracticeGoal(M.createDefaultState(lang),'copy');
  const state=M.applyTemplate(previous,t,lang),doc=L.buildDocument(state);
  assert.equal(state.practiceGoal,t.practiceGoal,t.id);
  assert.equal(state.helpPreset,t.helpPreset,t.id);
  assert.equal(state.traceMode,'dots',t.id);
  assert.deepEqual(doc.guideWarnings,[],lang+' '+t.id);
  if(['name','abc-upper','abc-lower','sentences'].includes(t.id))assert.equal(doc.pages.length,1,lang+' '+t.id+' compact default');
  if(t.textEs){
    const trace=rows(doc).filter(r=>r.kind==='text').flatMap(r=>r.items).filter(i=>i.mode==='dots');
    assert(trace.length,lang+' '+t.id+' missing dotted practice');
    const actual=trace.map(i=>i.text).join(' ');
    for(const token of state.text.split(/\s+/).filter(Boolean))assert(actual.includes(token),lang+' '+t.id+' missing '+token);
  }
  for(const p of doc.pages){
    const last=p.rows.at(-1);
    assert(last.y+last.h<=p.heightMm-p.margins.bottom-6.5+.001,t.id+' overflow');
  }
  count++;
}
const alphabet=T.find(t=>t.id==='abc-upper');
let state=M.applyTemplate(M.createDefaultState('es'),alphabet,'es');
assert(rows(L.buildDocument(state)).some(r=>r.kind==='blank'));
state={...state,independentRatio:80,pattern:'vertical',traceMode:'dots'};
const all=rows(L.buildDocument(state,{lazy:true})).flatMap(r=>r.items||[]).map(i=>i.text);
for(const c of state.text.split(' '))assert(all.includes(c),'Independent practice dropped '+c);
const d=M.applyTemplate(M.createDefaultState('es'),T.find(t=>t.id==='digits'),'es');
const digits=rows(L.buildDocument({...d,fontSizeMm:17,decorLayout:'wide'},{lazy:true})).filter(r=>r.isModelRow);
assert(digits.every(r=>r.items[0].text.split(' ').length>=2),'orphan digit');
assert.equal(digits.map(r=>r.items[0].text).join(' '),d.text);
const name=L.buildDocument({...M.createDefaultState('es'),pattern:'decomposition',text:'María Fernanda'},{lazy:true});
assert(rows(name).some(r=>r.items?.some(i=>i.text.includes('Fernanda'))),'decomposition must not drop surname');
const guide=M.applyHelpPreset({...M.createDefaultState('es'),text:'Sol luna',fontSizeMm:17},'minimal');
const doc=L.buildDocument(guide);
const glyphs=doc.pages[0].rows.find(r=>r.kind==='text').renderItems[0].resolved.glyphs;
assert(glyphs.slice(0,3).some(g=>g.resolved.annotations.some(a=>a.arrows.length)));
assert(glyphs.slice(3).every(g=>g.resolved.annotations.every(a=>!a.arrows.length&&!a.startDot&&!a.closedMarker)),'first word guidance leaked into later words');
for(const dir of ['portrait','landscape'])for(const theme of Decor.THEMES){
  const s={...M.createDefaultState('es'),text:'Ana',printMode:'coloring',decorTheme:theme,decorLayout:'coloring',decorSizeMm:26,decorHeader:true,decorFooter:true,decorRowEnd:false,orientation:dir};
  const doc=L.buildDocument(s);
  for(const p of doc.pages){
    const motifs=Decor.pageMotifs(p,s);
    assert.equal(motifs.length,3);
    for(const m of motifs){
      const radius=m.size*.6;
      assert(m.size>=20,theme+' decoration too small');
      assert(m.y-radius>=0&&m.y+radius<=p.heightMm);
      assert(m.x-radius>=0&&m.x+radius<=p.widthMm);
      assert(m.y+radius<=p.margins.top||m.y-radius>=p.heightMm-p.margins.bottom);
    }
    assert(!R.renderPageSvg(p,s,{}).includes('NaN'));
  }
  assert(Buffer.from(P.generatePdf(doc,s)).subarray(0,5).toString()==='%PDF-');
}
console.log('PASS '+count+' bilingual presets, text coverage at 80% independence, orphan groups, multiword decomposition, first-word-only guidance, large coloring motifs and vector exports');
