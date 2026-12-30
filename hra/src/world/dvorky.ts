// POZOR, PROZRAZUJE: výjevy, které na dvorech zbyly po lidech.
// Velké výjevy zaplní celý dvůr, malé leží mezi domy v kterékoli čtvrti. Rozmístění závisí jen na zrnku města, nikdy na ročním období:
// věci si samy nakreslí, jestli je kolem sníh. Tady se taky ví, co leží pod domem, kterému se něco stalo.
import type { Bld } from './panelak';
import type { Ctv, Stavitel } from './stavitel';
import { osudDomu } from './osud';
import { hash, rng } from '../core/rng';

const PI = Math.PI;
export interface Vyjev {
  /** kolik místa chce */ w: number;
  d: number;
  /** váha podle místa; 0 = tady ne */ v: (m: Stavitel) => number;
  f: (m: Stavitel, x: number, z: number, s: 1 | -1) => void;
}
const ZIMA = new Set(['sever', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny']),
  JIH = new Set(['jih', 'kavkaz', 'asie', 'kazach', 'ukraj']),
  VODA = new Set(['pobalti', 'sever', 'dalny', 'povolzi', 'jih']);
const zima = (m: Stavitel, a: number, b: number) => (ZIMA.has(m.kraj) ? a : b);
const jih = (m: Stavitel, a: number, b: number) => (JIH.has(m.kraj) ? a : b);
/** Řada náhrobků s jednou lavičkou: v takové zimě se nechodilo daleko. */
const hroby = (m: Stavitel, x: number, z: number, n: number) => {
  for (let i = 0; i < n; i++) m.vec('hrob', x - ((n - 1) * 1.6) / 2 + i * 1.6, z, 0);
  m.vec('lavicka', x + 0.5, z + 3, PI);
  m.vec('svicky', x - 1, z + 1.5, 0, { on: true });
};

/** Malé výjevy mezi domy. */
export const STOPY: Record<string, Vyjev> = {
  svatba: {
    w: 7,
    d: 6,
    v: m => jih(m, 12, 7),
    f(m, x, z, s) {
      m.vec('svatba', x, z, 0, { on: m.r.ch(0.35) });
      m.vec('gramofon', x + s * 3.5, z - 1.5);
      m.vec('lavicka', x - s * 2, z + 2.5, PI);
    }
  },
  odjezd: {
    w: 8,
    d: 5,
    v: m => 9 + m.ruin * 8,
    f(m, x, z, s) {
      m.vec('zavazadla', x - s * 2, z - 0.5, m.r.ch(0.5) ? PI : 0);
      m.vec('zavazadla', x + s * 1.5, z + 1);
      m.vec('kocarky', x + s * 1.5, z - 1.5);
      if (m.r.ch(0.5)) m.vec('nastenka', x - s * 2, z - 2.5);
    }
  },
  kolona: {
    w: 20,
    d: 5,
    v: m => zima(m, 7, 2) + m.ruin * 3,
    f(m, x, z, s) {
      m.vec('konvoj', x - s * 5.5, z, s > 0 ? 0 : PI);
      m.vec('konvoj', x + s * 4.5, z, s > 0 ? 0 : PI);
      m.vec('ohniste', x - s * 0.5, z + 2);
      m.misto(x - s * 0.5, z + 3, 'konvoj');
    }
  },
  fronta: {
    w: 7,
    d: 3,
    v: () => 9,
    f(m, x, z, s) {
      m.vec('fronta_vedra', x, z, s > 0 ? 0 : PI);
      m.vec('kolejnice', x - s * 1, z + 1.5);
    }
  },
  snehulaci: {
    w: 8,
    d: 4,
    v: m => zima(m, 12, 6),
    f(m, x, z, s) {
      m.vec('snehulaci', x - s * 2, z);
      m.vec('pevnost', x + s * 2, z);
      m.misto(x, z + 3, 'hriste');
    }
  },
  strom: {
    w: 6,
    d: 6,
    v: () => 7,
    f(m, x, z) {
      m.vec('vanocka', x, z, 0, { on: m.r.ch(0.45) });
      m.vec('lavicka', x - 2.5, z + 1, PI / 2);
      m.vec('lavicka', x + 1, z + 2.5, PI);
    }
  },
  barikada: {
    w: 9,
    d: 4,
    v: m => (m.ruin > 0.3 ? 6 + m.ruin * 12 : 0),
    f(m, x, z, s) {
      m.vec('barikada_ulice', x, z);
      m.vec('pytle', x + s * 4, z + 0.5);
      m.vec('jezek', x - s * 4, z);
      m.vec('barel', x, z - 2, 0, { on: m.r.ch(0.4) });
    }
  },
  kola: {
    w: 6,
    d: 4,
    v: () => 9,
    f(m, x, z, s) {
      m.vec('detska_kola', x - s * 1.5, z - 1);
      m.vec('kresby_krida', x + s * 0.5, z + 1);
    }
  },
  lod: {
    w: 9,
    d: 6,
    v: m => (VODA.has(m.kraj) ? 9 : 3),
    f(m, x, z, s) {
      m.vec('lod_dvur', x, z, s > 0 ? 0 : PI);
      m.vec('drevnik', x + s * 2, z - 2.5);
      m.vec('ponk', x - s * 2.5, z + 2.5);
    }
  },
  vatra: {
    w: 5,
    d: 5,
    v: m => 7 + m.ruin * 6,
    f(m, x, z, s) {
      const on = m.r.ch(0.4);
      m.vec('ohen_nabytek', x, z, 0, { on });
      m.vec('lavicka', x + s * 1, z + 2.5, PI);
      m.misto(x - s * 2, z + 2, 'barel');
    }
  },
  shoz: {
    w: 5,
    d: 5,
    v: () => 5,
    f(m, x, z) {
      m.vec('shoz', x, z);
    }
  },
  obyvak: {
    w: 7,
    d: 6,
    v: () => 7,
    f(m, x, z) {
      m.vec('obyvak_venku', x, z, 0, { on: m.r.ch(0.3) });
    }
  },
  autobus: {
    w: 13,
    d: 7,
    v: () => 6,
    f(m, x, z, s) {
      m.vec('autobus_dum', x, z - 1, 0, { on: m.r.ch(0.65) });
      m.vec('zelnik', x + s * 3, z + 2.5);
      m.vec('psi_bouda', x - s * 4, z + 2.5);
      m.misto(x - 1, z + 2, 'barel');
    }
  },
  kuchyne: {
    w: 9,
    d: 5,
    v: m => 6 + m.ruin * 4,
    f(m, x, z, s) {
      const on = m.r.ch(0.5);
      m.vec('polni_kuchyne', x - s * 2.5, z - 1, 0, { on });
      m.vec('stul', x + s * 1.5, z - 1);
      m.vec('lavicka', x + s * 1.5, z + 0.5, PI);
      m.vec('stul', x + s * 3.5, z - 1);
      if (on) m.misto(x - s * 1, z + 1, 'barel');
    }
  },
  krmitko: {
    w: 4,
    d: 3,
    v: () => 8,
    f(m, x, z, s) {
      m.vec('budka_ptaci', x - s, z - 0.5);
      m.vec('lavicka', x + s * 0.5, z + 0.5, PI);
    }
  },
  sachy: {
    w: 7,
    d: 7,
    v: () => 6,
    f(m, x, z, s) {
      m.vec('sachovnice', x, z);
      m.vec('lavicka', x + s * 3, z, -s * (PI / 2));
    }
  },
  hroby: { w: 7, d: 5, v: m => 3 + m.ruin * 7, f: (m, x, z) => hroby(m, x, z - 1, m.r.int(2, 4)) },
  pradlo: {
    w: 8,
    d: 3,
    v: () => 8,
    f(m, x, z, s) {
      for (let i = -1; i < 2; i++) m.vec('susak', x + i * 2.4, z - 0.5);
      m.vec('lavicka', x + s, z + 1, PI);
    }
  },
  zakopy: {
    w: 9,
    d: 6,
    v: m => (m.ruin > 0.35 ? 3 + m.ruin * 10 : 0),
    f(m, x, z, s) {
      m.hlina(x - 4, z - 2, x + 4, z + 2, 230);
      m.vec('hnizdo', x, z - 1);
      m.vec('pytle', x - s * 3, z);
      m.vec('pytle', x + s * 3, z + 0.5);
      m.vec('panel_lezi', x + s, z + 2);
    }
  },
  dilna: {
    w: 8,
    d: 5,
    v: () => 8,
    f(m, x, z, s) {
      m.sp.blob(x, z, 3.2, 1, 200);
      m.vec('vrak', x - s, z - 0.5, 0, { broken: true });
      m.vec('ponk', x + s * 2.5, z - 1.5);
      m.vec('pneu', x + s * 2.5, z + 0.5);
      m.vec('pneu', x + s * 3.5, z + 0.5);
      m.vec('generator', x - s, z + 1.5);
    }
  },
  bivak: {
    w: 7,
    d: 5,
    v: () => 7,
    f(m, x, z, s) {
      const on = m.r.ch(0.5);
      m.vec('stan', x - s * 2, z - 1);
      m.vec('ohniste', x + s * 0.5, z + 1, 0, { on });
      m.vec('lavicka', x + s * 2.5, z + 1, -s * (PI / 2));
      m.vec('drevnik', x + s * 1.5, z - 1.5);
      if (on) m.misto(x, z + 2, 'barel');
    }
  }
};
/** Velké výjevy na celý dvůr. */
export const DVORY: Record<string, Vyjev> = {
  kluziste: {
    w: 14,
    d: 11,
    v: m => zima(m, 22, 11),
    f(m, x, z, s) {
      m.vec('kluziste', x, z);
      m.vec('snehulaci', x + s * 6, z - 3.5);
      m.vec('lavicka', x - 2, z + 4, PI);
      m.vec('lavicka', x + 2, z + 4, PI);
      m.vec('reflektor', x - s * 6, z - 4, 0, { on: m.r.ch(0.4) });
      m.vec('barel', x + s * 6, z + 4, 0, { on: true });
      m.misto(x + s * 5, z + 5, 'hriste');
    }
  },
  hostina: {
    w: 15,
    d: 11,
    v: m => jih(m, 18, 9),
    f(m, x, z, s) {
      const on = m.r.ch(0.5);
      m.vec('svatba', x - 3, z - 1, 0, { on });
      m.vec('svatba', x + 3, z - 1, 0, { on });
      m.vec('altan', x + s * 1, z - 4.5 - 1, 0, { on });
      m.vec('gramofon', x - s * 6, z - 1);
      m.vec('kresby_krida', x, z + 3.5);
      m.vec('zigulik', x + s * 5, z + 4, 0);
      m.misto(x - s * 4, z + 3, 'barel');
    }
  },
  evakuace: {
    w: 20,
    d: 12,
    v: m => 8 + m.ruin * 14,
    f(m, x, z, s) {
      m.sp.rect(x - 9, z - 5, x + 9, z + 1, 0, 210, 0.6);
      m.vec('autobus', x - 5, z - 3, 0, { broken: m.r.ch(0.5) });
      m.vec('autobus', x + 6, z - 3, 0, { broken: true });
      for (let i = 0; i < 3; i++) m.vec('zavazadla', x - 6 + i * 5, z + 1.5, i % 2 ? PI : 0);
      m.vec('kocarky', x + s * 7, z + 3.5);
      m.vec('nastenka', x - s * 8, z + 0.5);
      m.vec('detska_kola', x - s * 5, z + 4);
      m.misto(x + 1, z + 4, 'silnice');
    }
  },
  kino: {
    w: 13,
    d: 12,
    v: () => 13,
    f(m, x, z, s) {
      const on = m.r.ch(0.5);
      m.vec('kinecko', x, z - 1, 0, { on });
      m.vec('generator', x + s * 3.5, z + 1, 0, { on });
      // nejdřív prodejna, lavičky se srovnají podle ní
      m.vec('kiosek', x - s * 5, z + 2);
      for (let i = -1; i < 2; i++) m.vec('lavicka', x + i * 3 + (i === -s ? s : 0), z + 2.5, PI);
      m.misto(x + s * 2, z + 4, 'hriste');
    }
  },
  zahrada: {
    w: 20,
    d: 14,
    v: () => 16,
    f(m, x, z, s) {
      // hřiště, na kterém dnes roste večeře
      m.vec('raketa', x - s * 6, z - 3);
      m.vec('houpacka', x + s * 6, z - 4);
      for (let i = 0; i < 3; i++) {
        const a = x - 4 + i * 5;
        m.hlina(a - 2.4, z - 1.5, a + 2.4, z + 4.5, 235);
        m.vec('zelnik', a, z);
        m.vec('zelnik', a, z + 3);
      }
      m.vec('strasak', x + s * 1, z - 3);
      m.vec('sudy_voda', x + s * 8, z + 0.5);
      m.plot('plot_proutek', x - 9, z - 6, x + 10, z + 6, { dir: 0.25, mezery: [{ s: 'S', a: x, w: 6 }] });
      m.misto(x, z + 5, 'zahrada');
    }
  },
  lodenice: {
    w: 15,
    d: 12,
    v: m => (VODA.has(m.kraj) ? 15 : 5),
    f(m, x, z, s) {
      m.hlina(x - 6, z - 4, x + 6, z + 4, 210);
      m.vec('lod_dvur', x, z - 1, s > 0 ? 0 : PI);
      m.vec('kolna', x - s * 5, z - 3);
      m.vec('ponk', x + s * 4.5, z - 3);
      m.vec('drevnik', x + s * 4, z + 3);
      m.vec('drevnik', x, z + 3.5);
      m.vec('barel', x - s * 4, z + 3, 0, { on: true });
      m.misto(x - s * 3, z + 4, 'garaze');
    }
  },
  domky: {
    w: 20,
    d: 14,
    v: () => 10,
    f(m, x, z, s) {
      // autobusy, ve kterých se bydlí, kolem společného ohně
      m.vec('autobus_dum', x - s * 4, z - 4, 0, { on: true });
      m.vec('autobus_dum', x + s * 4, z + 3.5, PI, { on: m.r.ch(0.7) });
      m.vec('ohniste', x, z, 0, { on: true });
      m.vec('lavicka', x - 2.5, z + 0.5, PI / 2);
      m.vec('lavicka', x + 2.5, z - 0.5, -PI / 2);
      m.vec('susak', x + s * 6, z - 1);
      m.vec('kurnik', x - s * 7, z + 2);
      m.misto(x, z + 1.5, 'barel');
    }
  },
  vyvarovna: {
    w: 17,
    d: 11,
    v: m => 7 + m.ruin * 8,
    f(m, x, z, s) {
      m.vec('polni_kuchyne', x - s * 5, z - 2, 0, { on: true });
      m.vec('stan', x + s * 6, z - 3);
      m.vec('fronta_vedra', x - s * 4, z + 1.5, s > 0 ? 0 : PI);
      for (let i = 0; i < 3; i++) {
        m.vec('stul', x - 1 + i * 3 * s, z - 2);
        m.vec('lavicka', x - 1 + i * 3 * s, z - 0.5, PI);
      }
      m.vec('kolejnice', x + s * 3, z + 3);
      m.misto(x + s * 1, z + 3, 'barel');
    }
  },
  svatecni: {
    w: 14,
    d: 12,
    v: () => 11,
    f(m, x, z, s) {
      m.vec('vanocka', x, z, 0, { on: m.r.ch(0.7) });
      m.vec('snehulaci', x - s * 5, z + 2);
      m.vec('stanek', x + s * 5, z - 2);
      m.vec('stanek', x + s * 5, z + 1);
      m.vec('sachy', x - s * 4, z - 3);
      m.kolem('lavicka', x, z, 4, 4, { ry: () => (m.r.int(0, 3) * PI) / 2 });
      m.misto(x + 2, z + 4, 'hriste');
    }
  },
  obrana: {
    w: 20,
    d: 12,
    v: m => (m.ruin > 0.3 ? 6 + m.ruin * 18 : 0),
    f(m, x, z, s) {
      m.hlina(x - 9, z - 1, x + 9, z + 3, 225);
      m.vec('barikada_ulice', x - 5, z);
      m.vec('barikada_ulice', x + 1, z);
      m.vec('konvoj', x + 8, z - 3, PI / 2);
      m.vec('hnizdo', x - 2, z - 3);
      m.vec('hnizdo', x + 4, z - 3);
      for (let i = 0; i < 4; i++) m.vec('jezek', x - 7 + i * 4, z + 4 + (i % 2));
      m.krater(x + s * 6, z + 5, 2.4);
      m.vec('barel', x + 1, z - 4, 0, { on: true });
      m.misto(x - 1, z - 5, 'vojaci');
    }
  },
  hrbitov: {
    w: 14,
    d: 12,
    v: m => 3 + m.ruin * 9,
    f(m, x, z, s) {
      hroby(m, x, z - 3, 6);
      hroby(m, x, z + 2, 5);
      m.plot('plot_latkovy', x - 6, z - 6, x + 7, z + 6, { dir: 0.3, mezery: [{ s: 'S', a: x, w: 4 }] });
      m.vec('vrba', x + s * 5, z - 4);
      m.misto(x, z + 6, 'hroby');
    }
  },
  trida: {
    w: 16,
    d: 12,
    v: () => 8,
    f(m, x, z, s) {
      // škola pod širým nebem
      m.vec('tabule', x, z - 4, 0);
      m.vec('ponk', x + s * 3, z - 4);
      for (let j = 0; j < 3; j++) for (let i = -2; i < 3; i++) if (i || j) m.vec('lavice_skolni', x + i * 2, z - 1 + j * 2, 0);
      m.vec('kresby_krida', x - s * 5, z + 4);
      m.vec('globus', x - s * 3, z - 4);
      m.vec('barel', x + s * 6, z - 1, 0, { on: true });
      m.misto(x + s * 5, z + 2, 'hriste');
    }
  }
};
/** Co už ve městě je: dokud je z čeho brát, nic se neopakuje. */
const BYLO = new WeakMap<Stavitel, Set<string>>();
const bylo = (m: Stavitel) => BYLO.get(m) ?? BYLO.set(m, new Set()).get(m)!;
/** Co město ukáže u svého světla (divy.ts), to už na dvorech stát nemá. */
const JAKO: Record<string, string[]> = {
  svatba: ['svatba', 'hostina'],
  strom: ['strom', 'svatecni'],
  snehy: ['snehulaci'],
  sachy: ['sachy'],
  kino: ['kino'],
  busy: ['autobus', 'domky'],
  lod: ['lod', 'lodenice'],
  archa: ['lod', 'lodenice'],
  kluziste: ['kluziste'],
  kotel: ['kuchyne', 'vyvarovna', 'fronta'],
  pokoj: ['obyvak'],
  skola: ['trida'],
  krmitka: ['krmitko'],
  padak: ['shoz']
};
export const vynech = (m: Stavitel, div?: string) => {
  for (const k of JAKO[div || ''] || []) bylo(m).add(k);
};
/** Velký výjev, který se do dvora vejde; vrací false, když nic nezbylo. `jine` = kolik váží dvory postavené po staru. */
export function velkyVyjev(m: Stavitel, q: Ctv, jine: number): boolean {
  const W = q.x1 - q.x0,
    H = q.z1 - q.z0,
    B = bylo(m),
    V: Record<string, number> = { '': jine };
  for (const k in DVORY) if (!B.has(k) && DVORY[k].w <= W && DVORY[k].d <= H) V[k] = DVORY[k].v(m);
  const k = m.r.w(V);
  if (!k) return false;
  B.add(k);
  const c = DVORY[k],
    cx = Math.round((q.x0 + q.x1) / 2),
    cz = Math.round((q.z0 + q.z1) / 2);
  c.f(m, cx, cz, m.r.ch(0.5) ? 1 : -1);
  m.lampa(cx + W * 0.3, cz - 1, 0, m.r.ch(0.3));
  return true;
}
/** Malé výjevy do volných míst čtvrti; volá se, až stojí domy, ale dřív než vyroste zeleň. */
export function stopy(m: Stavitel, q: Ctv, n = 1) {
  const r = m.r,
    B = bylo(m);
  for (let i = 0; i < n; i++) {
    const V: Record<string, number> = {};
    for (const k in STOPY) if (!B.has(k)) V[k] = STOPY[k].v(m);
    if (!Object.keys(V).length) return;
    const k = r.w(V),
      c = STOPY[k];
    B.add(k);
    for (let t = 0; t < 60; t++) {
      const x = r.int(Math.ceil(q.x0 + c.w / 2 + 1), Math.floor(q.x1 - c.w / 2 - 1)),
        z = r.int(Math.ceil(q.z0 + c.d / 2 + 1), Math.floor(q.z1 - c.d / 2 - 1)),
        P = [x - c.w / 2 - 1, z - c.d / 2 - 1, x + c.w / 2 + 1, z + c.d / 2 + 1] as const;
      if (P[0] < 1 || P[1] < 1 || P[2] > m.w - 1 || P[3] > m.h - 1) continue;
      if (!m.volno(...P) || m.drzeno(...P)) continue;
      c.f(m, x, z, r.ch(0.5) ? 1 : -1);
      break;
    }
  }
}
/** Kolik výjevů snese kus města. */
export const kolikStop = (m: Stavitel, q: Ctv) => {
  const S = (q.x1 - q.x0) * (q.z1 - q.z0);
  return S < 900 ? (m.r.ch(0.5) ? 1 : 0) : S < 2600 ? m.r.int(1, 2) : m.r.int(2, 3);
};
/** Co leží pod domem, kterému se něco stalo: sutiny, závěj, lešení. Vchody zůstávají volné. */
export function podDomy(m: Stavitel) {
  for (const b of m.E.blds) {
    const o = osudDomu(b);
    if (o) podDomem(m, b, o);
  }
}
/** Spálená zem, která nezáří: záření začíná až nad 89, viz Game.rad(). */
const JEN_SPALENE = 86;
function podDomem(m: Stavitel, b: Bld, o: NonNullable<ReturnType<typeof osudDomu>>) {
  const r = rng(hash(b.seed + '/pod')),
    tw = b.tpl[o.s].rows[0].length;
  let U = 0;
  for (let s = 0; s < o.s; s++) U += b.tpl[s].rows[0].length;
  const u0 = U + (o.p ? tw / 2 : 0),
    u1 = u0 + tw / 2,
    um = (u0 + u1) / 2,
    vchody = m.E.entries.filter(e => e.b === b.id).flatMap(e => e.tiles),
    // místo před průčelím: u podél domu, v od zdi ven
    kam = (u: number, v: number): [number, number] => (b.dir ? [b.x + b.D + v, b.z + b.L - u] : [b.x + u, b.z + b.D + v]),
    daleko = (x: number, z: number, d: number) => vchody.every(t => Math.abs(t[0] + 0.5 - x) > d || Math.abs(t[1] + 0.5 - z) > d + 1),
    dej = (k: string, u: number, v: number, w: number, ry = 0) => {
      const [x, z] = kam(u, v);
      if (daleko(x, z, w)) m.vec(k, x, z, (b.dir ? PI / 2 : 0) + ry, { broken: true });
    },
    /** Dlaždice u zdi, kterými se neprojde. */
    zavri = (hl: number, low: number) => {
      for (let u = Math.ceil(u0); u < Math.floor(u1); u++)
        for (let v = 0; v < hl; v++) {
          const [x, z] = kam(u + 0.5, v + 0.5);
          if (daleko(x, z, 1.6)) m.zaber(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1, low);
        }
    };
  if (o.d === 'otevreny' || o.d === 'zasah' || o.d === 'panel') {
    const [x, z] = kam(um, 2.4);
    m.sp.blob(x, z, o.d === 'otevreny' ? 5 : 3.4, 3, JEN_SPALENE);
    if (o.d === 'otevreny') dej('sut_velka', um, 2.6, 3.4);
    dej('panel_lezi', um + r.f(-1.5, 1.5), o.d === 'otevreny' ? 5.6 : 2, 2.2, r.ch(0.4) ? PI / 2 : 0);
    if (o.d !== 'panel' && r.ch(0.7)) dej(r.pick(['ohen_nabytek', 'zavazadla', 'barikada_ulice']), um + r.f(-3, 3), 7, 2.6);
  } else if (o.d === 'zavej') zavri(2, 1);
  else if (o.d === 'leseni') {
    zavri(1, 0);
    if (r.ch(0.7)) dej(r.pick(['panely_hromada', 'pytle', 'ponk']), um, 3, 2.4);
  } else if (o.d === 'ledopad') zavri(1, 1);
  else if (o.d === 'pozar') {
    const [x, z] = kam(um, 1.5);
    m.sp.blob(x, z, 3.6, 3, JEN_SPALENE);
    if (r.ch(0.6)) dej('ohen_nabytek', um, 4, 2.2);
  }
}
/** Volný kus ve čtvrti pro velký výjev: co nejblíž jejímu středu. */
function kout(m: Stavitel, q: Ctv, w: number, d: number): [number, number] | null {
  const cx = (q.x0 + q.x1) / 2,
    cz = (q.z0 + q.z1) / 2;
  let o: [number, number] | null = null,
    D = Infinity;
  for (let z = Math.ceil(q.z0 + 1); z < q.z1 - d; z += 2)
    for (let x = Math.ceil(q.x0 + 1); x < q.x1 - w; x += 2) {
      const l = Math.hypot(x + w / 2 - cx, z + d / 2 - cz);
      if (l < D && !m.drzeno(x, z, x + w, z + d) && m.volno(x, z, x + w, z + d)) ((D = l), (o = [Math.round(x + w / 2), Math.round(z + d / 2)]));
    }
  return o;
}
/** Které dvory se naposledy postavily; pro zkoušky. */
let TED: string[] = [];
export const dvoryTed = () => TED;
/** Pár velkých výjevů i mimo sídliště: na každých šest domů jeden, každý v jiné čtvrti. S vlastní tabulkou jen z ní. Vrací, kolik se jich vešlo. */
export function velkeDvory(m: Stavitel, L: Ctv[], DV = DVORY, kolik = Math.max(1, Math.round(m.E.blds.length / 6))): number {
  const r = m.r,
    B = bylo(m);
  if (DV !== DVORY) TED = [];
  let n = kolik;
  for (const q of r.shuf(L.slice())) {
    if (n <= 0) break;
    for (let t = 0; t < 3; t++) {
      const V: Record<string, number> = {};
      for (const k in DV) if (!B.has(k)) V[k] = DV[k].v(m);
      if (!Object.keys(V).length) return kolik - n;
      const k = r.w(V),
        c = DV[k],
        kraj = DV === DVORY ? 2 : 0,
        p = kout(m, q, c.w + kraj, c.d + kraj);
      if (!p) continue;
      B.add(k);
      c.f(m, p[0], p[1], r.ch(0.5) ? 1 : -1);
      TED.push(k);
      n--;
      break;
    }
  }
  return kolik - n;
}
