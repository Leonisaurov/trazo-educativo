/* Trazo — Orquestación de exportaciones: PDF, PNG (150-1200 DPI + ZIP), SVG, DOCX, JPEG, WebP y JSON */
(function (root) {
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function safeFilename(title, fallback) {
    const base = (title || fallback || 'trazo-hoja')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return base || 'trazo-hoja';
  }

  function svgToRasterBlob(svgStr, widthMm, heightMm, dpi, format, transparentBg) {
    return new Promise((resolve, reject) => {
      const pxW = Math.round((widthMm / 25.4) * dpi);
      const pxH = Math.round((heightMm / 25.4) * dpi);
      // Límite de seguridad para evitar desbordar memoria en dispositivos móviles
      const maxDim = 9600;
      const scaleFix = Math.max(pxW, pxH) > maxDim ? maxDim / Math.max(pxW, pxH) : 1;
      const W = Math.max(100, Math.round(pxW * scaleFix));
      const H = Math.max(100, Math.round(pxH * scaleFix));

      const img = new Image();
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = W;
          canvas.height = H;
          const ctx = canvas.getContext('2d');
          if (!transparentBg || format !== 'image/png') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, W, H);
          }
          ctx.drawImage(img, 0, 0, W, H);
          URL.revokeObjectURL(url);
          canvas.toBlob((blob) => {
            canvas.width=0;canvas.height=0;
            if (blob) resolve(blob);
            else reject(new Error('Rasterization failed'));
          }, format || 'image/png', 0.94);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  async function generatePdfBytes(doc, state) {
    let bytes;
    if(state.customFontFamily){
      const imgs=[];
      for(const p of doc.pages){
        doc.preparePage?.(p.pageNumber-1);
        const svg=root.Trazo.Renderer.renderPageSvg(p,state,{showMargins:false});
        const blob=await svgToRasterBlob(svg,p.widthMm,p.heightMm,300,'image/jpeg',false);
        doc.releasePage?.(p.pageNumber-1);
        imgs.push({data:new Uint8Array(await blob.arrayBuffer()),w:Math.round(p.widthMm/25.4*300),h:Math.round(p.heightMm/25.4*300),widthMm:p.widthMm,heightMm:p.heightMm});
      }
      bytes=root.Trazo.PdfWriter.generateImagePdf(imgs);
    }else{
      const client=root.Trazo.RenderClient?.createRenderClient();
      try{if(!client)throw Error('Worker unavailable');bytes=(await client.request('pdf',state,0,0)).bytes;}
      catch(_){doc.prepareAll?.();bytes=root.Trazo.PdfWriter.generatePdf(doc,state);}
      finally{client?.dispose();}
    }
    return bytes;
  }

  async function exportPdf(doc, state) {
    const bytes=await generatePdfBytes(doc,state);
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `${safeFilename(state.title)}.pdf`);
  }

  function parseStudentNames(raw) {
    const names=String(raw||'').split(/\r?\n/).map(n=>n.normalize('NFC').trim().replace(/\s+/g,' ')).filter(Boolean);
    if(names.length<1||names.length>50) throw new Error('batchCountError');
    if(names.some(n=>Array.from(n).length>80))throw new Error('batchLengthError');
    return names;
  }

  function studentState(base,name) {
    const copy=JSON.parse(JSON.stringify(base));
    const goal=copy.practiceGoal;
    const pattern=goal==='copy'?'independent':goal==='trace'?'horizontal':goal==='direction'?'imitation':'autonomy';
    return {...copy,text:name,studentName:name,title:copy.lang==='en'?'Learning to write my name':'Aprendo a escribir mi nombre',
      pattern,projectId:null,extraPages:[],pageOverrides:{},rowOverrides:{removed:[],extraBlanks:0},maxPages:0};
  }

  async function buildStudentZip(base,names,onProgress=()=>{},cancelled=()=>false) {
    names=parseStudentNames(names.join('\n'));
    const entries=[],warnings=[];
    let totalBytes=0;
    const T=root.Trazo;
    const supported=new Set(T.Glyphs.supportedChars());
    if(!base.customFontFamily&&names.some(name=>Array.from(name).some(c=>c!==' '&&!supported.has(c)&&!supported.has(c.toUpperCase()))))
      throw new Error('batchUnsupportedError');
    for(let i=0;i<names.length;i++){
      if(cancelled())throw new Error('batchCancelled');
      onProgress(i,names.length);
      // Keep the browser responsive and permit cancellation between worksheets.
      await new Promise(resolve=>setTimeout(resolve,0));
      const name=names[i],state=studentState(base,name);
      const doc=T.Layout.buildDocument(state,{lazy:true});
      if(doc.guideWarnings.some(w=>w.kind==='exactCoverage'||w.kind==='unsupported'))throw new Error('batchCoverageError');
      // Prepare one worksheet at a time; inspect the real geometry before PDF generation.
      doc.prepareAll?.();
      if(doc.guideWarnings.length)warnings.push(i+1);
      const data=state.customFontFamily?await generatePdfBytes(doc,state):T.PdfWriter.generatePdf(doc,state);
      totalBytes+=data.byteLength;
      if(totalBytes>80*1024*1024)throw new Error('batchSizeError');
      entries.push({name:`${String(i+1).padStart(2,'0')}-${safeFilename(name).slice(0,100)}.pdf`,data});
    }
    if(cancelled())throw new Error('batchCancelled');
    onProgress(names.length,names.length);
    return {bytes:T.ZipWriter.createZip(entries),count:names.length,warnings};
  }

  async function exportStudentZip(base,names,onProgress,cancelled) {
    const result=await buildStudentZip(base,names,onProgress,cancelled);
    downloadBlob(new Blob([result.bytes],{type:'application/zip'}),base.lang==='en'?'student-worksheets.zip':'hojas-por-alumno.zip');
    return result;
  }

  async function exportSvg(doc, state, pageIndex) {
    const p = doc.preparePage?.(pageIndex||0)||doc.pages[pageIndex || 0];
    if (!p) return;
    const svg = root.Trazo.Renderer.renderPageSvg(p, state, { showMargins: false });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${safeFilename(state.title)}-p${p.pageNumber}.svg`);
  }

  async function exportRaster(doc, state, opts) {
    const dpi = Number(opts.dpi) || 300;
    const format = opts.format || 'image/png';
    const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
    const transparent = Boolean(opts.transparentBg) && ext === 'png';
    const allPages = Boolean(opts.allPages) && doc.pages.length > 1;
    const base = safeFilename(state.title);

    if (!allPages) {
      const p = doc.preparePage?.(opts.pageIndex||0)||doc.pages[opts.pageIndex || 0];
      const svg = root.Trazo.Renderer.renderPageSvg(p, state, { showMargins: false, transparentBg: transparent });
      const blob = await svgToRasterBlob(svg, p.widthMm, p.heightMm, dpi, format, transparent);
      downloadBlob(blob, `${base}-p${p.pageNumber}-${dpi}dpi.${ext}`);
      return;
    }

    const zipEntries = [];
    for (const p of doc.pages) {
      doc.preparePage?.(p.pageNumber-1);
      const svg = root.Trazo.Renderer.renderPageSvg(p, state, { showMargins: false, transparentBg: transparent });
      const blob = await svgToRasterBlob(svg, p.widthMm, p.heightMm, dpi, format, transparent);
      const buf = new Uint8Array(await blob.arrayBuffer());
      doc.releasePage?.(p.pageNumber-1);
      zipEntries.push({ name: `${base}-p${p.pageNumber}-${dpi}dpi.${ext}`, data: buf });
    }
    const zipBytes = root.Trazo.ZipWriter.createZip(zipEntries);
    downloadBlob(new Blob([zipBytes], { type: 'application/zip' }), `${base}-${ext}-${dpi}dpi.zip`);
  }

  async function exportDocx(doc, state) {
    const pngs = [];
    const dpi = 300;
    for (const p of doc.pages) {
      doc.preparePage?.(p.pageNumber-1);
      const svg = root.Trazo.Renderer.renderPageSvg(p, state, { showMargins: false });
      const blob = await svgToRasterBlob(svg, p.widthMm, p.heightMm, dpi, 'image/png', false);
      pngs.push(new Uint8Array(await blob.arrayBuffer()));doc.releasePage?.(p.pageNumber-1);
    }
    const bytes = root.Trazo.DocxWriter.buildDocx(pngs, state, doc);
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `${safeFilename(state.title)}.docx`);
  }

  function exportProjectJson(state) {
    const payload = JSON.stringify({ app: 'Trazo', version: 1, exportedAt: new Date().toISOString(), state }, null, 2);
    downloadBlob(new Blob([payload], { type: 'application/json' }), `${safeFilename(state.title)}.trazo.json`);
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.Exporters = { downloadBlob, safeFilename, svgToRasterBlob, exportPdf, exportSvg, exportRaster, exportDocx, exportProjectJson, parseStudentNames, studentState, buildStudentZip, exportStudentZip };
})(typeof window !== 'undefined' ? window : globalThis);
