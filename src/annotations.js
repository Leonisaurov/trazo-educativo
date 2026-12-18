/* Trazo — Motor de anotaciones pedagógicas v4 (consciente del contexto y restricciones duras)
 *
 * Arquitectura:
 *   1. Geometría exacta: intersecciones segmento-segmento, distancias punto-segmento y
 *      cuerpos expandidos (cuerpo de flecha + ambas alas + radios de marcadores y números).
 *   2. Restricciones obligatorias vs preferencias: nunca se acepta una flecha o número que
 *      viole una restricción obligatoria solo por ser el "menos malo".
 *   3. Contexto completo de palabra: resolveWordAnnotations() conoce todos los glifos vecinos,
 *      reserva puntos primero, luego números y flechas, y expande el espaciado si es necesario.
 *   4. Símbolo combinado (closedMarker) en bucles cerrados (O, o, 0, 8): no desplaza el final
 *      hacia atrás ni altera el significado del recorrido.
 *   5. Validador independiente: validateAnnotationGeometry() audita la salida completa.
 */
(function (root) {
  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function orient(ax, ay, bx, by, cx, cy) {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  }

  function onSeg(ax, ay, bx, by, px, py) {
    return px >= Math.min(ax, bx) - 1e-9 && px <= Math.max(ax, bx) + 1e-9 &&
      py >= Math.min(ay, by) - 1e-9 && py <= Math.max(ay, by) + 1e-9;
  }

  function segsIntersect(a, b, c, d) {
    const o1 = orient(a[0], a[1], b[0], b[1], c[0], c[1]);
    const o2 = orient(a[0], a[1], b[0], b[1], d[0], d[1]);
    const o3 = orient(c[0], c[1], d[0], d[1], a[0], a[1]);
    const o4 = orient(c[0], c[1], d[0], d[1], b[0], b[1]);
    if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
    if (Math.abs(o1) < 1e-9 && onSeg(a[0], a[1], b[0], b[1], c[0], c[1])) return true;
    if (Math.abs(o2) < 1e-9 && onSeg(a[0], a[1], b[0], b[1], d[0], d[1])) return true;
    if (Math.abs(o3) < 1e-9 && onSeg(c[0], c[1], d[0], d[1], a[0], a[1])) return true;
    if (Math.abs(o4) < 1e-9 && onSeg(c[0], c[1], d[0], d[1], b[0], b[1])) return true;
    return false;
  }

  function segToSegDist(a, b, c, d) {
    if (segsIntersect(a, b, c, d)) return 0;
    return Math.min(
      pointToSegDist(a[0], a[1], c[0], c[1], d[0], d[1]),
      pointToSegDist(b[0], b[1], c[0], c[1], d[0], d[1]),
      pointToSegDist(c[0], c[1], a[0], a[1], b[0], b[1]),
      pointToSegDist(d[0], d[1], a[0], a[1], b[0], b[1])
    );
  }

  function arrowSegments(arrow) {
    const segs = [];
    if (Array.isArray(arrow.pts) && arrow.pts.length >= 2) {
      for (let i = 1; i < arrow.pts.length; i++) {
        segs.push([arrow.pts[i - 1], arrow.pts[i]]);
      }
    } else {
      segs.push([[arrow.x1, arrow.y1], [arrow.x2, arrow.y2]]);
    }
    const w = arrow.wing || 0.7;
    const a1 = [arrow.x2 - Math.cos(arrow.angle - 0.55) * w, arrow.y2 - Math.sin(arrow.angle - 0.55) * w];
    const a2 = [arrow.x2 - Math.cos(arrow.angle + 0.55) * w, arrow.y2 - Math.sin(arrow.angle + 0.55) * w];
    segs.push([a1, [arrow.x2, arrow.y2]]);
    segs.push([[arrow.x2, arrow.y2], a2]);
    return segs;
  }

  function evalSeg(seg, t) {
    const u = 1 - t;
    if (seg.type === 'L') {
      return [seg.p0[0] + (seg.p1[0] - seg.p0[0]) * t, seg.p0[1] + (seg.p1[1] - seg.p0[1]) * t];
    }
    if (seg.type === 'Q') {
      return [
        u * u * seg.p0[0] + 2 * u * t * seg.pc[0] + t * t * seg.p1[0],
        u * u * seg.p0[1] + 2 * u * t * seg.pc[1] + t * t * seg.p1[1]
      ];
    }
    return [
      u * u * u * seg.p0[0] + 3 * u * u * t * seg.c1[0] + 3 * u * t * t * seg.c2[0] + t * t * t * seg.p1[0],
      u * u * u * seg.p0[1] + 3 * u * u * t * seg.c1[1] + 3 * u * t * t * seg.c2[1] + t * t * t * seg.p1[1]
    ];
  }

  function sampleStrokePts(segs, stepsPerSeg) {
    const pts = [];
    const N = stepsPerSeg || 16;
    if (!segs || !segs.length) return pts;
    pts.push([segs[0].p0[0], segs[0].p0[1]]);
    for (const s of segs) {
      const steps = s.type === 'L' ? 6 : N;
      for (let i = 1; i <= steps; i++) pts.push(evalSeg(s, i / steps));
    }
    return pts;
  }

  function polyArcLengths(poly) {
    const d = [0];
    for (let i = 1; i < poly.length; i++) d.push(d[i - 1] + dist(poly[i - 1][0], poly[i - 1][1], poly[i][0], poly[i][1]));
    return d;
  }

  const polyBoxes=new WeakMap();
  function polyBox(poly){
    let b=polyBoxes.get(poly);if(b)return b;
    b=[Infinity,Infinity,-Infinity,-Infinity];
    for(const p of poly){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}
    polyBoxes.set(poly,b);return b;
  }
  function boxesNear(a,b,c,d,e) {
    return Math.max(a[0],b[0])+e>=Math.min(c[0],d[0])&&Math.max(c[0],d[0])+e>=Math.min(a[0],b[0])&&
      Math.max(a[1],b[1])+e>=Math.min(c[1],d[1])&&Math.max(c[1],d[1])+e>=Math.min(a[1],b[1]);
  }
  function minDistPointToPolys(px, py, polys, limit=Infinity) {
    let best=limit;
    for(const poly of polys){
      const b=polyBox(poly);
      if(px+best<b[0]||px-best>b[2]||py+best<b[1]||py-best>b[3])continue;
      for(let i=1;i<poly.length;i++){
        const a=poly[i-1],c=poly[i];
        if(px+best<Math.min(a[0],c[0])||px-best>Math.max(a[0],c[0])||py+best<Math.min(a[1],c[1])||py-best>Math.max(a[1],c[1]))continue;
        const d=pointToSegDist(px,py,...a,...c);
        if(d<best){if(limit!==Infinity)return d;best=d;}
      }
    }
    return best;
  }
  function minDistSegsToPolys(segs,polys,limit=Infinity){
    let best=limit;
    for(const [a,b] of segs)for(const poly of polys){
      const pb=polyBox(poly);
      if(Math.max(a[0],b[0])+best<pb[0]||Math.min(a[0],b[0])-best>pb[2]||Math.max(a[1],b[1])+best<pb[1]||Math.min(a[1],b[1])-best>pb[3])continue;
      for(let i=1;i<poly.length;i++){
        const c=poly[i-1],d=poly[i];
        if(!boxesNear(a,b,c,d,best))continue;
        const v=segToSegDist(a,b,c,d);
        if(v<best){if(limit!==Infinity||v===0)return v;best=v;}
      }
    }
    return best;
  }
  function minDistSegsToSegs(s1,s2,limit=Infinity){
    let best=limit;
    for(const [a,b] of s1)for(const [c,d] of s2){
      if(!boxesNear(a,b,c,d,best))continue;
      const v=segToSegDist(a,b,c,d);
      if(v<best){if(limit!==Infinity||v===0)return v;best=v;}
    }
    return best;
  }

  function tangentAt(poly, idx) {
    const i0 = Math.max(0, idx - 1);
    const i1 = Math.min(poly.length - 1, idx + 1);
    const dx = poly[i1][0] - poly[i0][0];
    const dy = poly[i1][1] - poly[i0][1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  }

  function pickAtArcLen(poly, arcD, target) {
    const total = arcD[arcD.length - 1] || 0;
    const t = Math.max(0, Math.min(total, target));
    let j = 0;
    while (j < arcD.length - 2 && arcD[j + 1] < t) j++;
    const segLen = arcD[j + 1] - arcD[j];
    const frac = segLen > 1e-6 ? (t - arcD[j]) / segLen : 0;
    const x = poly[j][0] + (poly[j + 1][0] - poly[j][0]) * frac;
    const y = poly[j][1] + (poly[j + 1][1] - poly[j][1]) * frac;
    const [tx, ty] = tangentAt(poly, Math.min(poly.length - 1, j + 1));
    return { x, y, tx, ty, idx: j };
  }

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function glyphCentroid(polylines) {
    let sx = 0, sy = 0, c = 0;
    for (const poly of polylines) for (const p of poly) { sx += p[0]; sy += p[1]; c++; }
    return c ? [sx / c, sy / c] : [0, 0];
  }

  function decomposeMovements(segs, opts) {
    const o = opts || {};
    const cornerRad = ((o.cornerAngleDeg || 38) * Math.PI) / 180;
    const poly = sampleStrokePts(segs, 18);
    if (poly.length < 2) return [];
    const clean = [poly[0]];
    for (let i = 1; i < poly.length; i++) {
      if (dist(poly[i][0], poly[i][1], clean[clean.length - 1][0], clean[clean.length - 1][1]) > 1e-4) clean.push(poly[i]);
    }
    if (clean.length < 2) return [];
    const arcD = polyArcLengths(clean);
    const totalLen = arcD[arcD.length - 1];
    if (totalLen < 1e-4) return [];

    const splitIndices = [0];
    const minSegGap = Math.max(totalLen * 0.04, 0.25);
    for (let i = 1; i < clean.length - 1; i++) {
      const aIn = Math.atan2(clean[i][1] - clean[i - 1][1], clean[i][0] - clean[i - 1][0]);
      const aOut = Math.atan2(clean[i + 1][1] - clean[i][1], clean[i + 1][0] - clean[i][0]);
      if (Math.abs(angleDiff(aIn, aOut)) >= cornerRad) {
        const lastIdx = splitIndices[splitIndices.length - 1];
        if (arcD[i] - arcD[lastIdx] >= minSegGap && totalLen - arcD[i] >= minSegGap) splitIndices.push(i);
      }
    }
    splitIndices.push(clean.length - 1);

    const movements = [];
    for (let m = 0; m < splitIndices.length - 1; m++) {
      const mPts = clean.slice(splitIndices[m], splitIndices[m + 1] + 1);
      if (mPts.length < 2) continue;
      const mArc = polyArcLengths(mPts);
      const mLen = mArc[mArc.length - 1];
      let absTurnSum = 0, prevAng = null;
      for (let k = 1; k < mPts.length; k++) {
        const dx = mPts[k][0] - mPts[k - 1][0], dy = mPts[k][1] - mPts[k - 1][1];
        if (Math.hypot(dx, dy) < 1e-4) continue;
        const ang = Math.atan2(dy, dx);
        if (prevAng !== null) absTurnSum += Math.abs(angleDiff(prevAng, ang));
        prevAng = ang;
      }
      const midInfo = pickAtArcLen(mPts, mArc, mLen * 0.5);
      movements.push({
        index: m,
        pts: mPts,
        arcD: mArc,
        length: mLen,
        start: mPts[0],
        end: mPts[mPts.length - 1],
        mid: [midInfo.x, midInfo.y],
        midTangent: [midInfo.tx, midInfo.ty],
        totalTurnRad: absTurnSum,
        isCurved: absTurnSum > (18 * Math.PI) / 180
      });
    }
    return movements;
  }

  /* Sub-arco paralelo con verificación local de dirección a lo largo de TODO el intervalo */
  function buildOffsetSubCurve(mov, fracStart, fracEnd, offset, samples) {
    const N = samples || 10;
    const len = mov.length;
    const s0 = Math.max(0, Math.min(len, len * fracStart));
    const s1 = Math.max(0, Math.min(len, len * fracEnd));
    if (s1 - s0 < 1e-4) return null;

    const pts = [];
    const origTans = [];
    for (let i = 0; i <= N; i++) {
      const s = s0 + ((s1 - s0) * i) / N;
      const p = pickAtArcLen(mov.pts, mov.arcD, s);
      const nx = -p.ty, ny = p.tx;
      pts.push([p.x + nx * offset, p.y + ny * offset]);
      origTans.push([p.tx, p.ty]);
    }
    // Verificar alineación local en cada tramo de la flecha curva
    let minLocalDot = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dy);
      if (l < 1e-5) continue;
      const dot = (dx / l) * origTans[i][0] + (dy / l) * origTans[i][1];
      if (dot < minLocalDot) minLocalDot = dot;
    }
    if (minLocalDot < 0.55) return null;

    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const angle = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
    const mid = pts[Math.floor(pts.length / 2)];
    const origMid = origTans[Math.floor(origTans.length / 2)];
    return {
      kind: 'curved',
      pts,
      x1: pts[0][0], y1: pts[0][1],
      x2: last[0], y2: last[1],
      cx: mid[0], cy: mid[1],
      angle,
      tx: Math.cos(angle), ty: Math.sin(angle),
      origTx: origMid[0], origTy: origMid[1],
      minLocalDot
    };
  }

  function buildStraightArrow(mov, fracCenter, halfLen, offset) {
    const c = pickAtArcLen(mov.pts, mov.arcD, mov.length * fracCenter);
    const nx = -c.ty, ny = c.tx;
    const cx = c.x + nx * offset, cy = c.y + ny * offset;
    const x1 = cx - c.tx * halfLen, y1 = cy - c.ty * halfLen;
    const x2 = cx + c.tx * halfLen, y2 = cy + c.ty * halfLen;
    return {
      kind: 'straight',
      pts: [[x1, y1], [x2, y2]],
      x1, y1, x2, y2, cx, cy,
      angle: Math.atan2(c.ty, c.tx),
      tx: c.tx, ty: c.ty,
      origTx: c.tx, origTy: c.ty,
      minLocalDot: 1.0
    };
  }

  function validateGlyphContinuity(glyph) {
    const issues = [];
    (glyph.strokes || []).forEach((stroke, sIdx) => {
      const segs = stroke.segs || [];
      for (let i = 1; i < segs.length; i++) {
        const gap = dist(segs[i - 1].p1[0], segs[i - 1].p1[1], segs[i].p0[0], segs[i].p0[1]);
        if (gap > 0.05) issues.push({ strokeIndex: sIdx, segmentIndex: i, type: 'discontinuous_segment', gap });
      }
    });
    return { ok: issues.length === 0, issues };
  }

  function shouldShowGuideItem(guideCfg, ch, seenMap, ctx) {
    if (!guideCfg || !guideCfg.enabled) return false;
    const scope = guideCfg.scope || 'none';
    if (scope === 'none') return false;
    if (ctx.inBanner) {
      return ['bannerOnly', 'all', 'allRows', 'firstChar', 'firstWord', 'firstRow'].includes(scope);
    }
    if (scope === 'bannerOnly') return false;
    if (scope === 'all' || scope === 'allRows') return true;
    if (scope === 'firstRow') return ctx.rowPracticeIdx === 0;
    if (scope === 'firstWord') return ctx.rowPracticeIdx === 0 && ctx.itemIdx === 0 && (ctx.wordIdx === undefined || ctx.wordIdx === 0);
    if (scope === 'firstChar') {
      if (seenMap.has(ch)) return false;
      seenMap.add(ch);
      return true;
    }
    return false;
  }

  function findMovementSpec(glyph, sIdx, mIdx) {
    const specs = glyph.anchors && glyph.anchors.movementSpecs;
    if (!Array.isArray(specs)) return null;
    return specs.find((sp) => sp.stroke === sIdx && sp.mov === mIdx) || null;
  }

  /* Comprueba restricciones obligatorias para un círculo (número, dot, penLift) */
  function circleViolatesHard(cx, cy, r, allPolys, placedCircles, placedArrowSegs, minStrokeClr, minCircleGap, minArrowGap) {
    const dStroke = minDistPointToPolys(cx, cy, allPolys, r + minStrokeClr);
    if (dStroke < r + minStrokeClr) return true;
    for (const c of placedCircles) {
      if (dist(cx, cy, c.x, c.y) < r + c.r + minCircleGap) return true;
    }
    for (const segs of placedArrowSegs) {
      for (const [a, b] of segs) {
        if (pointToSegDist(cx, cy, a[0], a[1], b[0], b[1]) < r + minArrowGap) return true;
      }
    }
    return false;
  }

  /* Comprueba restricciones obligatorias para una flecha completa (cuerpo + ambas alas) */
  function arrowViolatesHard(candSegs, selfPoly, otherPolys, placedCircles, placedArrowSegs, opts) {
    const minSelf = opts.minSelfClr;
    const minOther = opts.minOtherClr;
    const minDot = opts.minDotClr;
    const minArr = opts.minArrowClr;
    if (opts.preferExt && minDistSegsToPolys(candSegs, [selfPoly], minSelf) < minSelf) return true;
    if (otherPolys.length && minDistSegsToPolys(candSegs, otherPolys, minOther) < minOther) return true;
    for (const c of placedCircles) {
      for (const [a, b] of candSegs) {
        if (pointToSegDist(c.x, c.y, a[0], a[1], b[0], b[1]) < c.r + minDot) return true;
      }
    }
    for (const prevSegs of placedArrowSegs) {
      if (minDistSegsToSegs(candSegs, prevSegs, minArr) < minArr) return true;
    }
    return false;
  }

  /* Resuelve un glifo individual o dentro de un contexto compartido de palabra */
  // Explicit groups of geometric segments: one pedagogical movement per group.
  // These are authored choices for this monoline alphabet, not a certification by a school.
  // In particular, changes of direction inside a continuous stroke are never pen lifts.
  const PLAN = {
    A:[[[0,1],[1,2]],[[0,1]]],
    B:[[[0,1]],[[0,3],[3,5],[5,6]]], C:[[[0,2],[2,3]]],
    D:[[[0,1]],[[0,2],[2,3]]],
    G:[[[0,2],[2,3],[3,4],[4,5]]],
    J:[[[0,1],[1,2]],[[0,1]]], K:[[[0,1]],[[0,1],[1,2]]],
    M:[[[0,1],[1,2],[2,3],[3,4]]], N:[[[0,1],[1,2],[2,3]]],
    O:[[[0,1],[1,2]]], P:[[[0,1]],[[0,2],[2,3]]],
    Q:[[[0,1],[1,2]],[[0,1]]], R:[[[0,1]],[[0,2],[2,3]],[[0,1]]],
    S:[[[0,1],[1,2],[2,3]]], U:[[[0,1],[1,2],[2,3]]],
    W:[[[0,1],[1,2],[2,3],[3,4]]], Y:[[[0,1]],[[0,1],[1,2]]],
    a:[[[0,2],[2,3],[3,5]]], b:[[[0,1],[1,2],[2,4]]],
    c:[[[0,1],[1,2]]], d:[[[0,2],[2,3],[3,5]]],
    e:[[[0,1],[1,2],[2,3]]], f:[[[0,1],[1,2]],[[0,1]]],
    g:[[[0,2],[2,3],[3,4],[4,5]]], h:[[[0,1],[1,2],[2,3],[3,4]]],
    j:[[[0,1],[1,2]],[[0,1]]], k:[[[0,1]],[[0,1],[1,2]]],
    l:[[[0,1],[1,2]]], m:[[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]],
    n:[[[0,1],[1,2],[2,3],[3,4]]], o:[[[0,1],[1,2]]],
    p:[[[0,1],[1,2],[2,4]]], q:[[[0,2],[2,3],[3,4],[4,5]]],
    r:[[[0,1],[1,2],[2,3]]], s:[[[0,1],[1,2],[2,3]]],
    t:[[[0,1],[1,2]],[[0,1]]], u:[[[0,1],[1,2],[2,3],[3,5]]],
    w:[[[0,1],[1,2],[2,3],[3,4]]], y:[[[0,1]],[[0,1],[1,2]]],
    '0':[[[0,1],[1,2]]], '1':[[[0,1],[1,2]],[[0,1]]],
    '2':[[[0,2],[2,3]]], '3':[[[0,2],[2,4]]],
    '4':[[[0,1],[1,2]],[[0,1]]], '5':[[[0,1],[1,3]],[[0,1]]],
    '6':[[[0,1],[1,3],[3,4]]], '7':[[[0,1],[1,2]],[[0,1]]],
    '8':[[[0,2],[2,4]]], '9':[[[0,2],[2,3],[3,4]]],
    '?':[[[0,1],[1,2]],[[0,1]]], '¿':[[[0,1]],[[0,1],[1,3]]]
  };
  function movementFromSegments(segs, index) {
    const pts=sampleStrokePts(segs,28), arcD=polyArcLengths(pts), length=arcD.at(-1)||0;
    if(length<1e-5)return null;
    const mid=pickAtArcLen(pts,arcD,length/2);
    let turn=0;
    for(let i=1;i<pts.length-1;i++) {
      const a=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);
      const b=Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]);
      turn+=Math.abs(angleDiff(a,b));
    }
    return {index,pts,arcD,length,start:pts[0],end:pts.at(-1),mid:[mid.x,mid.y],midTangent:[mid.tx,mid.ty],isCurved:turn>0.22};
  }
  function pedagogicalMovements(glyph, stroke, index) {
    const base=glyph.ch.normalize('NFD')[0], orig=stroke.originalIndex??index;
    const segs=stroke.segs;
    const ranges=PLAN[base]?.[orig];
    // A plain straight segment or a short diacritic needs just one movement.
    const groups=ranges && ranges.at(-1)[1]===segs.length ? ranges : segs.map((_,i)=>[i,i+1]);
    return groups.map(([a,b],i)=>movementFromSegments(segs.slice(a,b),i)).filter(Boolean);
  }
  function countArrowMovements(glyph, before=glyph.strokes.length) {
    return glyph.strokes.slice(0,before).reduce((count,stroke,i)=>{
      const length=polyArcLengths(sampleStrokePts(stroke.segs,32)).at(-1)||0;
      return count+(length<Math.max(.9,(glyph.scale||.2)*5)?0:pedagogicalMovements(glyph,stroke,i).length);
    },0);
  }
  // A badge must remain close to its own arrow tail (and closer to it than
  // competing arrows). Reserve it together with the arrow rather than
  // scattering ambiguous numbers around the glyph afterwards.
  function badgeForArrow(a,segs,r,allPolys,circles,previous,bounds,strokeWidth,markerGap){
    const first=a.pts?.[0]||[a.x1,a.y1],next=a.pts?.[1]||[a.x2,a.y2];
    const angle=Math.atan2(next[1]-first[1],next[0]-first[0])+Math.PI;
    const distanceTo=(x,y,list)=>Math.min(...list.map(([p,q])=>pointToSegDist(x,y,...p,...q)));
    const base=r+markerGap+.16;
    for(const radius of [base,base+.52,base+1.05,base+1.65,base+2.1])for(const delta of [0,-.48,.48,-.95,.95,-1.45,1.45,-1.9,1.9,-2.3,2.3]){
      const x=first[0]+Math.cos(angle+delta)*radius,y=first[1]+Math.sin(angle+delta)*radius;
      if(!bounds(x,y,r+.13))continue;
      const own=distanceTo(x,y,segs);
      if(previous.some(s=>distanceTo(x,y,s)<own+.22))continue;
      if(circleViolatesHard(x,y,r+.13,allPolys,circles,[...previous,segs],strokeWidth/2+.30,.29,markerGap))continue;
      return{x,y,r,ownDistance:own};
    }
    return null;
  }
  function arrowWidth(scale){return Math.max(.27,Math.min(.42,scale*1.62));}
  function solveGlyphAnnotations(glyph, opts, sharedCtx) {
    const o=opts||{}, ctx=sharedCtx||{neighborPolys:[],placedCircles:[],placedArrowSegs:[]};
    const scale=glyph.scale||.2, strokeWidth=o.strokeWidth??1.04, aw=arrowWidth(scale);
    const clear=Math.max(.82, strokeWidth/2+aw/2+.45),
          arrowGap=aw+.45, markerGap=aw/2+.35;
    const polys=glyph.strokes.map(s=>sampleStrokePts(s.segs,32));
    const allPolys=polys.concat(ctx.neighborPolys||[]);
    const centroid=glyphCentroid(polys);
    const circles=ctx.placedCircles, arrSegs=ctx.placedArrowSegs;
    const unresolved=[], annotations=[], data=[];
    const numbered=Boolean(o.showArrows&&o.showMovementNumbers);
    let sequence=Number(o.movementNumberOffset)||0;
    const startR=Math.max(.56,Math.min(1.14,scale*3.5)), endR=startR*.87, numR=Math.max(1.10,Math.min(1.65,scale*5.6));
    const movementR=o.movementRadius||Math.max(1.12,Math.min(1.62,scale*5.4));
    const bounds=o.bounds;
    const circleBounds=(x,y,r)=>!bounds || (x-r>=bounds.x && y-r>=bounds.y && x+r<=bounds.x+bounds.w && y+r<=bounds.y+bounds.h);
    const arrowBounds=segs=>!bounds||segs.every(([a,b])=>[a,b].every(p=>circleBounds(p[0],p[1],aw/2)));
    function addMarker(item,key,p,r,kind) {
      const prev=circles.find(c=>c.glyph===glyph && dist(c.x,c.y,p[0],p[1])<.05);
      // Intentionally shared endpoints: render one glyph-local marker.
      if(prev){item[key]={x:p[0],y:p[1],r,sharedDuplicate:true};return;}
      item[key]={x:p[0],y:p[1],r};
      circles.push({x:p[0],y:p[1],r:r+(kind==='end'?.12:0),kind,glyph});
    }
    glyph.strokes.forEach((st,si)=>{
      const poly=polys[si], start=poly[0], end=poly.at(-1), total=polyArcLengths(poly).at(-1)||0;
      const closed=total>3 && dist(...start,...end)<.055;
      const motions=pedagogicalMovements(glyph,st,si);
      const item={strokeIndex:si,movementCount:motions.length,movements:motions,closed,arrows:[],arrow:null,startDot:null,endDot:null,closedMarker:null,number:null,movementNumbers:[],pointNumbers:[],penLift:null};
      const dot=total<Math.max(.9,scale*5);
      if(dot)item.pointSequence=++sequence;
      else for(const m of motions)m.sequenceNumber=++sequence;
      if(closed&&o.showStartDot&&o.showEndDot){
        item.closedMarker={x:start[0],y:start[1],r:startR*1.25,innerR:startR*.47};
        item.startDot={x:start[0],y:start[1],r:startR*.47,combined:true};
        item.endDot={x:start[0],y:start[1],r:startR*1.25,combined:true};
        circles.push({x:start[0],y:start[1],r:startR*1.25+.12,kind:'closed',glyph});
      }else{
        if(o.showStartDot)addMarker(item,'startDot',start,startR,'start');
        if(o.showEndDot&&!dot)addMarker(item,'endDot',end,endR,'end');
      }
      annotations.push(item);data.push({st,si,poly,start,end,total,dot,motions,item});
    });
    // Place the important directional guides first; order numbers must not displace them.
    for(const d of o.reversePlacement?[...data].reverse():data) {
      if(!o.showArrows||d.dot)continue;
      const others=polys.filter((_,i)=>i!==d.si).concat(ctx.neighborPolys||[]);
      for(const m of o.reversePlacement?[...d.motions].reverse():d.motions){
        const order=m.sequenceNumber;
        const spec=findMovementSpec(glyph,d.st.originalIndex??d.si,m.index);
        const isInterior=o.arrowPlacement==='interior';
        const pref=spec?.side??(glyph.ch==='M'?[-1,-1,-1,-1][m.index]:null);
        const sides=pref?(spec?.lockSide?[pref]:[pref,-pref]):[1,-1];
        const offsetList=isInterior?[0]:[clear*1.12,clear*1.48,clear*1.95,clear*2.45,clear*3.05,clear*3.8,clear*4.7,clear*5.8];
        const desired=Math.min(m.length*.78,Math.max(3.2,scale*25));
        const half=desired/2;
        const wing=Math.max(.78,Math.min(1.48,scale*5.6));
        const fracs=[spec?.frac??.5,.35,.65,.25,.75,.16,.84,.12,.88];
        const wins=[[.16,.68],[.23,.77],[.08,.50],[.38,.87],[.12,.42],[.55,.88],[.28,.57]];
        let best=null,bestScore=Infinity,bestSeg=null,bestBadge=null,fallback=null,fallbackScore=Infinity,fallbackSeg=null;
        for(const side of sides)for(const mag of offsetList){
          const off=side*mag;
          const candidates=m.isCurved?wins.map(([a,b])=>buildOffsetSubCurve(m,a,b,off,14)):fracs.flatMap(f=>[1,.72,.48].map(k=>buildStraightArrow(m,f,Math.min(half*k,m.length*Math.min(f,1-f)*.88),off)));
          for(const [ci,cand] of candidates.entries()) {
            if(!cand)continue;
            const span=polyArcLengths(cand.pts).at(-1)||0;
            if(span<Math.min(1.3,m.length*.5))continue;
            cand.wing=Math.min(wing,Math.max(.65,span*.38));cand.sw=aw;cand.movementIndex=m.index;cand.sequenceNumber=order;cand.exterior=!isInterior;
            const outward=dist(cand.cx,cand.cy,...centroid);
            const score=mag*2.8+(pref&&side!==pref?4:0)+ci*.48-outward*.18-Math.min(span,desired)*.75;
            if(score>=bestScore)continue;
            const sg=arrowSegments(cand);
            if(!arrowBounds(sg))continue;
            if(arrowViolatesHard(sg,d.poly,others,circles,arrSegs,{preferExt:!isInterior,minSelfClr:clear,minOtherClr:clear,minDotClr:markerGap,minArrowClr:arrowGap}))continue;
            // Keep a usable arrow even in very cramped configurations. A
            // missing badge is reported; it never receives an invented order.
            if(numbered){
              // A later arrow may not make an earlier badge ambiguous.
              if(circles.some(c=>c.kind==='movementNumber'&&sg.some(([p,q])=>pointToSegDist(c.x,c.y,...p,...q)<c.ownDistance+.22)))continue;
              if(score<fallbackScore){fallback=cand;fallbackSeg=sg;fallbackScore=score;}
              const badge=badgeForArrow(cand,sg,movementR,allPolys,circles,arrSegs,circleBounds,strokeWidth,markerGap);
              if(!badge)continue;
              bestBadge=badge;
            }
            best=cand;bestSeg=sg;bestScore=score;
          }
        }
        if(!best&&fallback){best=fallback;bestSeg=fallbackSeg;}
        if(best){
          d.item.arrows.push(best);d.item.arrow??=best;arrSegs.push(bestSeg);
          if(numbered){
            if(bestBadge){
              d.item.movementNumbers.push({x:bestBadge.x,y:bestBadge.y,r:bestBadge.r,label:String(order),movementIndex:m.index});
              circles.push({...bestBadge,r:bestBadge.r+.13,kind:'movementNumber',glyph});
            }else unresolved.push({kind:'movementNumber',glyphCh:glyph.ch,strokeIndex:d.si,movementIndex:m.index});
          }
        }else unresolved.push({kind:'arrow',glyphCh:glyph.ch,strokeIndex:d.si,movementIndex:m.index});
      }
    }
    // Numbers are placed by the first arrow or starting point, not by an unrelated segment.
    function placeCircleNear(p,r,t,preferArrow,kind) {
      const cand=[];
      if(preferArrow){
        const a=preferArrow;
        for(const off of [r+.9,r+1.6,r+2.6,r+3.7]){
          cand.push([a.x1-a.tx*off,a.y1-a.ty*off],[a.x1-a.ty*off,a.y1+a.tx*off],[a.x1+a.ty*off,a.y1-a.tx*off]);
        }
      }
      for(const m of [1.9,2.6,3.4,4.4,5.6])for(let i=0;i<16;i++){
        const angle=Math.atan2(t[1],t[0])+Math.PI+i*Math.PI/8;
        cand.push([p[0]+Math.cos(angle)*r*m,p[1]+Math.sin(angle)*r*m]);
      }
      for(const [x,y] of cand){
        if(!circleBounds(x,y,r)||circleViolatesHard(x,y,r,allPolys,circles,arrSegs,strokeWidth/2+.35,.35,markerGap))continue;
        circles.push({x,y,r,kind,glyph});return{x,y,r};
      }
      return null;
    }
    for(const d of data){
      d.item.arrows.sort((a,b)=>a.movementIndex-b.movementIndex);
      d.item.arrow=d.item.arrows[0]||null;
      d.item.movementNumbers.sort((a,b)=>a.movementIndex-b.movementIndex);
      const t=tangentAt(d.poly,1);
      if(numbered&&d.dot){
        const point=placeCircleNear(d.start,movementR,t,null,'pointNumber');
        if(point)d.item.pointNumbers.push({...point,label:String(d.item.pointSequence)});
        else unresolved.push({kind:'pointNumber',glyphCh:glyph.ch,strokeIndex:d.si});
      }
      if(o.showNumbers&&!numbered&&(glyph.strokes.length>1||o.alwaysShowStrokeNumber)){
        const n=placeCircleNear(d.start,numR,t,d.item.arrows[0],'number');
        if(n)d.item.number={...n,label:String((d.st.originalIndex??d.si)+1)};
        else unresolved.push({kind:'number',glyphCh:glyph.ch,strokeIndex:d.si});
      }
      if(o.showPenLift&&d.si<glyph.strokes.length-1){
        const n=placeCircleNear(d.end,.65,tangentAt(d.poly,d.poly.length-1),null,'lift');
        if(n)d.item.penLift=n;
        else unresolved.push({kind:'penLift',glyphCh:glyph.ch,strokeIndex:d.si});
      }
    }
    return {annotations,unresolved,collisionCount:unresolved.length,strokeCount:glyph.strokes.length,penLiftCount:Math.max(0,glyph.strokes.length-1),movementCount:annotations.reduce((s,x)=>s+x.movementCount,0),strokeWidth,arrowWidth:aw,interior:o.arrowPlacement==='interior'};
  }

  function resolveGlyphAnnotations(glyph,opts,sharedCtx){
    const o=opts||{};
    if(!o.showArrows||!o.showMovementNumbers)return solveGlyphAnnotations(glyph,o,sharedCtx);
    const ctx=sharedCtx||{neighborPolys:[],placedCircles:[],placedArrowSegs:[]};
    const fork=()=>({neighborPolys:ctx.neighborPolys||[],placedCircles:[...ctx.placedCircles],placedArrowSegs:[...ctx.placedArrowSegs]});
    const rank=r=>r.unresolved.filter(u=>u.kind==='arrow').length*3+r.unresolved.length;
    let best=null,chosen=null;
    const radius=Math.max(1.02,Math.min(1.24,(glyph.scale||.2)*5.15));
    for(const trial of [{},{reversePlacement:true},{movementRadius:radius},{movementRadius:radius,reversePlacement:true}]){
      const forked=fork(),r=solveGlyphAnnotations(glyph,{...o,...trial},forked);
      if(!best||rank(r)<rank(best)){best=r;chosen=forked;}
      if(!rank(best))break;
    }
    // The direction of writing is fundamental. If all compact numbered
    // variants leave an arrow out, recover the ordinary arrow solution
    // and add only badges that unambiguously fit next to their own arrow.
    if(best.unresolved.some(u=>u.kind==='arrow')){
      const forked=fork(),r=solveGlyphAnnotations(glyph,{...o,showMovementNumbers:false,showNumbers:false},forked);
      const ownPolys=glyph.strokes.map(s=>sampleStrokePts(s.segs,32)).concat(ctx.neighborPolys||[]);
      const allowed=(x,y,rad)=>!o.bounds||(x-rad>=o.bounds.x&&y-rad>=o.bounds.y&&x+rad<=o.bounds.x+o.bounds.w&&y+rad<=o.bounds.y+o.bounds.h);
      for(const item of r.annotations) for(const a of item.arrows){
        const own=arrowSegments(a);
        const others=[...ctx.placedArrowSegs,...r.annotations.flatMap(it=>it.arrows.filter(other=>other!==a).map(arrowSegments))];
        const badge=badgeForArrow(a,own,radius,ownPolys,forked.placedCircles,others,allowed,r.strokeWidth,r.arrowWidth/2+.35);
        if(badge){
          item.movementNumbers.push({x:badge.x,y:badge.y,r:badge.r,label:String(a.sequenceNumber),movementIndex:a.movementIndex});
          forked.placedCircles.push({...badge,r:badge.r+.13,kind:'movementNumber',glyph});
        }else r.unresolved.push({kind:'movementNumber',glyphCh:glyph.ch,strokeIndex:item.strokeIndex,movementIndex:a.movementIndex});
      }
      if(rank(r)<rank(best)){r.collisionCount=r.unresolved.length;best=r;chosen=forked;}
    }
    ctx.placedCircles.push(...chosen.placedCircles.slice(ctx.placedCircles.length));
    ctx.placedArrowSegs.push(...chosen.placedArrowSegs.slice(ctx.placedArrowSegs.length));
    return best;
  }
  function resolveWordAnnotations(text,x0,topY,styleName,fontSizeMm,charSpacing,wordSpacing,Glyphs,optsForGlyph,acceptCandidate){
    const baseCS=Number(charSpacing)||1;
    const first=Glyphs.layoutWord(text,x0,topY,styleName,fontSizeMm,baseCS,wordSpacing);
    // Resolve scopes exactly once; the same immutable options are reused for every attempt.
    const options=first.glyphs.map((g,i)=>typeof optsForGlyph==='function'?{...optsForGlyph(g,i)}:{...(optsForGlyph||{})});
    const guided=options.some(o=>o.showArrows||o.showNumbers||o.showStartDot||o.showEndDot||o.showPenLift||o.showMovementNumbers);
    let best=null,bestFits=false;
    const spacingAttempts=guided?[baseCS,baseCS*1.65,baseCS*2.4,baseCS*3.4]:[baseCS];
    if(options.some(o=>o.showMovementNumbers))spacingAttempts.push(baseCS*5,baseCS*7);
    for(const cs of spacingAttempts){
      const word=cs===baseCS?first:Glyphs.layoutWord(text,x0,topY,styleName,fontSizeMm,cs,wordSpacing);
      if(!guided){
        const gs=word.glyphs.map(g=>({glyph:g,resolved:{annotations:[],unresolved:[],strokeWidth:options[0]?.strokeWidth||1.04}}));
        return {word,glyphs:gs,charSpacingUsed:cs,unresolvedCount:0,validation:{ok:true,violations:[],arrowCount:0,circleCount:0}};
      }
      const polys=word.glyphs.map(g=>g.strokes.map(s=>sampleStrokePts(s.segs,32)));
      const placedCircles=[],placedArrowSegs=[];
      const gs=word.glyphs.map((g,i)=>({glyph:g,resolved:resolveGlyphAnnotations(g,options[i],{neighborPolys:polys.flatMap((p,j)=>j===i?[]:p),placedCircles,placedArrowSegs})}));
      const candidate={word,glyphs:gs,charSpacingUsed:cs,unresolvedCount:gs.reduce((a,g)=>a+g.resolved.unresolved.length,0)};
      candidate.validation=validateAnnotationGeometry(candidate);
      const fits=!acceptCandidate||acceptCandidate(candidate);
      if(!candidate.unresolvedCount&&candidate.validation.ok&&fits)return candidate;
      const score=candidate.unresolvedCount+candidate.validation.violations.length;
      if(!best||(fits&&!bestFits)||(fits===bestFits&&score<best.unresolvedCount+best.validation.violations.length)){
        best=candidate;bestFits=fits;
      }
    }
    return best;
  }
  /* Validador geométrico INDEPENDIENTE: audita todas las intersecciones reales de la palabra */
  function validateAnnotationGeometry(resolvedWord) {
    const violations = [];
    const circles = [];
    const arrows = [];
    const allPolys = [];

    resolvedWord.glyphs.forEach(({ glyph, resolved }) => {
      glyph.strokes.forEach((s) => allPolys.push({poly:sampleStrokePts(s.segs,48), width:resolved.strokeWidth||1.04, glyph}));
      resolved.annotations.forEach((it) => {
        if (it.closedMarker) circles.push({ x: it.closedMarker.x, y: it.closedMarker.y, r: it.closedMarker.r, label: `${glyph.ch}:closed` });
        else {
          if (it.startDot && !it.startDot.sharedDuplicate) circles.push({ x: it.startDot.x, y: it.startDot.y, r: it.startDot.r, label: `${glyph.ch}:start` });
          if (it.endDot && !it.endDot.sharedDuplicate) circles.push({ x: it.endDot.x, y: it.endDot.y, r: it.endDot.r, label: `${glyph.ch}:end` });
        }
        if (it.number) circles.push({ x: it.number.x, y: it.number.y, r: it.number.r, label: `${glyph.ch}:num${it.number.label}` });
        (it.movementNumbers||[]).forEach(n=>circles.push({x:n.x,y:n.y,r:n.r,label:`${glyph.ch}:movNum${n.label}`,isMovementNumber:true,ownArrow:it.arrows.find(a=>a.movementIndex===n.movementIndex)}));
        (it.pointNumbers||[]).forEach(n=>circles.push({x:n.x,y:n.y,r:n.r,label:`${glyph.ch}:pointNum${n.label}`}));
        if (it.penLift) circles.push({ x: it.penLift.x, y: it.penLift.y, r: it.penLift.r, label: `${glyph.ch}:lift` });
        (it.arrows || []).forEach((a, ai) => {
          arrows.push({ segs: arrowSegments(a), arrow: a, glyph, interior:resolved.interior, label: `${glyph.ch}:arr${ai}` });
        });
      });
    });

    // 1. Círculo vs Círculo
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) {
        const d = dist(circles[i].x, circles[i].y, circles[j].x, circles[j].y);
        if (d < circles[i].r + circles[j].r) {
          violations.push({ type: 'circle_overlap', a: circles[i].label, b: circles[j].label, dist: d });
        }
      }
    }

    // 2. Flecha vs Flecha (cuerpo y alas)
    for (let i = 0; i < arrows.length; i++) {
      for (let j = i + 1; j < arrows.length; j++) {
        const d = minDistSegsToSegs(arrows[i].segs, arrows[j].segs);
        if (d < ((arrows[i].arrow.sw||.35)+(arrows[j].arrow.sw||.35))/2+.18) {
          violations.push({ type: 'arrow_overlap', a: arrows[i].label, b: arrows[j].label, dist: d });
        }
      }
    }

    // 3. Flecha vs Círculo (números, puntos, levantamientos)
    for (const ar of arrows) {
      for (const c of circles) {
        for (const [p, q] of ar.segs) {
          const d = pointToSegDist(c.x, c.y, p[0], p[1], q[0], q[1]);
          if (d < c.r+(ar.arrow.sw||.35)/2-.015) {
            violations.push({ type: 'arrow_circle_overlap', a: ar.label, b: c.label, dist: d });
            break;
          }
        }
      }
    }

    // A badge must be associated with a single arrow, not hover closer to another.
    const distanceTo=(c,ss)=>Math.min(...ss.map(([p,q])=>pointToSegDist(c.x,c.y,...p,...q)));
    for(const c of circles.filter(c=>c.isMovementNumber)){
      const own=arrows.find(ar=>ar.arrow===c.ownArrow);
      if(!own||arrows.some(ar=>ar!==own&&distanceTo(c,ar.segs)<distanceTo(c,own.segs)+.12)){
        violations.push({type:'ambiguous_arrow_number',a:c.label});
      }
    }

    // Check full painted shaft/head against every writing path, including neighboring glyphs.
    for(const ar of arrows)for(const p of allPolys){
      if(ar.interior&&ar.glyph===p.glyph)continue;
      const d=minDistSegsToPolys(ar.segs,[p.poly]);
      if(d < (ar.arrow.sw||.35)/2+p.width/2+.20)
        violations.push({type:'arrow_trace_clearance',a:ar.label,b:p.glyph.ch,dist:d});
    }
    return {
      ok: violations.length === 0,
      violations,
      arrowCount: arrows.length,
      circleCount: circles.length
    };
  }

  /* Motor unificado de preescritura (comparte primitivas y closedMarker) */
  function resolvePrewritingAnnotations(paths,Glyphs,opts){
    const o=opts||{};
    if(!o.showArrows&&!o.showStartDot&&!o.showEndDot)return paths.map(()=>({startDot:null,endDot:null,closedMarker:null,arrows:[],unresolved:[]}));
    const parsed=paths.map(d=>Glyphs.parseStrokePath(d));
    const prePolys=parsed.map(s=>sampleStrokePts(s,20));
    const placed=[],markers=[];
    const items=prePolys.map((poly,i)=>{
      const item={startDot:null,endDot:null,closedMarker:null,arrows:[],unresolved:[]};
      const enabled=k=>o[k]&&(i===0||o.allPaths?.[k]||o.type==='shapes');
      const start=poly[0],end=poly.at(-1),closed=dist(...start,...end)<.05;
      if(closed&&enabled('showStartDot')&&enabled('showEndDot'))item.closedMarker={x:start[0],y:start[1],r:1.1,innerR:.48};
      else{
        if(enabled('showStartDot'))item.startDot={x:start[0],y:start[1],r:.85};
        if(enabled('showEndDot'))item.endDot={x:end[0],y:end[1],r:.76};
      }
      for(const c of [item.startDot,item.endDot,item.closedMarker])if(c)markers.push(c);
      return item;
    });
    for(let i=0;i<items.length;i++){
      const item=items[i],poly=prePolys[i],arcD=polyArcLengths(poly),len=arcD.at(-1)||0;
      if(!o.showArrows||len<=2||!(i===0||o.allPaths?.showArrows||o.type==='shapes'))continue;
      const whole={pts:poly,arcD,length:len};
      const makeMotion=segments=>{const pts=sampleStrokePts(segments,24),arcD=polyArcLengths(pts);return{pts,arcD,length:arcD.at(-1)||0};};
      // The first complete motif is the example. Never place a guide on an unrelated
      // later turn merely because there is more room there.
      const original=parsed[i];
      let plans;
      if(['wave','zigzag','loops'].includes(o.type))plans=original.slice(0,2).map(seg=>({m:makeMotion([seg]),f:.5}));
      else if(o.type==='arcs')plans=[{m:makeMotion([original[0]]),f:.30},{m:makeMotion([original[0]]),f:.70}];
      else if(o.type==='maze')plans=original.filter(seg=>dist(...seg.p0,...seg.p1)>3).map(seg=>({m:makeMotion([seg]),f:.5}));
      else if(o.type==='shapes'&&original.every(seg=>seg.type==='L'))plans=original.map(seg=>({m:makeMotion([seg]),f:.5}));
      else plans=[{m:whole,f:o.type==='spiral'?.86:len>44?.07:.40}];
      for(const {m,f} of plans){
        let best=null,score=Infinity,bestSegs=null;
        for(const f0 of [f,f+.1,f-.1,f+.21,f-.21].filter(v=>v>.035&&v<.975))
          for(const side of [-1,1])for(const mag of o.arrowPlacement==='interior'?[0]:[1.65,2.12,2.9,3.7,4.5]){
          const v=mag+Math.abs(f-f0)*12;if(v>=score)continue;
          const half=Math.min(.30,2.1/m.length);
          const a=buildOffsetSubCurve(m,Math.max(.015,f0-half),Math.min(.985,f0+half),side*mag,8);
          if(!a)continue;
          const span=polyArcLengths(a.pts).at(-1)||0;
          if(span<1.6||Math.abs(angleDiff(Math.atan2(a.y2-a.y1,a.x2-a.x1),a.angle))>1.05)continue;
          a.sw=.34;a.wing=.92;
          const sg=arrowSegments(a);
          const b=o.bounds;if(b&&sg.some(seg=>seg.some(p=>p[0]<b.x+.2||p[0]>b.x+b.w-.2||p[1]<b.y+.2||p[1]>b.y+b.h-.2)))continue;
          const obstacle=o.arrowPlacement==='interior'?prePolys.filter((_,j)=>j!==i):prePolys;
          if(minDistSegsToPolys(sg,obstacle,1.05)<1.05)continue;
          if(placed.some(p=>minDistSegsToSegs(sg,p,.78)<.78))continue;
          if(markers.some(c=>sg.some(([a,b])=>pointToSegDist(c.x,c.y,...a,...b)<c.r+.4)))continue;
          best=a;bestSegs=sg;score=v;
        }
        if(best){item.arrows.push(best);placed.push(bestSegs);}
        else item.unresolved.push({kind:'arrow',index:i});
      }
    }
    return items;
  }

  const API = {
    shouldShowGuideItem,
    resolveGlyphAnnotations,
    resolveWordAnnotations,
    resolvePrewritingAnnotations,
    validateAnnotationGeometry,
    validateGlyphContinuity,
    decomposeMovements,
    pedagogicalMovements,
    countArrowMovements,
    arrowWidth,
    sampleStrokePts,
    evalSeg,
    arrowSegments
  };
  root.Trazo = root.Trazo || {};
  root.Trazo.Annotations = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
