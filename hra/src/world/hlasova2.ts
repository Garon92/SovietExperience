// POZOR, PROZRAZUJE: druhá polovina míst za hlasy: Jakutsko, Dálný východ, jih, Ukrajina, Pobaltí, Kavkaz, Kazachstán, Asie a vysílače.
import type { P2 } from './level';
import { q } from './mala-pomoc';
import { TOCI } from './props-kraje';
import { bok, D, DefH, PI, TEPLO, MRAZ, ZAR, cesta, klic, dum, na, kruh, mrizka, svetla, les, lem, kDomu, pryc, rozbij } from './hlasova';
export const JIZNI: Record<string, DefH> = {
  // ——— Jakutsko ———
  jakut0: D(116, 86, (m, K, po, h) => {
    const z = cesta(m);
    dum(m, 'jurta', 32, 24, TEPLO);
    dum(m, 'jurta', 42, 18, TEPLO);
    dum(m, 'jurta', 52, 25, TEPLO);
    m.vec('ohniste', 45, 34, 0, { on: true });
    klic(m, 45, 36);
    na(m, 'sobi_sane', [
      [36, 38],
      [54, 38, 0.3],
      [30, 42]
    ]);
    m.plot('plot_latkovy', 62, 16, 88, 36, { mezery: [{ s: 'S', a: 70, w: 4 }] });
    na(m, 'susak_ryb', [
      [60, 28],
      [27, 32]
    ]);
    na(m, 'drevnik', [[40, 28]]);
    m.vec('lucerna', 58, 46, 0, { on: true });
    if (po)
      bok(m, () => {
        if (!h.zle) {
          m.vec('ohniste', 38, 30, 0, { on: true });
          return pryc(m, 'sobi_sane', 30, 42);
        }
        // dva sobi chybí: zbyly po nich prázdné saně, díra v plotě a stopy do lesa
        pryc(m, 'sobi_sane', 30, 42, 1, false);
        pryc(m, 'sobi_sane', 54, 38, 1, false);
        m.vec('sane_naklad', 31, 42, 0.3);
        m.vec('sane_naklad', 55, 39, 1.2);
        pryc(m, 'plot_latkovy', 80, 16, 2, false);
        m.pesina([72, 34], [77, 24], [80, 14], [88, 6], [94, 0]);
        m.pesina([76, 30], [81, 20], [83, 10], [98, 0]);
      });
    m.pesina([m.w - 16, z], [74, 58], [48, 38]);
    m.poli('smrk', q(2, 2, m.w - 2, 13), 18);
    m.poli('ker', q(4, 40, m.w - 4, z - 2), 10);
  }),
  jakut1: D(114, 86, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'drevak', 38, 24, po ? 0 : MRAZ, { n: 1, p: 1, ruin: 0.1 }),
      k = kDomu(m, b, 1, 3);
    na(m, 'budka', [
      [62, 28],
      [65, 28],
      [62, 32]
    ]);
    m.vec('antenky', 32, 30, 0, { on: true });
    m.vec('vlajky', 58, 36);
    na(m, 'ledove_bloky', [
      [k[0] - 7, k[1] + 2],
      [k[0] + 8, k[1] + 3],
      [30, 38],
      [58, 44],
      [70, 36]
    ]);
    // strážci z ledu: sloupy podél cesty
    svetla(
      m,
      'cedule_zareni',
      [
        [82, 58],
        [58, 46]
      ],
      9,
      false,
      2.4
    );
    m.vec('sane_naklad', k[0] + 6, k[1] + 6, 0.7);
    m.vec('lucerna', k[0] - 4, k[1] + 1, 0, { on: !po });
    m.vec('teplomer', k[0] + 3, k[1] + 1, 0);
    m.pesina([m.w - 16, z], [80, 60], [58, 48], k);
    m.poli('smrk', q(2, 2, m.w - 2, 16), 22);
    m.poli('ledove_bloky', q(6, 44, 60, z - 4), 6);
  }),
  jakut2: D(124, 94, (m, K, po) => {
    const z = cesta(m);
    // jáma: soustředné terasy, uprostřed díra
    m.krater(48, 36, 10);
    m.vec('kamaz', 70, 40, 0.5, { broken: true });
    for (const [R, n] of [
      [22, 26],
      [16, 18]
    ])
      kruh(m, 'skala', 48, 36, R, n, { R2: R * 0.78, sance: 0.85 });
    klic(m, 60, 45);
    m.vec('jerab_vez', 76, 22, 0, { on: false });
    m.vec('zila_ruda', 57, 42, 0, { on: true });
    m.vec('zila_ruda', 64, 42, 0, { on: true });
    na(m, 'reflektor', [[82, 44]], !po);
    if (!po) bok(m, () => na(m, 'uaz', [[74, 52, 2.4]], true));
    na(m, 'stan', [[84, 32]]);
    m.pesina([m.w - 16, z], [88, 64], [64, 48]);
    m.haldy(q(76, 36, 104, 64), ['halda_ruina']);
    m.poli('smrk', q(2, 2, m.w - 2, 10), 16);
  }),
  jakut3: D(120, 90, (m, K, po) => {
    const z = cesta(m);
    m.voda(0, 0, m.w, 12, m.E.led!);
    m.voda(0, 12, 12, 50, m.E.led!);
    m.vec('radar', 44, 26, 0, { on: !po });
    klic(m, 46, 33);
    dum(m, 'drevak', 54, 20, po ? 0 : TEPLO, { n: 1, p: 1, ruin: 0.05 });
    na(
      m,
      'stan_voj',
      [
        [34, 34],
        [28, 28]
      ],
      true
    );
    m.vec('vlajky', 52, 38);
    m.vec('an2', 80, 32, -0.4, { on: false });
    na(m, 'sudy_nafty', [
      [60, 34],
      [62, 36],
      [60, 38],
      [66, 34]
    ]);
    na(m, 'ledove_bloky', [
      [20, 20],
      [24, 40],
      [38, 44],
      [70, 48],
      [16, 54]
    ]);
    na(
      m,
      'svicky',
      [
        [62, 52],
        [70, 58]
      ],
      true
    );
    m.pesina([m.w - 16, z], [78, 62], [50, 36]);
  }),
  jakut4: D(112, 84, (m, K, po, h) => {
    const z = cesta(m);
    m.vec('ohniste', 44, 30, 0, { on: true });
    klic(m, 44, 32);
    kruh(m, 'kly', 44, 30, 9, 9, { ry: 'k', on: false });
    na(m, 'lavicka', [
      [40, 33],
      [48, 33]
    ]);
    dum(m, 'jurta', 60, 20, TEPLO);
    na(
      m,
      'svicky',
      [
        [40, 26],
        [48, 26],
        [44, 24]
      ],
      true
    );
    m.vec('susak_ryb', 58, 32);
    // oheň zhasl a nikdo ho nerozdělal
    if (po && h.v === 1 && !h.ok) bok(m, () => pryc(m, 'ohniste', 44, 30));
    else if (po) bok(m, () => kruh(m, 'svicky', 44, 30, 12, 10, { on: true }));
    svetla(
      m,
      'svicky',
      [
        [82, 60],
        [62, 46],
        [49, 36]
      ],
      8,
      true,
      2
    );
    m.pesina([m.w - 16, z], [80, 60], [62, 47], [46, 34]);
    m.poli('smrk', q(2, 2, m.w - 2, 16), 34);
    m.poli('smrk', q(2, 16, 28, z - 4), 24);
    m.poli('smrk', q(72, 16, m.w - 2, z - 14), 18);
  }),
  jakut5: D(118, 88, (m, K, po) => {
    const z = cesta(m);
    m.vec('ohniste', 42, 32, 0, { on: true });
    m.vec('strasak', 42, 29.5);
    klic(m, 44, 33);
    na(m, 'stan', [[37, 28]]);
    na(m, 'kmen', [
      [42, 36, 0],
      [36, 33, PI / 2]
    ]);
    na(m, 'krabice', [
      [47, 30],
      [48, 31]
    ]);
    m.pesina([m.w - 16, z], [80, 62], [62, 44], [46, 34]);
    if (po) bok(m, () => m.vec('svicky', 45, 30, 0, { on: true }));
    // hustý les kolem, mýtina je past
    m.poli('smrk', q(2, 2, m.w - 2, 22), 60);
    m.poli('smrk', q(2, 22, 32, z - 4), 40);
    m.poli('smrk', q(54, 20, m.w - 2, z - 16), 46);
    m.poli('smrk', q(32, 44, 70, z - 2), 18);
  }),
  // ——— Dálný východ ———
  dalny0: D(116, 86, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 0, 84, 34, m.E.led!);
    m.vec('lod', h.zle ? 38 : 40, h.zle ? 28 : 32, po ? (h.zle ? 0.24 : 0) : 0.12, {
      on: !h.zle,
      broken: h.zle,
      free: true,
      txt: po ? (h.zle ? 'potopena' : undefined) : 'naklonena'
    });
    m.molo(52, 36);
    m.drzi(64, 47, 74, 53);
    klic(m, 54, 42);
    na(m, 'krabice', [
      [48, 42],
      [47, 44],
      [60, 43]
    ]);
    m.vec('kontejnery', 66, 40);
    m.vec('jerab', 78, 44, 0, { on: po && !h.zle });
    m.vec('kotva', 58, 48);
    na(
      m,
      'lucerna',
      [
        [50, 41],
        [62, 48]
      ],
      true
    );
    if (h.zle)
      bok(m, () => {
        // posádka je na břehu, zboží ne: co vyplavilo moře, leží u vody
        m.vec('ohniste', 67, 50, 0, { on: true, vl: true });
        m.vec('stan', 71, 48);
        m.vec('lodka', 60, 37, 0.5);
        na(m, 'kufr', [
          [65, 48],
          [69, 52]
        ]);
        na(
          m,
          'krabice',
          [
            [44, 37],
            [41, 38],
            [57, 41]
          ],
          false,
          true
        );
      });
    kruh(m, 'skala', 26, 42, 10, 7, { sance: 0.8 });
    m.pesina([m.w - 16, z], [78, 60], [56, 44]);
    m.poli('ker', q(10, 46, m.w - 4, z - 2), 14);
  }),
  dalny1: D(112, 86, (m, K, po, h) => {
    const z = cesta(m);
    m.krater(26, 24, 5);
    m.krater(72, 22, 4);
    const b = dum(m, 'chalupa', 42, 26, po ? 0 : TEPLO, { ruin: po && h.v === 1 ? 0.95 : 0.25 }),
      k = kDomu(m, b, 0, 3);
    m.vec('antena_talir', 56, 28, 0, { on: true });
    m.vec('halda', 46, 10);
    na(m, 'skala', [
      [34, 14],
      [44, 12],
      [54, 14],
      [64, 13],
      [20, 36],
      [14, 28],
      [82, 32],
      [86, 24]
    ]);
    na(m, 'budka', [[60, 38]]);
    na(m, 'cedule_zareni', [[70, 48]]);
    m.sp.blob(46, 34, 26, 3, 170);
    m.pesina([m.w - 16, z], [76, 60], [62, 46], k);
    m.poli('skala', q(4, 40, 60, z - 2), 8);
    m.poli('borovice', q(66, 40, m.w - 2, z - 10), 8);
  }),
  dalny2: D(120, 90, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 0, 104, 20, m.E.led!);
    m.voda(0, 20, 20, 60, m.E.led!);
    m.vec('reflektor', 46, 28, po && h.v !== 1 ? PI : 0, { on: !po || h.v !== 1 });
    klic(m, 48, 32);
    // šest lodí, které sem to světlo přivedlo: pět na mělčině a jedna na skalách
    na(
      m,
      'vrak_lode',
      [
        [33, 20, 0.2],
        [66, 19, -0.15],
        [92, 20, 0.3],
        [48, 7, -0.25],
        [82, 7, 0.12]
      ],
      false,
      true,
      true
    );
    m.vec('lod', 24, 44, PI / 2, { broken: true, free: true });
    na(m, 'krabice', [
      [42, 33],
      [41, 35],
      [54, 32]
    ]);
    m.vec('kontejnery', 62, 34);
    dum(m, 'chalupa', 70, 30, po ? 0 : TEPLO);
    na(m, 'kotva', [
      [38, 40],
      [78, 44]
    ]);
    na(m, 'skala', [
      [30, 34],
      [30, 40],
      [86, 34],
      [94, 30],
      [26, 58]
    ]);
    // skladiště je vybrané
    if (po && h.v === 1)
      bok(m, () => {
        pryc(m, 'kontejnery', 62, 34);
        pryc(m, 'krabice', 48, 33, 3, false);
      });
    m.pesina([m.w - 16, z], [84, 62], [62, 44], [51, 34]);
    m.poli('borovice', q(28, 46, m.w - 4, z - 2), 14);
  }),
  dalny3: D(112, 86, (m, K, po, h) => {
    const z = cesta(m);
    // rokle: dvě stěny ze skal, mezi nimi visí auto
    m.pas('skala', 20, 20, 84, 20, 5, 0, { sance: 0.95 });
    m.pas('skala', 20, 38, 40, 38, 5, 0, { sance: 0.95 });
    m.pas('skala', 60, 38, 84, 38, 5, 0, { sance: 0.95 });
    m.vec('kamaz', 46, 28, 0.35, { on: !po, broken: true });
    // auto drží jen o ten jeden kmen před kabinou
    m.vec('briza', 52, 28);
    klic(m, 50, 35);
    na(m, 'krabice', [
      [42, 33],
      [54, 32],
      [58, 34]
    ]);
    m.pas('zabradli', 30, 16, 74, 16, 4, 0, { sance: 0.75 });
    m.vec('lampa_ulice', 48, 44, 0, { on: false });
    m.pesina([m.w - 16, z], [74, 58], [52, 44], [50, 37]);
    if (po)
      bok(m, () => {
        m.vec('svicky', 54, 36, 0, { on: true });
        // bříza to dlouho nevydržela
        pryc(m, 'briza', 52, 28, 1, false);
        m.vec('parez', 52, 28);
        m.vec('klady', 60, 31, 0.6);
      });
    m.poli('smrk', q(2, 2, m.w - 2, 14), 26);
    m.poli('smrk', q(2, 42, 40, z - 4), 20);
    m.poli('smrk', q(64, 42, m.w - 2, z - 14), 12);
  }),
  dalny4: D(118, 90, (m, K, po) => {
    const z = cesta(m);
    m.voda(0, 0, m.w, 24, m.E.led!);
    m.vec('zebra_velryby', 46, 34, 0, { on: true });
    klic(m, 46, 41);
    na(
      m,
      'kly',
      [
        [34, 38],
        [58, 38]
      ],
      false
    );
    na(m, 'lodka', [
      [66, 29, 0.4],
      [72, 31, 0.2]
    ]);
    na(m, 'susak_ryb', [
      [74, 38],
      [78, 38]
    ]);
    dum(m, 'jurta', 84, 34, TEPLO);
    svetla(
      m,
      'svicky',
      [
        [86, 62],
        [62, 52],
        [48, 44]
      ],
      7,
      true,
      2
    );
    na(m, 'skala', [
      [14, 32],
      [22, 28],
      [96, 30],
      [104, 34],
      [10, 50]
    ]);
    if (po) bok(m, () => kruh(m, 'svicky', 46, 46, 5, 7, { on: true }));
    m.pesina([m.w - 16, z], [86, 63], [62, 53], [47, 43]);
    m.poli('ker', q(4, 48, m.w - 4, z - 2), 10);
  }),
  dalny5: D(118, 88, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 0, m.w, 26, m.E.led!);
    const b = dum(m, 'chalupa', 44, 28, TEPLO, { ruin: 0.05 });
    void b;
    m.vec('reflektor', 58, 32, PI, { on: po && h.v !== 1 });
    klic(m, 55, 36);
    m.vec('sibenice_vlajka', 40, 40, 0, { on: false });
    m.vec('lavicka', 62, 30, PI);
    m.vec('zavora', 74, 48, 0, { on: true });
    m.vec('hlidkova_vez', 30, 32, 0, { on: false });
    na(m, 'skala', [
      [16, 30],
      [22, 34],
      [86, 30],
      [94, 33],
      [104, 31]
    ]);
    m.pas('drat_ostnaty', 6, 40, 34, 40, 3, 0, { sance: 0.6 });
    na(
      m,
      'lucerna',
      [
        [66, 44],
        [50, 42]
      ],
      true
    );
    m.pesina([m.w - 16, z], [80, 60], [66, 46], [57, 38]);
  }),
  // ——— jih ———
  jih0: D(114, 86, (m, K, po, h) => {
    const z = cesta(m);
    m.vec('mlyn_vetrny', 42, 22, 0, { on: true, txt: po && h.v === 0 ? TOCI : undefined });
    klic(m, 44, 28);
    na(m, 'pytle_obili', [
      [38, 28],
      [36, 29],
      [49, 27]
    ]);
    m.vec('vuz', 52, 32, 0.2);
    dum(m, 'stodola', 54, 14, 0, { ruin: 0.2 });
    dum(m, 'chalupa', 24, 24, TEPLO);
    // pole do všech stran
    for (let j = 0; j < 4; j++) m.pas('kukurice', 20, 40 + j * 4, 60, 40 + j * 4, 4.4, 0, { sance: 0.92 });
    for (let j = 0; j < 4; j++) m.pas('slunecnice', 72, 22 + j * 4, 100, 22 + j * 4, 4.4, 0, { sance: 0.92 });
    na(m, 'stoh', [
      [82, 14],
      [88, 16],
      [94, 13]
    ]);
    m.vec('strasak', 66, 44);
    if (po) bok(m, () => na(m, 'girlanda', [[44, 32]]));
    m.pesina([m.w - 16, z], [80, 58], [66, 40], [47, 30]);
  }),
  jih1: D(120, 90, (m, K, po) => {
    const z = cesta(m, false);
    m.voda(0, 0, m.w, 12, m.E.led!);
    const b = dum(m, 'hotel', 32, 18, po ? 0 : TEPLO, { ruin: 0, name: 'ПРИБОЙ' }),
      k = kDomu(m, b, 2, 4);
    // terasa: dvě řady prostřených stolů
    m.dlazba(28, 32, 76, 52, 245);
    mrizka(m, 'stul_hostina', 34, 40, 2, 3, 7, 4, 0, { on: !po });
    mrizka(m, 'stul_hostina', 58, 40, 2, 3, 7, 4, 0, { on: !po });
    na(
      m,
      'girlanda',
      [
        [36, 36],
        [64, 36],
        [36, 52],
        [64, 52]
      ],
      !po
    );
    na(m, 'altan', [[80, 28]], !po);
    m.vec('kasna', 50, 56);
    m.vec('piano', 74, 38);
    m.pas('cypris', 28, 58, 76, 58, 6);
    na(m, 'palma_venku', [
      [26, 36],
      [26, 44],
      [80, 40],
      [80, 48]
    ]);
    m.pas('zabradli', 30, 14, 90, 14, 4);
    m.pesina([m.w - 16, z], [86, 66], [52, 62], [50, 50], k);
  }),
  jih2: D(122, 90, (m, K, po) => {
    const z = cesta(m);
    m.vec('vrtulnik', 46, 30, 0.2, { on: !po });
    klic(m, 48, 36);
    // kruh povaleného obilí kolem stroje
    for (const R of [16, 22, 28]) kruh(m, 'slunecnice', 46, 30, R, Math.round(R * 1.1), { sance: 0.8, R2: R * 0.8 });
    m.sp.blob(46, 30, 13, 1, 230);
    m.vec('vysilacka', 53, 34, 0, { on: true });
    na(m, 'stoh', [
      [86, 24],
      [92, 28],
      [20, 58]
    ]);
    if (!po) bok(m, () => na(m, 'svicky', [[42, 37]], true));
    // světlice v zemi: červené světlo je vidět na míle a stíny lopatek leží přes celé pole
    na(m, 'lucerna', [[43, 40]], true);
    m.vec('ohniste', 55, 40, 0, { on: true });
    m.pesina([m.w - 16, z], [84, 62], [62, 46], [50, 38]);
    m.poli('topol', q(2, 2, m.w - 2, 6), 14);
  }),
  jih3: D(110, 84, (m, K, po) => {
    const z = cesta(m);
    m.pas('skala', 22, 14, 78, 14, 5);
    m.pas('skala', 24, 19, 36, 19, 5);
    m.pas('skala', 58, 19, 76, 19, 5);
    const b = dum(m, 'bunkr', 44, 19, TEPLO, { ruin: 0, name: 'ВИНО' }),
      k = kDomu(m, b, 1, 4);
    na(m, 'sudy_vino', [
      [k[0] - 6, k[1] - 1],
      [k[0] - 9, k[1] - 1],
      [k[0] + 7, k[1] - 1],
      [k[0] + 10, k[1] - 1]
    ]);
    m.vec('stul_hostina', k[0] + 1, k[1] + 6, 0, { on: true });
    kruh(m, 'zidle', k[0] + 1, k[1] + 6, 3.4, 12, { ry: 'k' });
    na(
      m,
      'lucerna',
      [
        [k[0] - 4, k[1] + 3],
        [k[0] + 6, k[1] + 3]
      ],
      true
    );
    for (let j = 0; j < 5; j++) m.pas('vinice', 18, 46 + j * 3.4, 60, 46 + j * 3.4, 4.6, 0, { sance: 0.92 });
    m.pas('cypris', 76, 24, 76, 60, 5);
    if (po) bok(m, () => na(m, 'girlanda', [[k[0] + 1, k[1] + 10]]));
    m.pesina([m.w - 16, z], [70, 60], [66, 40], k);
  }),
  jih4: D(118, 88, (m, K, po) => {
    const z = cesta(m, false);
    m.voda(0, 0, 40, 26, m.E.led!);
    m.vec('halda', 62, 9);
    m.pas('skala', 46, 12, 92, 12, 5);
    m.pas('skala', 44, 18, 54, 18, 5);
    m.pas('skala', 72, 18, 92, 18, 5);
    const b = dum(m, 'bunkr', 58, 18, po ? TEPLO : 0, { ruin: 0, name: 'ТУННЕЛЬ' }),
      k = kDomu(m, b, 1, 4);
    m.kolej(30, 36, 100, 36);
    m.vec('tramvaj', 74, 36, 0, { on: po, free: true });
    m.vec('silo', 28, 34, 0, { on: true });
    na(m, 'sul_hromada', [
      [42, 42],
      [46, 43],
      [38, 44]
    ]);
    m.vec('kontejnery', 84, 26);
    m.vec('jerab', 55, 48, 0, { on: false });
    na(
      m,
      'lampa_ulice',
      [
        [60, 40],
        [90, 44]
      ],
      true
    );
    m.pesina([m.w - 16, z], [86, 60], [66, 42], k);
    void K;
  }),
  jih5: D(118, 88, (m, K, po, h) => {
    const z = cesta(m);
    m.vec('studna', 46, 30);
    klic(m, 48, 33);
    m.vec('lampa_ulice', 43, 32, 0, { on: true });
    na(m, 'sudy_voda', [
      [41, 34],
      [50, 30]
    ]);
    m.vec('palma_venku', 39, 28);
    m.vec('stan', 30, 30);
    // moc rovný písek: čerstvě uhrabaný čtverec
    m.sp.rect(34, 38, 62, 52, 1, 250, 0.4);
    m.vec('velbloud', 60, 30);
    m.vec('vyveska', 74, 54);
    na(m, 'skala', [
      [20, 18],
      [26, 16],
      [70, 16],
      [78, 20],
      [84, 34]
    ]);
    if (po && h.v !== 1)
      bok(m, () =>
        na(m, 'stan', [
          [56, 24],
          [62, 26]
        ])
      );
    m.pesina([m.w - 16, z], [80, 60], [66, 42], [50, 35]);
    m.poli('saxaul', q(4, 4, m.w - 4, z - 2), 14);
  }),
  // ——— Ukrajina ———
  ukraj0: D(112, 86, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'chalupa', 40, 18, TEPLO, { ruin: 0.1 }),
      k = kDomu(m, b, 1, 4);
    mrizka(m, 'vcelin', 24, 34, 4, 4, 5, 4.4, 0, { sance: 0.95 });
    mrizka(m, 'jablon', 56, 20, 5, 6, 7, 6.4, 0, { sance: 0.9 });
    m.vec('lucerna', k[0] - 4, k[1], 0, { on: true });
    m.vec('lavicka', k[0] + 4, k[1] - 1);
    m.vec('studna', 32, 24);
    m.plot('plot_latkovy', 18, 12, 96, 58, { mezery: [{ s: 'S', a: 48, w: 5 }] });
    if (po) bok(m, () => na(m, 'svicky', [[k[0] - 2, k[1] + 1]], true));
    m.pesina([m.w - 16, z], [76, 64], [50, 60], [48, 44], k);
    m.poli('slunecnice', q(4, 62, 80, z - 1), 8);
  }),
  ukraj1: D(120, 90, (m, K, po, h) => {
    const z = cesta(m, false),
      on = !po || h.v === 0;
    m.vec('ruske_kolo', 40, 22, 0, { on });
    m.vec('kolotoc', 54, 28);
    m.vec('stanek', 60, 34, 0, { on });
    klic(m, 59, 38);
    na(m, 'houpacka', [
      [28, 34],
      [33, 34]
    ]);
    na(
      m,
      'kiosek',
      [
        [48, 36],
        [72, 30]
      ],
      on
    );
    m.vec('jeviste', 80, 22, 0, { on });
    na(
      m,
      'girlanda',
      [
        [50, 42],
        [66, 42],
        [36, 42],
        [66, 26]
      ],
      on
    );
    na(m, 'automat_voda', [[44, 38]], on);
    m.vec('telefon_boudy', 74, 36, 0, { on: false });
    m.vec('kvas', 66, 34);
    mrizka(m, 'lavicka', 77, 30, 3, 2, 3.4, 2.4, PI);
    m.dlazba(24, 16, 92, 48, 240);
    m.plot('plot', 18, 8, 98, 54, { mezery: [{ s: 'S', a: 62, w: 7 }] });
    m.vec('stela_mesto', 74, 58, 0, { on });
    m.pesina([m.w - 16, z], [80, 64], [66, 56], [60, 42]);
    les(m, K, 26);
  }),
  ukraj2: D(108, 84, (m, K, po) => {
    const z = cesta(m, false);
    m.dlazba(20, 28, 88, 48, 250);
    na(
      m,
      'dum_stary',
      [
        [26, 22],
        [32, 22],
        [64, 22],
        [70, 22],
        [76, 22]
      ],
      false
    );
    const b = dum(m, 'mestan', 38, 15, 0, { ruin: 0.2, n: 1 }),
      k = kDomu(m, b, 1, 3);
    dum(m, 'mestan', 50, 15, TEPLO, { ruin: 0.2, n: 1 });
    na(
      m,
      'lucerna',
      [
        [k[0] - 3, k[1]],
        [k[0] + 5, k[1]],
        [66, 34],
        [30, 34]
      ],
      true
    );
    na(
      m,
      'svicky',
      [
        [k[0] - 1, k[1]],
        [k[0] + 2, k[1]]
      ],
      true
    );
    na(m, 'lavicka', [
      [52, 36],
      [58, 36]
    ]);
    m.vec('kasna', 70, 40);
    m.vec('piano', 34, 32);
    m.vec('vyveska', k[0] + 3, k[1] - 1);
    if (po)
      bok(m, () =>
        na(m, 'girlanda', [
          [50, 33],
          [58, 40]
        ])
      );
    m.pesina([m.w - 16, z], [78, 56], [62, 42], k);
    m.poli('topol', q(4, 48, 80, z - 2), 10);
    les(m, K, 16);
  }),
  ukraj3: D(118, 92, (m, K, po, h) => {
    const z = cesta(m, false);
    dum(m, 'hangar', 24, 14, po ? TEPLO : 0, { ruin: 0.1 });
    dum(m, 'hangar', 50, 14, po ? TEPLO : 0, { ruin: 0.1 });
    // stupeň na podvozku před vraty
    m.vec('stupen_rakety', 44, 35);
    m.vec('stupen_rakety', 54, 35);
    klic(m, 49, 39);
    m.vec('pomnik_raketa', 80, 26, 0, { on: true });
    na(
      m,
      'reflektor',
      [
        [34, 34],
        [66, 34]
      ],
      !po
    );
    if (po && h.v === 0) bok(m, () => rozbij(m, 'stupen_rakety', 49, 35, 2));
    m.kolej(20, 44, 96, 44);
    m.vec('vagon_nakladni', 78, 44, 0, { free: true });
    m.sp.rect(24, 28, 74, 42, 0, 230, 0.6);
    m.vec('jerab_vez', 88, 40, 0, { on: false });
    m.plot('plot', 14, 8, 100, 56, { mezery: [{ s: 'S', a: 54, w: 7 }] });
    m.vec('boudicka_straz', 66, 60, 0, { on: true });
    m.pesina([m.w - 16, z], [76, 66], [58, 58], [51, 42]);
    les(m, K, 14);
  }),
  ukraj4: D(120, 88, (m, K, po, h) => {
    const z = cesta(m);
    m.sp.rect(16, 24, 100, 46, 1, 255, 2);
    na(
      m,
      'zil',
      [
        [26, 34, 0.1],
        [40, 37, -0.15]
      ],
      false,
      true
    );
    m.vec('kamaz', 56, 33, 0.12, { broken: true });
    m.vec('zil', 70, 36, 0, { on: true });
    na(m, 'kamaz', [[86, 34, 0.2]], false, true);
    m.vec('zil', 99, 37, -0.1, { broken: true });
    klic(m, 70, 41);
    na(m, 'pytle', [
      [48, 42],
      [34, 42],
      [78, 42]
    ]);
    na(m, 'krabice', [
      [62, 42],
      [64, 43],
      [52, 43]
    ]);
    m.vec('sudy_nafty', 90, 42);
    m.voda(36, 48, 46, 53, false, 'kaluz');
    m.voda(60, 47, 66, 51, false, 'kaluz');
    m.pas('slunecnice', 16, 16, 100, 16, 4.6, 0, { sance: 0.8 });
    m.pas('slunecnice', 16, 20, 100, 20, 4.6, 0, { sance: 0.8 });
    if (!po) bok(m, () => m.vec('traktor', 98, 46, 2.5));
    else
      bok(m, () => {
        if (h.v === 1) {
          // korby jsou prázdné
          pryc(m, 'krabice', 60, 43, 3, false);
          pryc(m, 'pytle', 50, 42, 3, false);
        } else if (h.ok) {
          pryc(m, 'zil', 70, 36);
          m.pesina([74, 38], [84, 48], [88, 58], [m.w - 16, z]);
        } else pryc(m, 'krabice', 60, 43, 3, false);
      });
    m.pesina([m.w - 16, z], [86, 58], [72, 43]);
    m.poli('topol', q(2, 2, m.w - 2, 10), 12);
  }),
  ukraj5: D(116, 90, (m, K, po) => {
    const z = cesta(m);
    m.plot('zidka_kamen', 26, 10, 82, 50, { mezery: [{ s: 'S', a: 48, w: 6 }] });
    const b = dum(m, 'kostel', 38, 14, TEPLO, { ruin: 0 }),
      k = kDomu(m, b, 3, 7);
    m.vec('zvonice', 60, 20, 0, { on: true });
    dum(m, 'chalupa', 68, 24, TEPLO);
    // hromada pušek před branou
    na(m, 'stojan_zbrani', [
      [45, 54],
      [57, 54],
      [43, 55]
    ]);
    na(m, 'krabice', [
      [59, 55],
      [41, 54]
    ]);
    na(
      m,
      'svicky',
      [
        [46, 40],
        [54, 40],
        [48, 46],
        [53, 46]
      ],
      true
    );
    na(
      m,
      'hrob',
      [
        [30, 40],
        [33, 40],
        [30, 44],
        [33, 44],
        [36, 42]
      ],
      po
    );
    m.vec('studna', 66, 40);
    na(m, 'skala', [
      [16, 20],
      [18, 34],
      [92, 20],
      [94, 34],
      [20, 48]
    ]);
    m.pesina([m.w - 16, z], [76, 64], [51, 58], [51, 46], k);
    m.poli('smrk', q(2, 2, m.w - 2, 9), 20);
    m.poli('smrk', q(86, 8, m.w - 2, z - 14), 16);
  }),
  // ——— Pobaltí ———
  pobalti0: D(110, 84, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'chalupa', 42, 24, TEPLO, { ruin: 0.05 }),
      k = kDomu(m, b, 0, 4);
    na(
      m,
      'antenky',
      [
        [34, 24],
        [54, 26],
        [38, 38],
        [60, 34],
        [30, 32],
        [50, 18],
        [40, 18],
        [64, 24]
      ],
      true
    );
    m.vec('vysilacka', k[0] + 4, k[1] - 1, 0, { on: true });
    m.vec('generator', k[0] - 5, k[1]);
    // dráty mezi stromy hlídají drobná světýlka
    na(
      m,
      'girlanda',
      [
        [46, 40],
        [58, 42]
      ],
      po
    );
    m.pesina([m.w - 16, z], [76, 58], [58, 46], k);
    m.poli('borovice', q(4, 4, m.w - 4, 18), 30);
    m.poli('borovice', q(4, 18, 28, z - 4), 22);
    m.poli('borovice', q(68, 16, m.w - 2, z - 14), 24);
    void K;
  }),
  pobalti1: D(116, 88, (m, K, po, h) => {
    const z = cesta(m);
    // duny přes domy: haldy písku a z nich koukají střechy
    m.sp.rect(4, 4, 100, 60, 1, 200, 4);
    dum(m, 'chalupa', 26, 18, 0, { ruin: 0.8 });
    dum(m, 'chalupa', 58, 16, 0, { ruin: 0.9 });
    const b = dum(m, 'chalupa', 42, 24, po ? 0 : TEPLO, { ruin: 0.15 }),
      k = kDomu(m, b, 0, 3);
    m.voda(0, 0, m.w, 8, m.E.led!);
    for (const [x, y, a] of [
      [25, 19, 0.3],
      [37, 23, -0.5],
      [31, 16, 0.1],
      [57, 17, 0.2],
      [69, 21, -0.4],
      [63, 14, 0],
      [41, 25, 0.5],
      [53, 28, -0.3]
    ])
      m.vec('duna', x, y, a, { free: true });
    na(m, 'duna', [
      [14, 32, 0.6],
      [30, 40, 0.1],
      [70, 34, -0.2]
    ]);
    na(m, 'lodka', [
      [74, 14, 0.5],
      [84, 12, 0.2]
    ]);
    // duna se převalila přes práh
    if (po && h.v === 1) bok(m, () => m.vec('duna', k[0], k[1] - 1, 0.2, { free: true }));
    m.vec('vyveska', 74, 44);
    na(m, 'site', [
      [80, 22],
      [86, 24]
    ]);
    m.pas('zidka_kamen', 20, 46, 34, 46, 3.4, 0, { sance: 0.6 });
    m.vec('lucerna', k[0] + 5, k[1] + 4, 0, { on: true });
    m.pesina([m.w - 16, z], [80, 60], [60, 46], k);
    m.poli('borovice', q(60, 40, m.w - 2, z - 12), 12);
    m.poli('ker', q(4, 46, 60, z - 2), 14);
  }),
  pobalti2: D(108, 84, (m, K, po, h) => {
    const z = cesta(m, false),
      b = dum(m, 'kostel', 44, 14, po && h.v === 0 ? 0 : TEPLO, { ruin: 0 }),
      k = kDomu(m, b, 3, 5);
    m.vec('vez_cihlova', 36, 22, 0, { on: true });
    na(
      m,
      'lucerna',
      [
        [k[0] - 5, k[1] + 2],
        [k[0] + 5, k[1] + 2],
        [k[0] - 5, k[1] + 9],
        [k[0] + 5, k[1] + 9]
      ],
      true
    );
    na(m, 'hrob', [
      [62, 24],
      [65, 24],
      [68, 24],
      [71, 24],
      [62, 28],
      [65, 28],
      [68, 28]
    ]);
    m.plot('zidka_kamen', 26, 8, 78, 46, { mezery: [{ s: 'S', a: 48, w: 7 }] });
    na(m, 'lavicka', [
      [k[0] - 7, k[1] + 4],
      [k[0] + 7, k[1] + 4]
    ]);
    na(
      m,
      'dum_stary',
      [
        [86, 24],
        [92, 26]
      ],
      false
    );
    if (po)
      bok(m, () =>
        na(
          m,
          'svicky',
          [
            [k[0] - 2, k[1] + 3],
            [k[0] + 3, k[1] + 3]
          ],
          true
        )
      );
    m.pesina([m.w - 16, z], [74, 58], [52, 50], k);
    m.poli('vrba', q(4, 4, m.w - 4, z - 2), 12);
    les(m, K, 14);
  }),
  pobalti3: D(118, 88, (m, K, po, h) => {
    const z = cesta(m, false);
    // obří bazén s cvičnou ponorkou
    m.dlazba(22, 14, 78, 44, 250);
    // vypuštěný bazén: na dně stojí ponorka na suchu
    if (h.v === 2) m.drzi(26, 18, 74, 34);
    else m.voda(26, 18, 74, 34, false, 'bazen');
    m.vec('ponorka', 50, 26, 0, { on: !po, free: true });
    m.pas('zabradli', 28, 36.5, 72, 36.5, 4, 0, { sance: 0.9 });
    klic(m, 52, 40);
    dum(m, 'skola', 82, 14, 0, { dir: 1, ruin: 0.25 });
    na(
      m,
      'reflektor',
      [
        [20, 22],
        [20, 38]
      ],
      !po
    );
    m.vec('radar', 28, 50, 0, { on: false });
    m.vec('sibenice_vlajka', 60, 46, 0, { on: false });
    // periskop vymontovaný z cvičné ponorky
    m.vec('periskop_dvur', 56, 41, 0);
    na(m, 'kotva', [
      [44, 46],
      [68, 46]
    ]);
    mrizka(m, 'prekazky', 26, 58, 5, 1, 6, 1);
    m.pesina([m.w - 16, z], [80, 60], [62, 50], [54, 42]);
    les(m, K, 14);
  }),
  pobalti4: D(118, 90, (m, K, po, h) => {
    const z = cesta(m);
    for (const [a, b, c, d] of [
      [6, 10, 34, 28],
      [58, 8, 90, 24],
      [10, 40, 30, 58],
      [52, 46, 74, 58],
      [40, 14, 52, 24],
      [80, 34, 98, 46]
    ])
      m.voda(a, b, c, d, m.E.led!);
    klic(m, 44, 32);
    // řada luceren vede dovnitř, poslední stojí moc nízko
    na(
      m,
      'lucerna',
      [
        [90, 60],
        [80, 54],
        [70, 42],
        [60, 36],
        [52, 33]
      ],
      true
    );
    m.vec('svicky', 40, 32, 0, { on: true });
    na(m, 'kufr', [
      [38, 34],
      [40, 35],
      [42, 35]
    ]);
    na(m, 'raselina', [
      [36, 36],
      [48, 38],
      [56, 30]
    ]);
    na(m, 'chodnik_prkna', [
      [66, 39],
      [57, 34],
      [49, 33]
    ]);
    m.poli('rakosi', q(4, 6, 100, 62), 60);
    na(m, 'briza', [
      [36, 30],
      [54, 28],
      [76, 30],
      [32, 34],
      [46, 44],
      [78, 50]
    ]);
    if (po && h.v === 1) bok(m, () => pryc(m, 'kufr', 40, 35, 3, false));
    // lucerny teď vedou po suchu a do bažiny už nesvítí žádná
    if (po && h.v !== 1) bok(m, () => pryc(m, 'lucerna', 60, 38, 4, false));
    if (po && h.v !== 1)
      bok(m, () =>
        na(
          m,
          'lucerna',
          [
            [40, 60],
            [52, 62],
            [64, 62]
          ],
          true
        )
      );
    m.pesina([m.w - 16, z], [84, 58], [70, 40], [46, 34]);
    void K;
  }),
  // ——— Kavkaz ———
  kavkaz0: D(110, 86, (m, K, po) => {
    const z = cesta(m);
    m.vec('vez_svan', 40, 20, 0, { on: true });
    m.vec('vez_svan', 58, 18, 0, { on: true });
    dum(m, 'mestan', 46, 14, TEPLO, { ruin: 0.1, n: 1 });
    na(
      m,
      'stul_hostina',
      [
        [41, 33],
        [45, 33],
        [49, 33],
        [53, 33],
        [57, 33]
      ],
      true
    );
    na(
      m,
      'girlanda',
      [
        [43, 31],
        [55, 31]
      ],
      true
    );
    klic(m, 49, 37);
    na(m, 'sudy_vino', [
      [36, 33],
      [62, 33]
    ]);
    m.vec('ohniste', 34, 36, 0, { on: true });
    for (let j = 0; j < 3; j++) m.pas('vinice', 70, 22 + j * 4, 92, 22 + j * 4, 4.6, 0, { sance: 0.9 });
    na(m, 'skala', [
      [24, 14],
      [28, 10],
      [36, 8],
      [70, 10],
      [80, 12],
      [18, 24],
      [16, 36]
    ]);
    if (po)
      bok(m, () =>
        na(
          m,
          'svicky',
          [
            [43, 36],
            [55, 36]
          ],
          true
        )
      );
    m.pesina([m.w - 16, z], [74, 58], [58, 46], [50, 39]);
    les(m, K, 16);
  }),
  kavkaz1: D(116, 88, (m, K, po) => {
    const z = cesta(m, false),
      b = dum(m, 'laborator', 50, 14, po ? 0 : MRAZ, { ruin: 0.4 }),
      k = kDomu(m, b, 1, 4);
    // klece v řadách, všechny otevřené
    mrizka(m, 'klec_ven', 24, 22, 3, 5, 6, 6, 0, { sance: 0.95, broken: true });
    na(m, 'palma_venku', [
      [44, 20],
      [20, 14],
      [46, 36],
      [84, 26],
      [80, 40],
      [30, 54]
    ]);
    na(m, 'houpacka', [[k[0] + 12, k[1] + 4]]);
    m.vec('kasna', 66, 46);
    na(m, 'lampa_ulice', [[k[0] - 4, k[1] + 2]], !po);
    na(m, 'lampa_ulice', [[70, 54]], false);
    m.pas('cypris', 78, 14, 78, 52, 6);
    m.pesina([m.w - 16, z], [82, 60], [66, 40], k);
    m.poli('moruse', q(4, 8, 48, z - 2), 18);
    m.poli('ker', q(4, 8, m.w - 4, z - 2), 26);
    void K;
  }),
  kavkaz2: D(122, 92, (m, K, po) => {
    const z = cesta(m);
    m.voda(0, 0, m.w, 48, false);
    // ulice na kůlech: věže a chodníky nad vodou
    for (const [x, y] of [
      [34, 24],
      [64, 17],
      [84, 28]
    ])
      m.vec('vrtna_vez', x, y, 0, { on: true, free: true });
    for (let i = 0; i < 6; i++) m.molo(52, 46 - i * 8 + 0);
    klic(m, 52, 24);
    m.vec('barel', 53, 27, 0, { on: true, free: true });
    m.vec('budka', 55, 34, 0, { free: true });
    m.vec('lodka', 62, 40, 0.3, { free: true });
    na(
      m,
      'pumpa',
      [
        [26, 58],
        [84, 58]
      ],
      !po
    );
    na(m, 'sudy_ropy', [
      [44, 54],
      [46, 55],
      [62, 54]
    ]);
    na(
      m,
      'lucerna',
      [
        [49, 52],
        [56, 52]
      ],
      true
    );
    m.vec('ropovod', 40, 62);
    m.vec('ropovod', 44, 62);
    m.vec('kufr', 58, 53, 0.4);
    m.vec('sudy_nafty', 39, 57, 0.2);
    m.pesina([m.w - 16, z], [84, 66], [58, 56], [52, 51]);
    void K;
  }),
  kavkaz3: D(112, 88, (m, K, po, h) => {
    const z = cesta(m);
    na(m, 'skala', [
      [18, 16],
      [22, 12],
      [30, 10],
      [38, 12],
      [58, 10],
      [66, 12],
      [74, 14],
      [82, 18],
      [14, 28],
      [88, 28],
      [90, 40],
      [12, 40]
    ]);
    m.plot('zidka_kamen', 28, 20, 58, 40, { mezery: [{ s: 'S', a: 42, w: 4 }] });
    dum(m, 'chalupa', 62, 22, TEPLO, { ruin: 0.2 });
    m.vec('ohniste', 46, 45, 0, { on: true });
    klic(m, 48, 46);
    na(m, 'stoh', [
      [34, 26],
      [38, 26]
    ]);
    na(m, 'zvon', [
      [31, 42],
      [56, 42]
    ]);
    m.vec('kmen', 42, 48, 0.1);
    na(m, 'lucerna', [[60, 44]], true);
    if (po) bok(m, () => (h.v === 0 && h.ok ? pryc(m, 'ohniste', 46, 45) : na(m, 'svicky', [[50, 43]], true)));
    m.pesina([m.w - 16, z], [82, 64], [66, 54], [51, 48]);
    m.poli('ker', q(6, 44, m.w - 4, z - 2), 14);
    m.poli(K.strom, q(66, 44, m.w - 2, z - 12), 8);
  }),
  kavkaz4: D(118, 90, (m, K, po) => {
    const z = cesta(m);
    m.voda(10, 0, 100, 30, m.E.led!);
    for (const x of [40, 58]) {
      m.vec('molo', x, 34, 0, { free: true });
    }
    na(m, 'kufr', [
      [36, 42],
      [38, 42],
      [42, 43],
      [44, 42],
      [56, 42],
      [60, 43]
    ]);
    klic(m, 49, 42);
    m.vec('stul', 53, 40);
    m.vec('lucerna', 46, 39, 0, { on: true });
    m.vec('lodka', 70, 34, 0.4, { broken: true });
    dum(m, 'mestan', 66, 38, po ? 0 : TEPLO, { ruin: 0.2, n: 1 });
    na(m, 'skala', [
      [24, 36],
      [28, 40],
      [20, 44],
      [84, 34],
      [90, 38],
      [96, 34]
    ]);
    na(m, 'palma_venku', [
      [34, 48],
      [60, 52],
      [82, 48]
    ]);
    m.vec('vyveska', 76, 58);
    m.pesina([m.w - 16, z], [84, 64], [60, 54], [51, 44]);
    m.poli('cypris', q(6, 46, m.w - 4, z - 2), 14);
    void K;
  }),
  kavkaz5: D(118, 92, (m, K, po, h) => {
    const z = cesta(m);
    // údolí mezi dvěma stanicemi, lano přes propast
    m.voda(44, 0, 56, 50, false);
    // dvě stanice proti sobě a mezi nimi jedno lano; dokud nejede, visí kabina uprostřed nad propastí
    m.vec('lanovka', 70, 32, 0, { on: true, txt: 'k zapadu' });
    klic(m, 72, 37);
    m.vec('lanovka', 30, 32, 0, { on: po && h.v !== 1, txt: 'k vychodu' });
    m.vec('lano_udoli', 50, 32, 0, { on: !po, free: true, txt: po && h.v !== 1 ? 'jede' : 'visi' });
    na(m, 'skala', [
      [40, 10],
      [40, 20],
      [40, 26],
      [40, 42],
      [60, 10],
      [60, 20],
      [60, 26],
      [20, 24],
      [16, 18],
      [86, 20],
      [92, 30],
      [84, 12]
    ]);
    m.vec('kiosek', 78, 40, 0, { on: true });
    na(m, 'lavicka', [
      [74, 46],
      [66, 46]
    ]);
    na(m, 'lampa_ulice', [[80, 50]], true);
    na(
      m,
      'svicky',
      [
        [64, 42],
        [66, 43]
      ],
      !po
    );
    dum(m, 'mestan', 86, 38, TEPLO, { ruin: 0.1, n: 1 });
    m.pesina([m.w - 16, z], [90, 64], [74, 44]);
    les(m, K, 22);
  }),
  // ——— Kazachstán ———
  kazach0: D(120, 90, (m, K, po, h) => {
    const z = cesta(m);
    dum(m, 'jurta', 34, 24, TEPLO);
    dum(m, 'jurta', 44, 19, TEPLO);
    dum(m, 'jurta', 54, 24, TEPLO);
    klic(m, 47, 34);
    m.vec('ohniste', 44, 33, 0, { on: true });
    m.plot('plot_latkovy', 64, 20, 90, 42, { mezery: [{ s: 'W', a: 28, w: 6 }] });
    if (po)
      bok(m, () =>
        na(
          m,
          'velbloud',
          (
            [
              [70, 28],
              [76, 32],
              [82, 26],
              [74, 37]
            ] as [number, number][]
          ).slice(0, h.ok ? 4 : 2)
        )
      );
    else bok(m, () => m.vec('velbloud', 92, 52, 0.6));
    na(m, 'vuz', [[36, 38]]);
    na(m, 'koberce', [
      [58, 34],
      [30, 32]
    ]);
    m.vec('sudy_voda', 40, 36);
    m.pesina([m.w - 16, z], [84, 62], [60, 46], [49, 36]);
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 16);
    void K;
  }),
  kazach1: D(126, 94, (m, K, po) => {
    const z = cesta(m);
    m.vec('kapsle', 48, 32, 0, { on: !po });
    m.vec('padak', 38, 26);
    klic(m, 50, 36);
    m.sp.blob(48, 33, 6, 3, 220);
    // brázda, kudy dopadla
    m.sp.rect(48, 24, 52, 34, 3, 160, 2);
    // stopy končí po dvaceti krocích
    na(m, 'svicky', [[60, 44]], true);
    m.vec('vlajky', 56, 26);
    m.vec('radar', 96, 20, 0, { on: false });
    m.vec('rampa', 18, 14, 0, { on: false });
    m.pesina([m.w - 16, z], [88, 66], [66, 50], [52, 38]);
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 20);
    void K;
  }),
  kazach2: D(124, 92, (m, K, po) => {
    const z = cesta(m);
    m.sp.rect(4, 4, 110, 66, 1, 170, 5);
    m.vec('lod', 42, 28, 0.08, { on: po, broken: true });
    m.vec('vrak_lode', 78, 20, -0.2, { broken: true });
    m.vec('vrak_lode', 88, 46, 0.35, { broken: true });
    klic(m, 46, 36);
    m.vec('kotva', 56, 34);
    m.vec('molo', 24, 44, 0, {});
    na(m, 'sul_hromada', [
      [30, 38],
      [62, 26],
      [66, 40]
    ]);
    na(m, 'velbloud', [
      [60, 48],
      [64, 50]
    ]);
    if (!po) bok(m, () => m.vec('stan', 70, 34));
    m.vec('lucerna', 52, 38, 0, { on: true });
    m.pesina([m.w - 16, z], [92, 66], [66, 52], [49, 38]);
    m.poli('saxaul', q(4, 4, m.w - 4, z - 2), 16);
    void K;
  }),
  kazach3: D(122, 92, (m, K, po) => {
    const z = cesta(m),
      L: P2[] = [
        [26, 18],
        [44, 18],
        [62, 18],
        [26, 38],
        [62, 38]
      ];
    // domky jako kulisy a lidé, kteří se nehýbou
    for (const [x, y] of L) dum(m, 'chalupa', x, y, TEPLO, { ruin: 0.2 });
    m.vec('stul_hostina', 50, 36, 0, { on: true });
    na(m, 'figurina', [
      [47, 34.5, 0],
      [50, 34, 0],
      [53, 34.5, 0],
      [47, 38, PI],
      [53, 38, PI]
    ]);
    klic(m, 50, 41);
    na(m, 'figurina', [
      [36, 32, 0.8],
      [41, 30, 0.8],
      [58, 32, 0.8],
      [66, 33, 0.8],
      [72, 32, 0.8],
      [38, 52, 2.4],
      [58, 53, 2.4],
      [74, 52, 0.8],
      [30, 53, 0.8],
      [66, 56, 0.8]
    ]);
    m.vec('ziguli', 78, 28, PI / 2);
    m.vec('autobus', 82, 46, PI / 2, { on: false });
    na(
      m,
      'lampa_ulice',
      [
        [44, 46],
        [70, 46]
      ],
      true
    );
    m.vec('hlidkova_vez', 96, 18, 0, { on: false });
    na(m, 'cedule_zareni', [
      [88, 60],
      [96, 56]
    ]);
    // jedno místo u stolu je volné; kdo si sedl, ten po sobě židli nezasunul
    if (po) bok(m, () => m.vec('zidle', 51, 40, 2.6));
    else m.vec('zidle', 50, 38, PI);
    m.pesina([m.w - 16, z], [84, 62], [60, 48], [52, 43]);
    void K;
  }),
  kazach4: D(114, 88, (m, K, po) => {
    const z = cesta(m);
    mrizka(m, 'jablon', 24, 16, 9, 5, 6.6, 6, 0, { sance: 0.92 });
    dum(m, 'chalupa', 86, 22, TEPLO, { ruin: 0.05 });
    m.vec('vuz', 52, 50, 0.1);
    na(m, 'krabice', [
      [46, 50],
      [47, 52],
      [58, 50],
      [59, 51]
    ]);
    klic(m, 53, 54);
    na(m, 'skala', [
      [10, 8],
      [18, 6],
      [30, 5],
      [44, 6],
      [60, 5],
      [74, 7],
      [90, 6]
    ]);
    na(
      m,
      'lucerna',
      [
        [62, 52],
        [44, 53]
      ],
      true
    );
    m.vec('stanek_melouny', 70, 52, 0, { on: true });
    if (po) bok(m, () => na(m, 'girlanda', [[53, 58]]));
    m.pesina([m.w - 16, z], [84, 64], [56, 56]);
    void K;
  }),
  kazach5: D(126, 94, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'gastronom', 40, 26, TEPLO, { ruin: 0.05, name: 'ПОЧТА', p: 1, n: 1 }),
      k = kDomu(m, b, 1, 4);
    na(m, 'schranka', [
      [k[0] - 3, k[1] - 1],
      [k[0] - 5, k[1] - 1]
    ]);
    m.vec('sibenice_vlajka', k[0] + 6, k[1], 0, { on: false });
    m.vec('lampa_ulice', k[0] + 3, k[1] + 1, 0, { on: true });
    m.pas('sloup', 6, 20, 116, 20, 14);
    na(m, 'kolo', [[k[0] + 9, k[1] + 1]]);
    m.vec('lavicka', k[0] - 9, k[1]);
    m.pesina([m.w - 16, z], [90, 66], [k[0] + 8, k[1] + 8], k);
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 12);
    if (po) bok(m, () => na(m, 'svicky', [[k[0] - 4, k[1] + 2]], true));
    void K;
  }),
  // ——— Střední Asie ———
  asie0: D(114, 88, (m, K, po, h) => {
    const z = cesta(m);
    m.dlazba(30, 20, 72, 50, 250);
    m.vec('medresa', 50, 14, 0, { on: true });
    m.plot('zidka_kamen', 28, 18, 76, 52, {
      mezery: [
        { s: 'S', a: 48, w: 7 },
        { s: 'E', a: 32, w: 4 }
      ]
    });
    m.vec('studna', 50, 32);
    klic(m, 52, 36);
    na(m, 'velbloud', [
      [36, 30],
      [38, 36],
      [35, 42],
      [64, 44],
      [68, 40]
    ]);
    na(
      m,
      'bazar',
      [
        [64, 28],
        [68, 28]
      ],
      true
    );
    na(m, 'koberce', [
      [40, 25],
      [60, 25]
    ]);
    na(m, 'dzbany', [
      [46, 30],
      [55, 31]
    ]);
    m.vec('cajovna', 60, 46, 0, { on: true });
    if (po)
      bok(m, () => {
        if (!h.zle) return void m.vec('kasna', 44, 40);
        // stěna se svezla i se studnou a karavana šla hledat vodu jinam
        pryc(m, 'studna', 50, 32);
        m.vec('sut_velka', 50, 32, 0, { free: true });
        pryc(m, 'velbloud', 36, 32, 3);
        pryc(m, 'bazar', 68, 28);
        m.pesina([60, 36], [76, 34], [92, 30], [m.w, 24]);
        m.pesina([62, 38], [78, 36], [94, 33], [m.w, 28]);
      });
    na(
      m,
      'svicky',
      [
        [47, 48],
        [56, 48]
      ],
      true
    );
    m.pesina([m.w - 16, z], [78, 64], [52, 58], [52, 40]);
    m.poli('moruse', q(4, 4, m.w - 4, z - 2), 12);
    void K;
  }),
  asie1: D(120, 94, (m, K, po, h) => {
    const z = cesta(m);
    m.krater(46, 32, 12);
    m.vec('jama_ohen', 46.5, 32.5, 0, { on: true, free: true });
    klic(m, 58, 42);
    m.vec('vysilacka', 60, 40, 0, { on: !po || h.v === 1 });
    kruh(m, 'skala', 46, 32, 17, 13, { sance: 0.6, R2: 15 });
    m.vec('stan', 72, 40);
    na(m, 'cedule_zareni', [[70, 52]]);
    m.sp.blob(46, 32, 20, 3, 210);
    m.pesina([m.w - 16, z], [84, 66], [62, 45]);
    m.poli('saxaul', q(4, 4, m.w - 4, z - 2), 18);
    void K;
  }),
  asie2: D(108, 84, (m, K, po) => {
    const z = cesta(m);
    m.vec('minaret', 30, 20, 0, { on: true });
    m.plot('zidka_kamen', 36, 14, 76, 44, { mezery: [{ s: 'S', a: 50, w: 5 }] });
    m.voda(48, 22, 62, 30, false);
    na(m, 'moruse', [
      [42, 20],
      [42, 28],
      [68, 20],
      [70, 30],
      [44, 36],
      [66, 37]
    ]);
    na(m, 'vinice', [
      [54, 18],
      [59, 18],
      [54, 40]
    ]);
    klic(m, 56, 34);
    m.vec('altan', 64, 27, 0, { on: true });
    na(m, 'koberce', [[50, 34]]);
    na(m, 'dzbany', [[47, 32]]);
    na(
      m,
      'svicky',
      [
        [52, 32],
        [59, 32],
        [46, 40],
        [62, 40]
      ],
      true
    );
    dum(m, 'medresa', 80, 16, po ? TEPLO : 0, { ruin: 0.2 });
    m.pesina([m.w - 16, z], [74, 58], [53, 50], [55, 37]);
    m.poli('topol', q(4, 48, 70, z - 2), 10);
    void K;
  }),
  asie3: D(122, 92, (m, K, po) => {
    const z = cesta(m);
    m.sp.rect(4, 4, 110, 70, 1, 180, 5);
    // kruh stanů, uprostřed velký
    kruh(m, 'bazar', 46, 34, 15, 11, { ry: 'k', on: true, R2: 13, od: 0.5 });
    m.vec('stan_voj', 46, 30, 0, { on: true });
    klic(m, 47, 36);
    na(m, 'koberce', [
      [42, 34],
      [52, 34]
    ]);
    m.vec('ohniste', 50, 39, 0, { on: true });
    na(
      m,
      'girlanda',
      [
        [46, 40],
        [46, 27]
      ],
      !po
    );
    na(m, 'dzbany', [
      [40, 38],
      [54, 32]
    ]);
    if (po)
      bok(m, () =>
        na(m, 'velbloud', [
          [70, 44],
          [74, 46],
          [72, 50]
        ])
      );
    na(m, 'duna', [
      [18, 18, 0.4],
      [80, 20, -0.3],
      [92, 36, 0.2],
      [18, 50, 0.7],
      [96, 52, -0.5]
    ]);
    m.pesina([m.w - 16, z], [86, 64], [62, 50], [49, 38]);
    m.poli('saxaul', q(4, 4, m.w - 4, z - 2), 14);
    void K;
  }),
  asie4: D(114, 90, (m, K, po) => {
    const z = cesta(m);
    na(m, 'skala', [
      [14, 12],
      [20, 8],
      [28, 10],
      [36, 7],
      [56, 7],
      [64, 9],
      [72, 7],
      [82, 11],
      [88, 18],
      [12, 24],
      [16, 38],
      [92, 30],
      [24, 48]
    ]);
    m.vec('kopule', 46, 24, 0, { on: true });
    klic(m, 47, 31);
    m.vec('kopule', 64, 28, 0, { on: po });
    m.vec('antena_talir', 30, 30, 0, { on: true });
    dum(m, 'drevak', 72, 38, 0, { n: 1, p: 1, ruin: 0.3 });
    m.pas('zabradli', 30, 40, 62, 40, 4, 0, { sance: 0.85 });
    na(m, 'lampa_ulice', [[52, 44]], true);
    na(m, 'svicky', [[43, 32]], true);
    m.pesina([m.w - 16, z], [82, 62], [58, 50], [49, 34]);
    m.poli('ker', q(8, 46, m.w - 4, z - 2), 10);
    void K;
  })
};
/** Vysílač kraje: stožár, dům se studiem a kolem to, co v kraji roste a stojí. */
const MISTNI: Record<string, [string, number, number][]> = {
  sever: [
    ['sane_naklad', 62, 36],
    ['ledove_bloky', 30, 38]
  ],
  stred: [
    ['hodiny_ulice', 60, 38],
    ['jablon', 66, 32]
  ],
  povolzi: [
    ['lodka', 29, 42],
    ['mlyn_vetrny', 70, 22]
  ],
  ural: [
    ['panev', 64, 36],
    ['skala', 28, 40]
  ],
  zsibir: [
    ['pumpa', 76, 24],
    ['ropovod', 28, 42]
  ],
  vsibir: [
    ['klady', 28, 38],
    ['klady', 66, 34]
  ],
  jakut: [
    ['kly', 60, 38],
    ['sobi_sane', 28, 40]
  ],
  dalny: [
    ['kotva', 60, 38],
    ['zebra_velryby', 72, 28]
  ],
  jih: [
    ['slunecnice', 28, 42],
    ['altan', 68, 32]
  ],
  ukraj: [
    ['stoh', 66, 32],
    ['slunecnice', 28, 42]
  ],
  pobalti: [
    ['vez_cihlova', 77, 23],
    ['site', 28, 42]
  ],
  kavkaz: [
    ['vez_svan', 77, 24],
    ['skala', 26, 40]
  ],
  kazach: [
    ['velbloud', 62, 40],
    ['koberce', 30, 40]
  ],
  asie: [
    ['minaret', 77, 24],
    ['cajovna', 28, 40]
  ]
};
export const VYSILAC: DefH = D(112, 88, (m, K, po) => {
  const z = cesta(m);
  m.vec('stozar', 44, 22, 0, { on: po });
  const b = dum(m, 'drevak', 52, 20, po ? TEPLO : 0, { n: 1, p: 1, ruin: 0.25, name: 'РАДИО' });
  klic(m, 47, 30);
  m.vec('antena_talir', 32, 28, 0, { on: po });
  m.plot('plot', 24, 12, 82, 46, { mezery: [{ s: 'S', a: 50, w: 6 }] });
  m.vec('boudicka_straz', 60, 50, 0, { on: po });
  na(
    m,
    'lampa_ulice',
    [
      [40, 38],
      [58, 40]
    ],
    po
  );
  m.vec('trafostanice', 72, 38);
  for (const [k, x, y] of MISTNI[m.kraj] || []) m.vec(k, x, y, 0, { on: po });
  if (!po) bok(m, () => m.vec('ohniste', 74, 56, 0, { on: true }));
  m.pesina([m.w - 16, z], [78, 62], [54, 50], [48, 33]);
  void b;
  les(m, K, 30);
});
void ZAR;
