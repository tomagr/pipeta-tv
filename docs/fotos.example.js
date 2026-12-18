// Example of app/src/main/assets/photos/fotos.js (that folder is in .gitignore).
// `npm run photos -- <folder>` creates it for you; you just fill in the nicknames and the sentences.
// Each {key} is replaced by one of that person's nicknames, picked at random every time.
// Write the sentences in the game's language, short and easy to read.

const APODOS = {
  ana: ['Ana', 'Annie', 'Bug'],
  leo: ['Leo', 'Lion', 'Leon'],
};

const FOTOS = [
  { archivo: 'f-1a2b3c4d5e.jpg', frase: '{ana} has a red bucket' },
  { archivo: 'f-2b3c4d5e6f.jpg', frase: '{leo} blows out the candles' },
  { archivo: 'f-3c4d5e6f7a.jpg', frase: '{ana} hugs {leo}' },
  // "lugar" (place) keeps look-alike photos from showing up together as options.
  { archivo: 'f-4d5e6f7a8b.jpg', frase: '{leo} is upside down', lugar: 'museum' },
  { archivo: 'f-5e6f7a8b9c.jpg', frase: '{leo} jumps', lugar: 'museum' },
  // Photos with an empty sentence are skipped until you write one.
  { archivo: 'f-6f7a8b9c0d.jpg', frase: '' },
];
