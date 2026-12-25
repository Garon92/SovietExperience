// Řeč k hráčce: texty se píší v mužském rodě a tady se ohnou („našel jsi“ → „našla jsi“). Komu to hra říká, drží tvar.zena.
let zena = () => false;
export const rodPodle = (f: () => boolean) => void (zena = f);
/** Podstatná jména na -l, ať z velitele není „velitela“. */
const NE = new Set(
  'stůl důl popel kotel generál hotel úhel uhel materiál kanál díl cíl půl anděl ocel sůl kýbl signál metal motýl automobil asfalt mobil obal sál val ideál originál personál terminál žurnál koukol jetel oheň krtek pol gól kil mil kol škol sil dol'.split(
    ' '
  )
);
const L = '\\p{L}',
  konec = `(?!${L}|\\[|\\{)`;
/** přišel → přišla, udělal → udělala */
export const zensky = (s: string) => (/šel$/.test(s) ? s.slice(0, -2) + 'la' : s + 'a');
const slovo = (s: string) => (s.length < 3 || NE.has(s.toLowerCase()) || /tel$/.test(s) ? s : zensky(s));
const PRED = new RegExp(`(?<!${L})(${L}+l)${konec}(?= (?:(?:si|se|už|to|mu|jí|ho|je|tu|tam|mi|jim) ){0,2}(?:jsi|ses|sis|bys)(?!${L}))`, 'gu'),
  PO = new RegExp(`(?<!${L})((?:jsi|ses|sis|bys|abys|kdybys)(?: ${L}+){0,3}? )(${L}+l)${konec}`, 'giu');
export function ohni(t: string): string {
  if (!t || !zena() || !/(?:jsi|ses|sis|bys)/i.test(t)) return t;
  return t.replace(PRED, (_, a) => slovo(a)).replace(PO, (_, a, b) => a + (/^\p{Lu}/u.test(b) ? b : slovo(b)));
}
/** Číslo se slovem ve správném tvaru: 1 kus, 2 kusy, 5 kusů. */
export const mn = (n: number, jeden: string, dva: string, pet: string) => n + ' ' + (n === 1 ? jeden : n > 1 && n < 5 ? dva : pet);
export const ks = (n: number) => mn(n, 'kus', 'kusy', 'kusů');
/** Kolik zbývá: dnes, do zítra, do 5 dní. */
export const doDni = (n: number) => (n <= 0 ? 'dnes' : n === 1 ? 'do zítra' : `do ${n} dní`);
