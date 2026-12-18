/* Trazo — Renderizador SVG vectorial v2
 * Consume directamente las coordenadas resueltas de Annotations (cero colisiones,
 * flechas exteriores/paralelas, inicio relleno, final vacío, pictogramas y leyenda visual).
 */
(function (root) {
  function getDeps() {
    const T = root.Trazo || {};
    return {
      Glyphs: T.Glyphs,
      Decor: T.Decor,
      Prewriting: T.Prewriting,
      Annotations: T.Annotations,
      t: T.t || ((lang, k) => k)
    };
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function effectiveColors(state) {
    const m = state.printMode || 'color';
    if (m === 'bw') {
      return {
        trace: '#3A3A3A', solid: '#1A1A1A', line: '#686868', midLine: '#8E8E8E',
        arrow: '#111111', start: '#111111', end: '#111111',
        numBg: '#FFFFFF', numFg: '#111111', text: '#1A1A1A', muted: '#555555',
        frame: '#444444', softBand: '#EEEEEE'
      };
    }
    if (m === 'inkSaver') {
      return {
        trace: '#7A7A7A', solid: '#525252', line: '#B0B0B0', midLine: '#C4C4C4',
        arrow: '#303030', start: '#303030', end: '#303030',
        numBg: '#FFFFFF', numFg: '#555555', text: '#4A4A4A', muted: '#7A7A7A',
        frame: '#CCCCCC', softBand: 'none'
      };
    }
    if (m === 'coloring') {
      return {
        trace: '#333333', solid: '#1F1F1F', line: '#777777', midLine: '#999999',
        arrow: '#1A1A1A', start: '#1A1A1A', end: '#1A1A1A',
        numBg: '#FFFFFF', numFg: '#1A1A1A', text: '#1F1F1F', muted: '#666666',
        frame: '#333333', softBand: 'none'
      };
    }
    if (m === 'minimal') {
      return {
        trace: state.traceColor || '#4A6B60', solid: '#26332F', line: state.lineColor || '#8FA8B5',
        midLine: '#B8C6CD', arrow: '#D96B4F', start: '#D96B4F', end: '#3D7A68',
        numBg: '#FFFFFF', numFg: '#3D7A68', text: '#26332F', muted: '#63706C',
        frame: 'none', softBand: 'none'
      };
    }
    return {
      trace: state.traceColor || '#4A6B60', solid: '#25332E', line: state.lineColor || '#6EA3BE',
      midLine: '#D98C78', arrow: '#C95439', start: '#C95439', end: '#2E6B5A',
      numBg: '#FFF8F2', numFg: '#B34329', text: '#25332E', muted: '#5E6E68',
      frame: '#C7DDD4', softBand: '#F1F7F4'
    };
  }

  function renderRuling(x, y, w, scale, state, colors, Glyphs) {
    const type = state.ruling || 'dashedMid';
    if (type === 'none') return '';
    const M = Glyphs.METRICS;
    const yAsc = y + M.ascender * scale;
    const yCap = y + M.cap * scale;
    const yMid = y + M.midline * scale;
    const yBase = y + M.baseline * scale;
    const yDesc = y + M.descender * scale;
    const sw = Math.max(0.15, Number(state.lineWidth) || 0.26);
    const op = Math.max(0.1, Math.min(1, Number(state.lineOpacity) || 0.75));
    const lc = colors.line, mc = colors.midLine;
    let out = `<g class="ruling" opacity="${op.toFixed(2)}">`;

    if (type === 'montessori' && colors.softBand !== 'none') {
      out += `<rect x="${x.toFixed(2)}" y="${yMid.toFixed(2)}" width="${w.toFixed(2)}" height="${(yBase - yMid).toFixed(2)}" fill="${colors.softBand}" opacity="0.7"/>`;
    }
    if (type === 'baseline') {
      out += `<line x1="${x.toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yBase.toFixed(2)}" stroke="${lc}" stroke-width="${sw}"/>`;
    } else if (type === 'double') {
      out += `<line x1="${x.toFixed(2)}" y1="${yMid.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yMid.toFixed(2)}" stroke="${lc}" stroke-width="${sw}"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yBase.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 1.15).toFixed(2)}"/>`;
    } else if (type === 'triple' || type === 'dashedMid') {
      out += `<line x1="${x.toFixed(2)}" y1="${yCap.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yCap.toFixed(2)}" stroke="${lc}" stroke-width="${sw}"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yMid.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yMid.toFixed(2)}" stroke="${mc}" stroke-width="${(sw * 0.85).toFixed(2)}" stroke-dasharray="1.8 1.5"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yBase.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 1.2).toFixed(2)}"/>`;
    } else if (type === 'four' || type === 'montessori') {
      out += `<line x1="${x.toFixed(2)}" y1="${yCap.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yCap.toFixed(2)}" stroke="${lc}" stroke-width="${sw}"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yMid.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yMid.toFixed(2)}" stroke="${mc}" stroke-width="${(sw * 0.85).toFixed(2)}" stroke-dasharray="${type === 'montessori' ? 'none' : '1.6 1.4'}"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yBase.toFixed(2)}" stroke="${colors.solid}" stroke-width="${(sw * 1.15).toFixed(2)}" opacity="0.65"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yDesc.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yDesc.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 0.85).toFixed(2)}" stroke-dasharray="1.4 1.4"/>`;
    } else if (type === 'grid') {
      const step = Math.max(3, (yBase - yMid) * 0.9);
      for (let gx = x; gx <= x + w + 0.1; gx += step) out += `<line x1="${gx.toFixed(2)}" y1="${yAsc.toFixed(2)}" x2="${gx.toFixed(2)}" y2="${yDesc.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 0.6).toFixed(2)}" opacity="0.6"/>`;
      for (let gy = yAsc; gy <= yDesc + 0.1; gy += step) out += `<line x1="${x.toFixed(2)}" y1="${gy.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${gy.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 0.65).toFixed(2)}" opacity="0.7"/>`;
      out += `<line x1="${x.toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${yBase.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 1.15).toFixed(2)}"/>`;
    } else if (type === 'dotGrid') {
      const step = Math.max(3.2, (yBase - yMid) * 0.9);
      const r = Math.max(0.22, sw * 0.95);
      for (let gx = x; gx <= x + w + 0.1; gx += step) {
        for (let gy = yAsc; gy <= yDesc + 0.1; gy += step) out += `<circle cx="${gx.toFixed(2)}" cy="${gy.toFixed(2)}" r="${r.toFixed(2)}" fill="${lc}"/>`;
      }
    } else if (type === 'seyes') {
      const unit = yBase - yMid;
      const sub = unit / 2;
      for (let gx = x; gx <= x + w + 0.1; gx += unit * 2) out += `<line x1="${gx.toFixed(2)}" y1="${yAsc.toFixed(2)}" x2="${gx.toFixed(2)}" y2="${yDesc.toFixed(2)}" stroke="${lc}" stroke-width="${(sw * 0.7).toFixed(2)}" opacity="0.65"/>`;
      for (let i = -2; i <= 2; i++) {
        const gy = yBase - i * sub;
        if (gy >= yAsc - 0.5 && gy <= yDesc + 0.5) {
          const strong = i === 0;
          out += `<line x1="${x.toFixed(2)}" y1="${gy.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${gy.toFixed(2)}" stroke="${strong ? colors.solid : lc}" stroke-width="${(strong ? sw * 1.15 : sw * 0.6).toFixed(2)}" opacity="${strong ? 0.7 : 0.65}"/>`;
        }
      }
    }

    if (state.slantGuides) {
      const slant = 0.24;
      const step = Math.max(8, (yBase - yCap) * 0.72);
      const h = yDesc - yAsc;
      for (let sx = x + step; sx <= x + w - 2; sx += step) {
        const xTop = sx + h * slant;
        if (xTop <= x + w + 1) out += `<line x1="${sx.toFixed(2)}" y1="${yDesc.toFixed(2)}" x2="${xTop.toFixed(2)}" y2="${yAsc.toFixed(2)}" stroke="${mc}" stroke-width="${(sw * 0.5).toFixed(2)}" stroke-dasharray="1.2 1.8" opacity="0.45"/>`;
      }
    }
    out += '</g>';
    return out;
  }

  function renderStrokeBody(stroke, mode, opacity, state, colors) {
    const dotSize = Math.max(0.2, Number(state.dotSize) || 0.5);
    const dotGap = Math.max(0.8, Number(state.dotGap) || 1.75);
    const op = Math.max(0.1, Math.min(1, Number(opacity) || 0.8));

    if (mode === 'solid') return `<path d="${stroke.d}" fill="none" stroke="${colors.solid}" stroke-width="${(dotSize * 1.85).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op.toFixed(2)}"/>`;
    if (mode === 'faint') return `<path d="${stroke.d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize * 1.45).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" opacity="${(op * 0.34).toFixed(2)}"/>`;
    if (mode === 'semi') return `<path d="${stroke.d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize * 1.75).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" opacity="${(op * 0.52).toFixed(2)}"/>`;
    if (mode === 'outline') {
      return `<path d="${stroke.d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize * 2.9).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op.toFixed(2)}"/>` +
             `<path d="${stroke.d}" fill="none" stroke="#FFFFFF" stroke-width="${(dotSize * 1.85).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (mode === 'dashed') return `<path d="${stroke.d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize * 1.4).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(dotGap * 0.95).toFixed(2)} ${(dotGap * 0.85).toFixed(2)}" opacity="${op.toFixed(2)}"/>`;
    if (mode === 'segmented') return `<path d="${stroke.d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize * 1.55).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(dotGap * 1.8).toFixed(2)} ${(dotGap * 1.0).toFixed(2)}" opacity="${op.toFixed(2)}"/>`;

    const pts = getDeps().Glyphs.sampleUniformPoints(stroke.segs, dotGap);
    if(!pts.length)return '';
    const d=pts.map(p=>`M${p.x.toFixed(2)} ${p.y.toFixed(2)}h.001`).join(' ');
    return `<path d="${d}" fill="none" stroke="${colors.trace}" stroke-width="${(dotSize*2).toFixed(3)}" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`;
  }

  function renderResolvedArrow(a, colors, sw) {
    const a1x = a.x2 - Math.cos(a.angle - 0.55) * a.wing;
    const a1y = a.y2 - Math.sin(a.angle - 0.55) * a.wing;
    const a2x = a.x2 - Math.cos(a.angle + 0.55) * a.wing;
    const a2y = a.y2 - Math.sin(a.angle + 0.55) * a.wing;
    let shaft = '';
    if (a.kind === 'curved' && Array.isArray(a.pts) && a.pts.length >= 2) {
      const ptsStr = a.pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
      shaft = `<polyline points="${ptsStr}" fill="none" stroke="${colors.arrow}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      shaft = `<line x1="${a.x1.toFixed(2)}" y1="${a.y1.toFixed(2)}" x2="${a.x2.toFixed(2)}" y2="${a.y2.toFixed(2)}" stroke="${colors.arrow}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
    }
    return shaft + `<polyline points="${a1x.toFixed(2)},${a1y.toFixed(2)} ${a.x2.toFixed(2)},${a.y2.toFixed(2)} ${a2x.toFixed(2)},${a2y.toFixed(2)}" fill="none" stroke="${colors.arrow}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function renderResolvedAnnotations(res, scale, colors) {
    let out = '<g class="guides">';
    const arrowSw = res.arrowWidth || Math.max(0.26, scale * 2.1);
    for (const item of res.annotations) {
      if (item.closedMarker) {
        const cm = item.closedMarker;
        out += `<circle cx="${cm.x.toFixed(2)}" cy="${cm.y.toFixed(2)}" r="${cm.r.toFixed(2)}" fill="#FFFFFF" stroke="${colors.end}" stroke-width="${Math.max(0.26, scale * 2.0).toFixed(2)}"/>`;
        out += `<circle cx="${cm.x.toFixed(2)}" cy="${cm.y.toFixed(2)}" r="${cm.innerR.toFixed(2)}" fill="${colors.start}"/>`;
      } else {
        if (item.startDot && !item.startDot.sharedDuplicate) {
          const s = item.startDot;
          out += `<circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${s.r.toFixed(2)}" fill="${colors.start}"/>`;
        }
        if (item.endDot && !item.endDot.sharedDuplicate) {
          const e = item.endDot;
          out += `<circle cx="${e.x.toFixed(2)}" cy="${e.y.toFixed(2)}" r="${e.r.toFixed(2)}" fill="#FFFFFF" stroke="${colors.end}" stroke-width="${Math.max(0.24, scale * 1.9).toFixed(2)}"/>`;
        }
      }
      if (Array.isArray(item.arrows) && item.arrows.length) {
        for (const arr of item.arrows) out += renderResolvedArrow(arr, colors, arr.sw || arrowSw);
      } else if (item.arrow) {
        out += renderResolvedArrow(item.arrow, colors, arrowSw);
      }
      if (Array.isArray(item.movementNumbers) && item.movementNumbers.length) {
        for (const mn of item.movementNumbers) {
          out += `<circle class="arrow-number" cx="${mn.x.toFixed(2)}" cy="${mn.y.toFixed(2)}" r="${mn.r.toFixed(2)}" fill="${colors.numBg}" stroke="${colors.arrow}" stroke-width="0.24"/>`;
          out += `<text x="${mn.x.toFixed(2)}" y="${(mn.y + mn.r * 0.36).toFixed(2)}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${(mn.r * 1.28).toFixed(2)}" font-weight="800" fill="${colors.numFg}">${esc(mn.label)}</text>`;
        }
      }
      if (Array.isArray(item.pointNumbers) && item.pointNumbers.length) {
        for (const pn of item.pointNumbers) {
          out += `<circle class="arrow-number point-number" cx="${pn.x.toFixed(2)}" cy="${pn.y.toFixed(2)}" r="${pn.r.toFixed(2)}" fill="${colors.numBg}" stroke="${colors.arrow}" stroke-width="0.24"/>`;
          out += `<text x="${pn.x.toFixed(2)}" y="${(pn.y + pn.r * 0.36).toFixed(2)}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${(pn.r * 1.28).toFixed(2)}" font-weight="800" fill="${colors.numFg}">${esc(pn.label)}</text>`;
        }
      }
      if (item.penLift) {
        const p = item.penLift;
        out += `<path d="M ${(p.x - p.r * 0.8).toFixed(2)} ${(p.y + p.r * 0.4).toFixed(2)} L ${p.x.toFixed(2)} ${(p.y - p.r * 0.6).toFixed(2)} L ${(p.x + p.r * 0.8).toFixed(2)} ${(p.y + p.r * 0.4).toFixed(2)}" fill="none" stroke="${colors.muted}" stroke-width="${Math.max(0.2, scale * 1.5).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if (item.number) {
        const num = item.number;
        out += `<circle cx="${num.x.toFixed(2)}" cy="${num.y.toFixed(2)}" r="${num.r.toFixed(2)}" fill="${colors.numBg}" stroke="${colors.arrow}" stroke-width="0.26"/>`;
        out += `<text x="${num.x.toFixed(2)}" y="${(num.y + num.r * 0.37).toFixed(2)}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${(num.r * 1.32).toFixed(2)}" font-weight="800" fill="${colors.numFg}">${esc(num.label)}</text>`;
      }
    }
    out += '</g>';
    return out;
  }

  /* Pictogramas vectoriales compactos para niños que aún no leen */
  function renderPictograms(cx, y, colors, lang) {
    const startX = cx - 22;
    let out = `<g transform="translate(${startX.toFixed(2)}, ${y.toFixed(2)})" class="pictograms">`;
    // 1. Inicio (punto relleno)
    out += `<circle cx="3" cy="2.2" r="1.4" fill="${colors.start}"/>`;
    out += `<line x1="6.5" y1="2.2" x2="10.5" y2="2.2" stroke="${colors.muted}" stroke-width="0.3" stroke-linecap="round"/>`;
    out += `<polyline points="9.2,1.1 10.6,2.2 9.2,3.3" fill="none" stroke="${colors.muted}" stroke-width="0.3" stroke-linecap="round"/>`;
    // 2. Trazo punteado con flecha exterior
    out += `<line x1="14" y1="2.2" x2="22" y2="2.2" stroke="${colors.trace}" stroke-width="0.65" stroke-dasharray="0.9 1.1" stroke-linecap="round"/>`;
    out += `<line x1="15.5" y1="0.7" x2="20.5" y2="0.7" stroke="${colors.arrow}" stroke-width="0.32" stroke-linecap="round"/>`;
    out += `<polyline points="19.3,0 20.6,0.7 19.3,1.4" fill="none" stroke="${colors.arrow}" stroke-width="0.32" stroke-linecap="round"/>`;
    // 3. Flecha a lápiz
    out += `<line x1="25" y1="2.2" x2="29" y2="2.2" stroke="${colors.muted}" stroke-width="0.3" stroke-linecap="round"/>`;
    out += `<polyline points="27.7,1.1 29.1,2.2 27.7,3.3" fill="none" stroke="${colors.muted}" stroke-width="0.3" stroke-linecap="round"/>`;
    // 4. Lápiz escribiendo / meta final
    out += `<polygon points="32,3.4 35.8,-0.2 36.8,0.8 33,4.4 31.6,4.6" fill="none" stroke="${colors.solid}" stroke-width="0.35" stroke-linejoin="round"/>`;
    // 5. Estrella de logro
    out += `<polygon points="41.5,0 42.1,1.5 43.7,1.6 42.5,2.6 42.9,4.2 41.5,3.3 40.1,4.2 40.5,2.6 39.3,1.6 40.9,1.5" fill="none" stroke="${colors.arrow}" stroke-width="0.35" stroke-linejoin="round"/>`;
    out += '</g>';
    void lang;
    return out;
  }

  /* Leyenda visual de símbolos pedagógicos (comprensible incluso en blanco y negro) */
  function renderLegend(legend, colors, lang) {
    const isEn = lang === 'en';
    const y = legend.y + legend.h * 0.6;
    const x0 = legend.x + 2;
    const step = legend.w / 4;
    let out = `<g class="legend" font-family="system-ui, -apple-system, sans-serif" font-size="2.45" fill="${colors.muted}">`;
    // Inicio (círculo relleno)
    out += `<circle cx="${(x0 + 2).toFixed(2)}" cy="${(y - 0.7).toFixed(2)}" r="1.0" fill="${colors.start}"/>`;
    out += `<text x="${(x0 + 4.4).toFixed(2)}" y="${y.toFixed(2)}">${isEn ? 'Start' : 'Inicio'}</text>`;
    // Final (círculo vacío)
    const x1 = x0 + step;
    out += `<circle cx="${(x1 + 2).toFixed(2)}" cy="${(y - 0.7).toFixed(2)}" r="0.95" fill="#FFFFFF" stroke="${colors.end}" stroke-width="0.32"/>`;
    out += `<text x="${(x1 + 4.4).toFixed(2)}" y="${y.toFixed(2)}">${isEn ? 'End' : 'Final'}</text>`;
    // Dirección (flecha)
    const x2 = x0 + step * 2;
    out += `<line x1="${(x2 + 0.5).toFixed(2)}" y1="${(y - 0.7).toFixed(2)}" x2="${(x2 + 4.2).toFixed(2)}" y2="${(y - 0.7).toFixed(2)}" stroke="${colors.arrow}" stroke-width="0.35" stroke-linecap="round"/>`;
    out += `<polyline points="${(x2 + 3.1).toFixed(2)},${(y - 1.5).toFixed(2)} ${(x2 + 4.3).toFixed(2)},${(y - 0.7).toFixed(2)} ${(x2 + 3.1).toFixed(2)},${(y + 0.1).toFixed(2)}" fill="none" stroke="${colors.arrow}" stroke-width="0.35" stroke-linecap="round"/>`;
    out += `<text x="${(x2 + 5.8).toFixed(2)}" y="${y.toFixed(2)}">${isEn ? 'Direction' : 'Dirección'}</text>`;
    // Orden (número)
    const x3 = x0 + step * 3;
    out += `<circle cx="${(x3 + 2).toFixed(2)}" cy="${(y - 0.7).toFixed(2)}" r="1.25" fill="${colors.numBg}" stroke="${colors.arrow}" stroke-width="0.25"/>`;
    out += `<text x="${(x3 + 2).toFixed(2)}" y="${(y - 0.05).toFixed(2)}" text-anchor="middle" font-size="1.9" font-weight="800" fill="${colors.numFg}">1</text>`;
    out += `<text x="${(x3 + 4.5).toFixed(2)}" y="${y.toFixed(2)}">${isEn ? 'Order' : 'Orden'}</text>`;
    out += '</g>';
    return out;
  }

  function renderPageSvg(page, state, options) {
    const { Glyphs, Decor, Prewriting, Annotations, t } = getDeps();
    const opts = options || {};
    const colors = effectiveColors(state);
    const W = page.widthMm, H = page.heightMm;
    const lang = state.lang || 'es';
    const guides = state.guides || {};
    const seenArrows = new Set(), seenNums = new Set(), seenStart = new Set(), seenEnd = new Set(), seenLift = new Set();

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" class="trazo-page-svg" data-page="${page.pageNumber}">`;

    if(state.customFontFamily&&/^[A-Za-z0-9_]+$/.test(state.customFontFamily)&&typeof state.customFontData==='string'&&/^[A-Za-z0-9+/=]+$/.test(state.customFontData)){
      svg+=`<defs><style>@font-face{font-family:'${state.customFontFamily}';src:url(data:font/ttf;base64,${state.customFontData})}</style></defs>`;
    }
    if (!opts.transparentBg) {
      svg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>`;
    }

    // Marco suave
    if (page.showDecor && state.decorFrame && colors.frame !== 'none') {
      const {x,y,w,h}=Decor.frameBox(page,state);
      const sw=state.printMode==='inkSaver'?0.20:0.32;
      svg+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${colors.frame}" stroke-width="${sw}" stroke-dasharray="${state.printMode==='inkSaver'?'2 3':'none'}"/>`;
    }

    // Guías de margen (solo vista previa)
    if (opts.showMargins && state.showMargins) {
      const m = page.margins;
      svg += `<rect x="${m.left}" y="${m.top}" width="${W - m.left - m.right}" height="${H - m.top - m.bottom}" fill="none" stroke="#E57373" stroke-width="0.25" stroke-dasharray="1.5 1.5" opacity="0.65"/>`;
    }

    for(const {idx,x,y,size} of Decor.pageMotifs(page,state))svg+=Decor.motifSvg(state.decorTheme,idx,x,y,size,state.printMode);

    // Encabezado dinámico (no ocupa espacio si se ocultan campos)
    const hi = page.headerInfo;
    if (hi && hi.height > 0) {
      const hx = page.contentX, hw = page.contentW;
      let curY = page.headerY;
      if (hi.showTitle) {
        const title = state.title || t(lang, 'defaultTitle');
        svg += `<text x="${(hx + hw / 2).toFixed(2)}" y="${(curY + (hi.compact ? 4.2 : 4.6)).toFixed(2)}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${hi.compact ? 3.8 : 5.4}" font-weight="700" fill="${colors.text}">${esc(title)}</text>`;
        curY += hi.compact ? 7.0 : 6.2;
      }
      if (hi.showInstructions) {
        const im = state.instructionMode || 'pictograms';
        if (im === 'text' || im === 'custom' || im === 'both') {
          if (state.instructions) {
            svg += `<text x="${(hx + hw / 2).toFixed(2)}" y="${(curY + 3.1).toFixed(2)}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="2.95" fill="${colors.muted}">${esc(state.instructions)}</text>`;
          }
          curY += 4.2;
        }
        if (im === 'pictograms' || im === 'both') {
          svg += renderPictograms(hx + hw / 2, curY + 0.5, colors, lang);
          curY += 4.8;
        }
      }
      if (hi.showFields && hi.fields.length) {
        svg += `<g font-family="system-ui, -apple-system, sans-serif" font-size="2.85" fill="${colors.text}">`;
        for (let i = 0; i < hi.fields.length; i += 3) {
          const slice = hi.fields.slice(i, i + 3);
          const totalW = slice.reduce((a, b) => a + b.weight, 0);
          let fx = hx;
          const fy = curY + 4.0;
          slice.forEach((f, idx) => {
            const slotW = (hw * f.weight) / totalW;
            const lbl = lang === 'en' ? f.labelEn : f.labelEs;
            const lblW = Math.max(10, lbl.length * 1.48 + 1.5);
            svg += `<text x="${fx.toFixed(2)}" y="${fy.toFixed(2)}">${esc(lbl)} ${esc(f.value)}</text>`;
            const endX = fx + slotW - (idx < slice.length - 1 ? 3 : 0);
            svg += `<line x1="${(fx + lblW).toFixed(2)}" y1="${(fy + 0.7).toFixed(2)}" x2="${Math.max(fx + lblW + 6, endX).toFixed(2)}" y2="${(fy + 0.7).toFixed(2)}" stroke="${colors.line}" stroke-width="0.26"/>`;
            fx += slotW;
          });
          curY += 5.8;
        }
        svg += '</g>';
      }
    }

    // Teaching cards are solved once by Layout and shared with PDF.
    if(page.banner){
      const b=page.banner;
      svg += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="2.5" fill="${state.printMode==='color'?'#F7FAF8':'#FFFFFF'}" stroke="${colors.line}" stroke-width=".25"/>`;
      if(b.model)for(const st of [...b.model.connectors,...b.model.glyphs.flatMap(g=>g.strokes)])svg+=`<path d="${st.d}" fill="none" stroke="${colors.solid}" stroke-width=".78" stroke-linecap="round" stroke-linejoin="round"/>`;
      for(const c of b.cells||[]){
        const z=c.box;
        svg+=`<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="1.6" fill="white" stroke="${colors.line}" stroke-width=".18"/>`;
        const label=c.stage===null?c.ch:`${c.ch} · ${state.showMovementNumbers?(lang==='en'?'stroke ':'trazo '):''}${c.stage+1}/${c.total}`;
        svg+=`<text x="${z.x+2}" y="${z.y+3.9}" font-family="system-ui,sans-serif" font-size="3.3" font-weight="700" fill="${colors.text}">${esc(label)}</text>`;
        if(c.stage!==null) for(const st of c.previous)svg+=`<path d="${st.d}" fill="none" stroke="${colors.trace}" stroke-width=".68" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
        for(const st of c.glyph.strokes)svg+=`<path d="${st.d}" fill="none" stroke="${colors.solid}" stroke-width=".68" stroke-linecap="round" stroke-linejoin="round"/>`;
        svg+=renderResolvedAnnotations(c.resolved,c.glyph.scale,colors);
        if(c.score)svg+=`<text x="${z.x+z.w-2}" y="${z.y+3.9}" text-anchor="end" font-size="2.4" fill="${colors.muted}">!</text>`;
      }
    }

    // Leyenda visual opcional
    if (page.legend) {
      svg += renderLegend(page.legend, colors, lang);
    }

    // Filas de práctica
    const fontSizeMm = Math.max(5, Math.min(36, Number(state.fontSizeMm) || 13));
    const scale = fontSizeMm / Glyphs.METRICS.capToBase;
    const lineH = Glyphs.METRICS.height * scale;

    page.rows.forEach((row) => {
      svg += `<g class="row" data-row-id="${row.id}" data-practice-idx="${row.rowPracticeIdx}">`;
      if (row.kind === 'prewriting') {
        // Prewriting is a drawing exercise, not letter-height practice: omit competing ruling lines.
        const pw = row.prewriting || Prewriting.buildPath(row.preType, row.x, row.y + lineH * 0.08, row.w, lineH * 0.84);
        for (const pd of pw.paths) {
          const segs = Glyphs.parseStrokePath(pd);
          const strokeObj = { d: pd, segs, length: Glyphs.computeStrokeLength(segs) };
          svg += renderStrokeBody(strokeObj, state.traceMode === 'solid' ? 'dots' : state.traceMode, state.traceOpacity, state, colors);
        }
        const ctx = { inBanner: false, rowPracticeIdx: row.rowPracticeIdx, itemIdx: 0 };
        const pAnn = row.prewriting?.annotations || [];
        svg += '<g class="guides">';
        for (const item of pAnn) {
          if (item.closedMarker) {
            const cm = item.closedMarker;
            svg += `<circle cx="${cm.x.toFixed(2)}" cy="${cm.y.toFixed(2)}" r="${cm.r.toFixed(2)}" fill="#FFFFFF" stroke="${colors.end}" stroke-width="0.34"/>`;
            svg += `<circle cx="${cm.x.toFixed(2)}" cy="${cm.y.toFixed(2)}" r="${cm.innerR.toFixed(2)}" fill="${colors.start}"/>`;
          } else {
            if (item.startDot) svg += `<circle cx="${item.startDot.x.toFixed(2)}" cy="${item.startDot.y.toFixed(2)}" r="${item.startDot.r.toFixed(2)}" fill="${colors.start}"/>`;
            if (item.endDot) svg += `<circle cx="${item.endDot.x.toFixed(2)}" cy="${item.endDot.y.toFixed(2)}" r="${item.endDot.r.toFixed(2)}" fill="#FFFFFF" stroke="${colors.end}" stroke-width="0.32"/>`;
          }
          for (const arr of item.arrows) svg += renderResolvedArrow(arr, colors, 0.34);
        }
        svg += '</g>';
      } else {
        svg += renderRuling(row.x, row.y, row.w, scale, state, colors, Glyphs);
        if (row.kind === 'text' && row.items) {
          if(state.customFontFamily){
            row.items.forEach(item=>{
              const fy=row.y+Glyphs.METRICS.baseline*scale,fs=(fontSizeMm*1.32).toFixed(2);
              const fill=item.mode==='solid'?colors.solid:'none', col=item.mode==='solid'?'none':colors.trace;
              const dash=item.mode==='dots'?'0.6 1.2':item.mode==='dashed'?'1.8 1.2':'none';
              svg+=`<text x="${(row.x+item.relX).toFixed(2)}" y="${fy.toFixed(2)}" font-size="${fs}" font-family="${esc(state.customFontFamily)},sans-serif" fill="${fill}" stroke="${col}" stroke-width=".35" stroke-dasharray="${dash}" opacity="${item.opacity||.8}">${esc(item.text)}</text>`;
            });
          }else for(const item of row.renderItems||[]){
            const rw=item.resolved;
            for(const c of rw.word.connectors)svg+=renderStrokeBody(c,item.mode,item.opacity,state,colors);
            for(const {glyph:g,resolved:r} of rw.glyphs){
              for(const st of g.strokes)svg+=renderStrokeBody(st,item.mode,item.opacity,state,colors);
              svg+=renderResolvedAnnotations(r,g.scale,colors);
            }
          }
        }
      }

      // Premio visual al final de fila
      if (page.showDecor && state.decorRowEnd) {
        svg += Decor.rewardSvg(row.x + row.w + 4.2, row.y + lineH * 0.56, 5.2, state.printMode);
      }

      svg += '</g>';
    });

    // Espacio para dibujar o colorear
    if (page.drawBox) {
      const db = page.drawBox;
      svg += `<rect x="${db.x}" y="${db.y}" width="${db.w}" height="${db.h}" rx="3" fill="none" stroke="${colors.line}" stroke-width="0.35" stroke-dasharray="2.5 2"/>`;
      svg += `<text x="${db.x + 3}" y="${db.y + 4.5}" font-family="system-ui, -apple-system, sans-serif" font-size="2.8" fill="${colors.muted}">${lang === 'en' ? 'Draw or color here:' : 'Dibuja o colorea aquí:'}</text>`;
    }

    // Pie de página y numeración independientes
    if (page.showFooter || page.showPageNumber) {
      const fy = page.footerY;
      if (page.showFooter) {
        svg += `<text x="${page.contentX}" y="${fy}" font-family="system-ui, -apple-system, sans-serif" font-size="2.65" fill="${colors.muted}">Trazo · ${esc(state.title || '')}</text>`;
      }
      if (page.showPageNumber) {
        const pageTxt = `${t(lang, 'pageLabel')} ${page.pageNumber} / ${page.totalPages}`;
        svg += `<text x="${page.contentX + page.contentW}" y="${fy}" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="2.65" fill="${colors.muted}">${esc(pageTxt)}</text>`;
      }

    }

    svg += '</svg>';
    return svg;
  }

  function renderStyleSampleSvg(styleName, sampleText) {
    const { Glyphs } = getDeps();
    const txt = sampleText || 'Aa ñ';
    const word = Glyphs.layoutWord(txt, 3, 2, styleName, 8.5, 1, 1);
    const w = Math.max(40, word.width + 8);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(1)} 16" class="style-sample-svg">`;
    for (const c of word.connectors) svg += `<path d="${c.d}" fill="none" stroke="#3D7A68" stroke-width="0.6" stroke-linecap="round"/>`;
    for (const g of word.glyphs) for (const s of g.strokes) svg += `<path d="${s.d}" fill="none" stroke="#2D3436" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += '</svg>';
    return svg;
  }

  const API = { effectiveColors, renderRuling, renderStrokeBody, renderPageSvg, renderStyleSampleSvg };
  root.Trazo = root.Trazo || {};
  root.Trazo.Renderer = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
