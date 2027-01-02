// Okna si nesmějí přebíjet vzhled: třída s pravidlem bez předka patří jen svému oknu, nebo do společného css.ts.
// node tools/test/tridy.mjs
import fs from 'node:fs';
import path from 'node:path';
const K = path.resolve(import.meta.dirname, '../../src'),
  SDILENE = {
    // okno ji schválně půjčuje jinému: třída → soubory, kde smí být v HTML
    cht: ['mapa.ts'],
    zsp: ['linka.ts', 'retez.ts'],
    rdk: ['prerozdel.ts'],
    chc: ['chteji.ts'],
    zak: ['dluznik.ts'],
    pvm: ['trh.ts'],
    pvo: ['trh.ts'],
    obos: ['vchod.ts'],
    obp2: ['obyvatele.ts'],
    sil: ['obyvatele.ts'],
    cid: ['prehled.ts', 'stroj.ts'],
    zr: ['prehled.ts', 'stroj.ts'],
    rz: ['druh.ts'],
    odkb: ['stroj.ts'],
    zdo: ['tuning.ts'],
    vkf: ['naklad.ts'],
    nkmr: ['naklad.ts', 'vlak.ts'],
    mtv: ['omeste.ts']
  },
  T = {};
for (const d of ['ui', 'map', 'game'])
  for (const f of fs.readdirSync(path.join(K, d)))
    if (f.endsWith('.ts') && !f.includes('icons')) T[f + (d === 'ui' ? '' : ' (' + d + ')')] = fs.readFileSync(path.join(K, d, f), 'utf8');
const volne = {}, // třída → soubory s pravidlem bez předka
  html = {}; // třída → soubory, kde je v HTML
for (const [f, t] of Object.entries(T)) {
  for (let i = 0, j; (j = t.indexOf('{', i)) >= 0; i = j + 1) {
    const a = Math.max(...['}', '`', '{', ';'].map(z => t.lastIndexOf(z, j - 1))) + 1,
      s = t.slice(a, j).trim();
    if (!s || s.length > 300 || !/^[.#\w:>+~\-[\]="'()*, \n]+$/.test(s)) continue;
    for (const q of s.split(',')) {
      const m = /^\.([a-zA-Z][\w-]*)(?=$|[ >+~:])/.exec(q.trim());
      if (m) (volne[m[1]] ||= new Set()).add(f);
    }
  }
  for (const m of t.matchAll(/class="([^"<>]{1,200})/g))
    for (const w of m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) if (/^[a-zA-Z][\w-]*$/.test(w)) (html[w] ||= new Set()).add(f);
}
let zle = 0;
for (const [k, F] of Object.entries(volne)) {
  // stejné jméno ve dvou oknech: obě si ho kreslí po svém a vyhraje to, které se načte později
  const dva = [...F].filter(f => f !== 'css.ts' && f !== 'ui.ts' && html[k]?.has(f));
  if (dva.length > 1) {
    zle++;
    console.log(`třída .${k}: stejné jméno mají ${dva.join(' a ')}`);
  }
  // css.ts je společný a ui.ts kreslí obrázky věcí pro všechna okna
  if (F.has('css.ts') || F.has('ui.ts')) continue;
  for (const f of html[k] || [])
    if (!F.has(f) && !SDILENE[k]?.includes(f.split(' ')[0])) {
      zle++;
      console.log(`třída .${k}: vzhled jí dává ${[...F].join(', ')} a přebíjí ho i v ${f}`);
    }
}
// společná třída, která prvek vytrhne z místa (position: absolute), nesmí být v jiném okně jen přívlastkem: karta by se rozjela přes celé okno
const PLAVE = {};
for (const f of ['css.ts', 'ui.ts'])
  for (const m of T[f].matchAll(/(?:^|[}`\n,])\s*\.([a-zA-Z][\w-]*)\s*\{([^{}`]*)\}/g))
    if (/position:\s*(absolute|fixed)/.test(m[2])) PLAVE[m[1]] = f;
for (const [f, t] of Object.entries(T)) {
  if (f === 'css.ts' || f === 'ui.ts') continue;
  for (const m of t.matchAll(/\.([a-zA-Z][\w-]*)\.([a-zA-Z][\w-]*)(?=[^`'"{}]{0,60}\{([^{}]*)\})/g))
    for (const [k, jiny] of [
      [m[1], m[2]],
      [m[2], m[1]]
    ])
      if (PLAVE[k] && !PLAVE[jiny] && html[jiny]?.has(f) && !volne[k]?.has(f) && !/position:/.test(m[3])) {
        zle++;
        console.log(`třída .${jiny}.${k} (${f}): .${k} má v ${PLAVE[k]} position absolute a vytrhne ji z místa`);
      }
}
console.log(`třídy: ${Object.keys(volne).length} vlastních, kolizí ${zle}`);
process.exit(zle ? 1 : 0);
