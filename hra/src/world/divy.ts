// POZOR, PROZRAZUJE: co v kterém městě ještě svítí. Každé město má jednu věc, za kterou se dá ve tmě jít: vidět ji je z dálky
// a řekne o něm víc než cedule. Skládá se jen z věcí, které hra už má; svítí i bez proudu, protože se o ni někdo stará.
import type { Stavitel } from './stavitel';
import { Rng, rng, hash } from '../core/rng';
import { hlubina } from './pridane';

const PI = Math.PI;
/** Světla navíc: co věci samy nevysvítí dost. */
const ZARE: Record<string, [number, number, number, number]> = {
  // barva, síla, dosah, blikání
  '#tv': [0x8fc7ff, 58, 15, 0.5],
  '#teplo': [0xffb35a, 34, 12, 0.12]
};
/** Postaví věc k rohu kompozice; jméno s křížkem je jen světlo. */
type Dej = (k: string, x: number, z: number, ry?: number, on?: boolean) => void;
export interface Div {
  /** jak se to jmenuje, až to hráč najde */ cs: string;
  ic: string;
  w: number;
  h: number;
  /** nejmenší město (počet domů), do kterého se to vejde */ od?: number;
  /** patří k vodě: stojí hned u břehu, a kde to nejde, svítí tam něco jiného */ breh?: 1;
  /** jen kde to dává smysl */ kde?: (o: { kraj: string; tags: string[]; id?: string }) => boolean;
  /** nezáleží, odkud se na něj přijde: když se nevejde na šířku, stojí na výšku */ otoc?: 1;
  f: (d: Dej, r: Rng) => void;
}
const TEPLO = ['jih', 'kavkaz', 'asie', 'kazach', 'ukraj', 'povolzi'],
  MRAZ = ['sever', 'jakut', 'vsibir', 'zsibir', 'dalny', 'ural'];
/** Přístavy v těchhle krajích, které leží na řece. */
const NA_RECE = new Set(['pinsk', 'kotlas', 'jakutsk', 'lensk', 'blagovescensk', 'chabarovsk', 'komsomolsk-na-amure']);
export const DIVY: Record<string, Div> = {
  cekarna: {
    cs: 'Poslední autobus',
    ic: 'bus',
    w: 11,
    h: 8,
    f: (d, r) => {
      d('zastavka', 5, 2);
      d('lampa_ulice', 9.5, 2.5, 0, true);
      for (let i = 0; i < 7; i++) d(i % 3 ? 'kufr' : 'kufry', 1.5 + i * 1.25, 4.6 + (i % 2) * 0.9, r.f(-0.3, 0.3));
      d('lucerna', 1, 3, 0, true);
    }
  },
  knihovna: {
    cs: 'Knihovna pod nebem',
    ic: 'book',
    w: 12,
    h: 10,
    f: d => {
      for (const x of [2.5, 6, 9.5]) d('regal_knihy', x, 1.5);
      for (const z of [4.5, 7.5]) (d('regal_knihy', 1, z, PI / 2), d('regal_knihy', 11, z, -PI / 2));
      d('kober_zem', 6, 5.5);
      d('stul_dlouhy', 6, 5.5);
      d('kreslo', 4, 7.6, PI);
      d('kreslo', 8, 7.6, PI);
      d('lampa', 3.4, 3.4, 0, true);
      d('lampa', 8.6, 3.4, 0, true);
      d('svicky', 6, 3.4, 0, true);
      d('#teplo', 6, 4.5);
    }
  },
  televize: {
    cs: 'Čtrnáct televizorů',
    ic: 'tv',
    w: 11,
    h: 9,
    f: d => {
      for (let i = 0; i < 9; i++) d('televize', 1 + i * 1.1, 1.4 + Math.abs(i - 4) * 0.22, 0, i !== 6);
      for (let i = 0; i < 5; i++) d('televize', 3.2 + i * 1.1, 0.4, 0, i !== 1);
      d('pohovka', 4, 6.5, PI);
      d('kreslo', 7, 6.5, PI);
      d('kober_zem', 5.5, 5);
      d('generator', 10, 5);
      d('#tv', 3, 3);
      d('#tv', 8, 3);
    }
  },
  piano: {
    cs: 'Křídlo ve sněhu',
    ic: 'note',
    w: 9,
    h: 8,
    f: d => {
      d('piano', 4.5, 2.5);
      d('kober_zem', 4.5, 4);
      d('zidle', 4.5, 4, PI);
      d('svicny', 2.5, 2.4, 0, true);
      d('svicny', 6.8, 2.4, 0, true);
      for (const [x, z] of [
        [1.5, 6.5],
        [3.5, 7],
        [5.5, 7],
        [7.5, 6.5]
      ])
        d('zidle', x, z, PI);
      d('lucerna', 8, 5, 0, true);
      d('#teplo', 4.5, 4);
    }
  },
  lod: {
    cs: 'Loď bez moře',
    ic: 'lod',
    w: 21,
    h: 11,
    od: 8,
    otoc: 1,
    kde: o => !o.tags.includes('pristav'),
    f: d => {
      d('vrak_lode', 10.5, 4, 0, true);
      d('kotva', 3, 8.5, 0.4);
      d('lucerna', 6, 8.5, 0, true);
      d('lucerna', 15, 8.5, 0, true);
      d('barel', 10, 9, 0, true);
      d('lavicka', 12, 9.4, PI);
    }
  },
  letoun: {
    cs: 'Let, který nedoletěl',
    ic: 'letadlo',
    w: 26,
    h: 17,
    od: 14,
    otoc: 1,
    f: (d, r) => {
      d('letoun', 13, 7.5, 0, true);
      for (let i = 0; i < 6; i++) d(i % 2 ? 'kufr' : 'kufry', 6 + i * 2.4, 14.5 + r.f(-0.5, 1), r.f(-0.4, 0.4));
      d('barel', 21, 15, 0, true);
    }
  },
  kolo: {
    cs: 'Ruské kolo',
    ic: 'tocit',
    w: 16,
    h: 10,
    f: d => {
      d('ruske_kolo', 7, 3, 0, true);
      d('kolotoc', 13.5, 3);
      d('kolotoc', 3, 7.5);
      d('lavicka', 7, 7.5, PI);
      d('kvas', 11, 7.5);
      d('girlanda', 7, 6, 0, true);
    }
  },
  kino: {
    cs: 'Kino hraje dál',
    ic: 'eye',
    w: 13,
    h: 13,
    f: d => {
      d('letni_kino', 6.5, 1.5, 0, true);
      for (let z = 0; z < 3; z++) for (const x of [3, 6.5, 10]) d('lavicka', x, 6 + z * 2.2, PI);
      d('promitacka', 6.5, 12, PI, true);
    }
  },
  zvon: {
    cs: 'Zvonice',
    ic: 'bell',
    w: 10,
    h: 9,
    f: d => {
      d('zvonice', 5, 3.5, 0, true);
      for (const x of [2, 3.5, 6.5, 8]) d('svicky', x, 7, 0, true);
      d('lucerna', 1, 5, 0, true);
    }
  },
  sklenik: {
    cs: 'Rozsvícený skleník',
    ic: 'plant',
    w: 13,
    h: 9,
    f: d => {
      d('sklenik', 3.5, 2.5, 0, true);
      d('sklenik', 9.5, 2.5, 0, true);
      d('zelnik', 3.5, 6.5);
      d('zelnik', 8.5, 6.5);
      d('strasak', 11.5, 6.5);
      d('sudy_voda', 6.5, 5);
      d('lucerna', 6.2, 7.6, 0, true);
    }
  },
  sachy: {
    cs: 'Šachový klub',
    ic: 'sachy',
    w: 12,
    h: 9,
    f: d => {
      for (const x of [2.5, 6, 9.5]) d('sachy', x, 3);
      d('stul_pingpong', 3, 6.6);
      d('lavicka', 7.5, 6.4, PI);
      d('lampa_ulice', 6, 1, 0, true);
      d('barel', 10.5, 6.5, 0, true);
    }
  },
  tramvaj: {
    cs: 'Dům z tramvaje',
    ic: 'train',
    w: 16,
    h: 9,
    f: d => {
      d('tramvaj', 8, 2, 0, true);
      d('girlanda', 5, 4.2, 0, true);
      d('girlanda', 11, 4.2, 0, true);
      d('drevnik', 2.5, 5.5);
      d('barel', 7, 6, 0, true);
      d('kreslo', 5.5, 6.6, PI);
      d('kreslo', 8.6, 6.6, PI);
      d('psi_bouda', 13, 6);
      d('zelnik', 12, 8);
    }
  },
  antenky: {
    cs: 'Naslouchači',
    ic: 'antena',
    w: 13,
    h: 11,
    f: d => {
      d('antena_talir', 5, 3.5, 0, true);
      d('antenky', 10.5, 2.5, 0, true);
      d('antenky', 10.5, 7, 0, true);
      d('vysilacka', 4, 8, PI, true);
      d('radiotocka', 6, 8);
      d('zidle', 4, 9.4, 0);
      d('stan', 7.8, 9);
      d('lucerna', 2, 8.4, 0, true);
    }
  },
  hodiny: {
    cs: 'Hodiny, které jdou',
    ic: 'hodiny',
    w: 10,
    h: 10,
    f: d => {
      d('kasna', 5, 5);
      d('hodiny_ulice', 5, 2, 0, true);
      d('lavicka', 2, 5, PI / 2);
      d('lavicka', 8, 5, -PI / 2);
      d('lavicka', 5, 8, PI);
      d('lampa_ulice', 1.5, 1.5, 0, true);
      d('lampa_ulice', 8.5, 1.5, 0, true);
    }
  },
  zed: {
    cs: 'Zeď hledaných',
    ic: 'papir',
    w: 14,
    h: 7,
    f: (d, r) => {
      d('zed_hledani', 7, 1.2);
      for (let i = 0; i < 11; i++) d('svicky', 1.2 + i * 1.15 + r.f(-0.2, 0.2), 3 + r.f(0, 1.4), 0, true);
      d('lavicka', 7, 6, PI);
    }
  },
  bazen: {
    cs: 'Léto pod sněhem',
    ic: 'sun',
    w: 13,
    h: 10,
    f: d => {
      d('bazen', 6, 4);
      d('palma_venku', 2, 2);
      d('palma_venku', 10.5, 2);
      d('lehatko_jurta', 2, 5, PI / 2);
      d('lehatko_jurta', 2, 7, PI / 2);
      d('stanek_melouny', 9.5, 6.5, 0, true);
      d('girlanda', 6, 1, 0, true);
      d('reflektor', 6, 8, PI, true);
    }
  },
  vrtulnik: {
    cs: 'Vrtulník na hřišti',
    ic: 'vrtule',
    w: 18,
    h: 10,
    od: 8,
    f: d => {
      d('vrtulnik', 8, 3);
      d('branka', 15.5, 4, -PI / 2);
      d('reflektor', 3, 7.5, PI, true);
      d('stan', 9, 7.6);
      d('barel', 12, 7.4, 0, true);
    }
  },
  ohne: {
    cs: 'Ulice ohňů',
    ic: 'fire',
    w: 17,
    h: 7,
    kde: o => !TEPLO.includes(o.kraj),
    f: d => {
      for (let i = 0; i < 5; i++) {
        d('barel', 1.8 + i * 3.3, 3, 0, true);
        d('lavicka', 1.8 + i * 3.3, 1.2);
        if (i % 2) d('kufr', 3.3 + i * 3.3, 4.8);
      }
      d('drevnik', 8, 5.8);
    }
  },
  automaty: {
    cs: 'Limonáda pro nikoho',
    ic: 'cup',
    w: 13,
    h: 6,
    f: d => {
      for (let i = 0; i < 5; i++) d('automat_voda', 1.8 + i * 2.3, 1.4, 0, i !== 3);
      d('lavicka', 4, 4.4, PI);
      d('lavicka', 8.5, 4.4, PI);
      d('kvas', 11.2, 4.2);
    }
  },
  telefony: {
    cs: 'Budky, které zvoní',
    ic: 'telefon',
    w: 12,
    h: 6,
    f: d => {
      for (let i = 0; i < 4; i++) d('telefon_boudy', 1.8 + i * 2.7, 1.5, 0, i !== 2);
      d('lavicka', 6, 4.4, PI);
      d('lampa_ulice', 10.8, 4, 0, true);
    }
  },
  jeviste: {
    cs: 'Koncert bez publika',
    ic: 'music',
    w: 15,
    h: 15,
    od: 8,
    f: d => {
      d('jeviste', 7.5, 3.5, 0, true);
      d('reflektor', 2, 8, PI, true);
      d('reflektor', 13, 8, PI, true);
      for (let z = 0; z < 3; z++) for (const x of [4, 7.5, 11]) d('sedadla', x, 10 + z * 1.7, PI);
    }
  },
  sochy: {
    cs: 'Sklad soch',
    ic: 'socha',
    w: 15,
    h: 9,
    f: d => {
      d('socha', 2.5, 2.5);
      d('socha', 6.5, 2.5, PI / 2);
      d('pomnik_delnik', 10.5, 2.5, 0, true);
      d('socha', 4.5, 6.5, PI);
      d('busta', 8, 6);
      d('busta', 9.4, 6.4);
      d('busta', 11, 6);
      d('lucerna', 7.4, 7.6, 0, true);
      d('figurina', 13.4, 5);
      d('figurina', 13.4, 6.6);
    }
  },
  herna: {
    cs: 'Kulečník pod lampou',
    ic: 'dice',
    w: 11,
    h: 9,
    f: d => {
      d('kulecnik', 5.5, 3.5);
      d('lampa_ulice', 5.5, 1.2, 0, true);
      d('bar', 2.5, 6.8, 0, true);
      d('zidle', 8, 6);
      d('zidle', 9.4, 5);
      d('lucerna', 9.5, 2.4, 0, true);
    }
  },
  busy: {
    cs: 'Autobusový tábor',
    ic: 'karavana',
    w: 15,
    h: 13,
    od: 8,
    f: d => {
      d('autobus', 7, 2);
      d('autobus', 7, 10.5);
      d('ohniste', 7, 6, 0, true);
      d('lavicka', 4.6, 6, PI / 2);
      d('lavicka', 9.4, 6, -PI / 2);
      d('girlanda', 7, 4.4, 0, true);
      d('girlanda', 7, 8, 0, true);
      d('drevnik', 13, 6, PI / 2);
    }
  },
  velryba: {
    cs: 'Kostra na břehu',
    ic: 'vlna',
    w: 14,
    h: 16,
    breh: 1,
    // k moři, ne k řece: do přístavu na Pripjati velryba nedoplave
    kde: o => o.tags.includes('pristav') && ['sever', 'dalny', 'pobalti', 'jakut'].includes(o.kraj) && !NA_RECE.has(o.id || ''),
    f: d => {
      d('zebra_velryby', 7, 7, 0, true);
      d('lucerna', 2, 13, 0, true);
      d('lucerna', 12, 13, 0, true);
    }
  },
  vetrniky: {
    cs: 'Větrníky',
    ic: 'vrtule',
    w: 15,
    h: 9,
    kde: o => ['kazach', 'jih', 'ukraj', 'pobalti', 'povolzi', 'asie'].includes(o.kraj),
    f: (d, r) => {
      for (let i = 0; i < 5; i++) d('vetrnik', 2 + i * 2.7, 2.5 + (i % 2) * 2.6, r.f(-0.2, 0.2));
      for (let i = 0; i < 4; i++) d('lucerna', 3.4 + i * 2.7, 7, 0, true);
    }
  },
  kolotoc: {
    cs: 'Hřiště po setmění',
    ic: 'houpacka',
    w: 13,
    h: 10,
    f: d => {
      d('kolotoc', 3, 3);
      d('houpacka', 7, 2);
      d('houpacka', 10.5, 2);
      d('piskoviste', 7, 6.5);
      d('raketa', 11, 6.5);
      d('lampa_ulice', 5, 1, 0, true);
      d('girlanda', 7, 4.4, 0, true);
    }
  },
  jurta: {
    cs: 'Jurta mezi domy',
    ic: 'jurta',
    w: 12,
    h: 10,
    kde: o => ['kazach', 'asie', 'vsibir', 'jakut', 'ural'].includes(o.kraj),
    f: d => {
      d('#jurta', 4, 3);
      d('ohniste', 9.5, 5.5, 0, true);
      d('velbloud', 10, 1.6, 0.4);
      d('koberce', 9, 8.6);
      d('dzbany', 8, 2.6);
    }
  },
  svatba: {
    cs: 'Prostřeno pro třicet',
    ic: 'love',
    w: 14,
    h: 8,
    f: d => {
      for (const x of [3, 7, 11]) d('stul_hostina', x, 3, 0, true);
      for (const x of [3.5, 10.5]) d('girlanda', x, 1, 0, true);
      for (let i = 0; i < 6; i++) d('zidle', 1.8 + i * 2.1, 5, PI);
      d('lucerna', 13, 5.6, 0, true);
    }
  },
  snehy: {
    cs: 'Ledové sochy',
    ic: 'vlocka',
    w: 12,
    h: 9,
    kde: o => MRAZ.includes(o.kraj),
    f: d => {
      d('ledova_zena', 1.6, 2);
      d('ledova_rodina', 4, 1.6);
      d('ledovy_kun', 8, 1.8);
      d('ledova_zena', 10.6, 3, 0.3);
      d('ledova_rodina', 9.4, 5.4, -0.25);
      d('kly', 6, 4, 0, true);
      d('reflektor', 6, 7.4, PI, true);
      d('svicky', 3.6, 3.2, 0, true);
      d('svicky', 8.4, 3.6, 0, true);
    }
  },
  kluziste: {
    cs: 'Zametený led',
    ic: 'vlocka',
    w: 14,
    h: 12,
    kde: o => !['jih', 'asie', 'kavkaz'].includes(o.kraj),
    f: d => {
      d('kluziste', 7, 5);
      d('lampa_ulice', 1.5, 1, 0, true);
      d('lampa_ulice', 12.5, 1, 0, true);
      d('lavicka', 4, 9.6, PI);
      d('lavicka', 9, 9.6, PI);
      d('barel', 12.4, 10, 0, true);
      d('sanky', 1.6, 9.6);
      d('#teplo', 7, 5);
    }
  },
  kotel: {
    cs: 'Kotel pro všechny',
    ic: 'pot',
    w: 14,
    h: 9,
    f: d => {
      d('polni_kuchyne', 3, 3, 0, true);
      d('fronta_vedra', 7.5, 6);
      d('stul_dlouhy', 9, 2.6);
      d('lavicka', 8, 4, PI);
      d('lavicka', 10, 4, PI);
      d('lucerna', 12, 2.4, 0, true);
      d('drevnik', 2.5, 0.8);
      d('stan', 12.4, 6.4);
      d('#teplo', 6, 3);
    }
  },
  pokoj: {
    cs: 'Pokoj bez domu',
    ic: 'door',
    w: 13,
    h: 10,
    f: d => {
      d('sut_velka', 2, 2);
      d('sut_velka', 11, 2);
      d('obyvak_venku', 6, 4, 0, true);
      d('televize', 6, 7.6, PI, true);
      d('kvetina', 9.5, 5.6);
      d('panel_lezi', 1.6, 6.6, PI / 2);
      d('#teplo', 6, 4);
      d('#tv', 6, 7);
    }
  },
  archa: {
    cs: 'Loď na dvoře',
    ic: 'vor',
    w: 13,
    h: 10,
    kde: o => !o.tags.includes('pristav'),
    f: d => {
      d('lod_dvur', 6.5, 4);
      d('ponk', 2, 1.4);
      d('drevnik', 10.6, 1.4);
      d('drevnik', 10.4, 8);
      d('lucerna', 1.6, 6.4, 0, true);
      d('lucerna', 11.4, 5, 0, true);
      d('barel', 4, 8, 0, true);
      d('#teplo', 6.5, 5);
    }
  },
  skola: {
    cs: 'Škola pod nebem',
    ic: 'book',
    w: 14,
    h: 11,
    f: d => {
      d('tabule', 7, 1.4);
      d('globus', 4, 1.6);
      d('lucerna', 10.5, 1.6, 0, true);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) d('lavice_skolni', 3.5 + i * 2.2, 4 + j * 2, 0);
      d('barel', 12.6, 5, 0, true);
      d('kresby_krida', 3, 10);
      d('detska_kola', 11.4, 9.6);
      d('#teplo', 7, 2.6);
    }
  },
  krmitka: {
    cs: 'Ptačí nádraží',
    ic: 'crow',
    w: 12,
    h: 9,
    f: (d, r) => {
      for (let i = 0; i < 9; i++) d('budka_ptaci', 1.5 + (i % 5) * 2.2 + (i > 4 ? 1.1 : 0), i > 4 ? 4.4 : 1.6, r.f(-0.4, 0.4));
      d('girlanda', 6, 3, 0, true);
      d('lavicka', 4, 7, PI);
      d('lavicka', 8, 7, PI);
      d('lucerna', 6, 6.6, 0, true);
      d('#teplo', 6, 3);
    }
  },
  padak: {
    cs: 'Dárek z nebe',
    ic: 'krabice',
    w: 11,
    h: 9,
    f: d => {
      d('shoz', 5.5, 3.5);
      d('panel_lezi', 1.8, 2, PI / 2);
      d('barel', 9, 3, 0, true);
      d('lavicka', 5.4, 7, PI);
      d('reflektor', 9.4, 7, PI, true);
      d('#teplo', 5.5, 4);
    }
  }
};
/** Do nejmenších míst se vejde jen něco malého. O to víc je to vidět. */
export const MALE: Record<string, Div> = {
  strom: {
    cs: 'Novoroční strom',
    ic: 'star',
    w: 8,
    h: 7,
    f: d => {
      d('smrk', 4, 3);
      d('girlanda', 4, 5, 0, true);
      for (const [x, z] of [
        [2, 2.4],
        [6, 2.4],
        [2.6, 4.2],
        [5.6, 4.2]
      ])
        d('svicky', x, z, 0, true);
      d('krabice', 1.2, 5.8);
    }
  },
  zidle: {
    cs: 'Židle v reflektoru',
    ic: 'reflektor',
    w: 7,
    h: 7,
    f: d => {
      d('zidle', 3.5, 1.8);
      d('kober_zem', 3.5, 2.6);
      d('reflektor', 3.5, 5.6, PI, true);
    }
  },
  posta: {
    cs: 'Pošta pod lampou',
    ic: 'dopis',
    w: 8,
    h: 6,
    f: d => {
      for (let i = 0; i < 5; i++) d('schranka', 1.2 + i * 1.3, 1);
      d('psaci_stul', 3.6, 3.2, 0, true);
      d('zidle', 3.6, 4.6, PI);
      d('lucerna', 6.6, 3, 0, true);
    }
  },
  radio: {
    cs: 'Rádio hraje do tmy',
    ic: 'radio',
    w: 7,
    h: 6,
    f: d => {
      d('radiotocka', 2.4, 1.4);
      d('kober_zem', 3.6, 3);
      d('kreslo', 4, 2);
      d('lampa', 5.4, 1.6, 0, true);
      d('kvetina', 1.2, 2.6);
      d('svicky', 5, 4.2, 0, true);
    }
  },
  studna: {
    cs: 'Studna s lucernou',
    ic: 'studna',
    w: 7,
    h: 6,
    f: d => {
      d('studna', 3, 2);
      d('lucerna', 5, 1.8, 0, true);
      d('lavicka', 3, 4.6, PI);
      d('svicky', 1, 3.2, 0, true);
    }
  }
};
export const divPodle = (k?: string): Div | undefined => (k ? DIVY[k] || MALE[k] : undefined);
export const CO_SVITI = Object.keys(DIVY);
/** Které divy se do města hodí, od nejvhodnějšího. Pořadí je pro každý svět jiné, uvnitř kraje se hned neopakují. */
export function divMesta(svet: number, o: { kraj: string; tags: string[]; id?: string; n: number; poradi: number }): string {
  const L = rng(hash(o.kraj + '/' + svet)).shuf(CO_SVITI.slice()),
    jde = (k: string) => (DIVY[k].od || 0) <= o.n && DIVY[k].kde?.(o) !== false;
  for (let i = 0; i < L.length; i++) {
    const k = L[(o.poradi + i) % L.length];
    if (jde(k)) return k;
  }
  return 'cekarna';
}
/** Postaví ho u cesty od vjezdu ke středu, ať na něj hráč narazí dřív, než začne hledat. Vrátí střed. */
export function postavDiv(m: Stavitel, k: string, od: [number, number], stred: [number, number]): { k: string; x: number; z: number } | null {
  const ax = od[0] + (stred[0] - od[0]) * 0.55,
    az = od[1] + (stred[1] - od[1]) * 0.55,
    M = Object.keys(MALE),
    h = hash(k + m.w + 'x' + m.h),
    V = hlubina(m.E),
    uVody = (a: number, b: number, w: number, e: number) => V.some(q => a - 4 < q[2] && a + w + 4 > q[0] && b - 4 < q[3] && b + e + 4 > q[1]);
  let D = divPodle(k),
    p = D && m.volnyKout(D.w, D.h, ax, az, D.breh && uVody),
    otoc = false;
  // velký objev se nevzdává napoprvé: zkusí se každé políčko, a kdo neváže na břeh, smí se i otočit
  if (D && !p) p = m.volnyKout(D.w, D.h, ax, az, D.breh && uVody, 1);
  if (D && !p && D.otoc) {
    p = m.volnyKout(D.h, D.w, ax, az, undefined, 1);
    otoc = !!p;
  }
  for (let i = 0; i < M.length && !p; i++) {
    k = M[(h + i) % M.length];
    D = MALE[k];
    p = m.volnyKout(D.w, D.h, ax, az);
  }
  if (!D || !p) return null;
  const n = m.E.props.length,
    [X, Z] = p,
    r = rng(hash(k + m.w + '/' + X + '/' + Z));
  const [W, H] = otoc ? [D.h, D.w] : [D.w, D.h];
  D.f((q, x0, z0, ry0 = 0, on) => {
    // otočená scéna: levý okraj je vpředu a všechno se pootočí s ním
    const [x, z, ry] = otoc ? [z0, D!.w - x0, ry0 + PI / 2] : [x0, z0, ry0];
    if (q === '#jurta') {
      const b = m.dum('jurta', X + x - 3, Z + z - 3, 0, { ruin: 0, tesne: true });
      if (b) ((b.sv = 0xffa850), (b.klid = 1));
      return;
    }
    const s = ZARE[q];
    if (s) return void m.E.lamps.push({ x: X + x, y: 3.4, z: Z + z, color: s[0], int: s[1], dist: s[2], flicker: s[3] });
    if (q === 'polni_kuchyne') return void m.kuchyne(X + x, Z + z, on, ry);
    m.vec(q, X + x, Z + z, ry, on === undefined ? {} : { on });
  }, r);
  for (const q of m.E.props.slice(n)) q.vl = true;
  m.drzi(X - 1, Z - 1, X + W + 1, Z + H + 1);
  return { k, x: Math.round(X + W / 2), z: Math.round(Z + H / 2) };
}
