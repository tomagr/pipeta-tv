#!/usr/bin/env node
// Imports your own photos for the "Family photos" mode.
//
//   npm run photos -- ~/Pictures/family            (any folder; subfolders included)
//   npm run photos -- ~/Pictures/family --size 1000
//
// For every photo it: fixes the rotation, resizes it (800 px by default), re-encodes it as JPEG with
// NO metadata (GPS, camera, dates are removed), skips exact and near duplicates, and saves it in
// app/src/main/assets/photos/ with an anonymous name. Then it adds the new photos to photos/fotos.js
// with an empty sentence for you to write. Running it again only adds what's new.
// The photos folder is in .gitignore: nothing here ever goes to the repo.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const os = require('node:os');

// PIPETA_PHOTOS_OUT is only for trying the script without touching the app's photos.
const OUT = process.env.PIPETA_PHOTOS_OUT || path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'photos');
const EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif', '.tif', '.tiff']);

/** Every image file under `dir`, sorted, skipping hidden files. */
function listImages(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listImages(p));
    else if (EXT.has(path.extname(e.name).toLowerCase())) out.push(p);
  }
  return out.sort();
}

/** Hamming distance between two hex hashes of equal length. */
function hamming(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { d += x & 1; x >>= 1; }
  }
  return d;
}

/** 64-bit difference hash from 9x8 grayscale pixels (row-major): bit = pixel brighter than its right neighbour. */
function dHash(pixels) {
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += pixels[y * 9 + x] > pixels[y * 9 + x + 1] ? '1' : '0';
  return bits.match(/.{4}/g).map((b) => parseInt(b, 2).toString(16)).join('');
}

/** True when `hash` is within `max` bits of any hash already kept (a near duplicate: burst shots, re-exports). */
const isNearDuplicate = (hash, kept, max = 5) => kept.some((k) => hamming(hash, k) <= max);

/** Reads APODOS and FOTOS from an existing fotos.js (empty when there's none). */
function readFotos(text) {
  if (!text) return { APODOS: {}, FOTOS: [] };
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(text + '\n;globalThis.__out = { APODOS: typeof APODOS !== "undefined" ? APODOS : {}, FOTOS: typeof FOTOS !== "undefined" ? FOTOS : [] };', ctx);
  return JSON.parse(JSON.stringify(ctx.__out));
}

/** Existing entries untouched, plus one empty entry per new file. */
function mergeEntries(existing, files) {
  const known = new Set(existing.map((f) => f.archivo));
  return [...existing, ...files.filter((f) => !known.has(f)).map((archivo) => ({ archivo, frase: '' }))];
}

const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** fotos.js source: nicknames, then one photo per line. Photos with an empty sentence are not used by the game. */
function writeFotos({ APODOS, FOTOS }) {
  const nicks = Object.keys(APODOS).length ? APODOS : { ana: ['Ana', 'Anita'], leo: ['Leo', 'Leíto'] };
  const lines = [
    '// Your family photos for the "Family photos" mode. This folder is in .gitignore: it never goes to the repo.',
    '// Write one short, easy sentence per photo; {key} is replaced by one of that person\'s nicknames.',
    '// Photos with an empty sentence are skipped. Add lugar: \'...\' to look-alike photos so they never show up together.',
    '// Generated and updated by: npm run photos -- <folder>   (your sentences are kept)',
    '',
    'const APODOS = {',
    ...Object.entries(nicks).map(([k, v]) => `  ${/^\w+$/.test(k) ? k : q(k)}: [${v.map(q).join(', ')}],`),
    '};',
    '',
    'const FOTOS = [',
    ...FOTOS.map((f) => {
      const extra = Object.entries(f).filter(([k]) => k !== 'archivo' && k !== 'frase').map(([k, v]) => `, ${k}: ${q(v)}`).join('');
      return `  { archivo: ${q(f.archivo)}, frase: ${q(f.frase || '')}${extra} },`;
    }),
    '];',
    '',
  ];
  return lines.join('\n');
}

/** Name that says nothing about the original file: a short hash of its content. */
const anonymousName = (buffer) => 'f-' + crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 10) + '.jpg';

/** HEIC from iPhones: libvips can't always decode it, so on macOS convert with sips first. */
function readSource(file) {
  const ext = path.extname(file).toLowerCase();
  if ((ext === '.heic' || ext === '.heif') && process.platform === 'darwin') {
    const tmp = path.join(os.tmpdir(), `pipeta-${process.pid}-${path.basename(file)}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', file, '--out', tmp], { stdio: 'ignore' });
    const buf = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
    return buf;
  }
  return fs.readFileSync(file);
}

async function main(argv) {
  const args = argv.slice(2);
  const src = args.find((a) => !a.startsWith('--'));
  const sizeAt = args.indexOf('--size');
  const size = sizeAt >= 0 ? Number(args[sizeAt + 1]) : 800;
  if (!src || !fs.existsSync(src) || !fs.statSync(src).isDirectory()) {
    console.error('Usage: npm run photos -- <folder with your photos> [--size 800]');
    process.exit(1);
  }
  const sharp = require('sharp');
  fs.mkdirSync(OUT, { recursive: true });
  const fotosPath = path.join(OUT, 'fotos.js');
  const current = readFotos(fs.existsSync(fotosPath) ? fs.readFileSync(fotosPath, 'utf8') : '');

  // Hashes of the photos already imported, so re-runs skip them and their near duplicates.
  const kept = [];
  for (const f of current.FOTOS) {
    const p = path.join(OUT, f.archivo);
    if (!fs.existsSync(p)) continue;
    const { data } = await sharp(p).grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    kept.push(dHash(data));
  }

  const files = listImages(src);
  const added = [];
  let dupes = 0, failed = 0;
  for (const [i, file] of files.entries()) {
    process.stdout.write(`\r${i + 1}/${files.length}  `);
    try {
      const img = sharp(readSource(file)).rotate(); // apply EXIF orientation, then metadata is dropped on output
      const { data } = await img.clone().grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
      const hash = dHash(data);
      if (isNearDuplicate(hash, kept)) { dupes++; continue; }
      const out = await img.resize(size, size, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      const name = anonymousName(out);
      fs.writeFileSync(path.join(OUT, name), out);
      kept.push(hash);
      added.push(name);
    } catch (e) {
      failed++;
      console.warn(`\nSkipped ${path.basename(file)}: ${e.message}`);
    }
  }
  const FOTOS = mergeEntries(current.FOTOS, added);
  fs.writeFileSync(fotosPath, writeFotos({ APODOS: current.APODOS, FOTOS }));
  const empty = FOTOS.filter((f) => !f.frase).length;
  console.log(`\nAdded ${added.length} photos (${dupes} duplicates skipped${failed ? `, ${failed} unreadable` : ''}).`);
  console.log(`Now edit ${path.relative(process.cwd(), fotosPath)}: set APODOS and write a sentence for ${empty} photo(s), then rebuild and install.`);
  console.log('The game needs at least 3 photos with a sentence.');
}

if (require.main === module) main(process.argv).catch((e) => { console.error(e); process.exit(1); });

module.exports = { listImages, hamming, dHash, isNearDuplicate, readFotos, mergeEntries, writeFotos, anonymousName };
