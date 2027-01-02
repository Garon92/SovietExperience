// POZOR, PROZRAZUJE: záhada zítřejších novin. Dva výtisky, které se liší jediným oknem, a co se stane, když hráč to okno rozsvítí.
// Nikdo ji nezadává a nic nehlídá čas: první výtisk leží v jedné veřejné budově, druhý v další, do které hráč ve stejném městě přijde.
import { S, add, dayN, mk, type City } from '../core/state';
import { hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { jeMale, kMestu } from '../data/mista';
import { bytyPatra, jeByty, jeDum, obytny } from '../world/domy';
import { Floor } from '../world/interior';
import type { Bld } from '../world/panelak';
import type { VyjevyMesta } from '../world/vyjevy';
import { adresa, cile, maVchod } from './adresa';
import { zapis } from './denik';
import { fk, hk } from './klice';
import type { Game } from './game';

export interface VydS {
  /** město, kde to je */ m: string;
  /** patra s výtisky */ a: string;
  b?: string;
  /** který výtisk už hráč četl: 1 první, 2 druhý */ r: number;
  /** okno, kterým se liší */ o?: string;
  /** ten dům na fotce: kolik pater má který vchod. Poslední výtisk si hráč přečte i ve vlaku nebo v jiném městě */ v?: number[];
  /** kde za ním stojí svíčka: dlaždice, natočení a přesné místo */ p?: [number, number, number, number, number];
  /** dveře toho bytu: kdo za nimi byl, nechal je otevřené */ dv?: string;
  /** 0 čte, 1 ví které okno, 2 svíčka hoří, 3 noviny leží doma, 4 konec */ k: 0 | 1 | 2 | 3 | 4;
  d?: number;
}
/** Veřejné domy, ve kterých je místnost, kam se noviny hodí. */
export const S_NOVINAMI = new Set<string>(
  'kulturak nadrazi kotelna skola gastronom kasarna kino urad laborator sklad trznice elektrarna nemocnice poliklinika dul medresa'.split(' ')
);
const verejny = (b: Bld) => !obytny(b) && !jeByty(b) && !jeDum(b) && b.vez == null && b.stanic == null;
const byl = (c: City, b: Bld) => b.tpl.some((_, s) => !!c.houses[hk(b.id, s)]);
/** Je v tomhle městě kde druhý výtisk najít a kde okno rozsvítit? */
const hodiSe = (G: Game, krom: number) =>
  !jeMale(G.c.id) &&
  kMestu(G.c.id) !== 'moskva' &&
  !S.prolog &&
  G.city.blds.some(b => b.id !== krom && verejny(b) && S_NOVINAMI.has(b.kind) && !byl(G.c, b) && maVchod(G, hk(b.id, 0))) &&
  G.city.blds.some(b => obytny(b) && b.floors > 2);
const pater = (b: Bld, s: number) => b.top?.[s] ?? b.floors;
/** Co se o městě už zjistilo: na kterém patře by druhý výtisk opravdu ležel a jestli je kde rozsvítit. Patra se kvůli tomu nestaví dvakrát. */
const ZKUS = new WeakMap<City, { p: Map<string, boolean>; okno?: boolean }>();
const zkus = (c: City) => ZKUS.get(c) || (ZKUS.set(c, { p: new Map() }), ZKUS.get(c)!);
/** Leží druhý výtisk v jiném domě, kam hráč ještě nepřišel? Patro se na zkoušku postaví: místnost může být malá nebo plná. */
function jeDruhy(G: Game, krom: number): boolean {
  const c = G.c,
    Z = zkus(c).p;
  for (const b of G.city.blds)
    if (b.id !== krom && verejny(b) && S_NOVINAMI.has(b.kind) && !byl(c, b))
      for (let s = 0; s < b.tpl.length; s++) {
        if (!maVchod(G, hk(b.id, s))) continue;
        for (let f = 0; f < pater(b, s); f++) {
          const id = [b.id, s, f].join('/');
          if (!Z.has(id)) {
            const F = new Floor(b, s, f, c.seed, {
              gone: c.gone,
              kraj: c.kraj,
              ...(G as any).svetlaPatra(b.id, s, f),
              vyjevy: { bylo: Object.keys(c.vyv || {}), dej: 'zpravy2' }
            });
            Z.set(id, F.vyjev?.v.i === 'zpravy2');
            F.dispose();
          }
          if (Z.get(id)) return true;
        }
      }
  return false;
}
/** Patra postavená jen na zkoušku se na příběh už neptají. */
let zkousi = false;
/** Dá se ten příběh v tomhle městě dojít do konce? Kde ne, tam se první výtisk vůbec nenajde a počká na jiné město. */
function dojdeSe(G: Game, krom: number): boolean {
  // ulice se může teprve stavět: bez ní se okno vybrat nedá a nic se z toho neusoudí
  if (zkousi || !G.view?.shells?.some(s => s.b === G.city.blds[s.b.id])) return false;
  zkousi = true;
  try {
    return (zkus(G.c).okno ??= !!vyberOkno(G)) && jeDruhy(G, krom);
  } finally {
    zkousi = false;
  }
}
/** Od kterého dne se na první výtisk dá narazit. */
const OD_DNE = 4;
/** Co o výjevech na tomhle patře rozhodlo město: který tu už jednou byl, které patří jinam a který má přednost. */
export function vyjevyMesta(G: Game, b: number, sec: number, f: number): VyjevyMesta {
  const c = G.c,
    id = [b, sec, f].join('/'),
    bylo: string[] = [];
  let muj: [string, number] | undefined;
  for (const [i, [kde, room]] of Object.entries(c.vyv || {})) kde === id ? (muj = [i, room]) : bylo.push(i);
  const V = S.vyd;
  return {
    muj,
    bylo,
    dej: muj
      ? undefined
      : !V
        ? dayN() >= OD_DNE && !c.vyv?.zpravy && hodiSe(G, b) && dojdeSe(G, b)
          ? 'zpravy'
          : undefined
        : V.m === c.id && !V.k && !c.vyv?.zpravy2 && +V.a.split('/')[0] !== b
          ? 'zpravy2'
          : undefined
  };
}
/** Patro se právě postavilo: výjev na něm zůstane a jinde ve městě se už nezopakuje. */
export function zapisVyjev(c: City, F: Floor) {
  if (F.vyjev) (c.vyv ||= {})[F.vyjev.v.i] ??= [F.lvl.id, F.vyjev.room];
}
/** Hráč výjev poprvé uviděl. Okno, kterým se výtisky liší, se vybere hned: od téhle chvíle je ten byt držený a příběh má konec. */
export function videlNoviny(G: Game, i: string, id: string) {
  const V = S.vyd,
    b = +id.split('/')[0];
  if (i === 'zpravy' && !V && hodiSe(G, b) && dojdeSe(G, b)) {
    const o = vyberOkno(G);
    // bez okna zůstanou jen divné noviny a příběh začne jinde
    if (o) S.vyd = { m: G.c.id, a: id, r: 0, k: 0, ...o };
  }
  if (i === 'zpravy2' && V) V.b = id;
}
const okna = (G: Game, b: number) => G.view.shells.find(s => s.b.id === b)?.wins || [];
/** Prázdný byt s oknem do ulice, do kterého se dá dojít. Patro se na zkoušku postaví, ať tam svíčka opravdu má kde stát. */
function vyberOkno(G: Game): Pick<VydS, 'o' | 'p' | 'dv'> | null {
  const c = G.c,
    r = rng(hash(c.seed + '/vydani')),
    ma = new Set(cile(G as never).map(q => q.k)),
    L: [string, Bld, number, number, number][] = [];
  for (const b of G.city.blds)
    if (obytny(b))
      b.tpl.forEach((_, s) => {
        if (c.houses[hk(b.id, s)]?.mine || !maVchod(G, hk(b.id, s))) return;
        for (let f = 1; f < pater(b, s) - 1; f++)
          for (const n of bytyPatra(b, s, f)) {
            const k = fk(b.id, s, f, n);
            if (G.occ(b.id, s, f, n) === 'nic' && !c.own.includes(k) && !ma.has(k) && !c.adr?.[k] && !c.gone?.['byt|' + k]) L.push([k, b, s, f, n]);
          }
      });
  for (const [o, b, s, f, n] of r.shuf(L).slice(0, 30)) {
    const W = okna(G, b.id).filter(w => w.sec === s && w.floor === f && w.flat === n);
    if (!W.length) continue;
    const F = new Floor(b, s, f, c.seed, { gone: c.gone, kraj: c.kraj, ...(G as any).svetlaPatra(b.id, s, f) }),
      l = F.lvl;
    let p: VydS['p'];
    if (!F.flats.find(q => q.n === n)?.brick)
      for (const w of W) {
        const x = w.n ? l.ox + l.w - 1 : Math.floor(w.x),
          z = w.n ? Math.floor(w.z) : l.oz + l.h - 1;
        if (Math.abs(w.n ? w.x - x - 1 : w.z - z - 1) > 0.3 || !l.in(x, z) || !l.free(x, z)) continue;
        const R = F.room(x, z),
          ry = w.n ? -Math.PI / 2 : Math.PI;
        if (R?.flat !== n || ['koupelna', 'lodzie', 'spiz'].includes(R.type) || !F.polozka(R, 'svicka', x, z, ry)) continue;
        p = [x, z, ry, w.n ? x + 0.5 : w.x, w.n ? w.z : z + 0.5];
        break;
      }
    const dv = l.doors.find(d => d.kind === 'byt' && d.flat === n)?.id;
    F.dispose();
    if (p) return { o, p, dv };
  }
  return null;
}
/** Kterým oknem se výtisky liší. Když ve městě žádné není, příběh ho pustí a může začít jinde. */
export function oknoVydani(G: Game): string | undefined {
  const V = S.vyd!;
  if (!V.o) Object.assign(V, vyberOkno(G) || {});
  if (!V.o) {
    delete S.vyd;
    return;
  }
  const b = V.o && !V.v && V.m === G.c.id ? G.city?.blds[+V.o.split('/')[0]] : undefined;
  if (b?.tpl) V.v = b.tpl.map((_, s) => pater(b, s));
  return V.o;
}
/** Kolik pater má který vchod domu na fotce. */
export const dumNaFotce = (): number[] => {
  const V = S.vyd!,
    [, s, f] = V.o!.split('/').map(Number);
  return V.v || Array.from({ length: s + 1 }, () => f + 2);
};
/** Otevřel výtisk. Poslední až ve chvíli, kdy ho má opravdu před sebou. */
export function cetl(n: 1 | 2 | 3) {
  const V = S.vyd!;
  if (n === 3) {
    if (V.k !== 3) return;
    V.k = 4;
    add(S.inv, mk('noviny', 1));
    zapis('note', 'Noviny za dveřmi. Tentokrát datum sedí');
    return;
  }
  if (!(V.r & n)) zapis('note', n === 1 ? 'Zítřejší noviny, první vydání' : 'Zítřejší noviny, druhé vydání');
  V.r |= n;
}
/** Našel okno, které svítí jen na jednom z nich. */
export function naselOkno(G: Game) {
  const V = S.vyd!;
  if (V.k || !V.o) return;
  V.k = 1;
  if (V.dv) G.c.doors[V.dv] = 1;
  const kde = adresa(G, V.o, true);
  zapis('window', `Jen na druhém vydání svítí okno: ${kde}`);
  G.c.tips.push({ key: V.o, ic: 'window', co: 'na fotce tu svítí' });
  G.xp(20);
  G.save();
}
/** Do bytu se svíčkou se nikdo nenastěhuje a nikdo v něm není. */
export const drziVyd = (c: City, k: string) => S.vyd?.o === k && S.vyd.m === c.id;
/** Svítí v tom okně hráčova svíčka? */
export const svitiVyd = (c: City, k: string) => !!S.vyd && S.vyd.k >= 2 && S.vyd.m === c.id && S.vyd.o === k;
/** Svíčka za oknem patří k patru, jakmile hráč ví, které okno to je. */
export function svickaVydani(c: City, b: number, sec: number, f: number): { p: NonNullable<VydS['p']>; on: boolean } | undefined {
  const V = S.vyd;
  return V?.p && V.k && V.m === c.id && V.o!.startsWith([b, sec, f, ''].join('/')) ? { p: V.p, on: V.k >= 2 } : undefined;
}
async function zapal(G: Game) {
  const V = S.vyd!;
  if (V.k !== 1 || G.lock) return;
  G.lock = true;
  G.me.face(V.p![0], V.p![1]);
  G.me.play('search');
  audio.sfx('zapalka');
  const ok = await G.ui.busy(1500, 'Zapaluju svíčku');
  G.lock = false;
  G.me.play('idle');
  if (ok === false || G.mode !== 'volno') return;
  V.k = 2;
  V.d = dayN();
  G.c.tips = G.c.tips.filter(t => t.key !== V.o || t.ic !== 'window');
  G.rebuild();
  G.lit();
  G.pass(3);
  G.moodNow(2.4);
  G.xp(20);
  G.ui.toast('Z ulice je to okno vidět. Jako na fotce', 'window', 2);
  G.save();
}
/** Ráno doma: noviny někdo strčil pod dveře. */
export function denVydani(G: Game, N: string[]) {
  const V = S.vyd;
  if (V?.k !== 2 || dayN() <= V.d! || !G.isHome()) return;
  V.k = 3;
  N.push('Pod dveřmi zašustil papír');
}
export interface ZnackaV {
  p: [number, number];
  ic: string;
  l: string;
  t: string;
  f: () => void;
}
/** Co jde s novinami dělat na patře, kde hráč stojí. */
export function vydaniTu(G: Game): ZnackaV | null {
  const V = S.vyd,
    F = G.floor;
  if (!V || !F) return null;
  if (V.k === 3 && G.isHome()) {
    const d = F.lvl.doors.find(d => d.kind === 'byt' && d.flat === G.c.base.flat);
    return {
      p: d ? [d.x + 0.5, d.z + 0.5] : [G.me.px, G.me.pz],
      ic: 'note',
      l: 'Noviny pode dveřmi',
      t: 'Nikdo je sem nenosil.',
      f: () => void G.ui.vydani(3)
    };
  }
  if (V.m !== G.c.id) return null;
  const id = F.lvl.id;
  if (V.k === 1 && V.o!.startsWith(id + '/') && G.visRooms.has(F.room(V.p![0], V.p![1])?.id ?? -1))
    return { p: [V.p![3], V.p![4]], ic: 'svicka', l: 'Zapálit', t: 'Na okně stojí svíčka. Ještě ji nikdo nezapálil.', f: () => void zapal(G) };
  const n = id === V.a ? 1 : id === V.b ? 2 : 0,
    R = F.vyjev?.room;
  if (!n || V.k > 1 || R == null || !G.visRooms.has(R) || !F.rooms[R].seen) return null;
  const P = F.puts
      .filter(p => (p.k as string) === 'noviny_stoh' && p.room === R)
      .sort((a, b) => Math.hypot(a.x - G.me.px, a.z - G.me.pz) - Math.hypot(b.x - G.me.px, b.z - G.me.pz))[0],
    q = F.rooms[R];
  return {
    p: P ? [P.x, P.z] : [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2],
    ic: 'note',
    l: V.r & (n ^ 3) && !V.k ? 'Porovnat noviny' : 'Přečíst noviny',
    t: V.r & (n ^ 3) ? 'Jeden výtisk už máš. Polož je vedle sebe.' : 'Zítřejší noviny.',
    f: () => void G.ui.vydani(n as 1 | 2)
  };
}
