// POZOR, PROZRAZUJE: jak si město pamatuje, co v něm hráč udělal
// Kdo napsal lístek, bydlí od té chvíle v bytě, ve kterém se za něj rozsvítilo. Sousedé o něm mluví jménem. Z některých bytů
// časem vyroste místo pro lidi a co z něj bude, to rozhodne hráč. Nic z toho nemá lhůtu a nikam se kvůli tomu vracet nemusí.
import type { Game } from './game';
import type { Hra } from './base';
import type { Unit } from './units';
import type { Npc } from './people';
import type { Ev, Fx, Vol } from '../data/events';
import type { Moz, Odp } from './rozhovor';
import { S, add, type City, type Job, type St, clamp, dayN, hour, it, maxHp, mk, stat } from '../core/state';
import { hash, rng, type Rng } from '../core/rng';
import { mn } from '../core/rod';
import { jeZena, jmeno } from '../data/jmena';
import { DOVCS, type Dov } from '../data/postava';
import { misto } from '../data/mista';
import { DALSI_ZA, DRUHE_ZA, KAM_ROSTE, MISTA, NAPAD, NAPAD_ZA, NEJVIC_MIST, OCEM, type Cesta2, type DruhMista } from '../data/vzpominky';
import { adresa, odstehovany } from './adresa';
import { prelozOdl, zbylePoSkrinich } from './odlozene';
import { ceka as mluvi } from './pockej';
import { vsem } from '../world/najemnici';
import type { Floor } from '../world/interior';
import { pamatuj, uloz, veta } from './lide';
import { makeNpc, novyDen } from './people';
import { pokracuje, povest, ucin } from './rezie';
import { zapis } from './denik';
import { cvic } from './vyvoj';
import { audio } from '../audio/audio';
/** Komu hráč pomohl a co se z jeho bytu stalo. Klíč je byt. */
export interface Vzp {
  /** kdo tam bydlí */ jm: string;
  /** co hráč přinesl, nebo druh lístku */ i: string;
  /** 0 svítí se tam, 1 hráč tam už byl, 2 je z toho místo, 3 padlo i druhé rozhodnutí */ f: 0 | 1 | 2 | 3;
  /** den, od kterého se počítá, co přijde dál */ t: number;
  /** z tohohle bytu může vyrůst místo pro lidi */ r?: 1;
  m?: DruhMista;
  /** která ze dvou cest */ v?: 0 | 1;
  /** kdy si tu hráč naposledy pro sebe něco vzal */ dn?: number;
  /** o kterém rozhodnutí už hráč ví */ hl?: number;
}
export const krestni = (v: Vzp) => v.jm.split(' ')[0];
/** Věta o tom, kdo v bytě bydlí: <muž|žena> podle něj, {muž|žena} podle mluvčího. */
export const oKom = (t: string, v: Vzp, mluvi: boolean) =>
  veta(t.replace(/<([^<>|]*)\|([^<>|]*)>/g, (_, a, b) => (jeZena(v.jm) ? b : a)).replace(/\{jm\}/g, krestni(v)), mluvi);
/** Lístek je splněný a v bytě se svítí: zapíše se, čí to byl. */
export function zapamatuj(G: Game, k: string, j: Job, druh: string) {
  const c = G.c,
    V = (c.vzp ||= {});
  if (V[k]) return;
  const L = Object.values(V),
    // místa nerostou jedno přes druhé: napřed se hráč podívá k tomu prvnímu
    roste = L.filter(v => v.r).length < NEJVIC_MIST && !L.some(v => v.r && (!v.f || dayN() - v.t < DALSI_ZA));
  V[k] = {
    jm: (druh === 'dopis' ? j.kdo : j.od) || j.od || jmeno(c.kraj || 'stred', hash(k + c.seed) % 2 > 0, rng(hash(k + c.seed))),
    i: druh === 'sezen' && OCEM[j.i] ? j.i : druh,
    // dopis hráč předal přímo jemu
    f: druh === 'dopis' ? 1 : 0,
    t: dayN(),
    ...(roste ? { r: 1 as const } : {})
  };
}
/** Je z toho bytu místo pro lidi a je otevřené? Otevírá se druhý den. */
export const otevreno = (v?: Vzp): v is Vzp & { m: DruhMista } => !!v?.m && v.f > 1 && (v.f > 2 || dayN() > v.t);
/** Co stojí v bytě: druh místa, dokud ho má kdo vést i potom. */
export const mistoV = (c: City, k: string): DruhMista | undefined => (otevreno(c.vzp?.[k]) ? c.vzp![k].m : undefined);
/** Kolik míst pro lidi hráč rozjel a v kolika městech. */
export const kolikMist = () => Object.values(S.cities).reduce((a, c) => a + Object.values(c.vzp || {}).filter(v => v.m).length, 0);
export const mestSMisty = () => Object.values(S.cities).filter(c => Object.values(c.vzp || {}).some(v => v.m)).length;
/** Má za hráčem ten, kdo tam bydlí, nějakou věc? */
export const ceka = (v: Vzp): boolean => !!v.r && ((v.f === 1 && dayN() - v.t >= NAPAD_ZA) || (v.f === 2 && dayN() - v.t >= DRUHE_ZA));
/** Proč se za ním stavit; '' = není proč, svítí se tam a stačí to. */
export const procTam = (v: Vzp): string =>
  ceka(v) ? `${krestni(v)} s tebou chce mluvit` : v.r && !v.f ? `${krestni(v)}: svítí se tu díky tobě` : '';
/** V tomhle vchodě za hráče někdo mluví: kdo tam bydlí po svém, ten na něj sám nezaútočí. */
export const primluva = (c: City, b: number, sec: number): Vzp | undefined => {
  for (const k in c.vzp) if (k.startsWith(b + '/' + sec + '/') && zije(c, k)) return c.vzp[k];
};
/** Poprvé ve vchodě, kde za hráče někdo mluví. */
export function rekniPrimluvu(G: Hra, b: number, sec: number) {
  const v = primluva(G.c, b, sec),
    k = 'pri:' + b + '/' + sec;
  if (!v || G.c.met[k] || !G.units.some(u => u.side === 'zly' && u.a.look.kind === 'najemnik')) return;
  G.c.met[k] = 1;
  G.ui.toast(`${krestni(v)} tu za tebe mluví. Sousedé si tě nevšimnou`, 'hand', 1);
}
/** Co o tom řekne soused venku; '' = nic zvláštního. */
export function oNem(G: Game, k: string, r: Rng, mluvi: boolean): string {
  const v = G.c.vzp?.[k];
  if (!v || odstehovany(G, k)) return '';
  const M = otevreno(v) ? MISTA[v.m] : undefined,
    L = !M ? OCEM[v.i]?.s : v.v == null ? M.s : [...M.s, M.dal.o[v.v].s, M.dal.o[v.v].s];
  return L ? oKom(r.pick(L), v, mluvi) : '';
}
/** Byty, před kterými dnes může někdo stát: poslední splněné lístky a každé místo pro lidi. */
export function predCim(c: City): [string, string, number][] {
  const D = (c.dobro || []).slice(-6),
    M = Object.entries(c.vzp || {}).filter(([k, v]) => otevreno(v) && zije(c, k) && !D.some(q => q[0] === k));
  return [...M.map(([k, v]) => [k, v.i, v.t] as [string, string, number]), ...D];
}
/** Kdo na místě zrovna sedí: každý den tíž lidé, ale jen v hodinách, kdy je otevřeno. */
export function hoste(c: City, k: string): { id: string; line: string }[] {
  const v = c.vzp?.[k];
  if (!otevreno(v) || !zije(c, k)) return [];
  const M = MISTA[v.m],
    C = cestaV(v),
    [od, po] = C?.h || M.h,
    h = hour();
  if (h < od || h >= po) return [];
  // kdo tam chodí od druhého rozhodnutí, to je někdo jiný než dřív
  const L = (C?.host || M.host)
    .map((line, i) => ({ id: `mh:${k}:${v.v == null ? '' : 'abc'[v.v]}${i}`, line }))
    .filter(q => !c.met[q.id] && !c.dead[q.id]);
  return rng(hash(k + dayN())).ch(0.3) ? L.slice(0, Math.max(1, L.length - 1)) : L;
}
/** Druhé rozhodnutí o místě, když už padlo. */
export const cestaV = (v?: Vzp): Cesta2 | undefined => (v?.m && v.v != null ? MISTA[v.m].dal.o[v.v] : undefined);
/** Je tu teď zamčeno, protože hráč rozhodl, že se na noc zamyká? Kdo zaklepe, tomu otevřou. */
export function zamcenoNaNoc(c: City, k: string): boolean {
  const v = c.vzp?.[k],
    h = hour();
  return otevreno(v) && !!cestaV(v)?.noc && zije(c, k) && (h < MISTA[v.m].h[0] || h >= MISTA[v.m].h[1]);
}
/** Kde se na noc zamyká, tam je v noci zavřeno, a ráno zase otevřeno. Hráče nikdo zevnitř nezamkne. */
export function zamkniNaNoc(c: City, F: Floor, /** byt, ve kterém hráč zrovna je */ uvnitr = 0) {
  for (const d of F.lvl.doors) {
    if (d.kind !== 'byt' || !d.flat) continue;
    const zam = zamcenoNaNoc(c, [F.b.id, F.sec, F.f, d.flat].join('/'));
    if (zam && d.nz == null && d.flat !== uvnitr) {
      F.setDoor(d, false);
      d.nz = d.lock;
      d.lock = 1;
    } else if (!zam && d.nz != null) {
      d.lock = d.nz;
      delete d.nz;
    }
  }
}
/** Přestavěné patro má nové dveře: co bylo zamčené na noc, zůstane tak, jak to bylo. */
export function prenesNoc(z: Floor, na: Floor) {
  for (const o of z.lvl.doors) {
    const d = o.nz == null ? undefined : na.lvl.doors.find(d => d.id === o.id);
    if (!d) continue;
    na.setDoor(d, o.open);
    d.nz = o.nz;
    d.lock = o.lock;
  }
}
const stojiTu = (G: Game, p: readonly [number, number]) => [G.me, ...(G.druzi || []), ...G.units].some(u => u && u.x === p[0] && u.z === p[1]);
/** Kde je otevřeno pro všechny, tam přes den někdo sedí. Kdo už tam je, ten zůstane, kde byl. */
export function posadHosty(G: Game, F: Floor, k: string, r: Rng) {
  const fl = F.flat(+k.split('/')[3]),
    H = hoste(G.c, k).filter(h => !G.units.some(u => u.npc?.id === h.id));
  if (!H.length || !fl) return;
  const M = F.rooms
    .filter(R => R.type !== 'kuchyn' && vsem(fl, R))
    .flatMap(R => R.cells)
    .filter(p => F.lvl.free(...p));
  for (const h of H) {
    const q = makeNpc(h.id, hash(h.id + G.c.seed)),
      L = M.filter(p => !stojiTu(G, p));
    if (!L.length) break;
    q.line = veta(h.line, q.f);
    G.npc(q, r.pick(L), G.units, F.y);
  }
}
/** Tolik minut mezi dvěma pohledy na hodiny už znamená, že hráč čekal nebo pracoval: co se mezitím stalo, neviděl. */
const SKOK = 8;
let kdy = 0;
/**
 * Čas běží i tomu, kdo stojí na schodech: ráno se odemkne, lidé přijdou, večer odejdou a přes noc se byt zařídí.
 * Před očima se ale nikdo neobjeví ani nezmizí: na to, co hráč zrovna vidí, se sáhne, až když se podívá jinam nebo když čeká.
 */
export function srovnejMista(G: Game) {
  const skok = Math.abs(S.t - kdy) > SKOK,
    c = G.c;
  kdy = S.t;
  if (!G.floor || G.floor.f < 0 || !c.vzp) return;
  const patro = [G.floor.b.id, G.floor.sec, G.floor.f, ''].join('/'),
    K = Object.keys(c.vzp).filter(k => k.startsWith(patro) && otevreno(c.vzp![k])),
    smi = (n: number) => {
      const F = G.floor!;
      return skok || (F.room(G.me.x, G.me.z)?.flat !== n && !F.rooms.some(R => R.flat === n && G.visRooms.has(R.id)));
    },
    byt = (k: string) => +k.split('/')[3];
  if (K.some(k => G.floor!.flat(byt(k))?.misto !== mistoV(c, k) && smi(byt(k)))) {
    G.rebuild();
    verejneByty(G, G.floor);
    zbylePoSkrinich(G, G.floor);
    // kde včera někdo stál, může být dnes lavice
    const F = G.floor;
    for (const u of [...G.units, ...(G.druzi || [])]) {
      if (u.st === 'mrtvy' || u.st === 'sedi' || F.lvl.free(u.x, u.z)) continue;
      const p = F.room(u.x, u.z)
        ?.cells.filter(q => F.lvl.free(...q) && !stojiTu(G, q))
        .sort((a, b) => Math.hypot(a[0] - u.x, a[1] - u.z) - Math.hypot(b[0] - u.x, b[1] - u.z))[0];
      if (p) ((u.path = []), u.at(p[0], p[1], F.y));
    }
  }
  const F = G.floor,
    uvnitr = F.room(G.me.x, G.me.z)?.flat || 0;
  if (K.every(k => smi(byt(k)))) zamkniNaNoc(c, F, uvnitr);
  for (const k of K) {
    if (!smi(byt(k)) || F.flat(byt(k))?.misto !== mistoV(c, k)) continue;
    const H = hoste(c, k);
    for (const u of [...G.units]) {
      if (!u.npc?.id.startsWith(`mh:${k}:`) || H.some(h => h.id === u.npc!.id) || u.side !== 'npc' || u.crew || u.st === 'mrtvy' || mluvi(u))
        continue;
      G.units.splice(G.units.indexOf(u), 1);
      u.dispose();
    }
    posadHosty(G, F, k, rng(hash(k + Math.floor(S.t / 60))));
  }
}
// ——— u toho, kdo tam bydlí ———
const bytU = (n?: Npc) => (n?.id.startsWith('adr-') ? n.id.slice(4) : '');
const vzpU = (G: Hra, u: Unit): Vzp | undefined => G.c.vzp?.[bytU(u.npc)];
/** Hráč s ním začíná mluvit. Vrátí rozhodnutí, na které přišel čas; jinak jen připraví, čím ho přivítá. */
export function setkani(G: Hra, u: Unit): Ev | null {
  const n = u.npc!,
    k = bytU(n),
    v = vzpU(G, u);
  if (!v || !n.c) return null;
  novyDen(n);
  if (!v.f) {
    v.f = 1;
    v.t = dayN();
    n.known = true;
    n.vst = true;
    pamatuj(n.c, 'pomohl');
    uloz(n.c);
    zapis('window', `${v.jm}: svítí se tu díky tobě, ${misto(S.city)?.cs || ''}`);
    G.save();
  } else if (ceka(v) && !n.hot.rozm) {
    // dokud se hráč nerozhodne, zeptá se ho jednou za den; jinak je to v nabídce
    n.hot.rozm = n.hot.vzp = 1;
    return v.f === 1 ? napad(G, k, v) : druhe(G, k, v);
  }
  // kdo zrovna dostal dopis, ten má na jazyku něco jiného
  if (!n.hot.vzp && !(v.i === 'dopis' && dayN() === v.t)) {
    n.hot.vzp = 1;
    n.line = oKom(otevreno(v) ? MISTA[v.m].d : OCEM[v.i]?.d[0] || n.line, v, !!n.f);
  }
  return null;
}
/** Zeptat se znovu na to, co hráč odložil. */
export const znovu = (G: Hra, u: Unit) => void (vzpU(G, u) && delete u.npc!.hot.rozm);
const zhasniTip = (c: City, k: string) => void (c.tips = c.tips.filter(t => t.key !== k || t.ic !== 'window'));
/** Kdo ve městě s hráčem chce mluvit, toho je vidět na plánu. Volá se ráno a po příjezdu; vrátí, co se má říct nahlas. */
export function ohlas(G: Hra): string[] {
  const c = G.c,
    N: string[] = pokracuje(G).map(k => `Něco se změnilo: ${adresa(G as unknown as Game, k, false)}`);
  for (const [k, v] of Object.entries(c.vzp || {})) {
    const co = odstehovany(G as unknown as Game, k) || c.own.includes(k) ? '' : procTam(v);
    if (!co) {
      if (v.r) zhasniTip(c, k);
      continue;
    }
    const t = c.tips.find(t => t.key === k && t.ic === 'window');
    if (t) t.co = co;
    else c.tips.push({ key: k, ic: 'window', co });
    // nahlas jednou za každé rozhodnutí
    if (ceka(v) && v.hl !== v.f) {
      v.hl = v.f;
      N.push(`${co}: ${adresa(G as unknown as Game, k, false)}`);
    }
  }
  return N;
}
/** Co je v bytě, který patří všem, to není k braní. Co tam měl hráč schované, než se to přestavělo, leží v první skříni, na kterou se dá dosáhnout. */
export function verejneByty(G: Game, F: Floor) {
  const c = G.c,
    M = F.rooms.filter(R => R.flat && vsem(F.flat(R.flat), R)).map(R => R.id);
  if (!M.length) return;
  const B = F.lvl.boxes.filter(b => b.room != null && M.includes(b.room)),
    ids = new Set(F.lvl.boxes.map(b => b.id));
  for (const b of B) c.boxes[b.id] ??= [];
  for (const k of [...(c.odl || [])]) {
    // kde žádná není, tam to zůstane na hromádce (zbylePoSkrinich)
    if (!k.startsWith(F.lvl.id + ':') || ids.has(k) || !c.boxes[k]?.length || !B[0]) continue;
    prelozOdl(c, k, B[0].id);
  }
}
/** Dvě cesty pro tenhle byt: podle toho, co do něj přišlo, a nikdy to, co už ve městě je. */
export function cesty(c: City, v: Vzp): DruhMista[] {
  const ma = new Set(
      Object.values(c.vzp || {})
        .map(x => x.m)
        .filter(Boolean)
    ),
    r = rng(hash(v.jm + v.i));
  return [...(KAM_ROSTE[v.i] || []), ...r.shuf(Object.keys(MISTA) as DruhMista[])].filter((x, i, L) => !ma.has(x) && L.indexOf(x) === i).slice(0, 2);
}
/** Co místo dává každý den, slovy na tlačítko. */
const ceho: Record<DruhMista, string> = {
  skola: 'každý den tě něčemu naučí',
  ohrivarna: 'každý den se tu ohřeješ',
  kuchyne: 'každý den polévka',
  osetrovna: 'každý den tě ošetří',
  poslech: 'za tři dny vždycky tip, kde co je',
  dilna: 'každý den ti spraví kus výbavy',
  klub: 'každý den odpočinek a řeči'
};
const CISLO_CS = { jidlo: 'jídlo', teplo: 'teplo', strach: 'strach', lide: 'lidé' };
const zn = (x: number) => (x > 0 ? '+' : '−') + Math.abs(x);
function napad(G: Hra, k: string, v: Vzp): Ev {
  const c = G.c;
  return {
    ic: 'window',
    t: NAPAD[hash(k + c.seed) % NAPAD.length],
    o: [
      ...cesty(c, v).map((m): Vol => {
        const M = MISTA[m];
        return {
          cs: M.vol,
          ic: M.ic,
          p: 100,
          da: [M.da],
          dar: 1,
          co: `${ceho[m]}, ve městě ${CISLO_CS[M.cislo[0]]} ${zn(M.cislo[1])}`,
          ok: {
            t: M.vznik,
            xp: 40,
            vz: 12,
            pov: { m: 4 },
            fce: () => {
              v.m = m;
              v.f = 2;
              v.t = dayN();
              zhasniTip(c, k);
              stat('mista');
              zapis(M.ic, `${M.cs}, ${misto(S.city)?.cs || ''}: vede ${v.jm}`);
              return 'Otevře se zítra';
            }
          }
        };
      }),
      { cs: 'Ještě si to rozmyslet', ic: 'end', p: 100, hned: 1, ok: { t: '' } }
    ]
  };
}
function druhe(G: Hra, k: string, v: Vzp): Ev {
  const M = MISTA[v.m!];
  return {
    ic: M.ic,
    t: M.dal.t,
    o: [
      ...M.dal.o.map((x, i): Vol => ({
        cs: x.cs,
        ic: x.ic,
        p: 100,
        co: `${x.co}, pověst ${zn(x.pov)}${x.strach ? `, strach ${zn(x.strach)}` : ''}`,
        ok: {
          t: x.t,
          xp: 40,
          pov: { m: x.pov },
          fce: () => {
            v.v = i as 0 | 1;
            v.f = 3;
            zhasniTip(G.c, k);
            G.save();
          }
        }
      })),
      { cs: 'Teď to nerozhodnu', ic: 'end', p: 100, hned: 1, ok: { t: '' } }
    ]
  };
}
/** Nejopotřebenější kus, který má hráč na sobě a který mu v téhle dílně spraví. Kde se rozhodlo, že bez pušek, tam zbraň zůstane, jak je. */
const sesly = (v: Vzp): St | undefined =>
  Object.entries(S.eq)
    .filter(([k, s]) => !!s && (s.o || 0) >= 8 && !(v.v === 1 && ZBRANE_EQ.has(k)))
    .map(([, s]) => s as St)
    .sort((a, b) => b.o! - a.o!)[0];
const ZBRANE_EQ = new Set(['zbran', 'zbran2']),
  spravi = (v: Vzp) => (v.v === 1 ? 45 : 30),
  poslechZa = (v: Vzp) => (v.v === 0 ? 2 : 3);
/** Co ten, kdo školu vede, umí nejlíp. */
const ucitel = (n: Npc): [Dov, number] => (Object.entries(n.c!.dov).sort((a, b) => b[1]! - a[1]!)[0] || ['rec', 10]) as [Dov, number];
/** Co se tu dá jednou za den udělat. */
export function nabidka(G: Hra, u: Unit): Moz | null {
  const v = vzpU(G, u);
  if (!otevreno(v) || !u.npc?.c) return null;
  // byt ještě nestihli zařídit: do lavice se sedá, až když tam je
  const fl = (G.floor as Floor | null)?.flat?.(+bytU(u.npc).split('/')[3]);
  if (fl && fl.misto !== v.m) return null;
  const A = MISTA[v.m].akce,
    za = (v.m === 'poslech' ? poslechZa(v) : 1) - (dayN() - (v.dn ?? -99)),
    s = v.m === 'dilna' ? sesly(v) : undefined,
    d = v.m === 'skola' ? ucitel(u.npc)[0] : undefined;
  return {
    id: 'mistoL',
    cs: A.cs,
    ic: A.ic,
    im: s?.i,
    pod: d ? 'učí se ' + DOVCS[d].toLowerCase() : s ? it(s).cs : undefined,
    t: `${A.t} ${{ skola: 'Něco se naučíš.', ohrivarna: 'Zahřeje tě a trochu si odpočineš.', kuchyne: 'Zasytí tě.', osetrovna: 'Zahojí tě a zastaví krvácení.', poslech: 'Dozvíš se, kde co je. Jednou za ' + (poslechZa(v) === 2 ? 'dva' : 'tři') + ' dny.', dilna: 'Jeden kus výbavy bude zase lepší.', klub: 'Odpočineš si a dozvíš se, co se povídá.' }[v.m]}${v.m === 'poslech' ? '' : ' Jednou denně.'}${cestaV(v) ? ` Podle tebe: ${cestaV(v)!.co}.` : ''}`,
    off:
      za > 0
        ? za > 1
          ? `zase za ${mn(za, 'den', 'dny', 'dní')}`
          : v.m === 'poslech'
            ? 'zase zítra'
            : 'dnes už bylo'
        : v.m === 'dilna' && !s
          ? v.v === 1 && Object.entries(S.eq).some(([k, s]) => ZBRANE_EQ.has(k) && (s?.o || 0) >= 8)
            ? 'zbraně tu nespravují'
            : 'nemáš co spravit'
          : v.m === 'osetrovna' && S.hp >= maxHp() && !S.uc.some(x => x.id === 'krvaci')
            ? 'nic ti není'
            : undefined
  };
}
const CS: [keyof Fx, string][] = [
  ['warm', 'Teplo'],
  ['food', 'Jídlo'],
  ['water', 'Voda'],
  ['hp', 'Zdraví'],
  ['nrg', 'Odpočinek']
];
/** Hráč si sedne mezi ostatní. */
export function navstev(G: Hra, u: Unit): Odp {
  const v = vzpU(G, u),
    n = u.npc!;
  if (!otevreno(v) || nabidka(G, u)?.off) return { t: '…' };
  const M = MISTA[v.m],
    pozn: string[] = [],
    C = cestaV(v),
    s = v.m === 'dilna' ? sesly(v) : undefined,
    f: Fx = {
      t: M.akce.rec,
      ...{
        skola: { h: 1.5, xp: 5 },
        ohrivarna: { h: 1, warm: 45, nrg: 4 },
        kuchyne: { h: 0.5, food: 22, water: 8 },
        osetrovna: { h: 1, hp: 20, bez: 'krvaci' },
        poslech: { h: 1 },
        dilna: { h: 1 },
        klub: { h: 1, nrg: 9 }
      }[v.m],
      ...C?.fx
    };
  v.dn = dayN();
  const o = ucin(G, f, { c: n.c!, u, n }, 'ulice');
  // mezitím utekla hodina: koho to složilo, ten už nic neslyšel
  if (G.poSmrti()) return { t: '…' };
  if (v.m === 'skola') {
    const [d, um] = ucitel(n),
      pred = Math.floor(S.dov[d] || 0);
    cvic(d, clamp(um + 14, 34, 90));
    // mezi dětmi se učí rychleji, mezi dospělými se při tom mluví
    if (v.v === 1) cvic(d, clamp(um + 14, 34, 90));
    if (v.v === 0 && d !== 'rec') {
      const r = Math.floor(S.dov.rec || 0);
      cvic('rec', 40);
      if (Math.floor(S.dov.rec || 0) > r) pozn.push(`${DOVCS.rec}: ${Math.floor(S.dov.rec || 0)}`);
    }
    const ted = Math.floor(S.dov[d] || 0);
    pozn.push(ted > pred ? `${DOVCS[d]}: ${ted}` : `${DOVCS[d]}: o kousek dál`);
  }
  if (v.m === 'dilna' && s) {
    const pred = s.o || 0;
    s.o = Math.max(0, pred - spravi(v)) || undefined;
    pozn.push(`${it(s).cs}: opotřebení ${Math.round(pred)} → ${Math.round(s.o || 0)} %`);
    audio.sfx('build');
    G.dress();
  }
  if (v.m === 'poslech') pozn.push(G.tip({ c: { ...n.c!, rysy: [] } }) || G.drb(false));
  if (v.m === 'klub') pozn.push(G.drb(false));
  if (C?.drb) pozn.push(G.drb(false));
  if (C?.dej) {
    add(S.inv, mk(...C.dej));
    pozn.push(`${it(C.dej[0]).cs} +${C.dej[1]}`);
  }
  for (const [x, cs] of CS) if ((o.f[x] as number) > 0) pozn.push(`${cs} +${Math.round(o.f[x] as number)}`);
  povest('m', 0.5);
  return { t: oKom(M.akce.rec, v, !!n.f), pozn, ok: true };
}
/** Vede tu něco, bez čeho by ostatní zůstali na ulici: z města s hráčem neodejde. Vrátí proč, '' = nic ho tu nedrží. */
export const vede = (G: Hra, u: Unit): string => {
  const v = vzpU(G, u);
  return v?.m ? `má na starosti: ${MISTA[v.m].cs.toLowerCase()}` : '';
};
/** Co se u toho, kdo tam bydlí, nabízí navíc: odložené rozhodnutí a to, k čemu místo je. */
export function navic(G: Hra, u: Unit): Moz[] {
  const v = vzpU(G, u),
    a = nabidka(G, u);
  if (!v) return [];
  return [
    ...(ceka(v) && u.npc!.hot.rozm
      ? [{ id: 'mistoN', cs: v.f === 1 ? 'Co z toho bytu bude' : 'Vrátit se k tomu rozhodnutí', ic: 'window', t: 'Rozhodneš, jak to tu půjde dál.' }]
      : []),
    ...(a ? [a] : [])
  ];
}
/** Kdo ho vedl, tu ještě je? Byt zůstane zařízený i po něm, ale nikdo do něj nechodí. */
const zije = (c: City, k: string) => !c.dead[c.adr?.[k] || ''] && !c.met[c.adr?.[k] || ''];
/** O kolik jsou města díky místům na tom líp: samotným místem a tím, jak se v něm hráč rozhodl. */
export const zMist = (L: City[], co: 'jidlo' | 'teplo' | 'strach' | 'lide'): number =>
  L.flatMap(c => Object.entries(c.vzp || {}).filter(([k]) => zije(c, k))).reduce((a, [, v]) => {
    if (!otevreno(v)) return a;
    const M = MISTA[v.m];
    return a + (M.cislo[0] === co ? M.cislo[1] : 0) + (co === 'strach' && v.v != null ? M.dal.o[v.v].strach : 0);
  }, 0);
/** Místa pro lidi na plán města. */
export const mistaNaPlan = (c: City): { k: string; cs: string; ic: string; jm: string }[] =>
  Object.entries(c.vzp || {})
    .filter(([k, v]) => otevreno(v) && zije(c, k))
    .map(([k, v]) => ({ k, cs: MISTA[v.m!].cs, ic: MISTA[v.m!].ic, jm: v.jm }));
