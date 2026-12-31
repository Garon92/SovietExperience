// Výstroj: každý kraj má svůj střih i sadu, každá pojmenovaná věc svoje znamení, lepší kus je na postavě znát a dojem s ním nikdy neklesne.
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { JMENA } from '../../src/data/pojmenovane';
import { ITEMS, ORDER } from '../../src/data/items';
import { SATY } from '../../src/data/postava';
import type { Slot } from '../../src/data/items';
import { St, newSave, setS, S } from '../../src/core/state';
import { Game } from '../../src/game/game';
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
    tris(
      {
        ...z,
        stup: { telo: q, hlava: q, vesta: q, zada: q, nohy: q, ruce: q, kr: k.id, ...(q > 3 ? { vudce: 1 as const } : {}) },
        zb: { q, kr: k.id }
      },
      `${k.id} stupeň ${q}`
    )
  );
  if (!(T[4] > T[2] && T[2] > T[1] * 0.98 && T[4] > T[0] * 1.08))
    zle(`${k.id}: vůdce v nejlepší výstroji se od obyčejného člověka neliší (${T.map(Math.round).join(', ')})`);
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
// ——— co si hráč oblékne, to na něm musí být vidět: každý kus jinak a každá jakost jinak ———
{
  const pas = {
    name: 'x',
    cls: 'hornik',
    zena: false,
    tvar: {},
    rod: 'sever',
    str: [],
    a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 }
  } as any;
  setS(newSave(pas, 777, 'vorkuta', { id: 'vorkuta', seed: 777 } as any));
  S.boots = true as any;
  /** Počet bodů a průměrná barva postavy v tom, co má hráč na sobě. */
  const otisk = (eq: any): number[] => {
    S.eq = eq;
    const l = (Game.prototype as any).look.call(
        { floor: null },
        { kind: 'clovek', head: 'nic', body: 'svetr', legs: 'boty', seed: 7, col: {} }
      ) as Look,
      A = makeActor(l),
      C = [0, 0, 0];
    let n = 0;
    A.root.traverse((o: any) => {
      const c = o.geometry?.attributes.color;
      if (!c) return;
      n += c.count;
      for (let i = 0; i < c.count; i++) ((C[0] += c.getX(i)), (C[1] += c.getY(i)), (C[2] += c.getZ(i)));
    });
    A.dispose();
    postav++;
    return [n, ...C];
  };
  const jine = (a: number[], b: number[]) => a[0] !== b[0] || a.some((x, i) => i > 0 && Math.abs(x - b[i]) > 1),
    zaklad = () => ({ telo: { i: 'vatnik', n: 1, q: 1 }, nohy: { i: 'bagancata', n: 1, q: 1 } });
  for (const slot of ['hlava', 'oblicej', 'telo', 'vesta', 'zada', 'nohy', 'ruce'] as Slot[]) {
    const V = new Map<string, number[]>(),
      nic: any = zaklad();
    delete nic[slot];
    V.set('nic', otisk(nic));
    for (const i of ORDER.filter(i => ITEMS[i].slot === slot)) {
      // síťovka se houpe u pasu zvlášť, mimo síť postavy
      const Q = [0, 1, 2, 3, 4].map(q => otisk({ ...zaklad(), [slot]: { i, n: 1, q } }));
      for (const [j, o] of V) if (!jine(o, Q[1])) zle(`${i}: na postavě vypadá stejně jako ${j}`);
      if (i !== 'avoska') for (let q = 1; q < 5; q++) if (!jine(Q[q - 1], Q[q])) zle(`${i}: jakost ${q} vypadá jako ${q - 1}`);
      V.set(i, Q[1]);
      const lo = ITEMS[i].look;
      if ((slot === 'telo' || (slot === 'hlava' && lo !== 'hornicka')) && lo && !SATY[lo])
        zle(`${i}: ${lo} nemá barvu podle obrázku, vybírá se náhodně`);
    }
  }
}
if (chyby.length) {
  console.log(chyby.join('\n'));
  console.error(`výstroj: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(`výstroj v pořádku: ${postav} postav, nejvíc ${Math.round(nej)} trojúhelníků, ${JMENA.length} pojmenovaných věcí, ${Date.now() - t0} ms`);
