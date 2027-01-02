// POZOR, PROZRAZUJE: Moskva. Výstup na věž: deset pater a na každém jedna překážka.
// Pravidla výstupu: nic nezabije bez varování, dolů se dá vždycky, hotové patro zůstane hotové a u schodů je napsané, co chybí.
import { strana } from '../core/strana';
import * as THREE from 'three';
import type { Hra } from './base';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import type { Mk } from '../ui/ui';
import type { Vol } from '../data/events';
import { zapis } from './denik';
import { Unit, SPD } from './units';
import type { Mood } from '../render/engine';
import { S, clamp, dayN, mod, propusti, stat, uber, vyjasni, kapsa, ztiseni } from '../core/state';
import { R, hash, rng, lerp } from '../core/rng';
import { wmat, WU } from '../render/materials';
import { GB } from '../render/geo';
import { addProp } from '../world/props';
import { zonaVeze, Zona, svetloVeze, VEZ_L, VEZ_D, VEZ_P } from '../world/moskva-vez';
import { Vyhled, zareTex, kuzelMajaku, skloMajaku } from '../world/moskva-vyhled';
import { Castice } from './moskva-fx';
import { BYDLI, CTVRTI_M, OPONA_DOBRA, OPONY, OSOBY, PANI, Patro, PATRO, SCHODY2, VETY, VRATNY } from '../data/moskva';
import {
  dnesM,
  drziM,
  jePan,
  kolikMaj,
  majM,
  mos,
  nauc,
  omdli,
  proberSe,
  oknoM,
  padlM,
  porazilPana,
  radaPana,
  slovoPana,
  stalo,
  viM
} from './moskva';
import { audio, type Sfx } from '../audio/audio';
import { smiLek, bylLek, rozsvit } from './strach';
import { naladaVenku } from './nebe';
import { srovnejSvetla } from './svetlo';
import { misto } from '../data/mista';
import { domovMesto } from './svet';
import { dratDrzi } from './umim';
import { zOci } from '../world/oci';
import { hodinyOkno, kdeVaha, mericVeze, panorama, vahyOkno } from '../ui/moskva';

interface Vez {
  G: Hra;
  F: Floor;
  c: number;
  f: number;
  k: Patro;
  ok: boolean;
  /** kolik vteřin tu hráč je; za otevřeným oknem čas stojí */ t: number;
  z: Zona | null;
  /** políčko → číslo pásu */ pasy: Map<string, number>;
  vyh: Vyhled | null;
  g: THREE.Group;
  cast: Castice;
  /** poslední políčko, kde se nic nedělo */ bezp: P2;
  /** do kdy ho po zásahu nic netrefí */ klid: number;
  mriz: THREE.Object3D | null;
  /** hluk, záře nebo jiná míra patra 0–100 */ mer: number;
  /** co si patro pamatuje, dokud se z něj neodejde */ d: Record<string, any>;
  krok: string;
}
let V: Vez | null = null;
export const jeVeVezi = () => !!V;
export const vezTed = () => V;
/** Patro bez obrazu: takhle si ho staví zkoušky. */
export function nanecisto(q: Partial<Vez> | null) {
  V = q as Vez | null;
  return { rec, preDiru, ukazal, MOD };
}

// ═════════ společné ═════════
const klic = (c: number, f: number) => c + '/' + f;
/** Je patro hotové? Kde maják hoří, tam už je volno všude. */
export const patroHotove = (c: number, f: number) => majM(c) || !!S.mos?.vez[klic(c, f)] || (CTVRTI_M[c].p[f] === 'pan' && (drziM(c) || padlM(c)));
/** Jede ve věži výtah? Spravený motor, nebo proud z majáku: víc nepotřebuje. */
const vytahJede = (c: number) => majM(c) || !!S.mos?.vez[c + '/v'];
const uid = (q: Vez, i: string | number) => `m:${q.c}/${q.f}:${i}`;
const nepratele = (q: Vez) => q.G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy');
const volnoU = (q: Vez, x: number, z: number, R0 = 4): P2 => {
  for (let d = 0; d <= R0; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++)
        if (Math.max(Math.abs(a), Math.abs(b)) === d && q.F.lvl.free(x + a, z + b) && !q.G.occu(x + a, z + b)) return [x + a, z + b];
  return [x, z];
};
const kde = (q: Vez, jm: string): P2 | null => {
  const b = q.F.body?.[jm];
  return b ? [Math.floor(b[0]), Math.floor(b[1])] : null;
};
/** Postaví na patro soupeře; kdo jednou padl, ten se nevrací. */
function souper(q: Vez, id: string, i: string, p: P2, st: Unit['st'] = 'klid', kolik = 3): Unit | null {
  const u0 = uid(q, i);
  if (q.G.c.dead[u0]) return null;
  return q.G.foe(id, u0, volnoU(q, ...p), q.G.units, q.F.y, st, kolik);
}
/** Někdo, s kým je řeč. */
function clovek(q: Vez, i: string, jm: string, por: string, p: P2, zena = false, vek = 1): Unit {
  const u = q.G.npc({ id: uid(q, i), name: jm, por, f: zena, vek } as any, volnoU(q, ...p, 3), q.G.units, q.F.y);
  u.ry = u.tr = 0.7;
  return u;
}
/** Rána, která nikdy nezabije: kdo je na dně, toho patro jen vystrčí ven. */
function rana(q: Vez, n: number, co: string, ic: string) {
  const G = q.G,
    u = Math.min(Math.round(n * Math.max(0.5, propusti(mod('arm')))), Math.max(0, Math.floor(S.hp) - 9));
  if (u > 0) G.hurt(u);
  else {
    G.e.shake = 0.5;
    G.ui.toast('Nohy tě neposlechnou. Odpočiň si', 'nrg', -1);
  }
  G.ui.float(G.me.head, u > 0 ? '−' + u : co, '#ff8a6a', true);
  G.me.path = [];
  G.goalAct = null;
  G.me.at(q.bezp[0], q.bezp[1], q.F.y);
  G.me.play('hit', { once: () => G.me.play('idle') });
  q.klid = q.t + 1.1;
  q.krok = q.bezp.join();
  G.look2();
}
/** Od téhle chvíle je pád jistý, ať hráč okno zavře, nebo celou hru. */
const padne = (q: Vez, t: string, n: number) => void (mos().pad = [q.c, q.f, t, n]);
/** Pád o patro níž: zadýchaný, potlučený, živý. */
function spad(q: Vez, t: string, n: number) {
  const G = q.G,
    { f } = q;
  padne(q, t, n);
  G.lock = true;
  audio.sfx('wreck', { vol: 0.6 });
  void G.fade(() => {
    G.lock = false;
    delete mos().pad;
    G.enterFloor(q.F.b.id, 0, Math.max(0, f - 1), 'dolu');
    G.pass(4);
    const u = Math.min(n, Math.max(0, Math.floor(S.hp) - 9));
    if (u > 0) G.hurt(u);
    G.ui.toast(t, 'polom', -1);
    G.save();
  }, 260);
}
/** Omdlel v pylu. Energii už ztratil, probudí se u schodů. */
const usni = (q: Vez) => omdli(q.G, klic(q.c, q.f), 35, 'Půl hodiny je pryč. Jsi zpátky u schodů', () => q.G.me.at(...q.F.down!.at, q.F.y));
/** Patro je zaplacené nebo vyřešené: zapíše se hned i s odměnou, hra se může zavřít kdykoliv potom. */
const hotove = (q: Vez) => {
  const M = mos().vez,
    k = klic(q.c, q.f);
  if (M[k]) return;
  M[k] = dayN();
  stat('pater');
  q.G.xp(24 + q.f * 7);
};
function vyres(q: Vez, t = 'Cesta nahoru je volná', tiche = false) {
  if (q.ok) return;
  q.ok = true;
  hotove(q);
  if (!tiche) {
    audio.sfx('clank', { vol: 0.6, rate: 0.8 });
    q.G.ui.float(q.G.me.head, t, '#f0e2b4');
  }
  if (q.mriz) {
    const o = q.mriz,
      t0 = performance.now(),
      y0 = o.position.y,
      f = () => {
        const k = Math.min(1, (performance.now() - t0) / 900);
        o.position.y = y0 + k * k * 2.5;
        if (k < 1) requestAnimationFrame(f);
        else o.visible = false;
      };
    f();
  }
  meric(q);
  q.G.save();
}
const meric = (q: Vez | null) =>
  mericVeze(
    q &&
      q.G.floor === q.F && {
        c: q.c,
        f: q.f,
        vys: mos().vys[q.c] || 0,
        hot: Array.from({ length: VEZ_P }, (_, i) => patroHotove(q.c, i)),
        cil: q.ok ? '' : PATRO[q.k].cil,
        mer: MOD[q.k]?.mer && !q.ok ? [MOD[q.k]!.mer!, q.mer] : null,
        maj: majM(q.c)
      }
  );
/** Přesun po schodech přes víc pater naráz. */
function skoc(q: Vez, f: number, vytahem = false) {
  const G = q.G,
    n = Math.abs(f - q.f);
  if (G.lock || !n) return;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx(vytahem ? 'motor' : 'step_floor', { vol: 0.6 });
  void G.fade(
    () => {
      G.lock = false;
      G.enterFloor(q.F.b.id, 0, f, f > q.f ? 'nahoru' : 'dolu');
      G.pass(vytahem ? 1 : n);
      if (!vytahem) S.nrg = clamp(S.nrg - n * 0.5, 0, 100);
      G.save();
    },
    vytahem ? 420 : 240
  );
}
const zn = (k: string, p: [number, number, number], ic: string, c: string, l: string, f: (r?: boolean) => void): Mk => ({ k, p, ic, c, l, f }) as Mk;
/** Značka u věci: hráč k ní dojde a teprve pak se něco stane. */
const uVeci = (q: Vez, jm: string, ic: string, l: string, f: () => void, o: { y?: number; c?: string; k?: string } = {}): Mk[] => {
  const b = q.F.body?.[jm];
  if (!b) return [];
  const x = Math.floor(b[0]),
    z = Math.floor(b[1]);
  return [zn('m' + (o.k || jm), [b[0], q.F.y + (o.y ?? 1.7), b[1]], ic, o.c ?? 'p l', l, r => void q.G.act(okoloVeci(q, x, z), false, f, r))];
};
/** Volná políčka kolem věci, od nejbližšího hráči. */
const okoloVeci = (q: Vez, x: number, z: number): P2[] => {
  const o: P2[] = [];
  for (let d = 1; d < 4 && !o.length; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && q.F.lvl.free(x + a, z + b)) o.push([x + a, z + b]);
  return o.length ? o : [[x, z]];
};
const praci = async (q: Vez, ms: number, cs: string, f: () => void) => {
  const G = q.G;
  G.me.play('search');
  if (!(await G.ui.busy(ms, cs)) || V !== q) return void G.me.play('idle');
  G.me.play('idle');
  f();
};

// ═════════ patra ═════════
interface Modul {
  vejdi?(q: Vez): void;
  tik?(q: Vez, dt: number): void;
  zn?(q: Vez): Mk[];
  /** nahoru se smí i bez vyřešení */ volno?: true;
  /** jak se jmenuje měřidlo */ mer?: string;
}
/** Takt horkých pásů: [klid, varování, akce] ve vteřinách. */
const TAKT: Partial<Record<Patro, [number, number, number, number]>> = {
  para: [1.5, 0.75, 1.15, 0.85],
  vitr: [1.6, 0.85, 1.1, 0.7],
  voda: [1.7, 0.8, 0.95, 0],
  sklenik: [1.6, 0.9, 1.7, 1.05]
};
/** Co pás i právě dělá: 0 nic, 1 chystá se, 2 teď. Druhé číslo = jak daleko v té fázi je. */
export function fazePasu(k: Patro, t: number, i: number): [0 | 1 | 2, number] {
  const T = TAKT[k];
  if (!T) return [0, 0];
  const P = T[0] + T[1] + T[2],
    x = (((t + i * T[3]) % P) + P) % P;
  return x < T[0] ? [0, x / T[0]] : x < T[0] + T[1] ? [1, (x - T[0]) / T[1]] : [2, (x - T[0] - T[1]) / T[2]];
}
/** Kde je kužel světlometu: sem a zase zpátky. */
export const kuzelV = (t: number) => {
  const P = 8.4,
    x = (t % P) / P;
  return (x < 0.5 ? x * 2 : 2 - x * 2) * 19;
};
const VAR_ZVUK: Partial<Record<Patro, [Sfx, number]>> = {
  para: ['steam', 1.5],
  vitr: ['wind', 1],
  voda: ['pojistky', 1.6],
  sklenik: ['breath', 0.6]
};
/** Pásy, které střídavě páří, foukají, jiskří nebo práší. */
function pasyTik(q: Vez, dt: number, zasah: (i: number) => void) {
  const { z, G, F } = q;
  if (!z || q.ok) return;
  const B = (q.d.byl ||= []) as number[],
    y = F.y,
    me = G.me;
  z.pasy.forEach((P, i) => {
    const [f, k] = fazePasu(q.k, q.t, i),
      zmena = B[i] !== f;
    B[i] = f;
    const blizko = P.reduce((a, [x, zz]) => Math.min(a, Math.hypot(x - me.x, zz - me.z)), 99);
    if (zmena && f === 1 && blizko < 9) {
      const s = VAR_ZVUK[q.k]!;
      audio.sfx(s[0], { vol: 0.3 * (1 - blizko / 12), rate: s[1], pan: clamp(strana(P[0][0] - me.x, P[0][1] - me.z) / 12, -0.8, 0.8) });
    }
    if (zmena && f === 2 && blizko < 12)
      audio.sfx(q.k === 'voda' ? 'zapalka' : q.k === 'para' ? 'steam' : q.k === 'vitr' ? 'wind' : 'breath', {
        vol: 0.42 * (1 - blizko / 16),
        rate: q.k === 'voda' ? 0.7 : 0.9
      });
    // kresba: varování je řídké, akce hustá
    const n = f === 2 ? 26 : f === 1 ? 5 : 0;
    q.d['n' + i] = (q.d['n' + i] || 0) + n * dt;
    while (q.d['n' + i] > 1) {
      q.d['n' + i]--;
      const [x, zz] = R.pick(P);
      if (z.klid.has(x + ',' + zz)) continue;
      const X = x + Math.random(),
        Z = zz + Math.random();
      if (q.k === 'para')
        q.cast.dej(X, y + 0.05, Z, {
          v: [R.f(-0.2, 0.2), f === 2 ? 3.4 : 0.7, 0],
          s: f === 2 ? [0.5, 2.1] : [0.2, 0.7],
          a: f === 2 ? 0.5 : 0.35,
          d: f === 2 ? 0.8 : 1.1
        });
      else if (q.k === 'vitr')
        q.cast.dej(X, y + R.f(0.2, 1.9), f === 2 ? F.lvl.oz + 0.3 : Z, {
          v: [0, 0, f === 2 ? 13 : 2.2],
          s: f === 2 ? [0.5, 1.5] : [0.14, 0.2],
          a: f === 2 ? 0.42 : 0.7,
          d: f === 2 ? 0.7 : 0.9,
          c: 0xeaf2fa
        });
      else if (q.k === 'voda') {
        if (Math.random() < (f === 2 ? 0.85 : 0.3))
          q.cast.dej(X, y + 0.2, Z, { v: [0, 0.4, 0], s: f === 2 ? [1.1, 0.2] : [0.3, 0.1], a: 1, d: 0.22, c: 0x7fc8ff, svit: true });
      } else
        q.cast.dej(X, y + 0.15, Z, {
          v: [R.f(-0.3, 0.3), f === 2 ? 0.9 : 0.35, R.f(-0.3, 0.3)],
          s: f === 2 ? [0.8, 2.4] : [0.2, 0.5],
          a: f === 2 ? 0.42 : 0.4,
          d: 1.5,
          c: 0xe8c83a
        });
    }
    if (f === 2 && q.t > q.klid && q.pasy.get(me.x + ',' + me.z) === i && !z.klid.has(me.x + ',' + me.z)) zasah(i);
  });
}
const maska = () => S.eq.oblicej?.i === 'gp5' && !!S.eq.oblicej;
const MOD: Partial<Record<Patro, Modul>> = {
  hala: {
    volno: true,
    vejdi(q) {
      const p = kde(q, 'vratny');
      if (!p) return;
      const u = clovek(q, 'vratny', 'Vrátný', 'l64', [p[0] - 1, p[1]], false, 3);
      u.cin = 'sit';
      u.st = 'sedi';
      u.play('sit');
    },
    zn(q) {
      const G = q.G,
        o: Mk[] = [],
        vys = mos().vys[q.c] || 0,
        jede = vytahJede(q.c),
        motor = CTVRTI_M[q.c].p.indexOf('vytah'),
        t = q.F.up?.tiles[0];
      o.push(
        ...uVeci(
          q,
          'vytah',
          jede ? 'up' : 'lock',
          jede ? (majM(q.c) ? 'Výtah na střechu' : `Výtah: ${vys}. patro`) : 'Výtah stojí',
          () => {
            // motor jde spravit jen tam, kde nějaký je; jinde ho rozjede až světlo z majáku
            if (!jede)
              return void (
                audio.sfx('locked'),
                G.ui.toast(
                  motor > 0 ? `Motor je nahoře, ${motor > 1 && motor < 5 ? 've' : 'v'} ${motor}. patře` : 'Rozjede se, až nahoře svítí maják',
                  'oprava'
                )
              );
            skoc(q, majM(q.c) ? VEZ_P - 1 : Math.max(1, vys), true);
          },
          { c: jede ? 'p l' : 'e l', y: 2.2 }
        )
      );
      if (vys > 1 && t && !jede)
        o.push(
          zn(
            'mdal',
            [t[0] + 1.7, q.F.y + 1, t[1] + 1.7],
            'steps',
            'p l',
            `Kde jsi skončil${S.zena ? 'a' : ''}: ${vys}. patro`,
            r => void G.act(q.F.up!.at, false, () => skoc(q, vys), r)
          )
        );
      return o;
    }
  },
  straz: {
    volno: true,
    vejdi(q) {
      const s = kde(q, 'stul')!,
        L = PANI[q.c].s,
        M: P2[] = [
          [s[0] - 2, s[1]],
          [s[0] + 2, s[1]],
          [s[0], s[1] - 1]
        ];
      L.forEach((id, i) => {
        const u = souper(q, id, 's' + i, M[i % 3], i < 2 ? 'sedi' : 'klid', L.length);
        // dva hrají karty a dívají se na ně, třetí kouká ke dveřím
        if (u) u.face(s[0], s[1]);
      });
    },
    tik(q) {
      if (!q.ok && !nepratele(q).length && q.G.mode === 'volno') vyres(q, 'Strážnice je prázdná');
    }
  },
  para: {
    tik: (q, dt) => pasyTik(q, dt, () => rana(q, 13, 'Au', 'para')),
    // pára se dá zavřít hned, topení se dá spravit i později: na materiál se smí odejít a vrátit
    zn: q =>
      q.ok && (q.c !== 5 || viM(5, 'topeni'))
        ? []
        : uVeci(q, 'spinac', q.ok ? 'oprava' : 'para', q.ok ? 'Prasklá trubka' : 'Ventil', () =>
            praci(q, 1300, q.ok ? 'Prohlížíš trubku' : 'Otáčíš ventilem', async () => {
              if (q.c !== 5) return vyres(q, 'Pára utichla');
              await oknoM(q.G, 'ventil', 'para', 'Trubka vede nahoru, do zahrady. Je studená a prasklá.', [
                q.ok
                  ? { cs: 'Přijít s materiálem', ic: 'steps', p: 100, ok: { t: 'Trubka zůstala studená.' } }
                  : { cs: 'Zavřít ventil a jít', ic: 'steps', p: 100, ok: { t: 'Pára utichla. Trubka zůstala studená.' } },
                {
                  cs: 'Spravit topení',
                  ic: 'oprava',
                  p: 100,
                  da: [
                    ['trubka', 1],
                    ['soucastky', 3]
                  ],
                  ok: { t: 'Zabublalo to. O pár pater výš někdo tleskl.', xp: 60, fce: () => (hotove(q), nauc(5, 'topeni')) }
                }
              ] as Vol[]);
              if (!q.ok) vyres(q, 'Pára utichla');
            })
          )
  },
  vitr: {
    tik: (q, dt) =>
      pasyTik(q, dt, i => {
        // poryv strká od oken: když je za zády zeď, jen to zabolí
        rana(q, 8, 'Fučí', 'mlha');
        uber('warm', 5, 12);
      }),
    zn: q => (q.ok ? [] : uVeci(q, 'spinac', 'mlha', 'Zavřít okenice', () => praci(q, 1400, 'Zavíráš okenice', () => vyres(q, 'Je klid'))))
  },
  voda: {
    vejdi(q) {
      const { F } = q,
        gb = new GB(3);
      for (const r of F.rooms)
        if (r.type === 'v_voda')
          for (const [x, z] of r.cells) gb.quad([x, 0.17, z + 1], [x + 1, 0.17, z + 1], [x + 1, 0.17, z], [x, 0.17, z], '#2f5f62', { e: -0.85 });
      const m = new THREE.Mesh(gb.build(), wmat({ grunge: 0.2, snow: 0, transparent: true, opacity: 0.62, key: 'mvoda' }));
      m.position.y = F.y;
      m.receiveShadow = true;
      q.g.add(m);
      q.d.voda = m;
    },
    tik(q, dt) {
      const m = q.d.voda as THREE.Mesh | undefined;
      if (m) m.position.y = q.F.y + Math.sin(q.t * 1.3) * 0.015;
      if (q.krok !== q.d.k && q.F.room(q.G.me.x, q.G.me.z)?.type === 'v_voda' && !q.z?.klid.has(q.G.me.x + ',' + q.G.me.z)) {
        q.d.k = q.krok;
        audio.sfx('splouch', { vol: 0.16, rate: 1.2 });
        uber('warm', 0.35, 20);
      }
      pasyTik(q, dt, () => rana(q, 14, 'Kope to', 'bolt'));
    },
    zn: q =>
      q.ok ? [] : uVeci(q, 'spinac', 'bolt', 'Vypnout proud', () => praci(q, 1100, 'Vytahuješ pojistku', () => vyres(q, 'Voda je zase jen voda')))
  },
  sklenik: {
    mer: 'pyl',
    tik(q, dt) {
      q.mer = Math.max(0, q.mer - dt * 5);
      pasyTik(q, dt, () => {
        q.klid = q.t + 0.5;
        if (maska()) return;
        q.mer += 34;
        audio.sfx('breath', { vol: 0.4, rate: 1.4 });
        q.G.ui.float(q.G.me.head, R.pick(['Hezky to voní', 'Slyšíš moře', 'Proč vlastně jít nahoru?']), '#e8c83a');
        if (q.mer < 100) return;
        q.mer = 0;
        uber('nrg', 9, 8);
        usni(q);
      });
      hud(q);
    },
    zn: q => (q.ok ? [] : uVeci(q, 'spinac', 'plant', 'Otevřít světlík', () => praci(q, 1300, 'Točíš klikou', () => vyres(q, 'Pyl odletěl'))))
  },
  svetlomet: {
    vejdi(q) {
      const g = new THREE.PlaneGeometry(2.6, 11).rotateX(-Math.PI / 2),
        m = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
        ),
        s = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 2.6),
          new THREE.MeshBasicMaterial({
            color: 0xe8f0ff,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
      m.position.y = q.F.y + 0.05;
      s.position.y = q.F.y + 1.3;
      q.g.add(m, s);
      q.d.m = m;
      q.d.s = s;
      q.d.l = { x: 0, y: q.F.y + 2, z: q.F.lvl.oz + 7, color: 0xe8f0ff, int: 26, dist: 9 };
      if (!q.ok) q.G.e.lamps.push(q.d.l);
    },
    tik(q, dt) {
      const L = q.F.lvl,
        p = kuzelV(q.t),
        zrc = q.f % 2 === 1,
        x = L.ox + (zrc ? VEZ_L - 1 - (3 + p) : 3 + p) + 0.5,
        me = q.G.me;
      for (const o of [q.d.m, q.d.s] as THREE.Mesh[]) {
        o.visible = !q.ok;
        o.position.x = x;
        o.position.z = o === q.d.m ? L.oz + 10.5 : L.oz + 5.1;
      }
      if (q.ok) return void (q.d.l.int = 0);
      q.d.l.x = x;
      const vidi = Math.abs(me.px - x) < 1.25 && me.z >= L.oz + 5 && q.pasy.has(me.x + ',' + me.z) && !q.z!.klid.has(me.x + ',' + me.z);
      q.d.e = vidi && q.t > q.klid ? (q.d.e || 0) + dt : Math.max(0, (q.d.e || 0) - dt);
      if (q.d.e > 0.12 && !q.d.zv) {
        q.d.zv = 1;
        audio.sfx('reload', { vol: 0.4 });
      }
      if (!q.d.e) q.d.zv = 0;
      if (q.d.e > 0.5) {
        q.d.e = 0;
        audio.sfx('rifle', { vol: 0.7 });
        rana(q, 15, 'Mimo', 'reflektor');
      }
    },
    zn: q => (q.ok ? [] : uVeci(q, 'spinac', 'bolt', 'Vypnout světlomet', () => praci(q, 1000, 'Hledáš správnou páčku', () => vyres(q, 'Zhaslo to'))))
  },
  tma: {
    vejdi(q) {
      if (q.ok) return;
      q.d.lampy = q.G.e.lamps.filter(l => l !== q.G.aura);
      q.G.e.lamps = [q.G.aura];
    },
    tik(q, dt) {
      if (q.ok) return;
      const p = q.F.body?.pojistky,
        me = q.G.me;
      if (!p) return vyres(q);
      const d = Math.hypot(p[0] - me.px, p[1] - me.pz);
      // pojistková skříň bručí: čím blíž, tím častěji
      q.d.b = (q.d.b || 0) - dt;
      if (q.d.b < 0) {
        q.d.b = 0.5 + d * 0.16;
        audio.sfx('pojistky', { vol: clamp(0.5 - d * 0.024, 0.06, 0.5), rate: 0.6, pan: clamp(strana(p[0] - me.px, p[1] - me.pz) / 14, -0.9, 0.9) });
        if (d < 7) q.cast.dej(p[0], q.F.y + 1.4, p[1] + 0.3, { v: [R.f(-0.6, 0.6), 0.8, 0.5], s: [0.5, 0.1], a: 1, d: 0.3, c: 0xffc060, svit: true });
      }
      // jeden dech za zády, nejvýš jednou za noc a jen tomu, kdo tu chvíli bloudí
      if (q.t > 11 && !q.d.lek && smiLek()) {
        q.d.lek = 1;
        bylLek();
        audio.ztis(0.1, 9);
        [0, 420, 800, 1120, 1380].forEach((ms, i) =>
          setTimeout(() => V === q && audio.sfx('step_floor', { vol: 0.3 + i * 0.14, pan: 0.7 - i * 0.12, rate: 0.8 }), ms + 500)
        );
        setTimeout(() => {
          if (V !== q || q.ok) return;
          audio.sfx('breath', { vol: 0.8, rate: 0.7 });
          audio.srdce(0.9, 6);
          q.G.e.shake = 0.25;
          const s = q.d.lampy.find((l: any) => Math.hypot(l.x - me.px, l.z - me.pz) < 12);
          if (s) {
            q.G.e.lamps.push(s);
            setTimeout(() => V === q && !q.ok && (q.G.e.lamps = [q.G.aura]), 240);
          }
        }, 2700);
      }
    },
    zn(q) {
      const p = q.F.body?.pojistky,
        me = q.G.me;
      if (q.ok || !p || (Math.hypot(p[0] - me.px, p[1] - me.pz) > 6 && !q.G.visRooms.has(q.F.room(Math.floor(p[0]), Math.floor(p[1]))?.id ?? -1)))
        return [];
      return uVeci(q, 'pojistky', 'bolt', 'Nahodit pojistky', () =>
        praci(q, 1200, 'Po hmatu', () => {
          q.G.e.lamps = [...q.d.lampy, q.G.aura];
          rozsvit(q.G as any, q.G.me.px, q.G.me.pz, 40);
          vyres(q, 'Svítí to');
        })
      );
    }
  },
  dira: {
    vejdi(q) {
      if (q.ok) most(q);
    },
    zn(q) {
      if (q.ok) return [];
      return uVeci(q, 'okraj', 'polom', 'Přes díru', () => void preDiru(q), { y: 1.1 });
    }
  },
  hodiny: {
    zn: q =>
      q.ok
        ? []
        : uVeci(q, 'spinac', 'clock', 'Ručičky', async () => {
            const byl = await hodinyOkno(q.G.ui as any, S.t % 1440, () => {
              nauc(q.c, 'hodiny');
              hotove(q);
              q.G.save();
            });
            if (!byl || V !== q) return;
            audio.sfx('gong', { vol: 0.6 });
            vyres(q, 'Věž zase ukazuje čas');
          })
  },
  dveschody: {
    volno: true,
    zn(q) {
      const S2 = SCHODY2[klic(q.c, q.f)],
        o: Mk[] = [],
        me = q.G.me;
      if (!S2 || q.ok) return o;
      for (const i of [0, 1] as const) {
        const b = q.F.body?.['znak' + i];
        if (b && Math.hypot(b[0] - me.px, b[1] - me.pz) < 4.5) o.push(zn('mzn' + i, [b[0], q.F.y + 1.5, b[1]], 'eye', 'e l', S2.t[i], () => {}));
      }
      return o;
    }
  },
  byt: {
    volno: true,
    vejdi(q) {
      const B = BYDLI[klic(q.c, q.f)],
        r = q.F.rooms.find(r => r.type === 'kuchyn') || q.F.rooms[0];
      if (B) clovek(q, 'byt', B.jm, B.por, [(r.x0 + r.x1) >> 1, (r.z0 + r.z1) >> 1], !!B.zena, B.vek);
      vyres(q, '', true);
    }
  },
  kartoteka: {
    zn(q) {
      if (q.ok) return [];
      return [0, 1, 2, 3, 4, 5].flatMap(i =>
        uVeci(q, 'k' + i, 'zapisnik', SKRINE[i], () => void listek(q, i), { c: q.d['x' + i] ? 'e l' : 'l', y: 1.9 })
      );
    }
  },
  ticho: {
    mer: 'hluk',
    volno: true,
    vejdi(q) {
      if (q.ok) return;
      const { F } = q,
        gb = new GB(5);
      q.d.vrz = new Set<string>();
      for (const r of F.rooms)
        if (r.type === 'v_sal')
          for (const [x, z] of r.cells)
            if (hash(x + ':' + z + ':' + q.c) % 10 < 3 && F.lvl.free(x, z)) {
              q.d.vrz.add(x + ',' + z);
              for (let i = 0; i < 3; i++)
                gb.at(
                  x + 0.18 + i * 0.32,
                  0.012,
                  z + 0.5,
                  g => g.box(0.26, 0.03 + (i % 2) * 0.02, 0.94, i === 1 ? '#a08a62' : '#8a7550', { j: 0.12 }),
                  (i - 1) * 0.05
                );
            }
      const m = new THREE.Mesh(gb.build(), wmat({ grunge: 1, snow: 0, key: 'mprkna' }));
      m.position.y = F.y;
      m.receiveShadow = true;
      q.g.add(m);
      ['spac0', 'spac1'].forEach((b, i) => {
        const p = kde(q, b),
          u = p && souper(q, 'ostraha', 'h' + i, p, 'sedi', 2);
        if (u) u.spi = 1e12;
      });
    },
    tik(q, dt) {
      if (q.ok) return;
      const G = q.G,
        N = nepratele(q);
      if (!N.length) return vyres(q, 'Je ticho');
      q.mer = Math.max(0, q.mer - dt * 11);
      if (q.krok !== q.d.k) {
        q.d.k = q.krok;
        const vrz = q.d.vrz.has(q.krok),
          tich = ztiseni();
        q.mer += ((G.me.run ? 15 : G.me.pliz ? 1.4 : 4) + (vrz ? 24 : 0)) * tich;
        if (vrz) audio.sfx('skrip', { vol: 0.4, rate: R.f(0.8, 1.2) });
        if (q.mer > 62) G.ui.float(R.pick(N).head, 'Hm?', '#c9d2dc');
      }
      if (q.mer >= 100) {
        for (const u of N) {
          u.spi = 0;
          u.angry = true;
          u.st = 'zly';
        }
        q.mer = 0;
        q.d.vzhuru = 1;
        G.ui.float(N[0].head, 'Kdo je tady?!', '#ff8a6a');
        G.look2();
        setTimeout(() => V === q && G.fight(false, N[0]), 500);
      }
      // kdo došel ke schodům a nevzbudil je, má hotovo
      const u = q.F.up?.at;
      if (u && Math.hypot(u[0] - G.me.x, u[1] - G.me.z) < 2.2 && !q.d.vzhuru) {
        vyres(q, 'Spí dál');
        stat('potichu');
      }
      hud(q);
    }
  },
  zamek: {
    vejdi(q) {
      const M = q.F.rooms.filter(r => r.ch !== 'M' && r.type !== 'schody'),
        r = rng(hash('klic' + klic(q.c, q.f) + S.seed)),
        L = M.flatMap(m => q.F.lvl.boxes.filter(b => b.room === m.id).slice(0, 1));
      q.d.b = r.pick(L.length ? L : q.F.lvl.boxes);
    },
    tik(q) {
      if (q.ok || q.d.ma || !q.d.b || !q.G.opened(q.d.b)) return;
      q.d.ma = 1;
      audio.sfx('mince');
      q.G.ui.toast('Klíč od mříže', 'keys', 2);
      vyres(q, 'Klíč pasuje');
    },
    zn(q) {
      if (q.ok || !q.F.up) return [];
      const t = q.F.up.at;
      return [
        zn(
          'mzam',
          [t[0] + 0.5, q.F.y + 1.7, t[1] + 0.5],
          'lock',
          'l',
          'Zamčená mříž',
          r =>
            void q.G.act(
              t,
              false,
              async () => {
                await oknoM(q.G, 'mriz', 'lock', 'Mříž přes celé schody. Zámek je novější než věž.', [
                  {
                    cs: 'Zkusit šperhák',
                    ic: 'lock',
                    p: 58,
                    m: 'lock',
                    // stejně jako u každých jiných dveří: chce to drát, a kdo to neumí, tomu se zničí
                    ...(dratDrzi() ? { ma: ['drat', 'paklice'] } : { da: [['drat', 1]] }),
                    ok: {
                      t: 'Cvaklo to. Někdy stačí být trpěliv[ý|á].',
                      xp: 25,
                      fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q), 200))
                    },
                    no: { t: 'Šperhák se ohnul. A zámek ani nehnul brvou.', nrg: -4 }
                  },
                  {
                    cs: 'Vyrazit ji ramenem',
                    ic: 'fist',
                    p: 42,
                    m: 'melee',
                    ok: {
                      t: 'Povolila na třetí pokus. Rameno taky.',
                      hp: -6,
                      fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q), 200))
                    },
                    no: { t: 'Zazvonila jako zvon. Aspoň víš, že drží.', hp: -9 }
                  },
                  { cs: 'Hledat klíč po místnostech', ic: 'keys', p: 100, ok: { t: 'Někdo ji musí odemykat. Klíč bude blízko.' } }
                ] as Vol[]);
              },
              r
            )
        )
      ];
    }
  },
  clovek: {
    vejdi(q) {
      const O = OSOBY[klic(q.c, q.f)],
        p = kde(q, 'osoba');
      if (O && p) clovek(q, 'osoba', O.jm, O.por, p, !!O.zena, O.vek);
    }
  },
  vytah: {
    vejdi(q) {
      if (vytahJede(q.c)) q.ok = true;
    },
    zn(q) {
      if (vytahJede(q.c)) return [];
      return uVeci(
        q,
        'spinac',
        'oprava',
        q.ok ? 'Opravit výtah' : 'Výtah',
        () =>
          void oknoM(
            q.G,
            'vytah',
            'factory',
            'Motor drží pohromadě rez a zvyk. Kabina visí o patro výš.',
            [
              {
                cs: 'Opravit motor',
                ic: 'oprava',
                p: 100,
                da: [
                  ['soucastky', 4],
                  ['ocel', 1]
                ],
                ok: {
                  t: 'Rozjel se a celá věž si povzdechla. Teď tě vyveze pokaždé.',
                  xp: 90,
                  fce: () => {
                    mos().vez[q.c + '/v'] = dayN();
                    hotove(q);
                    audio.sfx('motor', { vol: 0.7 });
                    setTimeout(() => V === q && vyres(q, 'Výtah jede'), 200);
                  }
                }
              },
              {
                cs: 'Vylézt šachtou',
                ic: 'steps',
                p: 62,
                m: 'dodge',
                ok: {
                  t: 'Lana byla mastná a zeď studená. Nahoře jsi chvíli jen dýchal[|a].',
                  nrg: -8,
                  xp: 30,
                  fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q), 200))
                },
                no: { t: 'Sklouzl[|a] jsi o kabinu níž. Dlaně to budou pamatovat.', hp: -10, nrg: -6 }
              },
              { cs: 'Nechat být', ic: 'exit', p: 100, ok: { t: 'Motor počká. Má to v popisu práce.' } }
              // šachtou se leze jednou: kdo už nahoře je, ten může jen spravit motor
            ].filter(v => !q.ok || v.cs !== 'Vylézt šachtou') as Vol[]
          )
      );
    }
  },
  trh: {
    vejdi(q) {
      ['l100', 'l5', 'l52'].forEach((por, i) => {
        const p = kde(q, 'prodavac' + i);
        if (p) clovek(q, 'p' + i, ['Trhovec', 'Trhovkyně', 'Kramář'][i], por, p, i === 1, 2);
      });
    }
  },
  vahy: {
    zn: q =>
      q.ok
        ? []
        : [0, 1, 2, 3].flatMap(i =>
            uVeci(
              q,
              'v' + i,
              'vaha',
              ['U dveří', 'U sloupu', 'Uprostřed', 'U okna'][i],
              async () => {
                const lze = vahaLze(q.c),
                  j = await vahyOkno(q.G.ui as any, lze, viM(4, 'vahy2') ? lze : -1);
                if (j === 'nic' || V !== q) return;
                if (j === 'vzit') {
                  nauc(q.c, 'vahy');
                  zapis('note', 'Vážní lístek z Dorogomilova: osm kilo a půl kila navíc. Platí na Rozu');
                  q.G.ui.toast('Vážní lístek máš v kapse. Na Rozu bude stačit', 'note', 2);
                } else {
                  kapsa(400);
                  audio.sfx('mince');
                  q.G.ui.toast('Prodavač ti dal 400 ₽, abys ji nechal' + (S.zena ? 'a' : '') + ' na místě', 'coin', 1);
                }
                vyres(q, 'Vážnice se uhnula');
              },
              { c: 'l', y: 2 }
            )
          )
  },
  figuriny: {
    vejdi(q) {
      const L: P2[] = [];
      for (let i = 0; i < 7; i++) {
        const p = kde(q, 'fig' + i);
        if (p) L.push(p);
      }
      q.d.zivy = hash('fig' + S.seed + q.f + dayN()) % L.length;
      q.d.F = L.map((p, i) => {
        const u = new Unit(uid(q, 'f' + i), FIG(i + q.f * 7), ...volnoU(q, ...p, 2), q.F.y, 'npc');
        u.ry = u.tr = (hash('r' + i + q.f) % 628) / 100;
        q.G.e.scene.add(u.a.root);
        q.G.units.push(u);
        u.play(i % 3 === 0 ? 'talk' : i % 3 === 1 ? 'idle' : 'aim');
        u.a.update(0.4 + i * 0.13);
        const zij = u.a.update.bind(u.a);
        // figurína stojí jako přibitá; živý jen dýchá, a to je všechno, podle čeho se pozná
        u.a.update = (dt: number) => (i === q.d.zivy ? zij(dt * 0.8) : undefined);
        if (i === q.d.zivy) {
          u.play('idle');
          u.a.update(0.2);
        }
        return u;
      });
    },
    tik(q, dt) {
      const L = q.d.F as Unit[];
      for (const u of L) u.vis = true;
      if (q.ok) return;
      const u = L[q.d.zivy],
        me = q.G.me;
      q.d.t = (q.d.t || 0) + dt;
      if (!u || q.d.t < 5.5) return;
      // když je k němu hráč zády, popojde; je to slyšet
      const uhel = Math.abs(((Math.atan2(u.px - me.px, u.pz - me.pz) - me.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI),
        d = u.dist(me);
      if (uhel < 1.9 || d < 2.5) return;
      const M = q.F.rooms
        .find(r => r.ch === 'M')!
        .cells.filter(([x, z]) => q.F.lvl.free(x, z) && !q.G.occu(x, z) && Math.hypot(x - me.x, z - me.z) > 3);
      if (!M.length) return;
      const p = R.pick(M);
      q.d.t = 0;
      u.at(p[0], p[1], q.F.y);
      u.ry = u.tr = Math.atan2(me.px - u.px, me.pz - u.pz);
      u.place();
      [0, 160, 340].forEach(ms =>
        setTimeout(
          () => V === q && audio.sfx('step_floor', { vol: 0.5, rate: 1.3, pan: clamp(strana(u.px - me.px, u.pz - me.pz) / 14, -0.8, 0.8) }),
          ms
        )
      );
    },
    zn(q) {
      if (q.ok) return [];
      return (q.d.F as Unit[]).flatMap((u, i) =>
        u.st === 'mrtvy' || u.dist(q.G.me) > 5
          ? []
          : [
              zn(
                'mfig' + i,
                [u.px, u.y + 2.35, u.pz],
                'mask',
                u.dist(q.G.me) < 3 ? 'l' : 'e',
                'Tenhle dýchá',
                r => void q.G.act([[u.x, u.z]], true, () => void ukazal(q, i), r)
              )
            ]
      );
    }
  },
  satna: {
    vejdi(q) {
      const p = kde(q, 'vratny');
      if (p) clovek(q, 'garder', 'Garderobiér', 'l40', p, false, 2);
    },
    zn(q) {
      if (q.ok) return [];
      return [
        ...['Inspektor', 'Kuchař', 'Námořník', 'Babka'].flatMap((cs, i) =>
          uVeci(
            q,
            'o' + i,
            'boots',
            cs,
            () =>
              praci(q, 900, 'Převlékáš se', () => {
                q.d.role = i;
                audio.sfx('paper', { vol: 0.5 });
                q.G.ui.float(q.G.me.head, cs, '#c9b8ff');
              }),
            { c: q.d.role === i ? 'p l' : 'l', y: 2 }
          )
        ),
        ...uVeci(q, 'plakat', 'papir', 'Dnes hrajeme', () => q.G.ui.toast('Dnes: Revizor. Komedie o pěti dějstvích', 'tv', 1), { c: 'l', y: 2.2 })
      ];
    }
  },
  jeviste: {
    zn(q) {
      if (q.ok) return [];
      return [0, 1, 2].flatMap(i => {
        const b = q.F.body?.['o' + i];
        if (!b) return [];
        const bl = Math.hypot(b[0] - q.G.me.px, b[1] - q.G.me.pz) < 5;
        return uVeci(q, 'o' + i, bl ? 'eye' : 'tv', bl ? OPONY[i] : ['Levá opona', 'Prostřední opona', 'Pravá opona'][i], () => void opona(q, i), {
          c: 'l',
          y: 2
        });
      });
    }
  },
  pan: {
    vejdi(q) {
      if (padlM(q.c)) return void (q.ok = true);
      const p = kde(q, 'pan')!;
      if (drziM(q.c)) {
        q.ok = true;
        clovek(q, 'pan', PANI[q.c].cs, PANI[q.c].por, p, !!PANI[q.c].zena, 2);
        const u = q.G.units[q.G.units.length - 1];
        u.a.dispose();
        u.a.root.removeFromParent();
        const n = new Unit(u.id, { ...PANI[q.c].look, kind: 'clovek', seed: 600 + q.c } as any, u.x, u.z, q.F.y, 'npc');
        n.npc = u.npc;
        q.G.e.scene.add(n.a.root);
        q.G.units[q.G.units.length - 1] = n;
        return;
      }
      const L = [
        souper(q, 'pan_' + q.c, 'pan', p, 'klid', 1),
        ...PANI[q.c].s.map((id, i) => souper(q, id, 'g' + i, kde(q, 's' + i) || p, 'klid', 4))
      ].filter(Boolean) as Unit[];
      // patro mohlo být hotové z doby, kdy pán držel s hráčem: o tom, jestli padl, rozhodnou lidé v sále, ne schody
      q.d.sal = 1;
      for (const u of L) {
        u.rec = true;
        const s = q.F.down!.at;
        u.face(s[0], s[1]);
        u.ry = u.tr;
      }
      // sál prázdný a pán nikde: padl a jen to nebylo zapsané
      if (!L.some(jePan)) {
        porazilPana(q.G, q.c);
        q.ok = true;
      }
    },
    tik(q) {
      if (!q.d.sal || drziM(q.c) || padlM(q.c) || q.G.mode !== 'volno') return;
      // rozhovor překrylo jiné okno a už se nevrátí: pán začne znovu
      if (q.d.mluvi === 2 && (q.d.ticho = (q.d.ticho || 0) + 1) > 40) {
        q.d.ticho = q.d.mluvi = 0;
        q.d.kolikaty++;
        for (const u of nepratele(q)) u.rec = true;
        q.G.look2();
      }
      if (!nepratele(q).some(jePan)) {
        porazilPana(q.G, q.c);
        vyres(q, 'Věž je prázdná');
        q.G.ui.banner(PANI[q.c].cs, PANI[q.c].s5);
      }
    }
  },
  majak: {
    volno: true,
    zn(q) {
      const maj = majM(q.c);
      return [
        ...uVeci(q, 'majak', 'majak', maj ? 'Maják svítí' : 'Rozsvítit maják', () => void (maj ? prohlidka(q) : rozsvitMajak(q)), {
          y: 5.4,
          c: maj ? 'l' : 'p l'
        }),
        ...(maj ? [] : uVeci(q, 'majak', 'eye', 'Rozhlédnout se', () => void prohlidka(q), { y: 3.6, c: 'l', k: 'rozhled' }))
      ];
    }
  }
};
/** Která ze čtyř vah lže. */
const vahaLze = (c: number) => hash('vaha' + S.seed + c) % 4;
/** Šest skříní po písmenech; Č patří za C. */
export const SKRINE = ['A – Č', 'D – J', 'K – L', 'M – N', 'O – S', 'Š – Ž'];
const HRANICE = ['A', 'D', 'K', 'M', 'O', 'Š'];
export const skrinPro = (jm: string) => {
  let o = 0;
  HRANICE.forEach((h, i) => jm.localeCompare(h, 'cs', { sensitivity: 'variant' }) >= 0 && (o = i));
  return o;
};
async function listek(q: Vez, i: number) {
  const dom = misto(domovMesto())!.cs,
    G = q.G;
  if (i !== skrinPro(dom)) {
    q.d['x' + i] = 1;
    q.d.zle = (q.d.zle || 0) + 1;
    audio.sfx('paper', { vol: 0.5 });
    G.ui.toast(q.d.zle > 1 ? 'Tady nejsi. Řadí se podle města, kde topíš' : 'Tady nejsi', 'zapisnik', -1);
    if (q.d.zle === 3) {
      G.ui.float(G.me.head, 'Zvenku někdo jde', '#ff8a6a');
      const p = q.F.up!.at,
        L = [souper(q, 'ostraha', 'k0', p, 'zly', 2), souper(q, 'ostraha', 'k1', [p[0], p[1] + 1], 'zly', 2)].filter(Boolean) as Unit[];
      for (const u of L) u.angry = true;
      G.look2();
    }
    return;
  }
  await oknoM(G, 'listek', 'zapisnik', `${S.name || 'Beze jména'}, ${dom}. Den ${dayN()}. Poznámka: „Zatím žije.“`, [
    { cs: 'Vzít si ho', ic: 'papir', p: 100, ok: { t: 'Lístek hřál. Někdo ho nedávno držel v ruce.', loot: 'kancelar', n: 1, fce: () => hotove(q) } },
    { cs: 'Připsat „a svítí“', ic: 'bulb', p: 100, ok: { t: 'Inkoust zaschl hned. Někdo to po tobě přečte.', xp: 25, fce: () => hotove(q) } }
  ] as Vol[]);
  vyres(q, 'Mříž se zvedla');
}
/** Prkna přes díru: od té chvíle se tudy normálně chodí. */
function most(q: Vez) {
  const { F } = q,
    L = F.lvl,
    gb = new GB(9),
    z0 = L.oz + 8;
  for (const r of F.rooms)
    if (r.type === 'v_dira') for (const [x, z] of r.cells) if (z === z0 || z === z0 + 1) L.solid[L.i(x, z)] = L.low[L.i(x, z)] = 0;
  const X = F.rooms.find(r => r.type === 'v_dira')!;
  for (let i = 0; i < 5; i++)
    gb.at(
      X.x0 + 4.5 + ((i % 2) - 0.5) * 0.3,
      0.03 + (i % 2) * 0.03,
      z0 + 0.2 + i * 0.4,
      g => g.box(9.4, 0.07, 0.34, i % 2 ? '#8a6f48' : '#7a6140', { j: 0.14 }),
      (i - 2) * 0.012
    );
  const m = new THREE.Mesh(gb.build(), wmat({ grunge: 1, snow: 0, key: 'mprkna' }));
  m.position.y = F.y;
  m.castShadow = m.receiveShadow = true;
  q.g.add(m);
}
const NIZ = 'O patro níž, ale vcelku';
async function preDiru(q: Vez) {
  let jak = '';
  const lze = () => {
    jak = 'ok';
    hotove(q);
  };
  await oknoM(q.G, 'dira', 'polom', 'Osm metrů ničeho. Dole svítí okno o patro níž.', [
    { cs: 'Položit prkna', ic: 'hammer', p: 100, da: [['prkna', 3]], ok: { t: 'Prohýbala se, ale vydržela. Zůstanou tu.', xp: 20, fce: lze } },
    {
      cs: 'Přehodit lano',
      ic: 'rope',
      p: 100,
      da: [['lano', 1]],
      ok: { t: 'Drželo. Na druhé straně jsi našel[|la] prkno a položil[|a] ho.'.replace('[|la]', '[|a]'), xp: 30, fce: lze }
    },
    {
      cs: 'Přejít po římse',
      ic: 'steps',
      p: 64,
      m: 'dodge',
      ok: { t: 'Zády ke zdi, krok po kroku. Vítr se zastavil, aby se podíval.', xp: 40, fce: lze },
      no: { t: 'Římsa vydržela deset kroků. Potřeboval[|a] jsi dvanáct.', fce: () => ((jak = 'pad'), padne(q, NIZ, 14)) }
    },
    { cs: 'Ještě ne', ic: 'exit', p: 100, ok: { t: 'Díra nikam neuteče.' } }
  ] as Vol[]);
  if (V !== q) return;
  if (jak === 'pad') return spad(q, NIZ, 14);
  if (jak !== 'ok') return;
  most(q);
  vyres(q, 'Dá se přejít');
  q.G.look2();
}
export const FIG = (i: number) =>
  ({
    kind: 'clovek',
    body: (['plast', 'kabat', 'svetr', 'uniforma', 'zupan'] as const)[i % 5],
    head: (['nic', 'klobouk', 'nic', 'satek', 'furazka'] as const)[(i * 3) % 5],
    face: 'oblicej',
    legs: 'boty',
    female: i % 2 === 1,
    strih: 'ne',
    vous: 'ne',
    col: { skin: '#d9cdbb', body: ['#7a6a8a', '#5a4a6a', '#8a7a5a', '#4a5a7a', '#8a4a5a'][i % 5], vlasy: '#d9cdbb' },
    seed: 900 + i
  }) as any;
async function ukazal(q: Vez, i: number) {
  const u = (q.d.F as Unit[])[i],
    G = q.G;
  if (i !== q.d.zivy) {
    audio.sfx('klepani', { vol: 0.5, rate: 0.8 });
    u.a.root.rotation.x = 1.45;
    u.st = 'mrtvy';
    q.d.zle = (q.d.zle || 0) + 1;
    G.ui.float(u.head, 'Sádra', '#c9b8ff');
    if (q.d.zle < 2) return;
    q.d.zle = -9;
    G.ui.toast('Rámus přilákal ochranku', 'mask', -1);
    const p = q.F.up!.at,
      s = souper(q, PANI[q.c].s[0], 'r' + q.f, p, 'zly', 1);
    if (s) s.angry = true;
    G.look2();
    return;
  }
  await oknoM(
    G,
    'figurina',
    'mask',
    'Sáhl[|a] jsi jí na ruku a byla teplá. „Prosím,“ řekla potichu. „Kdo se pohne, nedostane večeři.“',
    [
      {
        cs: 'Dát jí najíst',
        ic: 'food',
        p: 100,
        jid: 1,
        ok: { t: 'Jedla vestoje a skoro bez pohybu. Pak ti otevřela mříž.', xp: 40, fce: () => hotove(q) }
      },
      {
        cs: 'Půjčit si její masku',
        ic: 'mask',
        p: 100,
        ok: { t: '„Ukažte mu ji,“ zašeptala. „Ať ví, že nás někdo viděl.“', xp: 20, fce: () => (nauc(q.c, 'figuriny'), hotove(q)) }
      }
    ] as Vol[],
    { por: 'l45', name: 'Herečka', f: true }
  );
  if (V !== q) return;
  vyres(q, 'Ostatní ani nemrkly');
}
async function opona(q: Vez, i: number) {
  if (i === OPONA_DOBRA) {
    audio.sfx('paper', { vol: 0.5 });
    return vyres(q, 'Za oponou je schodiště');
  }
  if (i === 0) {
    audio.sfx('potlesk', { vol: 0.5 });
    return spad(q, 'Potleskem se otevřelo propadlo', 6);
  }
  audio.sfx('potlesk', { vol: 0.6 });
  q.G.e.flash = 0.9;
  q.G.pass(20);
  q.G.me.at(...q.F.down!.at, q.F.y);
  q.G.look2();
  q.G.ui.toast('Konfety, potlesk a konec prvního dějství. Znovu', 'tv', -1);
}
const hud = (q: Vez) => {
  const m = Math.round(q.mer / 4);
  if (q.d.hudm === m) return;
  q.d.hudm = m;
  meric(q);
};

// ═════════ rozhovory ═════════
/** Lidé ve věži mluví po svém. Vrátí true, když to obstará věž. */
export function mluvVez(G: Hra, u: Unit): boolean {
  const q = V;
  if (!q || !u.id.startsWith('m:')) return false;
  void G.act([[u.x, u.z]], true, () => {
    u.face(G.me.x, G.me.z);
    G.me.face(u.x, u.z);
    void rec(q, u);
  });
  return true;
}
async function rec(q: Vez, u: Unit) {
  const G = q.G,
    kdo = { por: u.npc!.por, name: u.npc!.name, f: !!u.npc!.f },
    i = u.id.split(':')[2];
  if (i === 'vratny') {
    const s = drziM(q.c) ? 2 : padlM(q.c) ? 3 : S.mos?.pan[q.c]?.s ? 1 : 0,
      // jak na pána, radí jen tomu, kdo to s ním ještě nemá vyřízené
      rada = s < 2 ? radaPana(q.c) : '';
    G.ui.float(u.head, VRATNY[s], '#e8dcc0');
    if (rada && dnesM('vratny' + q.c)) setTimeout(() => V === q && G.ui.toast(rada, CTVRTI_M[q.c].ic, 1), 1500);
    return;
  }
  if (i === 'pan') return void G.ui.float(u.head, PANI[q.c].s2, '#e8dcc0');
  if (i === 'byt') {
    const B = BYDLI[klic(q.c, q.f)],
      dnes = S.mos?.dnes['byt' + q.c] === dayN();
    return void oknoM(
      G,
      'byt',
      'home',
      `„${B.s}“`,
      [
        dnes
          ? { cs: 'Posedět u kamen', ic: 'fire', p: 100, ok: { t: 'Kamna praskala a nikdo nic nechtěl.', warm: 25, h: 1 } }
          : {
              cs: 'Najíst se a vyspat',
              ic: 'bed',
              p: 100,
              ok: {
                t: 'Ráno na tebe čekaly boty u kamen. Suché.',
                h: 7,
                hp: 40,
                warm: 60,
                nrg: 70,
                food: 25,
                water: 25,
                pred: () => void dnesM('byt' + q.c)
              }
            },
        { cs: 'Přispět na uhlí', ic: 'coin', p: 100, rub: 150, ok: { t: '„To není potřeba,“ a peníze zmizely pod ubrusem.', xp: 15 } },
        { cs: 'Jít dál', ic: 'steps', p: 100, ok: { t: '„Dveře nezavírej, táhne to nahoru.“' } }
      ] as Vol[],
      kdo
    );
  }
  if (i === 'osoba') {
    const O = OSOBY[klic(q.c, q.f)];
    if (q.ok) return void G.ui.float(u.head, 'Schody jsou tamhle', '#e8dcc0');
    let hotovo = false;
    await oknoM(
      G,
      'osoba',
      'person',
      O.s,
      O.o.map(
        o =>
          ({
            cs: o.cs,
            ic: o.ic,
            p: o.p ?? 100,
            m: o.m,
            da: o.da,
            jid: o.jid,
            rub: o.rub,
            ok: {
              t: o.t.replace('{vaha}', kdeVaha(vahaLze(4))),
              xp: o.xp,
              loot: o.loot,
              n: o.n,
              fce: () => ((hotovo = true), hotove(q), o.vi ? nauc(o.vi === 'vahy2' ? 4 : q.c, o.vi) : undefined)
            },
            no: o.ne
              ? {
                  t: o.ne,
                  hp: -8, // i s modřinou je to patro za ním: platí to hned, ne až po zavření okna
                  fce: () => ((hotovo = true), hotove(q))
                }
              : undefined
          }) as unknown as Vol
      ),
      kdo
    );
    if (hotovo && V === q) vyres(q);
    return;
  }
  if (i === 'garder') {
    if (q.ok) return void G.ui.float(u.head, 'Zlomte vaz', '#c9b8ff');
    if (q.d.role == null) return void G.ui.float(u.head, 'Bez kostýmu na jeviště nesmíte', '#c9b8ff');
    if (q.d.role === 0) {
      G.ui.float(u.head, 'Pane revizore! Račte', '#c9b8ff');
      return vyres(q, 'Pustili tě na jeviště');
    }
    q.d.zle = (q.d.zle || 0) + 1;
    G.ui.float(u.head, q.d.zle > 1 ? 'Přečtěte si plakát, prosím' : 'Ten dneska nehraje', '#c9b8ff');
    q.d.role = null;
    return;
  }
  if (/^p\d$/.test(i)) {
    if (q.ok) return void G.ui.float(u.head, 'Razítko už máš. Tak kupuj', '#e8dcc0');
    const cena = Math.round(clamp(S.rub * 0.06, 250, 4000) / 50) * 50;
    await oknoM(
      G,
      'razitko',
      'razitko',
      '„Bez razítka nahoru nepustí. Já razítko mám. Co máš ty?“',
      [
        {
          cs: 'Koupit razítko',
          ic: 'coin',
          p: 100,
          rub: cena,
          ok: {
            t: 'Dýchl na ně a otiskl ti ho na hřbet ruky.',
            fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q, 'Razítko je pravé'), 100))
          }
        },
        {
          cs: 'Ukecat ho',
          ic: 'talk',
          p: 46,
          m: 'talk',
          ok: {
            t: '„Ty mluvíš jak moje tchyně. Na, a běž.“',
            xp: 30,
            fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q, 'Razítko je pravé'), 100))
          },
          no: { t: '„Hezky mluvíš. Ale moje děti slova nejedí.“' }
        },
        {
          cs: 'Vzít si ho, až se otočí',
          ic: 'hand',
          p: 40,
          m: 'quiet',
          ok: {
            t: 'Otočil se. Možná schválně.',
            xp: 35,
            fce: () => (hotove(q), void setTimeout(() => V === q && vyres(q, 'Razítko je pravé'), 100))
          },
          no: { t: 'Chytil tě za zápěstí a zakroutil hlavou. „Polovinu za drzost. Razítko zvlášť.“', rub: -Math.round(cena / 2) }
        }
      ] as unknown as Vol[],
      kdo
    );
  }
}
/** Hráč došel k pánovi: jeho lidé čekají, až se domluví. */
export async function panUvod(G: Hra) {
  const q = V;
  if (!q || q.k !== 'pan' || q.d.mluvi) return;
  q.d.mluvi = 1;
  const L = nepratele(q);
  G.me.path = [];
  G.goalAct = null;
  G.lock = G.uvod = true;
  for (const u of L) {
    u.rec = false;
    u.pritel = true;
    u.st = 'klid';
    u.face(G.me.x, G.me.z);
  }
  audio.sfx('horn', { vol: 0.3 });
  G.ui.banner(PANI[q.c].cs, CTVRTI_M[q.c].vez);
  await new Promise(r => setTimeout(r, SPD.sim ? 0 : 1700));
  G.lock = G.uvod = false;
  // může zrovna vyskočit jiné okno (nová úroveň): pán počká, až ho hráč zavře
  while (V === q && G.mode !== 'volno') {
    if (G.mode === 'konec') return;
    await new Promise(r => setTimeout(r, 250));
  }
  if (V !== q) return;
  q.d.mluvi = 2;
  const kolikaty = (q.d.kolikaty = (q.d.kolikaty || 0) + 1),
    jak = await slovoPana(G, q.c, () => hotove(q));
  if (V !== q || q.d.kolikaty !== kolikaty) return;
  q.d.mluvi = 1;
  if (jak === 'boj') {
    for (const u of L) {
      u.st = 'zly';
      u.pritel = false;
      u.angry = true;
    }
    G.look2();
    setTimeout(() => V === q && G.fight(true), 350);
  } else if (jak === 'spoj') {
    vyres(q, 'Střecha je tvoje');
    for (const u of L) if (!jePan(u)) u.dispose();
    G.units = G.units.filter(u => u.side !== 'zly' || jePan(u));
    const p = G.units.find(jePan);
    if (p) {
      p.side = 'npc';
      p.npc = { id: uid(q, 'pan'), name: PANI[q.c].cs, por: PANI[q.c].por, f: !!PANI[q.c].zena } as any;
      p.id = uid(q, 'pan');
      p.foe = undefined;
    }
  } else {
    // nechají ho odejít; kdo se vrátí, mluví znovu
    setTimeout(() => {
      if (V !== q) return;
      q.d.mluvi = 0;
      for (const u of L) u.rec = Math.hypot(u.x - G.me.x, u.z - G.me.z) > 10;
    }, 9000);
    G.ui.toast('Dolů se dá vždycky. Nahoru až po dohodě', CTVRTI_M[q.c].ic);
  }
  G.save();
}

// ═════════ maják ═════════
/** Kamera odjede od střechy a kolem je celé město. */
async function prohlidka(q: Vez) {
  const G = q.G,
    F = q.F;
  if (SPD.sim) return;
  G.lock = true;
  document.body.classList.add('scena');
  G.scena = { x: F.lvl.ox + VEZ_L / 2, z: F.lvl.oz + VEZ_D / 2, ppm: Math.min(G.e.w, G.e.h * 1.5) / 74, y: F.y - 5 };
  await new Promise(r => setTimeout(r, 5200));
  G.scena = null;
  document.body.classList.remove('scena');
  G.lock = false;
}
async function rozsvitMajak(q: Vez) {
  const G = q.G,
    c = q.c;
  if (G.lock || majM(c)) return;
  G.me.play('search');
  if (!(await G.ui.busy(2200, 'Otáčíš zrcadlem')) || V !== q || majM(c)) return void G.me.play('idle');
  G.me.play('idle');
  await sviceniMajaku(G, q);
}
/** Maják se rozsvítí: kužel, vlna světla po střechách, dole lidi. Jednou provždy. */
export async function sviceniMajaku(G: Hra, q: Vez) {
  const c = q.c,
    M = mos(),
    F = q.F;
  // jeden maják se rozsvítí jednou, i kdyby se za páku vzalo dvakrát
  if (majM(c)) return;
  M.maj[c] = dayN();
  stat('majaku');
  if (kolikMaj() === 7) (S.svit ||= {} as any).moskva = S.svit?.moskva || dayN();
  // ulice pod věží se rozsvítí hned, ne až při dalším příchodu
  srovnejSvetla(G);
  vyjasni(300);
  G.xp(500 + kolikMaj() * 120);
  G.save();
  if (SPD.sim) return;
  G.lock = true;
  document.body.classList.add('scena');
  const b = F.body?.majak || [F.lvl.ox + 13, F.lvl.oz + 7, 0],
    m = Math.min(G.e.w, G.e.h * 1.5);
  G.scena = { x: b[0], z: b[1], ppm: m / 26, y: F.y + 2.4 };
  audio.sfx('pojistky', { vol: 0.6 });
  await new Promise(r => setTimeout(r, 700));
  audio.sfx('light_on', { vol: 0.9, rate: 0.6 });
  G.e.flash = 0.35;
  svetloMajaku(q);
  await new Promise(r => setTimeout(r, 900));
  audio.slavnost('mesto');
  G.scena = { x: F.lvl.ox + VEZ_L / 2, z: F.lvl.oz + VEZ_D / 2, ppm: m / 82, y: F.y - 6 };
  const t0 = performance.now();
  await new Promise<void>(r => {
    const f = () => {
      const k = (performance.now() - t0) / 7200;
      q.vyh?.vlna(k * 470);
      if (k < 1 && V === q) requestAnimationFrame(f);
      else r();
    };
    f();
  });
  audio.sfx('potlesk', { vol: 0.35 });
  await zOci(G as any, 'vez', { behem: () => {} });
  G.scena = null;
  document.body.classList.remove('scena');
  G.lock = false;
  meric(q);
  await panorama(G.ui as any, { nova: c, t: kolikMaj() === 7 ? VETY.sedm : VETY.majak });
  G.ui.hud();
  G.save();
}
/** Lampa na střeše: záře, dvojitý kužel a teplé světlo kolem. */
function svetloMajaku(q: Vez) {
  const b = q.F.body?.majak;
  if (!b || q.d.kuzel) return;
  const sv = svetloVeze(q.c),
    k = kuzelMajaku(60, sv, 0.6),
    z = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: zareTex(), color: sv, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
  // uprostřed skla, stejně jako zvenku
  k.position.set(b[0], q.F.y + 1.8, b[1]);
  z.position.copy(k.position);
  z.scale.set(18, 18, 1);
  const sk = skloMajaku(q.c, sv);
  sk.position.copy(k.position);
  q.g.add(k, z, sk);
  q.d.kuzel = k;
  q.d.svl = { x: b[0], y: q.F.y + 4, z: b[1], color: sv, int: 90, dist: 26 };
  q.G.e.lamps.push(q.d.svl);
}

// ═════════ napojení na hru ═════════
/** Hráč je na patře věže: postaví lidi, mříž a výhled. */
export function vstupVez(G: Hra, F: Floor) {
  pryc();
  if (F.b.vez == null || F.f < 0) return;
  const c = F.b.vez,
    f = F.f,
    k = CTVRTI_M[c].p[f],
    M = mos(),
    g = new THREE.Group(),
    z = zonaVeze(c, f, F.lvl.ox, F.lvl.oz),
    q: Vez = {
      G,
      F,
      c,
      f,
      k,
      ok: patroHotove(c, f),
      t: 0,
      z,
      pasy: new Map(z?.pasy.flatMap((P, i) => P.map(([x, zz]) => [x + ',' + zz, i] as [string, number])) || []),
      vyh: null,
      g,
      cast: new Castice(g),
      bezp: [G.me.x, G.me.z],
      klid: 0.6,
      mriz: null,
      mer: 0,
      d: {},
      krok: G.me.x + ',' + G.me.z
    };
  V = q;
  G.e.scene.add(g);
  M.vys[c] = Math.max(M.vys[c] || 0, f);
  const byl = q.ok;
  MOD[k]?.vejdi?.(q);
  // hra se zavřela uprostřed pádu: dopadne se teď
  const pad = M.pad;
  if (pad && pad[0] === c && pad[1] === f) {
    const dopadni = () => V === q && M.pad && (G.lock ? void setTimeout(dopadni, 150) : spad(q, pad[2], pad[3]));
    setTimeout(dopadni, 300);
  } else delete M.pad;
  // omdlel a hra se zavřela dřív, než se probral: probere se teď
  if (M.mdlo === klic(c, f))
    proberSe(
      G,
      () => V === q,
      () => usni(q)
    );
  else delete M.mdlo;
  // co se dá projít bez řešení, to se počítá, jakmile hráč vyjde výš
  if (!q.ok && !MOD[k]?.volno && F.up) q.mriz = mriz(q);
  if (f > 0 && !SPD.sim) {
    G.podzem(true);
    q.vyh = new Vyhled({
      c,
      f,
      x: F.lvl.ox + VEZ_L / 2,
      z: F.lvl.oz + VEZ_D / 2,
      y: F.y,
      E: G.city,
      domy: G.view.shells,
      vx: F.b.x + VEZ_L / 2,
      vz: F.b.z + VEZ_D / 2,
      maj: M.maj,
      vysila: !!S.mos?.byl.ostankino
    });
    G.e.scene.add(q.vyh.root);
    if (k === 'majak' && majM(c)) svetloMajaku(q);
  }
  const P = PATRO[k];
  if (!SPD.sim) {
    if (!S.mos?.byl['p' + klic(c, f)]) {
      stalo('p' + klic(c, f));
      if (f) G.ui.banner(`${f}. ${P.cs}`, P.t);
      else G.ui.banner(CTVRTI_M[c].vez, P.t);
    } else if (!byl) G.ui.ctvrt(`${f ? f + '. patro' : 'Hala'} · ${P.cs}`, P.cil || P.t);
  }
  meric(q);
}
/** Mříž přes první schod nahoru: je vidět zdálky, že se tudy ještě nejde. */
function mriz(q: Vez) {
  const u = q.F.up!,
    [a] = u.tiles,
    xs = u.tiles.filter(t => t[1] === a[1]).map(t => t[0]),
    gb = new GB(2);
  gb.at((Math.min(...xs) + Math.max(...xs) + 1) / 2, 0, a[1] + 1, g => addProp(g, 'mriz' as any, 5, { on: false }));
  const m = new THREE.Mesh(gb.build(), wmat({ snow: 0, grunge: 1, double: true, key: 'mmriz' }));
  m.position.y = q.F.y;
  m.castShadow = true;
  q.g.add(m);
  return m;
}
export function pryc() {
  if (!V) return;
  const q = V;
  V = null;
  q.cast.konec();
  q.vyh?.dispose();
  q.g.removeFromParent();
  q.g.traverse((o: any) => {
    if (!o.isSprite) o.geometry?.dispose();
    o.material?.dispose?.();
  });
  meric(null);
}
/** Vedou teď schody dál? Jen se zeptá, nic nezapíše. */
export const pustiSchody = (G: Hra, up: boolean) => !V || G.floor !== V.F || !up || V.k === 'dveschody' || !!V.ok || !!MOD[V.k]?.volno;
/** Smí se po schodech? Nahoru až po překážce; falešné schody vedou jinam. */
export function smiSchody(G: Hra, up: boolean): boolean {
  const q = V;
  if (!q || G.floor !== q.F || !up) return true;
  if (q.k === 'dveschody') {
    vyres(q, '', true);
    return true;
  }
  if (pustiSchody(G, up)) {
    // kdo stráž obešel, má patro taky za sebou
    if (!q.ok) {
      const hlidal = nepratele(q).length > 0;
      vyres(q, '', true);
      if (hlidal) stat('obesel');
    }
    return true;
  }
  audio.sfx('locked', { vol: 0.5 });
  G.ui.toast(PATRO[q.k].cil, PATRO[q.k].ic, -1);
  return false;
}
/** Značky na patře: obecné ustoupí, věž má svoje. */
export function znackyVez(G: Hra, L: Mk[]): Mk[] {
  const q = V;
  if (!q || G.floor !== q.F) return L;
  const y = q.F.y,
    o = L.filter(m => !/^(up|dn|ven|vch|zed|set|gift|domu)/.test(m.k) && !m.k.startsWith('um:')),
    me = G.me,
    D = (p: P2) => Math.hypot(p[0] - me.x, p[1] - me.z),
    sch = (k: string, u: { at: P2; tiles: P2[] } | undefined, ic: string, c: string, l: string, f: () => void, dy = 1.7) => {
      if (!u) return;
      const t = u.tiles[0] || u.at;
      o.push(zn(k, [t[0] + 0.5, y + dy, t[1] + 0.5], ic, c, l, r => void G.act(u.at, false, f, r)));
    };
  // lidé, kteří patří k věži
  for (const u of G.units)
    if (u.side === 'npc' && u.vis && u.npc && u.id.startsWith('m:') && Math.hypot(u.px - me.px, u.pz - me.pz) < 13)
      o.push(
        zn(
          'm' + u.id,
          [u.px, u.y + 2.35, u.pz],
          u.id.endsWith(':vratny') ? 'talk' : /:p\d$/.test(u.id) ? 'razitko' : 'talk',
          q.ok && !u.id.endsWith('byt') ? 'e l' : 'p l',
          u.npc.name,
          () => void mluvVez(G, u)
        )
      );
  const dal = q.ok || MOD[q.k]?.volno;
  if (q.F.up && q.f < VEZ_P - 1) {
    const jm = `${q.f + 1}. ${PATRO[CTVRTI_M[q.c].p[q.f + 1]].cs}`,
      dva = q.k === 'dveschody' && !q.ok;
    if (dal) sch('up', q.F.up, 'up', 'p l', dva ? 'Nahoru' : jm, () => G.stairs(true));
    else if (q.k !== 'zamek' && D(q.F.up.at) < 9) sch('up', q.F.up, 'lock', 'e l', PATRO[q.k].cil, () => G.stairs(true));
    if (q.F.jine && dva)
      sch('up2', q.F.jine, 'up', 'p l', 'Nahoru', () => {
        const s = SCHODY2[klic(q.c, q.f)];
        spad(q, s.jinam, 8);
      });
  }
  if (q.f > 0) {
    sch('dn', q.F.down, 'dolu', 'l', q.f === 1 ? 'Hala' : `${q.f - 1}. patro`, () => G.stairs(false), 0.9);
    if (q.f > 1) {
      const t = q.F.down!.tiles[0] || q.F.down!.at;
      o.push(
        zn(
          'mhala',
          [t[0] + 1.6, y + 0.3, t[1] + 1.6],
          'exit',
          'l',
          'Až dolů',
          r => void G.act(q.F.down!.at, false, () => skoc(q, 0, vytahJede(q.c)), r)
        )
      );
    }
  } else if (q.F.exit)
    o.push(
      zn(
        'ex',
        [q.F.exit[0][0] + 0.5, y + 1.3, q.F.exit[0][1] + 0.5],
        'exit',
        'l',
        'Ven',
        r => void G.act(q.F.exit![1] || q.F.exit![0], false, () => G.exit(), r)
      )
    );
  o.push(...(MOD[q.k]?.zn?.(q) || []));
  return o.filter((m, i) => m.k !== 'ex' || o.findIndex(n => n.k === 'ex') === i);
}
export function tikVez(G: Hra, dt: number) {
  const q = V;
  if (!q) return;
  if (G.floor !== q.F) return pryc();
  const me = G.me,
    bezi = G.mode === 'volno' && !G.lock;
  q.krok = me.x + ',' + me.z;
  if (bezi) {
    q.t += dt;
    if (!q.pasy.has(q.krok) || q.z!.klid.has(q.krok)) q.bezp = [me.x, me.z];
    MOD[q.k]?.tik?.(q, dt);
    if (V !== q) return;
  }
  // na střeše není co odkrývat
  if (q.k === 'majak') for (const r of q.F.rooms) G.visRooms.add(r.id);
  q.cast.tik(dt);
  if (q.d.kuzel) q.d.kuzel.rotation.y += dt * 0.5;
  if (q.vyh) {
    const n = G.night(),
      M = naladaVenku(),
      h = new THREE.Color(M.haze),
      v = clamp(((G.e as any).wind?.value ?? WU.uTime) ? 0.35 : 0.3, 0, 1);
    q.vyh.tik(dt, G.e.target.x, G.e.target.z, n, v, [h.r, h.g, h.b]);
    // nahoře je cítit, jak se věž kýve: lampy se houpou s ní
    if (q.f > 4) for (const l of q.F.lamps) (l as any).x0 = ((l as any).x0 ?? l.x) as number;
    if (q.f > 4) for (const l of q.F.lamps) l.x = (l as any).x0 + q.vyh.hou * 0.5;
  }
}
/** Přiblížení: patro celé, střecha i s kusem oblohy. */
export const ppmVeze = (m: number): number | null => (V ? clamp(m / (V.k === 'majak' ? 27 : 21.5), 21, 72) : null);
/** Vysoko je víc vidět ven než do tmy; na střeše je světlo jako venku. */
export function naladaVeze(M: Mood): Mood {
  if (!V || V.f <= 0) return M;
  const m = V.k === 'majak' ? { ...naladaVenku(), snow: 0 } : M;
  return { ...m, hazeA: m.hazeA * 0.35, vig: m.vig * 0.8 };
}
