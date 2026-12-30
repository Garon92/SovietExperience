// První večer: tma, svíčka, kamna, okno do tmy, skříně, vchod a s nocí první hlas z rádia. V každé chvíli svítí jediná
// věc a jedna krátká věta. Nic z toho není povinné: kdo si jde po svém, tomu to potichu zmizí a nic mu neuteče.
import type { Game } from './game';
import type { UvodS } from '../core/state';
import { S, dayN } from '../core/state';
import { hash, rng, type Rng } from '../core/rng';
import type { Mood } from '../render/engine';
import { SPD, wait } from './units';
import { zOci } from '../world/oci';
import { vyber } from '../world/pohled-ven';
import { dlazdiceVeci, type Floor, type Put } from '../world/interior';
import type { P2 } from '../world/level';
import { bytyPatra, obytny } from '../world/domy';
import { misto } from '../data/mista';
import { hreje, zatop } from './stanice';
import { vecerHlasu } from './hlasy';
import { opravitJde } from './obyvatele';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import { dvereDomu, zacBezi, zacTick, zacVeta, zacZnacky } from './zacatky';
export type KrokU = UvodS['k'];
/** Kdy se na stupnici objeví první hlas: za tmy, nejdřív v podvečer. */
const VECER = 17 * 60 + 40;
/** Do kdy rádio čeká, až hráč dodělá, co má rozdělané. Kdo úvod nechal být, tomu se ozve pak. */
const POZDE = 20 * 60;
export const krokU = (): KrokU | null => (S?.uvod && !SPD.sim ? S.uvod.k : null);
/** Úvod mluví jen ve vlastním vchodě. Kdo vyšel na ulici, jde si po svém a nic mu do toho nekecá. */
let mimo = false;
const uSebe = (G: Game) => G.floor?.b.id === G.c.base.b && G.floor?.sec === G.c.base.sec;
/** Dokud úvod běží, nehlásí se o slovo nic jiného: cíle v rohu, zprávy z rádia. S `G` platí místo, kam hráč právě vešel. */
export const uvodTicho = (G?: Game) => {
  if (zacBezi()) return true;
  const k = krokU();
  return !!k && k !== 'vecer' && !(G ? !uSebe(G) : mimo);
};
/** Kolik je první večer slyšet hudba a okolí: ve tmě skoro nic, u svíčky trochu. Jen doma; kdo odešel, slyší všechno. */
const hlasitost = () => {
  const k = krokU();
  return !k || mimo || zacBezi() ? 1 : k === 'tma' ? (S.uvod!.sv ? 0.35 : 0.1) : k === 'kamna' ? 0.35 : 1;
};
/** Ve tmě není vidět ani lišta, ale jen dokud je hráč doma. */
const tmaVBytu = (G: Game) => document.body.classList.toggle('uvtma', krokU() === 'tma' && uKoho(G));
// ——— tma ———
/** Kolik je v bytě vidět: 0 nic, 1 jako jindy. Mění se plynule. */
let videt = 1,
  cil = 1,
  zablesk = 0;
const JAS: Record<KrokU, number> = { tma: 0.05, kamna: 0.6, okno: 0.86, skrine: 1, vchod: 1, vecer: 1, radio: 1 };
const uKoho = (G: Game) => !!G.floor && G.floor.f >= 0 && G.isHome() && !zacBezi();
/** Ztlumí náladu místnosti: ve tmě zbude jen modrý přísvit od okna. */
export function uvodNalada(G: Game, m: Mood): Mood {
  if (cil >= 1 || !uKoho(G)) return m;
  const k = 0.11 + 0.89 * cil;
  return { ...m, hemI: m.hemI * k, sunI: m.sunI * k, vig: Math.min(1.1, m.vig * (1.5 - 0.5 * cil)), cold: Math.max(m.cold, 0.22 * (1 - cil)) };
}
export const uvodDen = (G: Game) => (cil < 1 && uKoho(G) ? 0.12 + 0.88 * cil : 1);
/** Světlo kolem postavy: ve tmě skoro žádné, zápalka na chvíli blikne. */
export function uvodAura(G: Game, A: { int: number; color: number; dist: number }) {
  if ((videt >= 0.995 && !zablesk) || !uKoho(G)) return;
  A.int *= videt;
  if (videt < 0.3) A.color = 0x6f8fb4;
  if (zablesk > 0) {
    A.int = Math.max(A.int, 9 * zablesk);
    A.color = 0xffa850;
    A.dist = 5.5;
  }
}
// ——— co kde je ———
/** Věc v hráčově bytě: svíčka, kamna, rádio. */
const vByte = (F: Floor, k: string) => F.puts.find(p => (p.k as string) === k && F.o.own?.has(F.rooms[p.room].flat)) || null;
export const doma = (G: Game, k: string) => (G.floor && G.isHome() ? vByte(G.floor, k) : null);
/** První svíčka stojí na parapetu okna do ulice. Okno vybírá pohled z očí, ať je shora i zblízka vidět totéž. Volá se jako první, než místo zastaví nábytek. */
export function polozSvicku(G: Game, F: Floor, flat: number, r: Rng) {
  const L = F.lvl,
    pod = (w: { x: number; z: number; n: 0 | 1 }): P2 => (w.n ? [L.ox + L.w - 1, Math.floor(w.z)] : [Math.floor(w.x), L.oz + L.h - 1]);
  // zasklený balkon má sklo metr před zdí: v obýváku se bere taky, jen až když tam není okno přímo ve zdi
  for (const [obyvak, sklo] of [
    [true, 0.3],
    [true, 1.6],
    [false, 0.3],
    [false, 1.6]
  ] as const) {
    const w = vyber(G, undefined, w => {
      const [x, z] = pod(w);
      if (Math.abs(w.n ? w.x - x - 1 : w.z - z - 1) > sklo || !L.in(x, z) || !L.free(x, z)) return false;
      const R = F.room(x, z);
      return R?.flat === flat && (obyvak ? R.type === 'obyvak' : !['koupelna', 'lodzie', 'spiz'].includes(R.type));
    })?.w;
    if (!w) continue;
    const [x, z] = pod(w),
      p = F.polozka(F.room(x, z)!, 'svicka', x, z, w.n ? -Math.PI / 2 : Math.PI);
    if (!p) continue;
    if (w.n) p.z = w.z;
    else p.x = w.x;
    return;
  }
  // byt, který do ulice nekouká: polička u zdi
  const R = F.rooms.find(r => r.flat === flat && r.type === 'obyvak') || F.rooms.find(r => r.flat === flat);
  if (R) F.place(R, 'svicka', { walls: 'NW', r });
}
/** Dlaždice se svíčkou a směr, kterým je okno. */
function uOkna(F: Floor): { p: P2; s: P2; x: number; z: number } | null {
  const p = vByte(F, 'svicka');
  return p && { p: [Math.floor(p.x), Math.floor(p.z)], s: [-Math.round(Math.sin(p.ry)), -Math.round(Math.cos(p.ry))], x: p.x, z: p.z };
}
/** Kde se ve tmě stojí: na krok od svíčky, čelem k oknu a při pohledu shora vedle ní, ať značka nesedí na hlavě. */
export function uSvicky(G: Game): { p: P2; r: number } | null {
  const F = krokU() === 'tma' ? G.floor : null,
    o = F && uOkna(F);
  if (!F || !o) return null;
  const dal = (q: P2) => Math.abs(Math.hypot(q[0] - o.p[0], q[1] - o.p[1]) - 1.5),
    kde = (q: P2) => dal(q) - 0.3 * Math.min(2, Math.abs(q[0] - o.p[0] - q[1] + o.p[1])),
    p = F.room(...o.p)
      ?.cells.filter(q => F.lvl.free(...q) && dal(q) < 1)
      .sort((a, b) => kde(a) - kde(b))[0];
  return p ? { p, r: Math.atan2(o.x - p[0] - 0.5, o.z - p[1] - 0.5) } : null;
}
/** Nejbližší skříň doma, do které se hráč ještě nepodíval. */
const skrin = (G: Game) =>
  G.lvl.boxes
    .filter(b => G.isStore(b) && G.neprohledana(b))
    .sort((a, b) => Math.hypot(a.x - G.me.x, a.z - G.me.z) - Math.hypot(b.x - G.me.x, b.z - G.me.z))[0];
// ——— kroky ———
export interface Napoveda {
  ic: string;
  t: string;
  n?: string;
}
/** Jedna věta k tomu, co právě svítí. */
export function uvodVeta(G: Game): Napoveda | null {
  if (zacBezi()) return zacVeta(G);
  const k = krokU();
  if (!k || k === 'vecer' || mimo || G.lock || G.scena || G.mode !== 'volno') return null;
  const doma_ = G.isHome();
  if (k === 'tma' && doma_) return { ic: 'svicka', t: 'Tma. Nahmatej svíčku.' };
  if (k === 'radio') return { ic: 'radio', t: doma_ ? 'V rádiu na baterky někdo mluví.' : 'Doma se ozvalo rádio na baterky.' };
  if (k === 'vchod') return { ic: 'bolt', t: G.floor?.f === 0 ? 'Podívej se na pojistky.' : 'Proud nejde. Pojistky jsou dole u dveří.' };
  if (!doma_) return { ic: 'home', t: 'Doma je zima a tma.' };
  if (k === 'kamna') return { ic: 'fire', t: 'Mrzne tu. Zatop v kamnech.' };
  if (k === 'okno') return { ic: 'window', t: `${setmelo ? 'Než se byt zahřál, setmělo se' : 'Venku se setmělo'}. Podívej se z okna.` };
  return { ic: 'search', t: 'Podívej se, co tu zbylo.', n: Math.min(2, S.stats.prohledano || 0) + '/2' };
}
export interface Zn {
  k: string;
  p: [number, number, number];
  ic: string;
  c: string;
  l?: string;
  f: (r?: any) => void;
}
/** Jediná značka, která teď svítí. */
function znacka(G: Game, k: KrokU, O: Zn[]): Zn | null {
  const F = G.floor;
  if (!F) return null;
  const y = F.y,
    u = (p: Put, v: number, ic: string, l: string, f: () => void): Zn => ({
      k: 'uvod',
      p: [p.x, y + v, p.z],
      ic,
      c: 'p l',
      l,
      f: () => G.act(dlazdiceVeci(p), true, f)
    }),
    dolu = O.find(m => m.k === (F.f === 0 ? 'vch' : 'dn')) || O.find(m => m.k === 'dn');
  if (k === 'vchod') return dolu ? { ...dolu, c: 'p l' } : null;
  // na schodech před vlastním bytem vedou domů jeho dveře
  if (!G.isHome()) return dvereDomu(O) || null;
  const p = doma(G, k === 'tma' ? 'svicka' : k === 'kamna' ? 'kamna' : 'prijimac');
  if (k === 'tma') return p && u(p, 1.35, 'svicka', 'Svíčka', () => void zapalSvicku(G));
  if (k === 'kamna') return p && u(p, 1.5, 'fire', 'Zatopit', () => void rozchodKamna(G));
  if (k === 'radio') return p ? u(p, 1.6, 'radio', 'Rádio', () => poslech(G)) : O.find(m => m.k === 'vys') || null;
  if (k === 'okno') {
    const o = uOkna(F);
    return (
      o && {
        k: 'uvod',
        p: [o.x + o.s[0] * 0.5, y + 1.7, o.z + o.s[1] * 0.5],
        ic: 'window',
        c: 'p l',
        l: 'Okno',
        f: () => G.act([o.p], true, () => void zOkna(G, o))
      }
    );
  }
  const b = skrin(G),
    m = b && O.find(m => m.k === 'b' + b.id);
  // skříň mimo dohled značku od hry nemá; dojde se k ní stejně, jako když na ni hráč klikne
  return m
    ? { ...m, c: 'p l' }
    : b
      ? { k: 'uvod', p: [b.x + b.w / 2, y + 1.4, b.z + b.d / 2], ic: 'search', c: 'p l', l: b.cs, f: () => void (G as any).search(b) }
      : null;
}
/** Během úvodu svítí jen to, co je na řadě; ostatní značky ztichnou, ve tmě nejsou vidět vůbec. */
export function uvodZnacky(G: Game, O: Zn[]): Zn[] {
  if (zacBezi()) return zacZnacky(G, O);
  const k = krokU();
  if (!k || k === 'vecer' || mimo) return O;
  const z = znacka(G, k, O);
  if (k === 'tma' && G.isHome()) return z ? [{ ...z, c: z.c + ' uvz' }] : O.filter(m => m.k === 'ex' || m.k === 'dn');
  const T = O.filter(m => !z || (m.k !== z.k && !(z.k === 'uvod' && Math.hypot(m.p[0] - z.p[0], m.p[2] - z.p[2]) < 0.8))).map(m => ({
    ...m,
    c: /\bx\b/.test(m.c) ? m.c : m.c.replace(/(^| )p\b/, '$1').trim()
  }));
  return z ? [...T, { ...z, c: z.c + ' uvz' }] : T;
}
function krok(G: Game, k: KrokU | null) {
  if (!S.uvod) return;
  const tma = S.uvod.k === 'tma';
  if (k) S.uvod.k = k;
  else {
    S.uvod = undefined;
    // ať už úvod skončil jakkoliv, přijímač doma od té chvíle svítí
    rozsvitVec(G, 'prijimac');
  }
  cil = k ? JAS[k] : 1;
  audio.pritlum(hlasitost());
  tmaVBytu(G);
  // první svíčka je vidět i z ulice
  if (tma) G.lit();
  G.ui.hud();
  G.moodNow(1.6);
  G.save();
}
/** Nová hra: postava stojí doma ve tmě. `bez` = rovnou rozsvíceno, pro zkoušky. */
export function zacniUvod(G: Game, bez = false): boolean {
  document.body.classList.remove('uvtma');
  mimo = setmelo = false;
  if (bez || SPD.sim || !S.uvod) {
    // zkušební robot svíčku nehledá
    if (S.uvod) (rozsvitVec(G, 'svicka'), (S.uvod = undefined));
    videt = cil = 1;
    audio.pritlum(hlasitost());
    return false;
  }
  videt = cil = JAS[S.uvod.k];
  tmaVBytu(G);
  G.moodNow(0.01);
  mimo = !uSebe(G);
  audio.pritlum(hlasitost());
  return !zacBezi() && S.uvod.k === 'tma';
}
/** Zapne věc doma, ať svítí i po dalším načtení. */
function rozsvitVec(G: Game, k: string) {
  const L = Object.entries(G.c.puts).filter(([b]) => G.c.own.includes(b));
  for (const [, P] of L) for (const p of P) if ((p.k as string) === k) p.on = true;
  if (G.floor) G.rebuild();
}
const nazev = (G: Game) => misto(G.c.id)?.cs || '';
/** Co první večer potřebuje a doma to není, to se dostaví: bez svíčky by hráč zůstal ve tmě a bez rádia by se nikdo neozval. */
function doplnDomov(G: Game, k: KrokU) {
  const F = G.floor!,
    b = G.c.base,
    byt = [b.b, b.sec, b.floor, b.flat].join('/'),
    P = G.c.puts[byt];
  if (!P || F.b.id !== b.b || F.sec !== b.sec || F.f !== b.floor) return;
  const r = rng(hash(G.c.seed + byt)),
    pokoje = F.rooms.filter(q => q.flat === b.flat && q.type !== 'koupelna'),
    chybi = (['svicka', 'kamna', 'prijimac'] as const).filter(
      v => !vByte(F, v) && (v === 'svicka' ? k === 'tma' : v !== 'kamna' || ((k === 'tma' || k === 'kamna') && !G.c.stations.kamna))
    );
  if (!chybi.length) return;
  for (const v of chybi) {
    const n0 = F.puts.length;
    if (v === 'svicka') polozSvicku(G, F, b.flat, r);
    else pokoje.some(q => F.place(q, v, { on: false, walls: 'NW', r }) || F.place(q, v, { on: false, r }));
    P.push(...F.puts.slice(n0).map(p => ({ ...p })));
  }
  G.rebuild();
  // plný byt, kam se svíčka nevejde: tma stejně skončí
  if (k === 'tma' && !doma(G, 'svicka')) krok(G, G.c.stations.kamna ? 'okno' : 'kamna');
}
/** Svíčka z batohu platí taky: hráč dojde k oknu a zapálí ji tam. Vrátí false, když zrovna tma není. */
export function svickaZBatohu(G: Game): boolean {
  const p = krokU() === 'tma' ? doma(G, 'svicka') : null;
  if (!p) return false;
  G.ui.close();
  G.act(dlazdiceVeci(p), true, () => void zapalSvicku(G));
  return true;
}
/** Škrtne, chytne to, a pokoj se vynoří ze tmy. */
export async function zapalSvicku(G: Game) {
  const p = doma(G, 'svicka');
  if (!p || G.lock) return;
  // kdo ji nechal být a první večer už je pryč, prostě si ji zapálí
  if (!S.uvod) {
    audio.sfx('zapalka');
    return rozsvitVec(G, 'svicka');
  }
  G.lock = true;
  G.me.face(Math.floor(p.x), Math.floor(p.z));
  G.me.play('search');
  let hori = false;
  const chytni = () => {
      if (hori) return;
      hori = true;
      S.uvod!.sv = 1;
      rozsvitVec(G, 'svicka');
      zablesk = 0;
      cil = JAS.kamna;
      G.moodNow(2.4);
      audio.pritlum(hlasitost());
    },
    // první sirka zhasne, druhá chytne
    sirky = async () => {
      await wait(500);
      audio.sfx('zapalka', { vol: 0.5 });
      zablesk = 0.55;
      await wait(420);
      zablesk = 0;
      await wait(950);
      audio.sfx('zapalka');
      zablesk = 1;
      await wait(620);
      chytni();
    },
    videl = await zOci(G, 'svicka', { x: p.x, y: G.floor!.y + 0.9, z: p.z, ms: 9000, behem: q => q > 0.45 && chytni() });
  if (!videl) {
    document.body.classList.add('scena');
    G.scena = { x: (p.x * 2 + G.me.px) / 3, z: (p.z * 2 + G.me.pz) / 3, y: G.floor!.y + 0.8, ppm: G.basePpm() * 1.9 };
    await sirky();
    await wait(2300);
    G.scena = null;
    document.body.classList.remove('scena');
  }
  chytni();
  G.me.play('idle');
  G.lock = false;
  G.pass(3);
  krok(G, G.c.stations.kamna ? 'okno' : 'kamna');
  G.ui.banner(nazev(G), 'Válka skončila. Topení taky.');
}
/** Večer musí přijít, i když je teprve odpoledne. Hlad ani žízeň za ten skok nikdo neplatí. */
function doVecera(G: Game, min: number) {
  const pred = [S.food, S.water, S.nrg];
  G.pass(min);
  [S.food, S.water, S.nrg] = pred;
  G.ui.hud();
}
/** Setmělo se skokem, zatímco se topilo: věta k oknu to řekne. */
let setmelo = false;
/** Ze dvou cihel a roury jsou zase kamna. Než se pokoj ohřeje, je venku tma. */
async function rozchodKamna(G: Game) {
  const g = G as any;
  if (G.lock) return;
  if (!G.c.stations.kamna) {
    const cena = g.cenaStanice('kamna');
    if (cena && !g.can(cena)) return void (G.ui as any).base('stavba');
    if (!(await g.build('kamna'))) return;
  }
  audio.sfx('zapalka');
  if (!zatop(G)) return void G.ui.toast('Není čím topit. Rozeber kus nábytku', 'fire', -1);
  G.rebuild();
  g.checkGoals();
  audio.sfx('ohen');
  S.warm = Math.min(100, S.warm + 12);
  const min = Math.max(20, 17 * 60 + 10 - (S.t % 1440));
  setmelo = min > 20;
  if (krokU() === 'kamna') krok(G, 'okno');
  await G.dim(0.75, 900);
  doVecera(G, min);
  await wait(500);
  await G.dim(0, 1300);
}
/** Byt s lidmi co nejdál, ale ještě na dohled: jediné teplé okno ve tmě. */
function svetloVTme(G: Game): { x: number; z: number; k: string; b: number; f: number; s: number } | null {
  const E = G.city,
    B0 = E.blds[G.c.base.b],
    O: { x: number; z: number; k: string; b: number; f: number; s: number; q: number }[] = [];
  for (const B of E.blds) {
    if (B === B0 || !obytny(B)) continue;
    const d = Math.hypot(B.x + (B.dir ? B.D : B.L) / 2 - G.me.x, B.z + (B.dir ? B.L : B.D) / 2 - G.me.z);
    if (d < 18 || d > 110) continue;
    B.tpl.forEach((_, s) => {
      // střed vchodu na té straně domu, na kterou je vidět
      const u = ((s + 0.5) * B.L) / B.tpl.length,
        x = B.x + (B.dir ? B.D : u),
        z = B.z + (B.dir ? u : B.D);
      for (let f = 1; f < (B.top?.[s] ?? B.floors); f++)
        for (const n of bytyPatra(B, s, f)) {
          const k = `${B.id}/${s}/${f}/${n}`;
          if (G.view.lit.has(k) && G.occ(B.id, s, f, n) === 'lide') O.push({ x, z, k, b: B.id, f, s, q: Math.abs(d - 42) });
        }
    });
  }
  return O.sort((a, b) => a.q - b.q)[0] || null;
}
/** V každém městě aspoň někdo naproti bdí: kde je tma úplná, tam se jeden byt rozsvítí. */
function nekdoBdi(G: Game) {
  const B0 = G.city.blds[G.c.base.b],
    stred = (B: (typeof G.city.blds)[0]) => [B.x + (B.dir ? B.D : B.L) / 2, B.z + (B.dir ? B.L : B.D) / 2],
    [x0, z0] = stred(B0),
    L = G.city.blds
      .filter(B => B !== B0 && obytny(B) && (B.top?.[0] ?? B.floors) > 1)
      .map(B => ({ B, d: Math.hypot(stred(B)[0] - x0, stred(B)[1] - z0) }))
      .filter(q => q.d > 22)
      .sort((a, b) => Math.abs(a.d - 45) - Math.abs(b.d - 45))[0];
  if (!L) return;
  const f = Math.min(2, (L.B.top?.[0] ?? L.B.floors) - 1),
    n = bytyPatra(L.B, 0, f).pop();
  if (!n) return;
  G.adresat(`${L.B.id}/0/${f}/${n}`);
  G.lit();
}
/** Z okna: černé město a v něm jedno jediné teplé světlo. */
async function zOkna(G: Game, { p, s }: { p: P2; s: P2 }) {
  if (G.lock) return;
  G.lock = true;
  G.me.face(...p);
  G.me.play('idle');
  audio.sfx('breath', { vol: 0.7 });
  if (!svetloVTme(G)) nekdoBdi(G);
  const c = svetloVTme(G),
    videl = await zOci(G, 'okno', { x: G.me.px, z: G.me.pz, ry: Math.atan2(s[0], s[1]), ms: 7000 });
  if (!videl && c) await kSvetlu(G, c);
  G.lock = false;
  G.pass(5);
  G.ui.toast(c ? `Někdo tam svítí. Nejsi tu ${S.zena ? 'sama' : 'sám'}` : 'Tma, kam až je vidět', c ? 'window' : 'moon', c ? 1 : 0);
  if (c) {
    zapis('window', `Naproti někdo svítí: ${dumCs(G, c.b)}`);
    if (!G.c.tips.some(t => t.key === c.k)) G.c.tips.push({ key: c.k, ic: 'window', co: 'svítí se tam' });
  }
  if (krokU() === 'okno') krok(G, S.goals.krabice ? 'vchod' : 'skrine');
}
const dumCs = (G: Game, b: number) => 'dům ' + G.city.blds[b].no;
/** Kamera pomalu přepluje tmou k tomu oknu a zpátky. */
async function kSvetlu(G: Game, c: { x: number; z: number; k: string; f: number }) {
  const po = new Map(G.view.lit),
    x0 = G.me.px,
    z0 = G.me.pz,
    ppm = G.basePpm(),
    jen = new Map([...po].filter(([k]) => k === c.k || k.startsWith(G.c.base.b + '/'))),
    let_ = (k: number) => {
      const u = k * k * (3 - 2 * k);
      G.scena = {
        x: x0 + (c.x - x0) * u,
        z: z0 + (c.z - z0) * u,
        y: G.floor!.y * (1 - u) + (c.f * 2.8 + 1) * u,
        ppm: ppm * (1 - 0.18 * Math.sin(u * Math.PI))
      };
    };
  document.body.classList.add('scena');
  cil = 0.3;
  G.moodNow(1.1);
  G.view.setLit(jen);
  G.view.reveal(c.x, c.z, 16);
  for (let i = 0; i <= 30; i++) {
    let_(i / 30);
    G.view.tick(0.09);
    await wait(90);
  }
  await wait(1700);
  for (let i = 22; i >= 0; i--) {
    let_(i / 22);
    G.view.tick(0.07);
    await wait(70);
  }
  G.view.setLit(po);
  cil = JAS.skrine;
  G.moodNow(1.4);
  G.scena = null;
  document.body.classList.remove('scena');
}
/** Kdo si o rádio řekne sám, klávesou nebo tlačítkem: když už někdo volá, začne první večer, do té doby v něm jen šumí. */
export function uvodRadio(G: Game): boolean {
  const k = krokU();
  if (!k || mimo || !G.isHome()) return false;
  // ve tmě o něm hráč ještě ani neví
  if (k === 'tma') return true;
  if (S.t % 1440 >= VECER) vecerHlasu();
  if (S.hl?.L.length) poslech(G);
  else {
    S.stats.zapRadio = 1;
    G.checkGoals();
    audio.sfx('static', { vol: 0.3, rate: 0.8 });
    G.ui.toast('V rádiu zatím jen šumí', 'radio');
  }
  return true;
}
/** Zapne rádio: první večer hraje pomaleji a kolem je ticho. */
function poslech(G: Game) {
  krok(G, null);
  (G.ui as any).radio(true);
}
/** Podíval se dole na pojistky: ví, co dům chce. Venku je mezitím noc a nahoře se ozve rádio. */
export function uvodVchod() {
  if (krokU() === 'vchod') pojistky = true;
}
let pojistky = false;
let prah = 0,
  dech = 3,
  sum = 0;
/** Hlídá, co už hráč udělal sám, a kdy se setmí. Volá se každý snímek. */
export function uvodTick(G: Game, dt: number) {
  if (videt !== cil) videt = Math.abs(videt - cil) < 0.004 ? cil : videt + (cil - videt) * Math.min(1, dt * 1.5);
  audio.pritlum(hlasitost());
  if (zacBezi()) return zacTick(G, dt);
  const k = krokU();
  if (!k) return;
  if (mimo === uSebe(G)) {
    mimo = !mimo;
    G.ui.hud();
  }
  tmaVBytu(G);
  // ve tmě je slyšet jen vlastní dech
  if (k === 'tma' && G.isHome() && (dech -= dt) < 0) {
    dech = 5.5;
    audio.sfx('breath', { vol: 0.4 });
  }
  if ((prah -= dt) > 0) return;
  prah = 0.3;
  if (G.mode !== 'volno' || G.lock || G.scena) return;
  if (dayN() > 3) return krok(G, null);
  if (G.isHome()) doplnDomov(G, k);
  const F = G.floor;
  // první krok do cizí tmy
  if (k === 'vchod' && F?.f === 0 && !S.stats.vchodVidel) {
    S.stats.vchodVidel = 1;
    void zOci(G, 'vchod', { x: G.me.px, z: G.me.pz });
  }
  const m = S.t % 1440;
  // ozve se, když je hráč doma nebo aspoň ve svém domě: přes dveře je ho slyšet až dolů. Rozdělanou věc mu ale nevezme,
  // a kdo jde k pojistkám, ten k nim dojde
  const hotovo = k === 'vecer' || (m >= POZDE && k !== 'tma' && k !== 'radio' && !(k === 'vchod' && !G.isHome())),
    vysila = m >= VECER && m < 23 * 60 && !mimo && !G.ui.cur;
  if (hotovo && vysila) {
    vecerHlasu();
    if (S.hl?.L.length) {
      audio.sfx('static', { vol: G.isHome() ? 0.5 : 0.25, rate: 0.8 });
      return krok(G, 'radio');
    }
  }
  if (k === 'radio') {
    // kdo ho ještě nepustil, tomu jednou za čas zapraská
    if ((sum -= 0.3) < 0) {
      sum = 7;
      if (vysila) vecerHlasu();
      if (!mimo && !G.ui.cur) audio.sfx('static', { vol: G.isHome() ? 0.22 : 0.1, rate: 0.7 });
    }
    if (S.hl?.L.some(h => h.st > 0)) krok(G, null);
    return;
  }
  if (k === 'kamna' && G.c.stations.kamna && hreje(G as any)) return krok(G, 'okno');
  if (k === 'vchod' && pojistky && !G.ui.cur) {
    pojistky = false;
    if (m > 16 * 60 && m < VECER) doVecera(G, VECER - m);
    return krok(G, 'vecer');
  }
  // svíčka, která u okna už nestojí, k němu nedovede: první večer jde dál bez toho pohledu
  if (k === 'okno' && G.floor && G.isHome() && !uOkna(G.floor)) return krok(G, S.goals.krabice ? 'vchod' : 'skrine');
  if (k === 'skrine' && (S.goals.krabice || !skrin(G))) return krok(G, 'vchod');
  // proud, který už jde, nikdo hledat nemusí
  if (k === 'vchod' && opravitJde(G as any, G.c.base.b, G.c.base.sec)) return krok(G, 'vecer');
  if (k === 'vchod' && G.c.houses[G.c.base.b + '/' + G.c.base.sec]?.el) return krok(G, 'vecer');
}
