/* Trazo — Internacionalización (ES / EN) */
(function (root) {
  const I18N = {
    es: {
      appName: 'Trazo',
      appTagline: 'Caligrafía infantil imprimible',
      tabEditor: 'Texto',
      tabSettings: 'Ajustes',
      tabPreview: 'Hoja',
      modeSimple: 'Sencillo',
      modeAdvanced: 'Avanzado',
      darkUi: 'Tema oscuro de interfaz',
      lightUi: 'Tema claro de interfaz',
      installApp: 'Instalar',
      installTitle: 'Instalar Trazo en tu dispositivo',
      installSafariHint: 'En Safari (iPhone/iPad): toca el botón Compartir y elige «Añadir a la pantalla de inicio».',
      installDesc: 'En Chrome o Edge, busca Instalar Trazo en el menú del navegador o junto a la barra de direcciones. En Android también puedes usar Añadir a pantalla principal.',
      installNotSecure: 'Para instalar y activar el modo sin conexión, abre Trazo desde HTTPS o localhost.',
      installPreparing: 'Preparando los archivos para el uso sin conexión…',
      installOfflineReady: 'Archivos disponibles sin conexión. La opción de instalación depende de tu navegador.',
      installOfflineFailed: 'No se pudo preparar el modo sin conexión. Comprueba la conexión y vuelve a cargar.',
      updateAvailable: 'Nueva versión disponible',
      updateNow: 'Actualizar',
      print: 'Imprimir',
      export: 'Exportar',
      practice: 'Practicar',
      projects: 'Proyectos',
      templates: 'Plantillas',
      newProject: 'Nuevo',
      saveProject: 'Guardar',
      saved: 'Guardado',
      savedLocal: 'Guardado localmente en este dispositivo',
      privacyNote: '100% privado · Sin servidores · Funciona sin conexión',

      // Sections
      secText: 'Texto y plantilla',
      secStyle: 'Estilo y trazos',
      secGuides: 'Guías pedagógicas',
      secPattern: 'Repeticiones y nivel',
      secLines: 'Líneas y pautado',
      secPage: 'Hoja y encabezados',
      secDecor: 'Decoración e impresión',
      secPrewriting: 'Preescritura',
      secCustomFont: 'Fuente local avanzada',

      // Text inputs
      textLabel: 'Escribe lo que quieras practicar',
      textPlaceholder: 'Ejemplo: María Fernanda, Mi mamá me quiere...',
      quickTemplates: 'Plantillas rápidas',
      customTemplateSave: 'Guardar como plantilla',
      studentName: 'Nombre del alumno',
      studentDate: 'Fecha',
      studentGrade: 'Grado / grupo',
      sheetTitle: 'Título de la hoja',
      sheetInstructions: 'Instrucciones',

      // Styles
      styleLabel: 'Estilo de escritura',
      styles: {
        molde: 'Molde (trazos continuos)',
        'molde-escolar': 'Molde escolar (descensos)',
        'molde-simple': 'Molde (I sencilla)',
        redondeada: 'Redondeada infantil',
        manuscrita: 'Manuscrita escolar',
        'cursiva-ligada': 'Imprenta inclinada enlazada',
        'cursiva-no-ligada': 'Imprenta inclinada',
        'imprenta-bloques': 'Imprenta mayúsculas'
      },
      styleDesc: {
        molde: 'Vertical clara y equilibrada',
        'molde-escolar': 'A, M y N con astas descendentes',
        'molde-simple': 'I mayúscula de una sola línea',
        redondeada: 'Amplia y amable para iniciar',
        manuscrita: 'Leve inclinación natural escolar',
        'cursiva-ligada': 'Variante de imprenta con enlaces gráficos; no es un método de cursiva',
        'cursiva-no-ligada': 'Inclinada sin enlaces',
        'imprenta-bloques': 'Todo en mayúsculas escolares'
      },
      traceMode: 'Tipo de trazo',
      traceModes: {
        dots: 'Puntos circulares',
        dashed: 'Línea discontinua',
        segmented: 'Trazos segmentados',
        faint: 'Continua suave',
        semi: 'Semitransparente',
        outline: 'Contorno',
        solid: 'Referencia normal'
      },
      dotSize: 'Grosor / tamaño de punto',
      dotGap: 'Separación entre puntos',
      traceOpacity: 'Opacidad del trazo',
      traceColor: 'Color del trazo',

      // Pedagogical guides
      showArrows: 'Flechas de dirección',
      showStartDot: 'Punto de inicio',
      showEndDot: 'Punto final',
      showNumbers: 'Orden de trazos (1, 2, 3)',
      showPenLift: 'Indicador de levantamiento',
      showModelBanner: 'Modelo ampliado superior',
      guideScope: 'Dónde mostrar indicaciones',
      guideScopes: {
        all: 'Todas las letras',
        firstChar: 'Primera aparición de cada letra',
        firstWord: 'Solo primera palabra',
        firstRow: 'Solo primera fila',
        bannerOnly: 'Solo en el modelo ampliado',
        none: 'Nunca'
      },
      customFontWarning: 'Las fuentes TTF/OTF/WOFF2 externas son de contorno y no incluyen información pedagógica verificable de trazos. Las flechas y el orden de escritura se desactivan para ellas; el PDF se genera como imagen de alta resolución.',
      loadFontBtn: 'Cargar fuente local (.ttf, .otf, .woff2)',
      clearFontBtn: 'Volver a trazos pedagógicos',

      // Levels & patterns
      levelLabel: 'Nivel de aprendizaje',
      levels: {
        iniciacion: 'Iniciación',
        principiante: 'Principiante',
        intermedio: 'Intermedio',
        avanzado: 'Avanzado'
      },
      patternLabel: 'Patrón de aprendizaje',
      patterns: {
        auto: 'Inteligente automático',
        horizontal: 'Repetición horizontal',
        vertical: 'Una palabra por renglón',
        grid: 'Cuadrícula',
        alternated: 'Repetición alternada',
        imitation: 'Imitación (modelo + punteadas)',
        autonomy: 'Autonomía progresiva',
        independent: 'Práctica independiente',
        decomposition: 'Descomposición (letras → sílabas → palabra)',
        reconstruction: 'Reconstrucción (letras faltantes)',
        chars: 'Caracteres individuales',
        syllables: 'Sílabas'
      },
      repetitions: 'Repeticiones por página (0 = auto)',
      fillPage: 'Rellenar hoja automáticamente',

      // Lines
      rulingLabel: 'Sistema de pautado',
      rulings: {
        none: 'Sin líneas',
        baseline: 'Línea base simple',
        double: 'Doble línea',
        triple: 'Triple línea',
        four: 'Cuatro líneas escolares',
        dashedMid: 'Doble con línea central discontinua',
        grid: 'Cuadrícula',
        dotGrid: 'Cuadrícula punteada',
        montessori: 'Pauta Montessori',
        seyes: 'Pauta francesa (Séyès)'
      },
      slantGuides: 'Guías de inclinación (cursiva)',
      lineColor: 'Color de las líneas',
      lineOpacity: 'Opacidad de las líneas',
      lineWidth: 'Grosor de las líneas',

      // Page
      paperSize: 'Tamaño de hoja',
      paperSizes: {
        A4: 'A4 (210 × 297 mm)',
        LETTER: 'Carta (215.9 × 279.4 mm)',
        LEGAL: 'Oficio (215.9 × 355.6 mm)',
        A5: 'A5 (148 × 210 mm)',
        CUSTOM: 'Personalizado'
      },
      orientation: 'Orientación',
      portrait: 'Vertical',
      landscape: 'Horizontal',
      widthMm: 'Ancho (mm)',
      heightMm: 'Alto (mm)',
      marginTop: 'Margen superior (mm)',
      marginBottom: 'Margen inferior (mm)',
      marginLeft: 'Margen izquierdo (mm)',
      marginRight: 'Margen derecho (mm)',
      fontSizeMm: 'Tamaño de letra (mm)',
      charSpacing: 'Espaciado entre letras',
      wordSpacing: 'Espaciado entre palabras',
      rowGapMm: 'Separación entre renglones (mm)',
      showHeader: 'Mostrar encabezado',
      showFooter: 'Mostrar pie y numeración',
      showMargins: 'Mostrar guías de margen (solo vista previa)',
      maxPages: 'Máximo de páginas (0 = todas)',

      // Print modes & decorations
      printMode: 'Modo de impresión y color',
      printModes: {
        color: 'Colorido',
        bw: 'Blanco y negro',
        inkSaver: 'Ahorro de tinta',
        coloring: 'Para colorear',
        minimal: 'Minimalista'
      },
      decorTheme: 'Temática decorativa',
      decorThemes: {
        none: 'Sin decoración',
        stars: 'Estrellas y espacio',
        animals: 'Animales tiernos',
        nature: 'Naturaleza y flores',
        dino: 'Dinosaurios',
        ocean: 'Océano',
        rainbow: 'Arcoíris y nubes',
        vehicles: 'Vehículos',
        shapes: 'Formas geométricas', school:'Escuela y útiles', forest:'Animales del bosque'
      },
      decorIntensity: 'Intensidad decorativa',
      decorCorners: 'Esquinas',
      decorRowEnd: 'Premio al final de fila',
      decorHeader: 'Encabezado',
      decorFooter: 'Pie de página',
      decorFrame: 'Marco suave',
      showDrawBox: 'Espacio para dibujar al final',

      // Prewriting
      includePrewriting: 'Añadir ejercicios de preescritura',
      prewritingType: 'Tipo de trazo de motricidad',
      prewritingTypes: {
        mixed: 'Mixto',
        horizontal: 'Líneas horizontales',
        vertical: 'Líneas verticales',
        diagonal: 'Líneas diagonales',
        wave: 'Ondas',
        zigzag: 'Zigzag',
        spiral: 'Espirales',
        circle: 'Círculos',
        loops: 'Bucles',
        arcs: 'Arcos',
        shapes: 'Figuras geométricas',
        maze: 'Laberinto sencillo'
      },
      prewritingRows: 'Filas de preescritura',
      prewritingSection:'Movimientos de preescritura (opcional)', prewritingEnable:'Añadir ejercicios de motricidad',
      prewritingChoose: 'Elige los movimientos y las filas', prewritingMixed:'Surtido', prewritingClear:'Quitar todos',

      // Preview controls
      fitPage: 'Ajustar página',
      fitWidth: 'Ajustar ancho',
      gridView: 'Ver todas',
      singleView: 'Una página',
      pageOf: 'Página {c} de {t}',
      overflowWarning: 'El contenido supera el límite de páginas configurado o es muy denso.',

      // Export modal
      exportTitle: 'Exportar hoja de caligrafía',
      exportPdf: 'PDF vectorial (Recomendado)',
      exportPdfDesc: 'Máxima nitidez en cualquier tamaño de impresión. Multipágina.',
      exportPng: 'PNG alta resolución',
      exportPngDesc: 'Ideal para compartir o insertar en presentaciones.',
      exportSvg: 'SVG vectorial',
      exportSvgDesc: 'Editable en Inkscape, Illustrator o Figma.',
      exportDocx: 'Word (.docx)',
      exportDocxDesc: 'Encabezados editables + hojas de alta nitidez.',
      exportJpeg: 'JPEG',
      exportWebp: 'WebP',
      exportProject: 'Exportar proyecto (.json)',
      importProject: 'Importar proyecto (.json)',
      dpiLabel: 'Resolución (DPI)',
      transparentBg: 'Fondo transparente (PNG)',
      exportAllZip: 'Todas las páginas (.zip)',
      exportCurrentOnly: 'Solo página actual',
      docxEditableNote: 'Incluye título, alumno, fecha e instrucciones editables en Word y la pauta caligráfica en imagen de alta resolución (300 DPI).',
      generating: 'Generando archivo…',
      exportDone: 'Archivo generado correctamente',
      exportError: 'No se pudo generar el archivo',

      // Practice mode
      practiceTitle: 'Modo de práctica digital',
      practiceUndo: 'Deshacer',
      practiceClear: 'Limpiar',
      practiceEraser: 'Borrador',
      practicePen: 'Lápiz',
      practicePrev: 'Anterior',
      practiceNext: 'Siguiente',
      practiceClose: 'Volver',
      practiceColor: 'Color',
      practiceSize: 'Grosor',
      practiceGuide: 'Usa tu dedo, lápiz digital o ratón para repasar los trazos.',

      // Projects modal
      projectsTitle: 'Mis proyectos y plantillas',
      favorites: 'Favoritos',
      recent: 'Historial reciente',
      customTemplates: 'Mis plantillas',
      delete: 'Eliminar',
      duplicate: 'Duplicar',
      open: 'Abrir',
      clearAllData: 'Borrar datos locales',
      confirmClear: '¿Seguro que deseas borrar todos los proyectos guardados localmente?',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      emptyProjects: 'Aún no hay proyectos guardados. Haz clic en «Guardar» para conservar esta hoja.',

      // Default worksheet labels
      defaultTitle: 'Mi práctica de caligrafía',
      defaultInstructions: 'Sigue las flechas y repasa los trazos con cuidado.',
      nameField: 'Nombre:',
      dateField: 'Fecha:',
      gradeField: 'Grado:',
      pageLabel: 'Página',
      rowDelete: 'Quitar fila',
      rowAddBlank: 'Añadir renglón vacío'
    },

    en: {
      appName: 'Trazo',
      appTagline: 'Printable kids calligraphy',
      tabEditor: 'Text',
      tabSettings: 'Settings',
      tabPreview: 'Sheet',
      modeSimple: 'Simple',
      modeAdvanced: 'Advanced',
      darkUi: 'Dark interface theme',
      lightUi: 'Light interface theme',
      installApp: 'Install',
      installTitle: 'Install Trazo on your device',
      installSafariHint: 'On Safari (iPhone/iPad): tap the Share button and choose "Add to Home Screen".',
      installDesc: 'In Chrome or Edge, look for Install Trazo in the browser menu or address bar. On Android, you can also add it to the home screen.',
      installNotSecure: 'To install and enable offline mode, open Trazo over HTTPS or localhost.',
      installPreparing: 'Preparing files for offline use…',
      installOfflineReady: 'Files are available offline. Installation availability depends on your browser.',
      installOfflineFailed: 'Offline setup failed. Check your connection and reload.',
      updateAvailable: 'Update available',
      updateNow: 'Update',
      print: 'Print',
      export: 'Export',
      practice: 'Practice',
      projects: 'Projects',
      templates: 'Templates',
      newProject: 'New',
      saveProject: 'Save',
      saved: 'Saved',
      savedLocal: 'Saved locally on this device',
      privacyNote: '100% private · No servers · Works offline',

      secText: 'Text & template',
      secStyle: 'Style & strokes',
      secGuides: 'Pedagogical guides',
      secPattern: 'Patterns & level',
      secLines: 'Lines & ruling',
      secPage: 'Page & headers',
      secDecor: 'Decor & print mode',
      secPrewriting: 'Pre-writing',
      secCustomFont: 'Advanced local font',

      textLabel: 'Type what you want to practice',
      textPlaceholder: 'Example: Maria, The cat sleeps on the mat...',
      quickTemplates: 'Quick templates',
      customTemplateSave: 'Save as template',
      studentName: 'Student name',
      studentDate: 'Date',
      studentGrade: 'Grade / class',
      sheetTitle: 'Sheet title',
      sheetInstructions: 'Instructions',

      styleLabel: 'Writing style',
      styles: {
        molde: 'Print (continuous strokes)',
        'molde-escolar': 'School print (downstrokes)',
        'molde-simple': 'Print (simple I)',
        redondeada: 'Rounded kids print',
        manuscrita: 'School manuscript',
        'cursiva-ligada': 'Connected slanted print',
        'cursiva-no-ligada': 'Slanted print',
        'imprenta-bloques': 'Uppercase print'
      },
      styleDesc: {
        molde: 'Clean vertical monoline print',
        'molde-escolar': 'A, M and N with downward stems',
        'molde-simple': 'Single-stroke capital I',
        redondeada: 'Wide and friendly for beginners',
        manuscrita: 'Slight natural school slant',
        'cursiva-ligada': 'Print variant with graphic links; not a cursive method',
        'cursiva-no-ligada': 'Slanted without links',
        'imprenta-bloques': 'All uppercase block letters'
      },
      traceMode: 'Stroke rendering',
      traceModes: {
        dots: 'Circular dots',
        dashed: 'Dashed line',
        segmented: 'Segmented strokes',
        faint: 'Soft solid line',
        semi: 'Semi-transparent',
        outline: 'Outline',
        solid: 'Solid reference'
      },
      dotSize: 'Stroke / dot thickness',
      dotGap: 'Spacing between dots',
      traceOpacity: 'Stroke opacity',
      traceColor: 'Stroke color',

      showArrows: 'Directional arrows',
      showStartDot: 'Start dot',
      showEndDot: 'End dot',
      showNumbers: 'Stroke order (1, 2, 3)',
      showPenLift: 'Pen-lift indicator',
      showModelBanner: 'Enlarged top model',
      guideScope: 'Where to show guides',
      guideScopes: {
        all: 'Every letter',
        firstChar: 'First occurrence of each letter',
        firstWord: 'First word only',
        firstRow: 'First row only',
        bannerOnly: 'Top model banner only',
        none: 'Never'
      },
      customFontWarning: 'External TTF/OTF/WOFF2 fonts only contain outlines and lack verified stroke-order metadata. Directional arrows and stroke numbers are disabled for them; PDF export uses a high-resolution image.',
      loadFontBtn: 'Load local font (.ttf, .otf, .woff2)',
      clearFontBtn: 'Back to pedagogical strokes',

      levelLabel: 'Learning level',
      levels: {
        iniciacion: 'Starter',
        principiante: 'Beginner',
        intermedio: 'Intermediate',
        avanzado: 'Advanced'
      },
      patternLabel: 'Learning pattern',
      patterns: {
        auto: 'Smart automatic',
        horizontal: 'Horizontal repeat',
        vertical: 'One word per row',
        grid: 'Grid',
        alternated: 'Alternated',
        imitation: 'Imitation (model + dotted)',
        autonomy: 'Progressive autonomy',
        independent: 'Independent practice',
        decomposition: 'Decomposition (letters → syllables → word)',
        reconstruction: 'Reconstruction (missing letters)',
        chars: 'Individual characters',
        syllables: 'Syllables'
      },
      repetitions: 'Repetitions per page (0 = auto)',
      fillPage: 'Fill page automatically',

      rulingLabel: 'Ruling system',
      rulings: {
        none: 'No lines',
        baseline: 'Single baseline',
        double: 'Double line',
        triple: 'Triple line',
        four: 'Four school lines',
        dashedMid: 'Double with dashed midline',
        grid: 'Square grid',
        dotGrid: 'Dot grid',
        montessori: 'Montessori ruling',
        seyes: 'French Séyès ruling'
      },
      slantGuides: 'Slant guides (cursive)',
      lineColor: 'Line color',
      lineOpacity: 'Line opacity',
      lineWidth: 'Line thickness',

      paperSize: 'Paper size',
      paperSizes: {
        A4: 'A4 (210 × 297 mm)',
        LETTER: 'Letter (215.9 × 279.4 mm)',
        LEGAL: 'Legal (215.9 × 355.6 mm)',
        A5: 'A5 (148 × 210 mm)',
        CUSTOM: 'Custom'
      },
      orientation: 'Orientation',
      portrait: 'Portrait',
      landscape: 'Landscape',
      widthMm: 'Width (mm)',
      heightMm: 'Height (mm)',
      marginTop: 'Top margin (mm)',
      marginBottom: 'Bottom margin (mm)',
      marginLeft: 'Left margin (mm)',
      marginRight: 'Right margin (mm)',
      fontSizeMm: 'Letter size (mm)',
      charSpacing: 'Character spacing',
      wordSpacing: 'Word spacing',
      rowGapMm: 'Row gap (mm)',
      showHeader: 'Show header',
      showFooter: 'Show footer & page numbers',
      showMargins: 'Show margin guides (preview only)',
      maxPages: 'Max pages (0 = all)',

      printMode: 'Print & color mode',
      printModes: {
        color: 'Colorful',
        bw: 'Black & white',
        inkSaver: 'Ink saver',
        coloring: 'Coloring page',
        minimal: 'Minimalist'
      },
      decorTheme: 'Decoration theme',
      decorThemes: {
        none: 'None',
        stars: 'Stars & space',
        animals: 'Cute animals',
        nature: 'Nature & flowers',
        dino: 'Dinosaurs',
        ocean: 'Ocean',
        rainbow: 'Rainbow & clouds',
        vehicles: 'Vehicles',
        shapes: 'Geometric shapes', school:'School supplies', forest:'Woodland animals'
      },
      decorIntensity: 'Decoration intensity',
      decorCorners: 'Corners',
      decorRowEnd: 'End-of-row reward',
      decorHeader: 'Header',
      decorFooter: 'Footer',
      decorFrame: 'Soft frame',
      showDrawBox: 'Drawing box at bottom',

      includePrewriting: 'Add pre-writing exercises',
      prewritingType: 'Motor skills pattern',
      prewritingTypes: {
        mixed: 'Mixed',
        horizontal: 'Horizontal lines',
        vertical: 'Vertical lines',
        diagonal: 'Diagonal lines',
        wave: 'Waves',
        zigzag: 'Zigzag',
        spiral: 'Spirals',
        circle: 'Circles',
        loops: 'Loops',
        arcs: 'Arcs',
        shapes: 'Geometric shapes',
        maze: 'Simple maze'
      },
      prewritingRows: 'Pre-writing rows',
      prewritingSection:'Pre-writing movements (optional)', prewritingEnable:'Add motor skills exercises',
      prewritingChoose:'Choose patterns and rows', prewritingMixed:'Mixed set', prewritingClear:'Clear all',

      fitPage: 'Fit page',
      fitWidth: 'Fit width',
      gridView: 'All pages',
      singleView: 'Single page',
      pageOf: 'Page {c} of {t}',
      overflowWarning: 'Content exceeds the configured page limit or is very dense.',

      exportTitle: 'Export calligraphy sheet',
      exportPdf: 'Vector PDF (Recommended)',
      exportPdfDesc: 'Razor-sharp at any print size. Multi-page.',
      exportPng: 'High-res PNG',
      exportPngDesc: 'Great for sharing or inserting into slides.',
      exportSvg: 'Vector SVG',
      exportSvgDesc: 'Editable in Inkscape, Illustrator, or Figma.',
      exportDocx: 'Word (.docx)',
      exportDocxDesc: 'Editable headers + high-DPI sheets.',
      exportJpeg: 'JPEG',
      exportWebp: 'WebP',
      exportProject: 'Export project (.json)',
      importProject: 'Import project (.json)',
      dpiLabel: 'Resolution (DPI)',
      transparentBg: 'Transparent background (PNG)',
      exportAllZip: 'All pages (.zip)',
      exportCurrentOnly: 'Current page only',
      docxEditableNote: 'Includes editable title, student, date and instructions in Word plus 300 DPI worksheet graphics.',
      generating: 'Generating file…',
      exportDone: 'File exported successfully',
      exportError: 'Could not generate file',

      practiceTitle: 'Digital practice mode',
      practiceUndo: 'Undo',
      practiceClear: 'Clear',
      practiceEraser: 'Eraser',
      practicePen: 'Pen',
      practicePrev: 'Previous',
      practiceNext: 'Next',
      practiceClose: 'Back',
      practiceColor: 'Color',
      practiceSize: 'Size',
      practiceGuide: 'Use your finger, stylus, or mouse to trace the strokes.',

      projectsTitle: 'My projects & templates',
      favorites: 'Favorites',
      recent: 'Recent history',
      customTemplates: 'My templates',
      delete: 'Delete',
      duplicate: 'Duplicate',
      open: 'Open',
      clearAllData: 'Clear local data',
      confirmClear: 'Are you sure you want to delete all locally saved projects?',
      cancel: 'Cancel',
      confirm: 'Confirm',
      emptyProjects: 'No saved projects yet. Click "Save" to keep this sheet.',

      defaultTitle: 'My calligraphy practice',
      defaultInstructions: 'Follow the arrows and trace each stroke carefully.',
      nameField: 'Name:',
      dateField: 'Date:',
      gradeField: 'Grade:',
      pageLabel: 'Page',
      rowDelete: 'Remove row',
      rowAddBlank: 'Add blank row'
    }
  };

  function t(lang, key, vars) {
    const dict = I18N[lang] || I18N.es;
    const parts = key.split('.');
    let val = dict;
    for (const p of parts) {
      if (val && typeof val === 'object' && p in val) val = val[p];
      else { val = undefined; break; }
    }
    if (val === undefined) {
      let fb = I18N.es;
      for (const p of parts) {
        if (fb && typeof fb === 'object' && p in fb) fb = fb[p];
        else return key;
      }
      val = fb;
    }
    if (typeof val === 'string' && vars) {
      for (const k of Object.keys(vars)) {
        val = val.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      }
    }
    return val;
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.I18N = I18N;
  root.Trazo.t = t;
  if (typeof module !== 'undefined' && module.exports) module.exports = { I18N, t };
})(typeof window !== 'undefined' ? window : globalThis);
