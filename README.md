# Trazo v17.3 — Hojas de escritura y preescritura

PWA estática, sin compilación ni dependencias en tiempo de ejecución. La edición y los datos se manejan localmente.

## Abrir la aplicación

Descomprime el archivo. Entra en la carpeta `trazo-pwa` y abre `index.html` para probarla. Para tener instalación y modo sin conexión, sírvela desde HTTPS (GitHub Pages u otro alojamiento estático) o desde localhost:

```bash
python3 -m http.server 8000
```

Ve a http://localhost:8000. El navegador decide cuándo es posible mostrar la solicitud nativa de instalación. En Safari móvil, usa Compartir → Añadir a pantalla de inicio.

## v17.3 — Flechas claras y puntos numerados

- Las letras a, d, g y q fijan las flechas de subida y bajada fuera del óvalo cuando hay espacio, para que no parezcan líneas nuevas dentro de la letra.
- b, p, h, n, r y u usan posiciones decididas para distinguir las direcciones opuestas en astas que se repasan. El motor conserva su alternativa automática si una ubicación no cabe sin chocar con el dibujo o los números.
- Los puntos independientes, como los de i y j, reciben número de secuencia aunque no lleven flecha. La serie sigue con tildes y otros trazos separados.
- La instrucción aclara que se levanta el lápiz al terminar un trazo, no al cambiar entre flechas de un mismo trazo.
- Pruebas existentes: 816 combinaciones de glifo/estilo, continuidad, advertencias geométricas, flechas, puntos, exportación SVG/PDF y ZIP. Caché PWA 17.3.0.

## v17.2 — Contraste, flechas numeradas e ilustraciones

- El menú de descarga usa los colores del tema activo incluso en selectores y botones; se mejoró el contraste de textos secundarios y botones principales. Las hojas de impresión permanecen blancas.
- En Principal, «Numerar las flechas de las letras» activa una secuencia por letra, respetando dónde se muestran las flechas. El número identifica movimientos, no levantamientos: R tiene tres trazos y cuatro movimientos; M tiene cuatro movimientos en un trazo. Los números continúan entre recuadros de una letra sin repetirse y se reinician en la siguiente letra.
- El motor reserva los números junto a su propia flecha y valida su asociación y separación. Si la letra o el espacio son demasiado pequeños, avisa en lugar de colocar una indicación ambigua. Se conserva la posibilidad de mostrar números de trazos sin la numeración de movimientos.
- Tiranosaurio, pez, pulpo de ocho brazos, libro abierto con cubierta y lomo, y erizo redibujados en vectores, en color y para colorear.
- Prueba `tests/test-numbered-arrows.mjs`: 816 combinaciones de glifo/estilo en modelos ampliados, orden, alcance y contraste de paletas. Caché PWA 17.2.0.

## v17.1 — Uso en casa y en el aula

- La acción principal descarga directamente el PDF. Imprimir y Otros formatos quedan como acciones secundarias; los formatos anteriores se conservan.
- Vocales tiene un acceso directo; al elegir Nombre o Palabra, se selecciona el texto de ejemplo para escribir sobre él inmediatamente.
- «Nueva hoja», dentro de Proyectos, permite empezar de cero tras confirmar, sin borrar los proyectos guardados ni las preferencias de idioma y tema.
- Etiquetas de generación por nombres aptas para familias y grupos. Aviso claro del guardado local de la hoja.
- Caché PWA 17.1.0.

## v17 — Revisión de experiencia docente

- Las tres pestañas son paneles excluyentes también en escritorio; se eliminaron reglas móviles que mantenían visible Principal e impedían abrir otros controles. Se añadieron navegación por teclado y relaciones ARIA.
- Plantillas bilingües coherentes con el método de práctica seleccionado. Abecedario, oraciones y nombre de ejemplo caben en una hoja carta predeterminada; las plantillas largas no activan guías incompatibles por defecto. En textos introducidos manualmente se mantiene la advertencia si las ayudas solicitadas no caben.
- El espacio para escritura independiente nunca elimina un ejercicio obligatorio; puede necesitar páginas adicionales. Los grupos de letras/números se equilibran sin reducir automáticamente el tamaño de letra.
- Las flechas configuradas para la primera palabra no se extienden al resto de la frase. Las convenciones propias de los glifos se conservaron; la validación geométrica no equivale a certificación docente.
- Vista previa del estilo de letra, accesos a sílabas y más plantillas, y estado de carga de las hojas.
- Modo Para colorear con distribución de dibujos grandes en bandas superior e inferior reservadas (selección automática al pasar desde Bordes ilustrados; se puede cambiar). Dinosaurios redibujados y motivos vectoriales compartidos por PDF y SVG.
- Hojas por alumno: hasta 50 líneas, un PDF individual por nombre en un ZIP. No se modifica el proyecto ni se almacenan los nombres. Los nombres duplicados reciben índices distintos. Límite de 80 MB de datos PDF por lote; si hay caracteres no admitidos, se avisa sin generar un archivo incompleto. Si alguna hoja requiere revisar guías, el diálogo indica sus números.
- La descarga Word se describe como composición en imágenes de alta resolución, no como trazos nativos editables.
- Caché de PWA renovada a 17.0.0. La versión publicada no cambia hasta desplegar los archivos estáticos.

Pruebas de regresión: todos los archivos `tests/test-*.mjs`, incluidas las 34 combinaciones de plantillas y los ZIP de alumnos. Para la prueba real de interfaz:

```bash
npm install --no-save playwright
npx playwright install chromium
node tests/browser-smoke.mjs
```

La prueba de navegador es opcional y no agrega ninguna dependencia a la PWA. La instalación física, la impresión real y la revisión pedagógica profesional siguen pendientes.

## Cambios en la v7

- Se revisó el repertorio completo de 102 caracteres, no solamente la letra r. Los modelos de molde se redibujaron donde la forma, el asta, la altura o el remate no estaban suficientemente diferenciados.
- La a, d y u tienen un asta recta y un pie visible hacia la derecha; g y q tienen descensos distintos. La b y p muestran un asta completa y panza derecha; h, m, n y r mantienen sus astas rectas aunque se repase una parte del recorrido. Se afinó la forma de c, e, j y C, U.
- Se actualizaron los recorridos pedagógicos y las guías de dirección de los caracteres modificados y de sus variantes acentuadas. Las letras de un solo trazo no implican levantar el lápiz para retroceder sobre el asta.
- Se comprobó el alfabeto completo de forma visual en sólido, punteado y en los modelos de cada trazo extraídos de PDF reales. El atlas de 15 páginas se incluye como archivo de muestra.
- La variante antes llamada «cursiva ligada» se denomina «imprenta inclinada enlazada»: sus enlaces parten y terminan en curvas reales, no flotan; no se presenta como un método de cursiva auténtica.
- Se añadieron pruebas de morfología: astas y pies, curvas, descendentes, alturas, separación de diacríticos, contacto de enlaces y contraste de letras parecidas, además de las pruebas geométricas existentes. Se contrastaron los recorridos con [Reading Universe — How to Teach Letter Formation](https://readinguniverse.org/skill-explainer/handwriting-and-keyboarding/handwriting/how-to-teach-letter-formation). La forma con pie de la a es una elección escolar de este proyecto; se admiten variantes.
- En Chrome se verificaron los cambios en tiempo real: María, Guadalupe, color y blanco y negro, selección de letra inclinada enlazada y retorno al estilo de molde. Los demás formatos y la instalación no se volvieron a probar en dispositivos físicos; el motor y service worker conservan las pruebas existentes.

## Cambios de la v6

- Se corrigió la r minúscula: asta recta, retorno parcial y hombro divergente a la derecha. La R mayúscula conserva tres trazos. El punteado no duplica físicamente marcas sobre el tramo repasado.
- Se comprobó en Chrome la generación de archivos en siete formatos, ZIP multipágina, práctica digital, recarga y acceso sin conexión.
- Botón de instalación visible y actualización de caché controlada. El navegador decide cuándo puede presentar el diálogo nativo de instalación.

## Cambios anteriores de la v5

- Los modelos ampliados usan un recuadro por letra o paso de una letra con varios trazos. El paso activo aparece oscuro y los demás suaves. Los números no se repiten en las filas de práctica por defecto.
- M con recorrido de cuatro movimientos continuos; A en dos pasos, R en tres, I en tres (también disponible I sencilla). Se revisaron a, r, d, g, q y la composición de la i acentuada.
- Flechas colocadas a partir de las trayectorias centrales auténticas, con longitudes y separación física; se comprueban colisiones con trazos, flechas y marcadores. Si una guía no cabe, la app avisa en lugar de afirmar que todo funciona.
- El modo sencillo ahora permite elegir dónde aparecen las flechas. Blanco y negro y ahorro de tinta conservan contraste y decoraciones económicas.
- Preescritura: inicio, final, direcciones tangenciales representativas; menos flechas repetitivas y sin numeración innecesaria.
- PDF vectorial y SVG consumen las mismas coordenadas previamente resueltas. PNG a 300 DPI por defecto, varios DPI, SVG, JPEG, WebP, DOCX, impresión y proyecto JSON. Word contiene una hoja como imagen de alta resolución, sin encabezados duplicados.
- Las fuentes locales de contorno no enseñan orden de trazo. Se exportan por vía raster en PDF y se incrustan en SVG, con tamaño máximo 2 MB.
- La interfaz conserva las plantillas, opciones de decoraciones, encabezados, las páginas de continuación, práctica digital, persistencia y PWA del proyecto original.

## Validación

```bash
node tests/test-engine.mjs
node tests/test-style-matrix.mjs
node tests/audit-forms.mjs
node tests/test-pwa.mjs
node tests/generate-samples.mjs
```

Comprueba los 102 caracteres soportados, continuidad, geometría de los modelos ampliados, letras críticas, acentos, alcance de las guías en varias hojas, cinco ejercicios de preescritura, advertencias y generación vectorial.

En `samples/` se incluyen hojas PDF/SVG y los informes JSON del motor y de la matriz de estilos. La matriz contiene 102 caracteres × 7 estilos (714 combinaciones). `debug-atlas.html` permite examinar los modelos ampliados con el mismo motor de la app.

## Límites honestos

- No existe un único orden universal para escribir todas las letras. Se eligió una variante coherente de letra escolar; no ha recibido certificación por un especialista en alfabetización.
- Las 102 definiciones base cubren el repertorio previsto, no todo Unicode. El programa avisa si hay caracteres que no puede trazar. Los estilos ligados representan variantes geométricas de los glifos y no sustituyen un método caligráfico de cursiva profesional.
- El resultado de todas las filas a tamaños muy pequeños puede necesitar ajustes de espaciado; se muestran avisos si no caben guías. Los modelos largos se omiten con aviso para no ocupar toda la hoja.
- El PDF vectorial simplifica algunas ilustraciones temáticas respecto al SVG. El DOCX mantiene la composición como imágenes, no como letras nativas editables.
- Se verificaron los PDF con Poppler y el motor en Node, además de la generación real de archivos en Chrome. El modo sin conexión se probó deteniendo el servidor de vista previa y volviendo a cargar. Queda pendiente instalar la PWA como app del sistema en dispositivos físicos, comprobar Safari/iOS, la impresión física y la revisión por un especialista en alfabetización.

## v8

Demostración animada, familias de letras, variante escolar con descensos y práctica autónoma por defecto. Véase PEDAGOGIA.md.

## v9 — Móvil y enlaces compartidos
- Cabecera adaptable con marca en fila propia, controles táctiles de 44 px, menú de descarga limitado al ancho disponible y barras secundarias que pueden saltar de línea.
- Metadatos Open Graph y Twitter Card, imagen social local de 1200 × 630 y descripción en español.
- Antes de publicar, ejecutar `node configure-social.mjs https://TU-DOMINIO/ruta/` con la URL pública real. Esto convierte las referencias de imagen en URL absolutas y agrega URL canónica y `og:url` (necesarias para máxima compatibilidad con previsualizadores). No se requiere Node en producción.
- Publicar todos los archivos, incluida `icons/social-preview.png`, mediante HTTPS. Los servicios de mensajería pueden mantener en caché una vista previa anterior.

### v10 — Vista previa bajo demanda
En pantallas de hasta 900 px, editar no genera documentos ni SVG hasta abrir Ver hoja, imprimir, exportar o practicar. En escritorio la vista previa espera 450 ms desde el último cambio. La navegación y el zoom reutilizan el documento y hasta ocho SVG de la revisión actual. Los cambios se guardan independientemente de la vista previa. Prueba determinista: `node tests/test-preview-scheduling.mjs`. La prueba visual en Android físico queda pendiente.

### v11 — Modelos por pasos y preescritura clara

- Modelo completo del texto y tarjetas de trazos consecutivas (solo se muestran los trazos ya realizados; el paso activo conserva sus flechas). Los pasos de una letra no se separan entre filas.
- En preescritura, el modo recomendado guía el primer ejemplo de cada ejercicio; el modo de todas las filas conserva las guías en todas las figuras. Flechas del primer motivo según sus segmentos reales, sin pautas de caligrafía que interfieran con el dibujo.
- Aceleración del cálculo de colisiones mediante límites geométricos, descarte de candidatos que no pueden mejorar la solución y caché de geometría acotada. Menos nodos SVG en los puntos y reutilización de la vista al cambiar el zoom.
- Regresiones: `node tests/test-name-and-prewriting.mjs`, `test-engine.mjs`, `test-style-matrix.mjs`, `test-preview-scheduling.mjs` y `test-pwa.mjs`.

### v12 — Rendimiento de la vista previa y práctica

- Paginación ligera y preparación diferida de geometría por hoja.
- Generación de SVG y PDF vectorial en un Web Worker local, con alternativa compatible.
- Vista panorámica con renderizado de páginas próximas al área visible y caché limitada.
- En móvil, la vista previa oculta libera sus recursos; las revisiones antiguas se cancelan.
- Exportación raster y Word página por página; práctica táctil incremental.
- Pruebas de igualdad de SVG y PDF entre motores completo y diferido.

