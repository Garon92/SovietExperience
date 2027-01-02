// POZOR, PROZRAZUJE: pohlednice: kde se najdou, jak se pozná jejich místo, vlastní fotka odtamtud a co udělá dvojice doma na zdi.
import { vyfoceno } from './moc';
import { plat } from './obchod';
import type { Hra } from './base';
import type { Npc } from './people';
import { S, cityS, clamp, dayN, obrazek, smazObrazek, stat, sviti, uklidObrazky, ulozObrazek, type Poh } from '../core/state';
import { R, hash, rng, type Rng } from '../core/rng';
import { POHLED, POHLEDY, pohMesto, type Pohled } from '../data/pohlednice';
import { KRAJ } from '../data/kraje';
import { jeMale, kMestu } from '../data/mista';
import { zaber, type Zaber } from '../world/pohmista';
import { fotoTehdy, fotoTed, fotoZnovu } from '../world/pohlednice';
import { domov, postav, zaMlada, zatemneno } from './svet';
import { odhalMesto } from './pravidla';
import { MESTO } from '../data/cities';
import { domuLide } from './obyvatele';
import { kmM } from './doprava';
import { zapis } from './denik';
import { prehravac } from './radio';
/** Rozměr jednoho obrázku; na zdi i v albu se jen zmenší. */
export const SIRKA = 840,
  VYSKA = 560;
export const maPoh = (id: string) => !!S.poh?.[id];
const zaznam = (id: string): Poh | undefined => S.poh?.[id];
/** Všechno, co hráč našel, v pořadí krajů. */
export const nalezene = (): Pohled[] => POHLEDY.filter(p => maPoh(p.id));
/** Dvojice: stará fotka i jeho vlastní. */
export const dvojice = (): Pohled[] => POHLEDY.filter(p => zaznam(p.id)?.t != null);
/** Co už visí doma, v tom pořadí, jak to tam hráč pověsil. */
export const naZdi = (): Pohled[] =>
  Object.entries(S.poh || {})
    .filter(([id, q]) => q.v && POHLED[id])
    .sort((a, b) => a[1].v! - b[1].v!)
    .map(([id]) => POHLED[id]);
/** Co čeká na pověšení. */
export const kPovesu = (): Pohled[] => dvojice().filter(p => !zaznam(p.id)!.v);

// ——— odkud se pohlednice vezme ———
const zbyva = () => POHLEDY.filter(p => !maPoh(p.id) && pohMesto(p));
/** Která bude další: úplně první je z nejbližšího místa, ať je kam dojít, ostatní spíš zblízka než přes celý Svaz. */
function dalsi(od: string, kraj = '', r: Rng = R): Pohled | undefined {
  const vse = zbyva(),
    m = kMestu(od),
    km = (p: Pohled) => kmM(m, kMestu(p.m));
  if (!vse.length) return;
  const zKraje = vse.filter(p => p.kraj === kraj),
    L = zKraje.length ? zKraje : vse;
  if (!nalezene().length) return L.reduce((a, b) => (km(b) < km(a) ? b : a));
  const V = L.map(p => 1 / (km(p) + 150) ** 1.5);
  let x = r() * V.reduce((a, b) => a + b, 0);
  return L.find((_, i) => (x -= V[i]) <= 0) || L[L.length - 1];
}
/** Ta, kterou hráč ještě nedržel v ruce: ukáže se, až bude klid. */
export const neukazana = (): string | undefined => Object.keys(S.poh || {}).find(id => S.poh![id].n === 2 && POHLED[id]);
export const drzel = (id: string) => S.poh?.[id]?.n && (S.poh[id].n = 1);
/** Přibyla a hráč si ji v albu ještě neprohlédl. */
export const jeNova = (id: string) => !!S.poh?.[id]?.n;
export const novych = () => Object.values(S.poh || {}).filter(q => q.n).length;
export function prohlednuto() {
  for (const q of Object.values(S.poh || {})) if (q.n === 1) delete q.n;
}
/** Starší uložené hry si nové pohlednice neznačily: ať hráč pozná aspoň tu poslední. */
export function oznacPosledni() {
  if (S.stats.pohZn) return;
  S.stats.pohZn = 1;
  const q = Object.values(S.poh || {}).pop();
  if (q && q.t == null) q.n = 1;
}
/** Dá hráči pohlednici: danou (když ji už má, jinou ze stejného kraje), z daného kraje, nebo odněkud zblízka. Vrátí ji, nebo nic, když už má všechny. */
export function dejPohlednici(id = '', kraj = ''): Pohled | null {
  const p = (POHLED[id] && !maPoh(id) && POHLED[id]) || dalsi(S.city, POHLED[id]?.kraj || kraj);
  if (!p) return null;
  (S.poh ||= {})[p.id] = { d: dayN(), n: 2 };
  S.stats.pohZn = 1;
  stat('pohlednice');
  zapis('foto', 'Pohlednice: ' + p.cs);
  return p;
}
/** Kde lidé pohlednice nechávali: v kufrech, mezi knihami, pod postelí. */
const SCHOVKA = /^(kufr|knihy|postel|satnik|obyvak|loznice|detsky|kancelar|truhla|pokladnice)$/;
/** Hráč prohledal krabici v cizím bytě. První pohlednici najde brzo, další jednou za pár domů. */
export function pohVKrabici(tbl: string) {
  const s = S.stats,
    n = (s.pohHled = (s.pohHled || 0) + 1),
    p = maNejakou() ? (n > 75 ? 1 : SCHOVKA.test(tbl) ? 0.032 : 0.012) : n >= 7 ? 1 : n >= 4 ? 0.3 : 0;
  if (R.ch(p) && dejPohlednici()) s.pohHled = 0;
}
const maNejakou = () => !!Object.keys(S.poh || {}).length;
/** Má ji u sebe tenhle člověk? Bývá odtamtud, odkud je on sám. Kdo hlídá světlo ve městě, mívá ji od těch, co šli dál. */
export const pohU = (n: Npc): boolean => {
  const c = n.c;
  if (!c || S.stats['pohOd:' + c.id] || !zbyva().length) return false;
  return n.id === 'div' ? !S.stats.pohOdStrazce || hash(c.id + S.seed) % 2 === 0 : c.vz >= 8 && hash(c.id + S.seed + 'poh') % 100 < 8;
};
export function pohOd(n: Npc): Pohled | null {
  S.stats['pohOd:' + n.c!.id] = 1;
  if (n.id === 'div') stat('pohOdStrazce');
  return dejPohlednici('', n.id === 'div' ? '' : n.c!.kraj);
}
const tyden = () => Math.floor(dayN() / 7);
/** Co dnes na trhu leží mezi starými krámy: ve třetině měst, každý týden jiná. */
export function pohNaTrhu(): { p: Pohled; cena: number } | null {
  const r = rng(hash(S.city + S.seed + 'poh' + tyden()));
  if (jeMale(S.city) || S.stats['pohTrh:' + S.city] === tyden() || r() > 0.34) return null;
  const p = dalsi(S.city, '', r);
  return p ? { p, cena: 18 + Math.round(Math.min(40, kmM(kMestu(S.city), kMestu(p.m)) / 70)) } : null;
}
export function kupPoh(): boolean {
  const q = pohNaTrhu();
  if (!q || !plat(q.cena)) return false;
  S.stats['pohTrh:' + S.city] = tyden();
  dejPohlednici(q.p.id);
  return true;
}

// ——— kde to je ———
const ZAB = new Map<string, Zaber | null>();
/** Odkud se fotilo. Počítá se z hráčova města jednou za hru. */
export function zaberPoh(id: string): Zaber | null {
  const k = (x: string) => S.seed + '/' + x;
  if (!ZAB.has(k(id))) {
    const m = POHLED[id].m,
      E = zaMlada(m);
    for (const p of POHLEDY) if (p.m === m) ZAB.set(k(p.id), zaber(E, p));
  }
  return ZAB.get(k(id)) || null;
}
/** Kam se dá stoupnout, aby to sedělo: okraj místa, na kterém hra řekne „tady to bylo“. Dovnitř se odjinud než přes okraj nedá. */
export function kdeStat(G: Hra, id: string): [number, number][] {
  const Z = zaberPoh(id),
    l = G.city.lvl;
  if (!Z) return [];
  const r = dosahPoh(Z),
    jine = zdejsi()
      .filter(p => p.id !== id)
      .map(p => zaberPoh(p.id))
      .filter(Boolean) as Zaber[],
    sedi = (x: number, z: number) => {
      const d = Math.hypot(x + 0.5 - Z.x, z + 0.5 - Z.z);
      return d <= r && jine.every(q => Math.hypot(x + 0.5 - q.x, z + 0.5 - q.z) > d);
    },
    o: [number, number][] = [],
    R0 = Math.ceil(r) + 1;
  for (let x = Math.floor(Z.x) - R0; x <= Z.x + R0; x++)
    for (let z = Math.floor(Z.z) - R0; z <= Z.z + R0; z++)
      if (sedi(x, z) && l.free(x, z) && !(sedi(x - 1, z) && sedi(x + 1, z) && sedi(x, z - 1) && sedi(x, z + 1))) o.push([x, z]);
  return o;
}
/** Město z pohlednice, které na mapě nebylo: kdo ji drží v ruce, ten ví, že existuje. Vrátí jeho jméno, když je to novinka. */
export function odhal(id: string): string {
  const m = kMestu(POHLED[id].m.split('#')[0]);
  return odhalMesto(m) ? MESTO[m].cs : '';
}
/** Jak blízko se musí dojít, aby to sedělo. */
export const dosahPoh = (Z: Zaber) => clamp(Z.w * 0.33, 8, 15);
/** Svítí teď to město? Za zatemnění je venku tma jako dřív: fotka rozsvíceného města se dá vzít, až se odvolá. */
const svitiTed = (m: string) => sviti(m) && !zatemneno(m);
/** Pohlednice odtud, ke kterým chybí jeho fotka. Potmě vyfocené jde vzít znovu, když už se tu svítí. */
export const zdejsi = (m = S.city): Pohled[] =>
  POHLEDY.filter(p => p.m === m && maPoh(p.id) && (zaznam(p.id)!.t == null || (svitiTed(p.m) && !zaznam(p.id)!.s)));
export interface UPohledu {
  p: Pohled;
  Z: Zaber;
  /** kolik metrů chybí */ d: number;
  /** 0 daleko, 1 tady */ teplo: number;
  tady: boolean;
  /** druhá fotka téhož místa, tentokrát za světla */ znovu: boolean;
}
/** Které místo z pohlednice je hráči nejblíž. */
export function uPohledu(G: Hra): UPohledu | null {
  if (G.floor || !G.me) return null;
  let o: UPohledu | null = null;
  for (const p of zdejsi()) {
    const Z = zaberPoh(p.id);
    if (!Z) continue;
    const d = Math.hypot(G.me.px - Z.x, G.me.pz - Z.z),
      r = dosahPoh(Z);
    if (!o || d < o.d) o = { p, Z, d, teplo: clamp(1 - (d - r) / 62, 0, 1), tady: d <= r, znovu: zaznam(p.id)!.t != null };
  }
  return o;
}
/** Města, odkud má pohlednici a ještě tam nefotil: tiché přání na mapě. `znovu` = fotil tam za tmy a teď už se tam svítí. */
export const mestaPoh = (): { m: string; znovu: boolean }[] => {
  const o = new Map<string, boolean>();
  for (const p of nalezene()) {
    const q = zaznam(p.id)!,
      m = kMestu(p.m);
    if (!pohMesto(p) || (q.t != null && (q.s || !svitiTed(p.m)))) continue;
    o.set(m, (o.get(m) ?? true) && q.t != null);
  }
  return [...o].map(([m, znovu]) => ({ m, znovu }));
};
/** Kudy hráč prošel, tam už to místo viděl: na plánu města je pak napíchnuté. */
export function pohNaPlanu(G: Hra): { p: Pohled; x: number; z: number }[] {
  const l = G.city.lvl,
    M = G.view.mask;
  return zdejsi()
    .map(p => ({ p, Z: zaberPoh(p.id)! }))
    .filter(q => {
      if (!q.Z) return false;
      const x = Math.floor(q.Z.x),
        z = Math.floor(q.Z.z);
      return l.in(x, z) && [0, 4, 8].some(d => l.in(x, z + d) && M[l.i(x, z + d) * 4 + 1] > 60);
    })
    .map(q => ({ p: q.p, x: Math.floor(q.Z.x), z: Math.floor(q.Z.z) }));
}

// ——— obrázky ———
const PAM = new Map<string, string>(),
  CEKA = new Map<string, Promise<string>>();
let rada: Promise<unknown> = Promise.resolve(),
  uklizeno = false;
const doTextu = (k: HTMLCanvasElement) => {
    const u = k.toDataURL('image/webp', 0.84);
    // Safari webp neumí zapsat a potichu vrátí mnohem větší PNG
    return u.startsWith('data:image/webp') ? u : k.toDataURL('image/jpeg', 0.84);
  },
  chvilku = () => new Promise<void>(r => setTimeout(r, 24));
/** Obrázek z paměti, z disku, nebo nově nakreslený. Kreslí se po jednom, ať hra mezi nimi stačí dýchat. */
function obraz(k: string, kresli: () => Promise<HTMLCanvasElement> | null): Promise<string> {
  const kl = S.seed + '/' + k;
  if (PAM.has(kl)) return Promise.resolve(PAM.get(kl)!);
  if (!CEKA.has(kl)) {
    if (!uklizeno) {
      uklizeno = true;
      void uklidObrazky();
    }
    const p = (async () => {
      let u = await obrazek(k);
      if (!u) {
        const minuly = rada;
        let hotovo = () => {};
        rada = new Promise<void>(r => (hotovo = r));
        await minuly;
        await chvilku();
        try {
          const c = await kresli();
          if (c) {
            u = doTextu(c);
            void ulozObrazek(k, u);
          }
        } finally {
          hotovo();
        }
      }
      if (u) PAM.set(kl, u);
      return u || '';
    })();
    CEKA.set(kl, p);
    void p.finally(() => CEKA.delete(kl));
  }
  return CEKA.get(kl)!;
}
/** pod čím se ukládají staré fotky */
const TEHDY = 'tehdy2/';
/** Jak to tam vypadalo. */
export const obrazTehdy = (G: Hra, id: string) =>
  obraz(TEHDY + id, () => {
    const Z = zaberPoh(id);
    // ve verzích 2.24.27 a 2.24.28 se staré fotky uložily bez domů: nakreslí se znovu a ty vadné zmizí
    void smazObrazek('t' + id);
    // a do 2.26.0 na nich chyběl minaret, voda u přehrady a tramvaj byla vrak už tenkrát
    void smazObrazek('tehdy/' + id);
    if (!Z) return null;
    // město a jeho fotka jsou dva kusy práce: mezi nimi se hra stihne nadechnout
    const E = zaMlada(POHLED[id].m);
    return chvilku().then(() => fotoTehdy(G.e, E, Z, POHLED[id], SIRKA, VYSKA));
  });
/** Jeho fotka. Když ji nemá s sebou (hra přenesená jinam), vyfotí se to město znovu, jak stojí. */
export const obrazTed = (G: Hra, id: string) =>
  obraz('n' + id, () => {
    const Z = zaberPoh(id),
      c = S.cities[POHLED[id].m];
    return Z && c ? fotoZnovu(G.e, postav(c), Z, SIRKA, VYSKA, !!zaznam(id)?.s) : null;
  });
/** Jeho první fotka, ještě za tmy. Zůstala po tom, co to místo vyfotil znovu za světla. */
export const obrazPred = (G: Hra, id: string) =>
  obraz('p' + id, () => {
    const Z = zaberPoh(id),
      c = S.cities[POHLED[id].m];
    return Z && c ? fotoZnovu(G.e, postav(c), Z, SIRKA, VYSKA, false) : null;
  });
/** Který ze tří snímků: pohlednice, jeho první za tmy, jeho poslední. */
export type Snimek = 't' | 'p' | 'n';
/** Co je vlevo ve dvojici: stará pohlednice, nebo jeho první večer. */
export const vlevo = (id: string): Snimek => (zaznam(id)?.m && zaznam(id)?.p != null ? 'p' : 't');
export const obrazS = (G: Hra, id: string, s: Snimek) => (s === 'n' ? obrazTed(G, id) : s === 'p' ? obrazPred(G, id) : obrazTehdy(G, id));
/** Už nakreslený obrázek hned, bez čekání. */
export const hned = (id: string, s: Snimek | boolean = false) =>
  PAM.get(S.seed + '/' + (s === true || s === 'n' ? 'n' : s === 'p' ? 'p' : TEHDY) + id) || '';

// ——— fotka ———
/** Cvakne to, co je zrovna před kamerou, a zapíše dvojici. */
export const cvakni = (G: Hra, id: string): string => zapisFotku(G, id, doTextu(fotoTed(G.e, zaberPoh(id)!, SIRKA, VYSKA)));
/** Hotový snímek patří do alba. Ten první, ještě za tmy, zůstane vedle něj. */
export function zapisFotku(G: Hra, id: string, u: string): string {
  const p = POHLED[id],
    q = zaznam(id)!,
    znovu = q.t != null;
  const kl = S.seed + '/',
    bylo = PAM.get(kl + 'n' + id),
    zapisNovy = () => void ulozObrazek('n' + id, u);
  if (znovu && !q.s && q.p == null) {
    // první večer se nepřepíše: nejdřív se schová, teprve potom přijde na jeho místo nový
    q.p = q.t;
    q.m = 1;
    if (bylo) {
      PAM.set(kl + 'p' + id, bylo);
      void ulozObrazek('p' + id, bylo);
      zapisNovy();
    } else
      void obrazek('n' + id)
        .then(v => (v ? (PAM.set(kl + 'p' + id, v), ulozObrazek('p' + id, v)) : undefined))
        .then(zapisNovy, zapisNovy);
  } else zapisNovy();
  PAM.set(kl + 'n' + id, u);
  q.t = dayN();
  if (svitiTed(p.m)) q.s = 1;
  vyfoceno(id);
  stat('fotky');
  if (!znovu) {
    stat('dvojice');
    zapis('foto', p.cs + ': tehdy a teď');
    G.xp(Math.round(40 * (1 + S.lvl * 0.12)));
  }
  G.pass(5);
  G.save();
  return u;
}

// ——— doma na zdi ———
/** Pověsí dvojici. Vrátí, co to doma udělalo. */
export function poves(G: Hra, id: string): string {
  const p = POHLED[id],
    q = zaznam(id);
  if (!q || q.v || q.t == null) return '';
  q.v = naZdi().length + 1;
  stat('povesene');
  // celý kraj na zdi se počítá hned s poslední fotkou, ne až se pověsí i ty ostatní
  if (krajCely(p.kraj)) G.xp(120);
  if (p.ef === 'lide') {
    q.l = 2 + (hash(id + S.seed) % 3);
    const N: string[] = [];
    prijedou(id, N);
    return N[0] || `Z města ${pohMesto(p).cs} se k tobě někdo chystá`;
  }
  if (p.ef === 'pisen') {
    const P = (S.pasky ||= []);
    if (!P.includes(p.kraj)) {
      P.push(p.kraj);
      zapis('music', 'Kazeta: ' + KRAJ[p.kraj].cs);
      const hraje = prehravac(G);
      if (hraje) G.hrajKazetu(p.kraj);
      return `Vzadu v rámečku byla kazeta: ${KRAJ[p.kraj].cs}${hraje ? '' : '. Pustíš ji na magneťáku'}`;
    }
  }
  return 'Doma je zas o něco veseleji';
}
/** Dorazí, kdo se na cestu chystal, pokud je doma místo. */
function prijedou(id: string, N: string[]) {
  const q = zaznam(id)!,
    n = domuLide(q.l!, N, pohMesto(POHLED[id]).cs + ': ');
  // kdo se nevešel, čeká dál, až bude doma další byt
  q.l! -= n;
  if (q.l! <= 0) delete q.l;
}
/** Den: lidé z pohlednic dojedou, jakmile je pro ně doma byt. Po jednom městě za den. */
export function denPohlednic(N: string[]) {
  const id = Object.keys(S.poh || {}).find(k => S.poh![k].l && POHLED[k]);
  if (id && domov()) prijedou(id, N);
}
/** O kolik víc zábavy je doma, když se je na co dívat. */
export const zabavaZdi = () => naZdi().filter(p => p.ef !== 'lide').length * 0.12;
/** Kolikrát dál je o domově slyšet: kdo z kraje přijel, píše domů. */
export const slysetZdi = () => 0.05 * naZdi().filter(p => p.ef === 'lide' && !zaznam(p.id)?.l).length;
/** Celý kraj už visí? */
export const krajCely = (kraj: string) => {
  const L = POHLEDY.filter(p => p.kraj === kraj);
  return L.length > 0 && L.every(p => zaznam(p.id)?.v);
};
/** Jsem doma, kde zeď visí? Osady ji nemají. */
export const doma = (G: Hra) => !!G.floor && G.isHome() && cityS().id === domov();
