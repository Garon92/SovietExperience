/** Skutečná těla věcí: kam se dojde po dlaždicích, tam se dojde i volnou chůzí, a zdí ani zamčenými dveřmi se neprojde. Kolem člověka v chodbě se protáhne každý. */
import { over, nova, konec } from './svet';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { jdiVolne, TELO } from '../../src/game/chuze';
import { Floor } from '../../src/world/interior';
import { E_SHUT, type Door, type Level, type P2 } from '../../src/world/level';
import { PROPS, type PropDef, type PropKind } from '../../src/world/props';
import { Telesa, telaVeci } from '../../src/world/teleso';

nova('gorkij', 5);
// ——— těla věcí ———
{
  const K = (Object.keys(PROPS) as PropKind[]).filter(k => (PROPS[k] as PropDef).solid),
    zle: string[] = [];
  let uzsi = 0;
  for (const k of K) {
    const { w, d } = PROPS[k],
      T = telaVeci(k),
      X0 = Math.min(...T.map(t => t[0])),
      X1 = Math.max(...T.map(t => t[2])),
      Z0 = Math.min(...T.map(t => t[1])),
      Z1 = Math.max(...T.map(t => t[3]));
    if (!T.length || !T.every(t => t.every(Number.isFinite) && t[2] >= t[0] && t[3] >= t[1])) zle.push(k);
    // tělo nesmí vyčnívat daleko z půdorysu, podle kterého se věci rozestavují
    if (X0 < -w / 2 - 2.6 || X1 > w / 2 + 2.6 || Z0 < -d / 2 - 2.6 || Z1 > d / 2 + 2.6) zle.push(k + ' mimo');
    if (w - (X1 - X0) + d - (Z1 - Z0) > 0.2) uzsi++;
  }
  over(!zle.length, 'každá věc má tělo ' + zle.slice(0, 6).join(', '));
  over(uzsi > 250, `věci jsou užší než jejich dlaždice: ${uzsi} z ${K.length}`);
}
// ——— kam se dojde ———
const H = 4;
function jemne(L: Level, T: Telesa, a: P2) {
  const W = L.w * H,
    V = L.h * H,
    D = new Uint8Array(W * V),
    ok = new Int8Array(W * V),
    vol = (i: number) => ok[i] || (ok[i] = T.volno(L.ox + ((i % W) + 0.5) / H, L.oz + (Math.floor(i / W) + 0.5) / H, TELO) ? 1 : -1),
    Q = [Math.floor((a[1] - L.oz + 0.5) * H) * W + Math.floor((a[0] - L.ox + 0.5) * H)];
  D[Q[0]] = 1;
  while (Q.length) {
    const c = Q.pop()!,
      x = c % W,
      z = Math.floor(c / W);
    for (const [p, q] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const X = x + p,
        Z = z + q,
        n = Z * W + X;
      if (X < 0 || Z < 0 || X >= W || Z >= V || D[n] || vol(n) < 0) continue;
      D[n] = 1;
      Q.push(n);
    }
  }
  return (x: number, z: number) => {
    const c = Math.floor((z - L.oz + 0.5) * H) * W + Math.floor((x - L.ox + 0.5) * H);
    return !!(D[c] || D[c - 1] || D[c - W] || D[c - W - 1]);
  };
}
const neda: string[] = [],
  skrz: string[] = [],
  uvaz: string[] = [];
let bunek = 0,
  lidi = 0;
function srovnej(jm: string, L: Level, T: Telesa, a: P2) {
  const g = L.mine(() => L.dosah(a[0], a[1], true)),
    dojde = jemne(L, T, a);
  for (let z = L.oz; z < L.oz + L.h; z++)
    for (let x = L.ox; x < L.ox + L.w; x++) {
      const i = L.i(x, z);
      bunek += g[i];
      if (g[i] && !dojde(x, z)) neda.push(`${jm} ${x},${z}`);
      // do kouta za nábytkem se smí, když je tam opravdu mezera
      if (!g[i] && !L.solid[i] && !L.kout?.[i] && dojde(x, z)) skrz.push(`${jm} ${x},${z}`);
    }
}
/** Někdo stojí uprostřed úzké chodby a nemá kam uhnout. */
function kolem(jm: string, L: Level, F: Floor | null, city: object) {
  let n = 0;
  for (let z = L.oz + 1; z < L.oz + L.h - 1 && n < 4; z++)
    for (let x = L.ox + 1; x < L.ox + L.w - 1 && n < 4; x++)
      for (const [a, b] of [
        [1, 0],
        [0, 1]
      ]) {
        const rada = [-1, 0, 1].every(
            i => L.free(x + a * i, z + b * i) && (i > 0 || (L.step(x + a * i, z + b * i, a, b) && !L.doorAt(x + a * i, z + b * i, a, b)))
          ),
          uzko = [-1, 1].every(s => !L.step(x, z, b * s, a * s));
        if (!rada || !uzko) continue;
        n++;
        lidi++;
        const u = { px: x + 0.5, pz: z + 0.5, x, z, y: 0, dy: 0, side: 'npc', st: 'klid', path: [] },
          me: any = {
            spd: 3.1,
            y: 0,
            path: [],
            x: x - a,
            z: z - b,
            px: x - a + 0.5,
            pz: z - b + 0.5,
            goto(p: P2[]) {
              this.path = p;
              this.volne = this.stoji = false;
            }
          },
          G: any = {
            mode: 'volno',
            units: [me, u],
            look2() {},
            krokHrace() {},
            aside() {},
            mine: () => false,
            occu: () => false,
            rozbehni() {},
            otevriPred() {},
            me,
            lvl: L,
            floor: F,
            city
          };
        for (let i = 0; i < 90 && (me.px - u.px) * a + (me.pz - u.pz) * b < 0.45; i++) jdiVolne(G, { v: [a, b], run: false, novy: false }, 1 / 30);
        if ((me.px - u.px) * a + (me.pz - u.pz) * b < 0.45) uvaz.push(`${jm} ${x},${z}`);
      }
}
/** Volný kus země, kde se dá zkoušet: roh čtverce o straně `n`. */
function plac(L: Level, n: number): P2 {
  for (let z = L.oz + 1; z < L.oz + L.h - n; z++)
    for (let x = L.ox + 1; x < L.ox + L.w - n; x++) {
      let ok = true;
      for (let b = 0; b < n && ok; b++)
        for (let a = 0; a < n && ok; a++) ok = L.free(x + a, z + b) && !L.doorAt(x + a, z + b, 1, 0) && !L.doorAt(x + a, z + b, 0, 1);
      if (ok) return [x, z];
    }
  throw Error('není volné místo');
}
/** Dva stroje, které se dotýkají jen rohem, hráče pustí mezi sebou. Vedle člověka, který nestojí v cestě, se jde bez zdržení. */
function tesne() {
  const E = postav(nove('vorkuta')),
    L = E.lvl,
    [x, z] = plac(L, 7);
  let t = 0;
  const u = { px: x + 3.5, pz: z + 3.5, x: x + 3, z: z + 3, y: 0, dy: 0, side: 'npc', st: 'klid', path: [] },
    me: any = { spd: 3.1, y: 0, path: [], x: x + 1, z: z + 2, px: x + 1.5, pz: z + 2.85, goto() {} },
    G: any = {
      ...{ mode: 'volno', units: [me, u], me, lvl: L, floor: null, city: E },
      ...{ look2() {}, krokHrace() {}, aside() {}, mine: () => false, occu: () => false, rozbehni() {}, otevriPred() {} }
    };
  while (me.px < x + 5.5 && t < 200) (jdiVolne(G, { v: [1, 0], run: false, novy: false }, 1 / 30), t++);
  over(
    t <= (4 / 3.1) * 30 * 1.06 && Math.abs(me.pz - (z + 2.85)) < 0.05,
    `vedle člověka se jde rovně a bez zdržení: ${t} snímků, uhnutí ${(me.pz - z - 2.85).toFixed(2)}`
  );
  const st = (L.stroje ||= new Uint8Array(L.solid.length));
  for (const [a, b] of [
    [2, 2],
    [3, 3]
  ])
    ((L.solid[L.i(x + a, z + b)] = 1), (st[L.i(x + a, z + b)] = 1));
  const T = new Telesa(L, { city: E }, () => true);
  let volno = true;
  for (let k = 0; k <= 20; k++) volno &&= T.volno(x + 3.5 - k / 20, z + 2.5 + k / 20, 0.21);
  over(volno, 'mezi stroji, které se dotýkají jen rohem, se projde');
}
tesne();
const [cast, z] = (process.env.CAST || '1/1').split('/').map(Number);
['gorkij', 'vorkuta', 'samarkand', 'jalta', 'murmansk', 'riga', 'tobolsk', 'moskva'].forEach((id, k) => {
  if (k % z !== cast - 1) return;
  const E = postav(nove(id)),
    L = E.lvl;
  srovnej(id, L, new Telesa(L, { city: E }, () => true), E.entries[0].out);
  const videno: Record<string, number> = {};
  for (const b of E.blds) {
    if ((videno[b.kind] = (videno[b.kind] || 0) + 1) > 2) continue;
    for (const f of [0, 1]) {
      if (f >= b.floors) continue;
      const F = new Floor(b, 0, f, 7, { kraj: E.kraj, own: new Set([1]) } as never),
        a = F.up?.at || F.down?.at || F.exit?.[0],
        l = F.lvl;
      if (!a) continue;
      const moje = (d: Door) => l.edge(d.x, d.z, d.side === 'W' ? -1 : 0, d.side === 'N' ? -1 : 0) === E_SHUT;
      srovnej(`${id} ${b.kind} ${f}`, l, new Telesa(l, { floor: F }, moje), a);
      kolem(`${id} ${b.kind} ${f}`, l, F, E);
    }
  }
});
over(bunek > 10000 && !neda.length, `kam vedou dlaždice, tam se dá dojít: ${bunek}, chybí ${neda.length} ${neda.slice(0, 5).join(' | ')}`);
over(!skrz.length, `zdí ani plotem se neprojde: ${skrz.length} ${skrz.slice(0, 5).join(' | ')}`);
over(lidi > 20 && !uvaz.length, `kolem člověka v úzké chodbě se projde: ${lidi}, uvázne ${uvaz.length} ${uvaz.slice(0, 5).join(' | ')}`);
konec();
