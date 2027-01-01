/** Chůze klávesami: do každých dveří, vchodu, na schody i ven se dá dojít ze všech stran, aniž by se hráč musel strefit na dlaždici. */
import { koukaSe, sipka, strana } from '../../src/core/strana';
import { over, nova, konec } from './svet';
import { kamKlavesami, type KamKrok } from '../../src/game/klavesami';
import { Floor } from '../../src/world/interior';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { E_OPEN, E_SHUT, type Door, type P2 } from '../../src/world/level';
import { jdiVolne, telesa, TELO } from '../../src/game/chuze';

let prosel = 0,
  ven = 0,
  sch = 0,
  vch = 0;
const zle: string[] = [];
/** Hráč se vším, co od hry chůze potřebuje. Dveře otvírá stejně jako hra: vnitřní a svoje. */
function hrac(co: object): any {
  const G: any = {
    mode: 'volno',
    units: [],
    look2() {},
    krokHrace() {},
    aside() {},
    mine: () => false,
    occu: () => false,
    rozbehni() {},
    otevriPred(x: number, z: number, a: number, b: number) {
      const d = G.lvl.doorAt(x, z, a, b) as Door | undefined;
      if (!d || d.brick || d.open || (d.kind !== 'vnitrni' && !G.mine(d))) return;
      d.open = true;
      G.lvl.setEdge(d.x, d.z, d.side, E_OPEN);
      otevrene.push(d);
    },
    me: {
      spd: 3.1,
      y: 0,
      path: [],
      goto(p: P2[]) {
        this.path = p;
        this.volne = this.stoji = false;
      }
    },
    ...co
  };
  return G;
}
let otevrene: Door[] = [],
  vZdi = 0;
/** Drží směr, dokud se něco nestane, a vrátí, čím to skončilo. */
function drz(G: any, z: P2, s: P2, kroku = 7): { k: KamKrok | null; pres: Door[]; kde: P2 } {
  const pres: Door[] = [],
    me = G.me,
    l = Math.hypot(...s);
  [me.x, me.z] = z;
  [me.px, me.pz] = [z[0] + 0.5, z[1] + 0.5];
  me.goto([]);
  let k: KamKrok | null = null,
    stal = 0;
  for (let i = 0; i < kroku * 14 && !k && stal < 12 && !pres.length; i++) {
    const [x, y, a, b] = [me.x, me.z, me.px, me.pz];
    k = jdiVolne(G, { v: [s[0] / l, s[1] / l], run: false, mriz: s, novy: true }, 1 / 30);
    stal = Math.hypot(me.px - a, me.pz - b) < 0.01 ? stal + 1 : 0;
    // ani kousek těla nesmí být ve zdi nebo v nábytku
    if (!telesa(G).volno(me.px, me.pz, TELO - 0.03)) vZdi++;
    const d = (me.x === x) !== (me.z === y) && G.lvl.doorAt(x, y, me.x - x, me.z - y);
    if (d) pres.push(d);
  }
  me.goto([]);
  for (const d of otevrene) ((d.open = false), G.lvl.setEdge(d.x, d.z, d.side, E_SHUT));
  otevrene = [];
  return { k, pres, kde: [me.x, me.z] };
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
        hrac({ city: E, floor: F, lvl: F.lvl, mine: (d: Door) => d.kind === 'byt' && d.flat === 1 }),
        `${mesto} ${b.kind} ${en.b}/${en.sec}/${f}`
      );
    }
  }
  const G = hrac({ city: E, lvl: E.lvl });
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
over(!vZdi, `tělo nikde nevleze do zdi ani do nábytku: ${vZdi}`);
over(prosel > 300 && vch > 40 && sch > 20 && ven > 20, `zkoušek je dost: dveře ${prosel}, vchody ${vch}, schody ${sch}, východy ${ven}`);
// šipka k cíli a strana zvuku: šikmo podle kamery, z očí podle toho, kam se hráč dívá
over([sipka(9, 0), sipka(0, 9), sipka(-9, 0), sipka(0, -9), sipka(9, 9), sipka(9, -9)].join('') === '↘↙↖↗↓→', 'šikmo vede osa x doprava dolů');
let vedle = '';
for (const yaw of [0, 0.7, 2.2, -1.4, 3.1]) {
  koukaSe(yaw);
  const s = Math.sin(yaw) * 20,
    c = Math.cos(yaw) * 20;
  if ([sipka(s, c), sipka(-c, s), sipka(-s, -c), sipka(c, -s)].join('') !== '↑→↓←' || strana(-c, s) < 20 || Math.abs(strana(s, c)) > 0.01)
    vedle += ' ' + yaw;
}
koukaSe();
over(!vedle && strana(1, 0) === 1, `z očí je nahoru rovně před hráčem, ať se dívá kamkoliv${vedle}`);
konec();
