// Vlastní krám: každá příhoda u pultu jde dohrát každou volbou, zboží nejde do minusu a rozumná cena vydělá víc než lichva i rozdávání.
import '../../src/game/mesto';
import { S, setS, newSave, mk, dayN } from '../../src/core/state';
import { rng, R } from '../../src/core/rng';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { IC } from '../../src/ui/icons.gen';
import { JMENA_K, KAT_K, KRAMY, LIDE_K } from '../../src/data/kram';
import { PROPS } from '../../src/world/props';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pult';
let zle = 0;
const chyba = (t: string) => (zle++, console.log('CHYBA ' + t)),
  vypis = process.argv.includes('vypis');
const mesto = (id: string, seed: number, lidi: number): any => ({
  ...{ id, seed, danger: 2, biome: 'tajga', kraj: MESTO[id].kraj, base: { b: 0, sec: 0, floor: 0, flat: 0 }, own: ['b0'], houses: {}, doors: {} },
  ...{ boxes: {}, dead: {}, seen: '', stations: { kamna: 1 }, puts: {}, crew: [], day: 20, trail: [], tips: [], news: [], raid: 0, met: {}, lidi }
});
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, c: null };
const ZBOZI: [string, number][] = [
  ...([
    ['chleb', 20],
    ['tusonka', 24],
    ['brambory', 24],
    ['cokolada', 6],
    ['caj', 20],
    ['vodka', 12],
    ['obvaz', 20],
    ['cigarety', 24],
    ['mydlo', 12],
    ['svicka', 20]
  ] as [string, number][]),
  ...([
    ['valenky', 1],
    ['usanka', 1],
    ['kniha', 8],
    ['baterie', 12],
    ['uhli', 20],
    ['drevo', 24]
  ] as [string, number][])
];
function svet(l: 1 | 2 | 3, lidi: number, cena = 1) {
  setS({ cities: {}, city: 'vorkuta', seed: 5, zna: [], stats: {}, moc: undefined } as any);
  setS(
    newSave(
      { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
      5,
      'vorkuta',
      mesto('vorkuta', 5, lidi)
    )
  );
  S.t = 1440 * 6 + 480;
  S.lvl = 12;
  S.rub = 400;
  G.c = S.cities.vorkuta;
  S.kram = {
    m: 'vorkuta',
    p: [0, 0, 0],
    l,
    jm: 'ЗАРЯ',
    b: 0,
    Z: [],
    c: {},
    d: {},
    t: S.t,
    pov: 50,
    D: [],
    dn: [0, 0, 0, 0],
    den: dayN(),
    ch: {},
    pr: {},
    ob: [],
    dl: []
  };
  for (const [c] of KAT_K) S.kram.c[c] = cena;
  return S.kram;
}
const napln = (k: K.Kram) => {
  for (const [i, n] of ZBOZI) {
    if (!ITEMS[i]) return chyba('zkouška: věc ' + i);
    const s = mk(i, n);
    if (K.vejdeK(k, s) && !k.Z.some(q => q.i === i && q.n > n / 2)) k.Z.push(s);
  }
};
// data
for (const d of KRAMY) {
  if (!(PROPS as any)[d.k]) chyba('model ' + d.k);
  for (const [i] of d.cena) if (!ITEMS[i]) chyba(`${d.cs}: věc ${i}`);
}
if (new Set(JMENA_K.map(j => j[0])).size !== JMENA_K.length) chyba('jména se opakují');
for (const [, , i] of KAT_K) if (!(IC as any)[i]) chyba('ikona ' + i);
// každá příhoda u pultu, každá volba
const pocet: Record<string, number> = {};
let vety = 0;
for (let i = 0; i < 1500; i++) {
  if (i % 60 === 0) napln(svet((((i / 60) % 3) + 1) as any, 40));
  const k = S.kram!;
  if (k.Z.length < 5) napln(k);
  k.pov = R.int(5, 95);
  S.rub = R.ch(0.2) ? 0 : 900;
  if (R.ch(0.3)) S.t += 1440;
  const h = P.dalsi(G);
  pocet[h.typ] = (pocet[h.typ] || 0) + 1;
  if (!h.volby.some(v => !P.neV(k, v))) chyba(`${h.typ}: není z čeho vybrat`);
  if (/\{|\}|undefined|NaN/.test(h.rec)) chyba(`${h.typ}: ${h.rec}`);
  for (const v of h.volby) {
    if (!(IC as any)[v.ic]) chyba(`${h.typ}: ikona ${v.ic}`);
    if (/\{|\}|undefined|NaN/.test(v.cs + (v.v || '') + (v.t || ''))) chyba(`${h.typ}: ${v.cs} ${v.v}`);
  }
  if (vypis && vety++ < 70) console.log(`${h.typ.padEnd(9)} ${h.rec}  [${h.volby.map(v => v.cs + (v.v ? ' ' + v.v : '')).join(' / ')}]`);
  const L = h.volby.filter(v => !P.neV(k, v)),
    r = L[i % L.length].f();
  if (!r.t || /\{|\}|undefined|NaN/.test(r.t)) chyba(`${h.typ}: odpověď ${r.t}`);
  if (vypis && vety < 70) console.log('          → ' + r.t);
  if (k.Z.some(s => s.n <= 0)) chyba(`${h.typ}: zboží v minusu`);
  if (!(S.rub >= 0) || !(k.pov >= 0 && k.pov <= 100)) chyba(`${h.typ}: peníze ${S.rub}, pověst ${k.pov}`);
}
console.log('příhody:', JSON.stringify(pocet));
// fronta tří lidí: než na člověka přijde řada, prodá se věc pod rukou i dojdou peníze. Nic se nesmí prodat dvakrát ani z cizího
{
  const kusu = (k: K.Kram) => k.Z.reduce((a, s) => a + s.n, 0);
  let odesli = 0,
    zmizelo = 0,
    zdrazilo = 0;
  for (let i = 0; i < 700; i++) {
    const k = svet(((i % 3) + 1) as any, 30);
    // málo kusů, ať se o ně lidé doopravdy přetahují
    for (const s of ['chleb', 'tusonka', 'prkna', 'caj', 'kniha', 'usanka']) k.Z.push(mk(s, ITEMS[s].slot ? 1 : R.int(1, 3)));
    k.pov = 60;
    S.rub = R.pick([0, 40, 400]);
    let F = [P.dalsi(G), P.dalsi(G), P.dalsi(G)];
    while (F.length) {
      const h = F.shift()!,
        bylo = h.volby.length;
      if (!P.plati(k, h)) {
        odesli++;
        continue;
      }
      if (h.volby.length < bylo) zmizelo++;
      const v = R.pick(h.volby),
        r0 = S.rub,
        k0 = kusu(k),
        n0 = k.dn[1];
      // peníze se mezi vykreslením a kliknutím klidně změní oběma směry
      if (v.kc && R.ch(0.5)) S.rub = R.ch(0.5) ? 0 : v.kc + 1;
      const r1 = S.rub;
      if (P.neV(k, v)) {
        if (v.kc && r1 >= v.kc) chyba(`${h.typ}: na „${v.cs}“ peníze jsou, a přesto nejde`);
        zdrazilo++;
        S.rub = r0;
        continue;
      }
      const r = v.f(),
        ubylo = k0 - kusu(k),
        ma = r.dal ? (v.cs.startsWith('Nabídnout i') && r.t.startsWith('No dobře') ? r.dal.n + 1 : r.dal.n) : v.cs === 'Nalít na zahřátí' ? 1 : 0;
      if (ubylo !== ma) chyba(`${h.typ} / ${v.cs}: z regálu ubylo ${ubylo}, odnesl ${ma}`);
      if (S.rub < 0) chyba(`${h.typ} / ${v.cs}: peníze ${S.rub}`);
      if (Math.abs(S.rub - r1 - (r.rub || 0)) > 0.01) chyba(`${h.typ} / ${v.cs}: řekne ${r.rub}, přibylo ${S.rub - r1}`);
      if (k.dn[1] - n0 > 1) chyba(`${h.typ} / ${v.cs}: jeden člověk za ${k.dn[1] - n0}`);
      if (new Set(k.Z).size !== k.Z.length || k.Z.some(s => s.n <= 0)) chyba(`${h.typ} / ${v.cs}: rozbitý regál`);
    }
  }
  console.log(`fronta: ${odesli}× odešel, komu věc došla, ${zmizelo}× zmizela nabídka navíc, ${zdrazilo}× bylo pozdě na peníze`);
  if (!odesli || !zmizelo || !zdrazilo) chyba('fronta: zkouška nic nezkusila');
}
for (const t in P.PRIBEHY) if (t !== 'nemas' && t !== 'kup' && !pocet[t]) chyba('nikdy nepřišlo: ' + t);
// ekonomika bez hráče: 20 dní podle ceny a velikosti
for (const [l, lidi] of [
  [1, 5],
  [2, 24],
  [3, 80]
] as [1 | 2 | 3, number][]) {
  const V: [number, number, number][] = [];
  for (const cena of [0.7, 0.9, 1, 1.15, 1.3, 1.6, 2.2]) {
    let T = 0,
      zb = 0,
      pov = 0;
    for (const s of [1, 2, 3]) {
      const k = svet(l, lidi, cena);
      S.seed = s * 71;
      G.c.crew = [{ id: 'q', name: 'Q', por: '', job: 'prodava', lvl: 3, f: false, mood: 1, ver: 60, dov: { obc: 30 } }];
      const r0 = S.rub;
      for (let d = 0; d < 20; d++) {
        napln(k);
        S.t += 1440;
        K.denKram([]);
      }
      T += (S.rub - r0) / 60;
      for (const i in k.pr) zb += (k.pr[i] * ITEMS[i].val) / 60;
      pov += k.pov / 3;
    }
    V.push([cena, T, T - zb * 0.55]);
    if (vypis)
      console.log(`  ${KRAMY[l - 1].cs} ×${cena}: ${Math.round(T)} ₽/den, čistého asi ${Math.round(T - zb * 0.55)}, pověst ${Math.round(pov)}`);
  }
  const nej = V.reduce((a, b) => (b[2] > a[2] ? b : a));
  console.log(`${KRAMY[l - 1].cs}: nejvíc vynese ×${nej[0]} (${Math.round(nej[1])} ₽ denně)`);
  if (nej[0] < 0.9 || nej[0] > 1.6) chyba(`${KRAMY[l - 1].cs}: nejvýhodnější cena je ×${nej[0]}`);
}
// v Oděvech visí i džíny a kupují se; ostatní cennosti tam nikdo nehledá. Ve smíšeném zboží a ve Starožitnostech zůstaly cenností
{
  const k = svet(2, 70);
  const prodano = (obor: string | undefined, i: string) => {
    let n = 0;
    k.obor = obor;
    for (let s = 0; s < 400; s++) {
      const r = rng(s * 7 + 1);
      k.Z = [mk(i, 5)];
      const v = K.vyber(k, K.prani(k, r), r);
      if (typeof v !== 'string') n++;
    }
    return n;
  };
  const O = { odev: prodano('odev', 'dziny'), starina: prodano('starina', 'dziny'), smes: prodano(undefined, 'dziny') };
  if (O.odev < 40) chyba(`v Oděvech se džíny neprodávají (${O.odev} ze 400)`);
  if (O.starina < 40 || !O.smes) chyba(`džíny se neprodávají jinde: ${JSON.stringify(O)}`);
  if (prodano('odev', 'vonavka')) chyba('v Oděvech se prodává voňavka');
  k.obor = 'odev';
  if (!K.doOboru(k, 'dziny') || K.doOboru(k, 'vonavka')) chyba('do oboru Oděvy patří něco jiného');
  k.Z = [mk('dziny', 20)];
  if (K.regaly(k).some(x => x && x !== 'odev')) chyba('džíny v Oděvech leží na cizím regálu');
  k.obor = undefined;
  if (K.regaly(k).some(x => x && x !== 'cennost')) chyba('džíny ve smíšeném zboží nejsou mezi cennostmi');
}
void rng;
void LIDE_K;
console.log(zle ? `chyb: ${zle}` : 'krám v pořádku');
process.exitCode = zle ? 1 : 0;
