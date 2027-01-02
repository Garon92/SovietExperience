// Kým se hráč stává: hodnosti v pěti směrech, co z nich má, a úkoly, které k nim vedou.
import { uvodTicho } from './uvod';
import type { Hra, Goal } from './base';
import { S, Smery } from '../core/state';
import { MEST_SVAZU } from '../data/cities';
import { POVIDA_SE, SMER, SMERY, SmerId, smerCile } from '../data/smery';
import { hash } from '../core/rng';
import { svitiSvaz } from './moc';
import { hl } from './hlasy';
import { misto } from '../data/mista';
import { VYSTAVISTE } from '../data/moskva';
import { trasaKm, trasy } from './trasy';
import { zapis } from './denik';
import { bonusyT } from './bonusy';

export const smery = (): Smery => (S.smery ||= { hod: {} });
/** Kolikátou z pěti hodností má; 0 = zatím žádnou. */
export const hodnost = (id: SmerId): number => S.smery?.hod[id] || 0;
/** Jak se té hodnosti říká. */
export const nazev = (id: SmerId, n = hodnost(id)): string => (n ? SMER[id].hod[Math.min(n, 5) - 1][S.zena ? 1 : 0] : '');
export const jmenoSmeru = (id: SmerId) => SMER[id].cs[S.zena ? 1 : 0];
/** Nejvyšší hodnost; při shodě ta ve směru, za kterým hráč jde. */
export function titul(): { id: SmerId; n: number; cs: string } | null {
  const L = SMERY.map(s => ({ id: s.id, n: hodnost(s.id), cs: nazev(s.id) })).filter(x => x.n);
  return L.sort((a, b) => b.n - a.n || +(b.id === S.smery?.jdu) - +(a.id === S.smery?.jdu))[0] || null;
}
export const vyhoda = (id: SmerId, n: number): string => bonusyT(SMER[id].m[n - 1]).join(', ');

/** Po splněném úkolu: nepřibyla někde hodnost? `ticho` = při založení hry se nic neslaví. */
export function zkusHodnosti(G: Hra, ticho = false, zvon = () => {}) {
  const Q = smery();
  for (const s of SMERY) {
    const n = s.hod.filter(h => S.goals[h[2]]).length,
      bylo = Q.hod[s.id] || 0;
    if (n <= bylo) continue;
    Q.hod[s.id] = n;
    const D = hl().dary;
    if (n === 5 && !D.some(d => d.id === 's:' + s.id)) D.push({ id: 's:' + s.id });
    if (ticho) continue;
    zapis(s.ic, 'Hodnost: ' + nazev(s.id, n));
    // první večer se neslaví nic
    if (uvodTicho()) continue;
    // úkol a hodnost přijdou naráz; hodnost počká, až se dočte
    setTimeout(() => {
      if (S.smery !== Q) return;
      zvon();
      G.ui.banner(nazev(s.id, n), 'Natrvalo: ' + vyhoda(s.id, n));
      G.ui.hud();
    }, 1900);
  }
}
/** Věc, která po páté hodnosti stojí doma. */
export const darSmeru = (id: string): [string, string] | null => (id.startsWith('s:') ? SMER[id.slice(2) as SmerId]?.dar || null : null);

/** Hráč si vybral směr, nebo si to rozmyslel. */
export function jdiSmerem(id: SmerId) {
  const Q = smery();
  Q.jdu = Q.jdu === id ? undefined : id;
}
/** Co řekne ten, kdo už o hráči slyšel. Pokaždé ne, jen občas a podle toho, čím je hráč známý. */
export function povidaSe(id: string): string {
  const t = titul();
  if (!t || t.n < 2 || hash(id + Math.floor(S.t / 1440)) % 100 > 8 + t.n * 5) return '';
  const L = POVIDA_SE[t.id];
  return L[hash(id + t.id) % L.length];
}

/** Úkoly, které do směrů patří navíc: [po kterém úkolu přijdou na řadu, úkol]. */
export function ukolySmeru(): [string, Goal][] {
  const st = (k: string) => () => S.stats[k] || 0,
    majaku = () => Object.keys(S.mos?.maj || {}).length,
    vydelano = () => (S.stats.prodano || 0) + Math.max(0, S.stats.trasyRub || 0);
  return [
    ['prodej', { id: 'zakazka', cs: 'Splň zakázku', ic: 'papir', n: 1, have: st('zakazky'), xp: 120, h: 'na tržišti, záložka Zakázky' }],
    [
      'cesta',
      {
        id: 'auto',
        cs: 'Sežeň si, čím jezdit',
        ic: 'truck',
        n: 1,
        have: () => (S.auta || []).filter(a => !(a as any).vrak).length,
        xp: 160,
        h: 'vraky na ulici jdou opravit'
      }
    ],
    [
      'auto',
      {
        id: 'trasa',
        cs: 'Pusť stálou trasu',
        ic: 'kam',
        n: 1,
        have: st('tras'),
        xp: 240,
        h: 'na mapě Svazu klikni na město a vyber Trasa. Počítá se, až auto poprvé dojede'
      }
    ],
    [
      'trasa',
      { id: 'vydelek', cs: 'Vydělej 25 000 ₽', ic: 'coin', n: 25000, have: vydelano, xp: 600, h: 'počítá se prodej i to, co vydělají trasy' }
    ],
    ['vydelek', { id: 'trasy5', cs: 'Měj pět tras najednou', ic: 'kam', n: 5, have: () => trasy().length, xp: 900 }],
    [
      'trasy5',
      { id: 'dalka', cs: 'Trasa delší než 2 000 km', ic: 'map', n: 2000, have: () => Math.round(Math.max(0, ...trasy().map(trasaKm))), xp: 1400 }
    ],
    ['dalka', { id: 'milion', cs: 'Vydělej milion', ic: 'coin', n: 1e6, have: vydelano, xp: 9000, h: 'počítá se prodej i to, co vydělají trasy' }],
    ['hlasem', { id: 'hlasy5', cs: 'Dojdi za pěti hlasy', ic: 'radio', n: 5, have: st('hlasu'), xp: 260 }],
    ['kraj', { id: 'hlasy25', cs: 'Dojdi za 25 hlasy', ic: 'radio', n: 25, have: st('hlasu'), xp: 1500 }],
    [
      'mesta3',
      {
        id: 'vysilac',
        cs: 'Rozezni ztichlý vysílač',
        ic: 'antena',
        n: 1,
        have: () => S.hl?.pre.length || 0,
        xp: 700,
        h: 'v rádiu je to stanice, ze které zbyl jen šum'
      }
    ],
    // Moskva: ukážou se, jen když tam hráč sám míří nebo už tam byl
    [
      'hlasem',
      {
        id: 'm_dojed',
        cs: 'Dojeď do Moskvy',
        ic: 'train',
        n: 1,
        have: () => (S.mos?.byl.prijezd ? 1 : 0),
        xp: 220,
        h: 'klikni na ni na mapě Svazu a vyber, čím pojedeš'
      }
    ],
    [
      'm_dojed',
      { id: 'm_ctvrt1', cs: 'Rozsviť jednu věž', ic: 'vysilac', n: 1, have: majaku, xp: 900, h: 'mrakodrap uprostřed čtvrti, maják je až nahoře' }
    ],
    [
      'm_ctvrt1',
      {
        id: 'm_dolu',
        cs: 'Sejdi do metra',
        ic: 'metro',
        n: 1,
        have: () => (Object.keys(S.mos?.st || {}).length ? 1 : 0),
        xp: 400,
        h: 'vestibul stojí v každé čtvrti, uvnitř vedou schody dolů'
      }
    ],
    ...(misto(VYSTAVISTE)
      ? ([
          [
            'm_dolu',
            {
              id: 'm_vysilej',
              cs: 'Promluv k Svazu z Ostankina',
              ic: 'radio',
              n: 1,
              have: () => (S.mos?.byl.ostankino ? 1 : 0),
              xp: 2200,
              h: 'na Výstavišti u televizní věže, večer vyber Vysílat'
            }
          ]
        ] as [string, Goal][])
      : []),
    [
      'm_ctvrt1',
      {
        id: 'm_ctvrt3',
        cs: 'Rozsviť tři věže',
        ic: 'vysilac',
        n: 3,
        have: majaku,
        xp: 3500,
        h: 'v každé čtvrti stojí jedna, přejdeš tam z plánu města'
      }
    ],
    [
      'm_ctvrt3',
      {
        id: 'm_ctvrt7',
        cs: 'Rozsviť všech sedm věží',
        ic: 'crown',
        n: 7,
        have: majaku,
        xp: 14000,
        h: 'v každé čtvrti stojí jedna, přejdeš tam z plánu města'
      }
    ],
    ['svaz', { id: 'mest343', cs: `Rozsviť všech ${MEST_SVAZU} měst`, ic: 'star', n: MEST_SVAZU, have: svitiSvaz, xp: 90000 }]
  ];
}
/** Seřadí úkoly podle toho, za čím hráč jde. Moskva se sama nikdy nevnucuje. */
export function podleSmeru(L: Goal[], pozdeji: (id: string) => boolean): Goal[] {
  const jdu = S.smery?.jdu;
  L = L.filter(g => smerCile[g.id] !== 'mosk' || jdu === 'mosk' || S.goals.m_dojed);
  const bylo = new Set<string>(),
    // z každého směru nejbližší krok, ať je z čeho vybírat
    prvni = L.filter(g => !pozdeji(g.id) && !bylo.has(smerCile[g.id]) && bylo.add(smerCile[g.id])),
    R = [...prvni, ...L.filter(g => !prvni.includes(g))];
  if (!jdu) return R;
  // tři kroky vlastní cesty, vedle nich po jednom z ostatních, a teprve pak zbytek
  const muj = L.filter(g => smerCile[g.id] === jdu),
    jine = prvni.filter(g => smerCile[g.id] !== jdu),
    napred = [...muj.slice(0, 3), ...jine];
  return [...napred, ...muj.slice(3), ...R.filter(g => !muj.includes(g) && !jine.includes(g))];
}
