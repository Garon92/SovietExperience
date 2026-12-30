// Cizí lidé ve vlastním vlaku. Kdo si zaplatil cestu, ten je vidět: v noci leží na palandě pod dekou, ve dne podřimuje
// nebo sedí, pod lůžkem má kufr a na háčku mokrý kabát. Ulička zůstává volná a v cíli zase vystoupí.
// Nejsou to postavy ze hry: nebojují, neobchodují a hráči v ničem nepřekážejí.
import * as THREE from 'three';
import type { Hra } from './base';
import { S, type Clovek } from '../core/state';
import { hash, R, rng, type Rng } from '../core/rng';
import { VAGONY } from '../data/vagony';
import { REKNE } from '../data/spolucestujici';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import { boty, deka, kabat, zavazadlo } from '../world/spolucestujici3d';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { audio } from '../audio/audio';
import { LUZKA, SEDADLA, spiSe, vstan, zacni } from './cinnost';
import type { Spoluhrac } from './karty';
import { novyClovek, veta } from './lide';
import { podoba } from './podoba';
import { jedeVlak, naVlaku, vlakJa } from './souprava';
import { Unit } from './units';

interface Misto {
  k: string;
  x: number;
  z: number;
  ry: number;
  room: number;
  /** 1 = horní palanda */ patro: number;
}
interface Pasazer {
  u: Unit;
  m: Misto;
  veci: THREE.Mesh[];
  deka?: THREE.Mesh;
  f: boolean;
  /** kým je, když si s ním hráč sedne ke kartám */ c?: Clovek;
  /** portrét */ por: number;
  rekl: boolean;
  /** kolik sekund ještě počká, než vystoupí; −1 = ještě jede */ jde: number;
}
let L: Pasazer[] = [],
  klic = '',
  patro: Floor | null = null,
  T = 0,
  chrap = 4;
/** Kolik cizích lidí ve vlaku právě je a kam jedou. Na mezizastávce na svůj cíl čekají ve voze. */
export function kdoJede(): { n: number; kam: string } | null {
  const a = vlakJa();
  if (!a || !naVlaku()) return null;
  const j = jedeVlak(),
    c = j ? j.cest || j.puv?.cest : a.dal?.cest;
  return c?.[0] ? { n: c[0], kam: (j ? (j.cest ? j.kam : j.puv!.kam) : a.dal!.kam) || '' } : null;
}
const bod = (p: { x: number; z: number; ry: number }, x: number, z: number): P2 => [
  p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * z,
  p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * z
];
const DVE = ['palanda', 'palanda_voj'];
/** Kde může cizí člověk být: napřed horní palandy, pak spodní, pak židle. Jen ve vozech, za které se platí. */
function mista(F: Floor): { luzka: Misto[]; sedadla: Misto[] } {
  const vozy = new Set(F.rooms.filter(q => VAGONY.find(v => v.r === (q.type as string))?.d.cest).map(q => q.id)),
    // najíst se a koukat z okna chodí do jídelního vozu
    jidelna = new Set(F.rooms.filter(q => (q.type as string) === 'w_jidelna').map(q => q.id)),
    V = F.puts.filter(p => vozy.has(p.room) && !p.broken),
    dej = (p: (typeof V)[0], n: number): Misto => ({ k: p.k as string, x: p.x, z: p.z, ry: p.ry, room: p.room, patro: n }),
    B = V.filter(p => LUZKA[p.k as string]),
    salon = (p: { room: number }) => (F.rooms[p.room].type as string) === 'w_salon',
    // služební vůz je hráčův: na jeho palandu si nahoře lehne až ten, na koho jinde nezbylo
    svuj = (p: Misto) => +((F.rooms[p.room].type as string) === 'w_sluzba');
  return {
    luzka: [
      ...B.filter(p => DVE.includes(p.k as string))
        .map(p => dej(p, 1))
        .sort((a, b) => svuj(a) - svuj(b)),
      ...B.map(p => dej(p, 0)).sort((a, b) => svuj(a) - svuj(b))
    ],
    // u stolu zůstane místo i pro hráčovu partu
    sedadla: F.puts
      .filter(p => !p.broken && ['zidle', 'kreslo'].includes(p.k as string) && (vozy.has(p.room) || jidelna.has(p.room)))
      .filter((p, i) => vozy.has(p.room) || i % 2 === 0)
      // v salonu si první sedne ke karetnímu stolku a druhé křeslo u něj nechá volné
      .filter((p, _, V) => !salon(p) || p === V.find(q => q.room === p.room))
      .sort((a, b) => +salon(b) - +salon(a))
      .map(p => dej(p, 0))
  };
}
let latka: THREE.Material | undefined;
const kus = (F: Floor, kresli: (g: GB) => void, x: number, y: number, z: number, ry: number) => {
  const g = new GB(7);
  kresli(g);
  const m = new THREE.Mesh(g.build(), (latka ||= wmat({ grunge: 0.7, double: true })));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  F.root.add(m);
  return m;
};
const pryc = (p: Pasazer, vse = true) => {
  for (const m of [...p.veci, ...(p.deka ? [p.deka] : [])]) {
    m.removeFromParent();
    m.geometry.dispose();
  }
  p.veci = [];
  p.deka = undefined;
  if (!vse) return;
  p.u.a.root.removeFromParent();
  p.u.dispose();
};
export function zrusPasazery() {
  for (const p of L) pryc(p);
  L = [];
  klic = '';
  patro = null;
}
/** Uloží jednoho člověka na jeho místo i s tím, co si přinesl. */
function usad(G: Hra, F: Floor, m: Misto, i: number, r: Rng, lezi: boolean): Pasazer {
  const n = r.int(0, 57),
    look = { ...podoba('l' + n, r.int(1, 1e6), G.c.kraj), hand: undefined, nese: undefined, pack: false } as ReturnType<typeof podoba>,
    u = new Unit('cest' + i, look, Math.floor(m.x), Math.floor(m.z), F.y, 'npc'),
    l = LUZKA[m.k],
    veci: THREE.Mesh[] = [];
  let dk: THREE.Mesh | undefined;
  G.e.scene.add(u.a.root);
  if (lezi && l) {
    const // čím je lůžko otočené: hlava míří tam, kde má polštář
      ry = l.x ? m.ry - (l.x * Math.PI) / 2 : m.ry + (l.z! < 0 ? 0 : Math.PI),
      [x, z] = bod(m, 0, m.k === 'palanda' ? -0.05 : 0),
      y = l.y + (m.patro ? (m.k === 'palanda' ? 0.78 : 0.8) : 0),
      // osa x lůžka v kresbě = od hlavy k nohám
      os = ry - Math.PI / 2;
    zacni(u, 'spi', ry, x, z, y);
    dk = kus(F, g => deka(g, r), x, F.y + y - 0.05, z, os);
    if (DVE.includes(m.k)) {
      const napric = m.k === 'palanda',
        [kx, kz] = napric ? bod(m, m.patro ? 0.16 : -0.24, 0.2) : bod(m, 0.08, m.patro ? 0.28 : 0.05),
        // kabát visí na konci lůžka, u spodního stojí jen boty
        [hx, hz] = m.patro ? (napric ? bod(m, 0.96, 0.12) : bod(m, 0.47, 0.4)) : napric ? bod(m, 0.2, 0.55) : bod(m, 0.52, 0.5);
      veci.push(kus(F, g => zavazadlo(g, r), kx, F.y, kz, m.ry + (napric ? 0 : Math.PI / 2) + r.f(-0.12, 0.12)));
      veci.push(
        m.patro ? kus(F, g => kabat(g, r), hx, F.y + 1.66, hz, m.ry + Math.PI / 2) : kus(F, boty, hx, F.y, hz, m.ry + (napric ? 0 : Math.PI / 2))
      );
    } else {
      const [bx, bz] = bod(m, 0.5, 0.42);
      veci.push(kus(F, boty, bx, F.y, bz, m.ry));
    }
  } else {
    const [x, z] = bod(m, 0, 0.05),
      [kx, kz] = bod(m, 0.36, -0.05);
    zacni(u, 'sit', m.ry, x, z);
    veci.push(kus(F, g => zavazadlo(g, r), kx, F.y, kz, m.ry + Math.PI / 2));
  }
  return { u, m, veci, deka: dk, f: !!look.female, por: n, rekl: false, jde: -1 };
}
function postav(G: Hra, F: Floor, n: number, seme: string) {
  const { luzka, sedadla } = mista(F),
    noc = spiSe(),
    r = rng(hash(seme)),
    // hráč s partou potřebuje spodní lůžka: o ně se cizí dělí jen se zbytkem
    parta = 1 + S.parta.length,
    dole = luzka.filter(m => !m.patro).length,
    volna = luzka.slice(0, Math.max(luzka.length - dole, luzka.length - parta));
  L = [];
  for (let i = 0; i < n; i++) {
    const q = rng(hash(seme + '/' + i)),
      // v noci sedí jen ten, na koho lůžko nezbylo
      sedi = !volna[i] || (!noc && q.ch(0.45)) ? sedadla.shift() : undefined,
      m = sedi || volna[i];
    if (!m) continue;
    L.push(usad(G, F, m, i, q, !sedi));
  }
  chrap = r.f(3, 8);
}
/** Má tohle místo už někdo cizí? Parta si lehne a sedne jinam. */
export const cizi = (p: { x: number; z: number }, patro = 0) =>
  L.some(q => q.jde < 0 && q.m.patro === patro && Math.hypot(q.m.x - p.x, q.m.z - p.z) < 0.7);
/** Kdo z cestujících sedí v salonu nebo v jídelním voze a je vzhůru: ke kartám si s hráčem sedne, když je hráč u nich. */
export function hraciCestujici(G: Hra): Spoluhrac[] {
  const F = G.floor;
  if (!F || !naVlaku() || !L.length || !G.me) return [];
  const R0 = F.room(G.me.x, G.me.z)?.id;
  return L.filter(p => p.jde === -1 && p.u.cin === 'sit' && p.m.room === R0)
    .slice(0, 2)
    .map(p => {
      const id = 'cest' + (hash(klic + p.m.x + p.m.z) % 1e6);
      p.c ||= novyClovek(id, rng(hash(id)), G.c.kraj, { tvar: p.por });
      return { id, jm: p.c.name.split(' ')[0], por: p.c.por, f: p.c.f, c: p.c, cizi: true };
    });
}
/** Kolik jich je právě vidět nebo by vidět bylo: pro zkoušku. */
export const pasazeri = () => L;
/** Vlak dojel: seberou se a jeden po druhém vystoupí. */
function vystup(G: Hra) {
  L.forEach((p, i) => {
    if (p.jde < 0) p.jde = 1.2 + i * 1.1;
  });
  if (L.length && !L.some(p => G.visRooms.has(p.m.room))) zrusPasazery();
}
function odejdi(G: Hra, F: Floor, p: Pasazer) {
  vstan(p.u);
  pryc(p, false);
  const [a, b] = bod(p.m, 0, 1),
    od: P2 = [Math.floor(a), Math.floor(b)],
    kam = F.exit?.[0],
    c = F.lvl.in(...od) && kam ? F.lvl.path(od, kam, { near: true, shut: true, max: 4000 }) : null;
  if (!c?.length) return false;
  p.u.at(od[0], od[1], F.y);
  p.u.a.look.nese = 'kufr';
  p.u.spd = 1.5;
  p.u.goto(c);
  return true;
}
/** Každý snímek ve vlaku. */
export function tikPasazeri(G: Hra, dt: number) {
  const F = G.floor;
  if (!F || !naVlaku()) {
    if (L.length || patro) zrusPasazery();
    return;
  }
  const k = kdoJede(),
    // ve dne podřimují, v noci spí všichni; mění se to, jen když u toho hráč není
    blok = k ? [k.kam, k.n, vlakJa()!.vag?.join(), S.vlak!.a].join('|') : '',
    kl = blok && blok + '|' + (spiSe() ? 'n' : Math.floor(S.t / 360));
  if (F !== patro) {
    zrusPasazery();
    patro = F;
    klic = kl;
    if (k) postav(G, F, k.n, kl);
  } else if (kl !== klic) {
    if (!k) (vystup(G), (klic = ''));
    else if (!L.some(p => G.visRooms.has(p.m.room))) {
      zrusPasazery();
      patro = F;
      klic = kl;
      postav(G, F, k.n, kl);
    }
  }
  if (!L.length) return;
  dt = Math.min(dt, 0.1);
  T += dt;
  for (const p of [...L]) {
    const R0 = p.jde === -2 ? F.room(p.u.x, p.u.z)?.id : p.m.room;
    p.u.vis = R0 == null || G.visRooms.has(R0);
    if (p.jde > 0 && (p.jde -= dt) <= 0) {
      p.jde = -2;
      if (!odejdi(G, F, p)) {
        pryc(p);
        L.splice(L.indexOf(p), 1);
        continue;
      }
    }
    if (p.jde === -2 && !p.u.path.length) {
      pryc(p);
      L.splice(L.indexOf(p), 1);
      continue;
    }
    p.u.tick(dt);
    // dech pod dekou
    if (p.deka) p.deka.scale.y = 1 + 0.022 * Math.sin(T * 1.25 + p.m.x * 3);
    if (
      !p.rekl &&
      p.jde === -1 &&
      p.u.cin === 'sit' &&
      p.u.vis &&
      G.mode === 'volno' &&
      !G.ui.cur &&
      Math.hypot(p.u.px - G.me.px, p.u.pz - G.me.pz) < 1.9
    ) {
      p.rekl = true;
      const V = L.filter(q => q.rekl).length;
      G.ui.float(p.u.head, veta(REKNE[(hash(klic) + V * 7) % REKNE.length], p.f), '#d9cfb8');
    }
  }
  // někde nahoře někdo chrápe
  if ((chrap -= dt) < 0) {
    chrap = R.f(5, 11);
    const q = L.find((p, i) => p.u.cin === 'spi' && p.u.vis && (hash(klic) + i) % 3 === 0);
    if (q) audio.sfx('chrapani', { vol: 0.12, pan: Math.max(-0.7, Math.min(0.7, (q.u.px - G.me.px) / 9)) });
  }
}
