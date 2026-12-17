import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
globalThis.window=globalThis;globalThis.Trazo={};for(const [k,f] of Object.entries({I18n:'i18n',Glyphs:'glyphs',Prewriting:'prewriting',Decor:'decorations',Templates:'templates',Annotations:'annotations',Model:'model',Layout:'layout',Renderer:'renderer',PdfWriter:'pdf-writer'}))Trazo[k]=require(path.join(root,'src',f+'.js'));Trazo.t=(l,k,v)=>Trazo.I18n.t(l,k,v);
const {Glyphs:G,Annotations:A,Model:M,Layout:L,PdfWriter:P}=Trazo, chars=G.supportedChars().filter(c=>c!==' ');
const scale=74, glyph=c=>G.layoutWord(c,0,0,'molde',scale,1,1).glyphs[0], segs=c=>glyph(c).strokes[0].segs;
const eq=(a,b,why)=>assert(Math.abs(a-b)<1e-6,why+': '+a+' != '+b);
const point=(s,t)=>G.evalSeg(s,t);
function allPts(strokes){return strokes.flatMap(st=>st.segs.flatMap(seg=>Array.from({length:101},(_,i)=>point(seg,i/100))));}
const ext=c=>{let pts=allPts(glyph(c).strokes);return {minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minY:Math.min(...pts.map(p=>p[1])),maxY:Math.max(...pts.map(p=>p[1]))};};
for(const c of ['a','d','g','q']){
 let g=glyph(c),s=segs(c);assert.equal(g.strokes.length,1,c+' continuous');assert.equal(s[2].type,'L');eq(s[2].p0[0],s[2].p1[0],c+' straight stem return');eq(s[3].p0[0],s[3].p1[0],c+' straight downstroke');assert(s[2].p1[1]<s[2].p0[1]);assert(s[3].p1[1]>s[3].p0[1]);assert(s[2].p1[0]-ext(c).minX>25,c+' distinctly visible bowl');
 if('ad'.includes(c)){assert(s.at(-1).p1[0]-s[3].p1[0]>=8,c+' projecting foot');eq(s.at(-1).p1[1],80,c+' baseline foot');}
 else assert(ext(c).maxY>100,c+' descender');
}
assert(segs('g').at(-1).p1[0]<segs('g')[3].p1[0]);assert(segs('q').at(-1).p1[0]>segs('q')[3].p1[0]);
for(const c of ['b','p','h','m','n','r']){
 let s=segs(c);eq(s[0].p0[0],s[0].p1[0],c+' complete vertical stem');assert(s[0].p1[1]>=80);assert(s[2].p1[0]>s[0].p1[0]+12,c+' distinct bowl/arch/shoulder');
}
for(const c of ['i','j']){const g=glyph(c);assert.equal(g.strokes.length,2);assert(g.strokes[0].segs[0].p0[1]-g.strokes[1].segs[0].p1[1]>12,c+' dot separation');}
for(const c of ['a','b','c','d','e','f','h','i','k','l','m','n','o','r','s','t','u','v','w','x','z']) {const b=ext(c);assert(b.maxY>=76&&b.maxY<=83,c+' baseline '+b.maxY);}
for(const c of ['g','j','p','q','y'])assert(ext(c).maxY>=99,c+' descender');
for(const c of 'ABDEFGHIJKLMNOPQRSTUVWXYZ'){assert(ext(c).minY<=9,c+' cap');assert(ext(c).maxY>=75,c+' baseline');}
assert(ext('U').maxY>=79,'U on baseline');
for(const c of 'áéíóúüñÁÉÍÓÚÜÑ'){
 const base=c.normalize('NFD')[0], s=glyph(c).strokes;
 const baseCount=glyph(base).strokes.length-(base==='i'?1:0);
 assert(s.length>baseCount,c+' accent');const body=allPts(s.slice(0,baseCount)), mark=allPts(s.slice(baseCount));
 assert(Math.min(...body.map(p=>p[1]))-Math.max(...mark.map(p=>p[1]))>=4,c+' accent clear of base');
}
for(const st of Object.keys(G.STYLES).filter(x=>!G.STYLES[x].forceUpper)){
 for(const c of 'adgqu'){
 let g=G.layoutWord(c,0,0,st,20,1,1).glyphs[0];let s=g.strokes[0].segs;assert(s.length>=5,c+' foot/descender retained in '+st);
 }
}
for(const word of ['maria','casa','perro','gigante','quince','niño','botella']){
 let w=G.layoutWord(word,0,0,'cursiva-ligada',20,1,1);
 const pts=w.glyphs.flatMap(g=>allPts(g.strokes));
 for(const c of w.connectors)for(const p of [c.segs[0].p0,c.segs[0].p1])assert(pts.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<0.2),'connector must touch real trace');
}
let out=process.argv[2];if(out){fs.mkdirSync(out,{recursive:true});const data=[];
for(const [i,c] of chars.entries()){
 let g=glyph(c);let s=M.createDefaultState('es');Object.assign(s,{text:c,fontSizeMm:20,decorTheme:'none',showLegend:false});let d=L.buildDocument(s),b=d.pages[0].banner;
 // Native export banner for guide audit; keep true positions and no synthetic arrows.
 fs.writeFileSync(path.join(out,i+'.pdf'),P.generatePdf(d,s));
 data.push({char:c,width:g.width,strokes:g.strokes.map(st=>({segs:st.segs,dots:G.sampleUniformPoints(st.segs,4.6)})),method:g.method,bounds:ext(c),banner:{x:b.x,y:b.y,w:b.w,h:b.h,cells:b.cells.map(k=>({box:k.box,glyphX:k.glyph.x,glyphW:k.glyph.width,stage:k.stage}))}});
}
fs.writeFileSync(path.join(out,'glyphs.json'),JSON.stringify(data));}
console.log('PASS morphological invariants: visible stems/feet, bowls, shoulders, baseline/descenders, accents, connected-print contacts.');
