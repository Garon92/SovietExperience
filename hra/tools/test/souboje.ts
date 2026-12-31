// Laboratoř soubojů: typická rvačka v místě síly D proti hráči dané úrovně a výbavy.
// Ověřuje, že slova zvládneš / těsně / ještě ne nelžou. Pouští ji tools/test/souboje.mjs
import { G as G0, ui as ui0, spi, boj, nastavStyl } from './robot';
import { S, add, clamp, mk, maxHp, mod } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { rng, Rng } from '../../src/core/rng';
import { navic } from '../../src/core/state';
import { druzinaPryc } from '../../src/game/parta';
import { FOES } from '../../src/data/rules';
import { ITEMS } from '../../src/data/items';
import { MISTA } from '../../src/game/ulice';
import { POV } from '../../src/data/postava';
import { skore, slovo, mojeRany } from '../../src/game/sila';
const G = G0 as any,
  ui = ui0 as any,
  w = window as any;
/** Co hráč téhle úrovně obvykle nosí. */
const ZBR: [number, string[]][] = [
    [1, ['nuz', 'hasak', 'pacidlo']],
    [3, ['sekera', 'kladivo', 'lopatka', 'pistole', 'kuse']],
    [6, ['pistole', 'brokovnice', 'krumpac', 'revolver', 'obrez']],
    [10, ['brokovnice', 'puska', 'ppsh', 'savle', 'obrez']],
    [15, ['samopal', 'puska', 'sks', 'ppsh']],
    [22, ['samopal', 'svd', 'kulomet', 'sks']]
  ],
  ODEV: [number, string[]][] = [
    [-9, []],
    [2, ['vatnik']],
    [4, ['vatnik', 'usanka', 'bagancata']],
    [8, ['plast', 'helma', 'bagancata']],
    [13, ['plast', 'helma', 'bagancata', 'vesta']],
    [21, ['plast', 'helma', 'bagancata', 'pancir']]
  ],
  RUKA = ['nuz', 'hasak', 'pacidlo', 'sekera', 'kladivo', 'lopatka', 'krumpac', 'savle'];
const od = <T>(L: [number, T][], l: number) => (L.filter(x => x[0] <= l).at(-1) || L[0])[1];
function hrac(l: number, r: Rng, lepsi: number) {
  S.lvl = l;
  S.xp = 0;
  // začíná se stejně jako ve hře: povolání dá vlastnosti i dovednosti, každá úroveň bod navíc
  const P = POV[r.pick(Object.keys(POV)) as keyof typeof POV];
  Object.assign(S.a, P.a);
  const A = Object.keys(S.a),
    hl = r.shuf(['sil', 'mrs', 'vyd']);
  for (let i = 1; i < l; i++) {
    const k = (r.ch(0.62) ? hl[i % 2] : r.pick(A)) as 'sil';
    S.a[k] = Math.min(12, S.a[k] + 1);
  }
  const z = r.pick(od(ZBR, l + lepsi)),
    strel = !RUKA.includes(z);
  for (const d in S.dov) (S.dov as any)[d] = Math.min(100, ((P.dov as any)[d] || 0) + Math.round((l - 1) * 1.1));
  const bojova = strel ? 'str' : 'tez';
  S.dov[bojova] = Math.min(100, S.dov[bojova] + l * 2);
  S.eq = {};
  S.inv.length = 0;
  S.parta.length = 0;
  S.uc.length = 0;
  const q = Math.min(4, Math.floor((l + lepsi) / 7));
  S.eq.zbran = mk(z, 1, 0, q);
  if (strel) S.eq.zbran2 = mk(r.pick(['nuz', 'sekera']), 1, 0, 0);
  S.hold = 'zbran';
  for (const o of od(ODEV, l + lepsi)) S.eq[ITEMS[o].slot!] = mk(o, 1, 0, Math.max(0, q - 1));
  for (const n of ['naboje762', 'naboje9', 'naboje12', 'sipky']) add(S.inv, mk(n, 4));
  add(S.inv, mk('obvaz', 1 + Math.floor(l / 4)));
  if (l > 7) add(S.inv, mk('lekarnicka', 1));
}
/** Kdo na hráče ve městě téhle síly čeká: losuje se ze stejných tabulek jako ulice. */
function tlupa(D: number, r: Rng, strelci = false): [string, number] {
  for (let i = 0; i < 400; i++) {
    const T = MISTA[r.pick(Object.keys(MISTA))],
      W: Record<string, number> = {};
    T.forEach(
      (q, j) =>
        (W[j] =
          ['clovek', 'obchodnik', 'nic'].includes(q[0]) || !FOES[q[0]] || FOES[q[0]].kr || (strelci && !/strelec|odstrel/.test(FOES[q[0]].ai))
            ? 0
            : Math.max(0, q[1] + q[2] * (D - 1)))
    );
    if (!Object.values(W).some(v => v > 0)) continue;
    const q = T[+r.w(W)],
      n = r.int(q[3], q[4]);
    return [q[0], n + (['lupic', 'maroder', 'pes', 'vojak'].includes(q[0]) ? navic(G.c, 'lab' + r(), false) : 0)];
  }
  return ['maroder', 2];
}
/** Soupeři nestojí hned u hráče, ale na dohled opodál: jen tak se střílí na dálku. Kolik jich opravdu je. */
function zdalky(kdo: string, n: number, dal: number, r: Rng): number {
  const me = G.me,
    P: [number, number][] = [];
  for (let i = 0; i < 500 && P.length < n; i++) {
    const a = r() * Math.PI * 2,
      d = dal + r.f(-2, 2),
      x = Math.round(me.x + Math.cos(a) * d),
      z = Math.round(me.z + Math.sin(a) * d);
    if (G.lvl.free(x, z) && G.lvl.los([me.x, me.z], [x, z]) && !G.occu(x, z) && !P.some(q => q[0] === x && q[1] === z)) P.push([x, z]);
  }
  if (P.length < n) return 0;
  P.forEach((p, i) => (G.foe(kdo, 'lab' + r() + ':' + i, p, G.units, me.y, 'zly', n).angry = true));
  G.look2();
  G.fight(false);
  return n;
}
async function klid() {
  if (G.F) G.F.end('zkouška', true);
  await spi(2);
  for (let j = 0; j < 8 && ui.cur; j++) ui.close();
  document.querySelectorAll('.pri').forEach(q => q.remove());
  G.poVyhre = undefined;
  G.lock = false;
  G.mode = 'volno';
  for (const u of [...G.units]) if (u !== G.me) u.dispose();
  G.units = G.street = [];
}
/** her soubojů: úroveň, síla, výbava; vrátí řádky [lvl, D, lepší výbava, poměr, slovo, výhra, zbylo %, kdo]. */
/** Co má hráč navíc proti běžnému: podle toho se měří, kolik která volba opravdu váží. */
type Navic = { a?: Record<string, number>; perks?: Record<string, number>; umi?: string[] };
async function souboje(
  o: { her?: number; seed?: number; ms?: number; hod?: number; strelci?: boolean; dal?: number; lvl?: [number, number]; navic?: Navic } = {}
) {
  const r = rng(o.seed || 5),
    V: any[] = [],
    T0 = performance.now();
  SPD.sim = true;
  SPD.k = 60;
  nastavStyl('opatrny');
  if (G.floor) {
    G.exit();
    for (let i = 0; i < 300 && (G.floor || G.lock); i++) (G.update(0.03), await spi(1));
  }
  const pad = G.hurt.bind(G);
  let mrtev = false;
  G.hurt = (n: number, soft?: boolean) => (n >= S.hp && (mrtev = true), pad(Math.min(n, Math.max(0, S.hp - 1)), soft));
  S.moc.sef = {};
  S.svit = {};
  for (let i = 0; i < (o.her || 100) && performance.now() - T0 < (o.ms || 60000); i++) {
    await klid();
    const l = r.int(...(o.lvl || [1, 28])),
      D = o.lvl ? clamp(1 + l * 0.3 + r.f(-1, 1.5), 1, 9) : r.int(2, 18) / 2,
      lepsi = r.int(-3, 4);
    hrac(l, r, lepsi);
    S.perks = { ...(o.navic?.perks || {}) };
    S.umi = [...(o.navic?.umi || [])];
    for (const [k, n] of Object.entries(o.navic?.a || {})) S.a[k as 'sil'] += n;
    G.c.danger = D;
    S.t = (4 + i) * 1440 + (o.hod ?? 12) * 60;
    S.food = S.water = S.warm = S.nrg = 80;
    S.rad = 0;
    S.hp = maxHp();
    mrtev = false;
    const [kdo, n] = tlupa(D, r, o.strelci),
      p = 0;
    void p;
    // každý třetí jde s někým
    druzinaPryc(G);
    S.parta.length = 0;
    for (let j = r.ch(0.35) ? r.int(1, 2) : 0; j > 0; j--) {
      const q: any = {
        id: 'lab' + i + j,
        name: 'Pokus',
        por: 'maskovany',
        job: '',
        lvl: Math.max(1, Math.min(8, Math.round(l / 4 + r.f(-1, 1)))),
        f: false,
        mood: 1,
        ver: 80,
        eq: {}
      };
      q.eq.zbran = mk(r.pick(od(ZBR, l)), 1, 0, 0);
      S.parta.push(q);
      const v = G.around1(G.me.x, G.me.z).find(
        (p: any) => !G.units.some((u: any) => u.x === p[0] && u.z === p[1]) && (p[0] !== G.me.x || p[1] !== G.me.z)
      );
      if (v) G.druhSem(q, v);
    }
    const p2 = skore(D);
    if (o.dal) zdalky(kdo, n, o.dal, r);
    else G.jump(kdo, n);
    if (G.mode !== 'boj') continue;
    const kolik = G.F.foes.length;
    const v0 = S.stats.vyhry || 0;
    await boj();
    const vyhra = !mrtev && (S.stats.vyhry || 0) > v0;
    V.push([
      l,
      D,
      lepsi,
      +p2.toFixed(2),
      slovo(p2),
      vyhra ? 1 : 0,
      Math.round((S.hp / maxHp()) * 100),
      kolik + '×' + kdo,
      S.eq.zbran?.i,
      Math.round(mod('arm')),
      mrtev ? 'mrtev' : '',
      +mojeRany(4 + D, 6).toFixed(1),
      maxHp(),
      Math.round(mod('dodge')),
      kdo,
      kolik,
      S.parta.length
    ]);
  }
  G.hurt = pad;
  return JSON.stringify(V);
}
w.souboje = souboje;
/** Pro zkoušky míst, která mají vlastní stráže: hráč dané úrovně a robot, který za něj dobojuje. */
w.lab = { hrac, boj, nastavStyl, maxHp, SPD, skore, tlupa };
