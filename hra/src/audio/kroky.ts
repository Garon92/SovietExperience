// Třetí sada efektů: kroky podle povrchu, šaty a výstroj, dveře, zvuky z dálky, ovládání rádia a zámků, leknutí. Uzavřená funkce, běží i ve vedlejším vlákně.
import type { Rng } from '../core/rng';
import type { Arr } from './dsp';
import type { Dilna, Efekty } from './efekty';
export function krokyKit(H: Dilna): Efekty {
  const { S, N, by, gen, up, bell, modes, grit, rub, voice, thud, cloth, clack, METAL, WOOD } = H,
    { BP, drive, filt, HP, LP, mix, mtof, pink, PK, ring, room, SVF, TAU } = H,
    E = Math.exp,
    sin = Math.sin,
    ns = (s: number, r: Rng) => H.ns(s + 2 / S, r),
    ruz = (s: number, r: Rng) => pink(((s * S) | 0) + 2, r),
    /** Šum přes filtry s obálkou, přičtený od `at`. */
    sum = (o: Arr, at: number, s: number, r: Rng, F: ReturnType<typeof LP>[], f: (t: number) => number, k = 1) =>
      mix(o, by(filt(ns(s, r), F), f), at * S, k),
    /** Kousek místnosti kolem nohou, ať krok nezní jako z krabičky. */
    zem = (o: Arr) => room(o, S, { rt: 0.16, mix: 0.05, size: 0.5, tail: 0.07 }),
    /** Z dálky: výšky sežere vzduch a mezi domy se to párkrát odrazí. */
    dalka = (x: Arr, top: number, k = 0.45, rt = 3.2, tail = 2.2) =>
      room(filt(x, [LP(top, 0.6, S), LP(top * 1.3, 0.6, S), HP(60, 0.7, S)]), S, { rt, mix: k, size: 3, damp: top, tail, pre: 0.05, fade: 0.3 }),
    /** Bublina: tón, který se při prasknutí zvedne. */
    bubl = (o: Arr, at: number, f: number, d: number, k: number, up2 = 0.6) => {
      let p = 0;
      const a = (at * S) | 0;
      for (let j = 0; j < d * S * 6 && a + j < o.length; j++) {
        p += (TAU * f * (1 + (up2 * j) / S / d / 6)) / S;
        o[a + j] += k * E(-j / S / d) * sin(p) * Math.min(1, j / 20);
      }
    },
    /** Pata a špička: `f(at, síla)` dvakrát krátce po sobě. */
    pataSpicka = (r: Rng, f: (at: number, k: number) => void, d = 0.075) => {
      f(0.002, 1);
      f(d * r.f(0.8, 1.25), r.f(0.45, 0.7));
    },
    stere = (x: Arr): Arr[] => [x];
  return {
    // ——— kroky ———
    // hluboký sníh: noha se propadne, sníh pod ní zavrže a pak se vytáhne ven
    krok_hluboky: [
      8,
      -27,
      r => {
        const o = N(0.62),
          v = r.f(0.86, 1.16);
        grit(o, 0, 0.24 * v, 130, r, [320, 2500], [0.001, 0.006], 1, x => (1 - x) ** 0.5 * Math.min(1, x * 5));
        mix(o, rub(0.26, r, t => 120 + 260 * t, t => bell(t, 0.13, 0.05), [[680 * v, 8, 0.06], [1240 * v, 9, 0.04]], 0.35), 0.03 * S, 0.42); // prettier-ignore
        sum(o, 0, 0.3, r, [LP(520, 0.7, S)], t => bell(t, 0.07, 0.05), 0.9);
        grit(o, 0.3 * v, 0.2, 60, r, [700, 3400], [0.0008, 0.004], 0.5);
        thud(o, 0.05, 74, 0.03, 0.3);
        return zem(filt(o, [LP(4600, 0.6, S)]));
      }
    ],
    krok_asfalt: [
      8,
      -28,
      r => {
        const o = N(0.24),
          k = r.f(0.9, 1.12);
        pataSpicka(r, (at, v) => {
          thud(o, at, 104 * k, 0.016, 0.5 * v);
          sum(o, at, 0.05, r, [BP(1500 * k, 0.6, S)], t => E(-t / 0.008) * v, 0.8);
          grit(o, at + 0.004, 0.07, 14, r, [1600, 5200], [0.0004, 0.0014], 0.32 * v);
        });
        return zem(filt(o, [LP(6400, 0.6, S)]));
      }
    ],
    // mokrý asfalt: podrážka plácne, voda odstříkne a pár kapek spadne zpátky
    krok_mokro: [
      8,
      -27,
      r => {
        const o = N(0.42),
          k = r.f(0.9, 1.1);
        pataSpicka(r, (at, v) => {
          thud(o, at, 98 * k, 0.017, 0.42 * v);
          sum(o, at, 0.09, r, [BP(2300 * k, 0.55, S)], t => up(t, 0.004) * E(-t / 0.018) * v, 0.75);
          for (let i = 0; i < 9; i++) bubl(o, at + 0.01 + r() ** 1.6 * 0.2, r.f(900, 3600), r.f(0.002, 0.006), 0.13 * v * r());
        });
        return zem(filt(o, [LP(7200, 0.6, S), PK(3400, 0.8, -2.5, S)]));
      }
    ],
    // mělká voda: šplouchnutí, bublinky, noha se vynoří
    krok_voda: [
      6,
      -25,
      r => {
        const o = N(0.8),
          k = r.f(0.88, 1.14);
        thud(o, 0.002, 82, 0.024, 0.4);
        sum(o, 0, 0.32, r, [BP(1250 * k, 0.5, S)], t => up(t, 0.012) * E(-t / 0.07), 0.8);
        sum(o, 0.02, 0.4, r, [BP(3100 * k, 0.6, S)], t => up(t, 0.03) * E(-t / 0.09), 0.36);
        for (let i = 0; i < 46; i++) bubl(o, 0.02 + r() ** 1.5 * 0.55, 260 * 8 ** r(), r.f(0.004, 0.016), 0.3 * r() ** 1.5, 0.8);
        return zem(filt(o, [LP(6600, 0.6, S)]));
      }
    ],
    // dlažba a beton: tvrdá podrážka, zbytek udělá ozvěna místa
    krok_beton: [
      8,
      -27,
      r => {
        const o = N(0.2),
          k = r.f(0.9, 1.12);
        pataSpicka(r, (at, v) => {
          thud(o, at, 148 * k, 0.012, 0.42 * v);
          clack(o, at, r, 790 * k, 0.42 * v);
          grit(o, at + 0.005, 0.06, 10, r, [2200, 5200], [0.0004, 0.0012], 0.26 * v);
        });
        return zem(filt(o, [LP(7000, 0.6, S), PK(3300, 0.9, -3, S)]));
      }
    ],
    // prkna: duté bouchnutí, občas vrzne
    krok_drevo: [
      8,
      -27,
      (r, v) => {
        const o = N(0.55),
          k = r.f(0.88, 1.14);
        pataSpicka(r, (at, q) => {
          thud(o, at, 92 * k, 0.034, 0.7 * q);
          modes(o, at, 214 * k, WOOD, 0.8 * q);
          clack(o, at, r, 470 * k, 0.24 * q);
          sum(o, at, 0.05, r, [LP(1300, 0.7, S)], t => E(-t / 0.008) * q, 0.5);
        });
        if (v % 3 === 1) mix(o, rub(0.3, r, t => 62 + 70 * t * (1 + sin(t * 21) * 0.2), t => bell(t, 0.14, 0.05), [[540 * k, 12, 0.06], [1130 * k, 14, 0.05], [1890, 12, 0.02]], 0.2), 0.05 * S, 0.24); // prettier-ignore
        return zem(filt(o, [LP(5200, 0.6, S)]));
      }
    ],
    // železné schody a rošty: podesta zazvoní a chřestí v uložení
    krok_kov: [
      8,
      -26,
      r => {
        const o = N(0.7),
          k = r.f(0.9, 1.12);
        pataSpicka(
          r,
          (at, v) => {
            thud(o, at, 118 * k, 0.02, 0.5 * v);
            modes(o, at, 268 * k, METAL, 0.3 * v);
            modes(o, at + 0.003, 705 * k, METAL, 0.13 * v);
            for (let i = 0; i < 3; i++) clack(o, at + 0.03 + r() * 0.07, r, 1300 * r.f(0.8, 1.3), 0.08 * v);
          },
          0.09
        );
        return zem(filt(o, [LP(5600, 0.6, S), PK(3000, 0.8, -3, S)]));
      }
    ],
    krok_sterk: [
      8,
      -27,
      r => {
        const o = N(0.4),
          k = r.f(0.88, 1.12);
        pataSpicka(
          r,
          (at, v) => {
            grit(o, at, 0.13, 40, r, [620 * k, 3600 * k], [0.0014, 0.007], v, x => (1 - x) ** 0.8 * Math.min(1, x * 7));
            thud(o, at, 88, 0.02, 0.3 * v);
          },
          0.11
        );
        return zem(filt(o, [LP(6200, 0.6, S), PK(3200, 0.8, -2, S)]));
      }
    ],
    krok_trava: [
      8,
      -30,
      r => {
        const o = N(0.36),
          k = r.f(0.88, 1.14);
        pataSpicka(
          r,
          (at, v) => {
            mix(
              o,
              cloth(
                0.2,
                r,
                t => (2600 + 1800 * sin(t * 26)) * k,
                t => bell(t, 0.05, 0.03),
                0.8
              ),
              at * S,
              0.8 * v
            );
            thud(o, at, 78, 0.022, 0.26 * v);
            grit(o, at + 0.01, 0.12, 9, r, [1500, 4200], [0.0006, 0.002], 0.3 * v);
          },
          0.1
        );
        return zem(filt(o, [LP(6000, 0.6, S)]));
      }
    ],
    // bláto: mlaskne a pustí
    krok_blato: [
      6,
      -28,
      r => {
        const o = N(0.5),
          k = r.f(0.86, 1.15),
          f = new SVF(S),
          z = ns(0.42, r);
        thud(o, 0.002, 70, 0.028, 0.5);
        for (let i = 0; i < z.length - 2; i++) {
          const t = i / S;
          if (i % 16 === 0) f.set((t < 0.14 ? 900 - 3600 * t : 380 + 3600 * (t - 0.14)) * k, 2.2);
          f.run(z[i]);
          o[i] += f.bp * (bell(t, 0.05, 0.035) + 0.7 * bell(t, 0.27, 0.05));
        }
        bubl(o, 0.33 * r.f(0.9, 1.1), 520 * k, 0.012, 0.5, 1.4);
        for (let i = 0; i < 8; i++) bubl(o, 0.03 + r() * 0.3, r.f(260, 900), r.f(0.004, 0.012), 0.16 * r());
        return zem(filt(o, [LP(3800, 0.6, S)]));
      }
    ],
    krok_led: [
      6,
      -28,
      r => {
        const o = N(0.34),
          k = r.f(0.9, 1.12);
        pataSpicka(r, (at, v) => {
          clack(o, at, r, 1160 * k, 0.4 * v);
          thud(o, at, 132, 0.014, 0.34 * v);
          grit(o, at, 0.1, 18, r, [1900, 5400], [0.0005, 0.003], 0.34 * v);
        });
        mix(o, rub(0.14, r, t => 460 + 900 * t, t => bell(t, 0.06, 0.025), [[1700 * k, 10, 0.05], [2600 * k, 12, 0.03]], 0.2), 0.05 * S, 0.16); // prettier-ignore
        return zem(filt(o, [LP(6400, 0.6, S)]));
      }
    ],
    // noha, která se vleče
    vlece: [
      4,
      -31,
      r => {
        const o = N(0.5);
        mix(
          o,
          cloth(
            0.44,
            r,
            t => 1200 + 900 * sin(t * 9),
            t => up(t, 0.1) * up(0.44 - t, 0.16),
            0.7
          )
        );
        grit(o, 0.03, 0.36, 30, r, [900, 3200], [0.0006, 0.003], 0.4);
        return zem(filt(o, [LP(4200, 0.6, S)]));
      }
    ],
    satek: [
      5,
      -36,
      r => {
        const o = N(0.42),
          k = r.f(0.85, 1.2);
        mix(
          o,
          cloth(
            0.4,
            r,
            t => (900 + 1500 * bell(t, 0.13, 0.07)) * k,
            t => bell(t, 0.12, 0.05) + 0.6 * bell(t, 0.27, 0.05),
            0.9
          )
        );
        return stere(filt(o, [LP(4800, 0.6, S)]));
      }
    ],
    // někdo zpozorněl: krátké hluboké zachvění, dva tóny těsně vedle sebe
    zpozorni: [
      2,
      -25,
      r => {
        const o = N(1),
          k = r.f(0.96, 1.05);
        for (let i = 0; i < o.length; i++) {
          const q = i / S,
            w = 6.2832 * q * k;
          o[i] += (sin(w * 92) + 0.55 * sin(w * 97.8) + 0.22 * sin(w * 186)) * up(q, 0.05) * E(-q * 4.4) * 0.5;
        }
        return stere(o);
      }
    ],
    // přetížený batoh: popruh vrzne, plecháček ťukne
    vybava: [
      5,
      -35,
      r => {
        const o = N(0.5),
          k = r.f(0.88, 1.16);
        mix(o, rub(0.22, r, t => 80 + 130 * t, t => bell(t, 0.1, 0.035), [[620 * k, 9, 0.06], [1350 * k, 10, 0.03]], 0.25), 0, 0.5); // prettier-ignore
        for (let i = 0; i < r.int(1, 3); i++) {
          const at = r.f(0.06, 0.26);
          modes(o, at, 1180 * k * r.f(0.85, 1.2), METAL, 0.12);
          clack(o, at, r, 900 * k, 0.12);
        }
        return stere(filt(o, [LP(5600, 0.6, S)]));
      }
    ],
    // v mrazu je vydechnutí slyšet: dech, a v něm chrastí jinovatka
    dech_mraz: [
      4,
      -33,
      r => {
        const k = r.f(0.9, 1.12),
          o = voice(1.3, r, { f0: () => 90, a: t => up(t, 0.12) * E(-Math.max(0, t - 0.2) / 0.3), F: [[t => (900 - 340 * t) * k, 1.4, 0.8], [t => (2100 - 500 * t) * k, 1.6, 0.7], [() => 3600 * k, 1.6, 0.35]], air: 8, rough: 0.1, rf: 19 }); // prettier-ignore
        grit(o, 0.15, 0.6, 16, r, [2600, 6000], [0.0004, 0.001], 0.012);
        return stere(o);
      }
    ],
    // ——— dveře ———
    // lehké bytové: klika, střelka, dřevo do futra
    dvere_byt: [
      3,
      -24,
      r => {
        const o = N(0.95),
          k = r.f(0.92, 1.1);
        clack(o, 0.004, r, 1050 * k, 0.3);
        mix(o, rub(0.36, r, t => 96 + 60 * sin(t * 8) ** 2, t => bell(t, 0.17, 0.06), [[610 * k, 11, 0.05], [1240 * k, 13, 0.04]], 0.25), 0.08 * S, 0.3); // prettier-ignore
        thud(o, 0.5, 112 * k, 0.036, 0.9);
        modes(o, 0.5, 236 * k, WOOD, 0.6);
        clack(o, 0.512, r, 1420 * k, 0.42);
        return room(filt(o, [LP(6200, 0.6, S)]), S, { rt: 0.4, mix: 0.1, size: 0.8, damp: 3200, tail: 0.3 });
      }
    ],
    // železné ke vchodu: táhlý zavírač a rána, která projde celým schodištěm
    dvere_kov: [
      3,
      -20,
      r => {
        const o = N(1.5),
          k = r.f(0.92, 1.1);
        clack(o, 0.004, r, 760 * k, 0.6);
        modes(o, 0.01, 330 * k, METAL, 0.24);
        mix(o, rub(0.6, r, t => 46 + 40 * t, t => up(t, 0.1) * up(0.6 - t, 0.2), [[290 * k, 9, 0.08], [720 * k, 12, 0.05], [1510 * k, 14, 0.02]], 0.18), 0.12 * S, 0.55); // prettier-ignore
        sum(o, 0.2, 0.6, r, [BP(1900, 0.7, S)], t => bell(t, 0.3, 0.16), 0.06);
        thud(o, 0.86, 58, 0.08, 1.7);
        thud(o, 0.86, 124, 0.05, 0.8);
        modes(o, 0.86, 176 * k, METAL, 0.75);
        clack(o, 0.875, r, 980 * k, 0.6);
        modes(o, 0.93, 540 * k, METAL, 0.14);
        return room(filt(o, [LP(5600, 0.6, S), PK(3100, 0.9, -2.5, S)]), S, { rt: 1.5, mix: 0.2, size: 1.7, damp: 2200, tail: 1 });
      }
    ],
    // sklep a kůlna: rezavé panty
    dvere_sklep: [
      3,
      -22,
      r => {
        const o = N(1.6),
          k = r.f(0.86, 1.14);
        modes(o, 0.004, 880 * k, METAL, 0.18);
        mix(o, rub(1.1, r, t => (38 + 74 * sin(t * 2.3) ** 2 + 22 * sin(t * 17)) * k, t => up(t, 0.2) * up(1.1 - t, 0.3) * (0.6 + 0.4 * sin(t * 6)), [[380 * k, 12, 0.07], [840 * k, 16, 0.07], [1320 * k, 15, 0.04], [2100 * k, 14, 0.015]], 0.16), 0.06 * S, 0.9); // prettier-ignore
        thud(o, 1.24, 78, 0.06, 1.1);
        modes(o, 1.24, 208 * k, WOOD, 0.7);
        return room(filt(o, [LP(5200, 0.6, S)]), S, { rt: 0.9, mix: 0.14, size: 1, damp: 1800, tail: 0.6 });
      }
    ],
    vrata: [
      2,
      -20,
      r => {
        const o = N(2),
          k = r.f(0.92, 1.08);
        for (let i = 0; i < 4; i++) modes(o, 0.01 + i * r.f(0.05, 0.08), 610 * k * r.f(0.9, 1.1), METAL, 0.22);
        mix(o, rub(1.2, r, t => (24 + 36 * t) * k, t => up(t, 0.25) * up(1.2 - t, 0.25), [[170 * k, 8, 0.1], [420 * k, 12, 0.07], [990 * k, 14, 0.03]], 0.2), 0.3 * S, 0.8); // prettier-ignore
        thud(o, 1.56, 47, 0.1, 1.8);
        modes(o, 1.56, 132 * k, METAL, 0.9);
        modes(o, 1.63, 420 * k, METAL, 0.2);
        return room(filt(o, [LP(4800, 0.6, S)]), S, { rt: 1.9, mix: 0.18, size: 2.4, damp: 1700, tail: 1.1, pre: 0.02 });
      },
      1
    ],
    // ——— z dálky ———
    // vlak v noci: dvakrát houkne a pak ještě dlouho klape do ztracena
    dal_vlak: [
      2,
      -30,
      (r, v) => {
        const s = 11,
          o = N(s),
          F = v ? [277, 349, 415] : [262, 311, 392],
          houk = (at: number, d: number, k: number) => {
            for (const f0 of F)
              for (let h = 1; h < 6; h++) {
                const w = (TAU * f0 * h) / S,
                  a = (at * S) | 0,
                  n = (d * S) | 0,
                  q = (k * 0.3) / h ** 1.25;
                let p = r() * TAU;
                for (let i = 0; i < n; i++) {
                  const t = i / S;
                  p += w * (1 - 0.018 * E(-t / 0.09) - 0.022 * up(Math.max(0, t - d + 0.4), 0.4));
                  o[a + i] += q * sin(p) * (1 - E(-t / 0.07)) * up(d - t, 0.45);
                }
              }
          };
        houk(0.1, 1.5, 0.8);
        houk(2, 2.4, 1);
        for (let t = 0.4, i = 0; t < s - 0.6; t += 0.92, i++)
          for (const [q, g] of [
            [0, 1],
            [0.13, 0.8],
            [0.34, 0.9],
            [0.47, 0.7]
          ]) {
            // prettier-ignore
            const k = g * bell(t, 6, 2.6) * 0.55;
            thud(o, t + q, 128, 0.02, k);
            sum(o, t + q, 0.06, r, [BP(700, 0.8, S)], x => E(-x / 0.014) * k, 0.5);
          }
        sum(o, 0, s, r, [LP(210, 0.6, S)], t => bell(t, 6, 2.8), 0.5);
        return dalka(o, 1150, 0.5, 4, 2.6);
      },
      1
    ],
    // mlhový roh: dva hluboké tóny přes vodu
    dal_roh: [
      2,
      -29,
      (r, v) => {
        const o = N(6.4),
          f0 = v ? 98 : 87.3;
        for (const [at, d, f] of [
          [0.05, 2.6, f0],
          [3.3, 2.4, f0 * 0.749]
        ])
          // prettier-ignore
          for (let h = 1; h < 9; h++) {
            const a = (at * S) | 0,
              n = (d * S) | 0;
            let p = r() * TAU;
            for (let i = 0; i < n; i++) {
              const t = i / S;
              p += (TAU * f * h * (1 - 0.03 * E(-t / 0.12) - 0.05 * up(Math.max(0, t - d + 0.3), 0.3))) / S;
              o[a + i] += ((h === 1 ? 0.8 : h % 2 ? 1 : 0.6) / h ** 0.9) * 0.4 * sin(p) * (1 - E(-t / 0.16)) * up(d - t, 0.5);
            }
          }
        return dalka(o, 760, 0.55, 5, 3);
      },
      1
    ],
    // tovární siréna v šest: roztočí se, podrží a dojede. Nájezdová houkačka je jiná: ta kolísá
    dal_sirena: [
      1,
      -30,
      r => {
        const s = 8.5,
          z = ruz(s, r);
        let p = 0;
        const o = gen(s, (t, i) => {
          const u = t < 2.4 ? 1 - E(-t / 0.75) : t < 5.4 ? 0.96 : 0.96 * E(-(t - 5.4) / 1.6);
          p += (TAU * 330 * Math.max(0.12, u)) / S;
          return (sin(p) + 0.42 * sin(2 * p) + 0.3 * sin(3 * p) + 0.1 * sin(5 * p) + z[i] * 0.12) * u ** 1.4 * 0.4;
        });
        return dalka(o, 980, 0.5, 4.4, 2.6);
      },
      1
    ],
    // znělka tlampačů ve svítícím městě: tři tóny, které se vracejí od každého domu jindy
    dal_gong: [
      2,
      -30,
      (r, v) => {
        const x = N(5),
          o = N(6.6);
        [72, 69, 74].forEach((m, i) => {
          for (const [q, g, d] of [[1, 1, 0.9], [2.76, 0.4, 0.4], [5.4, 0.16, 0.14]]) ring(x, ((0.05 + i * 0.74) * S) | 0, (TAU * mtof(m) * q) / S, 0.5 * g, 0, 30, d * S); // prettier-ignore
        });
        drive(x, 1.6);
        filt(x, [HP(380, 0.8, S), PK(1500, 1.2, 6, S), LP(2600, 0.8, S)]);
        for (const [t, g] of v ? [[0, 1], [0.21, 0.6], [0.52, 0.42], [0.93, 0.25]] : [[0, 0.8], [0.34, 0.7], [0.71, 0.3], [1.2, 0.2]]) mix(o, x, t * S, g * r.f(0.9, 1.1)); // prettier-ignore
        return dalka(o, 1700, 0.42, 3.6, 2.2);
      },
      1
    ],
    // tři psi, od každého dvě štěknutí
    dal_pes: [
      6,
      -27,
      (r, v) => {
        const [f, d, q] = [[410, 0.13, 0.75], [300, 0.17, 1], [590, 0.09, 1.5]][v % 3], // prettier-ignore
          n = v > 2 ? 1 : 2,
          o = N(0.9);
        for (let i = 0; i < n; i++)
          mix(o, voice(d + 0.06, r, { f0: t => f * (0.72 + 0.5 * bell(t, d * 0.35, d * 0.3)), a: t => up(t, 0.012) * E(-Math.max(0, t - d * 0.5) / 0.03), F: [[() => 640 * q ** 0.5, 2.4, 1], [() => 1350 * q ** 0.5, 3, 0.8], [() => 2500, 4, 0.25]], air: 0.5, rough: 0.5, rf: 61 }), i * (d + 0.16) * S, i ? 0.8 : 1); // prettier-ignore
        return dalka(o, 1700, 0.4, 2.6, 1.6);
      },
      3
    ],
    // led na řece: prasklina zazpívá od výšky dolů a běží pryč
    dal_led: [
      4,
      -28,
      (r, v) => {
        const o = N(2.2),
          pew = (at: number, k: number, f1: number) => {
            let p = 0;
            const a = (at * S) | 0;
            for (let i = 0; i < 0.5 * S && a + i < o.length; i++) {
              const t = i / S;
              p += (TAU * (130 + f1 / (1 + t * 46) ** 1.5)) / S;
              o[a + i] += k * sin(p) * E(-t / 0.085) * Math.min(1, i / 12);
            }
          };
        pew(0.02, 0.8, r.f(2600, 4600));
        for (let i = 0; i < 2 + v; i++) pew(0.1 + r() ** 1.4 * 1.1, r.f(0.15, 0.5), r.f(1800, 5200));
        thud(o, 0.02, 46, 0.16, 0.9);
        thud(o, 0.5 + r() * 0.5, 38, 0.2, 0.5);
        return dalka(o, 2300, 0.4, 3.4, 2.2);
      },
      1
    ],
    // prázdný panelák pracuje: beton si povzdechne, trubky odpoví
    dal_dum: [
      4,
      -30,
      (r, v) => {
        const o = N(3),
          k = r.f(0.85, 1.15);
        mix(o, rub(1.7, r, t => (15 + 15 * sin(t * 1.9 + v) ** 2) * k, t => up(t, 0.4) * up(1.7 - t, 0.6), [[112 * k, 9, 0.1], [236 * k, 13, 0.08], [518 * k, 15, 0.03]], 0.3), 0.05 * S, 1); // prettier-ignore
        thud(o, 0.1, 51, 0.12, 0.6);
        for (let i = 0; i < r.int(1, 4); i++) modes(o, 1.2 + r() * 1.3, 392 * k * r.f(0.9, 1.1), METAL, r.f(0.03, 0.1));
        return dalka(o, 900, 0.3, 2.4, 1.6);
      },
      3
    ],
    // někde ve vedlejším vchodu bouchly dveře
    dal_rana: [
      3,
      -29,
      r => {
        const o = N(1.1),
          k = r.f(0.86, 1.16);
        thud(o, 0.004, 54 * k, 0.09, 1.4);
        thud(o, 0.004, 118 * k, 0.05, 0.6);
        modes(o, 0.006, 190 * k, METAL, 0.3);
        clack(o, 0.09, r, 520 * k, 0.24);
        return dalka(o, 720, 0.5, 2.8, 1.8);
      },
      3
    ],
    // kroky nad stropem: přejdou místnost a zastaví se
    dal_kroky: [
      3,
      -30,
      (r, v) => {
        const n = [6, 5, 8][v],
          o = N(n * 0.62 + 0.6);
        let t = 0.05;
        for (let i = 0; i < n; i++) {
          const k = r.f(0.7, 1) * (i === n - 1 ? 0.6 : 1);
          thud(o, t, 76 * r.f(0.95, 1.06), 0.04, k);
          thud(o, t + 0.07, 92, 0.026, k * 0.5);
          sum(o, t, 0.06, r, [LP(300, 0.7, S)], x => E(-x / 0.016) * k, 0.5);
          t += r.f(0.5, 0.62);
        }
        return room(filt(o, [LP(330, 0.7, S), LP(420, 0.7, S)]), S, { rt: 0.8, mix: 0.16, size: 1.2, damp: 500, tail: 0.5 });
      },
      3
    ],
    tramvaj: [
      2,
      -29,
      (r, v) => {
        const o = N(4.6);
        for (const t of v ? [0.05, 0.3] : [0.05, 0.28, 0.51])
          for (const [q, g, d] of [[1, 1, 0.34], [2.4, 0.5, 0.2], [3.9, 0.3, 0.1]]) ring(o, (t * S) | 0, (TAU * 1150 * q) / S, 0.3 * g, 0, 10, d * S); // prettier-ignore
        mix(o, rub(1.6, r, t => 300 + 240 * sin(t * 1.6), t => bell(t, 0.8, 0.3), [[1450, 16, 0.05], [2250, 18, 0.04]], 0.12), 1.2 * S, 0.16); // prettier-ignore
        sum(o, 0.2, 4.2, r, [LP(330, 0.6, S)], t => bell(t, 1.7, 0.9), 0.9);
        for (let t = 0.8; t < 3.6; t += 0.46) for (const q of [0, 0.09]) thud(o, t + q, 104, 0.02, 0.5 * bell(t, 1.8, 0.8));
        return dalka(o, 2100, 0.36, 2.6, 1.7);
      },
      1
    ],
    // lanko o stožár: vítr s ním párkrát cinkne
    lano: [
      5,
      -30,
      r => {
        const o = N(1.5),
          k = r.f(0.92, 1.08);
        let t = 0.004;
        for (let i = 0; i < r.int(2, 5); i++) {
          const v = r.f(0.4, 1);
          for (const [q, g, d] of [[1, 1, 0.3], [2.71, 0.6, 0.17], [5.2, 0.3, 0.07]]) ring(o, (t * S) | 0, (TAU * 612 * k * q) / S, 0.3 * g * v, 0, 6, d * S); // prettier-ignore
          clack(o, t, r, 1700 * k, 0.1 * v);
          t += r.f(0.09, 0.34);
        }
        return room(filt(o, [LP(5200, 0.6, S)]), S, { rt: 1.6, mix: 0.14, size: 2.6, damp: 1800, tail: 0.9, pre: 0.02 });
      },
      3
    ],
    // ——— ovládání: zbytek rodiny, bakelit a papír jsou v sfx.ts ———
    ui_rele: [
      4,
      -31,
      r => {
        const o = N(0.12),
          k = r.f(0.94, 1.07);
        clack(o, 0.001, r, 1350 * k, 0.5);
        clack(o, 0.013, r, 1010 * k, 0.24);
        thud(o, 0.001, 190, 0.008, 0.3);
        return room(filt(o, [LP(6000, 0.6, S)]), S, { rt: 0.14, mix: 0.06, size: 0.4, tail: 0.08 });
      },
      2
    ],
    ui_smalt: [
      4,
      -33,
      r => {
        const o = N(0.5),
          k = r.f(0.95, 1.06);
        for (const [q, g, d] of [[1, 1, 0.05], [2.34, 0.6, 0.032], [4.1, 0.3, 0.018], [6.2, 0.14, 0.01]]) ring(o, 40, (TAU * 1240 * k * q) / S, 0.4 * g, 0, 5, d * S); // prettier-ignore
        thud(o, 0.001, 330, 0.01, 0.3);
        return room(filt(o, [LP(6800, 0.6, S)]), S, { rt: 0.3, mix: 0.08, size: 0.5, tail: 0.15 });
      },
      2
    ],
    ui_packa: [
      3,
      -28,
      r => {
        const o = N(0.36),
          k = r.f(0.94, 1.07);
        clack(o, 0.002, r, 640 * k, 0.4);
        mix(
          o,
          rub(
            0.09,
            r,
            () => 260,
            t => bell(t, 0.04, 0.018),
            [
              [840 * k, 9, 0.06],
              [1700 * k, 10, 0.03]
            ],
            0.2
          ),
          0.012 * S,
          0.22
        );
        thud(o, 0.085, 126 * k, 0.022, 0.9);
        clack(o, 0.085, r, 880 * k, 0.7);
        return room(filt(o, [LP(5600, 0.6, S)]), S, { rt: 0.24, mix: 0.08, size: 0.6, tail: 0.14 });
      },
      2
    ],
    // knoflík ladění přeskočí o zoubek
    ui_zoubek: [
      5,
      -38,
      r => {
        const o = N(0.05),
          k = r.f(0.92, 1.1);
        modes(o, 0.0005, 1500 * k, [[1, 0.8, 0.003], [2.1, 0.5, 0.002]], 0.8); // prettier-ignore
        thud(o, 0.0005, 260 * k, 0.005, 0.4);
        return stere(filt(o, [LP(6000, 0.6, S)]));
      },
      2
    ],
    // ——— leknutí ———
    // stín kolem dveří: vzduch se nadechne a někdo projde
    lek_stin: [
      2,
      -23,
      r => {
        const s = 1.9,
          o = N(s),
          k = r.f(0.9, 1.1);
        sum(o, 0, s, r, [BP(420 * k, 0.7, S)], t => (t < 1.1 ? (t / 1.1) ** 3 : E(-(t - 1.1) / 0.05)), 1);
        sum(o, 0, s, r, [LP(120, 0.8, S)], t => (t < 1.1 ? (t / 1.1) ** 2 : E(-(t - 1.1) / 0.12)), 1.6);
        thud(o, 1.1, 43, 0.16, 1.5);
        mix(
          o,
          cloth(
            0.3,
            r,
            t => 1100 + 1500 * t,
            t => bell(t, 0.12, 0.04),
            0.9
          ),
          1.08 * S,
          0.8
        );
        return room(filt(o, [LP(3000, 0.6, S)]), S, { rt: 1.8, mix: 0.2, size: 1.6, damp: 1400, tail: 1 });
      }
    ],
    // dveře se zabouchnou samy: plná rána do prázdného schodiště
    lek_dvere: [
      2,
      -17,
      r => {
        const o = N(1),
          k = r.f(0.94, 1.08);
        sum(o, 0, 0.13, r, [BP(500, 0.7, S)], t => (t / 0.12) ** 2 * (t < 0.12 ? 1 : 0), 0.5);
        thud(o, 0.12, 49 * k, 0.12, 2);
        thud(o, 0.12, 108 * k, 0.06, 1.2);
        modes(o, 0.12, 158 * k, METAL, 0.8);
        modes(o, 0.12, 238 * k, WOOD, 0.9);
        clack(o, 0.121, r, 700 * k, 1);
        for (let i = 0; i < 4; i++) modes(o, 0.2 + i * 0.07 * r.f(0.8, 1.2), 640 * k, METAL, 0.1);
        drive(o, 1.3);
        return room(filt(o, [LP(5200, 0.6, S), PK(3000, 0.9, -3, S)]), S, { rt: 2.4, mix: 0.24, size: 2, damp: 1700, tail: 1.6 });
      },
      1
    ],
    // žárovka praskne a rozsype se
    lek_zarovka: [
      3,
      -22,
      r => {
        const o = N(0.9),
          k = r.f(0.92, 1.12);
        sum(o, 0.001, 0.03, r, [HP(700, 0.7, S)], t => E(-t / 0.004), 1.2);
        thud(o, 0.001, 210, 0.014, 0.8);
        for (let i = 0; i < 15; i++) modes(o, 0.02 + r() ** 1.7 * 0.5, r.f(2100, 4300) * k, [[1, 1, 0.022], [1.7, 0.5, 0.013]], 0.13 * r()); // prettier-ignore
        sum(o, 0.02, 0.3, r, [BP(1500, 0.8, S)], t => E(-t / 0.07), 0.07);
        return room(filt(o, [LP(7600, 0.6, S), PK(3600, 0.8, -3, S)]), S, { rt: 0.6, mix: 0.12, size: 0.9, tail: 0.4 });
      }
    ],
    // mince do automatu a turniket
    turniket: [
      2,
      -24,
      r => {
        const o = N(1.1),
          k = r.f(0.95, 1.06);
        for (const [t, v] of [[0.002, 0.3], [0.09, 0.22], [0.15, 0.18]]) modes(o, t, 2250 * k * r.f(0.96, 1.05), [[1, 1, 0.05], [1.9, 0.6, 0.03], [3.1, 0.3, 0.02]], v); // prettier-ignore
        clack(o, 0.3, r, 540 * k, 0.6);
        for (let i = 0; i < 4; i++) clack(o, 0.42 + i * 0.055, r, 700 * k, 0.4 - i * 0.06);
        thud(o, 0.66, 92, 0.05, 1);
        modes(o, 0.66, 310 * k, METAL, 0.3);
        return room(filt(o, [LP(5600, 0.6, S)]), S, { rt: 1.7, mix: 0.18, size: 2, damp: 2100, tail: 1.1 });
      }
    ],
    // souprava v tunelu: přijede, zabrzdí, nebo jen projede někde za stěnou
    dal_metro: [
      2,
      -27,
      (r, v) => {
        const s = 9,
          o = N(s),
          a = (t: number) => (v ? bell(t, 4.4, 1.5) : t < 5 ? (t / 5) ** 2.2 : Math.max(0, 1 - (t - 5) / 3) ** 1.4);
        sum(o, 0, s, r, [LP(150, 0.6, S)], a, 1.6);
        sum(o, 0, s, r, [BP(430, 0.8, S)], t => a(t) ** 1.4, 0.5);
        let p = 0;
        mix(o, gen(s, t => { const f = v ? 210 + 60 * bell(t, 4.4, 1.6) : t < 5 ? 260 : 260 * Math.max(0.2, 1 - (t - 5) / 3); p += (TAU * f) / S; return (sin(p) + 0.5 * sin(2.01 * p)) * a(t) ** 1.5 * 0.1; })); // prettier-ignore
        for (let t = 0.5; t < s - 0.6; t += 0.52) for (const q of [0, 0.11]) thud(o, t + q, 116, 0.018, 0.5 * a(t));
        if (!v) mix(o, rub(2.2, r, t => 520 + 200 * sin(t * 2), t => bell(t, 1.1, 0.4), [[1320, 18, 0.05], [1980, 18, 0.03]], 0.1), 5.2 * S, 0.14); // prettier-ignore
        return room(filt(o, [LP(1500, 0.6, S)]), S, { rt: 4, mix: 0.4, size: 3, damp: 1200, tail: 2.4, fade: 0.4 });
      },
      1
    ]
  };
}
