// POZOR, PROZRAZUJE: Moskva. Druhé město pod zemí: kdo v něm žije, co za co dá, jak se v něm jezdí a kudy ven.
// Pravidla: rubly tu neplatí a pětníky neplatí nahoře; práce je jedna na stanici a den; co hráč pro lidi udělá, to si pamatují.
import * as THREE from 'three';
import type { Hra } from './base';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import type { Mk } from '../ui/ui';
import type { Vol } from '../data/events';
import type { Mood } from '../render/engine';
import { Unit, SPD } from './units';
import { podoba } from './podoba';
import { S, clamp, dayN, hour, maxHp, stat } from '../core/state';
import { R, hash, rng, Rng } from '../core/rng';
import { bod, LUZKA, mistaKSezeni, zacni } from './cinnost';
import { DARY_M, NAVIC_SEDI, stopyDaru, tikDaru } from '../world/moskva-dary';
import {
  coJeDole,
  daryMetra,
  fStanice,
  fTunelu,
  kominy,
  lustryVolok,
  OKNO_HRACE,
  SLOUPY,
  teloStanice,
  tvarTunelu,
  USTI,
  zabydliVolok,
  zarizeniStanice
} from '../world/moskva-metro';
import { DIVADLO, NSTANIC, POVEST, STANICE_M, TUNELY } from '../data/moskva-metro';
import { CTVRTI_M, VYSTAVISTE } from '../data/moskva';
import { Castice } from './moskva-fx';
import { zareTex } from '../world/moskva-vyhled';
import { bylM, cM, dnesM, idCtvrti, kolikMaj, majM, mos, oknoM, stalo, uzDnes } from './moskva';
import { audio } from '../audio/audio';
import { zrusUc } from './ucinky';
import { zapis } from './denik';
import { doCasti, type CestaCast } from './cestuj';
import { panSkoncil } from './pani';
import { volnaTrat } from './moc';
import { splnenoMoc } from './hlas-moc';
import { domov } from './svet';
import { jmenoCasti, misto } from '../data/mista';
import { oken, prijdou, zije } from './obyvatele';
import { konecTunelu, tikTunelu, vstupTunelu, znackyTunelu } from './moskva-tunely';
import { mericMetro, planMetra, trhMetra } from '../ui/moskva-plan';
import { panorama } from '../ui/moskva';
import { SLOVO } from '../data/spravci';

/** Kde pod zemí hráč je: stanice s, nebo tunel t. */
export interface Dole {
  G: Hra;
  F: Floor;
  s: number;
  t: number;
  g: THREE.Group;
  cast: Castice;
  /** kolik vteřin tu je; za otevřeným oknem čas stojí */ ted: number;
  lidi: Unit[];
  /** co si místo pamatuje, dokud z něj hráč neodejde */ d: Record<string, any>;
}
let D: Dole | null = null;
export const doleTed = () => D;
/** Stanice bez obrazu: takhle si ji staví zkoušky. */
export function nanecisto(q: Partial<Dole> | null) {
  D = q as Dole | null;
  return { mluvKdo, tma10, reditel, nahoru, prace };
}
/** Je hráč v podzemí Moskvy? */
export const jeDole = () => !!D;

// ═════════ pětníky a pověst ═════════
export const pet = () => S.mos?.pet || 0;
export const petCs = (n: number) => `${n} ${n === 1 ? 'pětník' : n > 1 && n < 5 ? 'pětníky' : 'pětníků'}`;
export function dejPet(G: Hra, n: number, tiche = false) {
  mos().pet = Math.max(0, pet() + n);
  if (n > 0) stat('petniku', n);
  if (!tiche) cinkni(G, n);
  meric();
}
/** Jen zpráva o pětnících, které už hráč má. */
export function cinkni(G: Hra, n: number) {
  if (!G.me) return;
  G.ui.float(G.me.head, `${n > 0 ? '+' : '−'}${petCs(Math.abs(n))}`, '#ffd86a');
  audio.sfx('trade', { vol: 0.45, rate: 1.25 });
}
/** Kolik bodů má hráč u lidí dole: 0–100. */
export const duvera = () => S.mos?.dole || 0;
export const stupenDole = () => POVEST.reduce((a, p, i) => (duvera() >= p[0] ? i : a), 0);
export const jmenoDole = () => POVEST[stupenDole()][S.zena ? 2 : 1];
export function povestDole(G: Hra, n: number) {
  const M = mos(),
    a = stupenDole();
  M.dole = clamp((M.dole || 0) + n, 0, 100);
  if (stupenDole() > a) {
    G.ui.toast(`Dole ti říkají ${jmenoDole()}`, 'people', 2);
    audio.sfx('potlesk', { vol: 0.4 });
  }
  zkusStehovani(G);
  meric();
}
/** Sousedé neplatí za postel ani za páru. */
const zadarmo = () => stupenDole() >= 2;
const meric = () => {
  const q = D;
  mericMetro(q && { pet: pet(), jm: q.s >= 0 ? STANICE_M[q.s].cs : 'Tunel', povest: jmenoDole(), k: duvera() });
};

/**
 * Jak daleko je Volokolamská s bydlením: 0 tma, 1 první světlo, 2 první postel, 3 děti, 4 hotová stanice.
 * Světlo je hned, lidé přicházejí postupně: hráč to pozná, až se tam vrátí.
 */
export function stupenVolok(): number {
  const b = S.mos?.byl;
  if (!b?.volok) return 0;
  const min = S.t - (b.volokT ?? b.volok * 1440),
    dni = dayN() - b.volok;
  return dni >= 6 ? 4 : dni >= 1 && min >= 480 ? 3 : min >= 120 ? 2 : 1;
}
zabydliVolok(() => ({ st: stupenVolok(), sv: bylM('volokS') }));
daryMetra(bylM);

// ═════════ kudy se jezdí ═════════
export const znamSt = (s: number) => !!S.mos?.st[s];
export const proslyT = (t: number) => !!S.mos?.tun[t];
/** Cesta po projitých tunelech ze stanice do stanice; prázdná = nikudy. */
export function trasaM(od: number, kam: number): number[] {
  const z = new Map<number, number[]>([[od, []]]),
    f = [od];
  while (f.length) {
    const s = f.shift()!;
    if (s === kam) return z.get(s)!;
    TUNELY.forEach((T, t) => {
      if (T.a !== s && T.b !== s) return;
      const n = T.a === s ? T.b : T.a;
      // vlak jezdí všude, kde je stanice; drezína jen tam, kudy už hráč prošel
      if (z.has(n) || !(proslyT(t) || (bylM('vlaky') && n < 10 && s < 10))) return;
      z.set(n, [...z.get(s)!, t]);
      f.push(n);
    });
  }
  return [];
}
/** Cesta metrem z plánu města: jde jen tam, kam už hráč dole cestu zná. */
export function metrem(kam: string): CestaCast {
  const c = cenaJizdy(),
    a = S.city === VYSTAVISTE ? 9 : STANICE_M.findIndex(Z => Z.c === cM()),
    b = kam === VYSTAVISTE ? 9 : STANICE_M.findIndex(Z => Z.c != null && kam === (Z.c ? `moskva#${Z.c + 1}` : 'moskva')),
    L = znamSt(a) && znamSt(b) ? trasaM(a, b) : [],
    m = mytoM(kam, S.city),
    vse = c + m;
  return {
    id: 'metro',
    cs: 'Metrem',
    ic: 'metro',
    // stejně dlouho, jako když si to hráč odjede sám: dolů, přes všechny úseky a zase nahoru
    min: 10 + Math.max(1, L.length) * 3,
    cena: 0,
    pet: vse || undefined,
    ne: !L.length ? (znamSt(a) ? 'tudy dole cestu neznáš' : 'dole to ještě neznáš') : pet() < vse ? `chybí ${petCs(vse - pet())}` : '',
    t: `${c ? `Jízda ${petCs(c)}` : 'Dole tě vezou zadarmo'}${m ? `, propustka nahoru ${petCs(m)}` : ''}.`
  };
}
/** Propustka nahoru: zadarmo jen tudy, kudy hráč sešel dolů, dokud úřaduje ředitel. Z výstaviště je to výstaviště, ne čtvrť nad vestibulem. */
export const mytoM = (kam: string, odkud = S.mos?.vstup || S.city) => (volnoNahoru() || kam === odkud ? 0 : 2);
export const cenaJizdy = () => (bylM('vlaky') || stupenDole() >= 3 ? 0 : 2);
/** Drezínou nebo posledním metrem do jiné stanice. */
export async function jizda(G: Hra, kam: number) {
  const q = D;
  if (!q || q.s < 0 || G.lock || kam === q.s) return;
  const L = trasaM(q.s, kam),
    c = cenaJizdy();
  if (!L.length) return;
  if (pet() < c) return void G.ui.toast(`Jízda stojí ${petCs(c)}`, 'coin', -1);
  // platí se až při přesunu: kdo hru zavře ve tmě mezi stanicemi, ten nejel ani neplatil
  presun(G, kam, 'jizda', 3 + L.length * 3, 'motor', () => {
    if (c) dejPet(G, -c, true);
    stat('jizdMetrem');
    // drezína zůstane stát tam, kam dojela
    if (kam === 10) stalo('drez10');
    else if (q.s === 10) delete mos().byl.drez10;
  });
}
/** Přesune hráče do stanice a postaví ho k danému ústí nebo ke schodům. */
function presun(G: Hra, s: number, kde: number | 'esk' | 'jizda', min: number, zvuk = 'step_floor', plat?: () => void) {
  const F = G.floor!;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx(zvuk as any, { vol: 0.5, rate: 0.8 });
  void G.fade(() => {
    G.lock = false;
    plat?.();
    G.enterFloor(F.b.id, 0, fStanice(s), 'zpet', mistoVe(F, kde));
    G.pass(min, { rest: true });
    G.save();
  }, 320);
}
const mistoVe = (F: Floor, kde: number | 'esk' | 'jizda') => {
  const [x, z] = kde === 'esk' ? [2, 9] : kde === 'jizda' ? [29, 4] : USTI[kde];
  return { x: F.b.x + x, z: F.b.z + z, r: kde === 'esk' ? 1.5 : 0.6 };
};
/** Z vestibulu po eskalátoru dolů. `odkud`: hráč nesestupuje z téhle čtvrti, tam nahoru se pak neplatí. */
export function sestup(G: Hra, b: number, c: number, odkud?: string) {
  if (G.lock) return;
  if (odkud) mos().vstup = odkud;
  else delete mos().vstup;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('motor', { vol: 0.3, rate: 0.6 });
  void G.fade(() => {
    G.lock = false;
    if (!G.floor) G.packSeen();
    const B = G.city.blds[b];
    G.enterFloor(b, 0, fStanice(c), 'zpet', { x: B.x + 2, z: B.z + 9, r: 1.5 });
    delete mos().dolu;
    G.pass(3);
    G.save();
  }, 420);
}
/** Schody z vestibulu: moskevské vedou pokaždé do té stanice, co je pod nimi. */
export function doMetra(G: Hra, up: boolean): boolean {
  const F = G.floor;
  if (!F || F.b.stanic == null || F.f !== 0 || up) return false;
  sestup(G, F.b.id, F.b.stanic);
  return true;
}
/** Do tunelu a zase z něj. */
export function doTunelu(G: Hra, t: number, odA: boolean) {
  const F = G.floor!,
    q = D;
  if (!q || G.lock) return;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('step_floor', { vol: 0.5, rate: 0.7 });
  void G.fade(() => {
    G.lock = false;
    mos().kon = odA ? 0 : 1;
    const [x, z] = tvarTunelu(t)[odA ? 'start' : 'cil'];
    G.enterFloor(F.b.id, 0, fTunelu(t), 'zpet', { x: F.b.x + x, z: F.b.z + z, r: odA ? 1.5 : -1.5 });
    G.pass(2);
    G.save();
  }, 300);
}
/** Kterým koncem hráč do tunelu vešel: 0 = od stanice a. Drží se v uložené hře. */
export const odkudTunelem = (): 0 | 1 => S.mos?.kon || 0;
export function zTunelu(G: Hra, t: number, doB: boolean) {
  const T = TUNELY[t];
  if (!proslyT(t) && doB !== (odkudTunelem() === 1)) prosel(G, t);
  presun(G, doB ? T.b : T.a, T.u[doB ? 1 : 0], 4);
}
function prosel(G: Hra, t: number) {
  mos().tun[t] = dayN();
  stat('tunelu');
  const n = t === 6 ? 12 : 6 + (t > 10 ? 3 : 0);
  G.xp(140);
  povestDole(G, 5);
  // peníze hned, cinkne to až na stanici
  dejPet(G, n, true);
  setTimeout(() => cinkni(G, n), 700);
}
/** Kam se z téhle stanice vyjde: do své čtvrti, na výstaviště, nebo nikam. */
export const kamNahoru = (s: number): string | null => {
  const c = STANICE_M[s].c;
  return c != null ? idCtvrti(c) : s === 9 && misto(VYSTAVISTE) ? VYSTAVISTE : null;
};
/** Schody z výstaviště zpátky dolů: volá je to místo samo. Metro patří městu, tak se cestou vystřídá i ono. */
export async function doluZVystaviste(G: Hra) {
  if (G.lock) return;
  await doCasti(G, 'moskva', 'metro', () => void (mos().dolu = 1));
  dojdiDolu(G);
}
/** Druhá půlka sestupu z výstaviště. Kdo cestou padl, ten dolů nedošel. Zpátky po stejných schodech se neplatí. */
function dojdiDolu(G: Hra) {
  const M = mos(),
    b = G.city.blds.find(q => q.stanic != null);
  if (!M.dolu) return;
  if (S.city !== 'moskva' || G.floor || !b || G.poSmrti()) return void delete M.dolu;
  sestup(G, b.id, 9, VYSTAVISTE);
}
/** Hra se zavřela mezi výstavištěm a stanicí: sejde se dolů teď. Běží-li sestup právě, počká se, jak dopadne. */
export function dokonciSestup(G: Hra) {
  if (!S.mos?.dolu) return;
  setTimeout(() => (G.lock ? dokonciSestup(G) : dojdiDolu(G)), 200);
}
/** Eskalátorem nahoru. Do vlastní čtvrti jen na ulici, do jiné je to celý přesun. */
async function nahoru(q: Dole) {
  const { G, s } = q,
    kam = kamNahoru(s);
  if (!kam || G.lock) return;
  const tady = kam === S.city,
    myto = mytoM(kam);
  if (myto && pet() < myto) return void G.ui.toast(`Propustka nahoru stojí ${petCs(myto)}`, 'razitko', -1);
  // propustka se štípne až nahoře. Kdo vyjde ven, ten příště sestupuje znovu a odjinud
  const plat = () => {
    if (myto) dejPet(G, -myto);
    delete mos().vstup;
  };
  if (!tady) return void doCasti(G, kam, 'metro', plat);
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('motor', { vol: 0.3, rate: 0.7 });
  void G.fade(() => {
    G.lock = false;
    plat();
    G.packSeen();
    const en = G.city.entries.find(e => e.b === q.F.b.id)!;
    G.naUlici([en.out[0], en.out[1] + 1], 0);
    G.lit();
    G.pass(3);
    G.save();
  }, 420);
}
/** Smí se kudykoli nahoru? Dokud úřaduje ředitel, stojí to pětníky. */
export const volnoNahoru = () => !!S.moc?.sef.moskva;

// ═════════ lidé ═════════
const saty = (r: Rng, dite: boolean) => {
  const l = podoba('l' + r.int(0, 57), r.int(1, 1e6), 'moskva') as any;
  if (!dite) return { ...l, hand: undefined };
  return { ...l, tall: r.f(0.6, 0.76), vous: 'ne', hand: undefined, pack: false };
};
/** Volné políčko poblíž; koleje a obsazená místa se přeskočí. */
export function volnoD(q: Dole, x: number, z: number, R0 = 5): P2 | null {
  for (let d = 0; d <= R0; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++)
        if (Math.max(Math.abs(a), Math.abs(b)) === d && q.F.lvl.free(x + a, z + b) && !q.G.occu(x + a, z + b)) return [x + a, z + b];
  return null;
}
export function postava(q: Dole, id: string, look: any, p: P2, ry = 0): Unit {
  const a = new Unit(id, look, p[0], p[1], q.F.y, 'npc');
  a.ry = a.tr = ry;
  q.G.e.scene.add(a.a.root);
  q.G.units.push(a);
  q.lidi.push(a);
  return a;
}
function lide(q: Dole) {
  const { s, F, G } = q,
    Z = STANICE_M[s],
    r = rng(hash('dole' + s + S.seed + dayN())),
    ox = F.lvl.ox,
    oz = F.lvl.oz,
    tma = s === 10 && !bylM('volok'),
    zab = s === 10 ? [0, 0.13, 0.4, 0.75, 1][stupenVolok()] : 1,
    plno = Math.round(Z.lidi * zab * (S.mos?.byl.vlaky ? 1.25 : 1)),
    pas = F.rooms[0].cells.filter(([x, z]) => F.lvl.free(x, z) && z - oz > 3 && z - oz < 14 && x - ox > 3 && x - ox < 54);
  if (tma || !pas.length) return;
  // kdo sedí, ten sedí na opravdové židli nebo v lavici, ne ve vzduchu vedle ní
  const zidle = (F.puts as any[]).filter(p => !p.broken).flatMap(p => mistaKSezeni(p)),
    navic = DARY_M.filter(d => d.s === s && bylM(d.k)).flatMap(d => NAVIC_SEDI[d.k] || []),
    sedadla = [...navic, ...r.shuf([...zarizeniStanice(s).sedi])].map(([x, z, o]) => {
      const X = ox + x + 0.5,
        Z = oz + z + 0.5,
        d = (m: [number, number, number]) => Math.hypot(m[0] - X, m[1] - Z),
        m = [...zidle].sort((a, b) => d(a) - d(b))[0];
      if (!m || d(m) > 2.3) return { p: [ox + x, oz + z] as P2, ry: [0, 1.57, Math.PI, -1.57][o] };
      zidle.splice(zidle.indexOf(m), 1);
      return { p: [Math.floor(m[0]), Math.floor(m[1])] as P2, ry: m[2], m };
    });
  for (let i = 0; i < plno; i++) {
    const m = sedadla[i],
      p = m ? volnoD(q, m.p[0], m.p[1], 2) : r.pick(pas);
    if (!p) continue;
    const a = postava(q, 'mm:l' + i, saty(r, false), p, m ? m.ry : r.f(-3, 3));
    if (m) {
      a.st = 'klid';
      if (m.m) zacni(a, 'sit', m.ry, m.m[0], m.m[1]);
      else a.play('talk');
    } else {
      a.st = 'bloudi';
      a.home = pas.filter(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 9);
    }
  }
  for (let i = 0; i < Math.round(Z.deti * (zab < 0.7 ? 0 : zab)); i++) {
    const p = r.pick(pas),
      a = postava(q, 'mm:d' + i, saty(r, true), p, r.f(-3, 3));
    a.st = 'bloudi';
    a.spd *= 1.5;
    a.home = pas.filter(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 14);
  }
  const k = F.body?.kdo;
  if (Z.kdo && k) {
    const p = volnoD(q, Math.floor(k[0]), Math.floor(k[1]), 2);
    if (p) {
      const a = G.npc({ id: 'mm:kdo', name: Z.kdo.cs, por: Z.kdo.por, f: Z.kdo.zena } as any, p, G.units, F.y);
      a.ry = a.tr = 0.7;
      a.st = 'klid';
    }
  }
  if (s === 7) urad(q);
  if (s === 11) orchestr(q);
}
/** Střed: hlídky a ten, kdo rozhoduje. Když tu ještě je. */
function urad(q: Dole) {
  const { G, F } = q,
    ox = F.lvl.ox,
    oz = F.lvl.oz;
  if (volnoNahoru()) return;
  if (!G.c.dead['mm:pan']) {
    const p = volnoD(q, ox + 35, oz + 8, 2);
    if (p) {
      const a = G.npc({ id: 'mm:pan', name: 'Ředitel metra', por: 'velitel', f: false } as any, p, G.units, F.y);
      a.ry = a.tr = 0.5;
      a.st = 'klid';
    }
  }
}
/** Tichá: orchestr hraje pořád, jen lidé se v něm střídají. */
function orchestr(q: Dole) {
  const { F } = q,
    r = rng(hash('orchestr' + dayN())),
    V = (F.puts as any[]).filter(p => !p.broken),
    nej = (k: string, x: number) => V.filter(p => p.k === k).sort((a, b) => Math.abs(a.x - F.lvl.ox - x) - Math.abs(b.x - F.lvl.ox - x))[0];
  // každý sedí na své židli u svého nástroje; kdo má volno, leží v posteli
  (
    [
      ['zidle', 25.5, 'klavir'],
      ['zidle', 28.5, 'cello'],
      ['zidle', 30.5, 'cello'],
      ['bubny', 33, 'bici'],
      ['zidle', 23.5, 'kytara'],
      ['zidle', 35.5, 'balalajka'],
      ['postel', 46, '']
    ] as [string, number, string][]
  ).forEach(([k, x, hudba], i) => {
    const v = nej(k, x),
      p = v && volnoD(q, Math.floor(v.x), Math.floor(v.z) + 2, 3);
    if (!p) return;
    const a = postava(q, 'mm:h' + i, { ...saty(r, false), body: 'oblek', hudba }, p);
    a.st = 'klid';
    if (k === 'bubny') zaBubny(a, v);
    else if (hudba) for (const m of mistaKSezeni(v).slice(0, 1)) zacni(a, 'hraje', m[2], m[0], m[1]);
    else naPostel(a, v);
  });
}
/** Za soupravu na kulatou stoličku. */
const zaBubny = (u: Unit, v: any) => {
  const [x, z] = bod(v, 0, -0.6);
  zacni(u, 'hraje', v.ry, x, z);
};
const naPostel = (u: Unit, v: any) => {
  const l = LUZKA[v.k];
  u.smena = true;
  zacni(u, 'spi', l.x ? v.ry - (l.x * Math.PI) / 2 : v.ry + (l.z! < 0 ? 0 : Math.PI), v.x, v.z, l.y);
};
/** Směna v orchestru: bubeník si jde lehnout, za bubny sedíš ty, a pak si to zase vyměníte. */
function vystridej(q: Dole): () => void {
  const V = q.F.puts as any[],
    B = V.find(p => p.k === 'bubny' && !p.broken),
    P = V.filter(p => p.k === 'postel' && !p.broken).sort((a, b) => Math.abs(a.x - B?.x) - Math.abs(b.x - B?.x))[0],
    a = q.lidi.find(u => u.id === 'mm:h3'),
    me = q.G.me;
  if (!B || !P || !a) return () => {};
  const zpet: P2 = [me.x, me.z],
    look = me.a.look.hudba;
  naPostel(a, P);
  me.a.setLook({ hudba: 'bici' });
  zaBubny(me, B);
  return () => {
    me.cin = undefined;
    me.dy = 0;
    me.a.setLook({ hudba: look });
    me.at(zpet[0], zpet[1], q.F.y);
    me.ry = me.tr = Math.PI;
    zaBubny(a, B);
  };
}
/** Prádlo mezi sloupy: visí tu pořád a pořád schne. */
function pradlo(q: Dole) {
  const { s, g, F } = q,
    r = rng(hash('pradlo' + s)),
    L: THREE.Object3D[] = [];
  if ([7, 8, 10, 11].includes(s)) return;
  for (const i of s === 2 ? [1, 2, 6, 7, 8] : s === 4 ? [8] : [1, 7]) {
    const x0 = SLOUPY[i] + 0.9,
      n = 6,
      y = 2.95;
    const sn = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.02, 0.02), new THREE.MeshLambertMaterial({ color: 0x8a8272 }));
    sn.position.set(x0 + 2.1, F.y + y, 5.5);
    g.add(sn);
    for (let k = 0; k < n; k++) {
      if (r.ch(0.14)) continue;
      const w = r.f(0.34, 0.62),
        h = r.f(0.5, 1.05),
        o = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0),
          new THREE.MeshLambertMaterial({
            color: r.pick([0xe6dcc6, 0xb8503c, 0x5a7a8c, 0xd8b060, 0x7a8a5a, 0xcfd6d4, 0x8a5a7a]),
            side: THREE.DoubleSide
          })
        );
      o.position.set(x0 + 0.35 + k * 0.68, F.y + y, 5.5);
      o.castShadow = true;
      o.userData.f = r.f(0, 6);
      g.add(o);
      L.push(o);
    }
  }
  q.d.pradlo = L;
}

// ═════════ okna ═════════
type Kdo = { por: string; name: string; f: boolean };
const kdoTu = (s: number): Kdo => ({ por: STANICE_M[s].kdo!.por, name: STANICE_M[s].kdo!.cs, f: STANICE_M[s].kdo!.zena });
const jdi = (cs = 'Jít dál', t = 'Nikdo se neloučí. Tady se všichni zase potkají.'): Vol => ({ cs, ic: 'steps', p: 100, ok: { t }, hned: 1 }) as Vol;
/** Dar, který si místo pamatuje: jednou a pořád to na něm bude vidět. */
const dar = (G: Hra, k: string, cs: string, ic: string, da: [string, number][], n: number, t: string, pak?: () => void): Vol[] =>
  bylM(k)
    ? []
    : [
        {
          cs,
          ic,
          p: 100,
          da,
          dar: 1,
          vp: n ? '+' + petCs(n) : undefined,
          ok: {
            t,
            xp: 60,
            fce: () => {
              stalo(k);
              povestDole(G, 6);
              if (n) dejPet(G, n, true);
              pak?.();
              // co dar změnil, to je vidět hned. Deky se musí nejdřív ušít: ty čekají na příští návštěvu
              const q = D;
              if (q && k !== 'deky') q.d.pak = () => promen(q);
            }
          }
        } as unknown as Vol
      ];
/** Rada na cestu: do tunelu, kterým hráč ještě nešel a který odtud vede. */
const RADY: Record<string, string> = {
  kroky: '„Když uslyšíš druhé kroky, počkej na ně.“',
  voda: '„V té vodě něco je. Nevidí, ale na světlo jde.“',
  krysy: '„Krysy se světla bojí. Baterku hlavně nezhasínej.“',
  zaval: '„Nekřič tam a neběhej. Strop to nemá rád.“',
  vlak: '„Když zpívají koleje, jdi do výklenku. Neptej se proč.“',
  hlidka: '„Hlídka má lampu a špatné oči. Výklenky vidí jen zblízka.“',
  dite: '„Někdo tam po tmě pláče. Chodí to za světlem.“',
  most: '„Přes řeku fouká. Když vítr zahučí, stůj a drž se.“',
  tma: '„Tam lampy nevydrží. Drž se kolejnice, ta ví kudy.“',
  hudba: '„Na Tichou vedou tři tunely a dva lžou. Jdi, kde hrajou.“',
  ticho: '„V šatně nic neříkej. Oni taky nic neříkají.“'
};
export const radaCesty = (s: number): string => {
  const L = TUNELY.filter((T, t) => (T.a === s || T.b === s) && !proslyT(t));
  return L.length ? RADY[L[dayN() % L.length].k] : '„Odtud už znáš každou kolej.“';
};
const ceny = (n: number, sleva = false) => (sleva && zadarmo() ? 0 : n);
const zaplat = (cs: string, ic: string, n: number, ok: any): Vol =>
  ({ cs, ic, p: 100, pet: n || undefined, vp: n ? petCs(n) : 'zdarma', ok }) as unknown as Vol;
/** Rozhovor s tím, kdo drží stanici pohromadě. */
async function mluvKdo(q: Dole) {
  const { G, s } = q,
    Z = STANICE_M[s],
    k = 'kdo' + s,
    poprve = !bylM(k);
  if (poprve) stalo(k);
  const t = poprve ? `„${Z.kdo!.t}“` : radaCesty(s),
    o: Vol[] = [];
  if (s === 0) {
    o.push(...postel(q));
    o.push(...dar(G, 'deky', 'Dát látku na deky', 'latka', [['latka', 6]], 8, '„Z toho budou tři. A z kraje polštář pro toho vlevo.“'));
  } else if (s === 1) {
    if (!bylM('nebe0'))
      for (const [cs, tt] of [
        ['Nebe je modré', '„Modré,“ zapsaly si všechny. Jedna se přihlásila: „A kdo ho barvil?“'],
        ['Nebe je moc velké', 'Ticho. Pak se jedno dítě podívalo na strop a posunulo se blíž k ostatním.'],
        ['Záleží, jaký je den', '„To není odpověď,“ řekla Věra. A pak: „Nebo je. Zapište si to.“']
      ])
        o.push({ cs, ic: 'sun', p: 100, ok: { t: tt, xp: 40, fce: () => (stalo('nebe0'), povestDole(G, 4), dejPet(G, 2, true)) } } as unknown as Vol);
    else if (!bylM('nebe')) {
      if (kolikMaj())
        o.push({
          cs: 'Vzít třídu nahoru',
          ic: 'sun',
          p: 100,
          ok: {
            t: 'Šly po eskalátoru ve dvojicích a držely se za ruce. Nahoře se jim zatočila hlava.',
            h: 1,
            fce: () => {
              stalo('nebe');
              povestDole(q.G, 14);
              dejPet(q.G, 8, true);
              zapis('sun', 'Třída z Krasných Vorot viděla nebe');
              q.d.pak = () => nebe(q);
            }
          }
        } as unknown as Vol);
      else
        o.push({ cs: 'Vzít třídu nahoru', ic: 'sun', p: 100, ok: { t: '„Do tmy? Tu máme svou,“ řekla Věra. „Až tam nahoře něco posvítí.“' } } as Vol);
    }
    if (!uzDnes('lekce'))
      o.push(
        zaplat('Poslechnout si hodinu', 'book', 3, {
          t: 'Zeměpis Svazu zpaměti. Byla v tom i zkratka, kterou jsi neznal[|a].',
          h: 1,
          xp: 90 + S.lvl * 12,
          pred: () => void dnesM('lekce')
        })
      );
    o.push(...dar(G, 'knihy', 'Dát jim knihy', 'book', [['kniha', 2]], 6, 'Čtou ji od prostředka. Začátek prý vydrží do zítřka.'));
  } else if (s === 2) {
    o.push(...lazen(q));
    o.push(...dar(G, 'mydla', 'Dát mýdlo', 'bubliny', [['mydlo', 3]], 6, '„Tři! To je týden civilizace,“ řekl Davud a jedno si schoval.'));
  } else if (s === 3) {
    o.push(...dilna(q));
    o.push(...dar(G, 'loziska', 'Přinést ložiska', 'gear', [['lozisko', 2]], 9, 'Točila jimi u ucha jako mušlí. „Slyšíš? Nic. To je krása.“'));
  } else if (s === 4) {
    o.push({ cs: 'Podívat se na zboží', ic: 'scales', p: 100, hned: 1, ok: { t: '', fce: () => void (q.d.pak = () => trh(q)) } } as unknown as Vol);
    o.push(
      ...dar(
        G,
        'matrjoska',
        'Darovat matrjošku',
        'gift',
        [['matrjoska', 1]],
        0,
        'Rozebral ji až na poslední. „Vidíš? A pořád je v ní jedna navíc.“ Vrátil ti první pětník, který kdy vydělal.',
        () => dejPet(G, 10, true)
      )
    );
  } else if (s === 5) {
    o.push(...doktor(q));
    o.push(...dar(G, 'med', 'Přinést med', 'vcely', [['med', 2]], 7, '„Na kašel. Jejich, ne můj,“ řekl doktor a olízl lžičku.'));
  } else if (s === 6) {
    o.push(...divadlo(q));
    o.push(
      ...dar(G, 'satek', 'Dát loutce šátek', 'mask', [['satek', 1]], 6, 'Loutka se do něj zabalila a uklonila se. Olga přísahá, že jí ruce nevedla.')
    );
  } else if (s === 8) o.push(...depo(q));
  else if (s === 9) o.push(...poslech(q));
  else if (s === 10) o.push(...architekt(q));
  else if (s === 11) o.push(...kapelnik(q));
  // odejít se dá vždycky, ať je nabídka jakkoli dlouhá
  await oknoM(G, 'metro' + s, Z.ic, t, [...o.slice(0, 5), jdi()], kdoTu(s));
  const pak = q.d.pak;
  q.d.pak = null;
  if (D === q) await pak?.();
}
const postel = (q: Dole): Vol[] => [
  zaplat('Vyspat se v posteli po ranní směně', 'bed', ceny(2, true), {
    t: 'Postel byla ještě teplá. Nad hlavou celou noc nejelo vůbec nic.',
    h: 7,
    hp: 45,
    nrg: 85,
    warm: 70,
    uc: ['vyspany', 0.5],
    fce: () => povestDole(q.G, 1)
  })
];
const lazen = (q: Dole): Vol[] => [
  zaplat('Do páry', 'para', ceny(1, true), {
    t: 'Na chvíli jsi zapomněl[|a], která kůže je tvoje. Pak přišla studená voda.',
    h: 1,
    hp: 25,
    warm: 100,
    nrg: 20,
    rad: -12,
    uc: ['cisty', 1],
    bez: ['nachlaz'],
    fce: () => (zrusUc('nachlaz'), void povestDole(q.G, 1))
  })
];
const dilna = (q: Dole): Vol[] => {
  const L = Object.values(S.eq).filter(x => x && (x.o || 0) > 1);
  return L.length
    ? [
        zaplat('Nechat si spravit výbavu', 'wrench', ceny(4), {
          t: 'Vrátila ti ji rovnější, než když byla nová. A s vyrytým srdíčkem, které popírá.',
          h: 1,
          fce: () => {
            for (const x of L) x!.o = undefined;
            q.G.dress();
          }
        })
      ]
    : [{ cs: 'Nechat si spravit výbavu', ic: 'wrench', p: 100, ok: { t: '„Všechno drží. Přijď, až ti to někdo přešoupne.“' } } as Vol];
};
const doktor = (q: Dole): Vol[] => [
  zaplat('Nechat se ošetřit', 'bandage', ceny(3), {
    t: 'Zašil, zavázal a dal ti houbu. „Tu nejez, tu si dej pod polštář.“',
    h: 1,
    fce: () => {
      for (const x of ['krvaci', 'zlom', 'nachlaz', 'otrava', 'ozar', 'nakaza']) zrusUc(x);
      // až po nemocech: ty strop života snižují
      S.hp = maxHp();
      S.rad = Math.max(0, S.rad - 30);
      q.G.ui.hud();
    }
  })
];
/** Loutky přehrají, co hráč nahoře udělal. */
const divadlo = (q: Dole): Vol[] => {
  if (uzDnes('divadlo'))
    return [{ cs: 'Podívat se na představení', ic: 'tv', p: 100, ok: { t: '„Dneska už jsme umřeli dvakrát. Přijď zítra.“' } } as Vol];
  const dom = S.cities[domov()],
    n = dom ? oken(dom) : 0,
    lidi = dom ? Math.round(zije(dom)) : 0,
    k = kolikMaj() === 7 ? 'moskva' : kolikMaj() ? 'veze' : lidi > 40 ? 'lide' : n > 20 ? 'svetla' : 'nic',
    T = DIVADLO.find(x => x.kdy === k)!;
  return [
    zaplat('Podívat se na představení', 'tv', 2, {
      t: T.t.replace('{n}', String(k === 'lide' ? lidi : n)),
      h: 2,
      nrg: 15,
      xp: 60 + S.lvl * 8,
      uc: ['bystry', 1],
      pred: () => void dnesM('divadlo'),
      fce: () => {
        povestDole(q.G, 2);
        // po sedmi svíčkách se netleská
        if (k !== 'moskva') audio.sfx('potlesk', { vol: 0.7 });
      }
    })
  ];
};
/** Poslední metro: stojí tu bez světel, dokud mu je někdo nepřinese. */
const depo = (q: Dole): Vol[] =>
  bylM('vlaky')
    ? [{ cs: 'Svézt se', ic: 'train', p: 100, hned: 1, ok: { t: '', fce: () => void (q.d.pak = () => plan(q)) } } as unknown as Vol]
    : [
        {
          cs: 'Rozsvítit jí vlak',
          ic: 'bulb',
          p: 100,
          da: [
            ['zarovka', 6],
            ['soucastky', 3],
            ['lozisko', 1]
          ],
          ok: {
            t: 'Raisa sáhla na vypínač a dlouho ho držela. „Já ho vozím potmě, aby nikdo neviděl, že je prázdný.“',
            xp: 260,
            h: 2,
            fce: () => {
              stalo('vlaky');
              povestDole(q.G, 20);
              zapis('train', 'Poslední metro jezdí se světly');
              q.d.pak = () => rozjed(q);
            }
          }
        } as unknown as Vol,
        {
          cs: 'Zeptat se na poslední metro',
          ic: 'talk',
          p: 100,
          ok: { t: '„Jezdí. Lidi před ním utíkají do výklenků a já jim troubím na pozdrav. Ta houkačka taky nejde.“' }
        } as Vol
      ];
async function rozjed(q: Dole) {
  const { G } = q;
  prestav(q);
  audio.slavnost('mesto');
  G.ui.banner('Poslední metro', 'Ode dneška jezdí se světly. Všude a pro každého.');
  G.save();
}
const poslech = (q: Dole): Vol[] => {
  const { G } = q,
    o: Vol[] = [];
  if (!uzDnes('poslech'))
    o.push(
      zaplat('Půjčit si sluchátka', 'radio', bylM('sluch') ? 0 : 1, {
        t: 'Slyšel[|a] jsi Vorkutu dýchat. A pak něco blíž, než bys čekal[|a].',
        dosah: bylM('sluch') ? 45 : 25,
        fce: () => void dnesM('poslech')
      })
    );
  o.push(
    ...dar(
      G,
      'sluch',
      'Dát mu elektronky',
      'bulb',
      [['elektronka', 2]],
      5,
      'Osmnáct let šumělo. Teď v tom šumu někdo mluví. Timur si sundal brýle a dlouho je utíral.'
    )
  );
  return o;
};
/** Stanice, kterou nikdy neotevřeli. Rozsvítí ji ten, kdo má čím. */
const rozsvitVolok = (q: Dole): Vol[] => [
  {
    cs: 'Rozestavět svíčky',
    ic: 'svicka',
    p: 100,
    da: [['svicka', 8]],
    ok: { t: 'Osm malých plamenů. U devátého sloupu jsi uslyšel[|a], jak si někdo utírá brýle.', xp: 200, fce: () => sviti(q, true) }
  } as unknown as Vol,
  {
    cs: 'Zašroubovat žárovky',
    ic: 'bulb',
    p: 100,
    da: [['zarovka', 5]],
    ok: { t: 'Drát tu čekal osmnáct let napjatý. Pět žárovek naráz a na zdi se rozsvítila okna.', xp: 200, fce: () => sviti(q) }
  } as unknown as Vol,
  { cs: 'Nechat ji spát', ic: 'steps', p: 100, hned: 1, ok: { t: '' } } as Vol
];
function sviti(q: Dole, svicky = false) {
  stalo('volok');
  mos().byl.volokT = S.t;
  if (svicky) stalo('volokS');
  povestDole(q.G, 20);
  dejPet(q.G, 10, true);
  zapis('dark', 'Volokolamská svítí');
  q.d.pak = () => volok(q);
}
async function volok(q: Dole) {
  const { G } = q;
  audio.slavnost('mesto');
  prestav(q);
  G.ui.banner('Volokolamská', 'První světlo od chvíle, kdy ji postavili.');
  G.save();
}
const architekt = (q: Dole): Vol[] => [
  {
    cs: 'Zeptat se na okna',
    ic: 'eye',
    p: 100,
    ok: { t: '„Stanice bez východu. Tak jsem jim nakreslil okna, ať mají odkud koukat. Každé jsem někomu slíbil.“' }
  } as Vol,
  ...(uzDnes('okno10')
    ? []
    : [
        {
          cs: bylM('okno10') ? 'Podívat se na svoje okno' : 'Vybrat si svoje okno',
          ic: 'home',
          p: 100,
          ok: {
            t: bylM('okno10')
              ? 'Lampa v něm pořád bliká. Boris přísahá, že k ní nikdo neleze.'
              : 'Třetí řada, sedmé zleva. Někdo v něm drží lampu. Boris kývl: „To jsem nedělal já.“',
            nrg: 20,
            fce: () => {
              dnesM('okno10');
              stalo('okno10');
              q.d.pak = () => ukazOkno(q);
            }
          }
        } as unknown as Vol
      ])
];
/** Hráčovo okno v mozaice: od chvíle, kdy si ho vybral, v něm bliká lampička. */
function oknoHrace(q: Dole) {
  if (q.s !== 10 || SPD.sim || q.d.lampicka || !bylM('okno10')) return;
  const { F } = q,
    // za oknem je tma, aby bylo vidět, že se tam svítí jen lampičkou
    noc = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.68), new THREE.MeshBasicMaterial({ color: 0x141c30 })),
    lampa = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.2), new THREE.MeshBasicMaterial({ color: 0xffe9b0 })),
    z = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: zareTex(),
        color: 0xffdf9a,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
  z.position.set(F.lvl.ox + OKNO_HRACE[0], F.y + OKNO_HRACE[1], F.lvl.oz + 0.17);
  z.scale.set(0.8, 0.8, 1);
  noc.position.copy(z.position).setZ(F.lvl.oz + 0.12);
  lampa.position.copy(z.position).setZ(F.lvl.oz + 0.14);
  q.g.add(noc, lampa, z);
  q.d.lampicka = z;
  q.d.lampa = lampa;
}
/** Záběr na mozaiku: které okno je hráčovo, se ukáže, ne jen řekne. */
async function ukazOkno(q: Dole) {
  const { G, F } = q;
  oknoHrace(q);
  if (SPD.sim) return;
  G.lock = true;
  document.body.classList.add('scena');
  G.scena = { x: F.lvl.ox + OKNO_HRACE[0], z: F.lvl.oz + 0.4, ppm: Math.min(G.e.w, G.e.h * 1.5) / 11, y: F.y + OKNO_HRACE[1] - 0.3 };
  audio.sfx('light_on', { vol: 0.35, rate: 1.3 });
  await new Promise(r => setTimeout(r, 4200 / SPD.k));
  G.scena = null;
  document.body.classList.remove('scena');
  G.lock = false;
}
/** Volokolamská se zabydluje: u kamen se suší cizí kabát. */
function kabatUKamen(q: Dole) {
  const { g, F } = q,
    x0 = SLOUPY[5] + 0.9,
    y = F.y + 2.55,
    latka = new THREE.MeshLambertMaterial({ color: 0x4a5a48, side: THREE.DoubleSide }),
    tmava = new THREE.MeshLambertMaterial({ color: 0x33403a, side: THREE.DoubleSide }),
    drevo = new THREE.MeshLambertMaterial({ color: 0x8a6a42 }),
    sn = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.02, 0.02), new THREE.MeshLambertMaterial({ color: 0x8a8272 })),
    k = new THREE.Group(),
    kus = (w0: number, w1: number, h: number, t: number, m: THREE.Material, x: number, dy: number, rz = 0) => {
      // střih: nahoře užší, dole širší a trochu zvlněný
      const G0 = new THREE.BoxGeometry(1, h, t, 4, 5, 1),
        P = G0.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const v = 0.5 - P.getY(i) / h;
        P.setX(i, P.getX(i) * (w0 + (w1 - w0) * v));
        P.setZ(i, P.getZ(i) + Math.sin(P.getX(i) * 9) * 0.035 * v);
      }
      G0.translate(0, -h / 2, 0);
      G0.computeVertexNormals();
      const o = new THREE.Mesh(G0, m);
      o.position.set(x, dy, 0);
      o.rotation.z = rz;
      o.castShadow = true;
      k.add(o);
    };
  sn.position.set(x0 + 2.1, y + 0.1, 5.5);
  // ramínko, kabát, rukávy a límec
  kus(0.5, 0.56, 0.05, 0.05, drevo, 0, 0.03);
  kus(0.52, 0.86, 1.28, 0.16, latka, 0, 0);
  kus(0.17, 0.14, 0.72, 0.13, latka, -0.3, -0.03, -0.2);
  kus(0.17, 0.14, 0.72, 0.13, latka, 0.3, -0.03, 0.2);
  kus(0.3, 0.24, 0.16, 0.2, tmava, 0, 0.05);
  kus(0.03, 0.03, 1.2, 0.18, tmava, 0.02, -0.05);
  k.position.set(x0 + 2, y + 0.05, 5.5);
  k.userData.f = 1.3;
  g.add(sn, k);
  (q.d.pradlo ||= []).push(k);
}
/** Tichá: kdo vystřídá bubeníka, dostane písničku s sebou. */
const kapelnik = (q: Dole): Vol[] => {
  const { G } = q,
    // šest hodin hraní: noc to je, jen když se dohraje k ránu
    konci = (hour() + 6) % 24,
    noc = konci >= 3.5 && konci < 10;
  return bylM('orchestr')
    ? [{ cs: 'Poslouchat', ic: 'ear', p: 100, ok: { t: 'Valčík. Skoro. Jedna doba v něm chybí a všichni vědí čí.', nrg: 15, h: 1 } } as Vol]
    : [
        {
          cs: noc ? 'Vystřídat je na celou noc' : 'Vystřídat je na šest hodin',
          ic: 'music',
          p: 100,
          ok: {
            t: `Hrál[|a] jsi, co jsi uměl[|a], a pak i to, co ne. ${noc ? 'K ránu se' : 'Za tu směnu se'} poprvé za osmnáct let všichni vyspali.`,
            h: 6,
            nrg: -35,
            xp: 320,
            fce: () => {
              stalo('orchestr');
              povestDole(G, 15);
              if (!(S.pasky ||= []).includes('moskva')) S.pasky.push('moskva');
              q.d.pak = () => void G.ui.toast('Jefim ti dal pásku. „Pusť jim to tam nahoře.“', 'note', 2);
            }
          }
        } as unknown as Vol,
        { cs: 'Zeptat se, proč nepřestanou', ic: 'talk', p: 100, ok: { t: '„Tu noc jsme hráli na zábavě. Nikdo nám neřekl, že máme dost.“' } } as Vol
      ];
};
/** Děti poprvé vidí ven: za okny výtahu svítí věž. */
async function nebe(q: Dole) {
  const { G } = q;
  await panorama(G.ui as any, { t: '„Paní učitelko, ono to nemá strop.“' });
  G.save();
}
/** Ředitel: kdo rozhoduje, kdo smí nahoru. Ukázat světlo, zaplatit, nebo se s ním poprat. */
async function reditel(q: Dole) {
  const { G } = q,
    W = SLOVO.moskva,
    k = kolikMaj();
  let jak: '' | 'ok' | 'boj' = '';
  const smi = () => {
    jak = 'ok';
    povoleno(G, true);
  };
  await oknoM(
    G,
    'reditel',
    'crown',
    bylM('reditel') ? `„${W[2]}“` : '„Nahoru se nechodí. Nahoře není nic. Mám to podepsané.“',
    [
      k >= 2
        ? {
            cs: 'Ukázat mu z okna věže',
            ic: 'sun',
            p: 100,
            ok: { t: `Napočítal ${k}. Pak si sundal čepici. „To mi nikdo nenahlásil,“ řekl tiše.`, fce: smi }
          }
        : {
            cs: 'Říct, že se nahoře svítí',
            ic: 'sun',
            p: 100,
            ok: { t: k ? '„Jedna lampa je porucha,“ řekl. „Dvě by byl plán.“' : '„To je pomluva. Kde?“ Neměl[|a] jsi co ukázat.' }
          },
      zaplat('Koupit propustku pro všechny', 'razitko', 30, {
        t: 'Razítko dopadlo třikrát. „Od této chvíle je nahoře povoleno. Za následky neručíme.“',
        fce: smi
      }),
      { cs: 'Sundat mu čepici', ic: 'swords', p: 100, ok: { t: `„${W[2]}“`, fce: () => void (jak = 'boj') } },
      jdi('Omluvit se a odejít', '„Další!“ zavolal. Za tebou nikdo nestál.')
    ] as unknown as Vol[],
    { por: 'velitel', name: 'Ředitel metra', f: false }
  );
  stalo('reditel');
  if (D !== q || !jak) return;
  if (jak === 'ok') return reditelKonec(q, true);
  const p = G.units.find(x => x.id === 'mm:pan'),
    kde: P2 = p ? [p.x, p.z] : [q.F.lvl.ox + 35, q.F.lvl.oz + 8];
  if (p) {
    p.dispose();
    G.units.splice(G.units.indexOf(p), 1);
  }
  for (const x of q.lidi) if (x.st !== 'mrtvy') x.st = 'utek' as any;
  const b = G.foe('sef_moskva', 'mm:pan', kde, G.units, q.F.y, 'zly', 3);
  b.angry = true;
  ['metrar', 'strazny'].forEach((f, i) => {
    const m = volnoD(q, kde[0] + 4 + i * 2, kde[1] + (i ? 2 : 0), 4);
    if (m) G.foe(f, 'mm:s' + i, m, G.units, q.F.y, 'zly', 3).angry = true;
  });
  q.d.boj = true;
  G.look2();
  G.fight(true);
}
function reditelKonec(q: Dole, dobrym: boolean) {
  const { G } = q;
  // dohoda platí od zaplacení a boj od poslední rány; tady už se jen slaví
  if (!dobrym) povoleno(G, false);
  audio.slavnost('mesto');
  G.ui.banner('Nahoru se smí', 'Eskalátory jezdí pro každého.');
  G.save();
}
/** Ředitel skončil, eskalátory jsou volné. */
function povoleno(G: Hra, dobrym: boolean) {
  // když padl v boji, vláda už skončila tam
  if (!S.moc.sef.moskva) {
    S.moc.sef.moskva = dobrym ? -dayN() : dayN();
    stat('pani');
    panSkoncil('moskva');
    // dohoda otevře totéž co vyhraný boj: trať dál i splněný plán, a hned
    splnenoMoc(G, 'pan', 'moskva');
    volnaTrat(G, 'moskva');
    G.xp(420);
  }
  if (bylM('povoleno')) return;
  stalo('povoleno');
  povestDole(G, 12);
  zkusStehovani(G);
  zapis('crown', dobrym ? 'Nahoru se smí. Je na to razítko' : 'Ředitel metra už nerozhoduje');
}
/**
 * Když se smí nahoru, je kam a dole hráči věří, vydají se lidé k němu domů. Na pořadí nezáleží: kdo důvěru nebo maják
 * získá až po povolení, k tomu přijdou potom.
 */
function zkusStehovani(G: Hra) {
  // ředitel padl, ale hra se zavřela dřív, než jeho lidé dobojovali: co jeho konec znamená, se doplní teď, a jen jednou
  if (S.moc?.sef.moskva && !bylM('povoleno')) return povoleno(G, S.moc.sef.moskva < 0);
  const dom = S.cities[domov()];
  if (!dom || !bylM('povoleno') || bylM('stehuji') || duvera() < 50 || !kolikMaj()) return;
  const n = prijdou(dom, 6 + stupenDole() * 3);
  if (!n) return;
  stalo('stehuji');
  setTimeout(() => G.ui.toast(`${n} lidí z metra se vydalo k tobě domů`, 'people', 2), SPD.sim ? 0 : 2600);
}
/** Práce na stanici: jednou denně, hodina a pár pětníků. */
async function prace(q: Dole) {
  const { G, s } = q,
    P = STANICE_M[s].prace!;
  if (uzDnes('prace' + s)) return void G.ui.toast('Na dnešek je hotovo', P.ic, 0);
  if (S.nrg < P.nrg + 4) return void G.ui.toast('Na to teď nemáš sílu', 'nrg', -1);
  let zpet = () => {};
  if (s === 11 && !SPD.sim) await G.fade(() => void (zpet = vystridej(q)));
  else G.me.play('prace');
  const dohral = await G.ui.busy(s === 11 ? 4200 : 2600, P.cs);
  if (D !== q) return void G.me.play('idle');
  if (s === 11 && !SPD.sim) await G.fade(zpet);
  G.me.play('idle');
  if (!dohral) return;
  // jedna směna za den: druhý klik ji nezapočítá znovu
  if (!dnesM('prace' + s)) return;
  S.nrg = clamp(S.nrg - P.nrg, 0, 100);
  G.pass(P.h * 60, { rest: false });
  // kdo směnu nepřežil, ten ji neodpracoval
  if (G.poSmrti()) return;
  stat('praceMetro');
  povestDole(G, 2);
  dejPet(G, P.pet);
  G.xp(30 + S.lvl * 3);
  const r = rng(hash('prace' + s + dayN()));
  void oknoM(
    G,
    'prace',
    P.ic,
    r.pick(P.t),
    [{ cs: 'Vzít si mzdu', ic: 'coin', p: 100, hned: 1, vp: '+' + petCs(P.pet), ok: { t: '' } } as Vol],
    STANICE_M[s].kdo ? kdoTu(s) : undefined
  );
}
const plan = async (q: Dole) => {
  const kam = await planMetra(q.G.ui as any, q.s);
  if (kam != null && D === q) await jizda(q.G, kam);
};
const trh = (q: Dole) => trhMetra(q.G.ui as any, q.G);

// ═════════ napojení na hru ═════════
/** Znovu postaví obraz stanice, když se v ní něco navždy změnilo. */
function prestav(q: Dole) {
  const { G, F } = q,
    me = G.me;
  G.enterFloor(F.b.id, 0, F.f, 'zpet', { x: me.x, z: me.z, r: me.ry });
}
/** Na stanici něco přibylo: chvíle tmy a je to tam. */
async function promen(q: Dole, zvuk = 'light_on') {
  const { G } = q;
  G.lock = true;
  await G.fade(() => {
    G.lock = false;
    if (D === q) prestav(q);
    audio.sfx(zvuk as any, { vol: 0.4, rate: 0.85 });
  }, 260);
  G.save();
}
/** Stojí na Volokolamské něco, čím se dá odjet? Po rozsvícení vždycky, potmě jen drezína, kterou sem hráč dojel nebo přivolal. */
export const stojiVolok = () => bylM('volok') || bylM('drez10');
/** Potmě u prázdné koleje: na telefon ve sloupu z tunelu přijede drezína. */
function privolej(q: Dole) {
  if (q.G.lock) return;
  stalo('drez10');
  audio.sfx('motor', { vol: 0.35, rate: 0.7 });
  q.G.pass(4);
  void promen(q, 'clank');
}
/** Hráč sešel pod zem: postaví stanici nebo tunel a lidi v něm. */
export function vstupMetro(G: Hra, F: Floor) {
  pryc();
  if (F.b.stanic == null || F.f >= 0) return;
  const { s, t } = coJeDole(F.f),
    g = new THREE.Group(),
    M = mos(),
    q: Dole = { G, F, s, t, g, cast: new Castice(g), ted: 0, lidi: [], d: {} };
  D = q;
  zkusStehovani(G);
  G.e.scene.add(g);
  // co na stanici stojí, to někomu patří. Pytle po padlých ne, ty jsou k prohledání
  F.lvl.boxes = F.lvl.boxes.filter(b => b.id.startsWith('pytel|'));
  if (t >= 0) {
    vstupTunelu(q);
    return meric();
  }
  const Z = STANICE_M[s],
    on = s !== 10 || bylM('volok');
  if (!SPD.sim) {
    const T = teloStanice(s, { on, vlaky: bylM('vlaky') && on, stoji: stojiVolok() });
    T.position.set(F.lvl.ox, F.y, F.lvl.oz);
    g.add(T);
    pradlo(q);
    if (s === 10 && stupenVolok() >= 2) kabatUKamen(q);
    for (const o of g.children) if (o !== T) o.position.add(new THREE.Vector3(F.lvl.ox, 0, F.lvl.oz));
  }
  if (!SPD.sim) {
    const { o, d } = stopyDaru(s, bylM);
    o.position.set(F.lvl.ox, F.y, F.lvl.oz);
    g.add(o);
    q.d.stopy = d;
  }
  oknoHrace(q);
  lide(q);
  if (s === 11 && !SPD.sim) audio.kazeta('moskva');
  // mrtvý nic neobjeví: poprvé tu bude, až sem dojde po svých
  if (!M.st[s] && !G.poSmrti()) {
    M.st[s] = dayN();
    stat('stanic');
    G.xp(90);
    if (!SPD.sim) G.ui.banner(Z.cs, Z.t);
  } else if (!SPD.sim) G.ui.ctvrt(Z.cs, 'Metro');
  meric();
}
export function pryc() {
  const q = D;
  if (!q) return;
  D = null;
  if (q.t >= 0) konecTunelu(q);
  if (q.s === 11 && !SPD.sim) audio.kazeta(null);
  q.cast.konec();
  q.g.removeFromParent();
  q.g.traverse((o: any) => {
    // co si drží zásoba (drobnosti, mozaiky), se nezahazuje
    if (o.isSprite || o.userData.drz) return;
    o.geometry?.dispose();
    o.material?.dispose?.();
  });
  mericMetro(null);
}
const zn = (k: string, p: [number, number, number], ic: string, c: string, l: string, f: (r?: boolean) => void): Mk => ({ k, p, ic, c, l, f }) as Mk;
/** Volná políčka kolem místa, od nejbližšího. */
export function kolemD(q: Dole, x: number, z: number): P2[] {
  const o: P2[] = [];
  for (let d = 0; d < 4 && !o.length; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && q.F.lvl.free(x + a, z + b)) o.push([x + a, z + b]);
  return o.length ? o : [[x, z]];
}
/** Místo na podlaze ze zápisu těla, kde třetí číslo je natočení. */
export const naZemi = (b: [number, number, number]): P2 => [b[0], b[1]];
/** Značka v podzemí. b = místo na podlaze [x, z], výška se dává zvlášť. */
export const znackaD = (q: Dole, k: string, b: P2, ic: string, l: string, f: () => void, o: { y?: number; c?: string } = {}): Mk =>
  zn(
    'mm' + k,
    [b[0], q.F.y + (o.y ?? 1.7), b[1]],
    ic,
    o.c ?? 'p l',
    l,
    r => void q.G.act(kolemD(q, Math.floor(b[0]), Math.floor(b[1])), false, f, r)
  );
/** Kam které ústí stanice vede: číslo tunelu. */
export const tunelZ = (s: number, i: number) => TUNELY.findIndex(T => (T.a === s && T.u[0] === i) || (T.b === s && T.u[1] === i));
/** Vchod do metra na ulici a schody z vestibulu: kdo už dole byl, sejde rovnou. */
function uVchodu(G: Hra, L: Mk[]): Mk[] {
  const c = cM();
  if (c == null || G.mode !== 'volno') return L;
  const s = STANICE_M.findIndex(Z => Z.c === c),
    F = G.floor;
  if (F) {
    if (F.b.stanic == null || F.f !== 0 || !F.down) return L;
    // hra sama na schody z přízemí dolů značku nedává; tady by je hráč přešel
    const [x, z] = F.down.tiles[0] || F.down.at,
      kam = F.down.at;
    return [
      ...L.filter(m => m.k !== 'dn'),
      zn(
        'mmdolu',
        [x + 0.5, F.y + 1.2, z + 0.5],
        'metro',
        'p l',
        znamSt(s) ? STANICE_M[s].cs : 'Dolů do metra',
        r => void G.act(kam, false, () => doMetra(G, false), r)
      )
    ];
  }
  const en = znamSt(s) && G.city.entries.find(e => G.city.blds[e.b].stanic != null);
  if (en && Math.hypot(en.out[0] - G.me.x, en.out[1] - G.me.z) < 14)
    L.push(
      zn(
        'mmdolu',
        [en.out[0] + 0.5, G.me.y + 3.1, en.out[1] + 0.5],
        'metro',
        'l',
        STANICE_M[s].cs,
        r => void G.act([en.out as P2], false, () => sestup(G, en.b, s), r)
      )
    );
  return L;
}
/** Značky v podzemí: obecné ustoupí, metro má svoje. */
export function znackyMetro(G: Hra, L: Mk[]): Mk[] {
  const q = D;
  if (!q || G.floor !== q.F) return uVchodu(G, L);
  // kdo stanici drží, má značku od metra; obecná by seděla přesně na ní
  const o = L.filter(m => !/^(up|dn|ven|vch|zed|set|gift|domu|ex|umm:kdo|umm:pan)/.test(m.k)),
    B = q.F.body || {},
    me = G.me,
    blizko = (b: number[] | undefined, d: number) => !!b && Math.hypot(b[0] - me.px, b[1] - me.pz) < d;
  // v tunelu má každý, s kým je řeč, svoji značku; krysy a hlídka k hovoru nejsou
  if (q.t >= 0) return [...o.filter(m => !m.k.includes('mm:')), ...znackyTunelu(q)];
  const s = q.s,
    Z = STANICE_M[s];
  for (const a of G.units)
    if (a.side === 'npc' && a.npc && a.id.startsWith('mm:') && Math.hypot(a.px - me.px, a.pz - me.pz) < 16)
      o.push(zn('m' + a.id, [a.px, a.y + 2.35, a.pz], a.id === 'mm:pan' ? 'crown' : 'talk', 'p l', a.npc.name, () => void mluvMetro(G, a)));
  if (blizko(B.esk, 22)) {
    const kam = kamNahoru(s);
    if (kam) {
      const tady = kam === S.city;
      o.push(
        znackaD(q, 'esk', naZemi(B.esk), 'up', tady ? 'Nahoru' : `Nahoru · ${jmenoCasti(kam)}`, () => void nahoru(q), {
          y: 2.6,
          c: tady || (Z.c != null && majM(Z.c)) ? 'p l' : 'l'
        })
      );
    }
    o.push(znackaD(q, 'plan', naZemi(B.plan), 'map', 'Plán metra', () => void plan(q), { y: 2.2, c: 'l' }));
  }
  // v Depu stojí drezína na vlastních kolejích u nástupiště, jinde čeká dole na trati
  const odjezd = s === 8 && !bylM('vlaky') ? B.drezina : B.jizda;
  if (blizko(odjezd, 20))
    if (s !== 10 || stojiVolok())
      o.push(
        znackaD(
          q,
          'jizda',
          naZemi(odjezd),
          'train',
          bylM('vlaky') && (s !== 10 || bylM('volok')) ? 'Poslední metro' : 'Odjezd drezínou',
          () => void plan(q),
          { y: 1.2, c: 'l' }
        )
      );
    else if (TUNELY.some((T, t) => (T.a === s || T.b === s) && proslyT(t)))
      o.push(znackaD(q, 'jizda', naZemi(odjezd), 'telefon', 'Přivolat drezínu', () => privolej(q), { y: 1.2, c: 'l' }));
  for (let i = 0; i < 4; i++) {
    const t = tunelZ(s, i),
      b = B['x' + i];
    if (t < 0 || !blizko(b, 17)) continue;
    const T = TUNELY[t],
      kam = T.a === s ? T.b : T.a;
    o.push(
      znackaD(q, 'x' + i, naZemi(b), proslyT(t) ? 'steps' : 'dark', znamSt(kam) ? STANICE_M[kam].cs : 'Do tunelu', () => doTunelu(G, t, T.a === s), {
        y: 1.5,
        c: proslyT(t) ? 'l' : 'p l'
      })
    );
  }
  if (s === 10 && !bylM('volok')) {
    if (blizko(B.sluzba, 26)) o.push(znackaD(q, 'sv', naZemi(B.sluzba), 'svicka', 'Je tu tma', () => void tma10(q)));
    return o;
  }
  if (Z.prace && blizko(B.prace, 15) && !uzDnes('prace' + s))
    o.push(znackaD(q, 'prace', naZemi(B.prace), Z.prace.ic, Z.prace.cs, () => void prace(q), { y: 1.5 }));
  return o;
}
async function tma10(q: Dole) {
  await oknoM(
    q.G,
    'volok',
    'dark',
    'Peron bez jediné stopy. Lavičky ještě v papíře. Na zdi je tisíc oken a ani v jednom se nesvítí.',
    rozsvitVolok(q)
  );
  const pak = q.d.pak;
  q.d.pak = null;
  if (D === q) await pak?.();
}
/** Ťuknutí na člověka. Kdo má jméno, má i okno; ostatní prohodí větu. */
export function mluvMetro(G: Hra, a: Unit): boolean {
  const q = D;
  if (!q || !a.id.startsWith('mm:')) return false;
  void G.act([[a.x, a.z]], true, () => {
    a.face(G.me.x, G.me.z);
    G.me.face(a.x, a.z);
    if (a.id === 'mm:kdo') void mluvKdo(q);
    // co podepsal, to platí: podruhé se s ním nic nevyjednává
    else if (a.id === 'mm:pan' && !volnoNahoru()) void reditel(q);
    else rekni(q, a);
  });
  return true;
}
function rekni(q: Dole, a: Unit) {
  if (q.s < 0) return;
  // na Volokolamské se mluví o tom, co tam už opravdu je
  const L = STANICE_M[q.s].reci.filter((_, i) => q.s !== 10 || [1, 1, 3, 2][i] <= stupenVolok()),
    i = (q.d.rec = ((q.d.rec ?? hash('rec' + dayN() + q.s) % L.length) + 1) % L.length);
  q.G.ui.float(a.head, L[i], '#e8dcc0');
  audio.hlas(hash(a.id + q.s), { n: Math.min(9, Math.round(L[i].length / 6)) } as any);
}
/** Zvuky, podle kterých se stanice pozná i se zavřenýma očima. */
const ZVUKY: [string, number][][] = [
  [
    ['breath', 0.2],
    ['kocka', 0.25],
    ['step_floor', 0.2]
  ],
  [
    ['zvon', 0.12],
    ['paper', 0.4],
    ['harmonika', 0.14]
  ],
  [
    ['splouch', 0.4],
    ['steam', 0.25],
    ['kapky', 0.4]
  ],
  [
    ['repair', 0.4],
    ['svar', 0.3],
    ['kladivo', 0.3],
    ['clank', 0.3]
  ],
  [
    ['trade', 0.35],
    ['scale', 0.4],
    ['harmonika', 0.16]
  ],
  [
    ['kapky', 0.4],
    ['paper', 0.3],
    ['glass', 0.15]
  ],
  [
    ['potlesk', 0.2],
    ['harmonika', 0.2],
    ['kytara', 0.2]
  ],
  [
    ['razitko', 0.5],
    ['psaci', 0.4],
    ['klepani', 0.25]
  ],
  [
    ['clank', 0.35],
    ['motor', 0.14],
    ['kapky', 0.3]
  ],
  [
    ['pipnuti', 0.3],
    ['radio', 0.2],
    ['skrip', 0.2]
  ],
  [['kapky', 0.5]],
  []
];
export function tikMetro(G: Hra, dt: number) {
  const q = D;
  if (!q) return;
  if (G.floor !== q.F) return pryc();
  const bezi = G.mode === 'volno' && !G.lock;
  if (bezi) q.ted += dt;
  q.cast.tik(dt);
  if (q.t >= 0) return tikTunelu(q, dt, bezi);
  const s = q.s,
    me = G.me,
    d = q.d,
    T = performance.now() / 1000;
  for (const r of q.F.rooms) G.visRooms.add(r.id);
  for (const o of (d.pradlo || []) as THREE.Object3D[]) o.rotation.x = Math.sin(T * 1.1 + o.userData.f) * 0.07;
  if (d.stopy) tikDaru(d.stopy, T, 0);
  if (d.lampicka) {
    const hori = Math.sin(T * 1.9) + Math.sin(T * 0.7) > -0.5;
    d.lampicka.material.opacity = hori ? 0.82 + 0.12 * Math.sin(T * 13) : 0;
    d.lampa.visible = hori;
  }
  if (bezi) {
    if ((d.zv = (d.zv ?? 2) - dt) < 0) {
      d.zv = R.f(3.5, 9);
      const L: [string, number][] = s === 10 && stupenVolok() > 2 ? [...ZVUKY[10], ['deti', 0.3], ['deti', 0.2]] : ZVUKY[s];
      if (L.length) {
        const [k, v] = R.pick(L);
        audio.sfx(k as any, { vol: v * R.f(0.4, 0.8), pan: R.f(-0.7, 0.7), rate: R.f(0.9, 1.1), tlum: 0.2 });
      }
    }
    // kdo jde kolem, zaslechne kus cizí řeči
    if ((d.rc = (d.rc ?? 2.5) - dt) < 0 && !G.ui.cur) {
      const a = q.lidi.filter(x => x.st !== 'mrtvy' && Math.hypot(x.px - me.px, x.pz - me.pz) < 5.5)[0];
      d.rc = a ? R.f(7, 13) : 0.8;
      if (a) rekni(q, a);
    }
    if (d.boj && !G.units.some(x => x.id === 'mm:pan' && x.st !== 'mrtvy')) {
      d.boj = false;
      reditelKonec(q, false);
    }
  }
  if (SPD.sim) return;
  // kouř z komínů a pára z bazénů
  if ((d.kour = (d.kour ?? 0) - dt) < 0) {
    d.kour = 0.55;
    const ox = q.F.lvl.ox,
      oz = q.F.lvl.oz,
      y = q.F.y;
    if (s !== 10 || bylM('volok'))
      for (const [x, h, z] of kominy(s)) q.cast.dej(ox + x, y + h, oz + z, { v: [0.12, 0.7, 0], s: [0.3, 1.5], a: 0.28, d: 3, c: 0x8f8a84 });
    if (s === 2)
      for (let i = 0; i < 3; i++)
        q.cast.dej(ox + R.f(8, 50), y - 0.2, oz + R.f(15.4, 17.4), { v: [0.1, 0.45, 0], s: [0.7, 2.6], a: 0.22, d: 3.2, c: 0xdfe8e8 });
    if (s === 3 && Math.random() < 0.35) {
      d.jiskry = 8;
      audio.sfx('svar', { vol: 0.12, pan: clamp((ox + 30 - me.px) / 20, -0.7, 0.7) });
    }
  }
  if ((d.jiskry || 0) > 0) {
    d.jiskry--;
    q.cast.dej(q.F.lvl.ox + 24, q.F.y - 0.2, q.F.lvl.oz + 16.4, {
      v: [R.f(-1.6, 1.6), R.f(0.6, 2.4), R.f(-0.8, 0.8)],
      s: [0.25, 0.05],
      a: 1,
      d: 0.45,
      c: 0x9fd0ff,
      svit: true
    });
  }
}
/** Pod zemí v Moskvě je teplo a lampy: jiná tma než ve sklepě. V tunelu je ta nejčernější. */
export function naladaMetra(M: Mood): Mood {
  const q = D;
  if (!q) return M;
  if (q.t >= 0) return q.d.nalada ? q.d.nalada(M) : { ...M, hemI: M.hemI * 0.42, sunI: M.sunI * 0.3, hazeA: 0.3, haze: 0x030405, vig: 1, sat: 0.8 };
  const sv = STANICE_M[q.s].svetlo,
    tma = q.s === 10 && !bylM('volok');
  if (tma) return { ...M, hemI: M.hemI * 0.6, sunI: M.sunI * 0.4, vig: 1 };
  // u pár svíček je pořád spíš šero než světlo
  const k = q.s !== 10 || lustryVolok() ? 1 : stupenVolok() > 1 ? 0.62 : 0.5;
  return {
    ...M,
    sky: sv,
    gnd: 0x5a4632,
    hemI: 2.3 * k,
    sun: sv,
    sunI: 0.95 * k,
    haze: 0x0c0806,
    hazeA: 0.26,
    bg: 0x060403,
    vig: 0.62,
    sat: 1.04,
    cold: 0,
    warm: 0.16,
    expo: 1.18
  };
}
/** V podzemí se nemrzne: teplo jde od lidí a od kamen. */
export const teploDole = () => !!D && D.s >= 0;
/** Jak se jmenuje místo, kde hráč v podzemí stojí. */
export const mistoDole = (): string => (D ? (D.s >= 0 ? STANICE_M[D.s].cs : 'Tunel') : '');
/** Mapa pod zemí je plán metra. */
export function mapaDole(G: Hra): boolean {
  const q = D;
  if (!q) return false;
  if (q.s >= 0) void plan(q);
  else G.ui.toast('V tunelu je jen dopředu a zpátky', 'map', 0);
  return true;
}
