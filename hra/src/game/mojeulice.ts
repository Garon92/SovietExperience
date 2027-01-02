// Vlastní ulice: hráč si před domem rozmístí lampy, lavičky, stromy a sochy. Čím hezčí ulice, tím víc lidí
// přijde bydlet i nakupovat a tím líp se tam žije. Co tam kdysi přibylo samo, jde přestavět taky.
import type { Hra } from './base';
import { S, add, mk, stat, type City } from '../core/state';
import { tma } from './nebe';
import { DLAZBY, LAKA_LINKA, STUPNE_U, ULICE, cenaU } from '../data/ulice';
import { STROMY, UKLID, ZBUDE_VAGON } from '../data/vyroba';
import { PROPS, propBox, stojiV, type PropDef, type PropKind } from '../world/props';
import { dropProp, klicVeci, type Estate, type Prop } from '../world/estate';
import { key as klicPole } from './yard';
import { pridej, rozdelej, rozsvitLampu, zhasniLampu } from '../world/pridane';
import { maDomov, zatemneno } from './svet';
import { CENA_RETEZU } from './retez';
import { presunKram } from './kram';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import type { P2 } from '../world/level';
import { jmenoDomu } from '../world/domy';
import { odpracuj, stranou } from './prace';
import { jeZastavka, mrizka, trasaU } from '../world/linka';
import { zmenaZastavek } from './linka';
type G = Hra;
/** Jedna postavená věc: druh, střed, natočení, semínko podoby, jestli patřila městu, a číslo, které jí zůstane, i když se přestěhuje. */
export type VecU = [k: string, x: number, z: number, ry: number, seed: number, mest?: 0 | 1, id?: number];
export interface VRuceU {
  k: PropKind;
  seed: number;
  txt?: string;
  novy?: boolean;
  /** stála tu už před hráčem: rozebere se na míň, než stojí nová */ mest?: 1;
  /** číslo věci a do kdy je vybraná: zvednutím se nic znovu neurodí */ id?: number;
  vybrana?: number;
  /** kde to stálo, ať se to dá vrátit */ odkud?: {
    x: number;
    z: number;
    ry: number;
    klic?: string;
    byl?: [number, number, number] | [number, number];
    kram?: 1;
    /** dárek od hlasu: stěhuje se celý a nerozebírá se */ dar?: string;
    mesto?: () => void;
  };
}
/** Jak daleko od domovních dveří je to ještě vlastní ulice. */
export const DOSAH = 46;
export const dvereU = (c: City, E: Estate) => E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out;

// ——— krása ———
/** Kolik která věc ulici přidá: druhý stejný kus polovinu, třetí čtvrtinu, další už nic. Dlažba se počítá po dlaždicích. */
export function krasa(c: City): number {
  const n: Record<string, number> = {};
  let b = 0;
  for (const [k] of c.ulice || []) {
    const q = (n[k] = (n[k] || 0) + 1),
      d = ULICE[k];
    if (d) b += DLAZBY.has(k) ? (q <= 24 ? d.b : 0) : q > 3 ? 0 : d.b / 2 ** (q - 1);
  }
  // pětiny a čtvrtiny se sčítají v tom pořadí, v jakém věci stojí: haléř ze zaokrouhlení nesmí sebrat ani dát celý bod
  return Math.floor(b + 1e-6);
}
/** Kolik krásy by přidal další takový kus. */
export function pridaU(c: City, k: string): number {
  const n = (c.ulice || []).filter(v => v[0] === k).length;
  return DLAZBY.has(k) ? (n < 24 ? ULICE[k].b : 0) : n > 2 ? 0 : ULICE[k].b / 2 ** n;
}
export const stupenU = (c?: City): number => (c?.ulice?.length ? STUPNE_U.filter(([n]) => krasa(c) >= n).length - 1 : 0);
/** O kolik víc lidí přijde do krámu a přibude sousedů. */
export const lakaU = (c?: City) => 1 + stupenU(c) * 0.06 + (c?.linka && !c.linka.ne ? LAKA_LINKA : 0);
export const maVec = (c: City | undefined, k: string) => !!c?.ulice?.some(v => v[0] === k);
export const smiPostavit = (c: City, k: string) => (ULICE[k].od || 0) <= stupenU(c);

// ——— ve městě ———
/**
 * Elektrické lampy jsou natažené ze sklepa: svítí v noci a jen když je v domě proud a pojistky jsou nahozené. Lucerna si vystačí sama.
 * Při zatemnění zhasnou s městem a po odvolání zase naskočí; malá lucerna z dálky vidět není.
 */
export const sviU = (c: City, k: string, ted = false) => !ULICE[k]?.sv || (jeTma(ted) && (k === 'lucerna' || (proudDoma(c) && !zatemneno(c.id))));
export const proudDoma = (c: City) => {
  const h = c.houses[c.base.b + '/' + c.base.sec];
  return !!h?.el && !((h.tma || 0) > S.t);
};
/** Lampy se řídí světlem nad městem, ne hodinami: na severu svítí v zimě i dopoledne. Co už svítí, zhasne až za většího světla, takže neblikají. */
const jeTma = (sviti: boolean) => tma() > (sviti ? 0.3 : 0.4);
function vloz(c: City, E: Estate, v: VecU): Prop | null {
  if (!PROPS[v[0] as PropKind]) return null;
  const p = E.props[pridej(E, v[0], v[1], v[2], v[3], { on: sviU(c, v[0]) })];
  p.seed = v[4];
  p.ul = v;
  p.vl = true;
  return p;
}
/** Postaví všechno, co si hráč rozmístil. Volá se dřív než věci, které si místo hledají samy. */
export function postavUlici(c: City, E: Estate) {
  // starší hra si pamatovala vybrané věci podle pořadí, a to se u přidaných měnilo: platilo by pro něco jiného
  for (const k of Object.keys(c.venku || {})) if (/^v:\d+$/.test(k) && +k.slice(2) >= (E.stale ?? Infinity)) delete c.venku![k];
  for (const v of c.ulice || []) {
    v[6] ||= cisloU(c);
    vloz(c, E, v);
  }
}
const cisloU = (c: City) => (c.uid = (c.uid || 0) + 1);
/** Hra se zavřela s věcí v ruce: stojí zase tam, odkud ji hráč zvedl. */
export function vratZRuky(c: City) {
  const q = c.vruceU;
  delete c.vruceU;
  if (q?.v && !c.ulice?.some(v => v[6] === q.v![6])) (c.ulice ||= []).push(q.v);
  if (q?.g && c.gone) delete c.gone[q.g];
}
/**
 * Vybraná věc se rozebrala: kdo si ji ze stejného materiálu postaví znovu, ten na další úrodu čeká, kolik mu zbývalo.
 * Vrátí krok zpět.
 */
export function pamatujVybrane(c: City, k: string, od?: number): () => void {
  if (!ULICE[k] || !od || od <= S.t) return () => {};
  const z: [string, number] = [k, od];
  c.vybr = [...(c.vybr || []).filter(q => q[1] > S.t), z];
  return () => void (c.vybr = c.vybr?.filter(q => q !== z));
}
/** Do kdy bude čekat na úrodu kus, který hráč postaví teď. */
export const cekaNaUrodu = (c: City, k: string): number => Math.max(0, ...(c.vybr || []).filter(q => q[0] === k && q[1] > S.t).map(q => q[1]));
/** Večer se ulice rozsvítí a ráno zhasne, lampa po lampě od domu dál. */
let dalsiS = 0;
export function svitUlice(G: G, dt: number) {
  if ((dalsiS -= dt) > 0 || !G.city || !G.c?.ulice?.length) return;
  dalsiS = 0.4;
  const o = dvereU(G.c, G.city),
    L = G.city.props.filter(p => p.ul && !p.off && ULICE[p.k]?.sv && !!p.on !== sviU(G.c, p.k, !!p.on));
  if (!L.length || !o) return;
  const p = L.reduce((a, b) => (Math.hypot(b.x - o[0], b.z - o[1]) < Math.hypot(a.x - o[0], a.z - o[1]) ? b : a));
  if (p.on) zhasniLampu(G.city, p);
  else rozsvitLampu(G.city, p);
  G.view.rechunk(p);
  G.outLamps();
  if (p.on && !G.floor && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < 22) audio.sfx('light_on', { vol: 0.22 });
}
type Q4 = [number, number, number, number];
/** Celý půdorys věci jako obdélník od–do. */
const krizem = (p: Prop): Q4 => {
  const { x, z, w, h } = propBox(p);
  return [x, z, x + w, z + h];
};
/** Proč to sem nejde. `x`, `z` je střed věci. */
export function smiU(G: G, k: PropKind, x: number, z: number, ry: number): string {
  const E = G.city,
    L = E.lvl,
    d = PROPS[k] as PropDef,
    o = dvereU(G.c, E),
    { x: X, z: Z, w, h } = propBox({ k, x, z, ry } as Prop),
    dl = DLAZBY.has(k),
    kryje = (R: Q4[] | undefined) => (R || []).some(q => X < q[2] && X + w > q[0] && Z < q[3] && Z + h > q[1]),
    Y = G.yard;
  if (X < 1 || Z < 1 || X + w >= E.w - 1 || Z + h >= E.h - 1) return 'Tady už město končí';
  if (!o || Math.hypot(x - o[0], z - o[1]) > DOSAH) return 'Tohle už není tvoje ulice';
  if (kryje(E.voda as Q4[])) return 'Tady je voda';
  if (kryje(E.koleje as Q4[])) return 'Tudy jezdí vlaky';
  // po mrtvém městě nikdo nejezdí: postavit se na silnici dá totéž co stroje, ale kořeny asfalt nepustí
  if (ULICE[k]?.g === 'zelen' && k !== 'budka_ptaci' && k !== 'labut' && kryje(E.roads as Q4[])) return 'Na silnici nic neporoste';
  for (let j = Z; j < Z + h; j++)
    for (let i = X; i < X + w; i++) {
      if (E.heaps.some(q => i >= q.x && i < q.x + 3 && j >= q.z && j < q.z + 3)) return 'Tady je halda';
      if (Y?.at.has(klicPole(i, j))) return 'Tady stojí stroj nebo pás';
      if (L.solid[L.i(i, j)] || L.vozy?.has(L.i(i, j))) return 'Tady už něco stojí';
      if ((d.solid || d.kraje) && E.entries.some(q => Math.abs(q.out[0] - i) < 1.5 && Math.abs(q.out[1] - j) < 1.5)) return 'Tudy se chodí domů';
      if (stojiV({ k, x, z, ry }, i, j) && [G.me, ...G.units].some(u => u && u.st !== 'mrtvy' && u.x === i && u.z === j)) return 'Někdo tu stojí';
    }
  // hned u zdi: vysoké věci by prorostly okapem a u vlastních dveří stojí dříví, lopata a lucerna
  if (!dl && (d.solid || ULICE[k]?.g === 'zelen')) {
    const u = E.blds.find(b => X < b.x + (b.dir ? b.D : b.L) + 1 && X + w > b.x - 1 && Z < b.z + (b.dir ? b.L : b.D) + 1 && Z + h > b.z - 1);
    if (u && d.h > 2.4) return 'Moc blízko domu, zavadí o střechu';
    if (u && u.id === E.entries.find(e => e.out === o)?.b && (u.dir ? Z < o[1] + 5 && Z + h > o[1] - 4 : X < o[0] + 5 && X + w > o[0] - 4))
      return 'Tady u dveří je dříví a nářadí';
  }
  // pod křídla na sloupu se vejde lavička, strom ani lampa ne
  if (d.h > 2.4 && E.props.some(p => !p.off && (PROPS[p.k] as PropDef).jadro && kryje([krizem(p)]))) return 'Zavadilo by to o křídla';
  // co leží na zemi, přes sebe nesmí; na dlažbě stát jde
  const lezi = E.props.some(p => {
    if (p.off || !p.ul || PROPS[p.k].solid || (DLAZBY.has(p.k) && !dl)) return false;
    const q = propBox(p);
    return X < q.x + q.w && X + w > q.x && Z < q.z + q.h && Z + h > q.z;
  });
  if (lezi) return dl ? 'Dlažba tu už je' : 'Tady už něco stojí';
  return '';
}
/** Zahradil by si cestu od dveří do města, nebo sám sebe? Hledá cestu, proto až při kliknutí. */
export function zahradi(G: G, k: PropKind, x: number, z: number, ry: number): string {
  const d = PROPS[k] as PropDef,
    p = { k, x, z, ry } as Prop;
  // brána nestojí v cestě celá, její sloupy ale ano
  if (!d.solid && !d.kraje) return '';
  const E = G.city,
    L = E.lvl,
    o = dvereU(G.c, E),
    C = kamU(E);
  if (!o) return '';
  const { x: X, z: Z, w, h } = propBox(p),
    zmena: number[] = [],
    // jak daleko od cíle se dá dojít
    kon = () => C.map(s => (([x, z]) => Math.hypot(x - s[0], z - s[1]))((L.path(o as P2, s, { near: true, max: 40000 }) || []).at(-1) || o)),
    a = kon(),
    // sám hráč projde i zábranami a škvírou u stroje; kdo už teď domů netrefí, tomu věc nic nezavře
    domu = () => !!G.floor || !G.me || !!L.mine(() => L.path([G.me.x, G.me.z], o as P2, { max: 40000 })),
    doma = domu(),
    D = L.dosah(o[0], o[1]),
    // vchody, ke kterým se teď dojde: k žádnému se cesta nesmí zavřít
    V = E.entries.filter(e => L.in(e.out[0], e.out[1]) && D[L.i(e.out[0], e.out[1])]);
  for (let j = Z; j < Z + h; j++)
    for (let i = X; i < X + w; i++)
      if (!L.solid[L.i(i, j)] && stojiV(p, i, j)) {
        L.solid[L.i(i, j)] = 1;
        if (L.stroje) L.stroje[L.i(i, j)] = 2;
        zmena.push(L.i(i, j));
      }
  const zavren = doma && !domu(),
    b = kon(),
    D1 = L.dosah(o[0], o[1]),
    e = V.find(e => !D1[L.i(e.out[0], e.out[1])]);
  for (const i of zmena) {
    L.solid[i] = 0;
    if (L.stroje) L.stroje[i] = 0;
  }
  if (zavren) return 'Zavřelo by tě to tady';
  return b.some((q, i) => q > a[i] + 3) ? 'Tudy vede jediná cesta od domu' : e ? `Zavřelo by to vchod: ${jmenoDomu(E.blds[e.b], e.sec)}` : '';
}
/** Kam se z domu musí dát dojít: k silnici, na trh a k místu, kudy se přichází. */
export const kamU = (E: Estate): P2[] => {
  const t = E.spots.find(s => s.t === 'trh'),
    r = E.roads[0] as unknown as Q4 | undefined;
  return [E.start, t && [t.x, t.z], r && [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]]
    .filter(Boolean)
    .map(p => [Math.round((p as P2)[0]), Math.round((p as P2)[1])]);
};

/**
 * Pod čím si město pamatuje, do kdy je věc vybraná. Pořadí platí jen pro to, co ve městě stojí vždycky; co přibylo, má svoje číslo,
 * nebo se pozná podle místa. Na pařez se sedá zvlášť, ať strom předtím dal cokoliv.
 */
export const klicVenku = (E: Estate, i: number, p: Prop): string =>
  (p.sez
    ? 's:' + p.sez
    : p.ul?.[6]
      ? 'u:' + p.ul[6]
      : p.okl
        ? 'o:' + p.okl
        : p.dar
          ? 'd:' + p.dar
          : E.stale === undefined || i < E.stale
            ? 'v:' + i
            : klicVeci(E, i)) + (p.k === 'parez' ? ':sed' : '');

// ——— zvednout, postavit, rozebrat ———
/** Dá se s tou věcí hýbat? Vlastní, co přibylo k domu, krám a drobnosti po městě. Vzrostlé stromy ne. */
export const jdeZvednout = (p: Prop): boolean =>
  !p.off &&
  !p.sta &&
  !p.hl &&
  !p.sez &&
  p.okl !== 'vagon' &&
  (!!p.ul || !!p.okl || !!p.dar || !!(p as any).kram || (!!ULICE[p.k] && !!UKLID[p.k] && !STROMY.has(p.k)));
/** Věc pod paprskem myši: `a` je bod na zemi, `b` o metr výš. Vyhrává ta, která je nejblíž k oku. */
export function podMysiU(G: G, a: { x: number; z: number }, b: { x: number; z: number }): Prop | null {
  const o = dvereU(G.c, G.city);
  let naj: Prop | null = null,
    nej = -1;
  if (!o) return null;
  for (const p of G.city.props) {
    if (p.off || Math.abs(p.x - a.x) > 14 || Math.abs(p.z - a.z) > 14 || !jdeZvednout(p) || Math.hypot(p.x - o[0], p.z - o[1]) > DOSAH + 2) continue;
    const q = propBox(p),
      h = Math.max(0.05, Math.min(PROPS[p.k].h, 9)),
      // tenký sloup se chytá jen za sebe, ne za celou dlaždici vzduchu
      uz = PROPS[p.k].h > 3 && q.w === 1 && q.h === 1 ? 0.14 : 0;
    let od = 0,
      po = h;
    for (const [s, d, m, n] of [
      [a.x, b.x - a.x, q.x + uz, q.x + q.w - uz],
      [a.z, b.z - a.z, q.z + uz, q.z + q.h - uz]
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (s < m || s > n) po = -1;
        continue;
      }
      const t0 = (m - s) / d,
        t1 = (n - s) / d;
      od = Math.max(od, Math.min(t0, t1));
      po = Math.min(po, Math.max(t0, t1));
    }
    if (po < od) continue;
    const v = PROPS[p.k].solid ? po : 0;
    if (v > nej) [nej, naj] = [v, p];
  }
  return naj;
}
/** Zmizí z ulice. Světla sousedů zůstanou. */
function pryc(G: G, p: Prop) {
  const E = G.city;
  if (p.on) zhasniLampu(E, p);
  const L = E.lamps;
  G.bezDvora(() => dropProp(E, E.props.indexOf(p)));
  E.lamps = L;
  G.view.rechunk(p);
  G.outLamps();
}
export function zvedniU(G: G, p: Prop): VRuceU | null {
  const c = G.c,
    v: VRuceU = { k: p.k, seed: p.seed, txt: p.txt, odkud: { x: p.x, z: p.z, ry: p.ry } };
  if ((p as any).kram) {
    v.odkud!.kram = 1;
    presunKram(G, null);
    return v;
  }
  if (p.dar) v.odkud!.dar = p.dar;
  else if (p.ul) {
    if (p.ul[5]) v.mest = 1;
    v.id = p.ul[6];
    c.ulice = c.ulice!.filter(q => q !== p.ul);
    c.vruceU = { v: p.ul };
  } else if (p.okl) {
    v.odkud!.klic = p.okl;
    v.odkud!.byl = c.okoli?.[p.okl] || undefined;
  } else {
    // městská lavička: odteď je hráčova
    const i = G.city.props.indexOf(p);
    v.vybrana = c.venku?.[klicVenku(G.city, i, p)];
    c.vruceU = { g: klicVeci(G.city, i) };
    v.odkud!.mesto = G.dropProp(i);
    v.mest = 1;
    return v;
  }
  pryc(G, p);
  return v;
}
/** Jak dlouho se nová věc staví. Dlažba se klade tahem a čas nestojí. */
export const minutU = (k: string) => Math.round(6 + ULICE[k].b * 5);
/** Postaví, co hráč drží. */
export function polozU(G: G, v: VRuceU, x: number, z: number, ry: number, min = 0): boolean {
  const c = G.c,
    E = G.city;
  if (v.novy) {
    // napřed se to postaví, a teprve hotové to stojí
    if (!odpracuj(G as never, min, stranou([S.store, S.inv], cenaU(v.k)))) return false;
  }
  if (v.odkud?.kram) {
    presunKram(G, [x, z, ry]);
    return true;
  }
  let p: Prop | null = null;
  const d = v.odkud?.dar && S.hl?.dary.find(q => q.id === v.odkud!.dar);
  if (v.odkud?.dar) {
    if (!d) return false;
    Object.assign(d, { x, z, ry, m: c.id, muj: 1 });
    G.bezDvora(() => (p = E.props[pridej(E, v.k, x, z, ry, { on: true, txt: v.txt, schr: '' })]));
    p!.dar = d.id;
  } else if (v.odkud?.klic) {
    (c.okoli ||= {})[v.odkud.klic] = [x, z, ry];
    G.bezDvora(() => (p = E.props[pridej(E, v.k, x, z, ry, { on: true, schr: v.odkud!.klic })]));
    p!.okl = v.odkud.klic;
  } else {
    const q: VecU = [v.k, x, z, ry, v.seed, v.mest || 0, v.id || cisloU(c)];
    // město se mezitím postavilo znovu a věc už stojí, kde stála
    if (!v.novy && !c.vruceU) return false;
    delete c.vruceU;
    (c.ulice ||= []).push(q);
    if (v.vybrana) (c.venku ||= {})['u:' + q[6]] = v.vybrana;
    const ceka = v.novy ? cekaNaUrodu(c, v.k) : 0;
    if (ceka) {
      (c.venku ||= {})['u:' + q[6]] = ceka;
      c.vybr!.splice(
        c.vybr!.findIndex(z => z[0] === v.k && z[1] === ceka),
        1
      );
    }
    // na stejném místě mohla kdysi stát uklizená věc stejného druhu
    if (c.gone) delete c.gone[`v|${v.k}|${x.toFixed(1)}|${z.toFixed(1)}`];
    G.bezDvora(() => (p = vloz(c, E, q)));
  }
  G.view.rechunk(p!);
  G.outLamps();
  if (jeZastavka(p!)) zmenaZastavek(G, v.odkud, { x, z });
  if (v.novy) stat('ulice');
  return true;
}
/** Vrátí zvednutou věc přesně tam, kde stála. */
export function vratU(G: G, v: VRuceU) {
  const o = v.odkud;
  if (!o) return;
  if (o.mesto) {
    if (G.c.vruceU) o.mesto();
    delete G.c.vruceU;
    if (jeZastavka(v)) zmenaZastavek(G);
  } else {
    polozU(G, { ...v, novy: false }, o.x, o.z, o.ry);
    // co si místo našlo samo, najde si ho samo i příště: zvednout a vrátit není totéž co přestěhovat
    if (o.klic && o.byl) (G.c.okoli ||= {})[o.klic] = o.byl;
  }
}
export const rozebratNe = (v: VRuceU): string =>
  v.novy
    ? 'Ještě to nestojí'
    : v.odkud?.kram
      ? 'Krám se jen stěhuje'
      : v.odkud?.dar
        ? 'Dárek se na prkna nerozebírá'
        : /^marin/.test(v.odkud?.klic || '')
          ? 'Někdo v ní bydlí'
          : v.odkud?.klic === 'uhli'
            ? 'Tím uhlím se topí'
            : '';
/** Co by zbylo z věci, která stojí na ulici. */
export const zbudeP = (p: { k: string; ul?: Prop['ul']; okl?: string; dar?: string }, c?: City): [string, number][] | undefined =>
  // co hráč přivezl z cest, to se na prkna nerozebírá
  p.dar ? UKLID[p.k] && [] : p.okl === 'vagon' ? ZBUDE_VAGON : p.ul && !p.ul[5] ? sRetezem(p.ul[6], cenaU(p.k), c) : UKLID[p.k];
/** Jde věc ze dvora uklidit? Co patří na stavbu, zůstane stát. Vrátí, co z ní zbude. */
export const uklidit = (p: { k: string; sta?: boolean; ul?: any }) => (p.sta ? undefined : zbudeP(p));
/** Co by z věci zbylo. */
export const zbudeU = (v: VRuceU): [string, number][] =>
  v.odkud?.dar ? [] : v.mest ? UKLID[v.k] || [] : v.odkud?.klic ? UKLID[v.k] || [] : sRetezem(v.id, cenaU(v.k));
/** Na raketě visí světelný řetěz: rozebere se s ní. */
const sRetezem = (id: number | undefined, L: [string, number][], c: City | undefined = S.cities[S.city]): [string, number][] =>
  id && c?.retez === id ? [...L, ...CENA_RETEZU] : L;
/** Věc z ulice je pryč: s raketou zmizel i řetěz a na další se dá pověsit nový. Vrátí krok zpět. */
export function bezRetezu(c: City, id: number | undefined): () => void {
  if (!id || c.retez !== id) return () => {};
  delete c.retez;
  return () => {
    // mezitím visí jiný: tenhle se vrátí do skladu
    if (c.retez) for (const [i, n] of CENA_RETEZU) add(S.store, mk(i, n));
    else c.retez = id;
  };
}
/** Rozebere, co drží: materiál je zpátky ve skladu. */
export function rozeberU(G: G, v: VRuceU): [string, number][] {
  const L = zbudeU(v);
  bezRetezu(G.c, v.id);
  if (v.odkud?.klic) (G.c.okoli ||= {})[v.odkud.klic] = 0;
  delete G.c.vruceU;
  pamatujVybrane(G.c, v.k, v.id ? G.c.venku?.['u:' + v.id] : v.vybrana);
  if (v.id && G.c.venku) delete G.c.venku['u:' + v.id];
  for (const [i, n] of L) add(S.store, mk(i, n));
  if (jeZastavka(v)) zmenaZastavek(G);
  return L;
}
const SVETOVE = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
/** Vlastní zastávka stojí zády k silnici: kterým směrem ji natočit, aby se k ní autobus dostal. Nic = nepomůže to, nebo zvednout nejde. */
export function kSilnici(G: G, p: Prop): number | undefined {
  const o = dvereU(G.c, G.city);
  if (!jdeZvednout(p) || !o || Math.hypot(p.x - o[0], p.z - o[1]) > DOSAH) return undefined;
  const M = mrizka(G.city),
    L = G.city.lvl,
    stoji = (ry: number) => propBox({ ...p, ry }),
    S0 = stoji(p.ry),
    // napřed jen čelem vzad: půdorys zůstane, kde je
    R = SVETOVE.map(r => [r, Math.cos(r - p.ry)] as const)
      .filter(q => q[1] < 0.9)
      .sort((a, b) => a[1] - b[1]);
  return R.find(([ry]) => {
    const q = stoji(ry);
    for (let z = q.z; z < q.z + q.h; z++)
      for (let x = q.x; x < q.x + q.w; x++)
        if (!(x >= S0.x && x < S0.x + S0.w && z >= S0.z && z < S0.z + S0.h) && (!L.in(x, z) || L.solid[L.i(x, z)])) return false;
    return !!trasaU(G.city, { x: p.x, z: p.z, ry }, M);
  })?.[0];
}
/** Otočí zastávku na místě k silnici. Vrátí, kde v seznamu věcí teď je, nebo −1, když to nejde. */
export function otocKSilnici(G: G, p: Prop): number {
  const ry = kSilnici(G, p),
    v = ry === undefined ? null : zvedniU(G, p);
  if (!v) return -1;
  const { x, z } = p;
  if (smiU(G, v.k, x, z, ry!)) return (vratU(G, v), -1);
  polozU(G, v, x, z, ry!);
  return G.city.props.findIndex(q => jeZastavka(q) && Math.hypot(q.x - x, q.z - z) < 0.1);
}
/** Přibyl ulici stupeň? Řekne to jednou. */
export function novyStupenU(G: G): number {
  const n = stupenU(G.c);
  if (n <= (G.c.uliceMax || 0)) return 0;
  G.c.uliceMax = n;
  G.xp(20 + n * 30);
  zapis('lampaU', `Ulice před domem: ${STUPNE_U[n][1]}`);
  return n;
}
/** Dá se teď zařizovat ulice? */
export function jdeUlice(G: G): boolean {
  if (G.floor || !G.city || !G.me || !maDomov(G.c)) return false;
  const o = dvereU(G.c, G.city);
  return !!o && Math.hypot(G.me.x - o[0], G.me.z - o[1]) < DOSAH + 6;
}
/** Hráč rozdělal oheň: zapíše se, ať hoří i po načtení. */
export function rozdelal(c: City, E: Estate, p: Prop) {
  (c.roz ||= []).push(klicVenku(E, E.props.indexOf(p), p));
  rozdelej(E, p);
}
/** Ohně, které tu hráč rozdělal, zase hoří. */
export function horiDal(c: City, E: Estate) {
  if (c.roz) E.props.forEach((p, i) => p.zhasle && c.roz!.includes(klicVenku(E, i, p)) && rozdelej(E, p));
}
