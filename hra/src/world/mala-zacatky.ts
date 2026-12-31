// Místa jiných začátků: polární stanice ve vánici, opuštěná věznice, vlak ve sněhu a step, kam dopadla kapsle.
// Každé se pozná na první pohled a má pojmenované body (E.zac), po kterých hráče vede game/zacatky.ts.
import type { Stavitel } from './stavitel';
import type { KrajStav } from './stavebnice';
import type { Sezona } from './sezona';
import type { MestoO } from './mesto2';
import type { P2 } from './level';
import { q, kPrichodu, prijezd, okolo } from './mala-pomoc';
import { osa } from './mala-trat';
type Def = { w: [number, number]; h: [number, number]; f: (m: Stavitel, K: KrajStav, s: Sezona, po?: boolean, o?: MestoO) => void };
const PI = Math.PI;
/** Lano od kolíku ke kolíku: ve vánici je to jediná cesta. */
function lano(m: Stavitel, a: P2, b: P2) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)),
    ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i < n; i++) m.vec('lano_kul', a[0] + ((b[0] - a[0]) * (i + 0.5)) / n, a[1] + ((b[1] - a[1]) * (i + 0.5)) / n, ry, { free: true });
}
export const ZACATECNI: Record<string, Def> = {
  n_polar: {
    w: [112, 112],
    h: [92, 92],
    f(m, K) {
      const z = m.h - 12,
        r = m.r;
      prijezd(m, z, { hlina: true });
      const dum = m.dum('drevak', 22, 26, 0, { n: 1, p: 1, ruin: 0 }),
        lab = m.dum('laborator', 60, 12, 0, { ruin: 0.12 }),
        ag: P2 = [32, 46],
        st: P2 = [76, 52];
      m.vec('p_agregat', ag[0], ag[1] - 2, 0, { on: false });
      m.vec('sudy_nafty', ag[0] - 4, ag[1] - 2);
      m.vec('psi_bouda', 24, 41);
      m.vec('zavej', 21, 43, 0.4);
      m.vec('stozar', st[0] + 5, st[1] - 5, 0, { on: false });
      m.vec('kufr_vysilac', st[0], st[1] - 1.4, 0, { on: false });
      m.vec('kopule', 94, 38, 0, { on: false });
      m.vec('antena_talir', 58, 36, 0, { on: false });
      m.vec('vetrnik', 46, 30);
      m.vec('radar', 97, 56, 0, { on: false });
      m.vec('vlajky', 50, 58);
      m.vec('kufry', 38, 40);
      m.vec('ledove_bloky', 14, 54);
      m.vec('ledove_bloky', 17, 56, 0.5);
      m.vec('snehulak', 43, 42, 0.5);
      m.vec('stan_voj', 88, z - 12, 0, { on: false });
      lano(m, [st[0] - 3, st[1] + 1], [ag[0] + 5, ag[1] + 1]);
      lano(m, [ag[0] - 1, ag[1] - 5], [ag[0] - 1, 37]);
      for (const [x, y] of [
        [28, 39],
        [41, 47],
        [54, 50],
        [67, 52],
        [70, 27],
        [86, 46],
        [92, z - 3]
      ] as P2[])
        m.lampa(x, y, 0, false);
      for (const [x, y] of [
        [12, 38],
        [48, 22],
        [66, 60],
        [84, 28]
      ] as P2[])
        m.vec(r.pick(['zavej_hreben', 'zavej_vlnky']), x, y, r.f(-0.5, 0.5));
      m.E.zac = { od: [st[0] - 1, st[1] + 4], agregat: ag, pes: [21, 44], radio: st, sane: [m.w - 17, z + 1] };
      kPrichodu(m, dum, [46, z]);
      kPrichodu(m, lab, [72, 30]);
      m.pesina(ag, [54, 50], st, [m.w - 18, z]);
      m.haldy(q(4, 60, 40, z - 3), ['halda_uhli']);
      m.poli('kamen_velky', q(3, 3, m.w - 3, z - 3), 7, { ry: () => r.f(0, 6) });
      m.poli(K.drob, q(3, 3, m.w - 3, z - 3), 4);
    }
  },
  n_vezeni: {
    w: [100, 100],
    h: [84, 84],
    f(m, K) {
      const z = m.h - 12,
        r = m.r,
        cx = 48;
      prijezd(m, z, { hlina: true });
      const a = m.dum('veznice', 20, 10, 0, { ruin: 0.2 }),
        b = m.dum('drevak', 72, 14, 0, { n: 1, p: 1, ruin: 0.3 });
      m.plot(K.plotV, 6, 5, m.w - 6, z - 6, { dir: 0, mezery: [{ s: 'S', a: cx, w: 7 }] });
      m.vec('hlidkova_vez', 10, z - 12, 0, { on: false });
      m.vec('hlidkova_vez', m.w - 10, z - 12, 0, { on: true });
      m.vec('hlidkova_vez', m.w - 10, 9);
      m.vec('boudicka_straz', cx + 6, z - 9, 0, { on: true });
      m.vec('reflektor', cx - 8, z - 10, 0, { on: true, vl: true });
      m.vec('zavora', cx + 1, z - 3, 0, { on: false });
      m.hlina(12, 25, m.w - 12, z - 9, 60);
      m.pas('drat_ostnaty', 14, 36, 40, 36, 3, 0, { sance: 0.8 });
      m.pas('drat_ostnaty', 58, 36, 88, 36, 3, 0, { sance: 0.8 });
      for (let i = 0; i < 3; i++) m.vec('klady', 20 + i * 7, 44);
      m.vec('ziguli', 70, 52, 0.3, { broken: true });
      m.vec('zil', 82, 48, PI / 2, { broken: true });
      m.vec('barel', 62, 46, 0, { on: false });
      m.vec('kontejnery', 14, 56);
      m.vec('sibenice_vlajka', cx - 14, 40);
      for (let i = 0; i < 4; i++) m.lampa(22 + i * 18, 30, PI, i === 2);
      const v = m.vchod(a);
      m.E.zac = { dvur: [v[0], v[1] + 2], brana: [cx, z - 8], ven: [cx + 6, z + 3] };
      m.pesina([v[0], v[1] + 1], [cx, 40], [cx, z]);
      kPrichodu(m, b, [cx + 4, 42]);
      m.poli('kufry', q(14, 26, 30, 34), 2);
      m.poli('zavej', q(12, 28, m.w - 12, z - 9), 7, { ry: () => r.f(0, 6) });
      okolo(m, K, 8, 4, q(2, z - 4, m.w - 24, z - 1));
    }
  },
  n_vlak: {
    w: [118, 118],
    h: [88, 88],
    f(m, K) {
      const { z, s } = osa(m, { holo: true, mezera: 4 }),
        T = m.E.trat!,
        r = m.r,
        X = 20,
        hl = T.hl;
      // lokomotiva kouká doleva do závěje, za ní vagony, ve kterých se topí nábytkem
      m.vec('zavej_trat', X - 5, hl, 0, { free: true, stoji: 1 });
      m.vec('zavej_hreben', X - 9, hl + 2.5, 0.2, { free: true, stoji: 1 });
      m.vec('lokomotiva', X + 8, hl, PI, { free: true, stoji: 1, on: false });
      m.vec('vagon_nakladni', X + 23, hl, 0, { free: true, stoji: 1 });
      m.vec('vagon_osobni', X + 39, hl, 0, { free: true, stoji: 1, on: true });
      m.vec('vagon_osobni', X + 56.5, hl, 0, { free: true, stoji: 1, on: true });
      m.vec('vagon_nakladni', X + 72, hl, 0, { free: true, stoji: 1 });
      m.vec('vagon_nakladni', X + 84.5, hl, 0, { free: true, stoji: 1 });
      m.vec('ohniste', X + 40, z - 3, 0, { on: true });
      m.vec('ohniste', X + 55, z - 5, 0, { on: true });
      m.vec('kufry', X + 44, z - 4);
      m.vec('kufry', X + 36, z - 6, 0.6);
      m.vec('stan', X + 48, z - 9);
      m.vec('hromada_uhli', X + 26, z - 3);
      m.vec('barel', X + 14, z - 3, 0, { on: true });
      m.vec('susak', X + 60, z - 11);
      m.vec('sanky', X + 51, z - 3, 0.7);
      m.vec('snehulak', X + 62, z - 4, -0.3);
      const les: P2 = [30, 14];
      m.vec('lucerna_snih', les[0] + 1, les[1], 0, { on: true });
      m.vec('parez', les[0] - 1, les[1] - 1);
      for (let i = 0; i < 26; i++) {
        const u = r.f(0, 1),
          w = r.f(0, 1);
        m.vec(r.w(Object.fromEntries(K.strom)) as string, 6 + u * 100, 5 + w * 26, r.f(0, 6));
      }
      // kolem ohňů je vyšlapáno, tam závěj neleží
      for (const x of [X + 46, X + 42, X + 56]) m.drzi(x - 4, z - 9, x + 4, z);
      m.poli('zavej', q(6, 30, m.w - 8, z - 2), 9, { ry: () => r.f(0, 6) });
      m.E.zac = {
        od: [X + 46, z - 1],
        // lidé u vlaku stojí u vlaku, ne o deset kroků vedle
        stroj: [X + 7, Math.round(hl) - 3],
        zavej: [X - 3, Math.round(hl) - 4],
        les: [les[0] + 1, les[1] + 2],
        spojka: [X + 30, Math.round(hl) - 3],
        lide: [X + 42, z - 4],
        lide2: [X + 56, z - 6]
      };
      void s;
    }
  },
  n_orbita: {
    w: [128, 128],
    h: [96, 96],
    f(m, K) {
      const z = m.h - 12,
        r = m.r;
      prijezd(m, z, { hlina: true });
      const X = 26,
        Z = 26;
      // brázda, kudy dopadla, spálená tráva kolem a padák, který ještě dýchá
      m.sp.rect(X - 1, Z - 16, X + 3, Z - 1, 3, 170, 2);
      m.sp.blob(X + 1, Z, 7, 3, 230);
      m.vec('kapsle', X, Z, 0.25, { on: true });
      m.vec('padak', X - 13, Z - 6, 0.35);
      const j = m.dum('jurta', 100, 34, 0),
        j2 = m.dum('jurta', 110, 26, 0);
      m.vec('ohniste', 98, 45, 0, { on: true });
      m.vec('vuz', 108, 44, 0.2);
      m.vec('lucerna', 95, 42, 0, { on: true });
      m.vec('studna', 114, 40);
      m.vec('koberce', 92, 34, 0.1);
      m.vec('susak', 90, 28);
      m.vec('velbloud', 116, 34, 0.8);
      const k: P2 = [62, 42];
      m.vec('kamen_velky', k[0] + 2, k[1] - 2, 0.4);
      m.vec('skala', k[0] - 4, k[1] - 5, 0.2);
      m.vec('stela_mesto', 64, z - 5);
      m.E.zac = { od: [X + 1, Z + 4], kapsle: [X + 1, Z + 3], kopec: k, jurta: [98, 43] };
      m.pesina([X + 2, Z + 4], [44, 34], k, [82, 44], [98, 44]);
      m.pesina([98, 45], [104, z]);
      for (const b of [j, j2]) kPrichodu(m, b, [98, 44]);
      m.poli('ker', q(4, 4, m.w - 4, z - 2), 26, { ry: () => r.f(0, 6) });
      m.poli('kamen_velky', q(30, 8, m.w - 10, z - 4), 7, { ry: () => r.f(0, 6) });
      m.poli('skala', q(30, 4, 88, 24), 4, { ry: () => r.f(0, 6) });
      void K;
    }
  }
};
