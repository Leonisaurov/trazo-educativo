import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
globalThis.window=globalThis;globalThis.Trazo={};
for(const [k,f] of Object.entries({I18n:'i18n',Glyphs:'glyphs',Prewriting:'prewriting',Decor:'decorations',Templates:'templates',Annotations:'annotations',Model:'model',Layout:'layout',Renderer:'renderer',PdfWriter:'pdf-writer'}))Trazo[k]=require('../src/'+f+'.js');
Trazo.t=(l,k,v)=>Trazo.I18n.t(l,k,v);
const {Model:M,Layout:L,Renderer:R,PdfWriter:P,Glyphs:G,Prewriting:PW}=Trazo;
const s={...M.createDefaultState('es'),text:'Johana Quetzali'};
const d=L.buildDocument(s);assert.equal(d.pages.length,1);assert.deepEqual(d.guideWarnings,[]);
const b=d.pages[0].banner;
assert.equal(b.model.glyphs.map(g=>g.ch).join(''),'JohanaQuetzali');
for(const c of b.cells){
 assert.equal(c.previous.length,c.stage??0);
 assert.equal(c.score,0);
 if(c.stage!==null){assert.equal(c.glyph.strokes.length,1);assert.equal(c.glyph.strokes[0].originalIndex,c.stage);}
}
for(let i=1;i<b.cells.length;i++)if(b.cells[i].stage>0)assert.equal(b.cells[i-1].box.y,b.cells[i].box.y,'stages must stay together');
const svg=R.renderPageSvg(d.pages[0],s,{});assert(!svg.includes('NaN'));
assert.ok(Buffer.from(P.generatePdf(d,s)).subarray(0,5).toString()==='%PDF-');
for(const type of [...PW.MIXED_ORDER,'vertical','diagonal'])for(const preset of ['progressive','full']){
 const st=M.applyHelpPreset({...s,text:'',prewritingType:type,practiceGoal:'prewriting',prewritingRows:1},preset);
 const doc=L.buildDocument(st),row=doc.pages[0].rows.find(x=>x.kind==='prewriting'),items=row.prewriting.annotations;
 assert(items[0].startDot||items[0].closedMarker,type+' start');
 assert(items[0].endDot||items[0].closedMarker,type+' end');
 assert(items[0].arrows.length,type+' arrow');
 if(preset==='full')assert(items.every(a=>a.startDot||a.closedMarker),type+' all starts');
 else if(type!=='shapes')assert(items.slice(1).every(a=>!a.arrows.length),type+' sparse guides');
 if(doc.guideWarnings.length)console.log(type,preset,'warnings:',JSON.stringify(doc.guideWarnings));
 if(type==='zigzag'){const [a,b]=items[0].arrows;assert(a&&b&&a.y2<a.y1&&b.y2>b.y1,'zigzag direction');}
 assert(!R.renderPageSvg(doc.pages[0],st,{}).includes('NaN'));
}
console.log('PASS name, stages, PDF, all prewriting types, guide scopes and zigzag direction');
// Independent goals and exact custom rows, including on a continuation page.
let combo=M.createDefaultState('es');
combo=M.setPrewritingEnabled(combo,true);
combo.prewritingCounts={horizontal:2,wave:3,circle:1};
combo=M.setPracticeGoal(combo,'direction');
assert(combo.includePrewriting);assert.equal(combo.helpPreset,'full');assert.equal(combo.practiceGoal,'direction');assert.equal(combo.pattern,'imitation');
combo=M.setPracticeGoal(combo,'trace');assert(combo.includePrewriting);assert.equal(combo.helpPreset,'progressive');assert.equal(combo.practiceGoal,'trace');
combo.text='Johana Quetzali';combo.independentRatio=50;
const mixed=L.buildDocument(combo);const all=mixed.pages.flatMap(p=>p.rows);
assert.deepEqual(all.filter(r=>r.kind==='prewriting').map(r=>r.preType),['horizontal','horizontal','wave','wave','wave','circle']);
assert(all.some(r=>r.kind==='text'));assert(all.filter(r=>r.kind==='prewriting').every(r=>r.prewriting.paths.length));
assert(mixed.pages.some(p=>p.rows.some(r=>r.kind==='text'&&r.items?.some(i=>i.text?.includes('Johana')))));
let disabled=M.setPrewritingEnabled(combo,false);assert(!disabled.includePrewriting);assert.equal(disabled.helpPreset,'progressive');assert.equal(disabled.practiceGoal,'trace');assert.equal(L.buildDocument(disabled).pages.flatMap(p=>p.rows).filter(r=>r.kind==='prewriting').length,0);
disabled=M.setPrewritingEnabled(disabled,true);assert.deepEqual(disabled.prewritingCounts,combo.prewritingCounts);
const restored=M.migrateState(JSON.parse(JSON.stringify(combo)),'es');assert.deepEqual(restored.prewritingCounts,combo.prewritingCounts);
assert.equal(M.migrateState({practiceGoal:'prewriting',prewritingRows:3,prewritingType:'vertical'},'es').includePrewriting,true);
assert.equal(M.getPrewritingSequence({...combo,prewritingCounts:{wave:99,invalid:3}}).length,12);
assert.equal(M.getPrewritingSequence({...combo,prewritingCounts:{}}).length,0);
console.log('PASS combined goals, exact counts, saved settings, toggles, and legacy migration');

for(const method of ['trace','trace-and-write','copy','direction']){
 const selected=M.setPracticeGoal(combo,method);
 assert.equal(selected.practiceGoal,method);assert(selected.includePrewriting);assert.deepEqual(selected.prewritingCounts,combo.prewritingCounts);
 const off=M.setPrewritingEnabled(selected,false);assert.equal(off.practiceGoal,method);assert.equal(off.pattern,selected.pattern);assert.deepEqual(off.guides,selected.guides);
 const roundTrip=M.migrateState(JSON.parse(JSON.stringify(selected)),'es');assert.equal(roundTrip.practiceGoal,method);
}
assert.equal(M.setPracticeGoal(M.setPracticeGoal(combo,'direction'),'direction').helpPreset,'full');
console.log('PASS four mutually exclusive methods and independent prewriting');
// Regression: real first and continuation capacities, exact count, and page fill.
let reported=M.setPracticeGoal({...M.createDefaultState('es'),text:'Johana Quetzali'},'direction');
reported={...reported,includePrewriting:true,prewritingCounts:{wave:1,circle:1},targetPages:1};
const auto=L.buildDocument(reported,{lazy:true});
assert.equal(auto.pages.length,2);
assert.equal(auto.pages.flatMap(p=>p.rows).filter(r=>r.kind==='prewriting').length,2);
assert(auto.pages[1].rows.filter(r=>r.kind==='text').length>1);
assert(auto.pages[1].rows.every(r=>r.kind==='text'));
auto.preparePage(1);
assert(auto.pages[1].rows.every(r=>r.renderItems.some(i=>i.resolved.glyphs.some(g=>g.resolved.annotations.some(a=>a.arrows.length)))));
for(const count of [1,2,3,4,5,12,25]){
 const exact={...reported,writingRows:count,fillPage:false,targetPages:3};
 const d=L.buildDocument(exact,{lazy:true});
 assert.equal(d.pages.flatMap(p=>p.rows).filter(r=>r.kind==='text').length,count);
 assert.equal(d.pages.flatMap(p=>p.rows).filter(r=>r.kind==='prewriting').length,2);
 assert(d.pages.every(p=>p.rows.length>0));
}
for(const count of [0,1,2,3,5,12]){
 const s={...reported,prewritingCounts:{wave:count},targetPages:1};
 let d=L.buildDocument(s,{lazy:true});
 assert.equal(d.pages.flatMap(p=>p.rows).filter(r=>r.kind==='prewriting').length,count);
 for(const page of d.pages){
  const last=page.rows.at(-1);assert(last.y+last.h<=page.heightMm-page.margins.bottom-6.5+0.001);
 }
}
console.log('PASS reported two-page overflow, full continuation, directions on every row, exact counts 1–25');
// All themes and print modes use finite, safely positioned vector motifs.
for(const theme of ['stars','animals','nature','dino','ocean','rainbow','vehicles','shapes'])for(const mode of ['color','bw','inkSaver','coloring']){
 const s={...reported,decorTheme:theme,printMode:mode,decorSizeMm:18,marginLeft:4,marginTop:4,writingRows:1,fillPage:false};
 const d=L.buildDocument(s);
 const p=d.pages[0],positions=Trazo.Decor.cornerPositions(p,s);
 for(const [idx,x,y] of positions.points){assert(x>=positions.size/2&&p.widthMm-x>=positions.size/2);assert(y>=positions.size/2&&p.heightMm-y>=positions.size/2);}
 const svg=R.renderPageSvg(p,s,{});assert(!svg.includes('NaN'));
 const pdf=Buffer.from(P.generatePdf(d,s)).toString('latin1');assert(!pdf.includes('NaN'));assert(pdf.startsWith('%PDF-'));
}
console.log('PASS decoration bounds and finite SVG/PDF vectors for 8 themes × 4 modes');
// Decoration regression: every theme and mode, all motifs, and safe border area.
for(const theme of Trazo.Decor.THEMES)for(const mode of ['color','bw','inkSaver','coloring'])for(const layout of ['corners','border','wide']){
 const st={...reported,decorTheme:theme,printMode:mode,decorLayout:layout,decorWide:layout==='wide',decorMargins:layout!=='corners',decorHeader:true,decorFooter:true,decorIntensity:3,decorSizeMm:18,writingRows:2,fillPage:false};
 const doc=L.buildDocument(st);
 for(const p of doc.pages){
  const motifs=Trazo.Decor.pageMotifs(p,st);
  assert(motifs.length>=4);
  if(layout!=='corners')assert(motifs.length>4);
  for(const m of motifs){
   const r=m.size*.6;
   assert(m.x-r>=-0.001&&m.x+r<=p.widthMm+0.001&&m.y-r>=-0.001&&m.y+r<=p.heightMm+0.001,'motif within paper');
   assert(m.x+r<=p.margins.left+.001||m.x-r>=p.widthMm-p.margins.right-.001||m.y+r<=p.margins.top+.001||m.y-r>=p.heightMm-p.margins.bottom-.001,'outside writing area');
   assert(!Trazo.Decor.motifSvg(theme,m.idx,m.x,m.y,m.size,mode).includes('NaN'));
  }
  const svg=R.renderPageSvg(p,st,{});assert(!svg.includes('NaN'));
 }
 const pdf=Buffer.from(P.generatePdf(doc,st)).toString('latin1');assert(!pdf.includes('NaN'));assert(pdf.startsWith('%PDF-'));
}
const rainbow=Trazo.Decor.motifSvg('rainbow',0,10,10,12,'coloring');
assert.equal((rainbow.match(/ Z"/g)||[]).length,5,'five closed coloring bands');
assert(!rainbow.includes('stroke-width="1.4'));
console.log('PASS 10 themes × 4 modes × 3 layouts; all illustrations outside writing area and vector exports finite');
