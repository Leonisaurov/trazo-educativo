/* Trazo — Modelo interno de documento (v2)
 * Precedencia estricta:
 *   1. Override explícito de ejercicio / ítem
 *   2. Override explícito de fila
 *   3. Override explícito de página
 *   4. Configuración general del usuario (guides, headerFields, decorZones)
 *   5. Preajustes y valores automáticos
 */
(function (root) {
  const PAPER_SIZES = {
    A4: { w: 210, h: 297 },
    LETTER: { w: 215.9, h: 279.4 },
    LEGAL: { w: 215.9, h: 355.6 },
    A5: { w: 148, h: 210 }
  };

  const HELP_PRESETS = {
    none: {
      arrowPlacement: 'exterior',
      showModelBanner: false,
      showLegend: false,
      guides: {
        arrows: { enabled: false, scope: 'none' },
        numbers: { enabled: false, scope: 'none' },
        startDot: { enabled: false, scope: 'none' },
        endDot: { enabled: false, scope: 'none' },
        penLift: { enabled: false, scope: 'none' }
      }
    },
    minimal: {
      arrowPlacement: 'exterior',
      showModelBanner: false,
      showLegend: false,
      guides: {
        arrows: { enabled: true, scope: 'firstWord' },
        numbers: { enabled: false, scope: 'none' },
        startDot: { enabled: true, scope: 'firstWord' },
        endDot: { enabled: false, scope: 'none' },
        penLift: { enabled: false, scope: 'none' }
      }
    },
    progressive: {
      arrowPlacement: 'exterior',
      showModelBanner: true,
      showLegend: true,
      guides: {
        arrows: { enabled: true, scope: 'bannerOnly' },
        numbers: { enabled: true, scope: 'bannerOnly' },
        startDot: { enabled: true, scope: 'bannerOnly' },
        endDot: { enabled: true, scope: 'bannerOnly' },
        penLift: { enabled: false, scope: 'none' }
      }
    },
    full: {
      arrowPlacement: 'exterior',
      showModelBanner: true,
      showLegend: true,
      guides: {
        arrows: { enabled: true, scope: 'all' },
        numbers: { enabled: true, scope: 'bannerOnly' },
        startDot: { enabled: true, scope: 'all' },
        endDot: { enabled: true, scope: 'all' },
        penLift: { enabled: false, scope: 'none' }
      }
    }
  };

  const LEVEL_PRESETS = {
    iniciacion: { fontSizeMm: 17, rowGapMm: 8.5, dotSize: 0.62, dotGap: 2.0, traceOpacity: 0.86, ruling: 'dashedMid', helpPreset: 'progressive' },
    principiante: { fontSizeMm: 13.5, rowGapMm: 6.8, dotSize: 0.5, dotGap: 1.75, traceOpacity: 0.8, ruling: 'dashedMid', helpPreset: 'progressive' },
    intermedio: { fontSizeMm: 9.8, rowGapMm: 5.5, dotSize: 0.4, dotGap: 1.5, traceOpacity: 0.72, ruling: 'triple', helpPreset: 'minimal' },
    avanzado: { fontSizeMm: 7.4, rowGapMm: 5.0, dotSize: 0.34, dotGap: 1.35, traceOpacity: 0.62, ruling: 'double', helpPreset: 'none' }
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function createDefaultState(lang) {
    const isEn = lang === 'en';
    const prog = clone(HELP_PRESETS.progressive);
    return {
      version: 2,
      lang: isEn ? 'en' : 'es',
      text: isEn ? 'Maria' : 'María',
      style: 'molde',
      traceMode: 'dots',
      dotSize: 0.52,
      dotGap: 1.75,
      traceOpacity: 0.82,
      traceColor: '#4A6B60',

      level: 'principiante',
      pattern: 'autonomy',
      practiceGoal: 'trace-and-write', // trace | trace-and-write | copy | direction
      repetitions: 0, // horizontal repetitions per row
      writingRows: 0, // 0 = automatic, positive = exact text rows
      fillPage: true,
      targetPages: 1, // 1 | 2 | 3 | custom
      independentRatio: 20, // 0..100% filas sin ayuda en cuadernillo/práctica

      helpPreset: 'progressive',
      showMovementNumbers: false,
      arrowPlacement: prog.arrowPlacement,
      showModelBanner: prog.showModelBanner,
      showLegend: prog.showLegend,
      guides: prog.guides,

      // Compatibilidad heredada (sincronizada desde guides)
      showArrows: prog.guides.arrows.enabled,
      showNumbers: prog.guides.numbers.enabled,
      showStartDot: prog.guides.startDot.enabled,
      showEndDot: prog.guides.endDot.enabled,
      showPenLift: prog.guides.penLift.enabled,
      guideScope: 'firstRow',

      ruling: 'dashedMid',
      slantGuides: false,
      lineColor: '#6EA3BE',
      lineOpacity: 0.75,
      lineWidth: 0.28,

      paperSize: 'LETTER',
      orientation: 'portrait',
      customWidthMm: 210,
      customHeightMm: 297,
      marginTop: 14,
      marginBottom: 14,
      marginLeft: 14,
      marginRight: 14,
      fontSizeMm: 13.5,
      charSpacing: 1.0,
      wordSpacing: 1.0,
      rowGapMm: 6.8,
      maxPages: 0,

      // Encabezado completamente personalizable (sin reservar espacio para campos ocultos)
      showHeader: true,
      showFooter: true,
      showPageNumbers: true,
      showMargins: false,
      title: isEn ? 'My calligraphy practice' : 'Aprendo a escribir mi nombre',
      instructionMode: 'pictograms', // none | text | pictograms | both | custom
      instructions: isEn
        ? 'Follow the arrows and trace each stroke carefully.'
        : 'Sigue las flechas y repasa cada letra con cuidado.',
      studentName: '',
      studentDate: '',
      studentGrade: '',
      studentGroup: '',
      studentSchool: '',
      studentTeacher: '',
      studentSubject: '',
      studentActivity: '',
      studentRoll: '',
      customFieldLabel: '',
      customFieldValue: '',
      headerFields: {
        title: true,
        instructions: true,
        name: true,
        date: true,
        grade: false,
        group: false,
        school: false,
        teacher: false,
        subject: false,
        activity: false,
        roll: false,
        custom: false
      },

      // Reglas de repetición por página para cuadernillos
      pageRepeat: {
        headerFields: 'first', // first | all | last | none
        title: 'all',
        instructions: 'first',
        banner: 'first',
        decor: 'all',
        footer: 'all',
        pageNumbers: 'all'
      },

      // Páginas manuales adicionales (cuadernillo)
      extraPages: [], // [{ id, kind: 'continuation' | 'independent' | 'prewriting', text?, hideHeader?, hideBanner?, hideDecor? }]
      pageOverrides: {}, // { [pageNumber]: { hideHeader?, hideBanner?, hideDecor?, hideFooter?, hidePageNumbers?, showLegend? } }

      printMode: 'color',
      decorTheme: 'stars',
      decorIntensity: 2,
      decorCornerCount: 4, // 0, 2 (top), 4 (all)
      decorSizeMm: 11,
      decorLayout: 'border',
      decorWide: false,
      decorCorners: true,
      decorMargins: true,
      decorRowEnd: true,
      decorHeader: true,
      decorFooter: false,
      decorFrame: true,
      showDrawBox: false,

      includePrewriting: false,
      prewritingType: 'mixed',
      prewritingRows: 2,
      prewritingCounts: null, // null conserva el formato de proyectos anteriores

      customFontFamily: '',
      customFontName: '',
      customFontData: '',
      rowOverrides: { removed: [], extraBlanks: 0 },

      projectId: null,
      favorite: false
    };
  }

  const PREWRITING_TYPES = ['horizontal','vertical','diagonal','wave','zigzag','spiral','circle','loops','arcs','shapes','maze'];
  const MIXED_PREWRITING = ['horizontal','wave','zigzag','loops','arcs','circle','spiral','shapes','maze'];
  function getPrewritingSequence(state) {
    if (state.prewritingCounts && typeof state.prewritingCounts === 'object') {
      return PREWRITING_TYPES.flatMap(type => Array(Math.max(0,Math.min(12,Math.floor(Number(state.prewritingCounts[type]) || 0)))).fill(type));
    }
    const count = Math.max(1, Math.min(12, Math.floor(Number(state.prewritingRows) || 2)));
    return Array.from({length:count}, (_,i) => PREWRITING_TYPES.includes(state.prewritingType) ? state.prewritingType : MIXED_PREWRITING[i % MIXED_PREWRITING.length]);
  }
  function getPrewritingCounts(state) {
    const counts = Object.fromEntries(PREWRITING_TYPES.map(type => [type,0]));
    for(const type of getPrewritingSequence(state)) counts[type]++;
    return counts;
  }
  // A single writing method. Prewriting is an independent document option.
  function setPracticeGoal(state, goal) {
    const settings = {
      trace: {pattern:'horizontal',traceMode:'dots',independentRatio:0},
      'trace-and-write': {pattern:'autonomy',traceMode:'dots',independentRatio:20},
      copy: {pattern:'independent',traceMode:'solid',independentRatio:0},
      direction: {pattern:'imitation',traceMode:'dots',independentRatio:0}
    };
    if(!Object.hasOwn(settings,goal)) return state;
    let next={...state,...settings[goal],practiceGoal:goal};
    if(goal==='direction') next=applyHelpPreset(next,'full');
    else if(state.practiceGoal==='direction' && state.helpPreset==='full') next=applyHelpPreset(next,'progressive');
    return next;
  }
  function setPrewritingEnabled(state, enabled) {
    return {...state,includePrewriting:Boolean(enabled)};
  }

  function syncLegacyGuideFlags(state) {
    if (!state.guides) return state;
    state.showArrows = Boolean(state.guides.arrows?.enabled);
    state.showNumbers = Boolean(state.guides.numbers?.enabled);
    state.showStartDot = Boolean(state.guides.startDot?.enabled);
    state.showEndDot = Boolean(state.guides.endDot?.enabled);
    state.showPenLift = Boolean(state.guides.penLift?.enabled);
    return state;
  }

  /* Migración automática de sesiones guardadas v1 -> v2 sin perder datos */
  function migrateState(raw, lang) {
    const base = createDefaultState(lang || raw?.lang || 'es');
    const merged = Object.assign({}, base, raw || {});
    merged.guides = Object.assign(clone(base.guides), raw?.guides || {});
    merged.headerFields = Object.assign(clone(base.headerFields), raw?.headerFields || {});
    merged.pageRepeat = Object.assign(clone(base.pageRepeat), raw?.pageRepeat || {});
    merged.pageOverrides = Object.assign({}, raw?.pageOverrides || {});
    merged.extraPages = Array.isArray(raw?.extraPages) ? raw.extraPages : [];
    // Si venía de v1 sin guides
    if (raw && !raw.guides) {
      const sc = raw.guideScope || 'firstRow';
      merged.guides.arrows = { enabled: raw.showArrows !== false, scope: sc === 'none' ? 'none' : sc };
      merged.guides.numbers = { enabled: Boolean(raw.showNumbers), scope: raw.showNumbers ? (sc === 'all' ? 'all' : 'bannerOnly') : 'none' };
      merged.guides.startDot = { enabled: raw.showStartDot !== false, scope: sc === 'none' ? 'none' : sc };
      merged.guides.endDot = { enabled: Boolean(raw.showEndDot), scope: raw.showEndDot ? sc : 'none' };
      merged.guides.penLift = { enabled: Boolean(raw.showPenLift), scope: raw.showPenLift ? sc : 'none' };
    }
    if (merged.practiceGoal === 'prewriting') {
      merged.includePrewriting = true;
      merged.practiceGoal = merged.pattern==='independent'?'copy':merged.pattern==='autonomy'?'trace-and-write':'trace';
    }
    merged.showMovementNumbers=Boolean(merged.showMovementNumbers);
    merged.writingRows=Math.max(0,Math.min(200,Math.floor(Number(merged.writingRows)||0)));
    if(raw?.fillPage===false&&raw.writingRows==null)merged.writingRows=3;
    if(merged.writingRows)merged.fillPage=false;
    if(raw&&!raw.decorLayout){
      const oldDefault=raw.decorTheme!=='none'&&raw.decorCorners!==false&&raw.decorCornerCount!==0&&raw.decorFrame!==false&&raw.decorSizeMm===8&&raw.decorMargins===false;
      merged.decorLayout=oldDefault?'border':'custom';
      if(oldDefault){merged.decorMargins=true;merged.decorSizeMm=11;}
    }
    if(merged.decorLayout==='wide')merged.decorWide=true;
    if(merged.customFontFamily&&!merged.customFontData){merged.customFontFamily='';merged.customFontName='';}
    return syncLegacyGuideFlags(merged);
  }

  function applyHelpPreset(state, presetKey) {
    const p = HELP_PRESETS[presetKey];
    if (!p) return state;
    const next = Object.assign({}, state, {
      helpPreset: presetKey,
      arrowPlacement: p.arrowPlacement,
      showModelBanner: p.showModelBanner,
      showLegend: p.showLegend,
      guides: clone(p.guides)
    });
    return syncLegacyGuideFlags(next);
  }

  function applyLevelPreset(state, level) {
    const preset = LEVEL_PRESETS[level];
    if (!preset) return state;
    let next = Object.assign({}, state, {
      level,
      fontSizeMm: preset.fontSizeMm,
      rowGapMm: preset.rowGapMm,
      dotSize: preset.dotSize,
      dotGap: preset.dotGap,
      traceOpacity: preset.traceOpacity,
      ruling: preset.ruling
    });
    next = applyHelpPreset(next, preset.helpPreset);
    return next;
  }

  // A template is an intentional exercise preset, not a partial mutation of a
  // previous exercise. Keep paper/print preferences, but make controls agree
  // with the actual rows and use a sensible guide mode for the content.
  function applyTemplate(state, template, lang) {
    const isEn = lang === 'en';
    let next = setPracticeGoal(state, template.practiceGoal || 'trace');
    next = {...next,
      text: isEn ? template.textEn : template.textEs,
      title: isEn ? template.titleEn : template.titleEs,
      pattern: template.pattern || next.pattern,
      style: template.style || 'molde',
      customFontFamily: '', customFontName: '', customFontData: '',
      decorTheme: template.decorTheme || state.decorTheme,
      includePrewriting: Boolean(template.includePrewriting),
      rowOverrides: {removed: [], extraBlanks: 0},
      writingRows: 0, fillPage: true
    };
    if(template.includePrewriting) next.prewritingCounts = null;
    if(template.prewritingType) next.prewritingType = template.prewritingType;
    if(template.prewritingRows) next.prewritingRows = template.prewritingRows;
    if(template.level) next = applyLevelPreset(next, template.level);
    if(template.helpPreset) next = applyHelpPreset(next, template.helpPreset);
    if(template.fontSizeMm) next.fontSizeMm=template.fontSizeMm;
    if(template.rowGapMm) next.rowGapMm=template.rowGapMm;
    next.instructions=next.helpPreset==='none'
      ? (next.practiceGoal==='trace-and-write'?(isEn?'Trace the letters, then write without help.':'Repasa las letras y después escribe sin ayuda.'):(isEn?'Trace the dotted letters.':'Repasa las letras punteadas.'))
      : (isEn?'Follow the arrows and trace each stroke carefully.':'Sigue las flechas y repasa cada letra con cuidado.');
    return next;
  }

  function getPageDimensions(state) {
    let w, h;
    if (state.paperSize === 'CUSTOM') {
      w = Math.max(80, Math.min(600, Number(state.customWidthMm) || 210));
      h = Math.max(80, Math.min(900, Number(state.customHeightMm) || 297));
    } else {
      const p = PAPER_SIZES[state.paperSize] || PAPER_SIZES.A4;
      w = p.w;
      h = p.h;
    }
    if (state.orientation === 'landscape') {
      return { widthMm: Math.max(w, h), heightMm: Math.min(w, h) };
    }
    return { widthMm: Math.min(w, h), heightMm: Math.max(w, h) };
  }

  const API = {
    PAPER_SIZES,
    HELP_PRESETS,
    LEVEL_PRESETS,
    createDefaultState,
    PREWRITING_TYPES, getPrewritingSequence, getPrewritingCounts, setPracticeGoal, setPrewritingEnabled,
    migrateState,
    syncLegacyGuideFlags,
    applyHelpPreset,
    applyLevelPreset,
    applyTemplate,
    getPageDimensions
  };
  root.Trazo = root.Trazo || {};
  root.Trazo.Model = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
