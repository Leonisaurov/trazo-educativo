/* Trazo — Ejercicios vectoriales de preescritura y motricidad fina */
(function (root) {
  function buildPath(type, x, y, w, h) {
    const cy = y + h * 0.5;
    const top = y + h * 0.16;
    const bot = y + h * 0.84;
    const paths = [];
    const startDots = [];

    if (type === 'horizontal') {
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        const ry = y + h * (r === 0 ? 0.32 : 0.72);
        paths.push(`M ${x + 4} ${ry} L ${x + w - 4} ${ry}`);
        startDots.push([x + 4, ry]);
      }
    } else if (type === 'vertical') {
      const count = Math.max(4, Math.floor(w / 14));
      const step = (w - 10) / (count - 1);
      for (let i = 0; i < count; i++) {
        const rx = x + 5 + i * step;
        paths.push(`M ${rx} ${top} L ${rx} ${bot}`);
        startDots.push([rx, top]);
      }
    } else if (type === 'diagonal') {
      const count = Math.max(4, Math.floor(w / 16));
      const step = (w - 18) / (count - 1);
      for (let i = 0; i < count; i++) {
        const rx = x + 4 + i * step;
        paths.push(`M ${rx} ${bot} L ${rx + 10} ${top}`);
        startDots.push([rx, bot]);
      }
    } else if (type === 'wave') {
      const waves = Math.max(3, Math.floor(w / 22));
      const seg = (w - 8) / waves;
      let d = `M ${x + 4} ${cy}`;
      for (let i = 0; i < waves; i++) {
        const sx = x + 4 + i * seg;
        d += ` C ${sx + seg * 0.25} ${top} ${sx + seg * 0.25} ${top} ${sx + seg * 0.5} ${cy}`;
        d += ` C ${sx + seg * 0.75} ${bot} ${sx + seg * 0.75} ${bot} ${sx + seg} ${cy}`;
      }
      paths.push(d);
      startDots.push([x + 4, cy]);
    } else if (type === 'zigzag') {
      const peaks = Math.max(4, Math.floor(w / 16));
      const seg = (w - 8) / peaks;
      let d = `M ${x + 4} ${bot}`;
      for (let i = 0; i < peaks; i++) {
        d += ` L ${x + 4 + (i + 0.5) * seg} ${top} L ${x + 4 + (i + 1) * seg} ${bot}`;
      }
      paths.push(d);
      startDots.push([x + 4, bot]);
    } else if (type === 'arcs') {
      const count = Math.max(3, Math.floor(w / 20));
      const seg = (w - 8) / count;
      let d = `M ${x + 4} ${bot}`;
      for (let i = 0; i < count; i++) {
        const sx = x + 4 + i * seg;
        d += ` Q ${sx + seg * 0.5} ${top - h * 0.08} ${sx + seg} ${bot}`;
      }
      paths.push(d);
      startDots.push([x + 4, bot]);
    } else if (type === 'loops') {
      const count = Math.max(4, Math.floor(w / 16));
      const seg = (w - 8) / count;
      let d = `M ${x + 4} ${bot}`;
      for (let i = 0; i < count; i++) {
        const sx = x + 4 + i * seg;
        d += ` C ${sx + seg * 0.9} ${top} ${sx + seg * 0.1} ${top} ${sx + seg * 0.5} ${bot}`;
        d += ` Q ${sx + seg * 0.75} ${bot + h * 0.05} ${sx + seg} ${bot - h * 0.08}`;
      }
      paths.push(d);
      startDots.push([x + 4, bot]);
    } else if (type === 'circle') {
      const count = Math.max(3, Math.floor(w / (h * 0.95)));
      const r = h * 0.34;
      const step = (w - r * 2 - 8) / Math.max(1, count - 1);
      for (let i = 0; i < count; i++) {
        const cx = x + 4 + r + i * step;
        paths.push(`M ${cx} ${cy - r} C ${cx - r * 1.3} ${cy - r} ${cx - r * 1.3} ${cy + r} ${cx} ${cy + r} C ${cx + r * 1.3} ${cy + r} ${cx + r * 1.3} ${cy - r} ${cx} ${cy - r}`);
        startDots.push([cx, cy - r]);
      }
    } else if (type === 'spiral') {
      const count = Math.max(2, Math.floor(w / (h * 1.3)));
      const maxR = h * 0.38;
      const step = w / count;
      for (let i = 0; i < count; i++) {
        const cx = x + step * (i + 0.5);
        let d = '';
        const turns = 1.5;
        const pts = 32;
        for (let k = 0; k <= pts; k++) {
          const t = k / pts;
          const ang = t * turns * Math.PI * 2;
          const rad = t * maxR;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          d += (k === 0 ? `M ${px.toFixed(2)} ${py.toFixed(2)}` : ` L ${px.toFixed(2)} ${py.toFixed(2)}`);
        }
        paths.push(d);
        startDots.push([cx, cy]);
      }
    } else if (type === 'shapes') {
      const pad = 4;
      const s = h * 0.68;
      const slot = w / 4;
      // Cuadrado
      const sx1 = x + slot * 0.5 - s / 2;
      paths.push(`M ${sx1} ${cy - s / 2} L ${sx1 + s} ${cy - s / 2} L ${sx1 + s} ${cy + s / 2} L ${sx1} ${cy + s / 2} L ${sx1} ${cy - s / 2}`);
      startDots.push([sx1, cy - s / 2]);
      // Triángulo
      const tx = x + slot * 1.5;
      paths.push(`M ${tx} ${cy - s / 2} L ${tx + s / 2} ${cy + s / 2} L ${tx - s / 2} ${cy + s / 2} L ${tx} ${cy - s / 2}`);
      startDots.push([tx, cy - s / 2]);
      // Círculo
      const rx = x + slot * 2.5, rad = s / 2;
      paths.push(`M ${rx} ${cy - rad} C ${rx - rad * 1.3} ${cy - rad} ${rx - rad * 1.3} ${cy + rad} ${rx} ${cy + rad} C ${rx + rad * 1.3} ${cy + rad} ${rx + rad * 1.3} ${cy - rad} ${rx} ${cy - rad}`);
      startDots.push([rx, cy - rad]);
      // Estrella sencilla / diamante
      const dx = x + slot * 3.5;
      paths.push(`M ${dx} ${cy - s / 2} L ${dx + s * 0.45} ${cy} L ${dx} ${cy + s / 2} L ${dx - s * 0.45} ${cy} L ${dx} ${cy - s / 2}`);
      startDots.push([dx, cy - s / 2]);
      void pad;
    } else if (type === 'maze') {
      // Recorrido sencillo guiado con curvas y giros
      const seg = (w - 10) / 6;
      const d = `M ${x + 5} ${cy}` +
        ` L ${x + 5 + seg} ${cy} L ${x + 5 + seg} ${top} L ${x + 5 + seg * 2.4} ${top}` +
        ` L ${x + 5 + seg * 2.4} ${bot} L ${x + 5 + seg * 3.8} ${bot} L ${x + 5 + seg * 3.8} ${top}` +
        ` L ${x + 5 + seg * 5} ${top} L ${x + 5 + seg * 5} ${cy} L ${x + w - 5} ${cy}`;
      paths.push(d);
      startDots.push([x + 5, cy]);
    } else {
      return buildPath('wave', x, y, w, h);
    }

    return { type, paths, startDots };
  }

  const MIXED_ORDER = ['horizontal', 'wave', 'zigzag', 'loops', 'arcs', 'circle', 'spiral', 'shapes', 'maze'];

  root.Trazo = root.Trazo || {};
  root.Trazo.Prewriting = { buildPath, MIXED_ORDER };
  if (typeof module !== 'undefined' && module.exports) module.exports = { buildPath, MIXED_ORDER };
})(typeof window !== 'undefined' ? window : globalThis);
