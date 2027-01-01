// V boji platí pro parťáka totéž co pro hráče: zbraň udělá svoje v ruce obou, palba nikoho nepřišpendlí navždy a kryje jen to,
// přes co střela opravdu letí.
import { S, mk } from '../../src/core/state';
import { UMI_ZBRAN } from '../../src/data/boj';
import { ITEMS } from '../../src/data/items';
import { Level } from '../../src/world/level';
import { boj, konec, over } from './svet';

const stav = (w: any) => ({ hori: !!w.fx.hori, oslepen: !!w.fx.oslepen, krvaci: !!w.fx.krvaci, omracen: !!w.fx.omracen, slow: w.slow > 0 });
const KUSU = 60;
for (const [id, Z] of Object.entries(UMI_ZBRAN)) {
  if (!ITEMS[id]) continue;
  const vysledek = { ja: {} as any, druh: {} as any };
  let sousedJa = 0,
    sousedDruh = 0,
    nejvic = 0;
  for (const kdo of ['ja', 'druh'] as const) {
    const { G, f, postav, parta } = boj() as any,
      u = parta(6, 3),
      A = postav('lupic', 7, 3),
      B = postav('lupic', 7, 4);
    G.me.x = 6;
    G.me.z = 2;
    Object.assign(u.crew, { rysy: [], ver: 60, dov: {}, lvl: 3 });
    S.parta = [u.crew];
    f.blow = async () => {};
    f.komu = () => A;
    const H: any[] = [],
      harm = f.harm.bind(f);
    f.harm = async (w: any, k: number, cr: boolean, d: any, q: any) => (H.push(w), harm(w, k, cr, d, q));
    for (let n = 0; n < KUSU; n++) {
      H.length = 0;
      f.used.clear();
      for (const w of [A, B])
        Object.assign(w, {
          hp: 5000,
          max: 5000,
          foe: { ...w.foe, arm: 0, dodge: 0 },
          a: { look: { kind: 'clovek' } },
          ry: 0,
          fx: {},
          slow: 0,
          uhnul: 0
        });
      u.crew.eq.zbran = mk(id, 1);
      if (kdo === 'ja') await f.zasah(A, { ...ITEMS[id] }, Z, 'telo');
      else {
        await f.mateTurn(u);
        nejvic = Math.max(nejvic, A.uhnul);
      }
      if (H.includes(B)) kdo === 'ja' ? sousedJa++ : sousedDruh++;
      const s = stav(A) as any;
      for (const k in s) if (s[k]) vysledek[kdo][k] = (vysledek[kdo][k] || 0) + 1;
    }
  }
  for (const k of ['hori', 'oslepen', 'krvaci', 'omracen', 'slow'])
    over(!!vysledek.ja[k] === !!vysledek.druh[k], `${id}: ${k} u hráče ${vysledek.ja[k] || 0}×, u parťáka ${vysledek.druh[k] || 0}× z ${KUSU}`);
  over(!!sousedJa === !!sousedDruh, `${id}: vedle stojícího trefí hráč ${sousedJa}×, parťák ${sousedDruh}×`);
  over(nejvic === (Z.tlak || 0), `${id}: parťák za jeden tah ubral ${nejvic} akcí místo ${Z.tlak || 0}`);
}

// ——— kryt: přes kterou hranu střela přiletí, ta věc kryje ———
{
  const { f, G } = boj() as any,
    L = (G.lvl = new Level('patro', 0, 0, 26, 26)),
    kryt = (n: [number, number], dx: number, dz: number, nizka = true) => {
      const i = L.i(12 + n[0], 12 + n[1]),
        [s, l] = [L.solid[i], L.low[i]];
      L.solid[i] = 1;
      L.low[i] = nizka ? 1 : 0;
      const k = f.kryt(12, 12, 12 + dx, 12 + dz);
      L.solid[i] = s;
      L.low[i] = l;
      return !!k;
    };
  let ano = 0;
  for (let dx = -7; dx <= 7; dx++)
    for (let dz = -7; dz <= 7; dz++) {
      if (!dx && !dz) continue;
      for (const n of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ] as [number, number][]) {
        // střed cíle → střelec: která strana čtverce se protne první
        const t = Math.max(Math.abs(dx), Math.abs(dz)),
          ceka = (n[0] ? dx * n[0] : dz * n[1]) === t,
          je = kryt(n, dx, dz);
        over(je === ceka, `věc ${n} a střelec ${dx},${dz}: kryje ${je}`);
        if (je) ano++;
        over(!kryt(n, dx, dz, false), `vysoká věc ${n} se počítá jako kryt`);
        // zrcadlově a otočeně totéž
        over(je === kryt([-n[0], n[1]], -dx, dz) && je === kryt([n[1], n[0]], dz, dx), `věc ${n} a střelec ${dx},${dz}: zrcadlově jinak`);
      }
      // šikmo přesně přes roh: kryje i to, co stojí na rohu
      const roh: [number, number] = [Math.sign(dx), Math.sign(dz)];
      if (roh[0] && roh[1]) over(kryt(roh, dx, dz) === (Math.abs(dx) === Math.abs(dz)), `věc na rohu a střelec ${dx},${dz}`);
    }
  over(ano > 200, `krytů jen ${ano}`);
}
konec();
