// POZOR, PROZRAZUJE: co ve městě stojí kvůli hlasům z rádia: ten, kdo volá, a doma to, co po vyřešených hlasech zůstalo.
import { S, City, DarS, dayN } from '../core/state';
import { hash, rng } from '../core/rng';
import { podDomem, type Estate, type Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { PROPS, PropKind, LIGHTS, propBox } from '../world/props';
import { PARU } from '../world/props-pamatky';
import { najdiMisto, pridej, vyhasni, rozdelej } from '../world/pridane';
import { hlasMista } from '../data/mista';
import { darHlasu, vel, kulisa, klicHlasu, poPulnoci, zleS } from './hlasy';
import { domov } from './svet';
import { darSmeru, jmenoSmeru } from './smery';
import { SMER, SmerId } from '../data/smery';

/** Čím přijeli ti, co se nezastaví. První věc je ta, ke které se jde. */
const HOST: Record<string, string[]> = {
  sever5: ['lokomotiva', 'vagon_nakladni', 'uhelny_vozik', 'lucerna'],
  povolzi4: ['barka', 'girlanda', 'stul_hostina', 'lucerna'],
  zsibir5: ['lokomotiva', 'bmp', 'pytle', 'lucerna'],
  vsibir5: ['sapito', 'klec_ven', 'girlanda', 'ohniste'],
  pobalti5: ['autobus', 'stul_hostina', 'girlanda', 'lavicka'],
  asie5: ['velbloud', 'velbloud', 'bazar', 'koberce', 'ohniste']
};
/** Přede dveřmi hráčova domova. */
const predDomem = (c: City, E: Estate) => (c.base.b < 0 ? undefined : E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec));
/** Volná dlaždice před věcí, odkud je na ni vidět. */
function pred(E: Estate, i: number): P2 | null {
  const { x, z, w, h } = propBox(E.props[i]),
    cx = x + Math.floor(w / 2),
    cz = z + Math.floor(h / 2);
  for (let r = 1; r < 5; r++)
    for (const q of [
      [cx, z + h - 1 + r],
      [x + w - 1 + r, cz],
      [cx, z - r],
      [x - r, cz]
    ] as P2[])
      if (E.lvl.free(...q)) return q;
  return null;
}
/** Postaví do města toho, kdo odsud zrovna volá. Vždycky stejně, dokud tam je. */
export function oblec(c: City, E: Estate) {
  E.hl = klicHlasu(c.id);
  const v = kulisa(c.id);
  if (!v) return;
  const K = v.maly ? v.maly.kul : HOST[v.id],
    r = rng(hash(v.id + '/' + c.seed)),
    // komu po půlnoci došel benzín, tomu lampa nesvítí, dokud ji hráč nerozsvítí
    on = !(v.maly?.po && poPulnoci(v.id)),
    he = predDomem(c, E)?.out,
    T = E.spots.find(s => s.t === 'trh'),
    [sx, sz] = T ? [T.x, T.z] : [E.w / 2, E.h / 2],
    doma = (x: number, z: number) => !!he && Math.hypot(x - he[0], z - he[1]) < 30,
    od: P2 = E.start || E.entries[0]?.out || [sx, sz];
  let hl: P2 | null = null;
  for (let t = 0; t < 7 && !hl; t++) {
    const a = r.f(0, Math.PI * 2),
      q = T ? r.f(13, 24) : r.f(3, 14),
      p = najdiMisto(E, K[0], sx + Math.cos(a) * q, sz + Math.sin(a) * q, { max: 44, vyhni: doma });
    if (!p) continue;
    const n = E.props.length;
    pridej(E, K[0], p[0], p[1], 0, { on });
    const m = pred(E, n);
    // kam se nedá dojít, tam nikdo volat nebude
    if (m && E.lvl.path(od, m, { near: true, max: 60000 })) hl = m;
    else vezmi(E, n);
  }
  if (!hl) return;
  const [hx, hz] = hl;
  for (const k of K.slice(1)) {
    const a = r.f(0, Math.PI * 2),
      p = najdiMisto(E, k, hx + Math.cos(a) * 5, hz + Math.sin(a) * 5, {
        max: 12,
        vyhni: (x, z) => doma(x, z) || Math.hypot(x - hx, z - hz) < 1.6 + Math.max(PROPS[k as PropKind].w, PROPS[k as PropKind].d) / 2
      });
    if (p) pridej(E, k, p[0], p[1], 0, { on });
  }
  for (const p of E.props) if (!p.dar && p.hl === undefined && Math.hypot(p.x - hx, p.z - hz) < 14 && K.includes(p.k)) p.hl = true;
  // kde nic nesvítí, tam svítí aspoň to, u čeho sedí
  if (!K.some(k => LIGHTS[k])) E.lamps.push({ x: hx + 0.5, y: 2.3, z: hz - 0.4, color: 0xffb35a, int: 13, dist: 10, flicker: 0.22 });
  E.spots.push({ x: hx, z: hz, t: 'hlas', cs: 'Hlas', ic: v.ic, tx: '' } as any);
}
/** Kdo volá, ten u něčeho sedí: za hlasem se dá vždycky zahřát. Kde už nikdo není, čeká vyhaslé ohniště na toho, kdo ho rozdělá. */
export function ohenUHlasu(c: City, E: Estate) {
  const s = E.spots.find(q => (q.t as string) === 'hlas'),
    v = kulisa(c.id) || vel(hlasMista(c.id) || '');
  if (!s || !v) return;
  const spatne = zleS(v.id),
    zije = !['nahravka', 'cisla', 'ticho'].includes(v.d) && !spatne,
    ohne = E.props.filter(p => (p.k === 'barel' || p.k === 'ohniste') && !p.off);
  if (E.vlastni && spatne) zhaslo(E, s);
  else if (!zije && v.d !== 'ticho') for (const p of ohne) if (Math.hypot(p.x - s.x, p.z - s.z) < 45) vyhasni(E, p);
  if (ohne.some(p => Math.hypot(p.x - s.x, p.z - s.z) < 10)) return;
  const r = rng(hash(v.id + '/ohen'));
  for (let t = 0; t < 26; t++) {
    const a = r.f(0, Math.PI * 2),
      q = 3.6 + t * 0.45,
      p = najdiMisto(E, 'ohniste', s.x + Math.cos(a) * q, s.z + Math.sin(a) * q, { max: 5, vyhni: (x, z) => Math.hypot(x - s.x, z - s.z) < 2.6 });
    if (!p) continue;
    const i = pridej(E, 'ohniste', p[0], p[1], 0, { on: zije || spatne });
    if (!zije && !spatne) E.props[i].zhasle = true;
    return;
  }
}
/** Kde to dopadlo špatně, tam zhaslo všechno: okna, svíčky i lampy. Zbude jediný oheň, u kterého se dá zahřát na cestu zpátky. */
function zhaslo(E: Estate, s: { x: number; z: number }) {
  const d = (p: { x: number; z: number }) => Math.hypot(p.x - s.x, p.z - s.z),
    jeOhen = (p: { k: string; off?: boolean }) => (p.k === 'barel' || p.k === 'ohniste') && !p.off,
    ohne = E.props.filter(jeOhen).sort((a, b) => d(a) - d(b)),
    posledni = ohne.find(p => p.vl) || ohne[0];
  for (const b of E.blds) b.sv = undefined;
  for (const p of E.props) {
    if (!LIGHTS[p.k] || p === posledni || p.vl) continue;
    if (jeOhen(p)) vyhasni(E, p);
    p.on = false;
  }
  E.lamps = E.lamps.filter(l => (l.od as { vl?: boolean } | undefined)?.vl);
  if (posledni && !posledni.vl) rozdelej(E, posledni);
}
/** Zase zmizí, aniž by po sobě nechala stopu. */
export function vezmi(E: Estate, i: number) {
  const p = E.props[i],
    { x, z, w, h } = propBox(p),
    L = E.lvl;
  for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) if (L.in(a, b) && !podDomem(E, a, b)) L.solid[L.i(a, b)] = L.low[L.i(a, b)] = 0;
  E.lamps = E.lamps.filter(l => (l.od ? l.od !== p : Math.hypot(l.x - p.x, l.z - p.z) > Math.max(w, h)));
  L.boxes = L.boxes.filter(q => !(q.kind === p.k && q.x === x && q.z === z));
  E.props.length = i;
}
/** Odkud dárek je: z vyřešeného hlasu, nebo za nejvyšší hodnost. */
function coJe(id: string): { cs: string; ic: string; dar: [string, string] } | null {
  const d = darSmeru(id);
  if (d) return { cs: jmenoSmeru(id.slice(2) as SmerId), ic: SMER[id.slice(2) as SmerId].ic, dar: d };
  const v = vel(id);
  return v?.dar[0] ? { cs: v.cs, ic: v.ic, dar: darHlasu(id)! } : null;
}
const DARY = new WeakMap<Estate, { n: number; L: { id: string; x: number; z: number; w: number; h: number }[] }>();
/** Dárek, na který hráč ukazuje: co to je a po kom to zbylo. */
export function darPod(E: Estate, x: number, z: number) {
  let m = DARY.get(E);
  if (!m || m.n !== E.props.length) DARY.set(E, (m = { n: E.props.length, L: E.props.flatMap(p => (p.dar ? [{ id: p.dar, ...propBox(p) }] : [])) }));
  const q = m.L.find(b => x >= b.x && z >= b.z && x < b.x + b.w && z < b.z + b.h),
    v = q && !E.props.some(p => p.dar === q.id && p.off) && coJe(q.id);
  return v ? { ...q, v } : null;
}
/** Je z věci vidět aspoň kousek? Velká památka se nesmí odmlčet jen proto, že její roh stojí za domem. */
export function vidiKus(G: { sees(u: { x: number; z: number }): boolean }, b: { x: number; z: number; w: number; h: number }): boolean {
  for (let z = b.z; z < b.z + b.h; z++) for (let x = b.x; x < b.x + b.w; x++) if (G.sees({ x, z })) return true;
  return false;
}
/** Kolem domova stojí, co hráč z cest přivezl. Jednou postavené už zůstane na svém. */
/** Kam to dal hráč, tam to stojí, dokud tam nestojí něco jiného. */
function lzeSem(E: Estate, k: PropKind, x: number, z: number, ry: number): boolean {
  const q = propBox({ k, x, z, ry } as Prop),
    dvur = E.dvur?.();
  for (let j = q.z; j < q.z + q.h; j++)
    for (let i = q.x; i < q.x + q.w; i++) if (!E.lvl.in(i, j) || E.lvl.solid[E.lvl.i(i, j)] || dvur?.has(E.lvl.i(i, j))) return false;
  return true;
}
export function postavDary(c: City, E: Estate) {
  const L = S?.hl?.dary,
    en = predDomem(c, E);
  if (!L?.length || !en || domov() !== c.id) return;
  const [ox, oz] = en.out,
    B = E.blds[en.b],
    // směr od domu ven: dárky jsou vidět, když se vyjde ze dveří
    ven = Math.atan2(oz - (B.z + (B.dir ? B.L : B.D) / 2), ox - (B.x + (B.dir ? B.D : B.L) / 2)),
    stroje = (x: number, z: number) =>
      !!c.yard?.m.some(m => Math.abs(m.x - x) < 6 && Math.abs(m.z - z) < 6) || !!c.yard?.b.some(b => Math.abs(b.x - x) < 3 && Math.abs(b.z - z) < 3);
  for (const d of L) {
    const v = coJe(d.id),
      k = v?.dar[0] as PropKind | undefined,
      D = k && PROPS[k];
    if (!k || !D) continue;
    let p: P2 | null = null,
      ry = d.ry || 0;
    if (d.muj && d.m === c.id && d.x != null && lzeSem(E, k, d.x, d.z!, ry)) p = [d.x, d.z!];
    else if (d.x != null && d.m === c.id) p = najdiMisto(E, k, d.x, d.z!, { max: 1, ry });
    if (!p || Math.hypot(p[0] - d.x!, p[1] - d.z!) > 1.5) {
      delete d.muj;
      const S0 = D.w * D.d,
        r = rng(hash(d.id + c.seed + (d.off || 0)));
      let R = d.off ? 38 : S0 < 3 ? 6 : S0 < 7 ? 9 : S0 < 13 ? 14 : S0 < 34 ? 22 : 32;
      // u dveří zůstane volno a dílna se kvůli tomu nestěhuje
      const vyhni = (x: number, z: number) => Math.hypot(x - ox, z - oz) < 4.5 + Math.max(D.w, D.d) / 2 || stroje(x, z);
      ry = 0;
      for (let t = 0; t < 6 && !p; t++) {
        const a = ven + r.f(-1.5, 1.5),
          q = R + r.f(-1, 4) + t * 3;
        p = najdiMisto(E, k, ox + Math.cos(a) * q, oz + Math.sin(a) * q, { max: 14, vyhni });
      }
      // velký kus se mezi domy nemusí vejít: zkusí se otočený a potom kdekoliv co nejblíž
      for (const [o, max] of [
        [Math.PI / 2, 22],
        [0, 90],
        [Math.PI / 2, 90]
      ])
        if (!p) p = najdiMisto(E, k, ox + Math.cos(ven) * R, oz + Math.sin(ven) * R, { max, vyhni, ry: (ry = o) });
    }
    if (!p) continue;
    [d.x, d.z, d.m, d.ry] = [p[0], p[1], c.id, ry];
    const i = pridej(E, k, p[0], p[1], ry, { on: true }),
      Q = propBox(E.props[i]);
    E.props[i].dar = d.id;
    // pro svoje boty si lidé chodí: každé čtyři dny je na šňůře o jeden pár míň, poslední dva tu zůstanou
    if (k === 'snura_bot') E.props[i].txt = String(Math.max(2, PARU - Math.floor((dayN() - (d.od ??= dayN())) / 4)));
    // led od Bajkalu netaje ani v létě
    if (E.props[i].k === 'ledove_bloky') E.props[i].txt = 'netaje';
    // je to památka, ne skříň plná věcí
    E.lvl.boxes = E.lvl.boxes.filter(b => !(b.kind === k && b.x === Q.x && b.z === Q.z));
  }
}
/** Hráč dárek odklidil kvůli stavbě. Nezmizí, příště bude stát kus dál. */
export function darPryc(id: string) {
  const d: DarS | undefined = S.hl?.dary.find(x => x.id === id);
  if (!d) return;
  d.off = (d.off || 0) + 1;
  delete d.x;
  delete d.z;
  delete d.muj;
}
