// POZOR, PROZRAZUJE: pátá sada efektů, noc. Podle zvuku hráč pozná, kdo přichází, dřív než ho uvidí. Uzavřená funkce, běží i ve vedlejším vlákně.
import type { Rng } from '../core/rng';
import type { Arr } from './dsp';
import type { Dilna, Efekty } from './efekty';
export function nocniKit(H: Dilna): Efekty {
  const { S, N, by, gen, up, bell, modes, grit, rub, voice, thud, clack, METAL } = H,
    { BP, filt, HP, LP, mix, mtof, PK, room, TAU } = H,
    E = Math.exp,
    sin = Math.sin,
    /** Šum přes filtry s obálkou, přičtený od `at`. */
    sum = (o: Arr, at: number, s: number, r: Rng, F: ReturnType<typeof LP>[], f: (t: number) => number, k = 1) =>
      mix(o, by(filt(H.ns(s + 2 / S, r), F), f), at * S, k),
    /** Slabika bez hlasivek: šepot je jen dech přes ústa. */
    sepot = (o: Arr, at: number, d: number, r: Rng, k: number) => {
      const a = r.pick([620, 820, 480]),
        b = r.pick([1500, 2100, 1150, 1800]);
      sum(o, at, d, r, [BP(a, 2.2, S)], t => up(t, 0.03) * up(d - t, 0.05), k);
      sum(o, at, d, r, [BP(b, 3.2, S)], t => up(t, 0.02) * up(d - t, 0.06), k * 0.8);
      if (r.ch(0.35)) sum(o, at + d * 0.9, 0.07, r, [HP(2600, 0.7, S), LP(5200, 0.7, S)], t => bell(t, 0.03, 0.016), k * 0.5);
    };
  return {
    // někdo pomalu otvírá dveře: vrznou, ztichnou, jako by poslouchal, a vrznou znovu
    dvere_vrz: [
      3,
      -28,
      r => {
        const o = N(2.6),
          k = r.f(0.9, 1.12),
          d = r.f(0.75, 0.95),
          e = r.f(0.34, 0.5),
          R: [number, number, number][] = [[420 * k, 11, 0.08], [980 * k, 12, 0.06], [1720 * k, 9, 0.03]]; // prettier-ignore
        mix(o, rub(d, r, t => 24 + 62 * up(t, d) + 9 * sin(t * 9), t => up(t, 0.12) * up(d - t, 0.16), R, 0.32), 0.01 * S, 0.5); // prettier-ignore
        mix(o, rub(e, r, t => 70 - 52 * up(t, e), t => up(t, 0.05) * up(e - t, 0.2), R, 0.4), (d + r.f(0.42, 0.62)) * S, 0.36); // prettier-ignore
        thud(o, d + e + 0.75, 96, 0.03, 0.18);
        return room(filt(o, [LP(3200, 0.6, S)]), S, { rt: 1.1, mix: 0.2, size: 1.2, damp: 1700, tail: 0.8 });
      },
      1
    ],
    // pochodně: plamen se třepe ve větru a smola praská
    pochodne: [
      2,
      -27,
      r => {
        const s = 3.2,
          o = N(s),
          f = r.f(6.2, 8.4),
          g = (t: number) => up(t, 0.5) * up(s - t, 0.9);
        sum(o, 0, s, r, [LP(420, 0.7, S), HP(60, 0.7, S)], t => g(t) * (0.55 + 0.45 * sin(TAU * f * t + 2.4 * sin(TAU * 0.9 * t))) ** 2, 1.5);
        sum(o, 0, s, r, [BP(1150, 0.7, S)], t => g(t) * (0.3 + 0.7 * bell((t * f) % 1, 0.4, 0.18)) * 0.4);
        grit(o, 0.2, s - 0.6, 54, r, [900, 4200], [0.0006, 0.003], 0.75);
        return room(filt(o, [LP(4200, 0.6, S)]), S, { rt: 0.9, mix: 0.12, size: 1.6, damp: 1500, tail: 0.6 });
      },
      1
    ],
    // náklaďák bez světel: přijede na volnoběh, naposledy se zakucká a někdo přibouchne dveře
    nakladak_potme: [
      2,
      -24,
      r => {
        const s = 3.5,
          o = N(s + 1.6),
          f0 = r.f(25, 28);
        let p = 0,
          q = 0;
        const m = gen(s, t => {
          // těsně před koncem motor zpomalí a zakašle
          const f = f0 * (1 - 0.45 * up(Math.max(0, t - s + 0.7), 0.7)) * (1 + 0.03 * sin(TAU * 1.7 * t));
          p += f / S;
          if (p >= 1) {
            p -= 1;
            q = r.f(0.72, 1);
          }
          return q * E(-p * 7) * (1 - E(-p * 60)) * up(t, 1.5) * up(s - t, 0.12);
        });
        mix(o, filt(m, [LP(300, 0.8, S), PK(82, 1.2, 7, S)]), 0, 1.6);
        sum(o, 0, s, r, [BP(520, 0.8, S)], t => up(t, 1.5) * up(s - t, 0.12) * (0.5 + 0.5 * sin(TAU * f0 * t)) * 0.16);
        // brzdy vypustí vzduch, dveře kabiny bouchnou
        sum(o, s + 0.1, 0.34, r, [HP(1100, 0.7, S), LP(5200, 0.7, S)], t => up(t, 0.01) * E(-t / 0.09), 0.4);
        thud(o, s + 0.85, 92, 0.045, 1.1);
        clack(o, s + 0.85, r, 460, 0.6);
        return room(filt(o, [LP(2100, 0.6, S), HP(34, 0.7, S)]), S, { rt: 1.9, mix: 0.26, size: 2.4, damp: 1200, tail: 1.2 });
      },
      1
    ],
    // zespoda: někdo ťuká do podlahy ze sklepa a čeká, jestli odpovíš
    klepani_zem: [
      3,
      -24,
      (r, v) => {
        const o = N(2.4),
          L = [[0, 0.42, 0.84], [0, 0.24, 0.9, 1.14], [0, 0.6]][v % 3]; // prettier-ignore
        for (const [i, t] of L.entries()) {
          const k = i === L.length - 1 ? 1 : 0.78;
          thud(o, 0.02 + t, 58 * r.f(0.95, 1.05), 0.075, 1.2 * k);
          modes(o, 0.02 + t, 176 * r.f(0.97, 1.04), [[1, 1, 0.07], [1.61, 0.6, 0.05], [2.7, 0.35, 0.03]], 0.7 * k); // prettier-ignore
          grit(o, 0.03 + t, 0.22, 16, r, [500, 1900], [0.001, 0.004], 0.18 * k, x => (1 - x) ** 2);
        }
        return room(filt(o, [LP(820, 0.7, S), LP(1300, 0.6, S)]), S, { rt: 1.3, mix: 0.24, size: 1.1, damp: 520, tail: 0.9 });
      },
      1
    ],
    // mlha: pár šeptajících úst najednou, pokaždé z jiné strany, a není rozumět
    mlha_hlasy: [
      3,
      -30,
      r => {
        const s = 3.4,
          L = N(s),
          P = N(s);
        for (let q = 0; q < 3; q++) {
          let t = 0.05 + q * r.f(0.3, 0.6);
          const x = q === 0 ? 0.15 : q === 1 ? 0.85 : 0.5;
          while (t < s - 0.5) {
            const n = r.int(2, 5);
            for (let i = 0; i < n && t < s - 0.4; i++) {
              const d = r.f(0.09, 0.2),
                o = N(d + 0.2);
              sepot(o, 0.01, d, r, (q === 2 ? 0.6 : 1) * up(t, 0.8) * up(s - t, 0.9));
              mix(L, o, t * S, 1 - x);
              mix(P, o, t * S, x);
              t += d + r.f(0.02, 0.06);
            }
            t += r.f(0.3, 0.7);
          }
        }
        const F = () => [LP(3600, 0.6, S), HP(260, 0.7, S)];
        const a = room(filt(L, F()), S, { rt: 2.6, mix: 0.4, size: 2.2, damp: 2200, tail: 1.6 }),
          b = room(filt(P, F()), S, { rt: 2.6, mix: 0.4, size: 2.2, damp: 2200, tail: 1.6 });
        return [mix(a[0], b[1] || b[0], 0, 0.35), mix(b[0], a[1] || a[0], 0, 0.35)];
      }
    ],
    // krok něčeho těžkého: zem uhne, plech dosedne a okna se ozvou o chvíli později
    dunivy_krok: [
      4,
      -19,
      r => {
        const o = N(1.7),
          f = r.f(33, 40);
        thud(o, 0.01, f, 0.17, 1.6);
        thud(o, 0.02, f * 2.1, 0.07, 0.7);
        modes(o, 0.015, 172 * r.f(0.93, 1.07), METAL.map(([a, b, c]) => [a, b * 0.5, c * 1.5]), 0.34); // prettier-ignore
        grit(o, 0.03, 0.5, 60, r, [260, 1500], [0.001, 0.006], 0.4, x => (1 - x) ** 1.4);
        for (let i = 0; i < 9; i++) modes(o, 0.2 + i * 0.043 * r.f(0.8, 1.2), r.f(1400, 2300), [[1, 1, 0.02], [1.6, 0.4, 0.012]], 0.05 * E(-i / 5)); // prettier-ignore
        return room(filt(o, [LP(3000, 0.6, S), PK(70, 1, 4, S)]), S, { rt: 1.6, mix: 0.2, size: 2.6, damp: 900, tail: 1 });
      },
      1
    ],
    // dav: šourání mnoha nohou ve sněhu a mručení, ve kterém se žádné slovo nedá chytit
    dav: [
      2,
      -26,
      r => {
        const s = 4.2,
          o = N(s + 0.4),
          g = (t: number) => up(t, 1.1) * up(Math.max(0, s - t), 1.2);
        for (let i = 0; i < 46; i++) {
          const t = r.f(0, s - 0.25),
            k = g(t) * r.f(0.3, 0.9);
          grit(o, t, 0.2, 20, r, [380, 2100], [0.001, 0.005], k, x => (1 - x) ** 0.7);
          sum(o, t, 0.18, r, [LP(380, 0.7, S)], q => bell(q, 0.05, 0.035), 0.5 * k);
        }
        for (let q = 0; q < 6; q++) {
          const f = r.f(84, 176);
          let t = r.f(0.1, 1.1);
          while (t < s - 0.6) {
            const d = r.f(0.18, 0.42),
              a = r.pick([430, 520, 350]);
            mix(o, voice(d + 0.04, r, { f0: x => f * (1 - 0.1 * (x / d)), a: x => up(x, 0.05) * up(Math.max(0, d + 0.04 - x), 0.08), F: [[() => a, 3, 1], [() => a * 2.2, 5, 0.25]], air: 0.05 }), t * S, 0.3 * g(t)); // prettier-ignore
            t += d + r.f(0.05, 0.7);
          }
        }
        return room(filt(o, [LP(2300, 0.6, S), HP(70, 0.7, S)]), S, { rt: 1.8, mix: 0.24, size: 2.4, damp: 1300, tail: 1.2 });
      },
      1
    ],
    // mráz leze po skle: tichounké praskání houstne, a pak to jednou rupne přes celé okno
    led_praska: [
      3,
      -25,
      r => {
        const o = N(2.6),
          d = r.f(1.3, 1.6);
        grit(o, 0.02, d, 130, r, [2300, 6800], [0.0005, 0.002], 0.35, x => x ** 1.6);
        for (let i = 0; i < 14; i++) modes(o, 0.1 + d * (1 - r() ** 1.7) * 0.95, r.f(2100, 5200), [[1, 1, 0.03], [1.52, 0.4, 0.018]], 0.05); // prettier-ignore
        sum(o, d, 0.09, r, [HP(700, 0.7, S)], t => E(-t / 0.009), 1.1);
        modes(o, d, 740 * r.f(0.9, 1.12), [[1, 1, 0.07], [1.83, 0.7, 0.05], [2.74, 0.5, 0.035], [4.4, 0.3, 0.02]], 0.4); // prettier-ignore
        grit(o, d + 0.02, 0.4, 40, r, [1500, 5200], [0.0006, 0.003], 0.55, x => (1 - x) ** 2);
        return room(filt(o, [LP(7200, 0.6, S)]), S, { rt: 1, mix: 0.16, size: 1, damp: 3000, tail: 0.7 });
      }
    ]
  };
}
