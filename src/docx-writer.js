/* Trazo — Generador real de documentos Microsoft Word (.docx OOXML) sin dependencias
 * Combina encabezados y metadatos editables en Word con las hojas caligráficas incrustadas en alta resolución.
 */
(function (root) {
  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function mmToTwips(mm) { return Math.round(mm * 56.692913); }
  function mmToEmu(mm) { return Math.round(mm * 36000); }

  function buildDocx(pagePngs, state, doc) {
    const ZipWriter = (root.Trazo && root.Trazo.ZipWriter) || (typeof require === 'function' ? require('./zip-writer.js') : null);
    const first = doc.pages[0] || { widthMm: 210, heightMm: 297, margins: { top: 14, bottom: 14, left: 14, right: 14 } };
    const pageW = mmToTwips(first.widthMm);
    const pageH = mmToTwips(first.heightMm);
    // A page is one faithful worksheet, never a duplicate editable header.
    // A slight inset avoids Word adding an empty overflow page.
    const mTop=mmToTwips(1),mBot=mmToTwips(1),mLeft=mmToTwips(1),mRight=mmToTwips(1);
    const factor=Math.min((first.widthMm-2)/first.widthMm,(first.heightMm-4)/first.heightMm);
    const cx=mmToEmu(first.widthMm*factor),cy=mmToEmu(first.heightMm*factor);
    const files=[],rels=[],bodyParts=[];

    // Páginas incrustadas con las hojas de caligrafía en PNG de alta resolución
    pagePngs.forEach((pngBytes, idx) => {
      const rId = `rIdImg${idx + 1}`;
      const mediaName = `page${idx + 1}.png`;
      files.push({ name: `word/media/${mediaName}`, data: pngBytes });
      rels.push(`<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${mediaName}"/>`);

      bodyParts.push(
        `<w:p><w:pPr>${idx>0?'<w:pageBreakBefore/>':''}<w:jc w:val="center"/><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:drawing>` +
        `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
        `<wp:extent cx="${cx}" cy="${cy}"/>` +
        `<wp:docPr id="${idx + 1}" name="Hoja ${idx + 1}"/>` +
        `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
        `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
        `<pic:nvPicPr><pic:cNvPr id="${idx + 1}" name="${mediaName}"/><pic:cNvPicPr/></pic:nvPicPr>` +
        `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
        `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
      );
    });

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Default Extension="png" ContentType="image/png"/>` +
      `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
      `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
      `</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
      `</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      rels.join('') +
      `</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>` +
      `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>` +
      `</w:styles>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
      `xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">` +
      `<w:body>${bodyParts.join('')}` +
      `<w:sectPr><w:pgSz w:w="${pageW}" w:h="${pageH}"/>` +
      `<w:pgMar w:top="${mTop}" w:right="${mRight}" w:bottom="${mBot}" w:left="${mLeft}" w:header="360" w:footer="360" w:gutter="0"/>` +
      `</w:sectPr></w:body></w:document>`;

    files.unshift(
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'word/_rels/document.xml.rels', data: docRels },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/document.xml', data: documentXml }
    );

    return ZipWriter.createZip(files);
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.DocxWriter = { buildDocx, mmToTwips, mmToEmu };
  if (typeof module !== 'undefined' && module.exports) module.exports = { buildDocx, mmToTwips, mmToEmu };
})(typeof window !== 'undefined' ? window : globalThis);
