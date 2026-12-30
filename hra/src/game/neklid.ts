// POZOR, PROZRAZUJE: režie strachu. Než někdo přijde, ztichnou psi, z hudby mizí nástroje, zhasne lampa na konci ulice a v mlze se něco pohne.
// Stejně začíná i noc, kdy nepřijde nikdo. Plán noci je předem daný a stačí na něj pár čísel v S.neklid.
import { naVlaku, zastavka } from './souprava';
import type { Hra } from './base';
import { S, NeklidS, temp } from '../core/state';
import { R, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { TAHY, Tah, TahD } from '../data/najezdy';
import { PLANE, Plany } from '../data/neklid';
import { SPD } from './units';
import { nocT } from './tma';
import { panDomova, tahNoci } from './pani';
import { bylLek, smiLek, zachvej, zhasinej } from './strach';
import { sviticiLampy } from '../world/pridane';
import { svetylka, zhasniSvetylka } from '../world/svetylka';
import { smiOci, zOci } from '../world/oci';
import { krokJevu } from './nevysvetlene';
import { krokU } from './uvod';

export const NEKCSS = `
#nap{position:absolute;inset:0;pointer-events:none;z-index:0;opacity:0;transition:opacity 2.8s;background:radial-gradient(ellipse 74% 68% at 50% 50%,transparent 42%,#000a 82%,#000e 100%)}
body.n1 #nap{opacity:.25}body.n2 #nap{opacity:.5}body.n3 #nap{opacity:.78}body.n4 #nap{opacity:1}
`;
/** O kolik minut dřív se hráč doma probudí: něco se změnilo a on ještě neví co. */
export const PREDEM = 32;
const N = (): NeklidS => (S.neklid ||= { d: {} });
/** První večer patří úvodu: dokud vede hráče krok za krokem, tma jen čeká. */
export const smiNoc = () => (krokU() ?? 'vecer') === 'vecer';
export interface Noc {
  typ: 'klid' | 'plane' | 'najezd';
  at: number;
  t?: Tah;
  p?: Plany;
}
const minuta = (n: number, h: number) => n * 1440 + 720 + Math.round((h - 12) * 60);
/** Co bude dnes v noci. Klidné noci po těžkých, plané poplachy tak ve třetině zbylých. */
export function planNoci(G: Hra): Noc {
  const n = nocT(),
    x = N(),
    at = G.raidAt();
  if (x.n !== n) {
    const r = rng(hash(S.seed + '/neklid/' + n)),
      vcera = x.n === n - 1 ? x.typ : 'klid';
    x.byly = x.byly || [];
    x.kr = 0;
    x.n = n;
    x.typ = 'klid';
    // první noc se neví nic, po rušné noci se spí a v kraji bez pána je ticho skoro vždycky jen ticho: to je ta odměna
    if (n === 0 ? r.ch(0.6) : vcera === 'klid' && n > 0 && r.ch([0.24, 0.34, 0.38][S.dif ?? 1] * (panDomova() ? 1 : 0.3))) {
      const L = PLANE.filter(p => !x.byly!.includes(p.id) && (p.zima === undefined || p.zima === temp() < 0) && (!p.lampy || G.city.sviti));
      if (L.length) {
        x.typ = 'plane';
        x.byly = [L[Math.floor(r() * L.length)].id, ...x.byly].slice(0, 9);
      }
    }
  }
  if (at) {
    // opravdová noc smaže tu planou a zítra se spí
    x.typ = 'najezd';
    return { typ: 'najezd', at, t: tahNoci(G.c, n).t };
  }
  if (x.typ !== 'plane') return { typ: 'klid', at: 0 };
  return { typ: 'plane', at: minuta(n, 20.4 + (hash(S.seed + '/plany/' + n) % 40) / 10), p: PLANE.find(p => p.id === x.byly![0]) };
}
/** Kdy spáče doma něco probudí; 0 = prospí to. Planý poplach budí málokdy, aby se dalo i spát. */
export function vzbudit(G: Hra): number {
  if (naVlaku()) return zastavka();
  const at = G.yard?.live() ? G.raidAt() : 0;
  if (SPD.sim || !smiNoc()) return at;
  if (at) return Math.max(Math.min(at, S.t + 1), at - PREDEM);
  const p = planNoci(G);
  // planý poplach je jen u domu: na druhém konci města ho nikdo neslyší
  return p.typ === 'plane' && uDomu(G) && p.at > S.t + PREDEM && hash(S.seed + '/budi/' + nocT()) % 5 < 2 ? p.at - PREDEM : 0;
}

// ——— znamení ———
const stred = (G: Hra): [number, number] => G.gate() || [G.me.x, G.me.z];
/** Je u toho hráč? V bytě doma, nebo venku tak, že na dvůr vidí a slyší. */
export const uDomu = (G: Hra) => {
  if (G.isHome()) return true;
  const e = G.floor ? null : G.gate();
  return !!e && Math.hypot(G.me.x - e[0], G.me.z - e[1]) < 48;
};
const trida = (k: number) => {
  for (let i = 1; i < 5; i++) document.body.classList.toggle('n' + i, i === k);
  if (k && !document.getElementById('nap')) document.getElementById('mk')?.insertAdjacentHTML('beforebegin', '<div id="nap"></div>');
};
const psi = (stekaji: boolean) => {
  audio.psi(stekaji);
  if (!stekaji) audio.sfx('psi_ticho');
};
const sv = (P: Noc): TahD['sv'] | undefined => (P.t ? TAHY[P.t].sv : P.p?.sv);
/** Světlo přejede po stěnách a zase zmizí: někdo venku prošel s lampou. */
export function svetloOknem(G: Hra, barva = 0xffdfae) {
  const me = G.me;
  if (!G.floor || SPD.sim) return;
  const l = { x: me.px - 7, y: G.me.y + 2.5, z: me.pz - 3.4, color: barva, int: 0, dist: 11 },
    t0 = performance.now();
  G.e.lamps.push(l);
  const krok = () => {
    const q = (performance.now() - t0) / 3600;
    if (q >= 1 || !G.floor) {
      const i = G.e.lamps.indexOf(l);
      if (i >= 0) G.e.lamps.splice(i, 1);
      return;
    }
    l.x = me.px - 7 + q * 14;
    l.int = Math.sin(q * Math.PI) * 15;
    requestAnimationFrame(krok);
  };
  krok();
}
/** Tahy, při kterých venku chodí lidé s baterkami: ty jsou z okna vidět tak, jak opravdu přijdou. */
const S_BATERKOU: Tah[] = ['zvedove', 'vypinaci', 'unosci'];
/** Od kolika herních minut předem které znamení přijde. Při skoku v čase zazní jen to poslední. */
const ZN: [number, (G: Hra, P: Noc) => void][] = [
  [
    75,
    G => {
      G.fast = 1;
      psi(false);
      audio.napeti(0.25);
      trida(1);
    }
  ],
  [
    55,
    G => {
      audio.napeti(0.5);
      if (G.floor) audio.sfx('dal_kroky', { vol: 0.9, pan: -0.5 });
      else audio.sfx('vrana', { vol: 0.3 });
      trida(2);
    }
  ],
  [
    36,
    G => {
      audio.napeti(0.7);
      trida(2);
      if (G.floor) return zachvej(G, G.me.px, G.me.pz, 14, 1100);
      const [x, z] = stred(G),
        me = G.me,
        // ta poslední, kterou je ještě vidět
        L = sviticiLampy(G.city, me.px, me.pz).filter(p => Math.hypot(p.x - me.px, p.z - me.pz) > 7),
        l = L.filter(p => {
          const s = G.e.worldToScreen(p.x, 2, p.z);
          return s.x > 0 && s.y > 0 && s.x < G.e.w && s.y < G.e.h * 0.8;
        }).pop();
      if (l) zhasinej(G, l.x, l.z, 1.6, 70);
      else zachvej(G, x, z, 30, 1200);
    }
  ],
  [
    20,
    (G, P) => {
      const s = sv(P),
        zv = P.t ? TAHY[P.t].zvuk : P.p?.zvuk;
      audio.napeti(0.9);
      trida(3);
      if (G.floor) svetloOknem(G, s ? parseInt(s[0].slice(1), 16) : undefined);
      else if (s) svetylka(G, s[2], s[0], s[1], stred(G));
      if (zv) audio.sfx(zv, { vol: 0.4, pan: R.f(-0.6, 0.6) });
      // k oknu jen občas a jen když venku opravdu někdo svítí baterkou: jednou za čas je to silnější než pokaždé
      if (P.t && S_BATERKOU.includes(P.t) && G.isHome() && smiLek() && smiOci(G, 'okno') && nocT() - (N().d.okno ?? -99) > 6 && R.ch(0.6)) {
        N().d.okno = nocT();
        bylLek();
        const g = G.gate();
        void zOci(G, 'okno', { ms: 6400, ...(g ? { x: g[0], z: g[1] } : {}) });
      }
    }
  ],
  [
    9,
    (_, P) => {
      if (P.t && TAHY[P.t].jak === 'nic' && P.t !== 'nikdo') return;
      audio.napeti(1);
      audio.srdce(0.7, 9);
      trida(4);
    }
  ]
];
/** Co z kterého znamení trvá, dokud se čeká: hudba a šero. Kdo si na chvíli odskočí, najde to doma takové, jaké to opustil. */
const TRVA: [number, number][] = [
  [0.25, 1],
  [0.5, 2],
  [0.7, 2],
  [0.9, 3],
  [1, 4]
];
function obnov(G: Hra, P: Noc, kr: number) {
  G.fast = 1;
  audio.psi(false);
  const [n, t] = TRVA[(kr > 4 && P.t && TAHY[P.t].jak === 'nic' && P.t !== 'nikdo' ? 4 : kr) - 1],
    s = sv(P);
  audio.napeti(n);
  trida(t);
  if (kr > 3 && s && !G.floor) svetylka(G, s[2], s[0], s[1], stred(G));
}
/** Všechno zpátky: psi, hudba i lampy. */
export function uvolni(G: Hra, rychle = true) {
  if (SPD.sim) return;
  audio.napeti(0);
  psi(true);
  // když opravdu přišli, světla v mlze jsou jejich a zhasnou s nimi
  if (!G.rd) zhasniSvetylka();
  trida(0);
  if (!rychle) audio.srdce(0.3, 3);
}
let napnuto = false;
/** Je teď ta chvíle, kdy se nic neděje a všichni to slyší? */
export const jeNapeti = () => napnuto;
/** V tom tichu se neusne. Po nájezdu nebo planém konci už zase ano. */
export const neusnes = (G: Hra) => napnuto && G.isHome() && planNoci(G).at > S.t;
/** Jednou za vteřinu: znamení, plynoucí čas a planý konec. */
export function krokNeklidu(G: Hra) {
  if (SPD.sim) return;
  krokJevu(G);
  const P = planNoci(G),
    x = N(),
    z = P.at - S.t,
    ano = P.typ !== 'klid' && z <= ZN[0][0] && z > -3 && !G.rd && uDomu(G);
  if (!ano) {
    if (napnuto && G.mode === 'volno') {
      napnuto = false;
      uvolni(G);
    }
    return;
  }
  if (G.mode !== 'volno' || G.lock || G.ui.cur || G.F) return;
  const kr = ZN.filter(q => z <= q[0]).length;
  if (!napnuto && x.kr) obnov(G, P, x.kr);
  napnuto = true;
  if (kr > (x.kr || 0)) {
    // kdo se probudil až doprostřed, tomu psi mlčí už od začátku
    if (!x.kr && kr > 1) ((G.fast = 1), psi(false));
    x.kr = kr;
    ZN[kr - 1][1](G, P);
  }
  if (z <= 0) {
    if (P.typ === 'plane') konecPlaneho(G, P);
    return;
  }
  // dokud se čeká, čas běží sám: necelá minuta a je rozhodnuto
  if (G.flowing ? G.fast > 0 : true) G.pass(Math.min(z, G.flowing ? 1.1 : 1.6), { flow: G.flowing, rest: G.isHome() });
}
/** Planý poplach, který hráč doma zaspal: ráno z něj zbyde jen ta obyčejná věc, která ho způsobila. */
export function zaspal(G: Hra) {
  if (SPD.sim) return;
  const P = planNoci(G);
  if (P.typ !== 'plane' || S.t < P.at) return;
  N().typ = 'klid';
  if (P.p) G.morning.push(P.p.rano);
}
function konecPlaneho(G: Hra, P: Noc) {
  const x = N();
  x.typ = 'klid';
  napnuto = false;
  // vydechnutí: psi začnou zase štěkat a svět naskočí najednou
  uvolni(G, false);
  audio.sfx('bark', { vol: 0.5, pan: R.f(-0.6, 0.6) });
  if (P.p) G.morning.push(P.p.rano);
  G.dospi();
}
