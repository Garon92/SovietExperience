// POZOR, PROZRAZUJE: moskevské dvory. Každá čtvrť si za domy žije po svém: co se dělá v její věži, to je vidět i na dvorech.
import type { Vyjev } from './dvorky';
import type { Stavitel } from './stavitel';
const PI = Math.PI;
/** Řada věcí vedle sebe. */
const rada = (m: Stavitel, k: string, x: number, z: number, n: number, krok: number, ry = 0, on = false) => {
  for (let i = 0; i < n; i++) m.vec(k, x + (i - (n - 1) / 2) * krok, z, ry, { on });
};
/** Světýlka přes dvůr; projde se pod nimi. */
const svetla = (m: Stavitel, x: number, z: number, n = 1) => {
  for (let i = 0; i < n; i++) m.vec('girlanda', x + (i - (n - 1) / 2) * 8, z, 0, { on: true, free: true });
};
const V = (w: number, d: number, f: Vyjev['f']): Vyjev => ({ w, d, v: () => 1, f });
/** Podle čtvrtí: nádraží, archiv, zátopa, hlídky, tržiště, zahrady, divadlo. */
export const DVORY_M: Record<string, Vyjev>[] = [
  {
    cekarna: V(18, 11, (m, x, z, s) => {
      m.dlazba(x - 9, z - 5, x + 9, z + 5);
      rada(m, 'lavice_cekarna', x, z - 2, 3, 4.6);
      rada(m, 'lavice_cekarna', x, z + 1.5, 3, 4.6, PI);
      m.vec('hodiny_ulice', x + s * 8, z - 4, 0, { on: true });
      m.vec('tabule_cti', x - s * 2, z - 4.5);
      m.vec('kufry', x - s * 7, z - 0.5);
      m.vec('zavazadla', x + s * 6.5, z + 4);
      m.vec('barel', x - s * 5, z + 4, 0, { on: true });
      m.misto(x - s * 3, z + 4, 'nadrazi');
    }),
    vagon: V(17, 11, (m, x, z, s) => {
      m.vec('vagon_osobni', x, z - 3, 0, { on: true });
      m.vec('snura', x - s * 3, z + 1.5);
      m.vec('drevnik', x + s * 5, z + 0.5);
      m.vec('truhlik_rajce', x + s * 1.5, z + 0.5);
      m.vec('ohniste', x + s * 3, z + 3, 0, { on: true });
      m.vec('lavicka', x + s * 5.5, z + 3.5, PI);
      m.vec('detska_kola', x - s * 6.5, z + 3);
      m.lampa(x - s * 7, z, 0, true);
      m.misto(x + s * 1, z + 4, 'barel');
    }),
    prekladiste: V(18, 12, (m, x, z, s) => {
      m.vec('vagon_nakladni', x - s * 2, z - 4);
      m.vec('paleta', x - s * 5, z);
      m.vec('paleta', x - s * 2, z);
      m.vec('pytle_obili', x + s * 1, z - 0.5);
      m.vec('uhelny_vozik', x + s * 6, z - 1, PI / 2);
      m.vec('vaha', x + s * 3.5, z);
      m.vec('stul_caj', x + s * 4, z + 3.5);
      m.vec('zavazadla', x - s * 6, z + 3.5);
      m.lampa(x + s * 1, z + 3, 0, true);
      m.misto(x - s * 1, z + 4, 'nadrazi');
    })
  },
  {
    pisarna: V(16, 12, (m, x, z, s) => {
      m.dlazba(x - 8, z - 5, x + 8, z + 5);
      for (const a of [-1, 0, 1]) for (const b of [-2.5, 1]) m.vec(b < 0 ? 'psaci_stroj' : 'psaci_stul', x + a * 4, z + b);
      rada(m, 'kartoteka', x, z - 5, 6, 1.4);
      m.vec('noviny_stoh', x + s * 7, z - 2);
      m.vec('noviny_stoh', x + s * 7, z);
      m.vec('ohniste', x - s * 6, z + 4, 0, { on: true });
      m.vec('knihy_hromada', x - s * 4.5, z + 4);
      m.lampa(x + s * 7, z + 3.5, 0, true);
      m.misto(x + s * 2, z + 4, 'ustav');
    }),
    hvezdari: V(15, 11, (m, x, z, s) => {
      m.vec('sachovnice', x - s * 3.5, z - 1);
      m.vec('hvezdar', x + s * 3, z - 2);
      m.vec('hvezdar', x + s * 5.5, z - 1);
      m.vec('tabule', x + s * 4, z - 4.5);
      m.vec('kresby_krida', x + s * 4, z + 2.5);
      m.vec('globus', x + s * 6.5, z + 1);
      m.vec('lavicka', x - s * 3.5, z + 3.5, PI);
      m.lampa(x - s * 7, z + 2, 0, true);
      m.misto(x + s * 1, z + 1, 'ustav');
    }),
    poslech: V(14, 11, (m, x, z, s) => {
      m.vec('antenky', x - s * 4.5, z - 3);
      m.vec('radiostena', x, z - 4);
      m.vec('stul', x, z - 1);
      m.vec('prijimac', x + s * 2.5, z - 1);
      for (const a of [0, 1, 2, 3, 4]) m.vec('zidle', x + Math.cos((a / 4) * PI) * 4, z + 0.5 + Math.sin((a / 4) * PI) * 3, (a / 4) * PI - PI / 2);
      m.vec('rozhlas', x + s * 6, z - 3.5);
      m.vec('barel', x - s * 5.5, z + 2.5, 0, { on: true });
      m.misto(x, z + 1.5, 'ustav');
    })
  },
  {
    lodenice: V(17, 12, (m, x, z, s) => {
      m.vec('lod_dvur', x - s * 2, z - 3);
      m.vec('ponk', x + s * 4, z - 3.5);
      m.vec('hromada_siti', x + s * 6.5, z);
      m.vec('susak_ryb', x - s * 5, z + 1.5);
      m.vec('chodnik_prkna', x + s * 1, z + 1);
      m.vec('chodnik_prkna', x + s * 5, z + 1);
      m.vec('lodka', x + s * 4, z + 4);
      m.vec('barel', x - s * 2, z + 3.5, 0, { on: true });
      m.misto(x, z + 4, 'barel');
    }),
    susarna: V(15, 10, (m, x, z, s) => {
      m.vec('snura', x - s * 3, z - 4);
      m.vec('snura', x - s * 3, z - 1.5);
      m.vec('fotky', x + s * 3, z - 3.5);
      m.vec('fotky', x + s * 5.5, z - 3.5);
      m.vec('kober_zem', x + s * 4, z);
      m.vec('pohovka', x + s * 4, z + 2.5);
      m.vec('kufry_doma', x - s * 5, z + 1.5);
      m.vec('kamna_plech', x, z + 1, 0, { on: true });
      m.vec('piano', x - s * 2, z + 3.5);
      m.misto(x + s * 1.5, z + 3, 'barel');
    }),
    pramice: V(16, 11, (m, x, z, s) => {
      m.vec('kancl_plove', x - s * 4, z - 3);
      m.vec('kartoteka', x - s * 6.5, z - 3);
      m.vec('lodka', x + s * 3, z - 3.5);
      m.vec('lodka', x + s * 5, z, PI / 2);
      m.vec('kotva', x - s * 1, z);
      rada(m, 'chodnik_prkna', x - s * 1.5, z + 2, 3, 4);
      m.vec('zvon', x - s * 6, z + 0.5);
      m.vec('lucerna', x + s * 2, z + 4, 0, { on: true });
      m.vec('lucerna', x - s * 5, z + 4, 0, { on: true });
      m.misto(x, z + 4, 'pristav');
    })
  },
  {
    kuchyne: V(17, 12, (m, x, z, s) => {
      m.vec('stan_voj', x - s * 5, z - 3, 0, { on: true });
      m.vec('polni_kuchyne', x + s * 1.5, z - 3, 0, { on: true });
      m.vec('fronta_vedra', x + s * 2, z + 0.5);
      m.vec('stul_dlouhy', x - s * 4, z + 2);
      m.vec('stul_dlouhy', x - s * 0.5, z + 3.5);
      m.vec('bedna_munice', x + s * 6, z - 3);
      m.vec('bedna_munice', x + s * 7.2, z - 3);
      m.vec('stojan_zbrani', x + s * 6, z - 0.5);
      m.vec('ohniste', x + s * 5, z + 3, 0, { on: true });
      m.misto(x + s * 3, z + 4, 'vojaci');
    }),
    strelnice: V(18, 11, (m, x, z, s) => {
      for (const b of [-4, -1.5, 1]) {
        m.vec('figurina', x + s * 7, z + b);
        m.vec('pytle', x - s * 6, z + b);
      }
      m.vec('panely_hromada', x + s * 3, z - 4.5);
      m.vec('hlidkova_vez', x - s * 3, z - 4, 0, { on: true });
      m.vec('reflektor', x - s * 6, z + 3.5, 0, { on: true, vl: true });
      m.vec('jezek', x + s * 3, z + 3.5);
      m.vec('jezek', x + s * 5, z + 4);
      m.misto(x - s * 3, z + 1, 'vojaci');
    }),
    deti: V(16, 11, (m, x, z, s) => {
      // za zády hlídek si děti postavily svoji
      m.vec('pevnost', x - s * 4, z - 3);
      m.vec('bunkr_dek', x + s * 1, z - 3.5);
      m.vec('hracky_venku', x + s * 3.5, z - 3);
      m.vec('kresby_krida', x + s * 4, z + 0.5);
      m.vec('houpacka', x - s * 4.5, z + 1.5);
      m.vec('sanky', x - s * 1, z);
      m.vec('lavicka', x + s * 1, z + 3.5, PI);
      m.vec('barel', x + s * 5.5, z + 3.5, 0, { on: true });
      m.lampa(x - s * 7, z - 1, 0, true);
      m.misto(x - s * 1, z + 3, 'hriste');
    })
  },
  {
    cajovna: V(16, 12, (m, x, z, s) => {
      m.vec('cajovna', x - s * 5, z - 3.5, 0, { on: true });
      m.vec('kober_zem', x, z - 1);
      m.vec('kober_zem', x + s * 3.5, z - 1);
      m.vec('trun_koberce', x + s * 2, z - 4);
      m.vec('stul_caj', x - s * 1.5, z + 2);
      m.vec('dzbany', x + s * 6, z - 3.5);
      m.vec('pec_tone', x - s * 6, z + 1.5, 0, { on: true });
      m.vec('koberce', x + s * 5, z + 2);
      svetla(m, x, z + 4, 2);
      m.misto(x + s * 1, z + 3, 'bazar');
    }),
    velkosklad: V(18, 12, (m, x, z, s) => {
      m.vec('kontejnery', x - s * 5, z - 3.5);
      m.vec('kontejner', x + s * 1, z - 4);
      m.vec('pult_obchod', x + s * 5, z - 2);
      m.vec('kasa', x + s * 7.5, z - 2);
      m.vec('vaha', x + s * 3, z);
      m.vec('paleta', x - s * 5, z + 0.5);
      m.vec('paleta', x - s * 2, z + 1);
      m.vec('pytle_bavlny', x + s * 0.5, z + 3);
      m.vec('stanek_melouny', x + s * 5, z + 2.5, 0, { on: true });
      svetla(m, x + s * 3, z + 0.5);
      m.misto(x - s * 3, z + 3.5, 'bazar');
    }),
    krejci: V(15, 11, (m, x, z, s) => {
      m.vec('siciak', x - s * 4, z - 3);
      m.vec('siciak', x - s * 2, z - 3);
      m.vec('panna', x + s * 0.5, z - 3.5);
      m.vec('panna', x + s * 2, z - 3);
      m.vec('latky', x - s * 5.5, z - 1);
      m.vec('latky', x - s * 5.5, z + 0.5);
      m.vec('holubi_klece', x + s * 5, z - 3.5);
      m.vec('koberce', x + s * 4.5, z);
      m.vec('stanek', x - s * 1, z + 2.5, 0, { on: true });
      svetla(m, x, z - 0.5);
      m.vec('barel', x + s * 5, z + 3, 0, { on: true });
      m.misto(x + s * 2, z + 2, 'ulicka');
    })
  },
  {
    dvorek: V(17, 12, (m, x, z, s) => {
      m.vec('kurnik', x - s * 5, z - 3.5);
      m.vec('psi_bouda', x - s * 1, z - 4);
      m.vec('studna', x + s * 3, z - 3);
      m.vec('zelnik', x + s * 5, z + 0.5);
      m.vec('zelnik', x - s * 4, z + 1);
      m.vec('strasak', x + s * 1, z + 0.5);
      m.vec('stoh', x - s * 6, z + 4);
      m.vec('lavicka', x + s * 2, z + 4, PI);
      m.lampa(x + s * 6.5, z - 3.5, 0, true);
      m.misto(x, z + 2.5, 'zahrada');
    }),
    vcely: V(16, 11, (m, x, z, s) => {
      m.vec('vcelin', x - s * 4, z - 4);
      m.vec('uly', x + s * 0.5, z - 4);
      m.vec('uly', x + s * 3.5, z - 4);
      m.vec('slunecnice', x - s * 4, z - 0.5);
      m.vec('slunecnice', x + s * 4, z - 0.5);
      m.vec('jablon', x - s * 6.5, z + 2.5);
      m.vec('jablon', x + s * 6.5, z + 2.5);
      m.vec('stul_caj', x, z + 2);
      m.vec('vana_zahradka', x + s * 3.5, z + 3.5);
      m.misto(x - s * 2.5, z + 3, 'zahrada');
    }),
    vinobrani: V(17, 12, (m, x, z, s) => {
      m.vec('altan', x - s * 4, z - 3, 0, { on: true });
      m.vec('vinice', x + s * 3, z - 4.5);
      m.vec('vinice', x + s * 3, z - 2.5);
      m.vec('sudy_vino', x - s * 0.5, z - 3.5);
      m.vec('stul_hostina', x + s * 1.5, z + 1.5);
      m.vec('visuta_sit', x - s * 5, z + 2);
      m.vec('gramofon', x + s * 5.5, z + 1);
      m.vec('citronik', x + s * 7, z - 1);
      svetla(m, x, z + 4, 2);
      m.misto(x - s * 1.5, z + 3.5, 'hostina');
    })
  },
  {
    orchestr: V(17, 12, (m, x, z, s) => {
      m.dlazba(x - 8, z - 5, x + 8, z + 5);
      m.vec('piano', x - s * 5, z - 2.5);
      m.vec('bubny', x + s * 5, z - 3);
      m.vec('violoncello', x - s * 1, z - 3);
      m.vec('violoncello', x + s * 1, z - 3.3);
      for (const a of [0, 1, 2, 3, 4]) m.vec('zidle', x + (a - 2) * 1.9, z - 1 + Math.abs(a - 2) * 0.6, PI);
      rada(m, 'sedadla', x, z + 3, 3, 4, PI);
      m.vec('lucerna', x - s * 7, z, 0, { on: true });
      m.vec('lucerna', x + s * 7, z, 0, { on: true });
      m.misto(x, z + 1, 'park');
    }),
    satna: V(16, 11, (m, x, z, s) => {
      m.vec('opona', x - s * 2, z - 4.5);
      m.vec('stenka', x + s * 4, z - 4);
      m.vec('panna', x - s * 5, z - 3);
      m.vec('panna', x - s * 6.5, z - 2);
      m.vec('satstvo', x - s * 1, z - 1.5);
      m.vec('kufry', x + s * 2, z - 1.5);
      m.vec('kreslo', x + s * 5, z - 1);
      m.vec('platna', x - s * 5, z + 1);
      m.vec('zehlici', x + s * 1, z + 1.5);
      m.vec('ohniste', x - s * 2, z + 3, 0, { on: true });
      m.vec('plakatovaci_sloup', x + s * 6.5, z + 2.5, 0, { on: true });
      m.misto(x + s * 2, z + 3.5, 'ulicka');
    }),
    loutky: V(15, 11, (m, x, z, s) => {
      m.vec('loutky', x, z - 3.5, 0, { on: true });
      m.vec('podium', x, z - 1.5, 0, { on: true });
      m.vec('lavicka', x - 2, z + 1.5, PI);
      m.vec('lavicka', x + 2, z + 1.5, PI);
      m.vec('hracky_venku', x - s * 5, z - 2);
      m.vec('kolotoc', x + s * 5.5, z - 1);
      m.vec('kresby_krida', x - s * 4.5, z + 3.5);
      svetla(m, x, z - 4.8, 2);
      m.vec('barel', x + s * 5, z + 3, 0, { on: true });
      m.misto(x + s * 2, z + 3.5, 'hriste');
    })
  }
];
