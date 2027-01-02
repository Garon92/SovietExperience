// Nájezd v číslech: kolik jich přijde, co udrží dvůr a co se stane, když to neudrží.
// Počítá se jen z toho, co je v uložené hře, takže stejně platí doma, z cizího města, na cestě i v testu.
import { rozestav } from './hlidky';
import { darPodz } from './podzemi';
import { dilKraje } from './zastavky';
import { S, City, Crew, Mach, St, clamp, dayN, has, it, mod, nahravka, prizen, spend, take, um } from '../core/state';
import { nocniDvur, svych } from './dvory';
import { najezdSila } from './vliv';
import { klidM } from '../data/remesla';
import { KOUR_NAJEZD, KULOMET, STAVBY, STUPNE, Stavba, zbranV } from '../data/vyroba';
import { silaN } from './vyzkum';
import { HORI, Jak, TAHY, Tah } from '../data/najezdy';
import { hlidkuji, platny } from './domov';
import { lakadlo, naHlidce, obranaM } from './obyvatele';
import { proud } from './stanice';
import { ZABRANY, vystrel } from './yard';
import { obecM } from '../data/mista';
import { R } from '../core/rng';

export const STAVBY_OBRANA = new Set(['kulomet', 'delo', 'vez', 'reflektor', 'sirena']);
/** Všechno, co dává proud: podle ceníku staveb, ať se nezapomene na nové. */
export const jeZdroj = (k: string) => (STAVBY[k as Stavba]?.kw || 0) < 0;
/** Dvůr očima nájezdu. Co se z dálky neví jistě, to se odhadne střízlivě. */
export interface Dvorek {
  c: City;
  /** co se dá odnést */ sklad: St[];
  /** zbrojnice, lidé a hráč dohromady */ dum: number;
  kour: number;
  /** kolik strojů daného druhu opravdu jede */ bezi(k: string): number;
}
const stroje = (c: City) => c.yard?.m || [];
/** Kolik strojů daného druhu stojí. */
export const stoji = (c: City, k: string) => stroje(c).filter(m => m.k === k && m.hp > 0).length;
/** Kolik obyčejných kulometů vydá za ty, co tu stojí: lepší hlaveň dostřelí dál a bere víc. */
export const palba = (c: City) => stroje(c).reduce((a, m) => a + (m.k === 'kulomet' && m.hp > 0 ? zbranV(m).dmg * zbranV(m).dost ** 0.5 : 0), 0);
/** Kolik je na dvoře strojů, které stojí za řeč. */
export const prodC = (c: City) => stroje(c).filter(m => m.hp > 0 && (STAVBY[m.k as Stavba]?.recs || m.k === 'sklad')).length;
export const jeMaly = (c: City) => prodC(c) < 3;
/** Obrana domova, když u ní hráč není: jeho zkušenosti doma chybí. Co postavil, zavedl a naučil, to platí dál. */
export const dumC = (c: City) => Math.max(8, obranaM(c) - Math.round(S.lvl * 1.5 * proud(c)));
/** Dvůr, u kterého hráč není: běží a kouří z něj, co by běželo a kouřilo, kdyby u něj v noci stál. */
export const dvorekZdalky = (c: City): Dvorek => ({ c, sklad: (c.sklad ||= []), dum: dumC(c), ...nocniDvur(c) });
/** Co je doma a dá se odnést, v rublech. */
export const bohatstvi = (L: St[]) => L.reduce((a, s) => a + it(s).val * s.n, 0);
/** Kolik by si kdo řekl za klid. Podle toho, co je doma a kolik se toho svítí. */
export const cenaKlidu = (sklad: St[], okna: number) => Math.max(40, Math.round((bohatstvi(sklad) * 0.055 + Math.min(60, okna) * 11) / 10) * 10);
/** Jak silní chodí: roste s tím, kolikrát už přišli, a s časem. Na síle města nezáleží. */
export const silaNajezdu = (c: City) =>
  clamp(1 + ((jeMaly(c) ? 0 : (c.yard?.wave || 0) * 0.4) + Math.min(2.5, dayN() * 0.04)) * (1 - slabsi(c)), 1, 9);
/** Oč je pán kraje slabší, protože po jeho trati už jezdí hráčovy vlaky: 0 až 0.4. */
export const slabsi = (c: City) => (S.trate?.length ? Math.min(0.4, dilKraje(c.kraj || '') * 0.8) : 0);
export const kourem = (d: Dvorek) => Math.min(4, d.kour / KOUR_NAJEZD);
const pov = (k: string) => S.pov[k] || 0;
/** Kolik jich přijde: podle světla, bohatství, dvora a pověsti. */
export function kolik(d: Dvorek, t: Tah): number {
  const c = d.c,
    T = TAHY[t],
    w = lakadlo(c),
    D = silaNajezdu(c);
  if (T.jak === 'nic') return 0;
  if (jeMaly(c)) return clamp(Math.round(Math.min(3, 0.5 + w * 0.25 + D * 0.4 + dayN() * 0.03) * klidM(c.id)), 1, 3);
  const m = pov('m:' + obecM(c.id)),
    n =
      1.3 +
      Math.min(4.5, (c.yard?.wave || 0) * 0.4) +
      Math.min(6, prodC(c) * 0.09) +
      kourem(d) +
      w * 0.32 +
      Math.log2(1 + bohatstvi(d.sklad) / 500) * 0.45 +
      D * 0.45 -
      (m > 40 ? 1 : 0) +
      (m < -30 ? 1 : 0);
  return clamp(Math.round(n * najezdSila(c.id) * klidM(c.id) * T.n), t === 'zvedove' ? 1 : 2, 16);
}
/** Kolik kdo váží: pancéřoví za víc, psi za míň. */
const VAHA: Partial<Record<Jak, number>> = { zbrane: 1.5, jidlo: 0.8, lampy: 1.1, proud: 1.05, kouka: 0.7 };
export interface Odhad {
  atk: number;
  def: number;
  n: number;
  t: Tah;
}
/** Síla útoku proti síle obrany. `navic` = co si hráč na dnešek připravil, v procentech. */
export function odhad(d: Dvorek, t: Tah, n = kolik(d, t), navic = 0): Odhad {
  const c = d.c,
    Q = TAHY[t],
    lit = d.bezi('reflektor') > 0,
    H = hlidkuji(c),
    dum = naHlidce(c),
    // na věž někdo musí: obsadí se první, stejně jako když se hlídka rozbíhá
    V = stroje(c)
      .filter(m => m.k === 'vez' && m.hp > 0)
      .slice(0, rozestav(c, stoji(c, 'vez')).filter(h => h.kde === 'vez').length),
    zespod = t === 'zespoda',
    atk = Math.round(n * (9 + Math.min(40, dayN()) * 0.3 + silaNajezdu(c) * 2.4) * (VAHA[Q.jak] || 1));
  // malý domov nemá dvůr, zato dveře a zámek
  let o = d.dum * 0.3 + (jeMaly(c) ? 22 : 5);
  // plot a zeď zdrží toho, kdo přes ně musí
  if (!zespod) o += Math.min(20, stoji(c, 'plot') * 0.8) * (t === 'smecka' ? 2 : 1) + Math.min(40, stoji(c, 'zed') * 2.2);
  for (const m of stroje(c))
    if (m.k === 'kulomet' && m.hp > 0)
      o +=
        (m.am ? 15 + (Math.min(KULOMET.max, m.am) / KULOMET.max) * 9 : 1) *
        STUPNE[m.lv || 0].k *
        zbranV(m).dmg *
        zbranV(m).dost ** 0.5 *
        (1 + silaN('n_palba')) *
        (lit && t !== 'mlha' ? 1.18 : 1) *
        Q.kul;
  // s puškou před dveřmi stojí i lidé z domu
  o += (H.reduce((a, q) => a + 10 * platny(q), 0) + 8 * dum) * (t === 'tisi' ? 1.6 : 1);
  if (prizen('armada') >= 4) o += 26;
  o +=
    V.reduce((a, m) => a + zbranV(m).dmg * zbranV(m).dost ** 0.5, 0) * 14 * Q.kul * (1 + silaN('n_palba')) +
    Math.min(3, d.bezi('delo')) *
      (1 + silaN('n_palba')) *
      (t === 'zhari' ? 26 : 11) *
      (has(d.sklad, 'voda') > 3 ? 1 : has(d.sklad, 'voda') ? 0.2 : 0);
  // houkání do mlhy i do ticha: kdo se spoléhá na to, že o něm nikdo neví, ten uteče
  if (d.bezi('sirena')) o *= t === 'tisi' || t === 'mlha' ? 1.6 : 1.12;
  if (t === 'zvedove' && lit) o *= 2;
  o += Math.min(30, (c.pasti || []).filter(p => p.k === 'ulice').length * 9) * (Q.jak === 'zbrane' || Q.jak === 'stroj' ? 1.6 : 1);
  return { atk, def: Math.round(o * (1 + navic / 100)), n, t };
}
/** Na kolik procent se dvůr ubrání sám. Přesně tahle šance se pak losuje. */
export function ubrani(q: { atk: number; def: number }): number {
  const k = (q.def * (um('velObrana') ? 1.35 : 1)) / Math.max(1, q.atk);
  return Math.round(clamp((k - 0.62) / 0.62, 0.05, 0.95) * 100);
}
/** Co si zloděj vezme: radši cenné než plevel, ale jen co unese a schová pod kabát. */
export function lup(L: St[], dil: number, bohatstvi_: number): [St, number] | null {
  const strop = 40 + bohatstvi_ * 0.01,
    V = L.map(s => {
      const d = it(s),
        n = Math.min(
          Math.ceil(s.n),
          Math.max(1, Math.ceil(s.n * dil)),
          Math.max(1, Math.ceil(strop / Math.max(0.5, d.val))),
          Math.max(1, Math.floor(15 / Math.max(0.05, d.kg)))
        );
      return [s, n, Math.sqrt(d.val * n)] as [St, number, number];
    });
  let q = R() * V.reduce((a, v) => a + v[2], 0);
  const v = V.find(v => (q -= v[2]) <= 0) || V[0];
  return v ? [v[0], v[1]] : null;
}
/** „Sklad, Pec, Sklad“ → „2× Sklad, Pec“. */
export const pohromade = (L: string[], max: number) => {
  const P = new Map<string, number>();
  for (const x of L) P.set(x, (P.get(x) || 0) + 1);
  return [...P]
    .slice(0, max)
    .map(([x, n]) => (n > 1 ? `${n}× ${x}` : x))
    .join(', ');
};
/** Který stroj by si odvezli: ten nejcennější, ale nikdy zdroj proudu. */
export function kteryStroj(c: City): Mach | null {
  const cena = (m: Mach) => (STAVBY[m.k as Stavba]?.cost || []).reduce((a, [i, n]) => a + it(i).val * n, 0) * (1 + (m.lv || 0) * 0.5),
    L = stroje(c).filter(m => m.hp > 0 && STAVBY[m.k as Stavba]?.recs && !jeZdroj(m.k));
  return L.length > 3 ? L.sort((a, b) => cena(b) - cena(a))[Math.min(L.length - 1, 1 + (L.length % 3))] : null;
}
/** Koho by si odvedli: ne posledního, ne raněného a ne toho, kdo je pryč. */
export function koho(c: City): Crew | null {
  const L = c.crew.filter(q => !q.vyp && !((q.zran || 0) > S.t));
  return L.length > 1 ? R.pick(L.filter(q => q.job !== 'hlida').length ? L.filter(q => q.job !== 'hlida') : L) : null;
}
export interface Skoda {
  /** rozbité stroje */ rozbil: string[];
  /** ukradené věci */ vzal: string[];
  /** co si odvezl celé: dá se získat zpátky */ stroj?: Mach;
  clovek?: Crew;
}
/** Dvůr to neudržel. `zle` 0–1 říká, jak moc. Stroje jdou opravit a zásob zmizí jen část; nikdo nepřijde o všechno. */
export function skoda(d: Dvorek, t: Tah, zle: number, zavora = false): Skoda {
  const c = d.c,
    J = TAHY[t].jak,
    M = stroje(c).filter(m => m.hp > 0 && m.k !== 'vyhybka' && !ZABRANY.has(m.k)),
    bo = bohatstvi(d.sklad),
    maly = jeMaly(c),
    b = clamp(Math.round(zle * M.length * 0.4), 1, 5),
    o: Skoda = { rozbil: [], vzal: [] },
    rozbij = (L: Mach[], n: number) => {
      for (let i = 0; i < n && L.length; i++) {
        const m = L.splice(R.int(0, L.length - 1), 1)[0];
        m.hp = 0;
        m.oh = 0;
        o.rozbil.push(STAVBY[m.k as Stavba]!.cs);
      }
    },
    vezmi = (L: St[], kusu: number, dil: number, naj = false) => {
      for (let i = 0; i < (zavora ? 0 : kusu) && L.length; i++) {
        const v = naj ? ([L[0], clamp(Math.ceil(L[0].n * dil), 1, 14)] as [St, number]) : lup(L, dil, bo);
        if (!v) return;
        L.splice(L.indexOf(v[0]), 1);
        const g = take(d.sklad, v[0], darPodz('kryt', c.id) ? Math.ceil(v[1] / 2) : v[1]);
        if (g) o.vzal.push(`${g.n}× ${it(g).cs}`);
      }
    },
    veci = (f: (s: St) => boolean) => d.sklad.filter(s => s.n >= 1 && !s.jm && !nahravka(s) && !it(s).slot && f(s)),
    cenne = () => veci(() => true).sort((a, b) => it(b).val * b.n - it(a).val * a.n);
  if (J === 'kouka') return o;
  if (J === 'jidlo')
    vezmi(
      veci(s => !!it(s).food).sort(() => R() - 0.5),
      3,
      0.35
    );
  else if (J === 'podil') vezmi(cenne(), 3, 0.35, true);
  else if (J === 'ohen') {
    // hoří to pohromadě: první stroj a co stojí vedle
    const h = M.filter(m => HORI.has(m.k)),
      p = R.pick(h.length ? h : M);
    if (p && !maly)
      rozbij(
        M.filter(m => Math.hypot(m.x - p.x, m.z - p.z) < 5),
        b + 1
      );
    vezmi(
      veci(s => ['uhli', 'drevo', 'prkna', 'papir', 'ropa', 'kanystr'].includes(s.i)),
      2,
      0.35
    );
  } else if (J === 'proud')
    rozbij(
      M.filter(m => m.k === 'sloup' || jeZdroj(m.k)),
      b
    );
  else if (J === 'zbrane') rozbij(M.filter(m => STAVBY_OBRANA.has(m.k)).concat(M.filter(m => !STAVBY_OBRANA.has(m.k)).slice(0, 2)), b + 1);
  else if (J === 'lampy') {
    rozbij(
      M.filter(m => m.k === 'reflektor' || m.k === 'sloup'),
      2
    );
    vezmi(
      veci(s => s.n > 1),
      2,
      0.25
    );
  } else if (J === 'stroj') {
    const m = maly ? null : kteryStroj(c);
    if (m) o.stroj = m;
    else
      vezmi(
        veci(s => s.n > 1),
        2,
        0.3
      );
  } else if (J === 'clovek') {
    const q = koho(c);
    if (q) o.clovek = q;
    else
      vezmi(
        veci(s => s.n > 1),
        2,
        0.3
      );
  } else {
    if (!maly) rozbij(M, Math.max(1, b - 1));
    vezmi(
      veci(s => s.n > 1),
      maly ? 1 : 2,
      maly ? 0.2 : 0.3
    );
  }
  return o;
}
/** Co nájezd na dvoře spotřebuje: náboje, vodu a miny. Vrací, kolik vody vzalo dělo ze zásoby, kterou si hráč nechává. */
export function spotreba(d: Dvorek, t: Tah, n: number): number {
  const c = d.c,
    K = stroje(c).filter(m => m.k === 'kulomet' && m.hp > 0 && m.am);
  for (const m of K) vystrel(m, Math.min(m.am!, Math.ceil((n * 5) / K.length)));
  // dělo bere i z nechané zásoby, hašení má přednost; cizí zásilku ne
  const pred = svych(d.sklad, 'voda'),
    voda = d.bezi('delo') ? Math.min(pred, n) : 0;
  if (voda) spend([d.sklad], 'voda', voda);
  let min = Math.ceil(n / 2);
  c.pasti = (c.pasti || []).filter(p => p.k !== 'ulice' || min-- <= 0);
  return Math.max(0, Math.min(pred, c.min?.voda || 0) - (pred - voda));
}
/** Co po odražených zbylo ležet. */
export const ZBYLO: Partial<Record<Jak, string[]>> = {
  proud: ['naboje762', 'cigarety', 'suchary'],
  ohen: ['kanystr', 'zapalky', 'vodka'],
  jidlo: ['maso', 'kuze'],
  lampy: ['naboje762', 'baterie', 'cigarety'],
  stroj: ['kanystr', 'soucastky', 'drat']
};
export const ZBYLO0 = ['cigarety', 'naboje9', 'tusonka', 'obvaz', 'vodka'];
