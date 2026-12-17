import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require=createRequire(import.meta.url), root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
global.window=global;global.Trazo={};
for(const [k,f] of Object.entries({I18n:'i18n',Glyphs:'glyphs',Prewriting:'prewriting',Decor:'decorations',Templates:'templates',Annotations:'annotations',Model:'model',Layout:'layout',Renderer:'renderer',PdfWriter:'pdf-writer',ZipWriter:'zip-writer'}))Object.assign(Trazo,{[k]:require(path.join(root,'src',f+'.js'))});
Trazo.t=(l,k,v)=>Trazo.I18n.t(l,k,v);
const {Model:M,Layout:L,Renderer:R,PdfWriter:P}=Trazo;
for(const [name,changes] of [
 ['letra-r-v8',{text:'r R',fontSizeMm:20,title:'Aprendo a escribir r y R'}],
 ['maria-v8',{text:'María',fontSizeMm:18,title:'Aprendo a escribir María'}],
 ['palabras-r-v8',{text:'Rita perro',fontSizeMm:18,title:'Practico la letra r'}],
 ['movimientos-v8',{text:'',practiceGoal:'prewriting',includePrewriting:true,prewritingRows:5,title:'Practico mis trazos'}]
]){
 let s=M.createDefaultState('es');Object.assign(s,changes);let d=L.buildDocument(s);console.log(name,d.guideWarnings);
 fs.writeFileSync(path.join(root,'samples',name+'.pdf'),P.generatePdf(d,s));fs.writeFileSync(path.join(root,'samples',name+'.svg'),R.renderPageSvg(d.pages[0],s,{}));
}
