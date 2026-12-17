/* Trazo — Plantillas educativas listas para usar (ES / EN) */
(function (root) {
  const TEMPLATES = [
    {
      id: 'name',
      labelEs: 'Mi nombre',
      labelEn: 'My name',
      textEs: 'María',
      textEn: 'Maria',
      titleEs: 'Aprendo a escribir mi nombre',
      titleEn: 'Learning to write my name',
      pattern: 'decomposition',
      level: 'iniciacion',
      style: 'molde',
      decorTheme: 'stars'
    },
    {
      id: 'fullname',
      labelEs: 'Nombre y apellidos',
      labelEn: 'Full name',
      textEs: 'María Fernanda López',
      textEn: 'Maria Fernanda Lopez',
      titleEs: 'Mi nombre completo',
      titleEn: 'My full name',
      pattern: 'vertical',
      level: 'principiante',
      style: 'molde',
      decorTheme: 'nature'
    },
    {
      id: 'abc-upper',
      labelEs: 'Abecedario MAYÚSCULAS',
      labelEn: 'Alphabet UPPERCASE',
      textEs: 'A B C D E F G H I J K L M N Ñ O P Q R S T U V W X Y Z',
      textEn: 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z',
      titleEs: 'Abecedario en mayúsculas',
      titleEn: 'Uppercase alphabet',
      pattern: 'auto',
      level: 'principiante',
      style: 'molde',
      decorTheme: 'stars'
    },
    {
      id: 'abc-lower',
      labelEs: 'Abecedario minúsculas',
      labelEn: 'Alphabet lowercase',
      textEs: 'a b c d e f g h i j k l m n ñ o p q r s t u v w x y z',
      textEn: 'a b c d e f g h i j k l m n o p q r s t u v w x y z',
      titleEs: 'Abecedario en minúsculas',
      titleEn: 'Lowercase alphabet',
      pattern: 'auto',
      level: 'principiante',
      style: 'redondeada',
      decorTheme: 'animals'
    },
    {
      id: 'abc-mixed',
      labelEs: 'Abecedario combinado',
      labelEn: 'Combined alphabet',
      textEs: 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Ññ Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz',
      textEn: 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz',
      titleEs: 'Mayúsculas y minúsculas',
      titleEn: 'Uppercase and lowercase',
      pattern: 'grid',
      level: 'principiante',
      style: 'molde',
      decorTheme: 'shapes'
    },
    {
      id: 'vowels',
      labelEs: 'Vocales',
      labelEn: 'Vowels',
      textEs: 'A E I O U\na e i o u\ná é í ó ú',
      textEn: 'A E I O U\na e i o u',
      titleEs: 'Las vocales',
      titleEn: 'The vowels',
      pattern: 'imitation',
      level: 'iniciacion',
      style: 'redondeada',
      decorTheme: 'rainbow'
    },
    {
      id: 'syllables',
      labelEs: 'Sílabas (ma, me, mi...)',
      labelEn: 'Syllables',
      textEs: 'ma me mi mo mu\npa pe pi po pu\nsa se si so su\nla le li lo lu',
      textEn: 'ma me mi mo mu\npa pe pi po pu\nsa se si so su',
      titleEs: 'Practicamos sílabas',
      titleEn: 'Syllable practice',
      pattern: 'auto',
      level: 'principiante',
      style: 'molde',
      decorTheme: 'ocean'
    },
    {
      id: 'digits',
      labelEs: 'Números del 0 al 9',
      labelEn: 'Numbers 0 to 9',
      textEs: '0 1 2 3 4 5 6 7 8 9',
      textEn: '0 1 2 3 4 5 6 7 8 9',
      titleEs: 'Números del 0 al 9',
      titleEn: 'Numbers 0 to 9',
      pattern: 'imitation',
      level: 'iniciacion',
      style: 'molde',
      decorTheme: 'dino'
    },
    {
      id: 'numbers-100',
      labelEs: 'Números del 1 al 100',
      labelEn: 'Numbers 1 to 100',
      textEs: Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 10 }, (_, c) => r * 10 + c + 1).join(' ')
      ).join('\n'),
      textEn: Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 10 }, (_, c) => r * 10 + c + 1).join(' ')
      ).join('\n'),
      titleEs: 'Los números del 1 al 100',
      titleEn: 'Numbers from 1 to 100',
      pattern: 'auto',
      level: 'intermedio',
      style: 'molde',
      decorTheme: 'shapes'
    },
    {
      id: 'simple-words',
      labelEs: 'Palabras sencillas',
      labelEn: 'Simple words',
      textEs: 'sol luna casa mamá papá flor árbol niño',
      textEn: 'sun moon home mom dad flower tree star',
      titleEs: 'Mis primeras palabras',
      titleEn: 'My first words',
      pattern: 'vertical',
      level: 'principiante',
      style: 'molde',
      decorTheme: 'nature'
    },
    {
      id: 'animals',
      labelEs: 'Animales',
      labelEn: 'Animals',
      textEs: 'gato perro pato león oso rana pez',
      textEn: 'cat dog duck lion bear frog fish',
      titleEs: 'Nombres de animales',
      titleEn: 'Animal names',
      pattern: 'imitation',
      level: 'principiante',
      style: 'redondeada',
      decorTheme: 'animals'
    },
    {
      id: 'days',
      labelEs: 'Días de la semana',
      labelEn: 'Days of the week',
      textEs: 'lunes martes miércoles jueves viernes sábado domingo',
      textEn: 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday',
      titleEs: 'Los días de la semana',
      titleEn: 'Days of the week',
      pattern: 'vertical',
      level: 'intermedio',
      style: 'manuscrita',
      decorTheme: 'rainbow'
    },
    {
      id: 'months',
      labelEs: 'Meses del año',
      labelEn: 'Months of the year',
      textEs: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
      textEn: 'January February March April May June July August September October November December',
      titleEs: 'Los meses del año',
      titleEn: 'Months of the year',
      pattern: 'vertical',
      level: 'intermedio',
      style: 'molde',
      decorTheme: 'nature'
    },
    {
      id: 'sentences',
      labelEs: 'Oraciones cortas',
      labelEn: 'Short sentences',
      textEs: 'Mi mamá me quiere.\nEl gato duerme en la casa.\n¡Qué bonito día hace hoy!\n¿Cómo te llamas tú?',
      textEn: 'The sun is bright.\nMy cat loves to nap.\nWhat a lovely day!\nHow are you today?',
      titleEs: 'Lectura y escritura',
      titleEn: 'Reading and writing',
      pattern: 'independent',
      level: 'intermedio',
      style: 'manuscrita',
      decorTheme: 'stars'
    },
    {
      id: 'cursive',
      labelEs: 'Escritura cursiva',
      labelEn: 'Cursive writing',
      textEs: 'sol luna mamá agua cielo flor',
      textEn: 'sun moon water sky flower smile',
      titleEs: 'Práctica de letra cursiva',
      titleEn: 'Cursive writing practice',
      pattern: 'autonomy',
      level: 'intermedio',
      style: 'cursiva-ligada',
      decorTheme: 'nature'
    },
    {
      id: 'signature',
      labelEs: 'Mi primera firma',
      labelEn: 'My first signature',
      textEs: 'Sofía Hernández',
      textEn: 'Sofia Hernandez',
      titleEs: 'Practico mi firma',
      titleEn: 'Practicing my signature',
      pattern: 'autonomy',
      level: 'avanzado',
      style: 'cursiva-ligada',
      decorTheme: 'stars'
    },
    {
      id: 'prewriting',
      labelEs: 'Preescritura',
      labelEn: 'Pre-writing',
      textEs: '',
      textEn: '',
      titleEs: 'Ejercicios de motricidad fina',
      titleEn: 'Fine motor pre-writing',
      pattern: 'auto',
      level: 'iniciacion',
      style: 'molde',
      decorTheme: 'dino',
      includePrewriting: true,
      prewritingType: 'mixed',
      prewritingRows: 6
    }
  ];

  root.Trazo = root.Trazo || {};
  root.Trazo.Templates = TEMPLATES;
  if (typeof module !== 'undefined' && module.exports) module.exports = { TEMPLATES };
})(typeof window !== 'undefined' ? window : globalThis);
