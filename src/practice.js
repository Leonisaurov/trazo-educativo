/* Trazo — Modo de práctica digital con Pointer Events y soporte de presión */
(function (root) {
  function createPracticeController(canvas, opts) {
    const ctx = canvas.getContext('2d');
    const state = {
      tool: 'pen',
      color: (opts && opts.color) || '#3D7A68',
      size: (opts && opts.size) || 5,
      drawing: false,
      strokes: [],
      currentStroke: null
    };

    let rect=null, activePointer=null;
    function resize() {
      rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
      if(canvas.width===w&&canvas.height===h)return;
      canvas.width=w;canvas.height=h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function redraw() {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      for (const s of state.strokes) drawStroke(s);
      if (state.currentStroke) drawStroke(state.currentStroke);
    }

    function drawStroke(s) {
      if (!s.pts.length) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = s.color;
      }
      if (s.pts.length === 1) {
        const p = s.pts[0];
        ctx.fillStyle = s.tool === 'eraser' ? 'rgba(0,0,0,1)' : s.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (s.size * p.p) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        for (let i = 1; i < s.pts.length; i++) {
          const p0 = s.pts[i - 1], p1 = s.pts[i];
          ctx.lineWidth = Math.max(1.2, s.size * ((p0.p + p1.p) / 2));
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function pt(e) {
      const bounds = rect || canvas.getBoundingClientRect();
      const pressure = e.pressure && e.pressure > 0 ? Math.max(0.4, Math.min(1.6, e.pressure * 1.3)) : 1.0;
      return { x: e.clientX - bounds.left, y: e.clientY - bounds.top, p: pressure };
    }

    function onDown(e) {
      if(state.drawing)return;
      e.preventDefault();rect=canvas.getBoundingClientRect();activePointer=e.pointerId;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      state.drawing = true;
      state.currentStroke = { tool: state.tool, color: state.color, size: state.tool === 'eraser' ? state.size * 3.5 : state.size, pts: [pt(e)] };
      drawStroke(state.currentStroke);
    }

    function onMove(e) {
      if (!state.drawing || !state.currentStroke || e.pointerId!==activePointer) return;
      e.preventDefault();
      const stroke=state.currentStroke;
      const incoming=e.getCoalescedEvents?.()||[];
      const events=incoming.length?incoming:[e];
      const segment=[stroke.pts[stroke.pts.length-1]];
      for(const ev of events){const p=pt(ev),last=segment[segment.length-1];if(p.x===last.x&&p.y===last.y)continue;stroke.pts.push(p);segment.push(p);}
      if(segment.length>1)drawStroke({...stroke,pts:segment});
    }

    function onUp(e) {
      if (!state.drawing || e.pointerId!==activePointer) return;
      activePointer=null;
      state.drawing = false;
      if (state.currentStroke && state.currentStroke.pts.length) {
        state.strokes.push(state.currentStroke);
      }
      state.currentStroke = null;
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return {
      resize,
      setTool(tool) { state.tool = tool; },
      setColor(c) { state.color = c; state.tool = 'pen'; },
      setSize(sz) { state.size = Number(sz) || 5; },
      undo() { state.strokes.pop(); redraw(); },
      clear() { state.strokes = []; state.currentStroke = null; redraw(); },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
      }
    };
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.Practice = { createPracticeController };
})(typeof window !== 'undefined' ? window : globalThis);
