import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
globalThis.window=globalThis;globalThis.Trazo={};for(const [k,f] of Object.entries({I18n:'i18n',Glyphs:'glyphs',Prewriting:'prewriting',Decor:'decorations',Templates:'templates',Annotations:'annotations',Model:'model',Layout:'layout',Renderer:'renderer',PdfWriter:'pdf-writer',ZipWriter:'zip-writer'}))Object.assign(Trazo,{[k]:require(path.join(root,'src',f+'.js'))});Trazo.t=(l,k,v)=>Trazo.I18n.t(l,k,v);
const {Glyphs:G,Annotations:A,Model:M,Layout:L}=Trazo;
const styles=Object.keys(G.STYLES),chars=G.supportedChars().filter(c=>c!==' '),results=[];
for(const style of styles) {
 let warn=[];
 for(const c of chars) {
   const s=M.createDefaultState('es');Object.assign(s,{text:c,style,fontSizeMm:18});
   let d=L.buildDocument(s);
   const g=G.layoutWord(c,0,0,style,20,1,1).glyphs[0];
   assert(g&&A.validateGlyphContinuity(g).ok,style+' '+c+' continuity');
   let cells=d.pages[0].banner?.cells||[];
   if(!cells.length||cells.some(x=>x.resolved.unresolved.length||x.validation.violations.length))warn.push(c);
 }
 results.push({style,characters:chars.length,modelWarnings:warn});
 console.log(style,chars.length,'characters; model warnings',warn.join(' '));
}
for(const style of styles.filter(x=>!G.STYLES[x].forceUpper)){
 const g=G.layoutWord('r',0,0,style,20,1,1).glyphs[0], segs=g.strokes[0].segs;
 assert.equal(g.strokes.length,1);
 assert.equal(segs[0].type,'L');assert.equal(segs[1].type,'L');assert.equal(segs[2].type,'C');
 assert.ok(segs[0].p1[1]>segs[0].p0[1]);assert.ok(segs[1].p1[1]<segs[1].p0[1]);
 assert.ok(segs[2].p1[0]>segs[2].p0[0]);
 assert.ok(segs[0].p0[1]<segs[2].p0[1],'stem extends above shoulder connection');
 const points=G.sampleUniformPoints(segs,1.75);
 for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>1.1,'overlapping retrace dots');
}
fs.writeFileSync(path.join(root,'samples','informe-estilos-v8.json'),JSON.stringify({scope:'Visual-model geometry; not pedagogical certification',results},null,2));console.log('PASS r geometry and dot separation for all 6 lowercase styles');
