// POZOR, PROZRAZUJE: pán kraje si hráče pamatuje. Kdy zase přijde, co na něj zkusí, co se naučil a co mu o tom řekne.
// Všechno je v S.pani, nic se nelosuje znovu při každém pohledu. Kdo pána porazí nebo se s ním dohodne, má od něj klid napořád.
import { S, City, Crew, Mach, PanS, St, VzalS, add, clamp, dayN, has, it, kdeSviti, mk, obdobi, pan, spend, stat, take, um } from '../core/state';
import { R, hash, rng } from '../core/rng';
import { MESTO } from '../data/cities';
import { TAHY, Tah } from '../data/najezdy';
import { Kdy, PAN0, PANI, PanD, UCI } from '../data/pani';
import { SEFOVE } from '../data/nepratele';
import { STAVBY, Stavba } from '../data/vyroba';
import { rozeberStroj, type Yard } from './yard';
import { najezdV } from './vliv';
import { Dvorek, ZBYLO, ZBYLO0, jeMaly, palba, pohromade, prodC, silaNajezdu, skoda, spotreba, stoji } from './obrana';
import { cisla } from './moc';
import { domov } from './svet';
import { svych } from './dvory';
import { mn } from '../core/rod';
import { nocT } from './tma';
import { oken } from './obyvatele';
import { zurila } from './vanice';

export const panD = (k: string): PanD => PANI[k] || PAN0;
export const jmenoPana = (k: string) => SEFOVE[k]?.cs || 'Někdo';
/** Co si pán pamatuje. */
export const pamet = (k: string): PanS => ((S.pani ||= {})[k] ||= { byly: [], n: 0, odr: 0, usp: 0, plat: 0 });
/** Který pán má na starosti domov; prázdné = nikdo, a tedy klidné noci. */
export const panDomova = (c: City | undefined = S.cities[domov()]): string => {
  const k = c?.kraj || MESTO[c?.id.split(/[~#]/)[0] || '']?.kraj || '';
  return SEFOVE[k] && !pan(k) ? k : '';
};
/** Kolik měst v jeho kraji hráč rozsvítil. Každé ho štve. */
const svetelV = (k: string) => kdeSviti().filter(m => MESTO[m]?.kraj === k).length;
/** Jak je na hráče naštvaný, od −1 (skoro se kamarádí) do 1. Slyší se to v hlase a trochu to zkracuje pauzy. */
export function hnev(k: string): number {
  const P = pamet(k);
  return clamp((P.odr * 0.5 + svetelV(k) * 0.4 - P.plat * 0.9 - P.usp * 0.3) / 4, -1, 1);
}

// ——— kdy ———
/** Mezi dvěma tahy je tolik nocí. Kratší pauzy dělá obtížnost, zlost a hlučné město, delší zatemnění a malý domov. */
export function pauzaPana(k: string, c: City, r: () => number): number {
  const z = [6, 4, 3][S.dif ?? 1] + r() * 2.4 + (hnev(k) < -0.4 ? 1 : 0) - (hnev(k) > 0.6 ? 0.7 : 0) + (jeMaly(c) ? 1.5 : 0);
  return clamp(Math.round(z / clamp(najezdV(c.id), 0.2, 1.6)), 3, 16);
}
/** Kolik minut po hodině útoku ještě dvůr na hráče počká. Kdo přijde později, najde jen to, co z toho zbylo. */
export const STIHNE = 200;
const hodina = (c: City, n: number) => n * 1440 + 720 + Math.round((9.2 + rng(hash(c.seed + '/najezd/' + n))() * 4.4) * 60);
/** Minuta, kdy tu noc někdo přijde na domov; 0 = nikdo. Pro danou noc vždycky stejná. */
export function kdyPrijde(c: City, n = nocT()): number {
  const y = c.yard;
  if (!y || n < 0 || y.raid === n || (c.klidDo || 0) > n + 1) return 0;
  // chodí se jen na domov; osady hlídají správci
  if (domov() !== c.id) return 0;
  const k = panDomova(c),
    at = (c.vynuc || 0) === n + 1 ? n * 1440 + 720 + 640 : k && S.pani?.[k]?.noc === n ? hodina(c, n) : 0;
  // do velké vánice nikdo nejde, ať je hráč doma, nebo ne
  return at && !zurila(c.kraj, at) ? at : 0;
}

// ——— čím ———
/** Co už o obraně ví, to obejde. Poslední dva tahy nikdy neopakuje a svůj podpis má nejradši. */
function vahy(k: string, c: City): [Tah, number][] {
  const P = pamet(k),
    D = panD(k),
    kul = palba(c),
    zdi = stoji(c, 'plot') + stoji(c, 'zed') * 2,
    lamp = stoji(c, 'reflektor'),
    maly = jeMaly(c),
    zima = obdobi() === 0,
    hori = has(sklad(c), 'uhli') + has(sklad(c), 'drevo') + has(sklad(c), 'kanystr') * 4,
    chytry = P.n > 1 && P.odr > 0;
  return D.t
    .filter(t => {
      const T = TAHY[t];
      return (
        !P.byly.slice(0, 2).includes(t) &&
        T.od <= P.n &&
        (!maly || !!T.maly || (t === 'smecka' && P.n > 0)) &&
        (!T.zima || zima) &&
        (t !== 'unosci' || c.crew.length > 1) &&
        (t !== 'nakladak' || prodC(c) > 5)
      );
    })
    .map(t => {
      let v = t === D.t[0] ? 2.6 : t === 'zvedove' ? (P.n < 2 ? 3 : 0.5) : 1;
      if (chytry && kul >= 4) v *= ['tisi', 'zespoda', 'mlha', 'zhasinaci', 'posel'].includes(t) ? 1.8 : t === 'obrneni' ? 1.4 : 0.8;
      if (chytry && zdi >= 20) v *= t === 'zespoda' || t === 'obrneni' ? 1.8 : t === 'smecka' ? 0.4 : 1;
      if (chytry && lamp >= 2) v *= t === 'zhasinaci' ? 2 : t === 'tisi' ? 0.6 : 1;
      if (t === 'zhari') v *= 1 + Math.min(1, hori / 200);
      if (t === 'dav' || t === 'smecka' || t === 'mraz') v *= zima ? 1.4 : 0.7;
      return [t, v] as [Tah, number];
    });
}
const sklad = (c: City): St[] => (c.id === S.city ? S.store : c.sklad || []);
export function vyberTah(k: string, c: City, n: number): Tah {
  const L = vahy(k, c);
  // když na malý domov nemá nic nového, přijde něco, co se tu dlouho nestalo
  if (!L.length) return (['nikdo', 'host', 'zvedove', 'posel'] as Tah[]).find(t => !pamet(k).byly.slice(0, 2).includes(t))!;
  let q = rng(hash(c.seed + '/tah/' + n))() * L.reduce((a, l) => a + l[1], 0);
  return (L.find(l => (q -= l[1]) <= 0) || L[0])[0];
}
/** Co dnes v noci přijde. Vynucený nájezd (hádka, dluh) není pánův: jeho domluvený termín platí dál. */
export function tahNoci(c: City, n = nocT()): { k: string; t: Tah } {
  const p = domov() === c.id ? panDomova(c) : '',
    k = (c.vynuc || 0) === n + 1 && S.pani?.[p]?.noc !== n ? '' : p,
    P = k ? S.pani?.[k] : undefined;
  if (P?.tah && P.tahN === n) return { k, t: P.tah as Tah };
  const t = k ? vyberTah(k, c, n) : jeMaly(c) ? 'zvedove' : (['tisi', 'zhari', 'nakladak'] as Tah[])[hash(c.seed + '/cizi/' + n) % 3];
  if (P) ((P.tah = t), (P.tahN = n));
  else if (k) Object.assign(pamet(k), { tah: t, tahN: n });
  return { k, t };
}
/** Pán si to na dnešek rozmyslel: přijde s tímhle. Pro posla, který se prořekne, a pro testy. */
export function nastavTah(c: City, t: Tah, n = nocT()) {
  const k = panDomova(c);
  if (!k) return;
  Object.assign(pamet(k), { tah: t, tahN: n, noc: n });
  if (c.yard && c.yard.raid === n) c.yard.raid = -1;
}
/** Obyčejní lidé v sestavách, které může pán nahradit svými. */
const OBYC = new Set(['lupic', 'maroder', 'gopnik', 'rvac', 'paserak', 'ostraha']);
/** Kdo konkrétně přijde: sestava tahu podle toho, pokolikáté chodí, a mezi nimi pánovi vlastní lidé. */
export function sestava(c: City, k: string, t: Tah): string[] {
  const Q = TAHY[t],
    w = c.yard?.wave || 0,
    st = clamp(Math.floor((silaNajezdu(c) - 1) * 0.3 + w * 0.2 + R() * 1.4), 0, Q.foes.length - 1);
  if (jeMaly(c) && t !== 'smecka') return ['lupic', 'lupic', 'najemnik'];
  const F = Q.foes[w ? st : 0],
    L = panD(k).s;
  return k && w > 0 && t !== 'smecka' ? F.map((f, i) => (OBYC.has(f) && i % 2 ? L[(i >> 1) % L.length] : f)) : F;
}
/** Stopa, kterou přes den nechali; pro danou noc vždycky stejná. */
export const stopaT = (c: City, t: Tah, n = nocT()) => TAHY[t].stopa[hash(c.seed + '/stopa/' + n) % TAHY[t].stopa.length];

// ——— co z toho bylo ———
export type Konec =
  | 'odrazen' /* obrana držela */
  | 'otocen' /* hráč to otočil jinak než silou */
  | 'uspel' /* pán dostal, co chtěl */
  | 'plat' /* hráč zaplatil */
  | 'nic'; /* nešlo o nic */
/** Noc skončila: zapíše se do dvora i do paměti pána a domluví se, kdy přijde zas. */
let KONEC: Konec = 'nic';
/** Jak dopadla noc, která se zrovna uzavřela. */
export const posledniKonec = () => KONEC;
export function konecNoci(c: City, k: string, t: Tah, jak: Konec) {
  const y = c.yard!,
    n = nocT();
  // jedna noc dopadne jen jednou
  if (y.raid === n) return;
  KONEC = jak;
  y.raid = n;
  if (!jeMaly(c) || y.wave) if (TAHY[t].jak !== 'nic') y.wave++;
  (y.byli ||= {})[t] = (y.byli![t] || 0) + 1;
  y.byl = t;
  // co je domluvené až na jindy, to dnešek neruší
  if ((c.vynuc || 0) <= n + 1) c.vynuc = undefined;
  c.raid++;
  // ráno to ví celá čtvrť: kde se ubránili, tam se lidé nebojí přijít
  const x = cisla(c);
  x.strach = clamp(x.strach + { uspel: 9, plat: 3, nic: 0, odrazen: -7, otocen: -7 }[jak], 0, 100);
  // host, posel nebo prázdná ulice nájezd nejsou: počítá se jen noc, kdy o něco šlo
  if (jak !== 'nic') stat('najezdy');
  if (jak === 'odrazen') stat('odrazeno');
  if (!k) return;
  const P = pamet(k);
  P.n++;
  P.byly = [t, ...P.byly].slice(0, 5);
  P.tah = undefined;
  P.posl = jak;
  if (jak === 'odrazen' || jak === 'otocen') P.odr++;
  else if (jak === 'uspel') P.usp++;
  else if (jak === 'plat') P.plat++;
  const r = rng(hash(c.seed + '/pauza/' + n));
  P.noc = n + pauzaPana(k, c, r) + (jak === 'odrazen' ? 1 : jak === 'plat' ? 3 : 0);
  if (jak === 'plat') P.klid = P.noc;
}
/** Zaplacený klid: pán do té doby nikoho nepošle. */
export const klidPana = (k: string, noci: number) => {
  const P = pamet(k),
    n = nocT();
  P.noc = Math.max(P.noc ?? 0, n + noci);
  P.klid = P.noc;
};
/** Jednou denně: pán domova si vybere noc. První dny jen poslouchá. */
export function denPanu() {
  const c = S.cities[domov()],
    k = panDomova(c);
  if (!c || !k) return;
  const P = pamet(k),
    n = nocT();
  if (P.noc === undefined || P.noc < n) {
    const r = rng(hash(c.seed + '/prvni/' + n));
    // nový hráč: třetí až čtvrtá noc, první dvě patří rádiu a tmě; po stěhování si ho nový pán chvíli jen prohlíží
    P.noc = P.n ? n + pauzaPana(k, c, r) : Math.max(n + 1, dayN() < 4 ? 2 + Math.floor(r() * 2) : n + 2 + Math.floor(r() * 3));
  }
}

// ——— co řekne ———
/** Vybere větu, kterou hráč od tohohle pána ještě dlouho neslyšel. */
export function veta(k: string, kdy: Kdy | 'pred' | 'uci', t?: Tah): string {
  const D = panD(k),
    P = pamet(k),
    c = S.cities[domov()],
    L =
      kdy === 'pred'
        ? [D.v.pred[t!] || PAN0.v.pred[t!] || PAN0.v.pred.zvedove!]
        : kdy === 'uci'
          ? UCI[c && palba(c) >= 4 ? 'kulomety' : c && stoji(c, 'reflektor') >= 2 ? 'svetla' : c && stoji(c, 'sirena') ? 'sirena' : 'zdi']
          : D.v[kdy],
    V = L.filter(v => !P.vety?.includes(v)),
    v = (V.length ? V : L)[hash(S.seed + k + kdy + nocT()) % (V.length || L.length)];
  P.vety = [v, ...(P.vety || [])].slice(0, 6);
  return v;
}
/** Smí se dnes ještě ozvat? Jednou za noc stačí, jinak by se z něj stal rozhlas. */
export const smiMluvit = (k: string) => pamet(k).rekl !== nocT();
export const domluvil = (k: string) => void (pamet(k).rekl = nocT());
/** Chce radši mluvit: několikrát po sobě pohořel. Kdo za ním potom dojde, zaplatí míň. */
export const chceMluvit = (k: string) => {
  const P = S.pani?.[k];
  return !!P && P.odr >= 4 && P.odr >= P.usp * 2 && !pan(k);
};

// ——— co má u sebe ———
/** Do které noci si co nechá: pak se člověk vrátí sám a stroj někdo najde. */
const DRZI = 8;
/** Ten, koho pán doopravdy drží: pořád patří k hráči a ještě se nevrátil. */
const zajatec = (id: string) => [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)].find(q => q.id === id && q.vyp === 'pan');
/** Co a koho pán drží. Záznam o člověku, který už k hráči nepatří, se tiše zruší: za nikoho se neplatí. */
export function drzi(k: string): VzalS[] {
  const P = S.pani?.[k];
  if (!P?.ma?.length) return [];
  const L = P.ma.filter(x => x.typ !== 'clovek' || zajatec(x.id));
  if (L.length < P.ma.length) P.ma = L;
  // co už je zaplacené a jen čeká na hráče, to pán nedrží; a za co už vypršel čas, to se vrací samo
  return L.filter(x => !x.zpet && nocT() < x.do);
}
/** Všechno a všichni, koho pánové drží, i s tím, kdo je má: každý kus se dá dostat zpátky zvlášť. */
export const drziVse = (): [string, VzalS][] => Object.keys(S.pani || {}).flatMap(k => drzi(k).map(x => [k, x] as [string, VzalS]));
/** Kdo z pánů zrovna něco nebo někoho drží. Prázdné jméno = cizí parta, i s tou se dá mluvit; undefined = nikdo. */
export const kdoDrzi = (id?: string) => Object.keys(S.pani || {}).find(k => drzi(k).some(x => !id || x.id === id));
export function vzalStroj(k: string, m: Mach, cs: string) {
  (pamet(k).ma ||= []).push({ typ: 'stroj', id: String(m.id), cs, do: nocT() + DRZI, m, kde: domov() });
}
export function vzalCloveka(k: string, q: Crew) {
  q.vyp = 'pan';
  (pamet(k).ma ||= []).push({ typ: 'clovek', id: q.id, cs: q.name, do: nocT() + DRZI });
}
/** Dvůr, u kterého hráč stojí: umí stroj postavit zpátky a říct, co v něm bylo. */
type Dvur0 = { zpet(m: Mach): boolean; yard: Pick<Yard, 'rec'> };
/**
 * Vrátí, co pán držel. Stroj se postaví zpátky na dvůr, u kterého hráč stojí; když je místo zabrané, je z něj materiál i s tím,
 * co v něm bylo. Z cizího města stroj počká, až hráč přijede domů. Prázdné = nebylo koho vrátit.
 */
export function vrat(k: string, x: VzalS, G: Dvur0): string {
  const P = pamet(k),
    d = domov(),
    c = S.cities[d];
  if (x.typ === 'stroj' && c && S.city !== d) {
    x.zpet = 1;
    x.do = nocT();
    return `${x.cs}: čeká na tebe doma`;
  }
  P.ma = (P.ma || []).filter(o => o !== x);
  if (x.typ === 'clovek') {
    const q = zajatec(x.id);
    if (!q) return '';
    delete q.vyp;
    return `${x.cs}: zpátky doma`;
  }
  if (x.m && c) {
    x.m.hp = Math.max(1, x.m.hp);
    // po stěhování už jeho místo není: souřadnice patří starému dvoru
    if ((!x.kde || x.kde === d) && G.zpet(x.m)) return `${x.cs}: zase stojí na svém místě`;
    rozeberStroj(x.m, G.yard.rec(x.m));
  }
  return `${x.cs}: vrátil se rozebraný, díly jsou ve skladu`;
}
/** Komu a čemu už doba vypršela, nebo je zaplacené: to má být zpátky. */
function propadle(k: string): VzalS[] {
  drzi(k);
  return (S.pani?.[k]?.ma || []).filter(x => x.zpet || nocT() >= x.do);
}
/** Jednou denně: komu už doba vypršela, ten je zpátky. Stroj počká, až bude hráč doma a uvidí, kam patří. */
export function denVraceni(N: string[], G: Dvur0, doma: boolean) {
  for (const k of Object.keys(S.pani || {})) for (const x of propadle(k)) if (doma || x.typ === 'clovek') N.push(vrat(k, x, G));
}
/** Hráč je doma: co je vyřízené nebo po termínu a čekalo na něj, to se vrátí hned. */
export function vratCekajici(G: Dvur0): string[] {
  if (S.city !== domov()) return [];
  return Object.keys(S.pani || {}).flatMap(k => propadle(k).map(x => vrat(k, x, G)));
}
/** Pán padl nebo se dohodl: co a koho držel, to se ráno vrátí. */
export function panSkoncil(k: string) {
  const P = S.pani?.[k];
  if (!P) return;
  for (const x of P.ma || []) x.do = nocT();
  P.noc = P.tah = P.posl = undefined;
}

// ——— když u toho hráč nebyl ———
/** Dopočítaná noc: co se stalo na dvoře, u kterého hráč nestál. Vrátí věty na ráno. */
export function bezHrace(d: Dvorek, k: string, t: Tah, n: number, drzi: boolean): string[] {
  const c = d.c,
    Q = TAHY[t],
    N: string[] = [],
    // petlice na skladu drží, ať je hráč kdekoliv
    zavora = um('zamZavora');
  if (Q.jak === 'nic') return bezRvacky(d, k, t);
  const kolik = n === 1 ? 'v noci přišel jeden' : n < 5 ? `v noci přišli ${n}` : `v noci jich přišlo ${n}`;
  const voda = spotreba(d, t, n);
  if (voda) N.push(`Vodní dělo si vzalo i ${mn(voda, 'vodu', 'vody', 'vod')} z nechané zásoby`);
  if (drzi) {
    konecNoci(c, k, t, 'odrazen');
    N.push(Q.jak === 'kouka' ? `${Q.cs}: někdo na ně posvítil a byli pryč` : `${Q.cs}: ${kolik}. Neprošel nikdo.`);
    if (Q.jak !== 'kouka' && R.ch(0.6)) {
      const i = R.pick(ZBYLO[Q.jak] || ZBYLO0);
      add(d.sklad, mk(i, 1));
      N.push('Zbylo po nich: ' + it(i).cs);
    }
    return N;
  }
  const X = skoda(d, t, R.f(0.25, 0.8), zavora);
  konecNoci(c, k, t, 'uspel');
  if (Q.jak === 'kouka') return [`${Q.cs}: v noci si někdo prohlížel dvůr. Příště přijdou připravení`];
  if (X.stroj) {
    c.yard!.m = c.yard!.m.filter(m => m !== X.stroj);
    vzalStroj(k, X.stroj, STAVBY[X.stroj.k as Stavba]!.cs);
  }
  if (X.clovek) vzalCloveka(k, X.clovek);
  // první věta je úvod a okno místo ní dává svůj: škoda proto patří až za ni
  N.push(`${Q.cs}: ${kolik}.`);
  if (X.rozbil.length) N.push(`${Q.jak === 'ohen' ? 'Shořelo' : 'Rozbito'}: ${pohromade(X.rozbil, 4)}.`);
  if (X.stroj) N.push(`Odvezli: ${STAVBY[X.stroj.k as Stavba]!.cs}. Dá se získat zpátky`);
  if (X.clovek) N.push(`Odvedli: ${X.clovek.name}. Dá se získat zpátky`);
  if (X.vzal.length) N.push((Q.jak === 'jidlo' ? 'Snědli ' : Q.jak === 'ohen' ? 'Spálili ' : 'Odnesli ') + X.vzal.join(', ') + '.');
  else if (zavora && !['proud', 'zbrane', 'stroj'].includes(Q.jak)) N.push('Závora na dveřích držela.');
  return N;
}
/** Tahy, u kterých se nestřílí: když nikdo neotevřel, dopadnou nějak samy. */
function bezRvacky(d: Dvorek, k: string, t: Tah): string[] {
  const c = d.c,
    jidlo = d.sklad.filter(s => it(s).food && !s.jm),
    kusu = (n: number) => {
      let b = 0;
      while (n-- > 0 && jidlo.length) {
        const s = R.pick(jidlo);
        b += take(d.sklad, s, 1)?.n || 0;
        if (!d.sklad.includes(s)) jidlo.splice(jidlo.indexOf(s), 1);
      }
      return b;
    };
  if (t === 'posel') {
    konecNoci(c, k, t, 'nic');
    if (k) pamet(k).noc = nocT() + 2;
    return ['Posel: nikdo mu neotevřel. Vzkázal, že přijdou jiní'];
  }
  if (t === 'dav') {
    const n = kusu(6 + Math.min(10, oken(c)));
    konecNoci(c, k, t, n ? 'uspel' : 'nic');
    return [n ? `Dav: prošli kolem a vzali si ${n}× jídlo` : 'Dav: prošli kolem. Nic tu pro ně nebylo'];
  }
  if (t === 'mraz') {
    const m = Math.min(svych(d.sklad, 'uhli') + svych(d.sklad, 'drevo'), 12);
    const u = Math.min(m, svych(d.sklad, 'uhli'));
    spend([d.sklad], 'uhli', u);
    if (m > u) spend([d.sklad], 'drevo', m - u);
    konecNoci(c, k, t, m >= 8 ? 'odrazen' : 'uspel');
    return [m >= 8 ? `Mráz: kamna ho spolkla. Padlo na to ${m}× topení` : 'Mráz: do rána popraskaly trubky'];
  }
  konecNoci(c, k, t, 'nic');
  if (t === 'host' && k) pamet(k).noc = nocT() + 3;
  return [t === 'host' ? 'Host: někdo klepal. Ráno byla u dveří cizí hůl' : 'V noci to třikrát zaklepalo. Ve sněhu nic'];
}
