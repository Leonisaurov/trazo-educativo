/* Trazo — Motor de distribución y paginación v2
 * - NO sobrescribe las guías explícitas del usuario (corrige bug de indicaciones ausentes en filas 3+).
 * - Calcula la altura real del encabezado únicamente según los campos visibles (cero espacio desperdiciado).
 * - Soporta cuadernillos multipágina con primera página completa, continuación ligera y práctica independiente.
 */
(function (root) {
  function getDeps() {
    const T = root.Trazo || {};
    return {
      Glyphs: T.Glyphs,
      Model: T.Model,
      Prewriting: T.Prewriting,
      Annotations: T.Annotations
    };
  }

  function maskWordForReconstruction(word, seed) {
    if (word.length <= 2) return word;
    const chars = Array.from(word);
    let masked = 0;
    for (let i = 1; i < chars.length; i++) {
      if (chars[i] !== ' ' && ((i + seed) % 2 === 1)) {
        chars[i] = '_';
        masked++;
      }
    }
    if (!masked && chars.length > 1) chars[chars.length - 1] = '_';
    return chars.join('');
  }

  function wrapTextToLines(text, maxW, style, fontSizeMm, cs, ws, Glyphs) {
    const rawLines = text.normalize('NFC').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    for (const raw of rawLines) {
      const lineStart=out.length;
      const trimmed = raw.trim();
      if (!trimmed) { out.push(''); continue; }
      const words = trimmed.split(/\s+/).flatMap(w=>{
        if(Glyphs.measureText(w,style,fontSizeMm,cs,ws)<=maxW)return [w];
        const parts=[];let part='';
        for(const c of Array.from(w)){if(part&&Glyphs.measureText(part+c,style,fontSizeMm,cs,ws)>maxW-2){parts.push(part);part='';}part+=c;}
        if(part)parts.push(part);return parts;
      });
      let line = '';
      for (const w of words) {
        const cand = line ? line + ' ' + w : w;
        const mw = Glyphs.measureText(cand, style, fontSizeMm, cs, ws);
        if (mw <= maxW || !line) line = cand;
        else { out.push(line); line = w; }
      }
      if (line) out.push(line);
      // Balance standalone letter/number sequences across the required number
      // of lines when groups of similar size fit. This avoids isolated final
      // symbols without shrinking the agreed writing size.
      const groups=out.length-lineStart;
      if(words.length>3&&groups>1&&words.every(w=>Array.from(w).length===1)){
        const balanced=[],base=Math.floor(words.length/groups),extra=words.length%groups;
        let cursor=0;
        for(let i=0;i<groups;i++){
          const n=base+(i<extra?1:0);
          balanced.push(words.slice(cursor,cursor+n).join(' '));cursor+=n;
        }
        if(balanced.every(ln=>ln&&Glyphs.measureText(ln,style,fontSizeMm,cs,ws)<=maxW))
          out.splice(lineStart,groups,...balanced);
      }
    }
    return out;
  }

  function resolvePattern(state, trimmed) {
    if (state.pattern !== 'auto') return state.pattern;
    if (!trimmed) return 'independent';
    if (trimmed.includes('\n')) return 'vertical';
    const words = trimmed.split(/\s+/);
    if (words.length === 1 && trimmed.length <= 12) return 'imitation';
    if (words.length <= 4 && trimmed.length <= 28) return 'vertical';
    return 'independent';
  }

  function shouldRepeatOnPage(rule, pageNum, totalPages) {
    if (rule === 'none') return false;
    if (rule === 'all') return true;
    if (rule === 'first') return pageNum === 1;
    if (rule === 'last') return pageNum === totalPages;
    return pageNum === 1;
  }

  function getVisibleStudentFields(state) {
    const hf = state.headerFields || {};
    const defs = [
      { key: 'name', labelEs: 'Nombre:', labelEn: 'Name:', value: state.studentName || '', weight: 2.0 },
      { key: 'date', labelEs: 'Fecha:', labelEn: 'Date:', value: state.studentDate || '', weight: 1.0 },
      { key: 'grade', labelEs: 'Grado:', labelEn: 'Grade:', value: state.studentGrade || '', weight: 0.9 },
      { key: 'group', labelEs: 'Grupo:', labelEn: 'Group:', value: state.studentGroup || '', weight: 0.9 },
      { key: 'school', labelEs: 'Escuela:', labelEn: 'School:', value: state.studentSchool || '', weight: 1.8 },
      { key: 'teacher', labelEs: 'Maestro:', labelEn: 'Teacher:', value: state.studentTeacher || '', weight: 1.5 },
      { key: 'subject', labelEs: 'Materia:', labelEn: 'Subject:', value: state.studentSubject || '', weight: 1.2 },
      { key: 'activity', labelEs: 'Actividad:', labelEn: 'Activity:', value: state.studentActivity || '', weight: 1.2 },
      { key: 'roll', labelEs: 'N.º lista:', labelEn: 'No.:', value: state.studentRoll || '', weight: 0.8 },
      { key: 'custom', labelEs: (state.customFieldLabel || 'Campo:'), labelEn: (state.customFieldLabel || 'Field:'), value: state.customFieldValue || '', weight: 1.2 }
    ];
    return defs.filter((d) => hf[d.key]);
  }

  function computeHeaderLayout(state, pageNum, totalPages, pageOverride) {
    if (!state.showHeader || (pageOverride && pageOverride.hideHeader)) {
      return { height: 0, showTitle: false, showInstructions: false, showFields: false, fields: [], compact: false };
    }
    const hf = state.headerFields || {};
    const rep = state.pageRepeat || {};
    const wantTitle = Boolean(hf.title) && shouldRepeatOnPage(rep.title || 'all', pageNum, totalPages);
    const wantInstr = Boolean(hf.instructions) && state.instructionMode !== 'none' && shouldRepeatOnPage(rep.instructions || 'first', pageNum, totalPages);
    const fields = shouldRepeatOnPage(rep.headerFields || 'first', pageNum, totalPages) ? getVisibleStudentFields(state) : [];
    const wantFields = fields.length > 0;

    if (!wantTitle && !wantInstr && !wantFields) {
      return { height: 0, showTitle: false, showInstructions: false, showFields: false, fields: [], compact: false };
    }

    const compact = pageNum > 1 && !wantInstr && !wantFields;
    let h = 0;
    if (wantTitle) h += compact ? 7.0 : 6.2;
    if (wantInstr) h += (state.instructionMode === 'both' ? 8.2 : state.instructionMode === 'pictograms' ? 6.2 : 4.8);
    if (wantFields) {
      // Agrupar campos en filas de máximo 3
      const numRows = Math.ceil(fields.length / 3);
      h += numRows * 5.8 + 1.2;
    }
    if (h > 0) h += 1.6;
    return { height: h, showTitle: wantTitle, showInstructions: wantInstr, showFields: wantFields, fields, compact };
  }

  function guideOpts(state, glyph, ctx, seen, Ann, mode) {
    const guides=state.guides||{};
    const show=(key)=>Ann.shouldShowGuideItem(guides[key],glyph,seen[key],ctx);
    // The first appearance in a banner and the first appearance in a row are separate contexts.
    const dot=Math.max(.2,Number(state.dotSize)||.52);
    const arrows=show('arrows');
    return {arrowPlacement:state.arrowPlacement||'exterior',showArrows:arrows,showNumbers:show('numbers'),
      showStartDot:show('startDot'),showEndDot:show('endDot'),showPenLift:show('penLift'),showMovementNumbers:arrows&&Boolean(state.showMovementNumbers),
      strokeWidth:mode==='solid'?dot*1.85:mode==='outline'?dot*2.9:mode==='dots'?dot*2:dot*1.75};
  }
  function seenSets(){return Object.fromEntries(['arrows','numbers','startDot','endDot','penLift'].map(k=>[k,new Set()]));}
  function hasGuide(o){return o.showArrows||o.showNumbers||o.showStartDot||o.showEndDot||o.showPenLift||o.showMovementNumbers;}
  function boundsOf(rw,Ann){
    let lo=Infinity,hi=-Infinity,top=Infinity,bottom=-Infinity;
    const include=(x,y,r=0)=>{lo=Math.min(lo,x-r);hi=Math.max(hi,x+r);top=Math.min(top,y-r);bottom=Math.max(bottom,y+r);};
    for(const {glyph,resolved:r} of rw.glyphs){
      for(const s of glyph.strokes)for(const pt of Ann.sampleStrokePts(s.segs,24))include(...pt,(r.strokeWidth||1)/2);
      for(const a of r.annotations){
        for(const c of [a.closedMarker,a.startDot,a.endDot,a.number,a.penLift,...(a.movementNumbers||[]),...(a.pointNumbers||[])])if(c)include(c.x,c.y,c.r+.18);
        for(const x of a.arrows||[])for(const [p,q] of Ann.arrowSegments(x)){include(...p,(x.sw||.35)/2);include(...q,(x.sw||.35)/2);}
      }
    }
    for(const c of rw.word.connectors||[])for(const pt of Ann.sampleStrokePts(c.segs,24))include(...pt,.6);
    if(!Number.isFinite(lo))return{x:0,y:0,w:0,h:0,right:0,bottom:0};
    return{x:lo,y:top,w:hi-lo,h:bottom-top,right:hi,bottom};
  }
  function shiftWord(rw,dx,dy){
    // Move final primitives, not recompute the annotation solver or scopes.
    const seen=new WeakSet();
    function point(p){if(p&&!seen.has(p)){seen.add(p);p[0]+=dx;p[1]+=dy;}}
    function circle(c){if(c&&!seen.has(c)){seen.add(c);c.x+=dx;c.y+=dy;}}
    function stroke(s){
      for(const seg of s.segs)for(const k of ['p0','p1','pc','c1','c2'])if(seg[k])point(seg[k]);
      s.d=root.Trazo.Glyphs.segsToSvgD(s.segs);
    }
    for(const g of rw.word.glyphs){
      g.x+=dx;g.topY+=dy;for(const s of g.strokes)stroke(s);
    }
    for(const c of rw.word.connectors||[])stroke(c);
    for(const {resolved:r} of rw.glyphs)for(const a of r.annotations){
      for(const c of [a.closedMarker,a.startDot,a.endDot,a.number,a.penLift,...(a.movementNumbers||[]),...(a.pointNumbers||[])])circle(c);
      for(const ar of a.arrows||[]){
        if(seen.has(ar))continue;seen.add(ar);
        ar.x1+=dx;ar.x2+=dx;ar.cx+=dx;ar.y1+=dy;ar.y2+=dy;ar.cy+=dy;
        for(const p of ar.pts||[])point(p);
      }
      for(const m of a.movements||[]) {point(m.start);point(m.end);point(m.mid);for(const p of m.pts||[])point(p);}
    }
    return rw;
  }
  function teachingSpec(text,state,width,height,Glyphs,Ann){
    if(!state.showModelBanner||!text||state.customFontFamily)return null;
    const phrase=text.split(/\n/)[0].trim().normalize('NFC');
    const chars=Array.from(phrase).filter(c=>c!==' ');
    if(chars.length>18)return null;
    const seen=seenSets(),cols=Math.max(1,Math.min(7,Math.floor(width/25)));
    const lines=[[]];
    for(const c of chars){
      const g=Glyphs.layoutWord(c,0,0,state.style,18,1,1).glyphs[0];
      if(!g)continue;
      const o=guideOpts(state,g.ch,{inBanner:true,rowPracticeIdx:-1,itemIdx:0},seen,Ann,'solid');
      const split=o.showNumbers&&g.strokes.length>1;
      const group=split?g.strokes.map((_,i)=>({ch:g.ch,stage:i,total:g.strokes.length,opts:o})):
        [{ch:g.ch,stage:null,total:g.strokes.length,opts:o}];
      if(lines.at(-1).length&&lines.at(-1).length+group.length>cols)lines.push([]);
      lines.at(-1).push(...group);
    }
    if(!lines[0].length)return null;
    const modelSize=Math.max(5,Math.min(12,(width-12)/Math.max(1,Glyphs.measureText(phrase,state.style,1,1,1))));
    const modelH=modelSize*Glyphs.METRICS.height/Glyphs.METRICS.capToBase+3;
    const rows=lines.length,cellH=Math.min(rows>2?29:38,Math.max(26,(height*.43-modelH-5)/rows));
    if(rows*cellH+modelH+4>height*.57)return null;
    const entries=lines.flatMap((row,r)=>row.map((e,col)=>({...e,row:r,col,cols:row.length})));
    return {entries,cols,rows,cellH,modelSize,modelH,phrase,h:rows*cellH+modelH+4};
  }
  function buildTeaching(b,spec,state,Glyphs,Ann){
    const cells=[],cellW=(b.w-4)/Math.max(...spec.entries.map(e=>e.cols));
    const modelW=Glyphs.measureText(spec.phrase,state.style,spec.modelSize,1,1);
    b.model=Glyphs.layoutWord(spec.phrase,b.x+(b.w-modelW)/2,b.y+1,state.style,spec.modelSize,1,1);
    spec.entries.forEach((e,i)=>{
      const x=b.x+2+(b.w-4-e.cols*cellW)/2+e.col*cellW,y=b.y+2+spec.modelH+e.row*spec.cellH;
      const box={x:x+.4,y:y+.4,w:cellW-.8,h:spec.cellH-.8};
      let best=null;
      // Each cell uses a generous writing size and geometrically reserved label margin.
      for(const size of [Math.min(21,(box.h-13)*.78,(box.w-7)*.88),Math.min(17,(box.h-15)*.72,(box.w-9)*.83),Math.min(13,(box.h-15)*.68)]){
        if(size<5)continue;
        const local=Glyphs.layoutWord(e.ch,0,0,state.style,size,1,1);
        const full=local.glyphs[0];if(!full)continue;
        const centerX=box.x+(box.w-full.width)/2;
        const centerY=box.y+5+(box.h-6-Glyphs.METRICS.height*full.scale)/2;
        const whole=Glyphs.layoutWord(e.ch,centerX,centerY,state.style,size,1,1);
        const all=whole.glyphs[0];
        const glyph=e.stage===null?all:{...all,strokes:[{...all.strokes[e.stage],originalIndex:e.stage}]};
        const o={...e.opts,strokeWidth:.68,bounds:{x:box.x+1,y:box.y+5,w:box.w-2,h:box.h-6}};
        if(e.stage!==null){o.showNumbers=false;o.showPenLift=false;o.alwaysShowStrokeNumber=false;o.movementNumberOffset=Ann.countArrowMovements(all,e.stage);}
        const previous=e.stage===null?[]:all.strokes.slice(0,e.stage);
        const resolved=Ann.resolveGlyphAnnotations(glyph,o,{neighborPolys:previous.map(st=>Ann.sampleStrokePts(st.segs,32)),placedCircles:[],placedArrowSegs:[]});
        const check={word:{glyphs:[glyph],connectors:[],width:glyph.width},glyphs:[{glyph,resolved}]};
        const validation=Ann.validateAnnotationGeometry(check);
        const score=resolved.unresolved.length+validation.violations.length;
        const result={box,glyph,resolved,previous,stage:e.stage,total:e.total,ch:e.ch,score,validation};
        if(!best||score<best.score)best=result;
        if(!score)break;
      }
      if(best)cells.push(best);
    });
    return cells;
  }
  function preparePageGeometry(page,state,teaching,Glyphs,Ann,Prewriting,seen,wordCache,charCache){
    const warnings=[],seenPrewriting=new Set();
    if(page.banner&&teaching){
      page.banner.cells=buildTeaching(page.banner,teaching,state,Glyphs,Ann);
      for(const c of page.banner.cells)if(c.score)warnings.push({kind:'teaching',char:c.ch,count:c.score});
    }
    const fontSizeMm=Math.max(5,Math.min(36,Number(state.fontSizeMm)||13));
    for(const row of page.rows){
      if(row.kind==='prewriting'){
        const pw=Prewriting.buildPath(row.preType,row.x,row.y+row.h*.08,row.w,row.h*.84);
        const firstType=!seenPrewriting.has(row.preType);seenPrewriting.add(row.preType);
        const o=guideOpts(state,'pw',{inBanner:firstType,rowPracticeIdx:row.rowPracticeIdx,itemIdx:0},seen,Ann,row.mode);
        const allPaths={showArrows:['all','allRows'].includes(state.guides?.arrows?.scope),showStartDot:['all','allRows'].includes(state.guides?.startDot?.scope),showEndDot:['all','allRows'].includes(state.guides?.endDot?.scope)};
        row.prewriting={paths:pw.paths,annotations:Ann.resolvePrewritingAnnotations(pw.paths,Glyphs,{...o,allPaths,type:row.preType,bounds:{x:row.x,y:row.y-2,w:row.w,h:row.h+4}})};
        for(const a of row.prewriting.annotations)if(a.unresolved?.length)warnings.push({kind:'prewriting',type:row.preType,count:a.unresolved.length});
        continue;
      }
      if(row.kind!=='text'||!row.items||state.customFontFamily)continue;
      const candidates=row.items.map((item,i)=>{
        const context={inBanner:false,rowPracticeIdx:row.rowPracticeIdx,itemIdx:i};
        let chars=charCache.get(item.text);
        if(!chars){
          const word=Glyphs.layoutWord(item.text,0,0,state.style,fontSizeMm,state.charSpacing,state.wordSpacing);
          const firstSpace=word.text.indexOf(' ');
          chars=word.glyphs.map(g=>({ch:g.ch,wordIdx:firstSpace>=0&&g.sourceIndex>firstSpace?1:0}));
          if(charCache.size<256)charCache.set(item.text,chars);
        }
        const opts=chars.map(({ch,wordIdx})=>guideOpts(state,ch,{...context,wordIdx},seen,Ann,item.mode));
        const maxGuideWidth=opts.some(o=>o.showMovementNumbers)?Math.max(1,row.w-2):null;
        const key=JSON.stringify([state.style,fontSizeMm,state.charSpacing,state.wordSpacing,item.text,item.mode,opts,maxGuideWidth]);
        let rw;
        let bounding;
        if(typeof structuredClone==='function'&&wordCache.has(key)){
          const cached=wordCache.get(key);wordCache.delete(key);wordCache.set(key,cached);rw=structuredClone(cached.rw);bounding=cached.bounds;
        }else{
          rw=Ann.resolveWordAnnotations(item.text,0,0,state.style,fontSizeMm,state.charSpacing,state.wordSpacing,Glyphs,(_g,i)=>opts[i],
            maxGuideWidth===null?null:candidate=>boundsOf(candidate,Ann).w<=maxGuideWidth);
          bounding=boundsOf(rw,Ann);
          if(typeof structuredClone==='function'){if(wordCache.size>=96)wordCache.delete(wordCache.keys().next().value);wordCache.set(key,{rw:structuredClone(rw),bounds:bounding});}
        }
        return {...item,rw,bounds:bounding};
      });
      const guided=candidates.some(c=>c.rw.glyphs.some(g=>g.resolved.annotations.some(a=>a.arrows.length||a.startDot||a.endDot||a.number||a.closedMarker)));
      let cursor=row.x;
      const repeated=candidates.length>1&&candidates.every(c=>c.text===candidates[0].text);
      row.renderItems=[];
      for(const c of candidates){
        let dx=guided?cursor-c.bounds.x+1:row.x+c.relX;
        // Never draw a repeated model outside a row. Repetitions are expendable, user text is not.
        if(dx+c.bounds.right>row.x+row.w){
          if(repeated&&row.renderItems.length)break;
          dx=Math.min(dx,row.x+row.w-c.bounds.right-1);
          if(dx+c.bounds.x<row.x-.2){warnings.push({kind:'width',text:c.text}); dx=row.x-c.bounds.x;}
        }
        shiftWord(c.rw,dx,row.y);
        row.renderItems.push({text:c.text,mode:c.mode,opacity:c.opacity,resolved:c.rw});
        cursor=dx+c.bounds.right+Math.max(3,fontSizeMm*.45);
        if(c.rw.unresolvedCount||!c.rw.validation.ok)warnings.push({kind:'practice',text:c.text,count:c.rw.unresolvedCount+c.rw.validation.violations.length});
      }
    }
    return warnings;
  }

  const sharedWordCache = new Map();
  function buildDocument(state, options={}) {
    const { Glyphs, Model, Prewriting, Annotations } = getDeps();
    const { widthMm, heightMm } = Model.getPageDimensions(state);
    const wideDecor=(state.decorLayout==='wide'||state.decorWide)&&state.decorTheme!=='none'&&state.printMode!=='minimal'&&Number(state.decorIntensity)>0;
    const coloringDecor=state.decorLayout==='coloring'&&state.decorTheme!=='none'&&state.printMode!=='minimal'&&Number(state.decorIntensity)>0;
    const minMargin=wideDecor?18:4;
    const artMargin=Math.min(34,Math.max(12,heightMm*.15));
    const mt = Math.max(coloringDecor?artMargin:minMargin, Number(state.marginTop) || 12);
    const mb = Math.max(coloringDecor?artMargin:minMargin, Number(state.marginBottom) || 12);
    const ml = Math.max(minMargin, Number(state.marginLeft) || 12);
    const mr = Math.max(minMargin, Number(state.marginRight) || 12);

    const contentX = ml;
    const contentW = Math.max(40, widthMm - ml - mr);
    const hasDecor = state.printMode !== 'minimal' && state.decorTheme !== 'none' && (Number(state.decorIntensity) || 0) > 0;
    const rewardReserve = (state.decorRowEnd && hasDecor) ? 8 : 0;
    const usableW = Math.max(30, contentW - rewardReserve);

    const fontSizeMm = Math.max(5, Math.min(36, Number(state.fontSizeMm) || 13));
    const scale = fontSizeMm / Glyphs.METRICS.capToBase;
    const lineH = Glyphs.METRICS.height * scale;
    const guidesInRows = !state.customFontFamily && Object.values(state.guides||{}).some(g=>g.enabled&&!['none','bannerOnly'].includes(g.scope));
    const rowGap = Math.max(guidesInRows?12:2, Number(state.rowGapMm) || 6.5);
    const rowPitch = lineH + rowGap;

    const trimmed = (state.text || '').trim();
    const pattern = resolvePattern(state, trimmed);
    const baseMode = state.traceMode || 'dots';
    const cs = Number(state.charSpacing) || 1;
    const ws = Number(state.wordSpacing) || 1;

    // Estimar total de páginas para evaluar reglas de repetición 'last'
    const exactRows = Math.max(0, Math.min(200, Math.floor(Number(state.writingRows) || 0)));
    const autoFill = !exactRows && state.fillPage !== false;
    const targetPages = exactRows ? 1 : Math.max(1, Math.min(40, Math.floor(Number(state.targetPages) || 1)));
    const extraPagesDef = Array.isArray(state.extraPages) ? state.extraPages : [];

    const teaching=Annotations?teachingSpec(trimmed,state,contentW,heightMm-mt-mb,Glyphs,Annotations):null;
    const bannerDesiredH=teaching?teaching.h+2.5:0;
    const legendDesiredH = (state.showLegend && !state.customFontFamily) ? 6.5 : 0;

    const footerActive = Boolean(state.showFooter || state.showPageNumbers);
    const footerH = footerActive ? 6.5 : 0;
    const drawBoxH = state.showDrawBox ? 30 : 0;
    const bottomLimit = heightMm - mb - footerH;
    const guideInset = guidesInRows ? 3 : 0;
    function pageMetrics(pNum, reserveDrawing=false) {
      const pOv=state.pageOverrides?.[pNum] || {};
      const estTotal=Math.max(pNum,targetPages,extraPagesDef.length+pNum);
      const hInfo=computeHeaderLayout(state,pNum,estTotal,pOv);
      const wantBanner=bannerDesiredH>0&&!pOv.hideBanner&&shouldRepeatOnPage(state.pageRepeat?.banner||'first',pNum,estTotal);
      const bH=wantBanner?bannerDesiredH:0;
      const wantLegend=legendDesiredH>0&&!pOv.hideLegend&&(pNum===1||pOv.showLegend);
      const lH=wantLegend?legendDesiredH:0;
      const topY=mt+hInfo.height+bH+lH;
      const cap=Math.max(1,Math.floor((bottomLimit-(reserveDrawing?drawBoxH:0)-topY+rowGap-guideInset)/rowPitch));
      return {pOv,hInfo,wantBanner,bH,wantLegend,lH,topY,cap};
    }
    const firstPageRowsCap=pageMetrics(1).cap;

    function repeatAcross(unit, mode, opacity) {
      const uw = Glyphs.measureText(unit, state.style, fontSizeMm, cs, ws);
      const gap = Math.max(fontSizeMm * 0.62, 5);
      const items = [];
      if (uw <= 0) return items;
      let x = 0;
      const maxReps = state.repetitions > 0 ? state.repetitions : 99;
      while (items.length < maxReps && (items.length === 0 || x + uw <= usableW + 0.5)) {
        // NUNCA poner showGuide: false aquí — las guías las decide el usuario en Annotations
        items.push({ text: unit, relX: x, mode, opacity });
        x += uw + gap;
      }
      return items;
    }

    // Construcción de filas de práctica
    const rows = [];
    if ((state.includePrewriting || state.practiceGoal === 'prewriting') && Prewriting) {
      for (const pType of Model.getPrewritingSequence(state)) {
        rows.push({ kind: 'prewriting', preType: pType, mode: baseMode === 'solid' ? 'dots' : baseMode, opacity: state.traceOpacity });
      }
    }

    if (trimmed) {
      if (pattern === 'decomposition') {
        const primary = trimmed.replace(/\s+/g,' ');
        const letters = Array.from(primary).filter((c) => c !== ' ');
        const primaryLines=wrapTextToLines(primary,usableW,state.style,fontSizeMm,cs,ws,Glyphs);
        for(const line of primaryLines)rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: 'solid', opacity: 0.92 }], isModelRow: true });
        for (const ch of letters) {
          rows.push({ kind: 'text', items: repeatAcross(ch, baseMode, state.traceOpacity) });
        }
        const syls = primary.split(' ').flatMap(word=>Glyphs.splitSyllables(word));
        if(syls.length>1){
          const syllableLines=wrapTextToLines(syls.join('  '),usableW,state.style,fontSizeMm,cs,ws,Glyphs);
          for(const line of syllableLines)rows.push({kind:'text',items:repeatAcross(line,baseMode,state.traceOpacity)});
        }
        for(const line of primaryLines){
          rows.push({ kind: 'text', items: repeatAcross(line, baseMode, state.traceOpacity) });
          rows.push({ kind: 'text', items: repeatAcross(line, baseMode, Math.max(0.28, state.traceOpacity * 0.48)) });
        }
        rows.push({ kind: 'blank' });
      } else if (pattern === 'chars') {
        const chars = Array.from(trimmed.replace(/\s+/g, ''));
        for (const ch of chars) {
          rows.push({ kind: 'text', items: repeatAcross(ch, baseMode, state.traceOpacity) });
        }
      } else if (pattern === 'syllables') {
        for (const w of trimmed.split(/\s+/)) {
          for (const s of Glyphs.splitSyllables(w)) {
            rows.push({ kind: 'text', items: repeatAcross(s, baseMode, state.traceOpacity) });
          }
        }
      } else if (pattern === 'reconstruction') {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        lines.forEach((line, idx) => {
          rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: baseMode, opacity: state.traceOpacity }] });
          const masked = line.split(/\s+/).map((w, wi) => maskWordForReconstruction(w, wi + idx)).join(' ');
          rows.push({ kind: 'text', items: [{ text: masked, relX: 0, mode: 'solid', opacity: 0.85 }], isReconstruction: true });
        });
      } else if (pattern === 'imitation') {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        for (const line of lines) {
          const uw = Glyphs.measureText(line, state.style, fontSizeMm, cs, ws);
          if (uw < usableW * 0.44 && lines.length === 1) {
            rows.push({ kind: 'text', items: repeatAcross(line, 'solid', 0.92), isModelRow: true });
            const needed = 1;
            for (let k = 0; k < needed; k++) {
              rows.push({ kind: 'text', items: repeatAcross(line, baseMode, state.traceOpacity) });
            }
          } else {
            rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: 'solid', opacity: 0.92 }], isModelRow: true });
            rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: baseMode, opacity: state.traceOpacity }] });
          }
        }
      } else if (pattern === 'autonomy') {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        const basePhrase = lines.join(' ');
        const fitShort = lines.length === 1 && Glyphs.measureText(basePhrase, state.style, fontSizeMm, cs, ws) < usableW * 0.45;
        const available=firstPageRowsCap-rows.length;
        if (fitShort) {
          // Preserve all three teaching phases even when a larger decoration
          // or a model banner leaves fewer rows on the first page.
          const compact=autoFill&&targetPages===1&&available>=3&&available<6;
          rows.push({ kind: 'text', items: [{text:basePhrase,relX:0,mode:'solid',opacity:0.92}], isModelRow: true });
          rows.push({ kind: 'text', items: repeatAcross(basePhrase, baseMode, state.traceOpacity) });
          if(!compact||available>=4)rows.push({ kind: 'text', items: repeatAcross(basePhrase, baseMode, Math.max(0.28, state.traceOpacity * 0.55)) });
          if(!compact||available>=5)rows.push({ kind: 'text', items: [{text:basePhrase,relX:0,mode:'solid',opacity:0.92}], isModelRow: true });
          rows.push({ kind: 'blank' });
          if(!compact)rows.push({ kind: 'blank' });
        } else {
          // An alphabet or several sentences should use a compact
          // observe/trace/write sequence, not waste a second page on fading.
          const compact=autoFill&&lines.length>1&&lines.length*4>available;
          lines.forEach((line) => {
            rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: 'solid', opacity: 0.92 }], isModelRow: true });
            rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: baseMode, opacity: state.traceOpacity }] });
            if(!compact)rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: baseMode, opacity: Math.max(0.28, state.traceOpacity * 0.48) }] });
            rows.push({ kind: 'blank' });
          });
        }
      } else if (pattern === 'independent') {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        lines.forEach((line) => {
          rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: 'solid', opacity: 0.92 }], isModelRow: true });
          rows.push({ kind: 'blank' });
        });
      } else if (pattern === 'vertical') {
        const words = trimmed.split(/\n/).flatMap((ln) => ln.trim().split(/\s+/)).filter(Boolean);
        words.forEach((w) => {
          rows.push({ kind: 'text', items: repeatAcross(w, baseMode, state.traceOpacity) });
        });
      } else if (pattern === 'alternated') {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        const total = lines.length * 2;
        for (let i = 0; i < total; i++) {
          const line = lines[i % lines.length];
          const isModel = i % 2 === 0;
          const uw = Glyphs.measureText(line, state.style, fontSizeMm, cs, ws);
          if (uw < usableW * 0.45) {
            rows.push({ kind: 'text', items: repeatAcross(line, isModel ? 'solid' : baseMode, isModel ? 0.92 : state.traceOpacity) });
          } else {
            rows.push({ kind: 'text', items: [{ text: line, relX: 0, mode: isModel ? 'solid' : baseMode, opacity: isModel ? 0.92 : state.traceOpacity }] });
          }
        }
      } else if (pattern === 'grid') {
        const tokens = trimmed.split(/\s+/).filter(Boolean);
        const maxTokenW = Math.max(8, ...tokens.map((tk) => Glyphs.measureText(tk, state.style, fontSizeMm, cs, ws)));
        const cellW = Math.max(fontSizeMm * 1.15, maxTokenW + fontSizeMm * 0.55);
        const cols = Math.max(1, Math.floor(usableW / cellW));
        for (let i = 0; i < tokens.length; i += cols) {
          const slice = tokens.slice(i, i + cols);
          const items = slice.map((tk, c) => ({ text: tk, relX: c * cellW, mode: baseMode, opacity: state.traceOpacity }));
          rows.push({ kind: 'text', items, gridCellW: cellW });
        }
      } else {
        const lines = wrapTextToLines(trimmed, usableW, state.style, fontSizeMm, cs, ws, Glyphs);
        lines.forEach((line) => {
          rows.push({ kind: 'text', items: repeatAcross(line, baseMode, state.traceOpacity) });
        });
      }
    }

    // Use the same actual capacity for filling and pagination. Never repeat
    // prewriting rows implicitly; their counts are controlled separately.
    const copyRow=r=>({...r,items:r.items?.map(item=>({...item}))});
    const textRows=rows.filter(r=>r.kind==='text');
    const traceSeeds=textRows.filter(r=>!r.isModelRow);
    const repeatSeeds=traceSeeds.length?traceSeeds:textRows;
    let exactCoverageWarning=false;
    if(exactRows && textRows.length){
      const pre=rows.filter(r=>r.kind==='prewriting');
      rows.length=0; rows.push(...pre);
      // For long input prioritize one occurrence of each distinct line before repetitions.
      const unique=new Map();
      for(const row of textRows){
        const key=[...new Set(row.items.map(item=>item.text))].join('\n');
        if(!unique.has(key))unique.set(key,row);
      }
      const firstRows=[...unique.values()];
      const sequence=[...firstRows,...textRows.filter(r=>!firstRows.includes(r))];
      exactCoverageWarning=exactRows<firstRows.length;
      for(let i=0;i<exactRows;i++){
        const r=i<sequence.length?sequence[i]:repeatSeeds[(i-sequence.length)%repeatSeeds.length];
        rows.push(copyRow(r));
        if(pattern==='independent')rows.push({kind:'blank'});
      }
      // Exact mode counts only rows containing text; freedom to write is extra.
      const ratio=Math.max(0,Math.min(80,Number(state.independentRatio)||0));
      if(pattern!=='independent'&&ratio>0){
        const blanks=Math.round(exactRows*ratio/(100-ratio));
        for(let i=0;i<blanks;i++)rows.push({kind:'blank'});
      }
    }
    // Explicit blank rows also participate in the capacity calculation.
    const extraBlanks = Math.max(0, Math.floor(Number(state.rowOverrides?.extraBlanks)||0));
    for(let i=0;i<extraBlanks;i++)rows.push({kind:'blank'});
    // Requested independent practice uses free capacity or extra pages. Never
    // replace a required exercise (in particular the last letters of a list).
    const ratio=Math.max(0,Math.min(80,Number(state.independentRatio)||0))/100;
    if(!exactRows&&ratio>0){
      const textCount=rows.filter(r=>r.kind==='text').length;
      const blanks=rows.filter(r=>r.kind==='blank').length;
      const needed=Math.max(0,Math.ceil(textCount*ratio/(1-ratio))-blanks);
      for(let i=0;i<needed;i++)rows.push({kind:'blank'});
    }
    if(autoFill){
      let capacity=0,pNum=1;
      for(;;pNum++){
        const finalCap=pageMetrics(pNum,Boolean(drawBoxH&&!extraPagesDef.length)).cap;
        if(pNum>=targetPages && capacity+finalCap>=rows.length){
          capacity+=finalCap;break;
        }
        if(state.maxPages>0&&pNum>=state.maxPages){capacity+=pageMetrics(pNum).cap;break;}
        capacity+=pageMetrics(pNum).cap;
      }
      const blankFill=['autonomy','independent'].includes(pattern)||!repeatSeeds.length;
      const writingCapacity=Math.max(0,capacity-rows.filter(r=>r.kind==='prewriting').length);
      const reserved=Math.max(0,Math.ceil(writingCapacity*ratio)-rows.filter(r=>r.kind==='blank').length);
      let seed=0;
      while(rows.length<capacity){
        const remaining=capacity-rows.length;
        rows.push(blankFill||remaining<=reserved?{kind:'blank'}:copyRow(repeatSeeds[seed++%repeatSeeds.length]));
      }
    }

    // Filtrar filas eliminadas manualmente
    const removedSet = new Set((state.rowOverrides && state.rowOverrides.removed) || []);
    const indexedRows = rows.map((r, i) => Object.assign({}, r, { id: i })).filter((r) => !removedSet.has(r.id));
    if (indexedRows.length === 0) {
      for (let i = 0; i < Math.max(4, firstPageRowsCap); i++) indexedRows.push({ id: i, kind: 'blank' });
    }

    // Paginación exacta respetando header/banner/legend independientes por página
    const pages = [];
    let cursor = 0;
    let pageIdx = 0;
    let overflow = false;
    let globalPracticeRow = 0, globalPrewritingRow = 0;

    while (cursor < indexedRows.length) {
      if (state.maxPages > 0 && pageIdx >= state.maxPages) {
        overflow = true;
        break;
      }
      const pNum = pageIdx + 1;
      const normal=pageMetrics(pNum);
      const final=pageMetrics(pNum,Boolean(drawBoxH&&!extraPagesDef.length));
      const {pOv,hInfo,wantBanner,bH,wantLegend,lH,topY,cap}=
        indexedRows.length-cursor<=final.cap?final:normal;
      const slice = indexedRows.slice(cursor, cursor + cap);

      const placed = slice.map((r, rIdx) => {
        const isPractice = r.kind === 'text' || r.kind === 'prewriting';
        const pIdx = r.kind==='prewriting' ? globalPrewritingRow++ : isPractice ? globalPracticeRow++ : -1;
        return Object.assign({}, r, {
          rowIndex: rIdx,
          rowPracticeIdx: pIdx,
          y: topY + rIdx * rowPitch + (guidesInRows?3:0),
          h: lineH,
          x: contentX,
          w: usableW
        });
      });

      pages.push({
        pageNumber: pNum,
        widthMm,
        heightMm,
        margins: { top: mt, right: mr, bottom: mb, left: ml },
        contentX,
        contentW,
        usableW,
        headerY: mt,
        headerInfo: hInfo,
        banner: wantBanner ? {
          text: trimmed.split('\n')[0].trim(),
          x: contentX,
          y: mt + hInfo.height,
          w: contentW,
          h: bH - 2.5,
          fontSizeMm: Math.min(20, fontSizeMm * 1.15)
        } : null,
        legend: wantLegend ? {
          x: contentX,
          y: mt + hInfo.height + bH,
          w: contentW,
          h: lH - 1
        } : null,
        footerY: heightMm - mb - footerH + 4.2,
        pageOverride: pOv,
        drawBox: null,
        rows: placed
      });

      cursor += cap;
      pageIdx++;
    }

    // Páginas adicionales manuales del cuadernillo (continuación / independiente / preescritura)
    for (const ep of extraPagesDef) {
      if (state.maxPages > 0 && pages.length >= state.maxPages) { overflow = true; break; }
      const pNum = pages.length + 1;
      const pOv = Object.assign({}, state.pageOverrides?.[pNum] || {}, {
        hideHeader: ep.hideHeader,
        hideBanner: ep.hideBanner !== false,
        hideDecor: ep.hideDecor
      });
      const hInfo = computeHeaderLayout(state, pNum, pNum + 1, pOv);
      const topY = mt + hInfo.height;
      const cap = Math.max(1, Math.floor((bottomLimit - topY + rowGap - guideInset) / rowPitch));
      const placed = [];
      for (let i = 0; i < cap; i++) {
        if (ep.kind === 'independent') {
          placed.push({ id: 10000 + pNum * 100 + i, kind: 'blank', rowIndex: i, rowPracticeIdx: -1, y: topY + i * rowPitch, h: lineH, x: contentX, w: usableW });
        } else if (ep.kind === 'prewriting' && Prewriting) {
          const pType = Prewriting.MIXED_ORDER[i % Prewriting.MIXED_ORDER.length];
          placed.push({ id: 10000 + pNum * 100 + i, kind: 'prewriting', preType: pType, mode: baseMode, opacity: state.traceOpacity, rowIndex: i, rowPracticeIdx: globalPrewritingRow++, y: topY + i * rowPitch, h: lineH, x: contentX, w: usableW });
        } else {
          const unit = (ep.text || trimmed.split('\n')[0] || '').trim();
          const items = unit ? repeatAcross(unit, baseMode, state.traceOpacity) : [];
          placed.push({ id: 10000 + pNum * 100 + i, kind: items.length ? 'text' : 'blank', items, rowIndex: i, rowPracticeIdx: items.length ? globalPracticeRow++ : -1, y: topY + i * rowPitch, h: lineH, x: contentX, w: usableW });
        }
      }
      pages.push({
        pageNumber: pNum,
        extraPageId: ep.id,
        extraKind: ep.kind,
        widthMm,
        heightMm,
        margins: { top: mt, right: mr, bottom: mb, left: ml },
        contentX,
        contentW,
        usableW,
        headerY: mt,
        headerInfo: hInfo,
        banner: null,
        legend: null,
        footerY: heightMm - mb - footerH + 4.2,
        pageOverride: pOv,
        drawBox: null,
        rows: placed
      });
    }

    // Asignar caja de dibujo en la última página si está activa
    if (state.showDrawBox && pages.length) {
      const last = pages[pages.length - 1];
      const lastRowBottom = last.rows.length ? last.rows[last.rows.length - 1].y + lineH + 2 : last.headerY + last.headerInfo.height + 4;
      const avail = bottomLimit - lastRowBottom;
      if (avail >= 16) {
        last.drawBox = { x: contentX, y: lastRowBottom + 1, w: contentW, h: Math.min(drawBoxH, avail - 1) };
      }
    }

    // Actualizar totalPages en todas las páginas y evaluar reglas exactas de 'last'
    const totalP = pages.length;
    for (const p of pages) {
      p.totalPages = totalP;
      p.showFooter = Boolean(state.showFooter) && !p.pageOverride?.hideFooter && shouldRepeatOnPage(state.pageRepeat?.footer || 'all', p.pageNumber, totalP);
      p.showPageNumber = Boolean(state.showPageNumbers) && !p.pageOverride?.hidePageNumbers && shouldRepeatOnPage(state.pageRepeat?.pageNumbers || 'all', p.pageNumber, totalP);
      p.showDecor = hasDecor && !p.pageOverride?.hideDecor && shouldRepeatOnPage(state.pageRepeat?.decor || 'all', p.pageNumber, totalP);
    }

    const guideWarnings=[];
    if(exactCoverageWarning)guideWarnings.push({kind:'exactCoverage'});
    if(state.showModelBanner&&trimmed&&!teaching&&!state.customFontFamily) guideWarnings.push({kind:"longModel"});
    const seen=Annotations?seenSets():null,wordCache=sharedWordCache;
    // Pagination is cheap; geometry is expensive. For interactive use, resolve only
    // pages actually requested. Keep first-occurrence guides in original order.
    const prepared=new Set(), warned=new Set(), charCache=new Map();
    const ordered=Object.values(state.guides||{}).some(g=>g.enabled&&g.scope==='firstChar');
    function prepareOne(i){
      const p=pages[i];if(!p||prepared.has(i))return p;
      const w=Annotations?preparePageGeometry(p,state,teaching,Glyphs,Annotations,Prewriting,seen,wordCache,charCache):[];
      if(!warned.has(i)){guideWarnings.push(...w);warned.add(i);}prepared.add(i);return p;
    }
    function preparePage(i){
      if(ordered)for(let j=0;j<i;j++)prepareOne(j);
      return prepareOne(i);
    }
    function prepareAll(){for(let i=0;i<pages.length;i++)preparePage(i);}
    function releasePage(i){
      if(ordered||!prepared.has(i))return;
      const p=pages[i];if(p.banner){delete p.banner.cells;delete p.banner.model;}
      for(const row of p.rows){delete row.renderItems;delete row.prewriting;}
      prepared.delete(i);
    }
    if(!options.lazy)prepareAll();
    if(!state.customFontFamily){const supported=new Set(Glyphs.supportedChars());const missing=[...new Set(Array.from(trimmed.normalize('NFC')).filter(c=>!(/\s/.test(c))&&!supported.has(c)&&!supported.has(c.toUpperCase())))];if(missing.length)guideWarnings.push({kind:'unsupported',chars:missing});}
    return {
      pages,
      guideWarnings,
      totalRows: indexedRows.length,
      overflow,
      patternUsed: pattern,
      lineH,
      scale,
      rowPitch,
      preparePage, prepareAll, releasePage,
      get preparedCount(){return prepared.size;}
    };
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.Layout = { buildDocument, wrapTextToLines, computeHeaderLayout };
  if (typeof module !== 'undefined' && module.exports) module.exports = { buildDocument, wrapTextToLines, computeHeaderLayout };
})(typeof window !== 'undefined' ? window : globalThis);
