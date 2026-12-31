// Čtvrtá sada efektů: kolej pod vagonem, vítr na výšce, co je slyšet za cizími dveřmi, zámky a páky, vysílačka, rampa. Uzavřená funkce, běží i ve vedlejším vlákně.
import type { Rng } from '../core/rng';
import type { Arr } from './dsp';
import type { Dilna, Efekty } from './efekty';
export function dalsiKit(H: Dilna): Efekty {
  const { S, N, by, gen, up, bell, modes, grit, rub, voice, tone, st, thud, clack, METAL } = H,
    { BP, drive, filt, HP, LP, mix, mtof, pink, PK, ring, room, TAU } = H,
    E = Math.exp,
    sin = Math.sin,
    /** Šum přes filtry s obálkou, přičtený od `at`. */
    sum = (o: Arr, at: number, s: number, r: Rng, F: ReturnType<typeof LP>[], f: (t: number) => number, k = 1) =>
      mix(o, by(filt(H.ns(s + 2 / S, r), F), f), at * S, k),
    dalka = (x: Arr, top: number, k = 0.45, rt = 3.2, tail = 2.2) =>
      room(filt(x, [LP(top, 0.6, S), LP(top * 1.3, 0.6, S), HP(60, 0.7, S)]), S, { rt, mix: k, size: 3, damp: top, tail, pre: 0.05, fade: 0.3 }),
    /** Za zavřenými dveřmi: projde jen spodek a kus místnosti za nimi. */
    dvermi = (x: Arr, top = 460) =>
      room(filt(x, [LP(top, 0.7, S), LP(top * 1.25, 0.6, S), HP(85, 0.7, S)]), S, { rt: 0.7, mix: 0.16, size: 1, damp: top, tail: 0.4 }),
    /** Slabiky beze slov: kdo, kolik, jak rychle. */
    rec = (o: Arr, at: number, n: number, r: Rng, f: number, k: number) => {
      let t = at;
      for (let i = 0; i < n; i++) {
        const d = r.f(0.09, 0.2),
          a = r.pick([640, 480, 380, 560]),
          b = r.pick([1150, 1700, 900, 1350]),
          z = f * r.f(0.92, 1.12) * (i === n - 1 ? 0.86 : 1);
        if (t + d + 0.05 > o.length / S) break;
        mix(o, voice(d + 0.04, r, { f0: q => z * (1 - 0.12 * (q / d)), a: q => up(q, 0.025) * up(Math.max(0, d + 0.04 - q), 0.05), F: [[() => a, 3, 1], [() => b, 5, 0.4]], air: 0.05 }), t * S, k); // prettier-ignore
        t += d + (r.ch(0.2) ? r.f(0.12, 0.26) : r.f(0.01, 0.05));
      }
      return t;
    };
  return {
    // ——— vlak zevnitř ———
    // dvojkolí přejede styk kolejnic: ta-dam
    koleje: [
      4,
      -24,
      r => {
        const o = N(0.62),
          k = r.f(0.95, 1.06);
        for (const [t, v] of [
          [0.004, 1],
          [0.128 * k, 0.74]
        ]) {
          thud(o, t, 58 * k, 0.05, 1.3 * v);
          thud(o, t, 121 * k, 0.024, 0.7 * v);
          modes(o, t, 236 * k, METAL, 0.12 * v);
          sum(o, t, 0.12, r, [BP(720, 0.7, S)], q => E(-q / 0.022) * v, 0.5);
        }
        sum(o, 0, 0.6, r, [LP(210, 0.7, S)], t => bell(t, 0.14, 0.12), 0.7);
        return room(filt(o, [LP(2600, 0.6, S)]), S, { rt: 0.3, mix: 0.1, size: 0.8, tail: 0.15 });
      }
    ],
    // lokomotiva zahouká a krajina jí to vrátí
    houkani: [
      2,
      -18,
      (r, v) => {
        const d = v ? 1.05 : 1.9,
          o = N(d + 0.5);
        for (const [f, g] of v
          ? [
              [311.1, 1],
              [370, 0.8],
              [466.2, 0.45]
            ]
          : [
              [277.2, 1],
              [349.2, 0.85],
              [415.3, 0.5]
            ]) {
          // prettier-ignore
          let p = r() * TAU;
          for (let i = 0; i < d * S + 0.3 * S && i < o.length; i++) {
            const t = i / S,
              a = (1 - E(-t / 0.05)) * (t < d ? 1 : E(-(t - d) / 0.07));
            p += (TAU * f * (1 - 0.045 * E(-t / 0.07) - (t > d ? (t - d) * 0.25 : 0))) / S;
            o[i] += g * a * (sin(p) + 0.62 * sin(2 * p) + 0.4 * sin(3 * p) + 0.2 * sin(4 * p) + 0.12 * sin(5 * p)) * 0.3;
          }
        }
        sum(o, 0, d + 0.2, r, [BP(1500, 0.6, S)], t => (1 - E(-t / 0.03)) * (t < d ? 1 : E(-(t - d) / 0.05)), 0.16);
        drive(o, 1.4);
        return dalka(o, 2300, 0.42, 3.8, 2.8);
      },
      1
    ],
    // expres: hluboký trojzvuk dvakrát za sebou, podruhé dlouhý a pomalu klesá. Slyšet je přes půl kraje
    expres: [
      1,
      -17,
      r => {
        const o = N(5.4);
        for (const [f, g] of [
          [155.6, 1],
          [196, 0.9],
          [233.1, 0.75],
          [311.1, 0.4]
        ]) {
          let p = r() * TAU;
          for (const [t0, d, kles] of [
            [0, 0.75, 0],
            [1.15, 3.4, 0.05]
          ])
            for (let i = 0; i < (d + 0.4) * S; i++) {
              const t = i / S,
                k = Math.floor(t0 * S) + i,
                a = (1 - E(-t / 0.09)) * (t < d ? 1 : E(-(t - d) / 0.11));
              if (k >= o.length) break;
              p += (TAU * f * (1 - 0.05 * E(-t / 0.09) - kles * (t / d) ** 2 + 0.0025 * sin(TAU * 4.6 * t))) / S;
              o[k] += g * a * (sin(p) + 0.55 * sin(2 * p) + 0.36 * sin(3 * p) + 0.16 * sin(4 * p) + 0.08 * sin(5 * p)) * 0.27;
            }
        }
        sum(o, 0, 0.95, r, [BP(1100, 0.6, S)], t => (1 - E(-t / 0.05)) * (t < 0.75 ? 1 : E(-(t - 0.75) / 0.06)), 0.1);
        sum(o, 1.15, 3.7, r, [BP(1100, 0.6, S)], t => (1 - E(-t / 0.05)) * (t < 3.4 ? 1 : E(-(t - 3.4) / 0.08)), 0.1);
        drive(o, 1.3);
        return dalka(o, 1900, 0.5, 4.6, 3.4);
      },
      1
    ],
    // výfuk parního stroje: rána páry do komína, každý čtvrtý výfuk je silnější
    v_buch: [
      4,
      -17,
      (r, v) => {
        const o = N(0.62),
          k = [1, 0.74, 0.84, 0.7][v];
        thud(o, 0, 74, 0.07, 0.55 * k);
        sum(o, 0, 0.5, r, [BP(230, 0.8, S)], t => (1 - E(-t / 0.006)) * E(-t / 0.075), 1.1 * k);
        sum(o, 0.004, 0.55, r, [BP(820 + 90 * v, 0.6, S)], t => (1 - E(-t / 0.012)) * E(-t / 0.095), 0.62 * k);
        sum(o, 0.012, 0.6, r, [HP(2400, 0.6, S)], t => (1 - E(-t / 0.03)) * E(-t / 0.13), 0.11 * k);
        drive(o, 1.7);
        return [o];
      },
      1
    ],
    // spřáhla: vlna cvaknutí běží soupravou od stroje dozadu
    v_sprahla: [
      3,
      -19,
      (r, v) => {
        const o = N(2.2);
        for (let i = 0, t = 0.02; i < 6; i++, t += r.f(0.13, 0.22) * (1 - i * 0.04)) {
          const k = 0.95 * 0.76 ** i;
          thud(o, t, 92 - i * 5, 0.045, 0.6 * k);
          modes(o, t, r.f(190, 240) - i * 6, METAL, 0.2 * k);
          sum(o, t, 0.05, r, [BP(2100, 0.7, S)], t => E(-t / 0.008), 0.4 * k);
        }
        return room(filt(o, [LP(5200, 0.6, S)]), S, { rt: 0.6, mix: 0.2 + v * 0.02, size: 1.4, tail: 0.5 });
      },
      1
    ],
    // vzduch z brzd: 0 = zastavení, dlouhý výdech a cvaknutí; 1 = odbrzdění
    v_syk: [
      2,
      -23,
      (r, v) => {
        const o = N(v ? 1.1 : 2.4),
          d = v ? 0.16 : 0.5;
        sum(o, 0.03, v ? 0.9 : 2.2, r, [HP(1500, 0.6, S), LP(7600, 0.6, S)], t => (1 - E(-t / 0.02)) * E(-t / d), 0.5);
        sum(o, 0.03, v ? 0.6 : 1.6, r, [BP(620, 1.4, S)], t => (1 - E(-t / 0.03)) * E(-t / (d * 0.7)), 0.3);
        thud(o, 0, 120, 0.03, 0.3);
        modes(o, 0.004, 430, METAL, 0.09);
        if (!v)
          for (let i = 0; i < 3; i++) {
            const t = 1.1 + i * 0.32;
            sum(o, t, 0.2, r, [BP(3100, 0.8, S)], u => E(-u / 0.03), 0.09);
          }
        return [filt(o, [LP(7000, 0.6, S)])];
      },
      1
    ],
    // vagon zavrže v oblouku: dřevo skříně a péro
    v_vrz: [
      4,
      -27,
      (r, v) => {
        const d = r.f(0.5, 1.1),
          o = N(d + 0.3);
        let p = 0,
          f = r.f(150, 260) * (v % 2 ? 1.5 : 1);
        for (let i = 0; i < d * S; i++) {
          const t = i / S,
            u = t / d;
          f *= 1 + (r() - 0.5) * 0.0016;
          p += (TAU * f * (1 + 0.35 * u)) / S;
          // tře se po skocích, proto pila a ne sinus
          const w = ((p / TAU) % 1) * 2 - 1;
          o[i] = w * w * w * sin(Math.PI * u) ** 1.5 * (0.5 + 0.5 * sin(t * 46 + 3 * sin(t * 9)));
        }
        return room(filt(o, [BP(720, 1.4, S), LP(2600, 0.7, S)]), S, { rt: 0.25, mix: 0.16, size: 0.5, tail: 0.2 });
      },
      1
    ],
    // trojhlas: tři leštěné trouby v durovém sextakordu, dlouze a krátce
    pistala1: [
      2,
      -16,
      (r, v) => {
        const o = N(3.1),
          hra = (at: number, d: number) => {
            for (const [f, g, zp] of [
              [311.1, 1, 0],
              [392, 0.85, 0.03],
              [523.3, 0.6, 0.055]
            ]) {
              let p = r() * TAU;
              for (let i = 0; i < (d + 0.4) * S; i++) {
                const t = i / S - zp;
                if (t < 0) continue;
                const a = (1 - E(-t / 0.035)) * (t < d ? 1 : E(-(t - d) / 0.08)),
                  n = Math.floor(at * S) + i;
                if (n >= o.length) break;
                p += (TAU * f * (1 - 0.03 * E(-t / 0.05) + 0.0018 * sin(t * 34))) / S;
                // mosaz: jas přichází až s tlakem
                const j = 1 - E(-t / 0.11);
                o[n] +=
                  g * a * (sin(p) + 0.7 * sin(2 * p) + j * (0.52 * sin(3 * p) + 0.34 * sin(4 * p) + 0.24 * sin(5 * p) + 0.14 * sin(6 * p))) * 0.26;
              }
            }
            sum(o, at, d + 0.2, r, [BP(2100, 0.5, S)], t => (1 - E(-t / 0.02)) * (t < d ? 1 : E(-(t - d) / 0.05)), 0.1);
          };
        if (v) (hra(0, 0.32), hra(0.52, 0.32), hra(1.04, 1.3));
        else (hra(0, 1.35), hra(1.7, 0.9));
        drive(o, 1.6);
        return dalka(o, 3400, 0.4, 3.6, 2.8);
      },
      1
    ],
    // parníková siréna: hluboký zvon, dlouho se nadechuje a pára z ní syčí
    pistala2: [
      1,
      -14,
      r => {
        const d = 3.3,
          o = N(d + 1);
        for (const [f, g] of [
          [98, 1],
          [146.8, 0.8],
          [196, 0.62],
          [247, 0.3]
        ]) {
          let p = r() * TAU,
            q = r() * TAU;
          for (let i = 0; i < o.length; i++) {
            const t = i / S,
              a = (1 - E(-t / 0.22)) * (t < d ? 1 : E(-(t - d) / 0.16)),
              gl = 1 - 0.16 * E(-t / 0.18) - (t > d ? (t - d) * 0.3 : 0);
            p += (TAU * f * gl) / S;
            q += (TAU * f * 1.0045 * gl) / S;
            o[i] += g * a * (0.7 + 0.1 * sin(t * 21 + f)) * (sin(p) + 0.6 * sin(q) + 0.5 * sin(2 * p) + 0.3 * sin(3 * p) + 0.12 * sin(5 * p)) * 0.24;
          }
        }
        sum(o, 0, d + 0.7, r, [HP(500, 0.6, S), LP(2600, 0.6, S)], t => (0.3 + 0.7 * E(-t / 0.3)) * (t < d ? 1 : E(-(t - d) / 0.3)), 0.24);
        drive(o, 1.5);
        return dalka(o, 1900, 0.5, 5, 4);
      },
      1
    ],
    // parní varhany: devět píšťal zahraje krátkou melodii v moll, každý tón si lupne ventilem
    pistala3: [
      2,
      -16,
      (r, v) => {
        // [kdy, jak dlouho, tóny]
        const Q: [number, number, number[]][] = v
            ? [
                [0, 0.3, [62, 74]],
                [0.36, 0.3, [69]],
                [0.72, 0.3, [70, 65]],
                [1.08, 0.62, [69, 62]],
                [1.8, 0.3, [67, 58]],
                [2.16, 0.3, [65]],
                [2.52, 0.3, [64, 57]],
                [2.88, 1.5, [62, 57, 74, 50]]
              ]
            : [
                [0, 0.42, [69, 62]],
                [0.5, 0.2, [69]],
                [0.75, 0.42, [74, 65]],
                [1.25, 0.2, [72]],
                [1.5, 0.42, [70, 62]],
                [2.0, 0.2, [69]],
                [2.25, 0.42, [67, 58]],
                [2.75, 0.2, [69]],
                [3.0, 1.6, [62, 65, 69, 50]]
              ],
          o = N(5.4);
        for (const [at, d, M] of Q)
          for (const m of M) {
            const f = mtof(m) * (1 + r.f(-0.004, 0.004));
            let p = r() * TAU;
            const a0 = Math.floor((at + r.f(0, 0.012)) * S);
            for (let i = 0; i < (d + 0.3) * S && a0 + i < o.length; i++) {
              const t = i / S,
                a = (1 - E(-t / 0.018)) * (t < d ? 1 : E(-(t - d) / 0.045));
              p += (TAU * f * (1 - 0.05 * E(-t / 0.02) + 0.004 * sin(t * 36 + m))) / S;
              o[a0 + i] += a * (sin(p) + 0.28 * sin(2 * p) + 0.34 * sin(3 * p) + 0.08 * sin(5 * p)) * (m < 56 ? 0.34 : 0.24);
            }
            sum(o, at, d + 0.15, r, [BP(Math.min(5200, f * 4), 1.4, S)], t => (0.35 + E(-t / 0.03)) * (t < d ? 1 : E(-(t - d) / 0.04)), 0.12);
            thud(o, at + 0.002, 190, 0.012, 0.18);
          }
        drive(o, 1.25);
        return dalka(o, 4200, 0.36, 3.4, 2.6);
      },
      1
    ],
    // brzdy: špalky se rozezpívají, zpívají níž a níž, a nakonec vagony dosednou na sebe
    brzdy: [
      2,
      -23,
      (r, v) => {
        const s = 3.4,
          o = N(s),
          k = v ? 1.08 : 0.94;
        mix(o, rub(2.6, r, t => 420 * k * (1 - 0.24 * t) + 26 * sin(t * 31), t => up(t, 0.5) * up(2.6 - t, 0.5), [[1240 * k, 22, 0.05], [1870 * k, 26, 0.03], [830 * k, 14, 0.03]], 0.05), 0, 0.3); // prettier-ignore
        sum(o, 0, 2.7, r, [BP(980, 0.6, S)], t => up(t, 0.4) * up(2.7 - t, 0.9), 0.3);
        sum(o, 0, 2.8, r, [LP(190, 0.7, S)], t => up(2.8 - t, 2.6), 0.8);
        for (let i = 0; i < 4; i++) {
          thud(o, 2.62 + i * 0.09 * r.f(0.8, 1.2), 72, 0.05, 0.8 - i * 0.15);
          modes(o, 2.62 + i * 0.09, 290 * r.f(0.9, 1.1), METAL, 0.22 - i * 0.04);
        }
        return room(filt(o, [LP(3400, 0.6, S), PK(2900, 0.8, -4, S)]), S, { rt: 1.4, mix: 0.18, size: 1.6, damp: 1800, tail: 1 });
      },
      1
    ],
    // vítr ve výšce, kde mu nic nestojí v cestě
    wind: [
      3,
      -26,
      (r, v) => {
        const s = 4.4,
          o = N(s),
          c = 1.7 + v * 0.35,
          g = (t: number) => bell(t, c, 0.8) + 0.35 * bell(t, c + 1.3, 0.5);
        for (const [f, q, k] of [[230, 0.8, 1.1], [460, 1.6, 0.7], [820, 7, 0.4]]) sum(o, 0, s, r, [BP(f * r.f(0.9, 1.1), q, S)], t => g(t) * (0.8 + 0.2 * sin(t * (3 + q) + f)), k); // prettier-ignore
        return room(filt(o, [LP(2400, 0.6, S)]), S, { rt: 2.4, mix: 0.2, size: 2.4, damp: 1500, tail: 1.4, fade: 0.4 });
      },
      1
    ],
    // ——— za dveřmi a na dvoře ———
    // děti kdesi na dvoře: zavolání, smích, zase nic
    deti: [
      6,
      -29,
      (r, v) => {
        const o = N(1.7),
          vol = (at: number, d: number, f: number, k: number, up2: number) =>
            mix(o, voice(d, r, { f0: t => f * (1 + up2 * bell(t, d * 0.45, d * 0.3)) * (1 + 0.01 * sin(TAU * 6 * t)), a: t => up(t, 0.03) * up(d - t, 0.09), F: [[() => 880, 2.4, 1], [() => 1650, 3.4, 0.7], [() => 2900, 4, 0.2]], air: 0.12 }), at * S, k); // prettier-ignore
        if (v % 3 === 0) {
          vol(0.02, r.f(0.3, 0.42), r.f(390, 470), 1, 0.35);
          if (v) vol(0.75, 0.24, r.f(440, 520), 0.55, 0.2);
        } else if (v % 3 === 1)
          for (let i = 0; i < 5; i++) vol(0.02 + i * 0.165 * r.f(0.92, 1.08), 0.11, (520 - i * 24) * r.f(0.96, 1.04), 0.85 - i * 0.12, 0.18);
        else {
          vol(0.02, 0.16, r.f(420, 480), 0.8, 0.1);
          vol(0.24, 0.42, r.f(480, 560), 1, 0.22);
        }
        return dalka(o, 2700, 0.34, 1.7, 1.2);
      },
      3
    ],
    tramvaj_zvonek: [
      3,
      -28,
      (r, v) => {
        const o = N(1.6),
          f = 1080 * r.f(0.97, 1.03);
        for (let i = 0; i <= v; i++)
          for (const [q, g, d] of [[1, 1, 0.36], [2.4, 0.5, 0.2], [3.9, 0.26, 0.1]]) ring(o, ((0.01 + i * 0.21) * S) | 0, (TAU * f * q) / S, 0.32 * g, 0, 10, d * S); // prettier-ignore
        return dalka(o, 2300, 0.36, 2.4, 1.7);
      },
      1
    ],
    // soused spí a celý dům to ví
    chrapani: [
      3,
      -32,
      r => {
        const o = N(3.8),
          k = r.f(0.86, 1.12);
        mix(o, rub(1.35, r, t => (31 - 6 * t) * k, t => up(t, 0.5) * up(1.35 - t, 0.18), [[215 * k, 4, 0.2], [420 * k, 5, 0.12], [900, 5, 0.03]], 0.35), 0.05 * S, 0.8); // prettier-ignore
        sum(o, 0.05, 1.35, r, [BP(520, 0.8, S)], t => up(t, 0.6) * up(1.35 - t, 0.2), 0.3);
        sum(o, 1.95, 1.3, r, [BP(700 * k, 1.1, S)], t => bell(t, 0.35, 0.22), 0.34);
        return dvermi(o, 620);
      },
      3
    ],
    // hovor za dveřmi: slova nerozeznáš, jen kdo se hádá a kdo ustupuje
    hlasy_dvere: [
      6,
      -31,
      (r, v) => {
        const o = N(3.1),
          a = [112, 205, 98][v % 3] * r.f(0.95, 1.06),
          b = [215, 126, 182][v % 3] * r.f(0.95, 1.06),
          t = rec(o, 0.03, r.int(4, 7), r, a, 1);
        if (v < 4) rec(o, t + r.f(0.1, 0.35), r.int(2, 6), r, b, 0.8);
        return dvermi(o, 520);
      },
      3
    ],
    // někdo si za zdí pustil rádio: tři různé písničky, každá ze dvou taktů
    radio_dvere: [
      3,
      -32,
      (r, v) => {
        const M = [
            [[0, 69, 2], [2, 74, 1], [3, 72, 1], [4, 70, 2], [6, 69, 1], [7, 67, 1], [8, 69, 3.4]], // prettier-ignore
            [[0, 62, 1], [1, 65, 1], [2, 69, 1.5], [3.5, 67, 0.5], [4, 65, 1], [5, 64, 1], [6, 62, 3.4]], // prettier-ignore
            [[0, 65, 1.5], [1.5, 67, 0.5], [2, 69, 2], [4, 72, 1.5], [5.5, 70, 0.5], [6, 69, 2.8]] // prettier-ignore
          ][v],
          d = [0.36, 0.42, 0.4][v],
          o = N(4.6);
        for (const [q, m, l] of M) {
          const f = mtof(m),
            a = ((0.03 + q * d) * S) | 0,
            n = (l * d * S) | 0;
          for (let i = 0; i < n && a + i < o.length; i++) {
            const t = i / S,
              x = TAU * f * t + 0.05 * sin(TAU * 5.4 * t) * Math.min(1, t * 3) * 6;
            o[a + i] += (sin(x) + 0.6 * sin(2 * x) + 0.5 * sin(3 * x) + 0.2 * sin(4 * x)) * 0.16 * up(t, 0.02) * up(l * d - t, 0.05);
          }
        }
        for (let q = 0; q < 10; q++) thud(o, 0.03 + q * d, q % 3 ? 164 : 98, 0.05, q % 3 ? 0.16 : 0.3);
        filt(o, [HP(240, 0.8, S), PK(760, 1, 5, S)]);
        return dvermi(o, 760);
      },
      3
    ],
    nadobi: [
      5,
      -31,
      r => {
        const o = N(1.4);
        let t = 0.01;
        for (let i = 0; i < r.int(3, 6); i++) {
          const f = r.f(1150, 2100);
          for (const [q, g, d] of [[1, 1, 0.09], [2.32, 0.5, 0.05], [4.1, 0.2, 0.03]]) ring(o, (t * S) | 0, (TAU * f * q) / S, 0.3 * g * r.f(0.5, 1), 0, 6, d * S); // prettier-ignore
          thud(o, t, 240, 0.012, 0.16);
          t += r.f(0.07, 0.36);
          if (t > 1.2) break;
        }
        return dvermi(o, 1500);
      },
      3
    ],
    // ——— zámky a páky ———
    // velká páka: ozubená západka přeskočí a rameno dosedne
    paka: [
      3,
      -21,
      r => {
        const o = N(0.95),
          k = r.f(0.93, 1.07);
        for (let i = 0, t = 0.005; i < 5; i++, t += 0.062 - i * 0.007) {
          clack(o, t, r, 820 * k * r.f(0.95, 1.05), 0.34 + i * 0.05);
          thud(o, t, 160, 0.012, 0.3);
        }
        mix(o, rub(0.3, r, t => 90 + 260 * t, t => bell(t, 0.17, 0.07), [[460 * k, 10, 0.08], [1020 * k, 12, 0.05]], 0.3), 0.02 * S, 0.3); // prettier-ignore
        thud(o, 0.33, 70 * k, 0.07, 1.5);
        modes(o, 0.33, 205 * k, METAL, 0.6);
        clack(o, 0.332, r, 560 * k, 0.6);
        return room(filt(o, [LP(5200, 0.6, S), PK(3200, 0.8, -3, S)]), S, { rt: 1, mix: 0.12, size: 1.2, damp: 2100, tail: 0.7 });
      },
      1
    ],
    // závora zajede a dveře povolí
    zavora: [
      2,
      -20,
      r => {
        const o = N(1.4),
          k = r.f(0.94, 1.06);
        mix(o, rub(0.42, r, t => 70 + 210 * t, t => up(t, 0.05) * up(0.42 - t, 0.06), [[330 * k, 9, 0.1], [760 * k, 11, 0.07], [1430 * k, 12, 0.03]], 0.35), 0, 0.45); // prettier-ignore
        thud(o, 0.44, 62 * k, 0.1, 1.7);
        modes(o, 0.44, 176 * k, METAL, 0.75);
        clack(o, 0.441, r, 480 * k, 0.6);
        mix(o, rub(0.5, r, t => 26 + 14 * sin(t * 9), t => bell(t, 0.24, 0.12), [[148 * k, 9, 0.12], [410 * k, 12, 0.05]], 0.3), 0.72 * S, 0.34); // prettier-ignore
        return room(filt(o, [LP(4600, 0.6, S)]), S, { rt: 1.8, mix: 0.2, size: 1.7, damp: 1800, tail: 1.3 });
      },
      1
    ],
    // závora narazí a nepustí
    zasek: [
      3,
      -21,
      r => {
        const o = N(0.7),
          k = r.f(0.93, 1.08);
        mix(o, rub(0.13, r, t => 110 + 200 * t, t => up(0.13 - t, 0.04), [[390 * k, 9, 0.08], [880 * k, 10, 0.05]], 0.3), 0, 0.4); // prettier-ignore
        thud(o, 0.13, 94 * k, 0.045, 1.4);
        clack(o, 0.131, r, 620 * k, 0.7);
        for (let i = 0; i < 4; i++) modes(o, 0.17 + i * 0.045 * r.f(0.85, 1.15), 520 * k * r.f(0.9, 1.1), METAL, 0.13 - i * 0.025);
        return room(filt(o, [LP(4200, 0.6, S)]), S, { rt: 0.9, mix: 0.12, size: 1.2, damp: 1800, tail: 0.6 });
      },
      1
    ],
    // ——— vysílačka a přijímač ———
    // klíčování: cvakne, zašumí, cvakne
    eter_klik: [
      3,
      -27,
      r => {
        const d = r.f(0.12, 0.2),
          o = N(d + 0.12);
        clack(o, 0.002, r, 1500, 0.4);
        sum(o, 0.006, d, r, [HP(480, 0.7, S), BP(1500, 0.7, S)], t => up(t, 0.004) * up(d - t, 0.006), 0.8);
        clack(o, d + 0.008, r, 1150, 0.5);
        return [filt(o, [LP(3400, 0.7, S)])];
      },
      1
    ],
    // jehla dosedla na stanici: relé cvakne a obvod se rozezní
    dosed: [
      3,
      -26,
      r => {
        const o = N(0.55),
          f = 293.7;
        clack(o, 0.002, r, 1050 * r.f(0.95, 1.06), 0.36);
        thud(o, 0.002, 170, 0.014, 0.4);
        let p = 0;
        for (let i = 0; i < 0.5 * S; i++) {
          const t = i / S;
          p += (TAU * f * (1 + 0.5 * E(-t / 0.03))) / S;
          o[i] += 0.16 * sin(p) * up(t, 0.02) * E(-t / 0.13);
        }
        return [filt(o, [LP(3600, 0.6, S)])];
      }
    ],
    // elektronky se rozžhaví: nejdřív síťový brum, pak drobné praskání skla
    elektronky: [
      2,
      -30,
      r => {
        const s = 2.6,
          o = gen(s, t => {
            const a = up(t, 0.9) * up(s - t, 0.7);
            return (0.5 * sin(TAU * 100 * t) + 0.24 * sin(TAU * 200 * t + 1) + 0.16 * sin(TAU * 300 * t) + 0.07 * sin(TAU * 500 * t)) * a * 0.5;
          });
        for (let i = 0; i < 11; i++) modes(o, 0.25 + r() ** 1.3 * 1.9, r.f(1500, 2900), [[1, 1, 0.012], [2.1, 0.4, 0.007]], r.f(0.05, 0.16)); // prettier-ignore
        grit(o, 0.3, 1.8, 26, r, [900, 3000], [0.0004, 0.0016], 0.2);
        return [filt(o, [LP(3600, 0.6, S)])];
      },
      1
    ],
    // tlampač na sloupu se probudí: rána do membrány, brum a krátké zapískání zpětné vazby
    tlampac: [
      2,
      -23,
      r => {
        const s = 1.5,
          o = N(s),
          f = r.f(610, 720);
        thud(o, 0.004, 120, 0.03, 1);
        clack(o, 0.004, r, 700, 0.6);
        sum(o, 0.01, 1.4, r, [BP(1100, 0.8, S)], t => up(t, 0.02) * up(1.4 - t, 0.1), 0.2);
        for (let i = 0; i < 1.4 * S; i++) {
          const t = i / S;
          o[i] +=
            (0.12 * sin(TAU * 100 * t) + 0.08 * sin(TAU * 300 * t)) * up(t, 0.05) * up(1.4 - t, 0.1) +
            0.2 * sin(TAU * f * t + 0.4 * sin(TAU * 7 * t)) * bell(t, 0.5, 0.13);
        }
        drive(o, 1.6);
        return dalka(filt(o, [HP(320, 0.8, S), PK(1300, 1.1, 5, S)]), 2300, 0.36, 2.4, 1.6);
      },
      1
    ],
    // ——— noc ———
    // někdo jde ve sněhu kolem domu: pět kroků, a pak se zastaví
    kroky_snih: [
      4,
      -29,
      (r, v) => {
        const n = 4 + (v % 3),
          o = N(n * 0.62 + 0.7);
        let t = 0.03;
        for (let i = 0; i < n; i++) {
          const k = v > 1 ? 1 - i * 0.12 : 0.55 + i * 0.1;
          grit(o, t, 0.17, 90, r, [420, 2600], [0.001, 0.005], k, x => (1 - x) ** 0.6 * Math.min(1, x * 5));
          sum(o, t, 0.2, r, [LP(480, 0.7, S)], q => bell(q, 0.05, 0.035), 0.6 * k);
          t += r.f(0.52, 0.64);
        }
        return room(filt(o, [LP(1900, 0.6, S)]), S, { rt: 0.9, mix: 0.14, size: 1.6, damp: 1100, tail: 0.6 });
      },
      1
    ],
    // psi štěkají, a pak najednou přestanou uprostřed štěknutí
    psi_ticho: [
      2,
      -28,
      (r, v) => {
        const o = N(2.1),
          haf = (at: number, d: number, f: number, k: number) =>
            mix(o, voice(d + 0.05, r, { f0: t => f * (0.74 + 0.48 * bell(t, d * 0.35, d * 0.3)), a: t => up(t, 0.012) * E(-Math.max(0, t - d * 0.5) / 0.03), F: [[() => 680, 2.4, 1], [() => 1420, 3, 0.6]], air: 0.3, rough: 0.35 }), at * S, k); // prettier-ignore
        for (const [t, f, k] of v ? [[0.02, 400, 1], [0.34, 300, 0.7], [0.62, 410, 0.9]] : [[0.02, 330, 0.9], [0.3, 460, 0.7], [0.55, 335, 1], [0.8, 455, 0.6]]) haf(t, 0.14, f, k); // prettier-ignore
        // poslední se zlomí do zakňučení
        const a = v ? 0.92 : 1.05;
        mix(o, voice(0.42, r, { f0: t => 640 - 420 * t, a: t => up(t, 0.02) * up(0.42 - t, 0.2), F: [[() => 760, 2.6, 1], [() => 1500, 3, 0.4]], air: 0.08 }), a * S, 0.34); // prettier-ignore
        return dalka(o, 1800, 0.36, 2.2, 1.2);
      },
      3
    ],
    // lampa dostala kamenem: žárovka praskne, sklo dopadne na zem, drát ještě zajiskří
    sklo_lampy: [
      3,
      -20,
      r => {
        const o = N(1.5),
          k = r.f(0.92, 1.1);
        sum(o, 0.001, 0.05, r, [HP(500, 0.7, S)], t => E(-t / 0.006), 1.3);
        thud(o, 0.001, 190, 0.016, 0.9);
        modes(o, 0.004, 860 * k, METAL, 0.2);
        for (let i = 0; i < 20; i++) modes(o, 0.03 + r() ** 1.6 * 0.2, r.f(1700, 3900) * k, [[1, 1, 0.026], [1.7, 0.5, 0.014]], 0.13 * r()); // prettier-ignore
        for (let i = 0; i < 22; i++) modes(o, 0.52 + r() ** 1.8 * 0.55, r.f(1500, 3600) * k, [[1, 1, 0.02], [1.8, 0.4, 0.01]], 0.15 * r()); // prettier-ignore
        for (let i = 0; i < 9; i++) sum(o, 0.2 + i * 0.01 * r.f(0.8, 1.6), 0.012, r, [BP(1900, 0.8, S)], t => E(-t / 0.002), 0.4);
        return room(filt(o, [LP(6400, 0.6, S), PK(3400, 0.8, -4, S)]), S, { rt: 1.5, mix: 0.16, size: 1.8, damp: 2400, tail: 1 });
      }
    ],
    // ——— domov ———
    // něco, co je jen tady: tři tóny vzhůru nad teplým základem
    objev: [
      1,
      -20,
      () => {
        const o = st(3.4);
        tone(o, 0.01, 50, 0.3, { a: 0.09, d: 1.5, b: 0.5, bd: 0.9 });
        tone(o, 0.01, 57, 0.22, { a: 0.12, d: 1.4, b: 0.45, bd: 0.9 });
        [69, 72, 74, 81].forEach((m, i) => tone(o, 0.08 + i * 0.16, m, 0.3 - i * 0.02, { a: 0.006, d: 0.7 + i * 0.22, b: 0.36 }));
        tone(o, 0.56, 86, 0.05, { a: 0.02, d: 1.3, b: 0.3, det: 5 });
        return o;
      }
    ],
    // páková drezína: záběr zavrže ve dřevě a ozubené kolo ho třikrát přeskočí
    drezina: [
      4,
      -26,
      r => {
        const o = N(0.68),
          k = r.f(0.93, 1.07);
        mix(o, rub(0.3, r, t => (72 + 90 * t) * k, t => up(t, 0.05) * up(0.3 - t, 0.1), [[318 * k, 12, 0.09], [702 * k, 15, 0.06], [1180 * k, 18, 0.03]], 0.14), 0.01 * S, 0.5); // prettier-ignore
        for (const [t, v] of [
          [0.2, 0.5],
          [0.29, 0.65],
          [0.39, 1]
        ]) {
          clack(o, t, r, 820 * k, 0.5 * v);
          modes(o, t, 410 * k, METAL, 0.16 * v);
          thud(o, t, 104 * k, 0.03, 0.6 * v);
        }
        thud(o, 0.46, 62, 0.05, 0.8);
        return room(filt(o, [LP(3000, 0.6, S)]), S, { rt: 0.5, mix: 0.12, size: 1.2, tail: 0.25 });
      },
      2
    ],
    // sanice se utrhnou od ledu a rozjedou se: sykot stoupá a zůstane rovný
    skluz: [
      2,
      -24,
      r => {
        const s = 2.6,
          o = N(s);
        clack(o, 0.01, r, 620, 0.5);
        thud(o, 0.015, 92, 0.05, 0.6);
        sum(
          o,
          0.04,
          s - 0.05,
          r,
          [BP(1500, 0.7, S), LP(5200, 0.7, S)],
          t => up(t, 1.1) * up(s - 0.05 - t, 0.9) * (0.8 + 0.2 * sin(TAU * 1.7 * t)),
          0.8
        );
        sum(o, 0.04, s - 0.05, r, [BP(320, 0.9, S)], t => up(t, 0.7) * up(s - 0.05 - t, 0.8), 0.5);
        grit(o, 0.1, 2.1, 70, r, [900, 4200], [0.0008, 0.004], 0.5, x => (1 - x) ** 0.5);
        return room(o, S, { rt: 0.5, mix: 0.08, size: 2, damp: 3000, tail: 0.3 });
      },
      1
    ],
    // sáně dobrzdí patou ve sněhu a dosednou
    dobrzdi: [
      2,
      -23,
      r => {
        const s = 1.7,
          o = N(s);
        sum(o, 0.01, 1.35, r, [BP(1150, 0.7, S), LP(4200, 0.7, S)], t => up(t, 0.06) * (1 - t / 1.36) ** 1.3, 1);
        grit(o, 0.05, 1.1, 130, r, [700, 3600], [0.001, 0.006], 0.9, x => (1 - x) ** 0.8);
        thud(o, 1.22, 78, 0.06, 0.8);
        clack(o, 1.24, r, 480, 0.35);
        return room(o, S, { rt: 0.4, mix: 0.08, size: 2, damp: 2600, tail: 0.25 });
      },
      1
    ],
    // sobí postroj: řemeny zavrzají, rolničky se rozklepou v rytmu kopyt
    postroj: [
      3,
      -24,
      r => {
        const s = 2.2,
          o = N(s),
          F = [r.f(2050, 2250), r.f(2500, 2750), r.f(3050, 3300)];
        mix(o, rub(0.34, r, t => 120 + 130 * t, t => up(t, 0.06) * up(0.34 - t, 0.1), [[420, 9, 0.08], [890, 12, 0.05]], 0.2), 0.02 * S, 0.7); // prettier-ignore
        for (let i = 0; i < 7; i++) {
          const t = 0.2 + i * 0.25 + r.f(-0.02, 0.02),
            v = 0.5 + 0.5 * up(i / 7, 0.5);
          // kopyto ve sněhu
          thud(o, t, 96, 0.035, 0.45 * v);
          grit(o, t, 0.07, 90, r, [900, 3600], [0.0008, 0.003], 0.35 * v);
          for (const f of F) if (r.ch(0.8)) ring(o, ((t + r.f(0, 0.05)) * S) | 0, (TAU * f * r.f(0.995, 1.005)) / S, 0.05 * v * r.f(0.5, 1), 0, 8, 0.16 * S); // prettier-ignore
        }
        return room(o, S, { rt: 0.7, mix: 0.12, size: 2.2, damp: 3200, tail: 0.4 });
      },
      2
    ],
    // kolo: pedál zabere, řetěz se napne a přeběhne přes převodník
    retez: [
      3,
      -27,
      r => {
        const s = 1.5,
          o = N(s);
        clack(o, 0.01, r, 1500, 0.5);
        modes(o, 0.012, 980, METAL, 0.12);
        // články: zprvu pomalu, pak čím dál rychleji
        for (let t = 0.08, d = 0.075; t < 1.25; t += d, d = Math.max(0.026, d * 0.965))
          clack(o, t + r.f(0, 0.003), r, r.f(2300, 3300), 0.2 * up(1.3 - t, 0.5));
        mix(
          o,
          rub(
            0.18,
            r,
            t => 640 + 300 * t,
            t => up(t, 0.03) * up(0.18 - t, 0.06),
            [[1320, 14, 0.05]],
            0.1
          ),
          0.55 * S,
          0.35
        );
        return room(filt(o, [HP(240, 0.7, S)]), S, { rt: 0.35, mix: 0.08, size: 1.2, tail: 0.2 });
      },
      2
    ],
    // špalky na ráfku: krátké pískavé zavrznutí a noha na zemi
    spalky: [
      3,
      -26,
      r => {
        const o = N(0.95),
          k = r.f(0.92, 1.1);
        mix(o, rub(0.5, r, t => (980 - 420 * t) * k, t => up(t, 0.05) * up(0.5 - t, 0.16), [[1960 * k, 22, 0.08], [2890 * k, 18, 0.04]], 0.16), 0.01 * S, 0.8); // prettier-ignore
        sum(o, 0.02, 0.5, r, [BP(2400, 0.8, S)], t => up(t, 0.05) * E(-t / 0.2), 0.22);
        thud(o, 0.6, 105, 0.04, 0.7);
        grit(o, 0.6, 0.12, 80, r, [900, 3800], [0.0008, 0.004], 0.5);
        return room(o, S, { rt: 0.35, mix: 0.08, size: 1.2, tail: 0.2 });
      },
      1
    ],
    // auto zastaví: guma po štěrku, péra se zhoupnou a ruční brzda cvakne po zubech
    pneu: [
      2,
      -22,
      r => {
        const s = 2.1,
          o = N(s);
        sum(o, 0.01, 1, r, [BP(620, 0.8, S), LP(2600, 0.7, S)], t => up(t, 0.05) * (1 - t / 1.01) ** 1.1, 1.1);
        grit(o, 0.02, 0.95, 170, r, [600, 4200], [0.001, 0.007], 0.9, x => (1 - x) ** 0.7);
        thud(o, 0.98, 58, 0.09, 1.1);
        mix(
          o,
          rub(
            0.3,
            r,
            t => 150 - 60 * t,
            t => up(t, 0.05) * up(0.3 - t, 0.12),
            [
              [310, 9, 0.08],
              [640, 12, 0.05]
            ],
            0.2
          ),
          1.02 * S,
          0.5
        );
        for (let i = 0; i < 5; i++) clack(o, 1.5 + i * 0.05, r, 1250 + i * 60, 0.32 + i * 0.05);
        return room(filt(o, [LP(4600, 0.7, S)]), S, { rt: 0.5, mix: 0.1, size: 2, damp: 2400, tail: 0.3 });
      },
      1
    ],
    // zvonek přejezdu: dvě misky, paličky do nich buší střídavě
    prejezd: [
      1,
      -24,
      r => {
        const o = N(3.6);
        for (let i = 0; i < 11; i++) {
          const f = i % 2 ? 712 : 846,
            t = 0.01 + i * 0.27 + r.f(0, 0.006);
          for (const [q, v, d] of [[1, 0.5, 0.34], [2.02, 0.24, 0.16], [2.74, 0.34, 0.12], [5.2, 0.12, 0.04]]) ring(o, (t * S) | 0, (TAU * f * q) / S, v * r.f(0.88, 1), q, 8, d * S); // prettier-ignore
          clack(o, t, r, 1700, 0.18);
        }
        return dalka(o, 3000, 0.3, 2.2, 1.4);
      },
      1
    ],
    // kdosi za zdí brouká ukolébavku na notu, kterou hráč zná z domova
    ukolebavka: [
      2,
      -29,
      (r, v) => {
        const T = 0.5,
          L: [number, number][] = v
            ? [[67, 1], [74, 2], [76, 1], [74, 2], [72, 1], [70, 2], [69, 1], [72, 3]] // prettier-ignore
            : [[69, 1], [76, 2], [77, 1], [76, 2], [74, 1], [70, 2], [69, 1], [74, 3]], // prettier-ignore
          s = L.reduce((q, [, d]) => q + d * T, 0),
          o = N(s + 0.6);
        let i = 0,
          p = 0,
          f = mtof(L[0][0] - 12);
        for (const [m, d] of L) {
          const n = (d * T * S) | 0,
            c = mtof(m - 12 + r.f(-0.12, 0.08));
          for (let j = 0; j < n; j++, i++) {
            const t = j / S,
              // hlas do tónu vyjede, chvilku ho drží a pak se zachvěje
              w = up(t, 0.07) * up(d * T - t, 0.09) * (0.8 + 0.2 * E(-t / 0.5));
            f += (c - f) * 0.0011;
            p += (TAU * f * (1 + 0.008 * up(t - 0.25, 0.3) * sin(TAU * 5.1 * t))) / S;
            o[i] += w * (sin(p) + 0.36 * sin(2 * p) + 0.13 * sin(3 * p) + 0.05 * sin(4 * p));
          }
          sum(o, (i - n) / S, 0.12, r, [BP(900, 0.8, S)], q => bell(q, 0.05, 0.03), 0.03);
        }
        return dvermi(o, 640);
      },
      1
    ],
    // věžní hodiny: jeden úder velkého zvonu, který se nese přes půl města
    odbiti: [
      1,
      -24,
      r => {
        const o = N(6.4),
          f = 246.9;
        for (const [q, a, d] of [
          [0.5, 0.42, 3.1],
          [1, 0.8, 2],
          [1.19, 0.6, 1.6],
          [1.5, 0.34, 1.2],
          [2, 1.15, 1.1],
          [2.52, 0.42, 0.6],
          [3.01, 0.45, 0.5],
          [4.1, 0.24, 0.3]
        ])
          for (const u of [-1.4, 1.4]) ring(o, 0.01 * S, (TAU * f * q * (1 + u * 0.0006)) / S, a * 0.5, q + u, 0.003 * S, d * S, 5);
        thud(o, 0.008, 92, 0.05, 0.5);
        sum(o, 0.008, 0.08, r, [BP(1100, 0.8, S)], t => E(-t / 0.008), 0.35);
        for (let i = 0; i < o.length; i++) o[i] *= up(6.4 - i / S, 2.4);
        return dalka(o, 2300, 0.32, 4.2, 2.2);
      },
      1
    ],
    // soused mlátí lžící do topení, že je tu hluk: slyší to celý dům
    topeni: [
      3,
      -25,
      (r, v) => {
        const o = N(1.5),
          k = r.f(0.94, 1.06);
        for (const t of [
          [0, 0.17, 0.34],
          [0, 0.13, 0.42, 0.55],
          [0, 0.21]
        ][v % 3]) {
          // prettier-ignore
          const g = r.f(0.8, 1);
          modes(
            o,
            0.01 + t,
            640 * k * r.f(0.99, 1.01),
            METAL.map(([a, b, c]) => [a, b, c * 0.7]),
            0.5 * g
          );
          modes(o, 0.012 + t, 215 * k, [[1, 1, 0.09], [2.3, 0.5, 0.05]], 0.5 * g); // prettier-ignore
          clack(o, 0.01 + t, r, 1900, 0.3 * g);
        }
        // trubky to roznesou dál po patrech
        return dalka(o, 1700, 0.22, 1.2, 0.7);
      },
      1
    ],
    // světlice: náplň bouchne, sykot stoupá nad hlavu a tam se rozhoří a prská
    svetlice: [
      2,
      -20,
      r => {
        const s = 4.2,
          o = N(s),
          h = r.f(0.55, 0.75);
        thud(o, 0.005, 88, 0.06, 1.1);
        sum(o, 0.005, 0.2, r, [BP(900, 0.6, S)], t => E(-t / 0.03), 1);
        sum(o, 0.03, h + 0.1, r, [BP(2600, 1.1, S)], t => up(t, 0.04) * up(h + 0.1 - t, 0.2) * (1 - (0.55 * t) / h), 0.7);
        sum(o, h, 0.25, r, [BP(520, 0.7, S)], t => E(-t / 0.05), 0.8);
        sum(o, h, s - h, r, [HP(1400, 0.7, S), LP(6200, 0.7, S)], t => up(t, 0.06) * E(-t / 1.5) * up(s - h - t, 0.7), 0.42);
        grit(o, h + 0.05, s - h - 0.9, 110, r, [1500, 5200], [0.0006, 0.003], 0.5, x => (1 - x) ** 1.2);
        return dalka(o, 5200, 0.26, 2.6, 1.4);
      },
      1
    ],
    // stroj jede naplno: otáčky vyletí a soukolí se rozezní s nimi
    motor_nahoru: [
      2,
      -22,
      r => {
        const s = 1.9,
          o = N(s),
          f0 = r.f(37, 43);
        let p = 0;
        for (let i = 0; i < o.length; i++) {
          const t = i / S,
            x = 1 - E(-t / 0.4);
          p += (TAU * f0 * (1 + 1.2 * x)) / S;
          o[i] =
            up(t, 0.05) * up(s - t, 0.7) * (sin(p) + 0.6 * sin(2 * p + 0.4) + 0.4 * sin(3 * p) + 0.2 * x * sin(7.02 * p) + 0.1 * x * sin(11.05 * p));
        }
        sum(o, 0, s, r, [BP(1300, 0.9, S)], t => up(t, 0.3) * up(s - t, 0.7) * (0.6 + 0.4 * sin(TAU * 23 * t)), 0.22);
        clack(o, 0.02, r, 900, 0.5);
        drive(o, 1.4);
        return room(filt(o, [LP(3200, 0.6, S), HP(45, 0.7, S)]), S, { rt: 0.6, mix: 0.12, size: 1.1, damp: 1800, tail: 0.4 });
      },
      1
    ],
    // sonda: zážeh, sloup ohně, a pak už jen hřmění, které odchází nahoru
    sonda: [
      1,
      -15,
      r => {
        const s = 8,
          o = N(s),
          z = pink(((s * S) | 0) + 2, r);
        sum(o, 0.02, 0.4, r, [LP(900, 0.7, S)], t => E(-t / 0.05), 1.6);
        thud(o, 0.02, 41, 0.3, 1.6);
        let a = 0,
          b = 0;
        for (let i = 0; i < o.length; i++) {
          const t = i / S,
            c = 1 - E((-TAU * (180 + 1500 * E(-t / 1.9))) / S);
          a += (z[i] - a) * c;
          b += (a - b) * c;
          o[i] += b * 2.4 * up(t, 0.25) * E(-Math.max(0, t - 1) / 2.1) * (1 + 0.22 * sin(TAU * (17 - t) * t) * E(-t / 3)) * up(s - t, 1.2);
        }
        grit(o, 0.3, 4.5, 150, r, [240, 1500], [0.002, 0.008], 0.4, x => (1 - x) ** 1.6);
        drive(o, 1.35);
        return dalka(o, 2600, 0.3, 4.6, 3);
      },
      1
    ]
  };
}
