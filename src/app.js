/* Trazo — Controlador principal v2 */
(function () {
  const { I18N, t, Glyphs, Model, Layout, Renderer, Templates, Exporters, Storage, Practice } = window.Trazo;

  const prefs = Storage.loadPrefs();
  const savedSession = Storage.loadSession();

  let uiLang = prefs.lang || 'es';
  let uiTheme = prefs.theme || 'light';
  let activeTier = 'main'; // 'main' | 'customize' | 'advanced'
  let viewMode = 'single'; // 'single' | 'grid'
  let currentPage = 0;
  let zoom = 1;
  let fitMode = 'page';
  let deferredInstallPrompt = null;
  let pendingSwWorker = null;
  let practiceCtrl = null;
  let practicePage = 0;

  let state = savedSession
    ? Model.migrateState(savedSession, uiLang)
    : Model.createDefaultState(uiLang);
  state.lang = uiLang;

  let currentDoc = null, documentState=null;
  const renderClient=window.Trazo.RenderClient?.createRenderClient();
  let gridObserver=null, remoteWarnings=null;
  let saveTimer = null;
  let previewTimer = null, resizeTimer = null;
  let dirty = true, revision = 0, jumpToLast = false;
  const svgCache = new Map();
  const mobileQuery = window.matchMedia('(max-width: 900px)');
  function previewVisible() {
    return !document.hidden && (!mobileQuery.matches || $('app-shell')?.dataset.mobileTab === 'preview');
  }
  function ensureDocument() {
    if (dirty || !currentDoc) {
      Model.syncLegacyGuideFlags(state);
      documentState=typeof structuredClone==='function'?structuredClone(state):JSON.parse(JSON.stringify(state));
      currentDoc = Layout.buildDocument(documentState,{lazy:true});
      remoteWarnings=null;
      dirty = false;
      svgCache.clear();
      currentPage = jumpToLast ? Math.max(0, currentDoc.pages.length - 1) : Math.min(currentPage, Math.max(0, currentDoc.pages.length - 1));
      jumpToLast = false;
    }
    return currentDoc;
  }
  function cancelPreview() { clearTimeout(previewTimer); previewTimer = null; }
  function queuePreview(delay = 450) {
    cancelPreview();
    if (!previewVisible()) return;
    previewTimer = setTimeout(() => { previewTimer = null; renderPreview(); }, delay);
  }
  function previewSvg(page, index) {
    if (!svgCache.has(index)) {
      if (svgCache.size >= (mobileQuery.matches?3:8)) svgCache.delete(svgCache.keys().next().value);
      currentDoc.preparePage?.(index);
      svgCache.set(index, Renderer.renderPageSvg(page, documentState, { showMargins: true }));
    }
    return svgCache.get(index);
  }
  const $ = (id) => document.getElementById(id);

  function tr(key, vars) { return t(uiLang, key, vars); }
  function applyTranslations() {
    document.documentElement.lang = uiLang;
    if($('preview-stage'))$('preview-stage').dataset.loadingLabel=uiLang==='en'?'Preparing your worksheet…':'Preparando tu hoja…';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const value = tr(el.dataset.i18n);
      if (typeof value === 'string') el.textContent = value;
    });
  }

  function showToast(msg, ms) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), ms || 2400);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => Storage.saveSession(state), 300);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', uiTheme);
    prefs.theme = uiTheme;
    Storage.savePrefs(prefs);
  }

  function switchTier(tier) {
    const changed = activeTier !== tier;
    activeTier = tier;
    document.querySelectorAll('.tier-tab').forEach((b) => {
      const on = b.dataset.tier === tier;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.tier-panel').forEach((p) => {
      const on = p.dataset.tier === tier;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    const shell = $('app-shell');
    if (mobileQuery.matches && shell?.dataset.mobileTab !== 'preview') {
      const tab = tier === 'main' ? 'editor' : 'settings';
      shell.dataset.mobileTab = tab;
      document.querySelectorAll('.mobile-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    }
    if (changed) {
      const scroll = document.querySelector('.sidebar-scroll');
      if (scroll) scroll.scrollTop = 0;
    }
  }

  function applyMobileTab(tab) {
    const shell = $('app-shell');
    if (shell) shell.setAttribute('data-mobile-tab', tab);
    document.querySelectorAll('.mobile-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'editor') switchTier('main');
    if (tab === 'settings' && activeTier === 'main') switchTier('customize');
    cancelPreview();
    if (tab === 'preview') queuePreview(30);
    else if (mobileQuery.matches) clearPreview();
  }

  const SCOPE_OPTS_ES = {
    none: 'Nunca',
    bannerOnly: 'Solo ejemplo grande',
    firstChar: '1.ª aparición',
    firstWord: '1.ª palabra',
    firstRow: '1.ª fila',
    allRows: 'Todas las filas',
    all: 'Todas las letras'
  };
  const SCOPE_OPTS_EN = {
    none: 'Never',
    bannerOnly: 'Example banner only',
    firstChar: '1st occurrence',
    firstWord: '1st word',
    firstRow: '1st row',
    allRows: 'All rows',
    all: 'Every letter'
  };
  const REPEAT_OPTS_ES = { first: 'Solo página 1', all: 'Todas', last: 'Solo última', none: 'Nunca' };
  const REPEAT_OPTS_EN = { first: 'Page 1 only', all: 'All pages', last: 'Last only', none: 'Never' };

  function fillSelect(id, obj, val) {
    const el = $(id);
    if (!el) return;
    el.innerHTML = Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === val ? ' selected' : ''}>${v}</option>`).join('');
  }

  function populateSelects() {
    const dict = I18N[uiLang] || I18N.es;
    const scOpts = uiLang === 'en' ? SCOPE_OPTS_EN : SCOPE_OPTS_ES;
    const repOpts = uiLang === 'en' ? REPEAT_OPTS_EN : REPEAT_OPTS_ES;

    fillSelect('sel-style-simple', dict.styles, state.style);
    fillSelect('sel-decor-simple', dict.decorThemes, state.decorTheme);
    fillSelect('sel-trace-mode', dict.traceModes, state.traceMode);
    fillSelect('sel-level', dict.levels, state.level);
    fillSelect('sel-pattern', dict.patterns, state.pattern);
    fillSelect('sel-ruling', dict.rulings, state.ruling);
    fillSelect('sel-paper', dict.paperSizes, state.paperSize);
    fillSelect('sel-decor-theme', dict.decorThemes, state.decorTheme);
    renderPrewritingControls();

    fillSelect('g-arrows-sc', scOpts, state.guides?.arrows?.scope || 'firstRow');
    fillSelect('g-numbers-sc', scOpts, state.guides?.numbers?.scope || 'bannerOnly');
    fillSelect('g-start-sc', scOpts, state.guides?.startDot?.scope || 'firstRow');
    fillSelect('g-end-sc', scOpts, state.guides?.endDot?.scope || 'bannerOnly');
    fillSelect('g-lift-sc', scOpts, state.guides?.penLift?.scope || 'none');

    fillSelect('rep-title', repOpts, state.pageRepeat?.title || 'all');
    fillSelect('rep-fields', repOpts, state.pageRepeat?.headerFields || 'first');
    fillSelect('rep-instr', repOpts, state.pageRepeat?.instructions || 'first');
    fillSelect('rep-banner', repOpts, state.pageRepeat?.banner || 'first');
    fillSelect('rep-decor', repOpts, state.pageRepeat?.decor || 'all');
    fillSelect('rep-num', repOpts, state.pageRepeat?.pageNumbers || 'all');
  }

  function renderStyleCards() {
    const sample = $('style-quick-sample');
    if(sample && sample.dataset.style!==[state.style,uiLang,state.customFontName].join(':')){
      sample.dataset.style=[state.style,uiLang,state.customFontName].join(':');
      if(state.customFontFamily){sample.textContent=state.customFontName||'Aa';}
      else sample.innerHTML=Renderer.renderStyleSampleSvg(state.style,uiLang==='es'?'Aa ñ':'Aa');
    }
    const wrap = $('style-grid');
    if (!wrap) return;
    const dict = I18N[uiLang] || I18N.es;
    if(wrap.dataset.lang===uiLang&&wrap.children.length){for(const btn of wrap.children)btn.classList.toggle('active',state.style===btn.dataset.style&&!state.customFontFamily);return;}
    wrap.dataset.lang=uiLang;
    wrap.innerHTML = Object.keys(Glyphs.STYLES).map((key) => {
      const active = state.style === key && !state.customFontFamily ? ' active' : '';
      const sample = Renderer.renderStyleSampleSvg(key, key === 'imprenta-bloques' ? 'AB Ñ' : (uiLang === 'es' ? 'Aa ñ' : 'Aa'));
      return `<button type="button" class="style-card${active}" data-style="${key}">` +
        `<div class="style-sample-wrap">${sample}</div>` +
        `<span class="style-card-name">${dict.styles[key] || key}</span>` +
        `</button>`;
    }).join('');
    wrap.querySelectorAll('.style-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.style = btn.dataset.style;
        state.customFontFamily = '';
        state.customFontName = ''; state.customFontData='';
        if ($('sel-style-simple')) $('sel-style-simple').value = state.style;
        updateFontWarning();
        renderStyleCards();
        regenerate();
      });
    });
  }

  function renderTemplateChips() {
    const wrap = $('template-chips');
    if (!wrap) return;
    wrap.innerHTML = Templates.map((tpl) => `<button type="button" class="chip" data-tpl="${tpl.id}">${uiLang === 'en' ? tpl.labelEn : tpl.labelEs}</button>`).join('');
    wrap.querySelectorAll('.chip').forEach((btn) => btn.addEventListener('click', () => applyTemplate(btn.dataset.tpl)));
  }

  function applyTemplate(tplId) {
    const tpl = Templates.find((x) => x.id === tplId);
    if (!tpl) return;
    state = Model.applyTemplate(state, tpl, uiLang);
    currentPage = 0;
    syncInputsFromState();
    renderStyleCards();
    regenerate();
    showToast(uiLang === 'en' ? tpl.labelEn : tpl.labelEs);
  }

  function applyQuickAccess(kind) {
    if (kind === 'name') applyTemplate('name');
    else if (kind === 'word') { state = Model.applyTemplate(state,{textEs:'sol',textEn:'sun',titleEs:'Practico una palabra',titleEn:'My first word',style:'molde',pattern:'autonomy',level:'principiante',practiceGoal:'trace-and-write',helpPreset:'progressive'},uiLang); currentPage=0; syncInputsFromState(); renderStyleCards(); regenerate(); }
    else if (kind === 'sentence') applyTemplate('sentences');
    else if (kind === 'vowels') applyTemplate('vowels');
    else if (kind === 'abc') applyTemplate('abc-upper');
    else if (kind === 'numbers') applyTemplate('digits');
    else if (kind === 'syllables') applyTemplate('syllables');
    else if (kind === 'prewriting') applyTemplate('prewriting');
    // Name/word are starting examples, not a separate form. Select the sample
    // so typing immediately replaces it, using the same input on phone and PC.
    if (kind === 'name' || kind === 'word') {
      const input = $('inp-text');
      input?.focus();
      input?.select();
    }
  }

  function newWorksheet() {
    if (!window.confirm(tr('newSheetConfirm'))) return;
    state = Model.createDefaultState(uiLang);
    currentPage = 0;
    jumpToLast = false;
    viewMode = 'single';
    fitMode = 'page';
    closeModal('modal-projects');
    applyMobileTab('editor');
    switchTier('main');
    syncInputsFromState();
    renderStyleCards();
    regenerate();
    clearTimeout(saveTimer);
    Storage.saveSession(state);
    const input = $('inp-text');
    input?.focus();
    input?.select();
  }

  function renderPrewritingControls() {
    const box=$('prewriting-counts'), panel=$('prewriting-options');
    if(!box||!panel)return;
    panel.hidden=!state.includePrewriting;
    const toggle=$('chk-prewriting');
    if(toggle)toggle.checked=Boolean(state.includePrewriting);
    const counts=Model.getPrewritingCounts(state);
    const labels=(I18N[uiLang]||I18N.es).prewritingTypes;
    if(box.dataset.lang!==uiLang||!box.children.length){
      box.dataset.lang=uiLang;
      box.innerHTML=Model.PREWRITING_TYPES.map(type=>`<div class="prewriting-item" data-type="${type}"><label for="pre-count-${type}">${labels[type]}</label><div class="prewriting-stepper"><button type="button" data-delta="-1" aria-label="${uiLang==='en'?'Remove':'Quitar'}: ${labels[type]}">−</button><input id="pre-count-${type}" type="number" inputmode="numeric" min="0" max="12" step="1" aria-label="${labels[type]}"><button type="button" data-delta="1" aria-label="${uiLang==='en'?'Add':'Añadir'}: ${labels[type]}">+</button></div></div>`).join('');
    }
    for(const item of box.children){
      const n=counts[item.dataset.type]||0;
      const input=item.querySelector('input');
      if(document.activeElement!==input)input.value=n;
      item.classList.toggle('selected',n>0);
      item.querySelector('[data-delta="-1"]').disabled=n===0;
      item.querySelector('[data-delta="1"]').disabled=n===12;
    }
    const total=Object.values(counts).reduce((a,b)=>a+b,0);
    $('prewriting-total').textContent=total+' '+(uiLang==='en'?'rows':total===1?'fila':'filas');
  }
  function changePrewritingCount(type,value){
    if(!Model.PREWRITING_TYPES.includes(type))return;
    const counts=Model.getPrewritingCounts(state);
    counts[type]=Math.max(0,Math.min(12,Math.floor(Number(value)||0)));
    state.prewritingCounts=counts;
    renderPrewritingControls();
    regenerate();
  }
  function applyPracticeGoal(goal) {
    state=Model.setPracticeGoal(state,goal);
    syncInputsFromState();
    regenerate();
  }

  function updateFontWarning() {
    const hasFont = Boolean(state.customFontFamily);
    if ($('custom-font-warning')) $('custom-font-warning').style.display = hasFont ? 'block' : 'none';
    if ($('btn-clear-font')) $('btn-clear-font').style.display = hasFont ? 'inline-flex' : 'none';
    syncArrowNumberControl();
    ['g-arrows-on', 'g-numbers-on', 'g-start-on', 'g-end-on', 'g-lift-on'].forEach((id) => {
      if ($(id)) $(id).disabled = hasFont;
    });
  }

  function syncDecorControls(){
    const layout=$('sel-decor-layout'),density=$('sel-decor-density'),box=$('decor-quick-options'),sample=$('decor-sample');
    if(layout)layout.value=state.decorLayout||'custom';
    if(density)density.value=String(state.decorIntensity??2);
    if(box)box.hidden=state.decorTheme==='none';
    if($('decor-wide-note')){
      $('decor-wide-note').hidden=!['wide','coloring'].includes(state.decorLayout);
      $('decor-wide-note').textContent=state.decorLayout==='coloring'?(uiLang==='en'?'Large illustrations in reserved top and bottom margins.':'Dibujos grandes en el espacio reservado arriba y abajo.'):(uiLang==='en'?'Reserves more room for illustrations.':'Reserva un poco más de margen para ilustraciones grandes.');
    }
    if(!sample)return;
    const key=[state.decorTheme,state.printMode].join(':');
    if(sample.dataset.key===key)return;
    sample.dataset.key=key;
    const Decor=window.Trazo.Decor;
    sample.innerHTML=state.decorTheme==='none'?'':`<svg viewBox="0 0 88 24" width="100%" aria-hidden="true">${[0,1,2,3].map((i)=>Decor.motifSvg(state.decorTheme,i,11+i*22,12,17,state.printMode)).join('')}</svg>`;
  }
  function applyDecorLayout(mode){
    if(mode==='custom'){state.decorLayout='custom';switchTier('customize');$('decor-advanced')?.classList.add('open');$('decor-advanced')?.scrollIntoView({block:'nearest'});syncDecorControls();regenerate();return;}
    state.decorLayout=mode;state.decorWide=mode==='wide';
    if(mode==='coloring'){Object.assign(state,{decorSizeMm:26,decorCorners:true,decorCornerCount:4,decorFrame:true,decorMargins:false,decorHeader:true,decorFooter:true,decorRowEnd:false});if(!state.decorIntensity)state.decorIntensity=2;syncInputsFromState();regenerate();return;}
    const border=mode!=='corners';
    if(mode!=='wide'&&Number(state.decorSizeMm)>18)state.decorSizeMm=11;
    Object.assign(state,{decorCorners:true,decorCornerCount:4,decorFrame:true,decorMargins:border,decorHeader:border,decorFooter:mode==='wide',decorRowEnd:border});
    if(mode==='wide')state.decorSizeMm=Math.max(13,Number(state.decorSizeMm)||11);
    if(!state.decorIntensity)state.decorIntensity=2;
    syncInputsFromState();regenerate();
  }

  function syncArrowNumberControl() {
    const input=$('chk-number-arrows');
    if(!input)return;
    input.checked=Boolean(state.showMovementNumbers);
    input.disabled=Boolean(state.customFontFamily)||!state.guides?.arrows?.enabled||state.guides.arrows.scope==='none';
  }

  function syncActiveCards() {
    syncArrowNumberControl();
    syncDecorControls();
    document.querySelectorAll('#goal-grid .goal-card').forEach((c) => {
      const selected=c.dataset.goal===state.practiceGoal;
      c.classList.toggle('active', selected);
      c.setAttribute('aria-checked',String(selected));
      c.tabIndex=selected?0:-1;
    });
    document.querySelectorAll('#print-mode-grid .pm-card').forEach((c) => {
      const on=c.dataset.pm===state.printMode;
      c.classList.toggle('active', on);
      c.setAttribute('aria-pressed',String(on));
    });
    const tp = Number(state.targetPages) || 1;
    let matchedChip = false;
    document.querySelectorAll('#pages-chips .chip').forEach((c) => {
      const isMatch = c.dataset.pages === String(tp);
      c.classList.toggle('active', isMatch);
      if (isMatch) matchedChip = true;
    });
    if (!matchedChip) {
      document.querySelector('#pages-chips .chip[data-pages="custom"]')?.classList.add('active');
    }
    if ($('custom-pages-row')) $('custom-pages-row').style.display = (!matchedChip || tp > 3) ? 'flex' : 'none';
  }

  function syncInputsFromState() {
    const setVal = (id, v) => { const el = $(id); if (el) el.value = v == null ? '' : v; };
    const setChk = (id, v) => { const el = $(id); if (el) el.checked = Boolean(v); };

    setVal('inp-text', state.text);
    setVal('inp-title', state.title);
    setVal('inp-instructions', state.instructions);
    setVal('sel-instr-mode', state.instructionMode || 'pictograms');
    setVal('inp-student-name', state.studentName);
    setVal('inp-student-date', state.studentDate);
    setVal('inp-student-grade', state.studentGrade);
    setVal('inp-student-group', state.studentGroup);
    setVal('inp-student-school', state.studentSchool);
    setVal('inp-student-teacher', state.studentTeacher);
    setVal('inp-custom-label', state.customFieldLabel);
    setVal('inp-custom-value', state.customFieldValue);

    const hf = state.headerFields || {};
    ['title', 'name', 'date', 'grade', 'group', 'school', 'teacher', 'subject', 'roll', 'custom'].forEach((k) => {
      setChk(`hf-${k}`, hf[k]);
    });

    setVal('sel-style-simple', state.style);
    setVal('sel-decor-simple', state.decorTheme);
    setVal('sel-decor-theme', state.decorTheme);
    setVal('sel-corner-count', String(state.decorCornerCount ?? 4));
    setVal('rng-decor-size', state.decorSizeMm ?? 8);
    setVal('rng-decor-int', state.decorIntensity ?? 2);
    setChk('chk-decor-header', state.decorHeader);
    setChk('chk-decor-footer', state.decorFooter);
    setChk('chk-decor-margins', state.decorMargins);
    setChk('chk-decor-rowend', state.decorRowEnd);
    setChk('chk-decor-frame', state.decorFrame);
    setChk('chk-draw-box', state.showDrawBox);

    setVal('sel-help-preset', state.helpPreset || 'progressive');
    setVal('sel-help-quick', state.helpPreset || 'progressive');
    setVal('sel-arrow-placement', state.arrowPlacement || 'exterior');
    const g = state.guides || {};
    setChk('g-arrows-on', g.arrows?.enabled); setVal('g-arrows-sc', g.arrows?.scope || 'firstRow');
    setChk('g-numbers-on', g.numbers?.enabled); setVal('g-numbers-sc', g.numbers?.scope || 'bannerOnly');
    setChk('g-start-on', g.startDot?.enabled); setVal('g-start-sc', g.startDot?.scope || 'firstRow');
    setChk('g-end-on', g.endDot?.enabled); setVal('g-end-sc', g.endDot?.scope || 'bannerOnly');
    setChk('g-lift-on', g.penLift?.enabled); setVal('g-lift-sc', g.penLift?.scope || 'none');
    setChk('chk-banner', state.showModelBanner);
    setChk('chk-legend', state.showLegend);

    setVal('sel-trace-mode', state.traceMode);
    setVal('rng-dot-size', state.dotSize);
    setVal('rng-dot-gap', state.dotGap);
    setVal('rng-trace-op', state.traceOpacity);
    setVal('inp-trace-color', state.traceColor);
    setVal('inp-line-color', state.lineColor);
    setVal('rng-line-op', state.lineOpacity);
    setVal('rng-line-width', state.lineWidth);

    setVal('sel-level', state.level);
    setVal('sel-pattern', state.pattern);
    setVal('inp-target-pages', state.targetPages || 1);
    setVal('rng-indep-ratio', state.independentRatio || 0);
    setVal('inp-reps', state.repetitions);
    setVal('inp-max-pages', state.maxPages);
    setVal('sel-writing-quantity',state.writingRows>0?'exact':'auto');
    setVal('inp-writing-rows',state.writingRows||3);
    syncQuantityControls();

    setVal('sel-ruling', state.ruling);
    setChk('chk-slant', state.slantGuides);

    setVal('sel-paper', state.paperSize);
    setVal('sel-orient', state.orientation);
    setVal('inp-cw', state.customWidthMm);
    setVal('inp-ch', state.customHeightMm);
    if ($('custom-size-row')) $('custom-size-row').style.display = state.paperSize === 'CUSTOM' ? 'grid' : 'none';
    setVal('inp-mt', state.marginTop);
    setVal('inp-mb', state.marginBottom);
    setVal('inp-ml', state.marginLeft);
    setVal('inp-mr', state.marginRight);
    setVal('rng-font-size', state.fontSizeMm);
    setVal('rng-char-space', state.charSpacing);
    setVal('rng-word-space', state.wordSpacing);
    setVal('rng-row-gap', state.rowGapMm);
    setChk('chk-header', state.showHeader);
    setChk('chk-footer', state.showFooter);
    setChk('chk-page-numbers', state.showPageNumbers);
    setChk('chk-margins', state.showMargins);

    renderPrewritingControls();

    const pr = state.pageRepeat || {};
    setVal('rep-title', pr.title || 'all');
    setVal('rep-fields', pr.headerFields || 'first');
    setVal('rep-instr', pr.instructions || 'first');
    setVal('rep-banner', pr.banner || 'first');
    setVal('rep-decor', pr.decor || 'all');
    setVal('rep-num', pr.pageNumbers || 'all');

    updateRangeReadouts();
    syncActiveCards();
    updateFontWarning();
  }

  function updateRangeReadouts() {
    const map = [
      ['out-font-size', `${Number(state.fontSizeMm).toFixed(1)} mm`],
      ['out-indep-ratio', `${Math.round(Number(state.independentRatio) || 0)}%`],
      ['out-dot-size', `${Number(state.dotSize).toFixed(2)} mm`],
      ['out-dot-gap', `${Number(state.dotGap).toFixed(2)} mm`],
      ['out-trace-op', `${Math.round(Number(state.traceOpacity) * 100)}%`],
      ['out-row-gap', `${Number(state.rowGapMm).toFixed(1)} mm`],
      ['out-char-space', `${Number(state.charSpacing).toFixed(2)}×`],
      ['out-word-space', `${Number(state.wordSpacing).toFixed(2)}×`],
      ['out-line-op', `${Math.round(Number(state.lineOpacity) * 100)}%`],
      ['out-line-width', `${Number(state.lineWidth).toFixed(2)} mm`],
      ['out-decor-size', `${Number(state.decorSizeMm || 8).toFixed(1)} mm`],
      ['out-decor-int', `${state.decorIntensity}/3`]
    ];
    for (const [id, txt] of map) {const el=$(id);if(el&&el.textContent!==txt)el.textContent=txt;}
  }

  function syncQuantityControls(){
    const exact=state.writingRows>0;
    if($('writing-rows-field'))$('writing-rows-field').hidden=!exact;
    if($('auto-pages-options'))$('auto-pages-options').hidden=exact;
  }

  function syncPageSelection(){
    const box=$('page-pills');if(!box)return;
    for(const el of box.querySelectorAll('[data-jump-page]')){
      const active=Number(el.dataset.jumpPage)===currentPage;
      el.classList.toggle('active',active);
      if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    }
  }

  function renderPageStrip() {
    const box = $('page-pills');
    if (!box || !currentDoc) return;
    box.innerHTML = currentDoc.pages.map((p, idx) => {
      const lbl = p.extraKind === 'independent' ? `P${p.pageNumber} (Libre)` : p.extraKind === 'continuation' ? `P${p.pageNumber} (Práctica)` : `P${p.pageNumber}`;
      const del = p.extraPageId ? `<button type="button" class="pill-del" data-del-ep="${p.extraPageId}" title="Quitar página">×</button>` : '';
      return `<div class="page-pill${idx === currentPage ? ' active' : ''}" data-jump-page="${idx}" tabindex="0" role="button" aria-label="Página ${p.pageNumber}"${idx===currentPage?' aria-current="page"':''}><span>${lbl}</span>${del}</div>`;
    }).join('');
    box.querySelectorAll('[data-jump-page]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.dataset.delEp) return;
        ensureDocument();
        currentPage = Number(el.dataset.jumpPage) || 0;
        viewMode = 'single';
        renderPreview();
      });
      el.addEventListener('keydown',e=>{if(e.target===el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();el.click();}});
    });
    box.querySelectorAll('[data-del-ep]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.extraPages = (state.extraPages || []).filter((ep) => ep.id !== btn.dataset.delEp);
        regenerate();
      });
    });
  }

  function regenerate() {
    dirty = true;
    revision++;
    renderClient?.cancel();
    scheduleSave();
    queuePreview();
  }

  function computeFitZoom(page) {
    const stage = $('preview-stage');
    if (!stage) return 1;
    const sw = Math.max(200, stage.clientWidth - 44);
    const sh = Math.max(200, stage.clientHeight - 44);
    const pxPerMm = 3.7795275591;
    const pw = page.widthMm * pxPerMm;
    const ph = page.heightMm * pxPerMm;
    if (fitMode === 'width') return Math.max(0.25, Math.min(2.2, sw / pw));
    if (fitMode === 'page') return Math.max(0.25, Math.min(2.0, Math.min(sw / pw, sh / ph)));
    return zoom;
  }

  function resetGrid(){
    gridObserver?.disconnect();gridObserver=null;
  }
  function clearPreview(){
    resetGrid();renderClient?.dispose();svgCache.clear();
    const stage=$('preview-stage');if(stage){stage.replaceChildren();delete stage.dataset.renderKey;}
  }
  async function paintCard(card,index){
    if(!card.isConnected||card.dataset.pending||card.firstElementChild||!previewVisible())return;
    const rev=revision,doc=currentDoc,snapshot=documentState;
    card.dataset.pending='1';card.setAttribute('aria-busy','true');card.dataset.loadingLabel=uiLang==='en'?'Preparing your worksheet…':'Preparando tu hoja…';
    try{
      let svg=svgCache.get(index);
      if(!svg){
        try{
          if(!renderClient)throw Error('Worker unavailable');
          const result=await renderClient.request('svg',snapshot,rev,index);
          if(rev!==revision||doc!==currentDoc||!previewVisible()||!card.isConnected)return;
          svg=result.svg;remoteWarnings=result.warnings;renderWarnings();
          if(svgCache.size>=(mobileQuery.matches?3:8))svgCache.delete(svgCache.keys().next().value);
          svgCache.set(index,svg);
        }catch(e){
          if(rev!==revision||doc!==currentDoc||!card.isConnected||!previewVisible())return;
          svg=previewSvg(doc.pages[index],index);renderWarnings();
        }
      }
      if(rev===revision&&doc===currentDoc&&card.isConnected&&previewVisible()&&card.dataset.offscreen!=='1')card.innerHTML=svg;
    }catch(err){
      if(rev===revision&&doc===currentDoc&&card.isConnected){const error=document.createElement('p');error.className='preview-error';error.setAttribute('role','status');error.textContent=uiLang==='en'?'Preview could not be generated. Change a setting to try again.':'No se pudo generar la vista previa. Cambia un ajuste para reintentar.';card.replaceChildren(error);console.error(err);}
    }finally{delete card.dataset.pending;card.removeAttribute('aria-busy');}
  }
  function mountGrid(stage){
    resetGrid();
    const cards=stage.querySelectorAll('.sheet-card');
    if(typeof IntersectionObserver!=='function'){for(const card of cards)paintCard(card,Number(card.dataset.jump));return;}
    gridObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){const card=entry.target;
        if(entry.isIntersecting){delete card.dataset.offscreen;paintCard(card,Number(card.dataset.jump));}
        else{card.dataset.offscreen='1';card.replaceChildren();}
      }
    },{root:stage,rootMargin:'160px'});
    for(const c of cards)gridObserver.observe(c);
  }
  function renderWarnings(){
    const gw=$('guide-warning');
    if(gw){
      const warnings=remoteWarnings||currentDoc.guideWarnings||[];
      const long=warnings.some(w=>w.kind==='longModel');
      const fit=warnings.some(w=>!['longModel','unsupported','exactCoverage'].includes(w.kind));
      const missing=warnings.find(w=>w.kind==='unsupported');
      const coverage=warnings.some(w=>w.kind==='exactCoverage');
      gw.textContent=[long?(uiLang==='en'?'The enlarged example is too long. Use a shorter text or enable guidance in practice rows.':'El ejemplo ampliado es demasiado largo. Usa un texto más corto o activa las guías en las filas.'):null,fit?(uiLang==='en'?'Some guides do not fit. Try larger letters or use guidance only in the example.':'Algunas guías no caben sin estorbar. Prueba letras más grandes o muestra las guías solo en el ejemplo.'):null].filter(Boolean).join(' ');
      if(coverage)gw.textContent+=' '+(uiLang==='en'?'Some text does not fit within the requested number of rows. Increase the number of rows.':'Parte del texto no cabe en el número de filas elegido. Aumenta la cantidad de filas.');
      if(missing)gw.textContent+=' '+(uiLang==='en'?'Unsupported characters (not traced): ':'Caracteres sin trazos disponibles (no se imprimirán): ')+missing.chars.join(' ');
      gw.style.display=warnings.length?'block':'none';
    }
  }
  function renderPreview() {
    if (!previewVisible()) return;
    const wasDirty = dirty;
    ensureDocument();
    if (!currentDoc.pages.length) return;
    if (wasDirty || $('page-pills').dataset.revision !== String(revision)) { renderPageStrip(); $('page-pills').dataset.revision = String(revision); }
    syncPageSelection();
    const stage = $('preview-stage');
    if (!stage) return;
    const first = currentDoc.pages[currentPage] || currentDoc.pages[0];

    if ($('dims-pill')) $('dims-pill').textContent = `${first.widthMm.toFixed(0)} × ${first.heightMm.toFixed(0)} mm`;
    renderWarnings();
    if ($('overflow-banner')) $('overflow-banner').style.display = currentDoc.overflow ? 'block' : 'none';
    if ($('page-info')) $('page-info').textContent = tr('pageOf', { c: currentPage + 1, t: currentDoc.pages.length });

    const pxPerMm = 3.7795275591;
    if (viewMode === 'grid') {
      stage.classList.add('grid-mode');
      const thumbZoom = Math.max(0.22, Math.min(0.45, (stage.clientWidth - 60) / (first.widthMm * pxPerMm * 2.3)));
      if ($('zoom-readout')) $('zoom-readout').textContent = `${Math.round(thumbZoom * 100)}%`;
      const gridKey=`grid:${revision}:${currentPage}:${thumbZoom.toFixed(3)}`;
      if(stage.dataset.renderKey!==gridKey){
      resetGrid();stage.dataset.renderKey=gridKey;
      stage.innerHTML = currentDoc.pages.map((p, i) => {
        const wPx = Math.round(p.widthMm * pxPerMm * thumbZoom);
        const hPx = Math.round(p.heightMm * pxPerMm * thumbZoom);
        return `<div class="sheet-card" data-jump="${i}" style="width:${wPx}px;height:${hPx}px;cursor:pointer;${i === currentPage ? 'outline:2px solid var(--accent);' : ''}"></div>`;
      }).join('');
      stage.querySelectorAll('.sheet-card').forEach((card) => {
        card.addEventListener('click', () => { currentPage = Number(card.dataset.jump) || 0; viewMode = 'single'; renderPreview(); renderPageStrip(); });
      });mountGrid(stage);} else if(!gridObserver) mountGrid(stage);
    } else {
      resetGrid();stage.classList.remove('grid-mode');
      zoom = computeFitZoom(first);
      if ($('zoom-readout')) $('zoom-readout').textContent = `${Math.round(zoom * 100)}%`;
      const wPx = Math.round(first.widthMm * pxPerMm * zoom);
      const hPx = Math.round(first.heightMm * pxPerMm * zoom);
      const key=`single:${revision}:${currentPage}`;
      const card=stage.firstElementChild;
      if(stage.dataset.renderKey===key&&card){
        card.style.width=`${wPx}px`;card.style.height=`${hPx}px`;
      }else{
        stage.dataset.renderKey=key;
        stage.innerHTML = `<div class="sheet-card" style="width:${wPx}px;height:${hPx}px"></div>`;
      }
      paintCard(stage.firstElementChild,currentPage);
    }
    if ($('btn-grid-view')) $('btn-grid-view').textContent = viewMode === 'grid' ? 'Una página' : 'Ver todas';
    if ($('btn-quick-bw')) $('btn-quick-bw').textContent = state.printMode === 'bw' ? 'Color' : 'B/N';
  }

  function printDocument() {
    ensureDocument();
    if (!currentDoc.pages.length) return;
    const printRoot = $('print-root');
    const first = currentDoc.pages[0];
    let dynStyle = $('dynamic-print-page');
    if (!dynStyle) { dynStyle = document.createElement('style'); dynStyle.id = 'dynamic-print-page'; document.head.appendChild(dynStyle); }
    dynStyle.textContent = `@page { size: ${first.widthMm}mm ${first.heightMm}mm; margin: 0; }`;
    currentDoc.prepareAll?.();
    printRoot.innerHTML = currentDoc.pages
      .map((p) => `<div class="print-page" style="width:${p.widthMm}mm;height:${p.heightMm}mm;">${Renderer.renderPageSvg(p, documentState, { showMargins: false })}</div>`)
      .join('');
    window.print();
  }

  function openPractice() {
    ensureDocument();
    if (!currentDoc.pages.length) return;
    practicePage = currentPage;
    $('practice-overlay').classList.add('open');
    renderPracticePage();
  }

  function renderPracticePage() {
    const p = currentDoc.preparePage?.(practicePage) || currentDoc.pages[practicePage] || currentDoc.pages[0];
    const sheet = $('practice-sheet'), stage = $('practice-stage');
    const maxW = Math.max(240, stage.clientWidth - 28), maxH = Math.max(240, stage.clientHeight - 28);
    const ratio = p.widthMm / p.heightMm;
    let w = maxW, h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    sheet.style.width = `${Math.round(w)}px`; sheet.style.height = `${Math.round(h)}px`;
    $('practice-svg-wrap').innerHTML = Renderer.renderPageSvg(p, documentState, { showMargins: false });
    const canvas = $('practice-canvas');
    if (!practiceCtrl) practiceCtrl = Practice.createPracticeController(canvas, { color: '#3D7A68', size: 6 });
    else practiceCtrl.clear();
    practiceCtrl.resize();
    if ($('practice-page-info')) $('practice-page-info').textContent = tr('pageOf', { c: practicePage + 1, t: currentDoc.pages.length });
  }

  async function saveCurrentProject() {
    const id = state.projectId || `proj_${Date.now()}`;
    state.projectId = id;
    await Storage.saveProject({
      id,
      title: state.title || state.text.slice(0, 28) || tr('defaultTitle'),
      previewText: (state.text || '').slice(0, 48),
      favorite: Boolean(state.favorite),
      updatedAt: Date.now(),
      state: JSON.parse(JSON.stringify(state))
    });
    Storage.saveSession(state);
    showToast(tr('savedLocal'));
  }

  async function renderProjectsModal() {
    const list = await Storage.listProjects();
    const box = $('projects-list');
    if (!box) return;
    if (!list.length) { box.innerHTML = `<div class="privacy-badge">${tr('emptyProjects')}</div>`; return; }
    box.innerHTML = list.map((p) => {
      const dt = new Date(p.updatedAt).toLocaleDateString(uiLang === 'en' ? 'en-US' : 'es-MX');
      return `<div class="project-item">` +
        `<div class="project-meta"><div class="project-title">${p.favorite ? '★ ' : ''}${p.title}</div>` +
        `<div class="project-sub">${p.previewText || '—'} · ${dt}</div></div>` +
        `<button class="btn btn-sm" data-open="${p.id}">Abrir</button>` +
        `<button class="btn btn-sm btn-icon" data-fav="${p.id}"> ${p.favorite ? '★' : '☆'}</button>` +
        `<button class="btn btn-sm btn-coral btn-icon" data-del="${p.id}">×</button></div>`;
    }).join('');
    box.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      const found = list.find((x) => x.id === b.dataset.open);
      if (found) { state = Model.migrateState(found.state, uiLang); currentPage = 0; syncInputsFromState(); renderStyleCards(); regenerate(); closeModal('modal-projects'); }
    }));
    box.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', async () => {
      const found = list.find((x) => x.id === b.dataset.fav);
      if (found) { found.favorite = !found.favorite; await Storage.saveProject(found); renderProjectsModal(); }
    }));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      await Storage.deleteProject(b.dataset.del); renderProjectsModal();
    }));
  }

  function openModal(id) { $(id)?.classList.add('open'); }
  function closeModal(id) { $(id)?.classList.remove('open'); }

  function bindInput(id, key, type, onAfter) {
    const el = $(id);
    if (!el) return;
    const evt = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
    el.addEventListener(evt, () => {
      if (type === 'bool') state[key] = el.checked;
      else if (type === 'num') state[key] = Number(el.value);
      else state[key] = el.value;
      updateRangeReadouts();
      if (onAfter) onAfter();
      regenerate();
    });
  }

  function bindGuide(key, chkId, selId) {
    const chk = $(chkId), sel = $(selId);
    if (chk) chk.addEventListener('change', () => {
      state.guides[key].enabled = chk.checked;
      if (chk.checked && state.guides[key].scope === 'none') {
        state.guides[key].scope = key === 'numbers' ? 'bannerOnly' : 'firstRow';
        if (sel) sel.value = state.guides[key].scope;
      }
      state.helpPreset = 'custom';
      if ($('sel-help-preset')) $('sel-help-preset').value = 'custom';
      if ($('sel-help-quick')) $('sel-help-quick').value = 'custom';
      syncActiveCards();
      regenerate();
    });
    if (sel) sel.addEventListener('change', () => {
      state.guides[key].scope = sel.value;
      if (sel.value === 'none') { state.guides[key].enabled = false; if (chk) chk.checked = false; }
      else { state.guides[key].enabled = true; if (chk) chk.checked = true; }
      state.helpPreset = 'custom';
      if ($('sel-help-preset')) $('sel-help-preset').value = 'custom';
      if ($('sel-help-quick')) $('sel-help-quick').value = 'custom';
      syncActiveCards();
      regenerate();
    });
  }

  function wireEvents() {
    document.querySelectorAll('.tier-tab').forEach((b) => b.addEventListener('click', () => switchTier(b.dataset.tier)));
    document.querySelector('.tier-tabs')?.addEventListener('keydown', e => {
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      const tabs=[...document.querySelectorAll('.tier-tab')],i=tabs.indexOf(e.target);
      if(i<0)return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
      switchTier(tabs[next].dataset.tier);tabs[next].focus();
    });
    $('btn-more-templates')?.addEventListener('click',()=>{switchTier('customize');const chips=$('template-chips');chips?.closest('.accordion')?.classList.add('open');chips?.scrollIntoView({block:'nearest'});});
    document.querySelectorAll('.accordion-head').forEach((btn) => btn.addEventListener('click', () => btn.parentElement.classList.toggle('open')));
    document.querySelectorAll('.mobile-tab').forEach((b) => b.addEventListener('click', () => applyMobileTab(b.dataset.tab)));

    $('btn-lang')?.addEventListener('click', () => {
      uiLang = uiLang === 'es' ? 'en' : 'es';
      state.lang = uiLang; prefs.lang = uiLang; Storage.savePrefs(prefs);
      $('btn-lang').textContent = uiLang.toUpperCase();
      applyTranslations(); populateSelects(); renderTemplateChips(); renderStyleCards(); regenerate();
    });
    $('btn-theme')?.addEventListener('click', () => { uiTheme = uiTheme === 'dark' ? 'light' : 'dark'; applyTheme(); });

    // Paso 1: accesos rápidos
    document.querySelectorAll('#quick-access-chips [data-quick]').forEach((b) => b.addEventListener('click', () => applyQuickAccess(b.dataset.quick)));
    // Paso 2: objetivo de práctica visual
    document.querySelectorAll('#goal-grid .goal-card').forEach((b) => b.addEventListener('click', () => applyPracticeGoal(b.dataset.goal)));
    $('goal-grid')?.addEventListener('keydown',e=>{
      const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
      if(!keys.includes(e.key))return;
      const buttons=[...$('goal-grid').querySelectorAll('[data-goal]')];
      const index=buttons.indexOf(e.target);
      if(index<0)return;
      e.preventDefault();
      const delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
      const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+delta+buttons.length)%buttons.length;
      applyPracticeGoal(buttons[next].dataset.goal);
      buttons[next].focus();
    });
    $('chk-prewriting')?.addEventListener('change',e=>{
      state=Model.setPrewritingEnabled(state,e.target.checked);
      renderPrewritingControls();
      regenerate();
    });
    // Paso 3: modos de impresión visibles
    document.querySelectorAll('#print-mode-grid .pm-card').forEach((b) => b.addEventListener('click', () => {
      const prior=state.printMode;
      state.printMode = b.dataset.pm;
      if(state.printMode==='coloring' && prior!=='coloring' && state.decorLayout==='border') {applyDecorLayout('coloring');return;}
      if(prior==='coloring'&&state.printMode!=='coloring'&&state.decorLayout==='coloring'){applyDecorLayout('border');return;}
      syncActiveCards();
      regenerate();
    }));
    $('sel-style-simple')?.addEventListener('change', (e) => { state.style = e.target.value; state.customFontFamily = ''; state.customFontName=''; state.customFontData=''; updateFontWarning(); renderStyleCards(); regenerate(); });
    $('sel-decor-simple')?.addEventListener('change', (e) => { const wasNone=state.decorTheme==='none';state.decorTheme = e.target.value; if(wasNone&&state.decorTheme!=='none'&&(!state.decorCorners&&!state.decorMargins&&!state.decorHeader&&!state.decorFooter&&!state.decorRowEnd)){state.decorLayout='border';state.decorWide=false;Object.assign(state,{decorCorners:true,decorCornerCount:4,decorMargins:true,decorHeader:true,decorFrame:true,decorRowEnd:true,decorIntensity:2});syncInputsFromState();} if ($('sel-decor-theme')) $('sel-decor-theme').value = state.decorTheme; syncDecorControls(); regenerate(); });

    $('sel-decor-layout')?.addEventListener('change',e=>applyDecorLayout(e.target.value));
    $('sel-decor-density')?.addEventListener('change',e=>{state.decorIntensity=Number(e.target.value);syncInputsFromState();regenerate();});

    // Paso 4: cantidad de escritura y hojas.
    $('sel-writing-quantity')?.addEventListener('change',e=>{
      state.writingRows=e.target.value==='exact'?Math.max(1,Math.min(200,Math.floor(Number($('inp-writing-rows').value)||3))):0;
      state.fillPage=!state.writingRows;
      syncQuantityControls();regenerate();
    });
    $('inp-writing-rows')?.addEventListener('change',e=>{
      state.writingRows=Math.max(1,Math.min(200,Math.floor(Number(e.target.value)||1)));
      e.target.value=state.writingRows;state.fillPage=false;regenerate();
    });
    // Cantidad mínima de hojas (modo automático).
    document.querySelectorAll('#pages-chips .chip').forEach((b) => b.addEventListener('click', () => {
      const val = b.dataset.pages;
      if (val === 'custom') {
        if ($('custom-pages-row')) $('custom-pages-row').style.display = 'flex';
        document.querySelectorAll('#pages-chips .chip').forEach((c) => c.classList.toggle('active', c === b));
      } else {
        state.targetPages = Number(val) || 1;
        if ($('inp-target-pages')) $('inp-target-pages').value = state.targetPages;
        syncActiveCards();
        regenerate();
      }
    }));
    bindInput('inp-target-pages', 'targetPages', 'num', syncActiveCards);
    bindInput('rng-indep-ratio', 'independentRatio', 'num');

    // Paso 5 y topbar PDF/Imprimir
    let exporting=false;
    const runExport = async (fn) => {
      if(exporting)return;exporting=true;
      try { showToast(tr('generating'), 3000); await new Promise(resolve => setTimeout(resolve, 30)); const doc=ensureDocument(),snapshot=documentState,page=currentPage;await fn(doc,snapshot,page);showToast(tr('exportDone')); }
      catch (err) { console.error(err); showToast(tr('exportError')); }
      finally{exporting=false;}
    };
    const doPdf = () => runExport((doc,s) => Exporters.exportPdf(doc,s));
    // Menú desplegable Descargar (Fase 3)
    const dlBtn = $('btn-top-download');
    const dlDrop = $('download-dropdown');
    const closeDl = () => { dlDrop?.classList.remove('open'); dlBtn?.setAttribute('aria-expanded', 'false'); };
    dlBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !dlDrop.classList.contains('open');
      dlDrop.classList.toggle('open', willOpen);
      dlBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      if (dlDrop && !dlDrop.contains(e.target) && e.target !== dlBtn && !dlBtn?.contains(e.target)) closeDl();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDl(); });
    dlDrop?.querySelectorAll('[data-dl]').forEach((b) => {
      b.addEventListener('click', () => {
        const kind = b.dataset.dl;
        closeDl();
        if (kind === 'pdf') doPdf();
        else if (kind === 'png') runExport((doc,s,page) => Exporters.exportRaster(doc,s, {
          dpi: $('sel-top-dpi')?.value || 300,
          format: 'image/png',
          transparentBg: false,
          allPages: Boolean($('chk-top-all')?.checked),
          pageIndex: page
        }));
        else if (kind === 'docx') runExport((doc,s) => Exporters.exportDocx(doc,s));
        else if (kind === 'svg') runExport((doc,s,page) => Exporters.exportSvg(doc,s,page));
        else if (kind === 'jpeg') runExport((doc,s,page) => Exporters.exportRaster(doc,s, { dpi: 300, format: 'image/jpeg', pageIndex: page }));
        else if (kind === 'webp') runExport((doc,s,page) => Exporters.exportRaster(doc,s, { dpi: 300, format: 'image/webp', pageIndex: page }));
        else if (kind === 'json') Exporters.exportProjectJson(state);
      });
    });
    $('btn-step-pdf')?.addEventListener('click', doPdf);
    $('btn-step-print')?.addEventListener('click', printDocument);
    $('btn-step-more')?.addEventListener('click', () => openModal('modal-export'));

    // Group generation is deliberately ephemeral: never store pupil names in
    // the editor session, project database or any remote service.
    let batchBusy=false, batchCanceled=false;
    const batchDialog=$('batch-dialog'), batchNames=$('batch-names'), batchStatus=$('batch-status'), batchProgress=$('batch-progress');
    const batchGenerate=$('batch-generate'),batchClose=$('batch-close');
    $('btn-batch')?.addEventListener('click',()=>{batchStatus.textContent='';batchProgress.hidden=true;batchDialog.showModal();batchNames.focus();});
    batchDialog?.addEventListener('close',()=>{batchNames.value='';batchStatus.textContent='';batchProgress.hidden=true;});
    batchDialog?.addEventListener('cancel',e=>{if(batchBusy){e.preventDefault();batchCanceled=true;}});
    batchClose?.addEventListener('click',()=>{if(batchBusy){batchCanceled=true;return;}batchDialog.close();});
    batchGenerate?.addEventListener('click',async()=>{
      if(batchBusy||exporting)return;
      try{
        const names=Exporters.parseStudentNames(batchNames.value);
        const snapshot=JSON.parse(JSON.stringify(state));
        batchBusy=true;batchCanceled=false;exporting=true;batchGenerate.disabled=true;batchNames.disabled=true;
        batchClose.textContent=tr('batchCancel');
        batchProgress.hidden=false;batchProgress.max=names.length;batchProgress.value=0;
        const result=await Exporters.exportStudentZip(snapshot,names,(n,total)=>{
          batchProgress.value=n;
          batchStatus.textContent=tr('batchProgress',{n:Math.min(n+1,total),total});
        },()=>batchCanceled);
        batchStatus.textContent=tr('batchDone',{n:result.count})+(result.warnings.length?' '+tr('batchWarning',{rows:result.warnings.join(', ')}):'');
        batchNames.value='';
      }catch(err){
        const message=tr(err.message);
        batchStatus.textContent=message===err.message?tr('exportError'):message;
        if(message===err.message)console.error(err);
      }finally{
        batchBusy=false;exporting=false;batchGenerate.disabled=false;batchNames.disabled=false;batchClose.textContent=tr('batchClose');
      }
    });


    // Campos principales y avanzados
    bindInput('inp-text', 'text', 'str');
    bindInput('inp-title', 'title', 'str');
    bindInput('inp-instructions', 'instructions', 'str');
    bindInput('sel-instr-mode', 'instructionMode', 'str');
    bindInput('inp-student-name', 'studentName', 'str');
    bindInput('inp-student-date', 'studentDate', 'str');
    bindInput('inp-student-grade', 'studentGrade', 'str');
    bindInput('inp-student-group', 'studentGroup', 'str');
    bindInput('inp-student-school', 'studentSchool', 'str');
    bindInput('inp-student-teacher', 'studentTeacher', 'str');
    bindInput('inp-custom-label', 'customFieldLabel', 'str');
    bindInput('inp-custom-value', 'customFieldValue', 'str');

    ['title', 'name', 'date', 'grade', 'group', 'school', 'teacher', 'subject', 'roll', 'custom'].forEach((k) => {
      const el = $(`hf-${k}`);
      if (el) el.addEventListener('change', () => { state.headerFields[k] = el.checked; regenerate(); });
    });

    // Guías pedagógicas independientes + presets
    for (const id of ['sel-help-preset','sel-help-quick']) $(id)?.addEventListener('change', (e) => {
      if (e.target.value !== 'custom') { state = Model.applyHelpPreset(state, e.target.value); syncInputsFromState(); regenerate(); }
      else {state.helpPreset='custom';syncInputsFromState();if(id==='sel-help-quick'){switchTier('customize');const select=$('sel-help-preset');select?.closest('.accordion')?.classList.add('open');select?.focus();}scheduleSave();}
    });
    bindInput('sel-arrow-placement', 'arrowPlacement', 'str');
    bindInput('chk-number-arrows', 'showMovementNumbers', 'bool');
    bindGuide('arrows', 'g-arrows-on', 'g-arrows-sc');
    bindGuide('numbers', 'g-numbers-on', 'g-numbers-sc');
    bindGuide('startDot', 'g-start-on', 'g-start-sc');
    bindGuide('endDot', 'g-end-on', 'g-end-sc');
    bindGuide('penLift', 'g-lift-on', 'g-lift-sc');
    bindInput('chk-banner', 'showModelBanner', 'bool');
    bindInput('chk-legend', 'showLegend', 'bool');

    // Decoraciones por zonas
    bindInput('sel-decor-theme', 'decorTheme', 'str', () => { if ($('sel-decor-simple')) $('sel-decor-simple').value = state.decorTheme; syncDecorControls(); });
    bindInput('sel-corner-count', 'decorCornerCount', 'num', () => { state.decorCorners = state.decorCornerCount > 0; state.decorLayout='custom'; syncDecorControls(); });
    bindInput('rng-decor-size', 'decorSizeMm', 'num');
    bindInput('rng-decor-int', 'decorIntensity', 'num',syncDecorControls);
    bindInput('chk-decor-header', 'decorHeader', 'bool',()=>{state.decorLayout='custom';syncDecorControls();});
    bindInput('chk-decor-footer', 'decorFooter', 'bool',()=>{state.decorLayout='custom';syncDecorControls();});
    bindInput('chk-decor-margins', 'decorMargins', 'bool',()=>{state.decorLayout='custom';syncDecorControls();});
    bindInput('chk-decor-rowend', 'decorRowEnd', 'bool',()=>{state.decorLayout='custom';syncDecorControls();});
    bindInput('chk-decor-frame', 'decorFrame', 'bool',()=>{state.decorLayout='custom';syncDecorControls();});
    bindInput('chk-draw-box', 'showDrawBox', 'bool');
    $('btn-no-decor')?.addEventListener('click', () => {
      state.decorLayout='custom';state.decorWide=false; state.decorTheme = 'none'; state.decorCornerCount = 0; state.decorCorners = false; state.decorFrame = false;
      state.decorRowEnd = false; state.decorHeader = false; state.decorFooter = false; state.decorMargins = false;
      syncInputsFromState(); regenerate();
    });

    // Reglas de repetición en cuadernillo
    [['rep-title', 'title'], ['rep-fields', 'headerFields'], ['rep-instr', 'instructions'], ['rep-banner', 'banner'], ['rep-decor', 'decor'], ['rep-num', 'pageNumbers']].forEach(([id, key]) => {
      const el = $(id);
      if (el) el.addEventListener('change', () => { state.pageRepeat[key] = el.value; regenerate(); });
    });

    // Resto de controles
    $('sel-level')?.addEventListener('change', (e) => { state = Model.applyLevelPreset(state, e.target.value); syncInputsFromState(); regenerate(); });
    bindInput('sel-pattern', 'pattern', 'str',()=>{
      const p=state.pattern;
      state.practiceGoal=p==='independent'?'copy':['autonomy','decomposition'].includes(p)?'trace-and-write':p==='imitation'&&state.helpPreset==='full'?'direction':'trace';
      if(state.practiceGoal==='copy')state.traceMode='solid';
      else if(state.traceMode==='solid')state.traceMode='dots';
      syncInputsFromState();
    });
    bindInput('sel-trace-mode', 'traceMode', 'str');
    bindInput('rng-dot-size', 'dotSize', 'num');
    bindInput('rng-dot-gap', 'dotGap', 'num');
    bindInput('rng-trace-op', 'traceOpacity', 'num');
    bindInput('inp-trace-color', 'traceColor', 'str');
    bindInput('inp-line-color', 'lineColor', 'str');
    bindInput('rng-line-op', 'lineOpacity', 'num');
    bindInput('rng-line-width', 'lineWidth', 'num');
    bindInput('sel-ruling', 'ruling', 'str');
    bindInput('chk-slant', 'slantGuides', 'bool');
    bindInput('sel-paper', 'paperSize', 'str', () => { if ($('custom-size-row')) $('custom-size-row').style.display = state.paperSize === 'CUSTOM' ? 'grid' : 'none'; });
    bindInput('sel-orient', 'orientation', 'str');
    bindInput('inp-cw', 'customWidthMm', 'num');
    bindInput('inp-ch', 'customHeightMm', 'num');
    bindInput('inp-mt', 'marginTop', 'num');
    bindInput('inp-mb', 'marginBottom', 'num');
    bindInput('inp-ml', 'marginLeft', 'num');
    bindInput('inp-mr', 'marginRight', 'num');
    bindInput('rng-font-size', 'fontSizeMm', 'num');
    bindInput('rng-char-space', 'charSpacing', 'num');
    bindInput('rng-word-space', 'wordSpacing', 'num');
    bindInput('rng-row-gap', 'rowGapMm', 'num');
    bindInput('inp-reps', 'repetitions', 'num');
    bindInput('inp-max-pages', 'maxPages', 'num');

    bindInput('chk-header', 'showHeader', 'bool');
    bindInput('chk-footer', 'showFooter', 'bool');
    bindInput('chk-page-numbers', 'showPageNumbers', 'bool');
    bindInput('chk-margins', 'showMargins', 'bool');
    $('prewriting-counts')?.addEventListener('click',e=>{
      const b=e.target.closest('button[data-delta]');if(!b)return;
      const type=b.closest('[data-type]').dataset.type;
      changePrewritingCount(type,(Model.getPrewritingCounts(state)[type]||0)+Number(b.dataset.delta));
    });
    $('prewriting-counts')?.addEventListener('change',e=>{
      if(e.target.tagName!=='INPUT')return;
      const type=e.target.closest('[data-type]').dataset.type;
      changePrewritingCount(type,e.target.value);
      e.target.value=Model.getPrewritingCounts(state)[type];
    });
    $('btn-prewriting-mixed')?.addEventListener('click',()=>{
      state.prewritingCounts=null;state.prewritingType='mixed';state.prewritingRows=5;renderPrewritingControls();regenerate();
    });
    $('btn-prewriting-clear')?.addEventListener('click',()=>{
      state.prewritingCounts={};renderPrewritingControls();regenerate();
    });

    // Filas y páginas extra
    $('btn-add-blank-row')?.addEventListener('click', () => { state.rowOverrides = state.rowOverrides || { removed: [], extraBlanks: 0 }; state.rowOverrides.extraBlanks = (state.rowOverrides.extraBlanks || 0) + 1; regenerate(); });
    $('btn-reset-rows')?.addEventListener('click', () => { state.rowOverrides = { removed: [], extraBlanks: 0 }; regenerate(); });
    $('btn-add-cont')?.addEventListener('click', () => {
      state.extraPages = state.extraPages || [];
      state.extraPages.push({ id: `ep_${Date.now()}`, kind: 'continuation', hideHeader: false, hideBanner: true });
      jumpToLast = true;
      regenerate();
    });
    $('btn-add-indep')?.addEventListener('click', () => {
      state.extraPages = state.extraPages || [];
      state.extraPages.push({ id: `ep_${Date.now()}`, kind: 'independent', hideHeader: true, hideBanner: true });
      jumpToLast = true;
      regenerate();
    });

    // Fuente local externa
    $('inp-custom-font')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      try {
        if(file.size>2*1024*1024) throw Error('Font file too large');
        const buf = await file.arrayBuffer();
        const familyName = `TrazoCustom_${Date.now()}`;
        const face = new FontFace(familyName, buf);
        await face.load(); document.fonts.add(face);
        const b64=Array.from(new Uint8Array(buf),b=>String.fromCharCode(b)).join('');
        state.customFontData=btoa(b64); state.customFontFamily = familyName; state.customFontName = file.name;
        updateFontWarning(); renderStyleCards(); regenerate(); showToast(file.name);
      } catch (_) { showToast(tr('exportError')); }
    });
    $('btn-clear-font')?.addEventListener('click', () => { state.customFontFamily = ''; state.customFontName = ''; state.customFontData=''; updateFontWarning(); renderStyleCards(); regenerate(); });

    // Toolbar vista previa
    $('btn-zoom-in')?.addEventListener('click', () => { fitMode = 'manual'; zoom = Math.min(2.4, zoom * 1.15); renderPreview(); });
    $('btn-zoom-out')?.addEventListener('click', () => { fitMode = 'manual'; zoom = Math.max(0.25, zoom / 1.15); renderPreview(); });
    $('btn-fit-page')?.addEventListener('click', () => { fitMode = 'page'; viewMode = 'single'; renderPreview(); });
    $('btn-fit-width')?.addEventListener('click', () => { fitMode = 'width'; viewMode = 'single'; renderPreview(); });
    $('btn-grid-view')?.addEventListener('click', () => { viewMode = viewMode === 'grid' ? 'single' : 'grid'; renderPreview(); });
    $('btn-quick-bw')?.addEventListener('click', () => { state.printMode = state.printMode === 'bw' ? 'color' : 'bw'; syncActiveCards(); regenerate(); });
    $('btn-prev-page')?.addEventListener('click', () => { ensureDocument(); if (currentPage > 0) { currentPage--; renderPreview(); renderPageStrip(); } });
    $('btn-next-page')?.addEventListener('click', () => { if (ensureDocument() && currentPage < currentDoc.pages.length - 1) { currentPage++; renderPreview(); renderPageStrip(); } });

    // Acciones globales
    $('btn-print')?.addEventListener('click', printDocument);
    $('btn-practice')?.addEventListener('click', openPractice);
    $('btn-save')?.addEventListener('click', saveCurrentProject);
    $('btn-projects')?.addEventListener('click', () => { renderProjectsModal(); openModal('modal-projects'); });
    $('btn-new-sheet')?.addEventListener('click', newWorksheet);

    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
    document.querySelectorAll('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.remove('open'); }));

    $('btn-do-pdf')?.addEventListener('click', doPdf);
    $('btn-do-svg')?.addEventListener('click', () => runExport((doc,s,page) => Exporters.exportSvg(doc,s,page)));
    $('btn-do-docx')?.addEventListener('click', () => runExport((doc,s) => Exporters.exportDocx(doc,s)));
    $('btn-do-png')?.addEventListener('click', () => runExport((doc,s,page) => Exporters.exportRaster(doc,s, { dpi: $('sel-dpi').value, format: 'image/png', transparentBg: $('chk-png-trans').checked, allPages: $('chk-png-zip').checked, pageIndex: page })));
    $('btn-do-jpeg')?.addEventListener('click', () => runExport((doc,s,page) => Exporters.exportRaster(doc,s, { dpi: 300, format: 'image/jpeg', pageIndex: page })));
    $('btn-do-webp')?.addEventListener('click', () => runExport((doc,s,page) => Exporters.exportRaster(doc,s, { dpi: 300, format: 'image/webp', pageIndex: page })));
    $('btn-do-json')?.addEventListener('click', () => Exporters.exportProjectJson(state));
    $('inp-import-json')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (parsed && parsed.state) { state = Model.migrateState(parsed.state, uiLang); syncInputsFromState(); renderStyleCards(); regenerate(); closeModal('modal-export'); showToast(tr('saved')); }
      } catch (_) { showToast(tr('exportError')); }
    });

    let clearArmed = false;
    $('btn-clear-all')?.addEventListener('click', async (e) => {
      const b = e.currentTarget;
      if (!clearArmed) { clearArmed = true; b.textContent = 'Confirmar borrado'; setTimeout(() => { clearArmed = false; b.textContent = 'Borrar datos locales'; }, 3500); return; }
      await Storage.clearAll(); clearArmed = false; b.textContent = 'Borrar datos locales'; renderProjectsModal(); showToast(tr('saved'));
    });

    $('btn-practice-close')?.addEventListener('click', () => $('practice-overlay').classList.remove('open'));
    $('btn-practice-undo')?.addEventListener('click', () => practiceCtrl?.undo());
    $('btn-practice-clear')?.addEventListener('click', () => practiceCtrl?.clear());
    $('btn-practice-pen')?.addEventListener('click', () => practiceCtrl?.setTool('pen'));
    $('btn-practice-eraser')?.addEventListener('click', () => practiceCtrl?.setTool('eraser'));
    $('inp-practice-color')?.addEventListener('input', (e) => practiceCtrl?.setColor(e.target.value));
    $('rng-practice-size')?.addEventListener('input', (e) => practiceCtrl?.setSize(e.target.value));
    $('btn-practice-prev')?.addEventListener('click', () => { if (practicePage > 0) { practicePage--; renderPracticePage(); } });
    $('btn-practice-next')?.addEventListener('click', () => { if (currentDoc && practicePage < currentDoc.pages.length - 1) { practicePage++; renderPracticePage(); } });

    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (fitMode !== 'manual' && previewTimer === null) queuePreview(dirty ? 450 : 0);
        if ($('practice-overlay').classList.contains('open')) practiceCtrl?.resize();
      }, 180);
    });

    mobileQuery.addEventListener('change', () => { if(mobileQuery.matches&&$('app-shell').dataset.mobileTab!=='preview')switchTier(activeTier);cancelPreview(); if (previewVisible()) queuePreview(50); else clearPreview(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) {cancelPreview();resetGrid();renderClient?.dispose();} else if (previewVisible()) queuePreview(50); });
    window.addEventListener('afterprint',()=>{$('print-root')?.replaceChildren();});
    window.addEventListener('pagehide', () => { cancelPreview();renderClient?.dispose(); clearTimeout(saveTimer); Storage.saveSession(state); });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); deferredInstallPrompt = e;
      if ($('btn-install')) $('btn-install').style.display = 'inline-flex';
    });
    $('btn-install')?.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        try {
          await deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          if (choice.outcome === 'accepted') $('btn-install').style.display = 'none';
          else openModal('modal-install');
        } catch (_) { openModal('modal-install'); }
        finally { deferredInstallPrompt = null; }
      } else openModal('modal-install');
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if ($('btn-install')) $('btn-install').style.display = 'none';
    });
    $('btn-sw-update')?.addEventListener('click', () => { if (pendingSwWorker) pendingSwWorker.postMessage({ type: 'SKIP_WAITING' }); });
  }

  function registerServiceWorker() {
    function setStatus(key) {
      const el = $('install-status');
      if (el) { el.dataset.i18n = key; el.textContent = tr(key); }
    }
    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
      setStatus('installNotSecure'); return;
    }
    setStatus('installPreparing');
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) {
        pendingSwWorker = reg.waiting;
        if ($('btn-sw-update')) $('btn-sw-update').style.display = 'inline-flex';
      }
      navigator.serviceWorker.ready.then(() => setStatus('installOfflineReady'));
      const watchInstalling = () => {
        const w = reg.installing; if (!w) return;
        const check = () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            pendingSwWorker = w;
            if ($('btn-sw-update')) $('btn-sw-update').style.display = 'inline-flex';
          }
          if (w.state === 'redundant' && !reg.active) setStatus('installOfflineFailed');
        };
        w.addEventListener('statechange', check);
        check();
      };
      watchInstalling();
      reg.addEventListener('updatefound', watchInstalling);
    }).catch((err) => { console.warn('Trazo: offline setup failed', err); setStatus('installOfflineFailed'); });
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
  }

  function init() {
    applyTheme();
    applyTranslations();
    populateSelects();
    renderTemplateChips();
    renderStyleCards();
    syncInputsFromState();
    wireEvents();
    regenerate();
    registerServiceWorker();
    const isStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    if (!isStandalone && !navigator.standalone && $('btn-install')) $('btn-install').style.display = 'inline-flex';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
