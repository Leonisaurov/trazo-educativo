/* Trazo — Generador PDF 1.4 vectorial v2
 * Consume exactamente las mismas coordenadas resueltas de Annotations y Layout
 * que el renderizador SVG para garantizar correspondencia 1:1 entre vista previa y PDF.
 */
(function (root) {
  const MM_TO_PT = 72 / 25.4;

  function getDeps() {
    const T = root.Trazo || {};
    return {
      Glyphs: T.Glyphs,
      Prewriting: T.Prewriting,
      Renderer: T.Renderer,
      Decor: T.Decor,
      Annotations: T.Annotations,
      t: T.t || ((lang, k) => k)
    };
  }

  function hexToRgb(hex) {
    if (!hex || hex === 'none' || hex === 'transparent') return null;
    const h = hex.replace('#', '');
    if (h.length === 3) return [parseInt(h[0] + h[0], 16) / 255, parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255];
    if (h.length !== 6) return [0.2, 0.2, 0.2];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function n(v) { return (Math.round(v * 1000) / 1000).toString(); }

  function escapePdfText(str) {
    let out = '';
    const s = String(str == null ? '' : str);
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code === 0x28 || code === 0x29 || code === 0x5C) out += '\\' + s[i];
      else if (code >= 0x20 && code <= 0x7E) out += s[i];
      else if (code >= 0xA0 && code <= 0xFF) out += '\\' + code.toString(8).padStart(3, '0');
      else if (s[i] === '·') out += '\\267';
      else if (s[i] === '—' || s[i] === '–') out += '-';
      else if (s[i] === '×') out += '\\327';
      else out += ' ';
    }
    return out;
  }

  function generatePdf(doc, state) {
    const { Glyphs, Prewriting, Renderer, Decor, Annotations, t } = getDeps();
    const colors = Renderer.effectiveColors(state);
    const lang = state.lang || 'es';
    const guides = state.guides || {};

    function buildPageStream(page) {
      const H = page.heightMm, W = page.widthMm;
      const px = (x) => n(x * MM_TO_PT);
      const py = (y) => n((H - y) * MM_TO_PT);
      const ps = (s) => n(s * MM_TO_PT);
      const cmds = [];
      const gsUsed = new Set();

      function setOp(op) {
        const key = Math.max(0.1, Math.min(1, Math.round((op || 1) * 20) / 20));
        const pct = key >= 0.99 ? 100 : Math.round(key * 100);
        cmds.push(`/GS${pct} gs`);
        gsUsed.add(pct);
      }
      function strokeRgb(hex) {
        const c = hexToRgb(hex);
        if (!c) return false;
        cmds.push(`${n(c[0])} ${n(c[1])} ${n(c[2])} RG`);
        return true;
      }
      function fillRgb(hex) {
        const c = hexToRgb(hex);
        if (!c) return false;
        cmds.push(`${n(c[0])} ${n(c[1])} ${n(c[2])} rg`);
        return true;
      }
      function drawLine(x1, y1, x2, y2, hex, widthMm, dashArr, op) {
        if (!strokeRgb(hex)) return;
        setOp(op ?? 1);
        cmds.push(`${ps(widthMm)} w 1 J 1 j`);
        cmds.push(dashArr && dashArr.length ? `[${dashArr.map((d) => ps(d)).join(' ')}] 0 d` : '[] 0 d');
        cmds.push(`${px(x1)} ${py(y1)} m ${px(x2)} ${py(y2)} l S`);
      }
      function drawCircle(cx, cy, rMm, fillHex, strokeHex, strokeWMm, op) {
        const k = 0.55228475 * rMm;
        setOp(op ?? 1);
        cmds.push(`${px(cx + rMm)} ${py(cy)} m`);
        cmds.push(`${px(cx + rMm)} ${py(cy - k)} ${px(cx + k)} ${py(cy - rMm)} ${px(cx)} ${py(cy - rMm)} c`);
        cmds.push(`${px(cx - k)} ${py(cy - rMm)} ${px(cx - rMm)} ${py(cy - k)} ${px(cx - rMm)} ${py(cy)} c`);
        cmds.push(`${px(cx - rMm)} ${py(cy + k)} ${px(cx - k)} ${py(cy + rMm)} ${px(cx)} ${py(cy + rMm)} c`);
        cmds.push(`${px(cx + k)} ${py(cy + rMm)} ${px(cx + rMm)} ${py(cy + k)} ${px(cx + rMm)} ${py(cy)} c`);
        const hasFill = fillHex && fillRgb(fillHex);
        const hasStroke = strokeHex && strokeRgb(strokeHex);
        if (hasFill && hasStroke) cmds.push(`${ps(strokeWMm || 0.22)} w [] 0 d B`);
        else if (hasFill) cmds.push('f');
        else if (hasStroke) cmds.push(`${ps(strokeWMm || 0.22)} w [] 0 d S`);
        else cmds.push('n');
      }
      function drawRect(x, y, w, h, fillHex, strokeHex, strokeWMm, dashArr, op) {
        setOp(op ?? 1);
        const hasFill = fillHex && fillRgb(fillHex);
        const hasStroke = strokeHex && strokeRgb(strokeHex);
        if (hasStroke) {
          cmds.push(`${ps(strokeWMm || 0.25)} w`);
          cmds.push(dashArr ? `[${dashArr.map((d) => ps(d)).join(' ')}] 0 d` : '[] 0 d');
        }
        cmds.push(`${px(x)} ${py(y + h)} ${ps(w)} ${ps(h)} re`);
        if (hasFill && hasStroke) cmds.push('B');
        else if (hasFill) cmds.push('f');
        else if (hasStroke) cmds.push('S');
        else cmds.push('n');
      }
      function drawSegs(segs, hex, widthMm, dashArr, op) {
        if (!segs || !segs.length || !strokeRgb(hex)) return;
        setOp(op ?? 1);
        cmds.push(`${ps(widthMm)} w 1 J 1 j`);
        cmds.push(dashArr && dashArr.length ? `[${dashArr.map((d) => ps(d)).join(' ')}] 0 d` : '[] 0 d');
        cmds.push(`${px(segs[0].p0[0])} ${py(segs[0].p0[1])} m`);
        for (const s of segs) {
          if (s.type === 'L') cmds.push(`${px(s.p1[0])} ${py(s.p1[1])} l`);
          else if (s.type === 'Q') {
            const c1x = s.p0[0] + (2 / 3) * (s.pc[0] - s.p0[0]);
            const c1y = s.p0[1] + (2 / 3) * (s.pc[1] - s.p0[1]);
            const c2x = s.p1[0] + (2 / 3) * (s.pc[0] - s.p1[0]);
            const c2y = s.p1[1] + (2 / 3) * (s.pc[1] - s.p1[1]);
            cmds.push(`${px(c1x)} ${py(c1y)} ${px(c2x)} ${py(c2y)} ${px(s.p1[0])} ${py(s.p1[1])} c`);
          } else {
            cmds.push(`${px(s.c1[0])} ${py(s.c1[1])} ${px(s.c2[0])} ${py(s.c2[1])} ${px(s.p1[0])} ${py(s.p1[1])} c`);
          }
        }
        cmds.push('S');
      }
      function drawText(text, x, y, sizeMm, hex, bold, align, op) {
        if (!text) return;
        setOp(op ?? 1);
        fillRgb(hex);
        const fontKey = bold ? '/F2' : '/F1';
        const ptSize = sizeMm * MM_TO_PT;
        const approxW = String(text).length * sizeMm * (bold ? 0.54 : 0.50);
        let tx = x;
        if (align === 'center') tx = x - approxW / 2;
        else if (align === 'right') tx = x - approxW;
        cmds.push(`BT ${fontKey} ${n(ptSize)} Tf ${px(tx)} ${py(y)} Td (${escapePdfText(text)}) Tj ET`);
      }
      function drawStar(cx, cy, rMm, fillHex, strokeHex, swMm, op) {
        setOp(op ?? 1);
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const ang = (i * Math.PI) / 5 - Math.PI / 2;
          const rad = i % 2 === 0 ? rMm : rMm * 0.42;
          pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
        }
        cmds.push(`${px(pts[0][0])} ${py(pts[0][1])} m`);
        for (let i = 1; i < pts.length; i++) cmds.push(`${px(pts[i][0])} ${py(pts[i][1])} l`);
        cmds.push('h');
        const hasFill = fillHex && fillRgb(fillHex);
        const hasStroke = strokeHex && strokeRgb(strokeHex);
        if (hasFill && hasStroke) cmds.push(`${ps(swMm)} w [] 0 d B`);
        else if (hasFill) cmds.push('f');
        else if (hasStroke) cmds.push(`${ps(swMm)} w [] 0 d S`);
      }
      // Render the original, shared decorative primitives as PDF vectors.
      // The motif source is internal and consists solely of these SVG shapes.
      function drawMotif(idx,cx,cy,size){
        const svg=Decor.motifSvg(state.decorTheme,idx,cx,cy,size,state.printMode);
        if(!svg)return;
        const sc=size/20,opacity=Decor.paletteForMode(state.printMode).opacity;
        for(const match of svg.matchAll(/<(path|polygon|circle|ellipse|rect|line)\b([^>]*?)\/>/g)){
          const kind=match[1],a=Object.fromEntries([...match[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
          const v=k=>Number(a[k]||0);
          const rot=(a.transform||'').match(/rotate\(([-.\d]+)(?:[ ,]+([-.\d]+)[ ,]+([-.\d]+))?\)/);
          const ang=rot?Number(rot[1])*Math.PI/180:0,rx0=Number(rot?.[2]||0),ry0=Number(rot?.[3]||0);
          const pt=(x,y)=>{const dx=x-rx0,dy=y-ry0;return px(cx+sc*(rx0+dx*Math.cos(ang)-dy*Math.sin(ang)))+' '+py(cy+sc*(ry0+dx*Math.sin(ang)+dy*Math.cos(ang)));};
          const m=(x,y)=>cmds.push(pt(x,y)+' m'),l=(x,y)=>cmds.push(pt(x,y)+' l'),c=(x1,y1,x2,y2,x3,y3)=>cmds.push(pt(x1,y1)+' '+pt(x2,y2)+' '+pt(x3,y3)+' c');
          const hasFill=a.fill!=='none'&&a.fill&&fillRgb(a.fill),hasStroke=a.stroke&&strokeRgb(a.stroke);
          if(!hasFill&&!hasStroke)continue;
          setOp(opacity);cmds.push(ps((v('stroke-width')||1)*sc)+' w 1 J 1 j [] 0 d');
          if(kind==='circle'||kind==='ellipse'){
            const x=v('cx'),y=v('cy'),rx=kind==='circle'?v('r'):v('rx'),ry=kind==='circle'?v('r'):v('ry'),k=.55228475;
            m(x+rx,y);c(x+rx,y+k*ry,x+k*rx,y+ry,x,y+ry);c(x-k*rx,y+ry,x-rx,y+k*ry,x-rx,y);
            c(x-rx,y-k*ry,x-k*rx,y-ry,x,y-ry);c(x+k*rx,y-ry,x+rx,y-k*ry,x+rx,y);cmds.push('h');
          }else if(kind==='polygon'){
            const nums=(a.points.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
            for(let i=0;i<nums.length;i+=2)(i?l:m)(nums[i],nums[i+1]);cmds.push('h');
          }else if(kind==='line'){m(v('x1'),v('y1'));l(v('x2'),v('y2'));}
          else if(kind==='rect'){
            const x=v('x'),y=v('y'),w=v('width'),h=v('height'),r=Math.min(v('rx'),w/2,h/2),k=.55228475;
            m(x+r,y);l(x+w-r,y);c(x+w-r+k*r,y,x+w,y+r-k*r,x+w,y+r);l(x+w,y+h-r);c(x+w,y+h-r+k*r,x+w-r+k*r,y+h,x+w-r,y+h);l(x+r,y+h);c(x+r-k*r,y+h,x,y+h-r+k*r,x,y+h-r);l(x,y+r);c(x,y+r-k*r,x+r-k*r,y,x+r,y);cmds.push('h');
          }else{
            const tokens=a.d.match(/[MLCQHVZ]|-?(?:\d+(?:\.\d*)?|\.\d+)/g)||[];
            let i=0,x=0,y=0,sx=0,sy=0;
            const num=()=>Number(tokens[i++]);
            while(i<tokens.length){
              const op=tokens[i++];
              if(op==='M'){x=num();y=num();sx=x;sy=y;m(x,y);}
              else if(op==='L'){x=num();y=num();l(x,y);}
              else if(op==='H'){x=num();l(x,y);}
              else if(op==='V'){y=num();l(x,y);}
              else if(op==='C'){const q=[num(),num(),num(),num(),num(),num()];c(...q);x=q[4];y=q[5];}
              else if(op==='Q'){const qx=num(),qy=num(),ex=num(),ey=num();c(x+2*(qx-x)/3,y+2*(qy-y)/3,ex+2*(qx-ex)/3,ey+2*(qy-ey)/3,ex,ey);x=ex;y=ey;}
              else if(op==='Z'){cmds.push('h');x=sx;y=sy;}
            }
          }
          cmds.push(hasFill&&hasStroke?'B':hasFill?'f':'S');
        }
      }
      function drawStroke(segs, mode, op) {
        const dotSize = Math.max(0.2, Number(state.dotSize) || 0.5);
        const dotGap = Math.max(0.8, Number(state.dotGap) || 1.75);
        if (mode === 'solid') return drawSegs(segs, colors.solid, dotSize * 1.85, null, op);
        if (mode === 'faint') return drawSegs(segs, colors.trace, dotSize * 1.45, null, op * 0.34);
        if (mode === 'semi') return drawSegs(segs, colors.trace, dotSize * 1.75, null, op * 0.52);
        if (mode === 'outline') {
          drawSegs(segs, colors.trace, dotSize * 2.9, null, op);
          drawSegs(segs, '#FFFFFF', dotSize * 1.85, null, 1);
          return;
        }
        if (mode === 'dashed') return drawSegs(segs, colors.trace, dotSize * 1.4, [dotGap * 0.95, dotGap * 0.85], op);
        if (mode === 'segmented') return drawSegs(segs, colors.trace, dotSize * 1.55, [dotGap * 1.8, dotGap * 1.0], op);
        const pts = Glyphs.sampleUniformPoints(segs, dotGap);
        for (const p of pts) drawCircle(p.x, p.y, dotSize, colors.trace, null, 0, op);
      }
      function drawArrow(a, sw) {
        if (a.kind === 'curved' && Array.isArray(a.pts) && a.pts.length >= 2) {
          if (strokeRgb(colors.arrow)) {
            setOp(1);
            cmds.push(`${ps(sw)} w 1 J 1 j [] 0 d`);
            cmds.push(`${px(a.pts[0][0])} ${py(a.pts[0][1])} m`);
            for (let i = 1; i < a.pts.length; i++) cmds.push(`${px(a.pts[i][0])} ${py(a.pts[i][1])} l`);
            cmds.push('S');
          }
        } else {
          drawLine(a.x1, a.y1, a.x2, a.y2, colors.arrow, sw, null, 1);
        }
        const a1x = a.x2 - Math.cos(a.angle - 0.55) * a.wing;
        const a1y = a.y2 - Math.sin(a.angle - 0.55) * a.wing;
        const a2x = a.x2 - Math.cos(a.angle + 0.55) * a.wing;
        const a2y = a.y2 - Math.sin(a.angle + 0.55) * a.wing;
        drawLine(a1x, a1y, a.x2, a.y2, colors.arrow, sw, null, 1);
        drawLine(a.x2, a.y2, a2x, a2y, colors.arrow, sw, null, 1);
      }
      function drawResolvedAnnotations(res, scale) {
        const sw = res.arrowWidth || Math.max(0.26, scale * 2.1);
        for (const item of res.annotations) {
          if (item.closedMarker) {
            const cm = item.closedMarker;
            drawCircle(cm.x, cm.y, cm.r, '#FFFFFF', colors.end, Math.max(0.26, scale * 2.0), 1);
            drawCircle(cm.x, cm.y, cm.innerR, colors.start, null, 0, 1);
          } else {
            if (item.startDot && !item.startDot.sharedDuplicate) drawCircle(item.startDot.x, item.startDot.y, item.startDot.r, colors.start, null, 0, 1);
            if (item.endDot && !item.endDot.sharedDuplicate) drawCircle(item.endDot.x, item.endDot.y, item.endDot.r, '#FFFFFF', colors.end, Math.max(0.24, scale * 1.9), 1);
          }
          if (Array.isArray(item.arrows) && item.arrows.length) {
            for (const arr of item.arrows) drawArrow(arr, arr.sw || sw);
          } else if (item.arrow) drawArrow(item.arrow, sw);
          if (Array.isArray(item.movementNumbers) && item.movementNumbers.length) {
            for (const mn of item.movementNumbers) {
              drawCircle(mn.x, mn.y, mn.r, colors.numBg, colors.arrow, 0.24, 1);
              drawText(mn.label, mn.x, mn.y + mn.r * 0.36, mn.r * 1.28, colors.numFg, true, 'center', 1);
            }
          }
          if (Array.isArray(item.pointNumbers) && item.pointNumbers.length) {
            for (const pn of item.pointNumbers) {
              drawCircle(pn.x, pn.y, pn.r, colors.numBg, colors.arrow, 0.24, 1);
              drawText(pn.label, pn.x, pn.y + pn.r * 0.36, pn.r * 1.28, colors.numFg, true, 'center', 1);
            }
          }
          if (item.penLift) {
            const p = item.penLift;
            drawLine(p.x - p.r * 0.8, p.y + p.r * 0.4, p.x, p.y - p.r * 0.6, colors.muted, Math.max(0.2, scale * 1.5), null, 1);
            drawLine(p.x, p.y - p.r * 0.6, p.x + p.r * 0.8, p.y + p.r * 0.4, colors.muted, Math.max(0.2, scale * 1.5), null, 1);
          }
          if (item.number) {
            const num = item.number;
            drawCircle(num.x, num.y, num.r, colors.numBg, colors.arrow, 0.26, 1);
            drawText(num.label, num.x, num.y + num.r * 0.39, num.r * 1.24, colors.numFg, true, 'center', 1);
          }
        }
      }
      function drawRuling(x, y, w, scale, rulingType) {
        if (rulingType === 'none') return;
        const M = Glyphs.METRICS;
        const yAsc = y + M.ascender * scale, yCap = y + M.cap * scale, yMid = y + M.midline * scale, yBase = y + M.baseline * scale, yDesc = y + M.descender * scale;
        const sw = Math.max(0.15, Number(state.lineWidth) || 0.26);
        const op = Math.max(0.1, Math.min(1, Number(state.lineOpacity) || 0.75));
        if (rulingType === 'montessori' && colors.softBand !== 'none') drawRect(x, yMid, w, yBase - yMid, colors.softBand, null, 0, null, 0.7);
        if (rulingType === 'baseline') drawLine(x, yBase, x + w, yBase, colors.line, sw, null, op);
        else if (rulingType === 'double') {
          drawLine(x, yMid, x + w, yMid, colors.line, sw, null, op);
          drawLine(x, yBase, x + w, yBase, colors.line, sw * 1.15, null, op);
        } else if (rulingType === 'triple' || rulingType === 'dashedMid') {
          drawLine(x, yCap, x + w, yCap, colors.line, sw, null, op);
          drawLine(x, yMid, x + w, yMid, colors.midLine, sw * 0.85, [1.8, 1.5], op);
          drawLine(x, yBase, x + w, yBase, colors.line, sw * 1.2, null, op);
        } else if (rulingType === 'four' || rulingType === 'montessori') {
          drawLine(x, yCap, x + w, yCap, colors.line, sw, null, op);
          drawLine(x, yMid, x + w, yMid, colors.midLine, sw * 0.85, rulingType === 'montessori' ? null : [1.6, 1.4], op);
          drawLine(x, yBase, x + w, yBase, colors.solid, sw * 1.15, null, op * 0.65);
          drawLine(x, yDesc, x + w, yDesc, colors.line, sw * 0.85, [1.4, 1.4], op);
        } else if (rulingType === 'grid') {
          const step = Math.max(3, (yBase - yMid) * 0.9);
          for (let gx = x; gx <= x + w + 0.1; gx += step) drawLine(gx, yAsc, gx, yDesc, colors.line, sw * 0.6, null, op * 0.55);
          for (let gy = yAsc; gy <= yDesc + 0.1; gy += step) drawLine(x, gy, x + w, gy, colors.line, sw * 0.65, null, op * 0.65);
          drawLine(x, yBase, x + w, yBase, colors.line, sw * 1.15, null, op);
        } else if (rulingType === 'dotGrid') {
          const step = Math.max(3.2, (yBase - yMid) * 0.9);
          for (let gx = x; gx <= x + w + 0.1; gx += step) for (let gy = yAsc; gy <= yDesc + 0.1; gy += step) drawCircle(gx, gy, Math.max(0.2, sw * 0.9), colors.line, null, 0, op);
        } else if (rulingType === 'seyes') {
          const unit = yBase - yMid, sub = unit / 2;
          for (let gx = x; gx <= x + w + 0.1; gx += unit * 2) drawLine(gx, yAsc, gx, yDesc, colors.line, sw * 0.7, null, op * 0.6);
          for (let i = -2; i <= 2; i++) {
            const gy = yBase - i * sub;
            if (gy >= yAsc - 0.5 && gy <= yDesc + 0.5) drawLine(x, gy, x + w, gy, i === 0 ? colors.solid : colors.line, i === 0 ? sw * 1.15 : sw * 0.6, null, op * 0.7);
          }
        }
        if (state.slantGuides) {
          const slant = 0.24, step = Math.max(8, (yBase - yCap) * 0.72), h = yDesc - yAsc;
          for (let sx = x + step; sx <= x + w - 2; sx += step) {
            const xTop = sx + h * slant;
            if (xTop <= x + w + 1) drawLine(sx, yDesc, xTop, yAsc, colors.midLine, sw * 0.5, [1.2, 1.8], op * 0.45);
          }
        }
      }

      // 1. Fondo blanco
      drawRect(0, 0, W, H, '#FFFFFF', null, 0, null, 1);

      // 2. Marco suave
      if (page.showDecor && state.decorFrame && colors.frame !== 'none') {
        const {x,y,w,h}=Decor.frameBox(page,state);
        const r=Math.min(3,w/2,h/2),k=r*.55228475;
        strokeRgb(colors.frame);setOp(.95);
        cmds.push(ps(state.printMode==='inkSaver'?.20:.32)+' w 1 J 1 j '+(state.printMode==='inkSaver'?`[${ps(2)} ${ps(3)}] 0 d`:'[] 0 d'));
        cmds.push(`${px(x+r)} ${py(y)} m ${px(x+w-r)} ${py(y)} l`);
        cmds.push(`${px(x+w-r+k)} ${py(y)} ${px(x+w)} ${py(y+r-k)} ${px(x+w)} ${py(y+r)} c ${px(x+w)} ${py(y+h-r)} l`);
        cmds.push(`${px(x+w)} ${py(y+h-r+k)} ${px(x+w-r+k)} ${py(y+h)} ${px(x+w-r)} ${py(y+h)} c ${px(x+r)} ${py(y+h)} l`);
        cmds.push(`${px(x+r-k)} ${py(y+h)} ${px(x)} ${py(y+h-r+k)} ${px(x)} ${py(y+h-r)} c ${px(x)} ${py(y+r)} l`);
        cmds.push(`${px(x)} ${py(y+r-k)} ${px(x+r-k)} ${py(y)} ${px(x+r)} ${py(y)} c h S`);
      }

      // 3. Shared decorative placements and print palette.
      for(const {idx,x,y,size} of Decor.pageMotifs(page,state))drawMotif(idx,x,y,size);

      // 4. Encabezado dinámico
      const hi = page.headerInfo;
      if (hi && hi.height > 0) {
        const hx = page.contentX, hw = page.contentW;
        let curY = page.headerY;
        if (hi.showTitle) {
          drawText(state.title || t(lang, 'defaultTitle'), hx + hw / 2, curY + (hi.compact ? 4.2 : 4.6), hi.compact ? 3.8 : 5.2, colors.text, true, 'center', 1);
          curY += hi.compact ? 7.0 : 6.2;
        }
        if (hi.showInstructions) {
          const im = state.instructionMode || 'pictograms';
          if ((im === 'text' || im === 'custom' || im === 'both') && state.instructions) {
            drawText(state.instructions, hx + hw / 2, curY + 3.1, 2.85, colors.muted, false, 'center', 1);
            curY += 4.2;
          }
          if (im === 'pictograms' || im === 'both') {
            const px0 = hx + hw / 2 - 14;
            drawCircle(px0 + 2, curY + 2.0, 1.1, colors.start, null, 0, 1);
            drawLine(px0 + 5, curY + 2.0, px0 + 13, curY + 2.0, colors.trace, 0.55, [0.9, 1.1], 1);
            drawArrow({ x1: px0 + 6.5, y1: curY + 0.6, x2: px0 + 11.5, y2: curY + 0.6, angle: 0, wing: 0.8 }, 0.28);
            drawStar(px0 + 20, curY + 2.0, 1.7, null, colors.arrow, 0.32, 1);
            curY += 4.8;
          }
        }
        if (hi.showFields && hi.fields.length) {
          for (let i = 0; i < hi.fields.length; i += 3) {
            const slice = hi.fields.slice(i, i + 3);
            const totalW = slice.reduce((a, b) => a + b.weight, 0);
            let fx = hx;
            const fy = curY + 4.0;
            slice.forEach((f, idx) => {
              const slotW = (hw * f.weight) / totalW;
              const lbl = lang === 'en' ? f.labelEn : f.labelEs;
              const lblW = Math.max(10, lbl.length * 1.48 + 1.5);
              drawText(`${lbl} ${f.value || ''}`, fx, fy, 2.8, colors.text, false, 'left', 1);
              const endX = fx + slotW - (idx < slice.length - 1 ? 3 : 0);
              drawLine(fx + lblW, fy + 0.7, Math.max(fx + lblW + 6, endX), fy + 0.7, colors.line, 0.26, null, 1);
              fx += slotW;
            });
            curY += 5.8;
          }
        }
      }

      const seenArrows = new Set(), seenNums = new Set(), seenStart = new Set(), seenEnd = new Set(), seenLift = new Set();

      // Same precomputed teaching cards as SVG and the preview.
      if(page.banner){
        const b=page.banner;
        drawRect(b.x,b.y,b.w,b.h,state.printMode==='color'?'#F7FAF8':'#FFFFFF',colors.line,.25,null,1);
        if(b.model)for(const st of [...b.model.connectors,...b.model.glyphs.flatMap(g=>g.strokes)])drawSegs(st.segs,colors.solid,.78,null,1);
        for(const c of b.cells||[]){
          const z=c.box;
          drawRect(z.x,z.y,z.w,z.h,'#FFFFFF',colors.line,.18,null,1);
          drawText(c.stage===null?c.ch:`${c.ch} · ${state.showMovementNumbers?(lang==='en'?'stroke ':'trazo '):''}${c.stage+1}/${c.total}`,z.x+2,z.y+3.9,3.3,colors.text,true,'left',1);
          if(c.stage!==null)for(const st of c.previous)drawSegs(st.segs,colors.trace,.68,null,.55);
          for(const st of c.glyph.strokes)drawSegs(st.segs,colors.solid,.68,null,1);
          drawResolvedAnnotations(c.resolved,c.glyph.scale);
          if(c.score)drawText('!',z.x+z.w-2,z.y+3.9,2.4,colors.muted,true,'right',1);
        }
      }

      // 6. Leyenda visual opcional
      if (page.legend) {
        const lg = page.legend, y = lg.y + lg.h * 0.6, x0 = lg.x + 2, step = lg.w / 4, isEn = lang === 'en';
        drawCircle(x0 + 2, y - 0.7, 1.0, colors.start, null, 0, 1);
        drawText(isEn ? 'Start' : 'Inicio', x0 + 4.4, y, 2.4, colors.muted, false, 'left', 1);
        drawCircle(x0 + step + 2, y - 0.7, 0.95, '#FFFFFF', colors.end, 0.32, 1);
        drawText(isEn ? 'End' : 'Final', x0 + step + 4.4, y, 2.4, colors.muted, false, 'left', 1);
        drawArrow({ x1: x0 + step * 2 + 0.5, y1: y - 0.7, x2: x0 + step * 2 + 4.2, y2: y - 0.7, angle: 0, wing: 0.9 }, 0.32);
        drawText(isEn ? 'Direction' : 'Dirección', x0 + step * 2 + 5.8, y, 2.4, colors.muted, false, 'left', 1);
        drawCircle(x0 + step * 3 + 2, y - 0.7, 1.25, colors.numBg, colors.arrow, 0.25, 1);
        drawText('1', x0 + step * 3 + 2, y - 0.1, 1.9, colors.numFg, true, 'center', 1);
        drawText(isEn ? 'Order' : 'Orden', x0 + step * 3 + 4.5, y, 2.4, colors.muted, false, 'left', 1);
      }

      // 7. Filas de práctica
      const fontSizeMm = Math.max(5, Math.min(36, Number(state.fontSizeMm) || 13));
      const scale = fontSizeMm / Glyphs.METRICS.capToBase;
      const lineH = Glyphs.METRICS.height * scale;

      page.rows.forEach((row) => {
        if (row.kind === 'prewriting') {
          // No competing ruling lines in drawing exercises.
          const pw = row.prewriting || Prewriting.buildPath(row.preType, row.x, row.y + lineH * 0.08, row.w, lineH * 0.84);
          for (const pd of pw.paths) drawStroke(Glyphs.parseStrokePath(pd), state.traceMode === 'solid' ? 'dots' : state.traceMode, state.traceOpacity);
          const ctx = { inBanner: false, rowPracticeIdx: row.rowPracticeIdx, itemIdx: 0 };
          const pAnn = row.prewriting?.annotations || [];
          for (const item of pAnn) {
            if (item.closedMarker) {
              const cm = item.closedMarker;
              drawCircle(cm.x, cm.y, cm.r, '#FFFFFF', colors.end, 0.34, 1);
              drawCircle(cm.x, cm.y, cm.innerR, colors.start, null, 0, 1);
            } else {
              if (item.startDot && !item.startDot.sharedDuplicate) drawCircle(item.startDot.x, item.startDot.y, item.startDot.r, colors.start, null, 0, 1);
              if (item.endDot && !item.endDot.sharedDuplicate) drawCircle(item.endDot.x, item.endDot.y, item.endDot.r, '#FFFFFF', colors.end, 0.32, 1);
            }
            for (const arr of item.arrows) drawArrow(arr, 0.34);
          }
        } else {
          drawRuling(row.x, row.y, row.w, scale, state.ruling || 'dashedMid');
          if (row.kind === 'text' && row.items) {
            for(const item of row.renderItems||[]){
              const rw=item.resolved;
              for(const c of rw.word.connectors)drawStroke(c.segs,item.mode,item.opacity);
              for(const {glyph:g,resolved:r} of rw.glyphs){
                for(const st of g.strokes)drawStroke(st.segs,item.mode,item.opacity);
                drawResolvedAnnotations(r,g.scale);
              }
            }
          }
        }
        if (page.showDecor && state.decorRowEnd) {
          drawStar(row.x + row.w + 4.2, row.y + lineH * 0.56, 2.2, state.printMode === 'color' ? '#FFF8E1' : '#FFFFFF', colors.frame !== 'none' ? colors.frame : colors.line, 0.3, 0.85);
        }
      });

      // 8. Caja para dibujar
      if (page.drawBox) {
        const db = page.drawBox;
        drawRect(db.x, db.y, db.w, db.h, null, colors.line, 0.35, [2.5, 2], 1);
        drawText(lang === 'en' ? 'Draw or color here:' : 'Dibuja o colorea aquí:', db.x + 3, db.y + 4.5, 2.7, colors.muted, false, 'left', 1);
      }

      // 9. Pie y numeración independientes
      if (page.showFooter) drawText(`Trazo · ${state.title || ''}`, page.contentX, page.footerY, 2.6, colors.muted, false, 'left', 1);
      if (page.showPageNumber) drawText(`${t(lang, 'pageLabel')} ${page.pageNumber} / ${page.totalPages}`, page.contentX + page.contentW, page.footerY, 2.6, colors.muted, false, 'right', 1);

      return { stream: cmds.join('\n'), gsUsed: Array.from(gsUsed), widthPt: W * MM_TO_PT, heightPt: H * MM_TO_PT };
    }

    const objects = [];
    const addObj = (content) => { objects.push(content); return objects.length; };
    const catalogId = addObj('');
    const pagesId = addObj('');
    const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const pageStreams = doc.pages.map(buildPageStream);
    const allGs = new Set([100]);
    for (const ps of pageStreams) for (const g of ps.gsUsed) allGs.add(g);
    const gsIds = {};
    for (const pct of allGs) gsIds[pct] = addObj(`<< /Type /ExtGState /ca ${n(pct / 100)} /CA ${n(pct / 100)} >>`);

    const pageIds = [];
    const gsDictStr = Object.entries(gsIds).map(([pct, id]) => `/GS${pct} ${id} 0 R`).join(' ');
    for (const ps of pageStreams) {
      const contentId = addObj(`<< /Length ${ps.stream.length} >>\nstream\n${ps.stream}\nendstream`);
      const pId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n(ps.widthPt)} ${n(ps.heightPt)}] ` +
        `/Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> /ExtGState << ${gsDictStr} >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xFF;
    return bytes;
  }

  function generateImagePdf(images){
    const objects=['','']; const add=x=>(objects.push(x),objects.length), pageIds=[];
    for(const p of images){
      const hex=Array.from(p.data,b=>b.toString(16).padStart(2,'0')).join('')+'>';
      const img=add(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${hex.length} >>\nstream\n${hex}\nendstream`);
      const w=n(p.widthMm*MM_TO_PT),h=n(p.heightMm*MM_TO_PT),stream=`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
      const content=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      pageIds.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`));
    }
    objects[0]='<< /Type /Catalog /Pages 2 0 R >>';
    objects[1]=`<< /Type /Pages /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] /Count ${pageIds.length} >>`;
    let pdf='%PDF-1.4\n',offsets=[0];
    for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
    const xref=pdf.length;
    pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
    for(const off of offsets.slice(1))pdf+=String(off).padStart(10,'0')+' 00000 n \n';
    pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return new TextEncoder().encode(pdf);
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.PdfWriter = { generatePdf, generateImagePdf, MM_TO_PT };
  if (typeof module !== 'undefined' && module.exports) module.exports = { generatePdf, generateImagePdf, MM_TO_PT };
})(typeof window !== 'undefined' ? window : globalThis);
