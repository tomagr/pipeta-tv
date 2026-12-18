// Game words and phrases in every language. Each row is: picture, then es, en, pt, fr, de, it.
// The picture is the answer, so it must be unique and unambiguous; words are short and easy to sound out.
const CONTENT_LANGS = ['es', 'en', 'pt', 'fr', 'de', 'it'];

const WORD_BANK = [
  ['🐱', 'gato', 'cat', 'gato', 'chat', 'Katze', 'gatto'],
  ['🐶', 'perro', 'dog', 'cão', 'chien', 'Hund', 'cane'],
  ['🦆', 'pato', 'duck', 'pato', 'canard', 'Ente', 'anatra'],
  ['🐻', 'oso', 'bear', 'urso', 'ours', 'Bär', 'orso'],
  ['🐮', 'vaca', 'cow', 'vaca', 'vache', 'Kuh', 'mucca'],
  ['🐵', 'mono', 'monkey', 'macaco', 'singe', 'Affe', 'scimmia'],
  ['🐸', 'rana', 'frog', 'sapo', 'grenouille', 'Frosch', 'rana'],
  ['🦭', 'foca', 'seal', 'foca', 'phoque', 'Robbe', 'foca'],
  ['🐟', 'pez', 'fish', 'peixe', 'poisson', 'Fisch', 'pesce'],
  ['🦜', 'loro', 'parrot', 'papagaio', 'perroquet', 'Papagei', 'pappagallo'],
  ['🐂', 'toro', 'bull', 'touro', 'taureau', 'Stier', 'toro'],
  ['🏠', 'casa', 'house', 'casa', 'maison', 'Haus', 'casa'],
  ['🌙', 'luna', 'moon', 'lua', 'lune', 'Mond', 'luna'],
  ['☀️', 'sol', 'sun', 'sol', 'soleil', 'Sonne', 'sole'],
  ['✋', 'mano', 'hand', 'mão', 'main', 'Hand', 'mano'],
  ['🦶', 'pie', 'foot', 'pé', 'pied', 'Fuß', 'piede'],
  ['🍞', 'pan', 'bread', 'pão', 'pain', 'Brot', 'pane'],
  ['🍇', 'uva', 'grapes', 'uva', 'raisin', 'Traube', 'uva'],
  ['🍐', 'pera', 'pear', 'pera', 'poire', 'Birne', 'pera'],
  ['☕', 'taza', 'cup', 'xícara', 'tasse', 'Tasse', 'tazza'],
  ['👢', 'bota', 'boot', 'bota', 'botte', 'Stiefel', 'stivale'],
  ['🛏️', 'cama', 'bed', 'cama', 'lit', 'Bett', 'letto'],
  ['🏍️', 'moto', 'motorbike', 'moto', 'moto', 'Motorrad', 'moto'],
  ['🚗', 'auto', 'car', 'carro', 'voiture', 'Auto', 'auto'],
  ['🚂', 'tren', 'train', 'trem', 'train', 'Zug', 'treno'],
  ['☁️', 'nube', 'cloud', 'nuvem', 'nuage', 'Wolke', 'nuvola'],
  ['🌸', 'flor', 'flower', 'flor', 'fleur', 'Blume', 'fiore'],
  ['🎲', 'dado', 'dice', 'dado', 'dé', 'Würfel', 'dado'],
  ['👦', 'nene', 'boy', 'menino', 'garçon', 'Junge', 'bimbo'],
  ['👧', 'nena', 'girl', 'menina', 'fille', 'Mädchen', 'bimba'],
  ['⚽', 'pelota', 'ball', 'bola', 'balle', 'Ball', 'palla'],
  ['🍅', 'tomate', 'tomato', 'tomate', 'tomate', 'Tomate', 'pomodoro'],
  ['🥔', 'papa', 'potato', 'batata', 'patate', 'Kartoffel', 'patata'],
  ['🧀', 'queso', 'cheese', 'queijo', 'fromage', 'Käse', 'formaggio'],
  ['🎂', 'torta', 'cake', 'bolo', 'gâteau', 'Kuchen', 'torta'],
  ['🎈', 'globo', 'balloon', 'balão', 'ballon', 'Ballon', 'palloncino'],
  ['📖', 'libro', 'book', 'livro', 'livre', 'Buch', 'libro'],
  ['🔍', 'lupa', 'magnifier', 'lupa', 'loupe', 'Lupe', 'lente'],
  ['🕯️', 'vela', 'candle', 'vela', 'bougie', 'Kerze', 'candela'],
  ['🌹', 'rosa', 'rose', 'rosa', 'rose', 'Rose', 'rosa'],
  ['👁️', 'ojo', 'eye', 'olho', 'œil', 'Auge', 'occhio'],
  ['👄', 'boca', 'mouth', 'boca', 'bouche', 'Mund', 'bocca'],
  ['🔑', 'llave', 'key', 'chave', 'clé', 'Schlüssel', 'chiave'],
  ['🪑', 'silla', 'chair', 'cadeira', 'chaise', 'Stuhl', 'sedia'],
  ['🍲', 'sopa', 'soup', 'sopa', 'soupe', 'Suppe', 'zuppa'],
  ['🌲', 'pino', 'tree', 'pinheiro', 'sapin', 'Tanne', 'pino'],
  ['⛵', 'bote', 'boat', 'barco', 'bateau', 'Boot', 'barca'],
  ['☝️', 'dedo', 'finger', 'dedo', 'doigt', 'Finger', 'dito'],
  ['👃', 'nariz', 'nose', 'nariz', 'nez', 'Nase', 'naso'],
  ['🥛', 'leche', 'milk', 'leite', 'lait', 'Milch', 'latte'],
];

// Short phrases are built as subject + action, so every phrase has a two-picture
// answer and the wrong options differ in exactly one of the two parts.
const SUBJECT_BANK = [
  ['🐱', 'el gato', 'the cat', 'o gato', 'le chat', 'die Katze', 'il gatto'],
  ['🐶', 'el perro', 'the dog', 'o cão', 'le chien', 'der Hund', 'il cane'],
  ['🐻', 'el oso', 'the bear', 'o urso', 'l’ours', 'der Bär', 'l’orso'],
  ['🐮', 'la vaca', 'the cow', 'a vaca', 'la vache', 'die Kuh', 'la mucca'],
  ['🐵', 'el mono', 'the monkey', 'o macaco', 'le singe', 'der Affe', 'la scimmia'],
  ['🐸', 'la rana', 'the frog', 'o sapo', 'la grenouille', 'der Frosch', 'la rana'],
  ['🦆', 'el pato', 'the duck', 'o pato', 'le canard', 'die Ente', 'l’anatra'],
  ['👦', 'el nene', 'the boy', 'o menino', 'le garçon', 'der Junge', 'il bambino'],
  ['👧', 'la nena', 'the girl', 'a menina', 'la fille', 'das Mädchen', 'la bambina'],
  ['🐭', 'el ratón', 'the mouse', 'o rato', 'la souris', 'die Maus', 'il topo'],
  ['🦁', 'el león', 'the lion', 'o leão', 'le lion', 'der Löwe', 'il leone'],
  ['🐟', 'el pez', 'the fish', 'o peixe', 'le poisson', 'der Fisch', 'il pesce'],
];

const ACTION_BANK = [
  ['🍞', 'come pan', 'eats bread', 'come pão', 'mange du pain', 'isst Brot', 'mangia il pane'],
  ['🍐', 'come una pera', 'eats a pear', 'come uma pera', 'mange une poire', 'isst eine Birne', 'mangia una pera'],
  ['🥛', 'toma leche', 'drinks milk', 'bebe leite', 'boit du lait', 'trinkt Milch', 'beve il latte'],
  ['🌙', 'mira la luna', 'looks at the moon', 'olha a lua', 'regarde la lune', 'sieht den Mond', 'guarda la luna'],
  ['⚽', 'tiene una pelota', 'has a ball', 'tem uma bola', 'a une balle', 'hat einen Ball', 'ha una palla'],
  ['📖', 'lee un libro', 'reads a book', 'lê um livro', 'lit un livre', 'liest ein Buch', 'legge un libro'],
  ['🎈', 'tiene un globo', 'has a balloon', 'tem um balão', 'a un ballon', 'hat einen Luftballon', 'ha un palloncino'],
  ['🍌', 'come una banana', 'eats a banana', 'come uma banana', 'mange une banane', 'isst eine Banane', 'mangia una banana'],
  ['🚗', 'va en auto', 'goes by car', 'vai de carro', 'va en voiture', 'fährt Auto', 'va in macchina'],
  ['😴', 'duerme', 'sleeps', 'dorme', 'dort', 'schläft', 'dorme'],
  ['🎂', 'come torta', 'eats cake', 'come bolo', 'mange du gâteau', 'isst Kuchen', 'mangia la torta'],
  ['🌸', 'tiene una flor', 'has a flower', 'tem uma flor', 'a une fleur', 'hat eine Blume', 'ha un fiore'],
  ['🚂', 'va en tren', 'goes by train', 'vai de trem', 'va en train', 'fährt Zug', 'va in treno'],
  ['🧀', 'come queso', 'eats cheese', 'come queijo', 'mange du fromage', 'isst Käse', 'mangia il formaggio'],
  ['🥶', 'tiene frío', 'is cold', 'está com frio', 'a froid', 'friert', 'ha freddo'],
  ['🏠', 'está en la casa', 'is at home', 'está em casa', 'est à la maison', 'ist zu Hause', 'è a casa'],
  ['🍇', 'come una uva', 'eats grapes', 'come uva', 'mange du raisin', 'isst Trauben', 'mangia l’uva'],
  ['🍲', 'toma sopa', 'eats soup', 'toma sopa', 'mange de la soupe', 'isst Suppe', 'mangia la zuppa'],
];

const CHEERS = {
  es: { praise: ['¡Muy bien!', '¡Genial!', '¡Bravo!', '¡Excelente!', '¡Lo lograste!', '¡Qué bien que leés!'], oops: ['¡Casi! Vamos con otra.', '¡Uy! Probemos otra.', 'No pasa nada, ¡otra!'] },
  en: { praise: ['Well done!', 'Great!', 'Bravo!', 'Excellent!', 'You did it!', 'Great reading!'], oops: ['Almost! Let’s try another.', 'Oops! Another one.', 'That’s OK, another one!'] },
  pt: { praise: ['Muito bem!', 'Incrível!', 'Bravo!', 'Excelente!', 'Você conseguiu!', 'Que bem que você lê!'], oops: ['Quase! Vamos para outra.', 'Ops! Vamos tentar outra.', 'Tudo bem, outra!'] },
  fr: { praise: ['Très bien !', 'Génial !', 'Bravo !', 'Excellent !', 'Tu as réussi !', 'Tu lis super bien !'], oops: ['Presque ! On en fait une autre.', 'Oups ! Essayons une autre.', 'Pas grave, une autre !'] },
  de: { praise: ['Sehr gut!', 'Super!', 'Bravo!', 'Toll!', 'Geschafft!', 'Du liest prima!'], oops: ['Fast! Noch eine.', 'Hoppla! Versuchen wir eine andere.', 'Macht nichts, noch eine!'] },
  it: { praise: ['Molto bene!', 'Fantastico!', 'Bravo!', 'Eccellente!', 'Ce l’hai fatta!', 'Che bravo a leggere!'], oops: ['Quasi! Facciamone un’altra.', 'Ops! Proviamo un’altra.', 'Non fa niente, un’altra!'] },
};

let WORDS, SUBJECTS, ACTIONS, PRAISE, OOPS;
/** Switch the game words to a language (unknown languages fall back to Spanish). */
function setContentLang(lang) {
  const col = Math.max(0, CONTENT_LANGS.indexOf(lang)) + 1;
  const code = CONTENT_LANGS[col - 1];
  WORDS = WORD_BANK.map((r) => ({ w: r[col], e: r[0] }));
  SUBJECTS = SUBJECT_BANK.map((r) => [r[col], r[0]]);
  ACTIONS = ACTION_BANK.map((r) => [r[col], r[0]]);
  PRAISE = CHEERS[code].praise;
  OOPS = CHEERS[code].oops;
}
setContentLang('es');

/** Words short enough to spell with letter tiles on one row (up to 6 letters); all words if too few are left. */
function spellingWords() {
  const short = WORDS.filter((x) => [...x.w].length <= 6);
  return short.length >= 10 ? short : WORDS;
}

function makePhrase() {
  const [st, se] = pick(SUBJECTS);
  const [at, ae] = pick(ACTIONS);
  const otherS = pick(SUBJECTS.filter(([, e]) => e !== se));
  const otherA = pick(ACTIONS.filter(([, e]) => e !== ae));
  const otherA2 = pick(ACTIONS.filter(([, e]) => e !== ae && e !== otherA[1]));
  return {
    text: `${st} ${at}`,
    ok: se + ae,
    wrong: [otherS[1] + ae, pick([se + otherA[1], otherS[1] + otherA2[1]])],
  };
}

function makeWordChoice() {
  const w = pick(WORDS);
  const others = shuffle(WORDS.filter((x) => x.e !== w.e)).slice(0, 2);
  return { text: w.w, ok: w.e, wrong: others.map((x) => x.e) };
}
