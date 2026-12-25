// Rozsvícení města: kamera odletí nahoru, od trafostanice se rozběhne vlna lamp a oken.
import { tma } from './nebe';
import type { Hra } from './base';
import { S, dayN } from '../core/state';
import { R, rng, hash } from '../core/rng';
import { makeNpc } from './people';
import { veta } from './lide';
import type { Unit } from './units';
import { misto, obecM } from '../data/mista';
import { zhasnute, rozsvitLampu, rozsvitVse, zhasni } from '../world/pridane';
import { stavM, zatemneno } from './svet';
import { rozsvit, rozsv, jeHlavni } from './moc';
import { fk } from './game';
import { audio } from '../audio/audio';
import { wait } from './units';
import { DAR } from '../data/moc';
import { KRAJ } from '../data/kraje';
import { MESTO } from '../data/cities';
/** Vyhláška platí hned: při zatemnění lampy a neony zhasnou, po odvolání zase naskočí. */
export function podleVyhlasky(G: Hra) {
  const E = G.city,
    sviti = !!S.svit?.[obecM(S.city)] && !zatemneno(S.city);
  if (!!E.sviti === sviti || E.typ) return;
  const pred = E.props.map(p => !!p.on);
  if (sviti) rozsvitVse(E, stavM(S.city));
  else zhasni(E);
  E.sviti = sviti;
  for (const k of new Set(E.props.filter((p, i) => pred[i] !== !!p.on).map(p => Math.floor(p.x / 38) + ',' + Math.floor(p.z / 38)))) G.view.chunk(k);
  G.proudDomu();
  G.outLamps();
}
/** Za kolik minut se setmí. V bílých nocích se počká aspoň na nejtemnější chvíli, přes půlnoc ne. */
function doTmy(): number {
  const h = (m: number) => ((S.t + m) / 60) % 24,
    zb = 1440 - (S.t % 1440) - 30;
  let naj = tma(h(0)),
    za = 0;
  if (naj >= 0.55) return 0;
  for (let m = 10; m <= zb; m += 10) {
    const k = tma(h(m));
    if (k >= 0.7) return m;
    if (k > naj + 0.03) ((naj = k), (za = m));
  }
  return za;
}
const CEKA = ['Tak co, půjde to?', 'Držím ti palce.', 'Mámo, dívej se nahoru.'],
  RADOST = ['Svítí to!', 'Hurá!', 'Mámo, podívej!', 'Tři roky jsem na to čekal{|a}.', 'I tramvaj!', 'Sláva!'];
/** Lidé, kteří se přišli podívat. Stojí kolem, než světla naskočí, a zůstanou i potom. */
function dav(G: Hra, n: number): Unit[] {
  const me = G.me,
    o: Unit[] = [],
    r = rng(hash(G.c.seed + '/dav'));
  // kdo tu ve tmě číhal, před davem uteče
  for (const u of [...G.units])
    if (u.side === 'zly' && !u.raid && u.dist(me) < 45) {
      u.dispose();
      G.units = G.units.filter(q => q !== u);
    }
  G.street = G.units;
  for (let t = 0; t < 400 && o.length < n; t++) {
    const a = r.f(0, 6.283),
      d = r.f(2.4, 4.5 + t / 70),
      x = Math.round(me.x + Math.cos(a) * d),
      z = Math.round(me.z + Math.sin(a) * d);
    if (!G.lvl.free(x, z) || G.occu(x, z) || o.some(q => Math.hypot(q.x - x, q.z - z) < 1.3)) continue;
    const id = `z${dayN()}n:9${o.length}`;
    if (G.c.met[id] || G.c.dead[id]) continue;
    const u = G.npc(makeNpc(id, hash(id + G.c.seed)), [x, z], G.units, 0);
    u.face(me.x, me.z);
    u.ry = u.tr;
    u.place();
    if (o.length % 4 === 3) u.play('kouri');
    o.push(u);
  }
  return o;
}
/** Zapne město, ve kterém hráč stojí. Vrátí, jestli se to povedlo. */
export async function rozsvitScena(G: Hra): Promise<boolean> {
  const id = obecM(S.city);
  if (G.floor || G.mode !== 'volno' || G.lock || !rozsv(G, id).jde) return false;
  const E = G.city,
    me = G.me,
    x0 = me.px,
    z0 = me.pz,
    pred = new Map(G.view.lit);
  G.lock = true;
  G.me.path = [];
  G.ui.close();
  // vypínač se zvedá, až když je tma: ve dne by to nikdo neviděl. Do večera se zapojuje a lidi nosí jídlo.
  const cekat = doTmy();
  await G.dim(1, 420);
  if (cekat) {
    G.ui.banner('Večer', 'Lidé nosí polévku a čekají');
    G.pass(cekat, { rest: true, fire: true });
    S.food = Math.max(S.food, 78);
    S.water = Math.max(S.water, 78);
    S.warm = Math.max(S.warm, 82);
  }
  S.jasno = S.t + 300;
  const lide = dav(G, 7 + (MESTO[id]?.pop || 1));
  G.look2();
  G.moodNow(0.01);
  if (cekat) await wait(1900);
  await G.dim(0, 700);
  if (lide[0]) G.ui.float(lide[0].head, veta(R.pick(CEKA), !!lide[0].npc?.f), '#ffe2b0', true);
  await wait(1500);
  const v = rozsvit(G, id);
  // okna, která přibydou, protože se do města vracejí lidé
  G.lit();
  const po = new Map(G.view.lit);
  G.view.setLit(pred);
  const doslo = new Set<number>();
  G.proudDomu(doslo);
  audio.sfx('pojistky');
  G.me.play('search');
  await wait(700);
  audio.sfx('clank');
  G.e.flash = 0.35;
  // kam se kamera podívá: kde je pohromadě nejvíc oken
  const oken = new Map<number, number>(),
    stred = (b: (typeof E.blds)[number]): [number, number] => [b.x + (b.dir ? b.D : b.L) / 2, b.z + (b.dir ? b.L : b.D) / 2];
  for (const k of po.keys()) oken.set(+k.split('/')[0], (oken.get(+k.split('/')[0]) || 0) + 1);
  let kam: [number, number] = [E.w / 2, E.h / 2],
    naj = 0;
  for (const a of E.blds) {
    const p = stred(a),
      n = E.blds.reduce((s, b) => {
        const q = stred(b),
          d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return s + (d < 48 ? (oken.get(b.id) || 0) * (1 - d / 64) : 0);
      }, 0);
    if (n > naj) ((naj = n), (kam = p));
  }
  const ppm = Math.max(8, G.basePpm() * 0.36),
    let_ = (k: number, z = 1) => {
      const u = k * k * (3 - 2 * k);
      G.scena = { x: x0 + (kam[0] - x0) * u, z: z0 + (kam[1] - z0) * u, ppm: ppm * z };
    };
  document.body.classList.add('scena');
  let_(0);
  G.moodNow(1.2);
  audio.sfx('horn', { vol: 0.4 });
  await wait(900);
  // vlna: po vrstvách od místa, kde hráč stojí
  const L = zhasnute(E, x0, z0),
    B = E.blds.map(b => ({ b, d: Math.hypot(stred(b)[0] - x0, stred(b)[1] - z0) })).sort((a, b) => a.d - b.d),
    ted = new Map(pred),
    konec = Math.max(L.length ? Math.hypot(L[L.length - 1].x - x0, L[L.length - 1].z - z0) : 0, B.length ? B[B.length - 1].d : 0),
    krok = Math.max(5, konec / 34),
    N = Math.ceil(konec / krok) + 1;
  for (let r = krok, i = 0, j = 0, n = 0; (i < L.length || j < B.length) && n < 60; r += krok, n++) {
    const zm = new Set<string>();
    while (i < L.length && Math.hypot(L[i].x - x0, L[i].z - z0) < r) {
      rozsvitLampu(E, L[i]);
      zm.add(Math.floor(L[i].x / 38) + '/' + Math.floor(L[i].z / 38));
      i++;
    }
    for (const k of zm) {
      const [a, b] = k.split('/').map(Number);
      G.view.rechunk({ x: a * 38 + 1, z: b * 38 + 1 });
    }
    let okna = false;
    while (j < B.length && B[j].d < r) {
      const q = B[j++].b;
      doslo.add(q.id);
      G.proudDomu(doslo);
      for (const [k, c] of po)
        if (k.startsWith(q.id + '/') && !ted.has(k)) {
          ted.set(k, c);
          okna = true;
        }
    }
    if (okna) G.view.setLit(new Map(ted));
    // se světlem ustupuje i mlha
    G.view.reveal(x0, z0, r * 1.7);
    G.view.see((x, z) => (Math.hypot(x - x0, z - z0) < r * 1.25 + 8 ? 1 : 0));
    if (zm.size || okna) {
      G.outLamps();
      audio.sfx('light_on', { vol: Math.max(0.12, 0.6 - n * 0.05) });
    }
    // kamera letí s vlnou, kousek za ní
    let_(Math.min(1, Math.max(0, (n - 2) / Math.max(1, N * 0.8))));
    await wait(n < 3 ? 260 : 150);
  }
  G.view.see(() => 1);
  G.view.setLit(po);
  E.sviti = true;
  G.proudDomu();
  let_(1);
  await wait(900);
  const m = MESTO[id];
  G.ui.banner(misto(id)!.cs + ' svítí', v.got.join(' · '));
  audio.slavnost('mesto');
  audio.sfx('potlesk', { vol: 0.5 });
  G.me.play('idle');
  // pomalu zpátky do výšky, ať je vidět co nejvíc světel
  for (let i = 0; i < 26; i++) {
    let_(1, 1 - i * 0.011);
    await wait(130);
  }
  document.body.classList.remove('scena');
  G.scena = null;
  G.moodNow(1.5);
  // zpátky mezi lidi: ti, co čekali, se radují
  const rad = R.shuf(RADOST);
  R.shuf(lide).forEach((u, i) => {
    u.play(i % 3 ? 'talk' : 'idle');
    if (i < 4) setTimeout(() => G.units.includes(u) && G.ui.float(u.head, veta(rad[i], !!u.npc?.f), '#ffe2b0', true), 700 + i * 650);
    setTimeout(() => u.st !== 'mrtvy' && u.klidne(), 6500 + i * 400);
  });
  G.lock = false;
  G.spawnStreet(true);
  G.view.reveal(x0, z0, 60);
  G.packSeen();
  G.look2();
  G.ui.hud();
  if (v.kraj) {
    await wait(900);
    G.ui.banner(KRAJ[v.kraj].cs + ' svítí celý', DAR[v.kraj].cs + ': ' + DAR[v.kraj].t);
    audio.slavnost('kraj');
  } else if (jeHlavni(id)) G.ui.toast(`Hlavní město svítí. ${KRAJ[m.kraj].cs} je na dosah`, 'crown', 2);
  G.save();
  return true;
}
void fk;
