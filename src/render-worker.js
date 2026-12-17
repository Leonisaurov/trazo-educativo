/* Worker local: retains geometry in its own thread; sends only SVG or PDF bytes.
   No network requests or access to user storage. */
importScripts('i18n.js','glyphs.js','prewriting.js','decorations.js','templates.js','model.js','annotations.js','layout.js','renderer.js','pdf-writer.js');
let doc=null,state=null,revision=null;const recent=new Set();
self.onmessage=({data:m})=>{
  try{
    if(revision!==m.revision||!doc){
      state=m.state;revision=m.revision;recent.clear();
      doc=Trazo.Layout.buildDocument(state,{lazy:true});
    }
    if(m.type==='pdf'){
      doc.prepareAll();
      const bytes=Trazo.PdfWriter.generatePdf(doc,state);
      self.postMessage({id:m.id,bytes},[bytes.buffer]);return;
    }
    const page=doc.preparePage(m.index);
    if(!page)throw Error('Page not found');
    const svg=Trazo.Renderer.renderPageSvg(page,state,{showMargins:m.showMargins!==false});
    recent.delete(m.index);recent.add(m.index);
    if(recent.size>3){const i=recent.values().next().value;recent.delete(i);doc.releasePage(i);}
    self.postMessage({id:m.id,svg,warnings:doc.guideWarnings});
  }catch(e){self.postMessage({id:m.id,error:String(e)});}
};
