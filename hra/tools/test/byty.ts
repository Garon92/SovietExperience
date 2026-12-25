// Byty: každý půdorys drží pohromadě, do každého pokoje se dá dojít, ke každé skříni taky, okna jsou nad sebou a sousedé nejsou stejní.
import { KRAJE, KRAJE_SVAZU } from '../../src/data/kraje';
import { BYDLELI } from '../../src/data/najemnici';
import { makeMesto } from '../../src/world/mesto2';
import { vsechnyPudorysy } from '../../src/world/byty';
import { jeByty, jeDum, patro } from '../../src/world/domy';
import { E_WALL, E_WIN } from '../../src/world/level';
import { Floor } from '../../src/world/interior';
import { NAJEMNICI } from '../../src/world/najemnici';
import { PROPS } from '../../src/world/props';
import { rng } from '../../src/core/rng';

const chyby: string[] = [],
  t0 = Date.now(),
  sem = +(process.env.SEED || 1),
  POCET = +(process.env.PATER || 260);
const zle = (s: string) => void chyby.push(s);

// ——— půdorysy ———
for (const [n, t] of vsechnyPudorysy()) {
  const W = t.rows[0].length,
    H = t.rows.length,
    at = (x: number, z: number) => (x >= 0 && z >= 0 && x < W && z < H ? t.rows[z][x] : '');
  if (t.rows.some(r => r.length !== W)) zle(`${n}: řádky nejsou stejně dlouhé`);
  const pism = [...new Set(t.rows.join(''))];
  // každé písmeno je jeden kus
  for (const c of pism) {
    if (!t.map[c]) zle(`${n}: neznámé písmeno ${c}`);
    const V = new Set<string>();
    let kusu = 0;
    for (let z = 0; z < H; z++)
      for (let x = 0; x < W; x++) {
        if (at(x, z) !== c || V.has(x + ',' + z)) continue;
        kusu++;
        const S: [number, number][] = [[x, z]];
        V.add(x + ',' + z);
        while (S.length) {
          const [a, b] = S.pop()!;
          for (const [p, q] of [
            [a + 1, b],
            [a - 1, b],
            [a, b + 1],
            [a, b - 1]
          ] as [number, number][])
            if (at(p, q) === c && !V.has(p + ',' + q)) {
              V.add(p + ',' + q);
              S.push([p, q]);
            }
        }
      }
    if (kusu > 1) zle(`${n}: ${c} je na ${kusu} kusy`);
  }
  // sousedí spolu, co má mít dveře?
  const vedle = (a: string, b: string) => {
    for (let z = 0; z < H; z++)
      for (let x = 0; x < W; x++) if (at(x, z) === a && [at(x + 1, z), at(x - 1, z), at(x, z + 1), at(x, z - 1)].includes(b)) return true;
    return false;
  };
  const cesty = [...t.doors, ...(t.volne || []), ...['q', 'h', 'H'].filter(c => pism.includes(c)).map(c => '0' + c)];
  for (const d of cesty) if (!vedle(d[0], d[1])) zle(`${n}: dveře ${d} nemají kudy`);
  const D = new Set(['0']);
  for (let i = 0; i < 20; i++) for (const d of cesty) if (D.has(d[0]) || D.has(d[1])) D.add(d[0]).add(d[1]);
  for (const c of pism) if (!D.has(c)) zle(`${n}: do ${c} se nedá dojít`);
}

// ——— hotová patra ve městech všech krajů ———
const r = rng(sem * 977),
  E = KRAJE.flatMap((k, i) =>
    [0, 1].map(j => ({
      kraj: k.id,
      e: makeMesto(sem * 1000 + i * 7 + j, { kraj: k.id, vel: j ? 3 : 1, tags: [], obd: (i + j) % 4, ruin: 0.2 + 0.2 * j } as any)
    }))
  );
let pater = 0,
  bytu = 0,
  schranek = 0,
  veci = 0,
  mensi = 1e9,
  nej = 0;
const kdo: Record<string, number> = {},
  druhy = new Set<string>();
for (const { kraj, e } of E)
  for (const b of e.blds.filter(q => jeByty(q))) {
    // okna do ulice: hranice místností v předním řádku se mezi patry nehýbou
    b.tpl.forEach((_, s) => {
      const hran = (f: number) => {
        const w = patro(b, s, f).rows.at(-1)!;
        return [...w].map((c, i) => (i && c !== w[i - 1] ? i : '')).join('');
      };
      for (let f = 1; f < b.floors; f++) if (hran(f) !== hran(0)) zle(`${b.id}/${s}: okna ${f}. patra nejsou nad přízemím`);
    });
  }
// první město: domov má všechno, co k němu patří (v Moskvě se nezačíná, ta je dobrovolná)
KRAJE_SVAZU.forEach((k, i) => {
  for (const j of [0, 1, 2]) {
    const e = makeMesto(sem * 3000 + i * 11 + j, { kraj: k.id, vel: 2, tags: [], obd: j, ruin: 0.3, prvni: true } as any),
      h = e.home,
      b = e.blds[h.b];
    if (!b || !jeByty(b)) {
      zle(`${k.id}: první město nemá domov`);
      continue;
    }
    const F = new Floor(b, h.sec, h.floor, sem + j, { kraj: k.id }),
      M = F.rooms.filter(q => q.flat === h.flat).map(q => q.type as string);
    for (const co of ['obyvak', 'kuchyn', 'loznice', 'predsin', 'koupelna']) if (!M.includes(co)) zle(`${k.id} ${b.kind}: domovu chybí ${co}`);
    const w = (f: number) => [...patro(b, h.sec, f).rows.at(-1)!].map((c, x, R) => (x && c !== R[x - 1] ? x : '')).join('');
    if (w(h.floor) !== w(0)) zle(`${k.id} ${b.kind}: okna domova nejsou nad ostatními`);
  }
});
for (let i = 0; i < POCET; i++) {
  const { kraj, e } = r.pick(E),
    B = e.blds.filter(q => jeByty(q) || jeDum(q));
  if (!B.length) continue;
  const b = r.pick(B),
    s = r.int(0, b.tpl.length - 1),
    f = r.int(0, b.floors - 1),
    kde = `${kraj} ${b.kind} ${b.id}/${s}/${f}`,
    t = Date.now();
  let F: Floor;
  try {
    F = new Floor(b, s, f, sem * 1000 + i, { kraj });
  } catch (x: any) {
    zle(`${kde} spadlo: ${x.message}`);
    continue;
  }
  nej = Math.max(nej, Date.now() - t);
  pater++;
  const L = F.lvl;
  // odkud: schody, u domků dveře ven
  const V = new Uint8Array(L.w * L.h),
    S: number[] = [],
    zac = F.rooms.find(q => q.type === 'schody')?.cells.filter(c => !L.solid[L.i(...c)]) || F.exit || [];
  for (const c of zac) {
    V[L.i(...c)] = 1;
    S.push(L.i(...c));
  }
  while (S.length) {
    const c = S.pop()!,
      x = (c % L.w) + L.ox,
      z = Math.floor(c / L.w) + L.oz;
    for (const [a, q] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      if (!L.in(x + a, z + q)) continue;
      const h = L.edge(x, z, a, q),
        n = L.i(x + a, z + q);
      if (V[n] || L.solid[n] || ((h === E_WALL || h === E_WIN) && !L.doors.some(d => d.brick && dvere(d, x, z, a, q)))) continue;
      V[n] = 1;
      S.push(n);
    }
  }
  for (const R of F.rooms)
    if (R.type !== 'skala' && !R.cells.some(c => V[L.i(...c)])) {
      zle(`${kde}: do ${R.type} (${R.ch}) se nedá dojít`);
      if (process.env.MAPA)
        console.log(
          kde,
          F.flats.map(q => q.theme + ' ' + q.styl.stav).join(' | '),
          '\n' + mapa(F, V),
          '\n',
          JSON.stringify(L.doors.map(d => [d.x - L.ox, d.z - L.oz, d.side, d.flat])),
          F.puts
            .filter(p => p.room === R.id)
            .map(p => p.k + ' ' + (p.x - L.ox) + ',' + (p.z - L.oz))
            .join('; ')
        );
    }
  for (const x of L.boxes) {
    let ok = false;
    for (let j = 0; j < x.d && !ok; j++)
      for (let k = 0; k < x.w && !ok; k++)
        ok = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ].some(([a, q]) => L.in(x.x + k + a, x.z + j + q) && !!V[L.i(x.x + k + a, x.z + j + q)]);
    if (!ok) zle(`${kde}: k ${x.kind} se nedá dojít`);
  }
  for (const d of L.doors) if (L.solid[L.i(d.x, d.z)]) zle(`${kde}: dveře jsou zastavěné`);
  if (!jeByty(b)) continue;
  for (const B of F.flats) {
    if (!BYDLELI[B.theme]) zle(`${kde}: nájemník ${B.theme} nemá kořist`);
    if (B.brick) continue;
    kdo[B.theme] = (kdo[B.theme] || 0) + 1;
    const P = F.puts.filter(p => F.rooms[p.room].flat === B.n),
      n = L.boxes.filter(x => F.rooms[x.room!].flat === B.n).length;
    P.forEach(p => druhy.add(p.k));
    bytu++;
    schranek += n;
    veci += P.length;
    mensi = Math.min(mensi, P.length);
    if (P.length < 6 && B.theme !== 'prazdny' && B.styl.stav !== 'vybrany') zle(`${kde}: byt ${B.theme} je skoro prázdný (${P.length})`);
  }
  if (F.flats.length === 2 && F.flats[0].theme === F.flats[1].theme && F.flats[0].theme !== 'prazdny')
    zle(`${kde}: oba byty jsou stejné (${F.flats[0].theme})`);
}
/** Písmena místností, velké # = zastavěno, tečka = kam se dá dojít. */
function mapa(F: Floor, V: Uint8Array) {
  const L = F.lvl;
  return Array.from({ length: L.h }, (_, z) =>
    Array.from({ length: L.w }, (_, x) => {
      const i = z * L.w + x;
      return F.rooms[F.map[i]].ch + (L.solid[i] ? '#' : V[i] ? '.' : ' ');
    }).join('')
  ).join('\n');
}
function dvere(d: { x: number; z: number; side: 'N' | 'W' }, x: number, z: number, a: number, q: number) {
  return d.side === 'N' ? d.x === x && q !== 0 && d.z === Math.max(z, z + q) : d.z === z && a !== 0 && d.x === Math.max(x, x + a);
}
// každý nájemník má v bytě aspoň tři věci, které nikdo běžný nemá
for (const [k, n] of Object.entries(NAJEMNICI)) {
  if (!BYDLELI[k]) zle(`nájemník ${k} chybí v kořisti`);
  if (n.L.length < 4) zle(`nájemník ${k} má v obýváku málo věcí`);
}
for (const k of Object.keys(BYDLELI)) if (!NAJEMNICI[k] && !['zaklad', 'komunalka', 'kolej'].includes(k)) zle(`${k} nikde nebydlí`);
for (const p of druhy) if (!(p in PROPS)) zle('neznámá věc ' + p);
if (chyby.length) {
  console.log([...new Set(chyby)].slice(0, 40).join('\n'));
  console.error(`byty: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(
  `byty v pořádku: ${vsechnyPudorysy().length} půdorysů, ${pater} pater, ${bytu} bytů (${Object.keys(kdo).length} nájemníků), ` +
    `na byt ${(veci / bytu).toFixed(1)} věcí a ${(schranek / bytu).toFixed(1)} schránek, nejmíň ${mensi}, nejdelší patro ${nej} ms, ${((Date.now() - t0) / 1000).toFixed(0)} s`
);
