import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url), root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
globalThis.window=globalThis;globalThis.Trazo={};
for(const [k,f] of Object.entries({I18n:'i18n',Glyphs:'glyphs',Prewriting:'prewriting',Decor:'decorations',Templates:'templates',Annotations:'annotations',Model:'model',Layout:'layout',Renderer:'renderer',PdfWriter:'pdf-writer',ZipWriter:'zip-writer'})) Object.assign(Trazo,{[k]:require(path.join(root,'src',f+'.js'))});
const {Glyphs:G,Annotations:A,Model:M,Layout:L,Renderer:R,PdfWriter:P,Prewriting:PW}=Trazo;
Trazo.t=(l,k,v)=>Trazo.I18n.t(l,k,v);
const opts={arrowPlacement:'exterior',showArrows:true,showNumbers:true,showStartDot:true,showEndDot:true,showPenLift:false};
function doc(text,override={}){
 let s=M.createDefaultState('es');Object.assign(s,{text,fontSizeMm:18},override);return [L.buildDocument(s),s];
}
const glyphs=G.supportedChars().filter(c=>c!==' ');
const report=[];
for(const c of glyphs){
 const rw=A.resolveWordAnnotations(c,5,5,'molde',20,1,1,G,()=>opts);
 const g=rw.glyphs[0];assert.ok(g,c);assert.ok(A.validateGlyphContinuity(g.glyph).ok,c);
 const [d]=doc(c);
 const cells=d.pages[0].banner?.cells||[];
 assert.ok(cells.length,c);
 const stages=cells.map(x=>({stage:x.stage,arrows:x.resolved.annotations.reduce((n,a)=>n+a.arrows.length,0),unresolved:x.resolved.unresolved,violations:x.validation.violations}));
 report.push({char:c,strokes:g.glyph.strokes.length,standaloneUnresolved:g.resolved.unresolved,standaloneViolations:rw.validation.violations,stages});
}
const pending=report.filter(x=>x.stages.some(s=>s.unresolved.length||s.violations.length));
console.log('Glyph continuity and staged models:',glyphs.length,'; staged models without geometric warnings:',glyphs.length-pending.length,'; pending:',pending.map(x=>x.char).join(' '));
const critical=['A','R','I','M','a','r','í','i','t'];
for(const c of critical){
 const entry=report.find(x=>x.char===c);assert.ok(entry.stages.every(x=>!x.unresolved.length&&!x.violations.length),c+' staged model has warnings');
}
for(const [c,n] of [['A',2],['R',3],['I',3],['M',1],['í',2],['i',2]])assert.equal(report.find(x=>x.char===c).strokes,n,c);
assert.equal(G.layoutWord('I',0,0,'molde-simple',20,1,1).glyphs[0].strokes.length,1);
assert.equal(G.layoutWord('Í',0,0,'molde-simple',20,1,1).glyphs[0].strokes.length,2);
assert.equal(G.layoutWord('i\u0301',0,0,'molde',20,1,1).glyphs[0].strokes.length,2);
const m=A.resolveWordAnnotations('M',0,0,'molde',22,1,1,G,()=>opts).glyphs[0].resolved;
assert.equal(m.strokeCount,1);assert.equal(m.movementCount,4);assert.equal(m.annotations[0].arrows.length,4);
const dirs=[[0,-1],[1,1],[1,-1],[0,1]];m.annotations[0].arrows.forEach((a,i)=>{const dx=a.x2-a.x1,dy=a.y2-a.y1;assert.ok(dx*dirs[i][0]+dy*dirs[i][1]>0);});
const [d,s]=doc('María');assert.equal(d.guideWarnings.length,0);assert.ok(d.pages[0].banner.cells.length>=5);
const guidedCounts=d.pages[0].rows.flatMap(r=>r.renderItems||[]).flatMap(i=>i.resolved.glyphs).flatMap(g=>g.resolved.annotations).filter(a=>a.arrows.length);
assert.equal(guidedCounts.length,0,'Default practice rows are clean');
const svg=R.renderPageSvg(d.pages[0],s,{});const pdf=P.generatePdf(d,s);
assert.ok(svg.startsWith('<svg'));assert.ok(Buffer.from(pdf).subarray(0,8).toString().startsWith('%PDF-'));
assert.ok(!svg.includes('NaN'));assert.ok(!Buffer.from(pdf).toString().includes('NaN'));
const s2=M.applyHelpPreset({...s,text:'María',targetPages:3},'full');const d2=L.buildDocument(s2);
assert.equal(d2.pages.length,3);for(const p of d2.pages)for(const row of p.rows)if(row.kind==='text'&&row.renderItems.length)assert.ok(row.renderItems.some(i=>i.resolved.glyphs.some(g=>g.resolved.annotations.some(a=>a.arrows.length))), 'all scope must reach every text row');
const [pre]=doc('',{practiceGoal:'prewriting',includePrewriting:true,prewritingRows:5});const rows=pre.pages[0].rows.filter(r=>r.kind==='prewriting');assert.equal(rows.length,5);
for(const row of rows){const a=row.prewriting.annotations[0];assert.ok(a.startDot||a.closedMarker);assert.ok(a.endDot||a.closedMarker);assert.ok(a.arrows.length);}
assert.equal(pre.guideWarnings.length,0);
const [long]=doc('Extraordinariamente largo y complejo');assert.ok(long.pages.length>=1);assert.ok(long.guideWarnings.some(w=>w.kind==='longModel'));
const [unsupported]=doc('María 🙂');assert.ok(unsupported.guideWarnings.some(w=>w.kind==='unsupported'));
fs.writeFileSync(path.join(root,'samples','informe-validacion-v8.json'),JSON.stringify({scope:'Geometric; not independent educational certification',glyphs:glyphs.length,stagePending:pending.map(x=>x.char),report},null,2));
console.log('PASS critical letters, continuity, accents, SVG/PDF, scopes on 3 pages, prewriting, long/unsupported text');
