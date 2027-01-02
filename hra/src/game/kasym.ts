// POZOR, PROZRAZUJE: kdo zachytil hráče po přistání, čeká ve stepi na odpověď, kterou si tenkrát přál. Rozhoduje, co mu hráč řekl u čaje.
import { S, hour, clamp, dayN } from '../core/state';
import { audio } from '../audio/audio';
import { hash } from '../core/rng';
import { objednany } from './people';
import { wait, type Unit } from './units';
import { zhasniLampu, rozsvitLampu } from '../world/pridane';
import type { Game } from './game';
import type { Hra } from './base';
import type { Zn } from './uvod';

export interface KasymS {
  /** místo přistání */ m: string;
  /** co hráč u čaje udělal: ptal se, dal odznak, usnul */ o: 1 | 2 | 3;
  /** snímek už má */ k?: 1;
  /** kdy naposled dolil čaj */ caj?: number;
  /** hráč mu z kopce odpověděl světlem */ blik?: 1;
}
const KONEC: Record<KasymS['o'], string> = {
  1: 'Vezme si tužku a zakroužkuje tmu mezi světly. „Tady. Tady jsi spadl[|a].“',
  2: 'Sundá z kožichu tvůj odznak a připíchne jím snímek nad lůžko.',
  3: 'Dívá se na něj tak dlouho, až usne vsedě. Přikryješ ho a snímek necháš pod miskou.'
};
const RECI = [
  'Kůň tě poznal dřív než já.',
  'Sedni. Čaj je slaný, jak má být.',
  'Shora prý vypadáme jako nic. Dobře.',
  'Vítr se točí. Zůstaň do rána.'
];
/** Je hráč tam, kde tenkrát přistál, a ne při tom přistání? */
export const uKasyma = (c: string = S.city) => S.kasym?.m === c && !S.prolog;
/** Snímek je hotový a stařec ho ještě neviděl. */
export const cekaNaSnimek = () => !!S.kasym && !S.kasym.k && !!S.sni;
const tma = () => hour() >= 20 || hour() < 5;
/** Sedí před jurtou, ve dne i v noci u ohně. */
export function usadKasyma(G: Game) {
  const j = G.city.zac?.jurta;
  if (!uKasyma() || !j || G.street.some(u => u.id === 'zac:star')) return;
  const u = G.npc(objednany('zac:star', hash('star' + S.seed), 'Starý Kasym', { vek: 3, zena: false }), [j[0] + 2, j[1] - 1], G.street, 0);
  u.ry = u.tr = -1;
}
export function mluvKasym(G: Hra, u: Unit): boolean {
  if (!uKasyma() || u.id !== 'zac:star') return false;
  void G.act([[u.x, u.z]], true, () => {
    G.me.face(u.x, u.z);
    u.face(G.me.x, G.me.z);
    audio.sfx('click', { vol: 0.5 });
    const K = S.kasym!;
    if (cekaNaSnimek()) return void setkani(G);
    u.play('talk');
    setTimeout(() => u.st !== 'mrtvy' && u.play('idle'), 1800);
    if (K.caj === dayN()) return G.ui.float(u.head, RECI[dayN() % RECI.length], '#f4ead0', false);
    K.caj = dayN();
    S.food = clamp(S.food + CAJ.food, 0, 100);
    S.water = clamp(S.water + CAJ.water, 0, 100);
    S.warm = clamp(S.warm + CAJ.warm, 0, 100);
    G.pass(CAJ.min);
    G.ui.float(u.head, K.k ? RECI[dayN() % RECI.length] : 'Shora ještě nikdo nic neřekl. Pij.', '#f4ead0', false);
    G.ui.toast('Miska horkého čaje', 'cup', 1);
    G.ui.hud();
    G.save();
  });
  return true;
}
/** Miska čaje: jednou za den, ať už se u ní mluví o čemkoliv. */
const CAJ = { food: 14, water: 20, warm: 30, min: 20 };
function setkani(G: Hra) {
  const K = S.kasym!;
  G.spust(
    {
      s: {
        id: 'kasym',
        kde: ['ulice'],
        plati: () => uKasyma() && cekaNaSnimek(),
        ic: 'cup',
        t: K.blik ? '„Třikrát. Takhle jsem ti tenkrát odpovídal já.“' : '„Tentokrát po zemi. Minule to bylo rychlejší.“',
        o: [
          {
            cs: 'Ukázat mu snímek',
            ic: 'foto',
            p: 100,
            ok: {
              t: KONEC[K.o],
              food: 20,
              warm: 40,
              xp: 120,
              fce: () => {
                K.k = 1;
                K.caj = dayN();
              },
              po: () => G.ui.snimek('prvni')
            }
          },
          // snímek počká, ale miska je jedna za den jako každá jiná
          K.caj === dayN()
            ? { cs: 'Ještě chvíli mlčet', ic: 'cup', p: 100, ok: { t: 'Miska je prázdná. Nikam nespěchá.' } }
            : {
                cs: 'Zatím jen čaj',
                ic: 'cup',
                p: 100,
                ok: {
                  t: 'Dolévá, sotva upiješ.',
                  food: CAJ.food,
                  water: CAJ.water,
                  warm: CAJ.warm,
                  h: CAJ.min / 60,
                  fce: () => void (K.caj = dayN())
                }
              }
        ]
      },
      k: {}
    },
    'ulice',
    0,
    true
  );
}
/** Z kopce, odkud hráč tenkrát uviděl okno, se dá po tmě odpovědět stejně. Ve dne se jde rovnou na čaj. */
export function znackyKasym(G: Game): Zn[] {
  const Z = G.city.zac;
  if (!uKasyma() || !Z?.jurta || G.floor || G.mode !== 'volno' || G.lock) return [];
  const o: Zn[] = [],
    K = S.kasym!;
  if (cekaNaSnimek() && !K.blik && tma() && Z.kopec)
    o.push({
      k: 'kasblik',
      p: [Z.kopec[0] + 0.5, 1.6, Z.kopec[1] + 0.5],
      ic: 'bulb',
      c: 'p l',
      l: 'Zablikat třikrát',
      f: () => void G.act([Z.kopec!], true, () => void zablikej(G))
    });
  if (K.k)
    o.push({
      k: 'kassni',
      p: [Z.jurta[0] + 0.5, 2.2, Z.jurta[1] - 2.5],
      ic: 'foto',
      c: 'e',
      l: 'Snímek nad lůžkem',
      f: () => void G.act([Z.jurta!], true, () => G.ui.snimek('prvni'))
    });
  return o;
}
async function zablikej(G: Game) {
  const K = S.kasym!,
    j = G.city.zac!.jurta!,
    svit = S.torch;
  if (K.blik || G.lock) return;
  K.blik = 1;
  G.lock = true;
  G.me.face(j[0], j[1]);
  try {
    for (let i = 0; i < 6; i++) {
      S.torch = i % 2 === 0;
      audio.sfx('click', { vol: 0.8 });
      await wait(i % 2 ? 420 : 300);
    }
    S.torch = svit;
    await wait(900);
    // odpověď: lucerna u jurty
    document.body.classList.add('scena');
    G.scena = { x: j[0], z: j[1], ppm: G.basePpm() * 0.8, y: 0 };
    await wait(1700);
    const l = G.city.props.find(p => (p.k as string) === 'lucerna' && Math.hypot(p.x - j[0], p.z - j[1]) < 12);
    for (let i = 0; l && i < 6; i++) {
      if (i % 2) rozsvitLampu(G.city, l);
      else zhasniLampu(G.city, l);
      G.view.rechunk(l);
      G.outLamps();
      await wait(i % 2 ? 460 : 340);
    }
    audio.sfx('dal_pes', { vol: 0.5 });
    await wait(1100);
  } finally {
    S.torch = svit;
    G.scena = null;
    document.body.classList.remove('scena');
    G.lock = false;
  }
  G.save();
}
