/* Trazo — Motor de caligrafía vectorial (trayectorias escolares documentadas)
 *
 * Distinción fundamental:
 *   - Trazo (stroke): recorrido continuo sin levantar el lápiz (1 punto inicial, 1 final).
 *   - Segmento (segment): primitiva geométrica (L / Q / C) dentro de un trazo.
 *   - Movimiento (movement): acción direccional continua (ej: en M continua hay 1 trazo y 4 movimientos).
 *
 * Métricas normalizadas (eje Y hacia abajo):
 *   ascender = 0 | cap = 6 | midline = 40 | baseline = 80 | descender = 108
 */
(function (root) {
  const METRICS = {
    ascender: 0,
    cap: 6,
    midline: 40,
    baseline: 80,
    descender: 108,
    height: 108,
    capToBase: 74,
    xHeight: 40
  };

  /* Diccionario de variantes de trazos continuos y orden escolar.
   * Cada entrada:
   *   w: avance horizontal
   *   strokes: arreglo de trazos continuos reales (cada 'M' = un levantamiento real del lápiz)
   *   closed: true si el trazo principal termina en el mismo punto donde inicia
   *   method: nota corta del método pedagógico seleccionado
   */
  const BASE_GLYPHS = {
    // ── MAYÚSCULAS (27 del español) ──
    'A': {
      w: 58,
      strokes: ['M 6 80 L 29 6 L 52 80', 'M 14 54 L 44 54'],
      method: '2 trazos: pico continuo (↗↘), puente →',
      ref: 'Variante escolar continua sin doble inicio en el vértice',
      status: 'authored',
      anchors: {
        movementSpecs: [
          { stroke: 0, mov: 0, side: -1, frac: 0.45, lenScale: 0.85, kind: 'straight' },
          { stroke: 0, mov: 1, side: -1, frac: 0.48, lenScale: 0.85, kind: 'straight' },
          { stroke: 1, mov: 0, side: 1, frac: 0.50, lenScale: 0.78, kind: 'straight' }
        ]
      }
    },
    'B': { w: 54, strokes: ['M 10 6 L 10 80', 'M 10 6 L 31 6 C 48 6 48 41 31 41 L 10 41 L 34 41 C 52 41 52 80 34 80 L 10 80'], method: '2 trazos: palo ↓, curvas continuas' },
    'C': { w: 54, strokes: ['M 48 20 C 42 6 23 0 13 15 C 3 27 3 60 14 72 C 24 86 42 80 48 66'], method: '1 trazo antihorario abierto' },
    'D': { w: 56, strokes: ['M 10 6 L 10 80', 'M 10 6 L 26 6 C 54 6 54 80 26 80 L 10 80'], method: '2 trazos: palo ↓, panza horaria' },
    'E': { w: 48, strokes: ['M 10 6 L 10 80', 'M 10 6 L 42 6', 'M 10 41 L 35 41', 'M 10 80 L 42 80'], method: '4 trazos: palo ↓, 3 barras →' },
    'F': { w: 46, strokes: ['M 10 6 L 10 80', 'M 10 6 L 41 6', 'M 10 41 L 34 41'], method: '3 trazos: palo ↓, 2 barras →' },
    'G': { w: 58, strokes: ['M 49 20 C 42 8 24 4 13 15 C 3 27 3 59 14 71 C 25 83 45 79 50 64 L 50 45 L 30 45'], method: '1 trazo continuo: arco → sube → barra ←' },
    'H': { w: 54, strokes: ['M 10 6 L 10 80', 'M 44 6 L 44 80', 'M 10 41 L 44 41'], method: '3 trazos: izq ↓, der ↓, puente →' },
    'I': {
      w: 28,
      strokes: ['M 14 6 L 14 80', 'M 5 6 L 23 6', 'M 5 80 L 23 80'],
      method: '3 trazos: palo ↓, barra sup. →, barra inf. →',
      ref: 'Variante escolar con serifas (alternativa simple disponible: palo vertical)',
      status: 'authored',
      anchors: {
        movementSpecs: [
          { stroke: 0, mov: 0, side: 1, frac: 0.50, lenScale: 0.85, kind: 'straight' },
          { stroke: 1, mov: 0, side: -1, frac: 0.50, lenScale: 0.72, kind: 'straight' },
          { stroke: 2, mov: 0, side: 1, frac: 0.50, lenScale: 0.72, kind: 'straight' }
        ]
      }
    },
    'J': { w: 42, strokes: ['M 31 6 L 31 60 C 31 82 6 82 6 63', 'M 14 6 L 39 6'], method: '2 trazos: gancho ↓↺, techo →' },
    'K': { w: 52, strokes: ['M 10 6 L 10 80', 'M 44 6 L 10 45 L 46 80'], method: '2 trazos: palo ↓, ángulo continuo' },
    'L': { w: 46, strokes: ['M 10 6 L 10 80 L 41 80'], method: '1 trazo continuo: ↓ luego →' },
    // M CONTINUA: 1 solo trazo, 4 movimientos, 0 levantamientos del lápiz
    'M': {
      w: 68,
      strokes: ['M 9 80 L 9 6 L 34 52 L 59 6 L 59 80'],
      method: '1 trazo continuo: ↑ izq, ↘ centro, ↗ der, ↓ der',
      ref: 'Variante escolar continua (0 levantamientos, 4 movimientos)',
      status: 'authored',
      anchors: {
        movementSides: [-1, -1, -1, -1],
        movementSpecs: [
          { stroke: 0, mov: 0, side: -1, frac: 0.50, lenScale: 0.82, kind: 'straight' },
          { stroke: 0, mov: 1, side: -1, frac: 0.30, lenScale: 0.65, kind: 'straight' },
          { stroke: 0, mov: 2, side: -1, frac: 0.70, lenScale: 0.65, kind: 'straight' },
          { stroke: 0, mov: 3, side: -1, frac: 0.50, lenScale: 0.82, kind: 'straight' }
        ]
      }
    },
    // N CONTINUA: 1 solo trazo, 3 movimientos, 0 levantamientos
    'N': {
      w: 56,
      strokes: ['M 10 80 L 10 6 L 46 80 L 46 6'],
      method: '1 trazo continuo: ↑, ↘, ↑',
      anchors: { movementSides: [-1, -1, 1] }
    },
    'O': { w: 60, closed: true, strokes: ['M 30 6 C 4 6 4 80 30 80 C 56 80 56 6 30 6'], method: '1 trazo cerrado antihorario' },
    'P': { w: 52, strokes: ['M 10 6 L 10 80', 'M 10 6 L 30 6 C 50 6 50 44 30 44 L 10 44'], method: '2 trazos: palo ↓, curva superior' },
    'Q': { w: 60, closed: false, strokes: ['M 30 6 C 4 6 4 80 30 80 C 56 80 56 6 30 6', 'M 33 58 L 52 82'], method: '2 trazos: óvalo antihorario, cola ↘' },
    'R': {
      w: 54,
      strokes: ['M 10 6 L 10 80', 'M 10 6 L 30 6 C 49 6 49 42 30 42 L 10 42', 'M 25 42 L 47 80'],
      method: '3 trazos: palo ↓, curva sup. horaria, pata ↘',
      ref: 'Variante escolar clara sin retroceso horizontal implícito',
      status: 'authored',
      anchors: {
        movementSpecs: [
          { stroke: 0, mov: 0, side: 1, frac: 0.50, lenScale: 0.85, kind: 'straight' },
          { stroke: 2, mov: 0, side: -1, frac: 0.55, lenScale: 0.80, kind: 'straight' }
        ]
      }
    },
    'S': { w: 50, strokes: ['M 43 18 C 39 5 11 4 9 22 C 7 38 43 40 43 60 C 43 82 11 83 7 66'], method: '1 trazo continuo en S' },
    'T': { w: 50, strokes: ['M 5 6 L 45 6', 'M 25 6 L 25 80'], method: '2 trazos: techo →, palo ↓' },
    'U': { w: 56, strokes: ['M 10 6 L 10 56 C 10 88 46 88 46 56 L 46 6'], method: '1 trazo continuo: ↓ curva inferior hasta línea base y ↑' },
    // V CONTINUA: 1 trazo, 2 movimientos
    'V': { w: 54, strokes: ['M 7 6 L 27 80 L 47 6'], method: '1 trazo continuo: ↘ luego ↗' },
    // W CONTINUA: 1 trazo, 4 movimientos
    'W': { w: 74, strokes: ['M 7 6 L 20 80 L 37 28 L 54 80 L 67 6'], method: '1 trazo continuo: ↘ ↗ ↘ ↗' },
    'X': { w: 52, strokes: ['M 8 6 L 44 80', 'M 44 6 L 8 80'], method: '2 trazos cruzados: ↘ luego ↙' },
    'Y': { w: 52, strokes: ['M 7 6 L 26 44', 'M 45 6 L 26 44 L 26 80'], method: '2 trazos: ↘, luego ↙↓ continuo' },
    // Z CONTINUA: 1 trazo, 3 movimientos
    'Z': { w: 50, strokes: ['M 8 6 L 43 6 L 8 80 L 43 80'], method: '1 trazo continuo: → ↙ →' },

    // ── MINÚSCULAS (27 del español) ──
    'a': { w: 52, strokes: ['M 37 42 C 29 36 8 37 8 59 C 8 81 29 85 37 67 L 37 40 L 37 73 Q 37 80 45 80'], method: '1 trazo: círculo a la izquierda, sube, baja por el asta recta y termina con pie a la derecha', anchors: { movementSpecs: [{stroke:0,mov:0,side:1},{stroke:0,mov:1,side:1,frac:.32,lockSide:true},{stroke:0,mov:2,side:-1,frac:.73,lockSide:true}] }, leadIn: [2, 74], leadOut: [44, 72] },
    'b': { w: 48, strokes: ['M 10 6 L 10 80 L 10 52 C 16 40 40 34 40 60 C 40 80 20 85 10 70'], method: '1 trazo: asta recta ↓, repasa ↑ y rodea la panza derecha', anchors:{movementSpecs:[{stroke:0,mov:0,side:1,frac:.5,lockSide:true},{stroke:0,mov:1,side:1,frac:.5,lockSide:true},{stroke:0,mov:2,side:1,frac:.6}]}, leadIn: [2, 66], leadOut: [44, 62] },
    'c': { w: 42, strokes: ['M 36 48 C 30 36 8 36 8 60 C 8 84 29 84 36 71'], method: '1 trazo antihorario abierto', leadIn: [2, 70], leadOut: [40, 70] },
    'd': { w: 52, strokes: ['M 37 42 C 29 36 8 37 8 59 C 8 81 29 85 37 67 L 37 6 L 37 73 Q 37 80 45 80'], method: '1 trazo: círculo, sube hasta la línea alta, baja por el asta y termina con pie', anchors: { movementSpecs: [{stroke:0,mov:0,side:1},{stroke:0,mov:1,side:1,frac:.36,lockSide:true},{stroke:0,mov:2,side:-1,frac:.68,lockSide:true}] }, leadIn: [2, 72], leadOut: [44, 72] },
    'e': { w: 44, strokes: ['M 8 59 L 38 59 C 38 34 8 34 8 60 C 8 83 29 85 37 72'], method: '1 trazo: barra horizontal → y curva abierta antihoraria', leadIn: [2, 68], leadOut: [42, 70] },
    'f': { w: 32, strokes: ['M 29 14 C 24 3 14 7 14 22 L 14 80', 'M 5 41 L 26 41'], method: '2 trazos: bastón ↓, barra →', leadIn: [2, 70], leadOut: [29, 68] },
    'g': { w: 48, strokes: ['M 37 42 C 29 36 8 37 8 59 C 8 81 29 85 37 67 L 37 40 L 37 92 C 37 109 15 111 9 98'], method: '1 trazo: círculo, sube, baja y gancho inferior hacia la izquierda', anchors: {movementSpecs:[{stroke:0,mov:0,side:1},{stroke:0,mov:1,side:1,frac:.5,lockSide:true},{stroke:0,mov:2,side:-1,frac:.77,lockSide:true}]}, leadIn: [2, 72], leadOut: [44, 72] },
    'h': { w: 46, strokes: ['M 10 6 L 10 80 L 10 54 C 16 35 36 35 36 54 L 36 80'], method: '1 trazo: asta ascendente recta, repasa y arco', anchors:{movementSpecs:[{stroke:0,mov:0,side:1,lockSide:true},{stroke:0,mov:1,side:1,lockSide:true}]}, leadIn: [2, 70], leadOut: [44, 72] },
    'i': { w: 22, strokes: ['M 11 40 L 11 80', 'M 11 23 L 11 25'], method: '2 trazos: palo ↓, punto', leadIn: [2, 72], leadOut: [20, 72] },
    'j': { w: 24, strokes: ['M 15 40 L 15 91 C 15 112 2 112 1 98', 'M 15 23 L 15 25'], method: '2 trazos: gancho descendente a la izquierda y punto separado', leadIn: [2, 70], leadOut: [22, 70] },
    'k': { w: 44, strokes: ['M 10 6 L 10 80', 'M 36 41 L 10 62 L 38 80'], method: '2 trazos: palo ↓, ángulo continuo', leadIn: [2, 70], leadOut: [42, 72] },
    'l': { w: 22, strokes: ['M 11 6 L 11 72 C 11 79 16 80 19 77'], method: '1 trazo continuo: ↓ con leve gancho', leadIn: [2, 70], leadOut: [21, 72] },
    'm': { w: 66, strokes: ['M 9 40 L 9 80 L 9 53 C 14 35 33 35 33 53 L 33 80 L 33 53 C 38 35 57 35 57 53 L 57 80'], method: '1 trazo: asta recta y dos arcos con astas completas', leadIn: [2, 70], leadOut: [64, 72] },
    'n': { w: 46, strokes: ['M 10 40 L 10 80 L 10 54 C 16 35 36 35 36 54 L 36 80'], method: '1 trazo: asta recta, repasa y arco', anchors:{movementSpecs:[{stroke:0,mov:0,side:1,lockSide:true},{stroke:0,mov:1,side:1,lockSide:true}]}, leadIn: [2, 70], leadOut: [44, 72] },
    'o': { w: 46, closed: true, strokes: ['M 23 40 C 3 40 3 80 23 80 C 43 80 43 40 23 40'], method: '1 trazo cerrado antihorario', leadIn: [2, 68], leadOut: [44, 62] },
    'p': { w: 48, strokes: ['M 10 40 L 10 105 L 10 52 C 16 40 40 34 40 60 C 40 80 20 85 10 70'], method: '1 trazo: asta descendente ↓, repasa ↑ y rodea la panza derecha', anchors:{movementSpecs:[{stroke:0,mov:0,side:1,frac:.5,lockSide:true},{stroke:0,mov:1,side:1,frac:.5,lockSide:true},{stroke:0,mov:2,side:1,frac:.6}]}, leadIn: [2, 70], leadOut: [44, 68] },
    'q': { w: 51, strokes: ['M 37 42 C 29 36 8 37 8 59 C 8 81 29 85 37 67 L 37 40 L 37 102 Q 37 108 44 105'], method: '1 trazo: círculo, sube, baja por el asta y remate inferior a la derecha', anchors: {movementSpecs:[{stroke:0,mov:0,side:1},{stroke:0,mov:1,side:1,frac:.5,lockSide:true},{stroke:0,mov:2,side:-1,frac:.77,lockSide:true}]}, leadIn: [2, 72], leadOut: [44, 72] },
    'r': { w: 36, strokes: ['M 10 40 L 10 80 L 10 55 C 10 44 22 40 31 46'],
      method: '1 trazo continuo: palo recto ↓, repasa hacia arriba ↑ y hombro hacia la derecha →',
      anchors: { movementSpecs: [
        { stroke: 0, mov: 0, side: 1, frac: 0.46, kind: 'straight', lockSide:true },
        { stroke: 0, mov: 1, side: 1, frac: 0.37, kind: 'straight', lockSide:true },
        { stroke: 0, mov: 2, side: -1, frac: 0.50, kind: 'curve' }
      ] }, leadIn: [2, 70], leadOut: [32, 68] },
    's': { w: 38, strokes: ['M 33 48 C 28 38 8 38 8 51 C 8 62 33 60 33 70 C 33 82 11 82 6 71'], method: '1 trazo continuo en s', leadIn: [2, 72], leadOut: [36, 70] },
    't': { w: 30, strokes: ['M 14 14 L 14 71 C 14 80 22 81 27 77', 'M 4 41 L 26 41'], method: '2 trazos: bastón ↓, barra →', leadIn: [2, 70], leadOut: [28, 72] },
    'u': { w: 52, strokes: ['M 10 40 L 10 64 C 10 85 37 85 37 65 L 37 40 L 37 73 Q 37 80 45 80'], method: '1 trazo: baja, curva y sube, baja por el asta y termina con pie', anchors:{movementSpecs:[{stroke:0,mov:2,side:1,lockSide:true},{stroke:0,mov:3,side:1,lockSide:true}]}, leadIn: [2, 66], leadOut: [44, 72] },
    'v': { w: 42, strokes: ['M 6 40 L 21 80 L 36 40'], method: '1 trazo continuo: ↘ luego ↗', leadIn: [2, 66], leadOut: [40, 62] },
    'w': { w: 62, strokes: ['M 6 40 L 16 80 L 31 46 L 46 80 L 56 40'], method: '1 trazo continuo: ↘ ↗ ↘ ↗', leadIn: [2, 66], leadOut: [60, 62] },
    'x': { w: 42, strokes: ['M 7 40 L 35 80', 'M 35 40 L 7 80'], method: '2 trazos cruzados: ↘ luego ↙', leadIn: [2, 72], leadOut: [40, 72] },
    'y': { w: 44, strokes: ['M 7 40 L 22 79', 'M 37 40 L 14 103 C 11 108 6 107 4 104'], method: '2 trazos: ↘, luego cola ↙', leadIn: [2, 68], leadOut: [42, 70] },
    'z': { w: 40, strokes: ['M 7 40 L 34 40 L 7 80 L 34 80'], method: '1 trazo continuo: → ↙ →', leadIn: [2, 72], leadOut: [38, 72] },

    // ── NÚMEROS ──
    '0': { w: 46, closed: true, strokes: ['M 23 6 C 4 6 4 80 23 80 C 42 80 42 6 23 6'], method: '1 trazo cerrado antihorario' },
    '1': { w: 32, strokes: ['M 9 20 L 20 6 L 20 80', 'M 8 80 L 30 80'], method: '2 trazos: ↗↓ continuo, base →' },
    '2': { w: 46, strokes: ['M 8 22 C 11 4 39 4 38 24 C 37 40 12 58 7 80 L 40 80'], method: '1 trazo continuo: arco ↙ base →' },
    '3': { w: 46, strokes: ['M 9 18 C 14 4 38 4 38 22 C 38 35 27 40 18 40 C 31 40 41 47 41 61 C 41 82 14 84 8 68'], method: '1 trazo continuo: 2 arcos' },
    '4': { w: 48, strokes: ['M 34 6 L 7 56 L 42 56', 'M 34 6 L 34 80'], method: '2 trazos: ángulo L, palo ↓' },
    '5': { w: 46, strokes: ['M 12 6 L 10 38 C 20 30 40 34 40 57 C 40 81 14 84 8 68', 'M 12 6 L 38 6'], method: '2 trazos: cuello ↓ + panza, techo →' },
    '6': { w: 46, strokes: ['M 37 14 C 24 1 8 15 8 46 C 8 79 25 82 34 75 C 44 67 42 41 25 40 C 14 40 9 48 8 56'], method: '1 trazo continuo ↓ bucle' },
    '7': { w: 44, strokes: ['M 7 6 L 39 6 L 17 80', 'M 15 43 L 34 43'], method: '2 trazos: techo → + diagonal ↙, barra →' },
    '8': { w: 46, closed: true, strokes: ['M 23 40 C 6 38 8 6 23 6 C 38 6 40 38 23 40 C 4 42 4 80 23 80 C 42 80 42 42 23 40'], method: '1 trazo continuo en 8' },
    '9': { w: 46, strokes: ['M 38 27 C 38 48 8 48 8 27 C 8 4 38 4 38 27 L 38 56 C 38 80 18 84 9 72'], method: '1 trazo continuo: óvalo + palo ↓' },

    // ── SIGNOS Y PUNTUACIÓN ──
    ' ': { w: 28, strokes: [], method: 'espacio' },
    '.': { w: 18, strokes: ['M 9 77 L 9 79'], method: 'punto' },
    ',': { w: 18, strokes: ['M 10 75 C 10 82 8 88 5 91'], method: 'coma ↓' },
    ':': { w: 18, strokes: ['M 9 46 L 9 48', 'M 9 77 L 9 79'], method: 'dos puntos' },
    ';': { w: 18, strokes: ['M 10 46 L 10 48', 'M 10 75 C 10 82 8 88 5 91'], method: 'punto y coma' },
    '!': { w: 20, strokes: ['M 10 6 L 10 62', 'M 10 77 L 10 79'], method: 'exclamación ↓ + punto' },
    '¡': { w: 20, strokes: ['M 10 22 L 10 24', 'M 10 38 L 10 92'], method: 'exclamación invertida' },
    '?': { w: 40, strokes: ['M 7 22 C 9 4 35 5 35 23 C 35 37 20 42 20 60', 'M 20 77 L 20 79'], method: 'interrogación + punto' },
    '¿': { w: 40, strokes: ['M 20 21 L 20 23', 'M 20 39 L 20 55 C 20 72 6 77 6 91 C 6 106 32 106 34 91'], method: 'interrogación invertida' },
    '-': { w: 30, strokes: ['M 6 54 L 24 54'], method: 'guion →' },
    "'": { w: 16, strokes: ['M 8 6 L 8 24'], method: 'apóstrofo ↓' },
    '"': { w: 26, strokes: ['M 8 6 L 8 22', 'M 18 6 L 18 22'], method: 'comillas ↓' },
    '(': { w: 24, strokes: ['M 19 6 C 7 26 7 68 19 88'], method: 'paréntesis izq ↓' },
    ')': { w: 24, strokes: ['M 5 6 C 17 26 17 68 5 88'], method: 'paréntesis der ↓' },
    '/': { w: 30, strokes: ['M 25 6 L 5 82'], method: 'barra ↙' },
    '+': { w: 36, strokes: ['M 18 32 L 18 68', 'M 5 50 L 31 50'], method: 'más ↓ →' },
    '=': { w: 36, strokes: ['M 5 42 L 31 42', 'M 5 58 L 31 58'], method: 'igual → →' }
  };

  function addDiacritic(baseChar, type, isUpper) {
    const base = BASE_GLYPHS[baseChar];
    if (!base) return null;
    const cx = base.w / 2;
    const y = isUpper ? -3 : 27;
    // Ortografía estricta: í / ì pierden el punto de la i antes de recibir el acento
    const baseStrokes = (baseChar === 'i' && (type === 'acute' || type === 'grave'))
      ? base.strokes.slice(0, 1)
      : base.strokes.slice();
    const extra = [];
    if (type === 'acute') extra.push(`M ${cx - 4} ${y + 3} L ${cx + 6} ${y - 6}`);
    else if (type === 'tilde') extra.push(`M ${cx - 11} ${y + 1} C ${cx - 6} ${y - 7} ${cx + 3} ${y + 6} ${cx + 11} ${y - 2}`);
    else if (type === 'diaeresis') {
      extra.push(`M ${cx - 6} ${y - 2} L ${cx - 6} ${y}`);
      extra.push(`M ${cx + 6} ${y - 2} L ${cx + 6} ${y}`);
    } else if (type === 'grave') extra.push(`M ${cx - 6} ${y - 6} L ${cx + 4} ${y + 3}`);
    return {
      w: base.w,
      closed: false,
      strokes: baseStrokes.concat(extra),
      method: (baseChar === 'i' && (type === 'acute' || type === 'grave'))
        ? `2 trazos: palo ↓, acento ${type === 'acute' ? '↗' : '↘'} (sin punto)`
        : `${base.method} + diacrítico`,
      status: 'authored',
      diacritic: type,
      anchors: base.anchors,
      leadIn: base.leadIn,
      leadOut: base.leadOut
    };
  }

  const DIACRITICS = {
    'Ñ': ['N', 'tilde', true], 'ñ': ['n', 'tilde', false],
    'Á': ['A', 'acute', true], 'á': ['a', 'acute', false],
    'É': ['E', 'acute', true], 'é': ['e', 'acute', false],
    'Í': ['I', 'acute', true], 'í': ['i', 'acute', false],
    'Ó': ['O', 'acute', true], 'ó': ['o', 'acute', false],
    'Ú': ['U', 'acute', true], 'ú': ['u', 'acute', false],
    'Ü': ['U', 'diaeresis', true], 'ü': ['u', 'diaeresis', false],
    'À': ['A', 'grave', true], 'à': ['a', 'grave', false],
    'È': ['E', 'grave', true], 'è': ['e', 'grave', false],
    'Ì': ['I', 'grave', true], 'ì': ['i', 'grave', false],
    'Ò': ['O', 'grave', true], 'ò': ['o', 'grave', false],
    'Ù': ['U', 'grave', true], 'ù': ['u', 'grave', false]
  };
  for (const [ch, [b, t, u]] of Object.entries(DIACRITICS)) BASE_GLYPHS[ch] = addDiacritic(b, t, u);

  const SCHOOL_OVERRIDES = {
    A: {strokes:['M 29 6 L 6 80','M 29 6 L 52 80','M 14 54 L 44 54'],method:'Tres trazos: diagonales descendentes y barra',anchors:null},
    M: {strokes:['M 9 6 L 9 80','M 9 6 L 34 52 L 59 6 L 59 80'],method:'Dos trazos: asta descendente y recorrido central',anchors:null},
    N: {strokes:['M 10 6 L 10 80','M 10 6 L 46 80','M 46 6 L 46 80'],method:'Tres trazos descendentes',anchors:null}
  };
  const STYLES = {
    'molde-escolar': {slant:0,xScale:1,joined:false,forceUpper:false,school:true},
    molde: { slant: 0, xScale: 1.0, joined: false, forceUpper: false },
    'molde-simple': { slant: 0, xScale: 1.0, joined: false, forceUpper: false, simpleI: true },
    redondeada: { slant: 0, xScale: 1.12, joined: false, forceUpper: false },
    manuscrita: { slant: 0.14, xScale: 0.96, joined: false, forceUpper: false },
    'cursiva-ligada': { slant: 0.24, xScale: 0.94, joined: true, forceUpper: false },
    'cursiva-no-ligada': { slant: 0.22, xScale: 0.95, joined: false, forceUpper: false },
    'imprenta-bloques': { slant: 0, xScale: 1.02, joined: false, forceUpper: true }
  };

  function parseStrokePath(d) {
    const tokens = d.match(/[MLQC]|-?\d+(?:\.\d+)?/g);
    if (!tokens) return [];
    const segs = [];
    let i = 0, cmd = '', cx = 0, cy = 0;
    while (i < tokens.length) {
      if (/[MLQC]/.test(tokens[i])) cmd = tokens[i++];
      if (cmd === 'M') { cx = parseFloat(tokens[i++]); cy = parseFloat(tokens[i++]); cmd = 'L'; }
      else if (cmd === 'L') {
        const x1 = parseFloat(tokens[i++]), y1 = parseFloat(tokens[i++]);
        segs.push({ type: 'L', p0: [cx, cy], p1: [x1, y1] });
        cx = x1; cy = y1;
      } else if (cmd === 'Q') {
        const qx = parseFloat(tokens[i++]), qy = parseFloat(tokens[i++]);
        const x1 = parseFloat(tokens[i++]), y1 = parseFloat(tokens[i++]);
        segs.push({ type: 'Q', p0: [cx, cy], pc: [qx, qy], p1: [x1, y1] });
        cx = x1; cy = y1;
      } else if (cmd === 'C') {
        const c1x = parseFloat(tokens[i++]), c1y = parseFloat(tokens[i++]);
        const c2x = parseFloat(tokens[i++]), c2y = parseFloat(tokens[i++]);
        const x1 = parseFloat(tokens[i++]), y1 = parseFloat(tokens[i++]);
        segs.push({ type: 'C', p0: [cx, cy], c1: [c1x, c1y], c2: [c2x, c2y], p1: [x1, y1] });
        cx = x1; cy = y1;
      } else i++;
    }
    return segs;
  }

  function evalSeg(seg, t) {
    const u = 1 - t;
    if (seg.type === 'L') return [seg.p0[0] + (seg.p1[0] - seg.p0[0]) * t, seg.p0[1] + (seg.p1[1] - seg.p0[1]) * t];
    if (seg.type === 'Q') return [u * u * seg.p0[0] + 2 * u * t * seg.pc[0] + t * t * seg.p1[0], u * u * seg.p0[1] + 2 * u * t * seg.pc[1] + t * t * seg.p1[1]];
    return [
      u * u * u * seg.p0[0] + 3 * u * u * t * seg.c1[0] + 3 * u * t * t * seg.c2[0] + t * t * t * seg.p1[0],
      u * u * u * seg.p0[1] + 3 * u * u * t * seg.c1[1] + 3 * u * t * t * seg.c2[1] + t * t * t * seg.p1[1]
    ];
  }

  function transformPt(x, y, styleCfg, offsetX, scale) {
    const sx = (x * styleCfg.xScale) + (METRICS.baseline - y) * styleCfg.slant;
    return [offsetX + sx * scale, y * scale];
  }

  function transformStrokeSegs(segs, styleCfg, offsetX, scale) {
    return segs.map((s) => {
      if (s.type === 'L') return { type: 'L', p0: transformPt(s.p0[0], s.p0[1], styleCfg, offsetX, scale), p1: transformPt(s.p1[0], s.p1[1], styleCfg, offsetX, scale) };
      if (s.type === 'Q') return { type: 'Q', p0: transformPt(s.p0[0], s.p0[1], styleCfg, offsetX, scale), pc: transformPt(s.pc[0], s.pc[1], styleCfg, offsetX, scale), p1: transformPt(s.p1[0], s.p1[1], styleCfg, offsetX, scale) };
      return { type: 'C', p0: transformPt(s.p0[0], s.p0[1], styleCfg, offsetX, scale), c1: transformPt(s.c1[0], s.c1[1], styleCfg, offsetX, scale), c2: transformPt(s.c2[0], s.c2[1], styleCfg, offsetX, scale), p1: transformPt(s.p1[0], s.p1[1], styleCfg, offsetX, scale) };
    });
  }

  function f(n) { return (Math.round(n * 1000) / 1000).toString(); }

  function segsToSvgD(segs) {
    if (!segs.length) return '';
    let d = `M ${f(segs[0].p0[0])} ${f(segs[0].p0[1])}`;
    for (const s of segs) {
      if (s.type === 'L') d += ` L ${f(s.p1[0])} ${f(s.p1[1])}`;
      else if (s.type === 'Q') d += ` Q ${f(s.pc[0])} ${f(s.pc[1])} ${f(s.p1[0])} ${f(s.p1[1])}`;
      else d += ` C ${f(s.c1[0])} ${f(s.c1[1])} ${f(s.c2[0])} ${f(s.c2[1])} ${f(s.p1[0])} ${f(s.p1[1])}`;
    }
    return d;
  }

  function samplePolyline(segs, subdivisions) {
    const sub = subdivisions || 20;
    const pts = [];
    if (!segs.length) return pts;
    pts.push(segs[0].p0);
    for (const s of segs) {
      const steps = s.type === 'L' ? 6 : sub;
      for (let k = 1; k <= steps; k++) pts.push(evalSeg(s, k / steps));
    }
    return pts;
  }

  function computeStrokeLength(segs) {
    const pts = samplePolyline(segs, 18);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return len;
  }

  function sampleUniformPoints(segs, spacing) {
    const pts = samplePolyline(segs, 24);
    if (!pts.length) return [];
    if (pts.length === 1) return [{ x: pts[0][0], y: pts[0][1], angle: 0 }];
    const dists = [0];
    for (let i = 1; i < pts.length; i++) dists.push(dists[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = dists[dists.length - 1];
    if (total < spacing * 0.5) {
      return [{ x: pts[0][0], y: pts[0][1], angle: Math.atan2(pts[pts.length - 1][1] - pts[0][1], pts[pts.length - 1][0] - pts[0][0]) }];
    }
    const count = Math.max(2, Math.round(total / spacing));
    const realStep = total / count;
    const out = [], buckets=new Map(), threshold=realStep*.80;
    let j = 0;
    for (let k = 0; k <= count; k++) {
      const target = Math.min(total, k * realStep);
      while (j < dists.length - 2 && dists[j + 1] < target) j++;
      const d0 = dists[j], d1 = dists[j + 1];
      const frac = d1 > d0 ? (target - d0) / (d1 - d0) : 0;
      const x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * frac;
      const y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * frac;
      const angle = Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]);
      // When a school stroke retraces the same stem, do not stamp a second
      // set of dots between the first ones. The underlying motion is preserved.
      const bx=Math.floor(x/threshold),by=Math.floor(y/threshold);
      let overlap=false;
      for(let dy=-1;dy<=1&&!overlap;dy++)for(let dx=-1;dx<=1&&!overlap;dx++){
        const bucket=buckets.get((bx+dx)+','+(by+dy));
        if(bucket)overlap=bucket.some(p=>Math.hypot(p.x-x,p.y-y)<threshold);
      }
      if(!overlap){const p={x,y,angle};out.push(p);const k=bx+','+by;let bucket=buckets.get(k);if(!bucket)buckets.set(k,bucket=[]);bucket.push(p);}
    }
    return out;
  }

  function getStartAndEnd(segs) {
    if (!segs.length) return null;
    const pts = samplePolyline(segs, 16);
    if (pts.length < 2) return null;
    const s0 = pts[0];
    let s1 = pts[1];
    for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - s0[0], pts[i][1] - s0[1]) > 0.05) { s1 = pts[i]; break; }
    const e1 = pts[pts.length - 1];
    let e0 = pts[pts.length - 2];
    for (let i = pts.length - 2; i >= 0; i--) if (Math.hypot(e1[0] - pts[i][0], e1[1] - pts[i][1]) > 0.05) { e0 = pts[i]; break; }
    return {
      start: { x: s0[0], y: s0[1], angle: Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) },
      end: { x: e1[0], y: e1[1], angle: Math.atan2(e1[1] - e0[1], e1[0] - e0[0]) },
      mid: pts[Math.floor(pts.length / 2)]
    };
  }

  const parsedCache = new Map();
  function getParsedGlyph(ch, cfg) {
    const simple = cfg && cfg.simpleI && ['I','Í','Ì'].includes(ch);
    const key = simple ? ch + ':simple' : ch + (cfg?.school ? ':school' : '');
    if (parsedCache.has(key)) return parsedCache.get(key);
    let source = BASE_GLYPHS[ch];
    const base = DIACRITICS[ch]?.[0] || ch;
    if (cfg?.school && SCHOOL_OVERRIDES[base]) { const ov=SCHOOL_OVERRIDES[base]; source={...source,...ov,strokes:[...ov.strokes,...source.strokes.slice(BASE_GLYPHS[base].strokes.length)]}; }
    const g = simple ? Object.assign({}, source, {w:22, strokes:['M 11 6 L 11 80', ...source.strokes.slice(3).map(d => {
      const segs = parseStrokePath(d); return segsToSvgD(segs.map(seg => {
        const t = Object.assign({}, seg);
        for (const k of ['p0','p1','pc','c1','c2']) if(t[k]) t[k]=[t[k][0]-3,t[k][1]];
        return t;
      }));
    })],method:'Palo vertical' + (ch === 'I' ? '' : ' + acento'),anchors:null}) : source;
    if (!g) return null;
    const parsed = {
      w: g.w,
      closed: Boolean(g.closed),
      method: g.method || '',
      anchors: g.anchors || null,
      strokes: g.strokes.map(parseStrokePath),
      leadIn: g.leadIn || null,
      leadOut: g.leadOut || null
    };
    parsedCache.set(key, parsed);
    return parsed;
  }

  function isLowerConnectable(ch) { return Boolean(ch) && /^[a-záéíóúüñàèìòù]$/.test(ch); }

  function measureText(text, styleName, fontSizeMm, charSpacingFactor, wordSpacingFactor) {
    const cfg = STYLES[styleName] || STYLES.molde;
    const scale = fontSizeMm / METRICS.capToBase;
    const normalized = String(text || '').normalize('NFC');
    const src = cfg.forceUpper ? normalized.toUpperCase() : normalized;
    const cs = (charSpacingFactor ?? 1) * (cfg.joined ? 0.035 : 0.06) * fontSizeMm;
    const ws = (wordSpacingFactor ?? 1) * 0.48 * fontSizeMm;
    let width = 0;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === ' ') width += ws;
      else {
        const g = getParsedGlyph(ch, cfg) || getParsedGlyph(ch.toUpperCase(), cfg) || BASE_GLYPHS[' '];
        width += g.w * cfg.xScale * scale + (i < src.length - 1 && src[i + 1] !== ' ' ? cs : 0);
      }
    }
    return Math.max(0, width);
  }

  // The connected style is a decorative print variant, not a true cursive ductus.
  // Contact points are evaluated from the vector curves themselves, near the baseline.
  function contactPoint(strokes, side, topY, scale) {
    const pts = [];
    for (const st of strokes.slice(0,1)) for (const seg of st.segs) {
      for (let i=0;i<=60;i++) {
        const p=evalSeg(seg,i/60);
        if (p[1]>=topY+61*scale && p[1]<=topY+83*scale) pts.push(p);
      }
    }
    if (!pts.length) return null;
    return pts.reduce((a,b)=>side==='out'?(b[0]>a[0]?b:a):(b[0]<a[0]?b:a));
  }

  function layoutWord(text, x0, topY, styleName, fontSizeMm, charSpacingFactor, wordSpacingFactor) {
    const cfg = STYLES[styleName] || STYLES.molde;
    const scale = fontSizeMm / METRICS.capToBase;
    const normalized = String(text || '').normalize('NFC');
    const src = cfg.forceUpper ? normalized.toUpperCase() : normalized;
    const cs = (charSpacingFactor ?? 1) * (cfg.joined ? 0.035 : 0.06) * fontSizeMm;
    const ws = (wordSpacingFactor ?? 1) * 0.48 * fontSizeMm;

    let cursorX = x0;
    const glyphs = [];
    const connectors = [];
    let prevOut = null, prevCh = null;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === ' ') { cursorX += ws; prevOut = null; prevCh = ch; continue; }
      const g = getParsedGlyph(ch, cfg) || getParsedGlyph(ch.toUpperCase(), cfg);
      if (!g) { cursorX += 24 * cfg.xScale * scale; prevOut = null; prevCh = ch; continue; }

      const placedStrokes = g.strokes.map((segs) => {
        const tr = transformStrokeSegs(segs, cfg, cursorX, scale).map((s) => {
          if (s.type === 'L') return { type: 'L', p0: [s.p0[0], topY + s.p0[1]], p1: [s.p1[0], topY + s.p1[1]] };
          if (s.type === 'Q') return { type: 'Q', p0: [s.p0[0], topY + s.p0[1]], pc: [s.pc[0], topY + s.pc[1]], p1: [s.p1[0], topY + s.p1[1]] };
          return { type: 'C', p0: [s.p0[0], topY + s.p0[1]], c1: [s.c1[0], topY + s.c1[1]], c2: [s.c2[0], topY + s.c2[1]], p1: [s.p1[0], topY + s.p1[1]] };
        });
        return { segs: tr, d: segsToSvgD(tr), length: computeStrokeLength(tr), meta: getStartAndEnd(tr) };
      });

      if (cfg.joined && prevOut && g.leadIn && isLowerConnectable(prevCh) && isLowerConnectable(ch)) {
        // Enlace gráfico de imprenta inclinada: puntos de contacto sobre los contornos reales.
        const p0 = prevOut, p1 = contactPoint(placedStrokes, 'in', topY, scale);
        if (p1 && p1[0] > p0[0] + 1.5 * scale) {
          const seg = { type: 'Q', p0, pc: [(p0[0] + p1[0]) / 2, Math.max(p0[1], p1[1]) + 4 * scale], p1 };
          connectors.push({ segs: [seg], d: segsToSvgD([seg]), length: computeStrokeLength([seg]) });
        }
      }
      prevOut = (cfg.joined && g.leadOut && isLowerConnectable(ch))
        ? contactPoint(placedStrokes, 'out', topY, scale)
        : null;

      const adv = g.w * cfg.xScale * scale;
      glyphs.push({ ch, sourceIndex:i, x: cursorX, width: adv, topY, scale, closed: g.closed, method: g.method, anchors: g.anchors, styleName, strokes: placedStrokes });
      cursorX += adv + (i < src.length - 1 && src[i + 1] !== ' ' ? cs : 0);
      prevCh = ch;
    }

    return { text: src, glyphs, connectors, width: cursorX - x0, scale };
  }

  function splitSyllables(word) {
    const clean = word.trim();
    if (clean.length <= 2) return [clean];
    const vowels = 'aeiouáéíóúüAEIOUÁÉÍÓÚÜ';
    const isV = (c) => vowels.includes(c);
    const out = [];
    let cur = '';
    for (let i = 0; i < clean.length; i++) {
      cur += clean[i];
      const next = clean[i + 1], next2 = clean[i + 2];
      if (!next) break;
      if (isV(clean[i]) && !isV(next) && next2 && isV(next2)) { out.push(cur); cur = ''; }
      else if (!isV(clean[i]) && !isV(next) && cur.length > 1 && next2 && isV(next2)) {
        const pair = (clean[i] + next).toLowerCase();
        if (!['bl','br','cl','cr','dr','fl','fr','gl','gr','pl','pr','tr','ch','ll','rr'].includes(pair)) {
          out.push(cur.slice(0, -1)); cur = cur.slice(-1);
        }
      }
    }
    if (cur) out.push(cur);
    return out.length ? out : [clean];
  }

  const GLYPH_VARIANTS = {
    I: {
      simple: { w: 22, strokes: ['M 11 6 L 11 80'], method: '1 trazo: palo vertical ↓', status: 'authored' }
    }
  };

  function annotationPaddingFactor(opts) {
    if (!opts || !opts.reserveAnnotations) return 0;
    let extra = 0;
    if (opts.showArrows) extra += 0.24;
    if (opts.showNumbers) extra += 0.14;
    if (opts.showStartDot || opts.showEndDot) extra += 0.08;
    return extra;
  }

  const API = {
    GLYPH_VARIANTS,
    annotationPaddingFactor,
    METRICS,
    BASE_GLYPHS,
    STYLES,
    parseStrokePath,
    evalSeg,
    segsToSvgD,
    samplePolyline,
    computeStrokeLength,
    sampleUniformPoints,
    getStartAndEnd,
    measureText,
    layoutWord,
    splitSyllables,
    supportedChars: () => Object.keys(BASE_GLYPHS)
  };
  root.Trazo = root.Trazo || {};
  root.Trazo.Glyphs = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
