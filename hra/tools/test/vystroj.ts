// Výstroj: každý kraj má svůj střih i sadu, každá pojmenovaná věc svoje znamení, lepší kus je na postavě znát a dojem s ním nikdy neklesne.
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { JMENA } from '../../src/data/pojmenovane';
import { ITEMS } from '../../src/data/items';
import type { Slot } from '../../src/data/items';
import { St } from '../../src/core/state';
import { dojem, stupne, stupZbrane } from '../../src/game/dojem';
import { MOTIV } from '../../src/render/vystroj';
import { SADY, JMENNE } from '../../src/render/sady';
import { JEDINE } from '../../src/render/zbrane';
import { makeActor, Look, Body, Head, Hand } from '../../src/render/actors';

const chyby: string[] = [],
  zle = (t: string) => void (chyby.length < 40 && chyby.push(t)),
  t0 = Date.now();
let postav = 0,
  nej = 0;
/** Trojúhelníky postavy; kontroluje, že nic neutíká do nekonečna ani mimo ni. */
function tris(l: Look, co: string): number {
  let n = 0;
  try {
    const A = makeActor(l);
    A.play('idle');
    A.update(0.2);
    A.root.updateMatrixWorld(true);
    A.root.traverse((o: any) => {
      if (!o.geometry) return;
      const p = o.geometry.attributes.position;
      n += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
      for (let i = 0; i < p.array.length; i++) if (!(Math.abs(p.array[i]) < 6)) return zle(`${co}: bod mimo postavu`);
    });
    A.dispose();
    postav++;
    nej = Math.max(nej, n);
  } catch (e: any) {
    zle(
      `${co}: ${String(e?.stack || e)
        .split('\n')
        .slice(0, 3)
        .join(' ')}`
    );
  }
  return n;
}
for (const k of [...KRAJE.map(k => k.id), 'moskva']) {
  if (!MOTIV[k]) zle(`${k}: nemá střih`);
  if (!SADY[k]) zle(`${k}: nemá sadu`);
}
const TELA: Body[] = ['vatnik', 'kozich', 'kabat', 'bunda', 'parka', 'plast', 'uniforma', 'maskac'],
  HLAVY: Head[] = ['usanka', 'cepice', 'helma', 'kapuce', 'papacha', 'satek'],
  RUCE: Hand[] = ['sekera', 'nuz', 'puska', 'samopal', 'pistole', 'pacidlo', 'kladivo', 'brokovnice'] as Hand[];
KRAJE.forEach((k, i) => {
  const z: Look = {
    kind: 'clovek',
    body: TELA[i % TELA.length],
    head: HLAVY[i % HLAVY.length],
    hand: RUCE[i % RUCE.length],
    legs: 'boty',
    vest: true,
    seed: i + 5
  };
  const T = [0, 1, 2, 3, 4].map(q =>
    tris({ ...z, stup: { telo: q, hlava: q, vesta: q, zada: q, nohy: q, ruce: q, kr: k.id }, zb: { q, kr: k.id } }, `${k.id} stupeň ${q}`)
  );
  if (!(T[4] > T[2] && T[2] > T[1] * 0.98 && T[4] > T[0] * 1.08))
    zle(`${k.id}: nejlepší výstroj se od obyčejné neliší (${T.map(Math.round).join(', ')})`);
  if (T[4] > 60000) zle(`${k.id}: postava má ${Math.round(T[4])} trojúhelníků`);
});
for (const j of JMENA) {
  const s = ITEMS[j.i].slot;
  if (s === 'zbran') {
    if (!JEDINE[j.id]) zle(`${j.id}: zbraň nemá svoje znamení`);
  } else if (s && ['telo', 'hlava', 'vesta', 'zada', 'nohy', 'ruce', 'oblicej'].includes(s) && !JMENNE[j.id])
    zle(`${j.id}: oblečení nemá svoje znamení`);
}
for (const id in JMENNE)
  tris({ kind: 'clovek', body: 'kabat', head: 'usanka', legs: 'boty', vest: true, seed: 3, stup: { telo: 2, jm: [id], kr: 'stred' } }, id);
// dojem: každý stupeň i každý kus navíc jen přidá
const KUSY: [Slot, string][] = [
  ['telo', 'vatnik'],
  ['hlava', 'usanka'],
  ['nohy', 'valenky'],
  ['ruce', 'rukavice']
].filter(([, i]) => ITEMS[i]) as any;
let pred = dojem({}, null).b;
if (dojem({}, null).n !== 0) zle('kdo na sobě nic nemá, není otrhanec');
for (let q = 0; q <= 4; q++) {
  const e: any = {};
  let v = -1;
  for (const [k, i] of KUSY) {
    e[k] = { i, n: 1, q } as St;
    const b = dojem(e, null).b;
    if (b < v) zle(`dojem s kusem navíc klesl (${i}, ${q})`);
    v = b;
  }
  if (v < pred) zle(`dojem s lepším stupněm klesl (${q})`);
  pred = v;
  const S = stupne(e);
  if (!S || S.telo !== q) zle(`stupeň ${q} na postavě nesedí`);
  if (stupZbrane({ i: 'sekera', n: 1, q } as St)?.q !== q) zle(`stupeň zbraně ${q} nesedí`);
}
if (dojem({ ...Object.fromEntries(KUSY.map(([k, i]) => [k, { i, n: 1, q: 4 }])) } as any, { i: 'sekera', n: 1, q: 4 } as St).n < 2)
  zle('nejlepší výstroj nikoho neohromí');
if (chyby.length) {
  console.log(chyby.join('\n'));
  console.error(`výstroj: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(`výstroj v pořádku: ${postav} postav, nejvíc ${Math.round(nej)} trojúhelníků, ${JMENA.length} pojmenovaných věcí, ${Date.now() - t0} ms`);
