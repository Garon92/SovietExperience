/** Chůze klávesami: do každých dveří, vchodu, na schody i ven se dá dojít ze všech stran, aniž by se hráč musel strefit na dlaždici. */
import { over, nova, konec } from './svet';
import { kamKlavesami, type KamKrok } from '../../src/game/klavesami';
import { Floor } from '../../src/world/interior';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import type { Door, P2 } from '../../src/world/level';

let prosel = 0,
  ven = 0,
  sch = 0,
  vch = 0;
const zle: string[] = [];
/** Drží směr, dokud se něco nestane, a vrátí, čím to skončilo. */
function drz(G: any, z: P2, s: P2, kroku = 7): { k: KamKrok | null; pres: Door[]; kde: P2 } {
  const pres: Door[] = [];
  [G.me.x, G.me.z] = z;
  for (let i = 0; i < kroku; i++) {
    const k = kamKlavesami(G, s, () => true);
    if (!k || k.co !== 'krok') return { k, pres, kde: [G.me.x, G.me.z] };
    const [a, b] = [k.kam[0] - G.me.x, k.kam[1] - G.me.z];
    if (!a || !b) {
      const d = G.lvl.doorAt(G.me.x, G.me.z, a, b);
      if (d) pres.push(d);
    }
    [G.me.x, G.me.z] = k.kam;
    if (pres.length) return { k, pres, kde: k.kam };
  }
  return { k: null, pres, kde: [G.me.x, G.me.z] };
}
function patro(G: any, kde: string) {
  const L = G.lvl,
    F = G.floor,
    vede = (x: number, z: number, a: number, b: number) => L.mine(() => L.step(x, z, a, b, true)) && !L.doorAt(x, z, a, b);
  for (const d of L.doors as Door[]) {
    if (d.brick) continue;
    const N = d.side === 'N';
    for (const sm of [1, -1]) {
      // sm 1 = zdola nahoru (proti ose), -1 = z druhé strany
      const T: P2 = sm > 0 ? [d.x, d.z] : N ? [d.x, d.z - 1] : [d.x - 1, d.z],
        s: P2 = N ? [0, -sm] : [-sm, 0];
      if (!L.free(...T)) continue;
      const moje = d.kind === 'vnitrni' || d.open || G.mine(d);
      // za dveřmi může něco stát: pak se jimi projít nedá ani myší
      if (moje && !L.mine(() => L.step(...T, ...s, true))) continue;
      for (const o of [0, 1, -1, 2, -2]) {
        let z: P2 = T,
          ok = true;
        for (let i = 0; i < Math.abs(o) && ok; i++) {
          const k: P2 = N ? [Math.sign(o), 0] : [0, Math.sign(o)];
          ok = vede(...z, ...k);
          z = [z[0] + k[0], z[1] + k[1]];
        }
        // kdo má rovně volno, ten jde rovně
        if (!ok || (o && vede(...z, ...s))) continue;
        const r = drz(G, z, s);
        // blíž byl jiný průchod toutéž zdí: i tudy se hráč dostal tam, kam tlačil
        if ((r.kde[0] - z[0]) * s[0] + (r.kde[1] - z[1]) * s[1] > 0) prosel++;
        else if (moje ? !r.pres.length && r.k?.co !== 'dvere' : r.k?.co !== 'dvere' && !r.pres.length) {
          if (r.k?.co !== 'schody' && r.k?.co !== 'ven')
            zle.push(`${kde} ${d.kind} ${d.x},${d.z} ${d.side} rovně z ${o}: ${JSON.stringify(r.k)} v ${r.kde}`);
        } else prosel++;
        // šikmo: jedna klávesa, a klouže se ke dveřím
        for (const bok of [1, -1]) {
          if (!moje || (o && Math.sign(o) === bok)) continue;
          const q: P2 = N ? [bok, s[1]] : [s[0], bok];
          // kde se dá jít opravdu šikmo, tam se jde šikmo
          if (L.mine(() => L.step(...z, ...q))) continue;
          const t = drz(G, z, q);
          if (!t.pres.length) {
            const [a, b] = t.kde;
            // cestou se otevřelo místo, kudy se dá jít šikmo pryč ode zdi
            if (Math.abs(a - T[0]) + Math.abs(b - T[1]) > Math.abs(o) + 1) continue;
            zle.push(`${kde} ${d.kind} ${d.x},${d.z} ${d.side} šikmo ${bok} z ${o}: ${JSON.stringify(t.k)} v ${t.kde}`);
          } else prosel++;
        }
      }
    }
  }
  const top = (F.b.top?.[F.sec] ?? F.b.floors) - 1;
  for (const [S, nahoru] of [
    [F.up, true],
    [F.down, false]
  ] as [{ at: P2; tiles: P2[] } | undefined, boolean][]) {
    if (!S || (nahoru && F.f >= top)) continue;
    const K = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as P2[]).filter(([a, b]) => S.tiles.some(t => t[0] === S.at[0] + a && t[1] === S.at[1] + b)); // prettier-ignore
    if (!K.some(s => drz(G, S.at, s, 1).k?.co === 'schody'))
      zle.push(`${kde} schody ${nahoru ? 'nahoru' : 'dolů'} z ${S.at}: ${JSON.stringify(S.tiles)}`);
    else sch++;
  }
  if (F.exit) {
    for (const t of F.exit as P2[]) {
      if (!L.free(...t)) continue;
      if (
        !(
          [
            [1, 0],
            [0, 1]
          ] as P2[]
        ).some(s => drz(G, t, s, 1).k?.co === 'ven')
      )
        zle.push(`${kde} ven z ${t}`); // prettier-ignore
      else ven++;
    }
  }
}
for (const [mesto, seed] of [
  ['vorkuta', 11],
  ['kazan', 5],
  ['jakutsk', 777]
] as [string, number][]) {
  const { G: H } = nova('vorkuta', seed) as any,
    E = postav(nove(mesto)) as any,
    videno: Record<string, number> = {};
  for (const en of E.entries) {
    const b = E.blds[en.b];
    if ((videno[b.kind] = (videno[b.kind] || 0) + 1) > 2) continue;
    for (const f of new Set([0, 1, b.floors - 1])) {
      if (f >= (b.top?.[en.sec] ?? b.floors)) continue;
      const F = new Floor(b, en.sec, f, H.c.seed, { kraj: H.c.kraj, own: new Set([1]) } as any);
      patro(
        { city: E, floor: F, lvl: F.lvl, me: { x: 0, z: 0 }, mine: (d: Door) => d.kind === 'byt' && d.flat === 1 },
        `${mesto} ${b.kind} ${en.b}/${en.sec}/${f}`
      );
    }
  }
  const G = { city: E, lvl: E.lvl, me: { x: 0, z: 0 } };
  for (const en of E.entries) {
    const s: P2 = en.side === 'N' ? [0, -1] : [-1, 0];
    for (const o of [0, 1, -1]) {
      const z: P2 = en.side === 'N' ? [en.out[0] + o, en.out[1]] : [en.out[0], en.out[1] + o];
      if (!G.lvl.free(...z) || (o && G.lvl.step(...z, ...s))) continue;
      const r = drz(G, z, s);
      if (r.k?.co !== 'vchod') zle.push(`${mesto} vchod ${en.b}/${en.sec} z ${o}: ${JSON.stringify(r.k)}`);
      else vch++;
    }
  }
  // jednou zmáčknuto: po projití dveřmi se další nevezmou, dokud se klávesa nepustí
  const en = E.entries[0],
    s: P2 = en.side === 'N' ? [0, -1] : [-1, 0];
  [G.me.x, G.me.z] = en.out;
  over(kamKlavesami(G as any, s, () => true, true)?.co === 'vchod', mesto + ': do vchodu se vejde novým stiskem');
  over(!kamKlavesami(G as any, s, () => true, false), mesto + ': držená klávesa z minulých dveří dovnitř nevede');
}
over(!zle.length, `do dveří se dojde klávesami ze všech stran (${zle.length} špatně: ${zle.slice(0, 6).join(' · ')})`);
over(prosel > 300 && vch > 40 && sch > 20 && ven > 20, `zkoušek je dost: dveře ${prosel}, vchody ${vch}, schody ${sch}, východy ${ven}`);
konec();
