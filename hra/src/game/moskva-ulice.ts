// POZOR, PROZRAZUJE: Moskva. Ulice sedmi čtvrtí: v každé jiné pravidlo a jiné nebezpečí, prapory pána, rozsvícená věž
// a pruhy světla z ostatních věží. Nic z toho nezabíjí; každé nebezpečí se nejdřív ozve nebo ukáže.
import * as THREE from 'three';
import type { Hra } from './base';
import type { Estate } from '../world/estate';
import type { Mk } from '../ui/ui';
import type { P2 } from '../world/level';
import type { Vol } from '../data/events';
import type { Lamp } from '../render/engine';
import { Unit, SPD } from './units';
import { S, clamp, dayN, it, mod, propusti, uber, kapsa, ztiseni } from '../core/state';
import { R, hash, lerp } from '../core/rng';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { addProp } from '../world/props';
import { vezVe } from '../world/moskva';
import { lampaVeze, oknaVeze, svetloVeze, VEZ_L, VEZ_D } from '../world/moskva-vez';
import { kuzelMajaku, skloMajaku, zareTex } from '../world/moskva-vyhled';
import { CTVRTI_M, PANI, VETY } from '../data/moskva';
import { bylM, cM, dnesM, drziM, kolikMaj, majM, mos, nauc, omdli, proberSe, oknoM, padlM, stalo, uzDnes, viM, zlobiSe } from './moskva';
import { Castice, kolo, Prapor, pruhSvetla } from './moskva-fx';
import { FIG } from './moskva-vez';
import { bylLek, smiLek } from './strach';
import { audio } from '../audio/audio';
import { mericUlice, panorama } from '../ui/moskva';

type Obd = [number, number, number, number];
interface Ul {
  G: Hra;
  E: Estate;
  c: number;
  /** podle čeho se pozná, že se má ulice postavit znovu */ podpis: string;
  g: THREE.Group;
  cast: Castice;
  t: number;
  d: Record<string, any>;
  /** platí tu pravidlo čtvrti? spojenci a rozsvícené čtvrti mají klid */ plati: boolean;
  lampy: Lamp[];
  prapory: Prapor[];
  kuzely: THREE.Object3D[];
  pruhy: { o: THREE.Mesh; f: number; v: number; a: number; a0: number | null }[];
  krok: string;
  pred: P2;
  bezp: P2;
  klid: number;
  mer: number;
}
let U: Ul | null = null;
export const ulTed = () => U;
const uvnitr = (q: Obd, x: number, z: number) => x >= q[0] && x < q[2] && z >= q[1] && z < q[3];
const podpis = (c: number) => [c, majM(c) ? 1 : 0, drziM(c) ? 1 : 0, padlM(c) ? 1 : 0, zlobiSe(c) ? 1 : 0, kolikMaj()].join();

/** Rána na ulici: nikdy nezabije. */
function rana(u: Ul, n: number, zpet?: P2) {
  const G = u.G,
    k = Math.min(Math.round(n * Math.max(0.5, propusti(mod('arm')))), Math.max(0, Math.floor(S.hp) - 9));
  if (k > 0) {
    G.hurt(k);
    G.ui.float(G.me.head, '−' + k, '#ff8a6a', true);
  }
  G.me.path = [];
  G.goalAct = null;
  if (zpet) {
    G.me.at(zpet[0], zpet[1], 0);
    G.look2();
  }
  G.me.play('hit', { once: () => G.me.play('idle') });
  u.klid = u.t + 1.6;
}
/** Volné políčko poblíž. */
function volne(u: Ul, x: number, z: number, R0 = 5): P2 | null {
  const L = u.E.lvl;
  x = Math.round(x);
  z = Math.round(z);
  for (let d = 0; d <= R0; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++)
        if (Math.max(Math.abs(a), Math.abs(b)) === d && L.in(x + a, z + b) && L.free(x + a, z + b) && !u.G.occu(x + a, z + b)) return [x + a, z + b];
  return null;
}
const vtk = (u: Ul, x: number, z: number) => clamp((x - z - u.G.me.px + u.G.me.pz) / 18, -0.9, 0.9);

interface Modul {
  vejdi?(u: Ul): void;
  tik?(u: Ul, dt: number): void;
  zn?(u: Ul, D: (x: number, z: number) => number): Mk[];
}
const zn = (k: string, p: [number, number, number], ic: string, c: string, l: string, f: (r?: boolean) => void): Mk => ({ k, p, ic, c, l, f }) as Mk;

// ═════════ 0 · noční vlak ═════════
const VOZY: [string, number][] = [
  ['lokomotiva', 14],
  ['vagon_nakladni', 12],
  ['vagon_osobni', 16],
  ['vagon_cisterna', 12],
  ['vagon_nakladni', 12]
];
const vlak: Modul = {
  vejdi(u) {
    const K = u.E.koleje?.[0];
    if (!K) return;
    const gb = new GB(41);
    let x = 0;
    for (const [k, l] of VOZY) {
      gb.at(x - l / 2, 0, 0, g => addProp(g, k as any, 3 + Math.abs(x), { on: true }));
      x -= l + 1.1;
    }
    const m = new THREE.Mesh(gb.build(), wmat({ grunge: 1, snow: 0.35, key: 'mvlak' }));
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    u.g.add(m);
    Object.assign(u.d, { m, z: K[1], delka: -x, st: 'ceka', do: 7 + R.f(0, 14), x: -30 });
    u.d.l = { x: 0, y: 2.6, z: K[1], color: 0xffe6b8, int: 0, dist: 24 } as Lamp;
    u.d.zare = kolo(9, '#ffe2b0', 0);
    u.d.zare.position.set(0, 0.14, K[1]);
    u.g.add(u.d.zare);
    u.lampy.push(u.d.l);
    u.d.zav = u.E.props
      .filter(p => p.k === 'zavora')
      .map(p => {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: zareTex(),
            color: 0xff3a20,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        s.position.set(p.x + 0.4, 2.1, p.z + 0.4);
        s.scale.set(2.6, 2.6, 1);
        u.g.add(s);
        return s;
      });
  },
  tik(u, dt) {
    const d = u.d,
      G = u.G,
      me = G.me;
    if (!d.m) return;
    d.do -= dt;
    const blik = d.st === 'varuje' || (d.st === 'jede' && d.x < u.E.w);
    for (const [i, s] of (d.zav as THREE.Sprite[]).entries()) s.material.opacity = blik && Math.floor(u.t * 2.2 + i) % 2 ? 0.9 : 0;
    const naTrati = Math.abs(me.pz - d.z) < 1.9;
    if (d.st === 'ceka') {
      // jezdí jen v noci; kdo rozsvítil čtvrť, tomu staví
      if (d.do > 0 || G.night() < 0.35) return;
      d.st = 'varuje';
      d.do = 5.2;
      audio.sfx('horn', { vol: 0.5, rate: 0.62, pan: -0.6 });
      return;
    }
    if (d.st === 'varuje') {
      d.l.x = -12;
      d.l.int = lerp(0, 46, clamp(1 - d.do / 5.2, 0, 1));
      if (naTrati && Math.floor(u.t * 1.4) !== d.f) {
        d.f = Math.floor(u.t * 1.4);
        G.ui.float(me.head, 'Vlak!', '#ff6a4a', true);
      }
      if (d.do < 2.2 && !d.h2) {
        d.h2 = 1;
        audio.sfx('horn', { vol: 0.75, rate: 0.62, pan: -0.4 });
      }
      if (d.do > 0) return;
      d.h2 = 0;
      d.st = 'jede';
      d.x = -14;
      d.m.visible = true;
      d.zas = 0;
      return;
    }
    if (d.st === 'jede') {
      // k nástupišti dobrzdí, když je komu
      const cil = u.E.w * 0.5 + d.delka * 0.42,
        v = d.stavi && d.x < cil ? clamp((cil - d.x) * 0.7 + 0.8, 0.8, 25) : 25;
      d.x += v * dt;
      if (d.stavi && d.x >= cil - 0.4) {
        d.st = 'stoji';
        d.stavi = 0;
        d.do = 46;
        audio.sfx('steam', { vol: 0.5 });
      }
    } else {
      if (Math.random() < dt * 5) u.cast.dej(d.x - 3 + R.f(-1, 1), 4.4, d.z, { v: [0.5, 1.6, 0], s: [0.7, 2.6], a: 0.35, d: 2 });
      if (d.do < 0) {
        d.st = 'jede';
        audio.sfx('horn', { vol: 0.5, rate: 0.62 });
      }
    }
    d.m.position.set(d.x, 0, d.z);
    d.l.x = d.x + 4;
    d.l.int = 52;
    d.zare.position.x = d.x + 7;
    d.zare.material.opacity = 0.5;
    const pres = me.px > d.x ? me.px - d.x : me.px < d.x - d.delka ? d.x - d.delka - me.px : 0,
      dal = pres + Math.abs(me.pz - d.z);
    if (d.st === 'jede') {
      d.zv = (d.zv || 0) - dt;
      if (d.zv < 0 && dal < 60) {
        d.zv = 0.42;
        audio.sfx('clank', { vol: 0.5 * (1 - dal / 62), rate: 0.55, pan: vtk(u, d.x, d.z) });
        audio.sfx('motor', { vol: 0.22 * (1 - dal / 62), rate: 0.5 });
      }
      if (dal < 14) G.e.shake = Math.max(G.e.shake, 0.16 * (1 - dal / 15));
      if (Math.random() < dt * 14) u.cast.dej(d.x - 3, 5, d.z, { v: [-4, 2.2, 0], s: [0.9, 3.4], a: 0.4, d: 1.8 });
      const pod = (x: number) => x < d.x + 0.8 && x > d.x - d.delka;
      if (!d.zas && Math.abs(me.pz - d.z) < 1.7 && pod(me.px)) {
        d.zas = 1;
        audio.sfx('wreck', { vol: 0.8 });
        G.e.shake = 1.2;
        const p = volne(u, me.x, d.z + (me.pz >= d.z ? 4 : -4)) || u.pred;
        rana(u, 34, p);
        G.ui.toast('Vlak nečeká na nikoho', 'train', -1);
      }
      // co platí pro hráče, platí pro všechny: dá se toho využít
      for (const q of G.units)
        if (q.side === 'zly' && q.st !== 'mrtvy' && Math.abs(q.pz - d.z) < 1.7 && pod(q.px) && !(d.sejmuti ||= new Set()).has(q.id)) {
          d.sejmuti.add(q.id);
          G.zranU(q, 90);
          q.path = [];
        }
    }
    if (d.x - d.delka > u.E.w + 24) {
      d.m.visible = false;
      d.l.int = 0;
      d.zare.material.opacity = 0;
      d.st = 'ceka';
      d.do = 62 + R.f(0, 34);
      d.stavi = majM(0) || drziM(0) ? 1 : 0;
      d.sejmuti = new Set();
    }
  },
  zn(u, D) {
    const d = u.d;
    if (d.st !== 'stoji' || uzDnes('vlak')) return [];
    const x = d.x - 14 - 7,
      z = d.z + 2;
    if (D(x, z) > 34) return [];
    return [
      zn('mvlak', [x, 2.6, d.z + 1], 'train', 'p l', 'Nákladní vagon', r => {
        const p = volne(u, x, z);
        if (p) void u.G.act([p], false, () => void nakladni(u), r);
      })
    ];
  }
};
async function nakladni(u: Ul) {
  if (u.d.st !== 'stoji' || uzDnes('vlak')) return;
  // bedna je na dnešek vyřízená, až když se rozhodne, co s ní
  const hotovo = () => void dnesM('vlak');
  u.d.do = Math.max(u.d.do, 20);
  await oknoM(u.G, 'vlak', 'train', 'Na bedně je tvoje jméno, napsané tiskace a s chybou.', [
    { cs: 'Otevřít ji tady', ic: 'crate', p: 100, ok: { t: 'Slaměné vycpávky a pod nimi všechno možné.', loot: 'naklad', n: 4, fce: hotovo } },
    {
      cs: 'Poslat ji domů',
      ic: 'home',
      p: 100,
      ok: {
        t: 'Průvodčí štípl jízdenku i bedně.',
        fce: hotovo,
        domu: 1,
        skl: [
          ['uhli', 18],
          ['ocel', 4],
          ['prkna', 8]
        ]
      }
    }
  ] as Vol[]);
}

// ═════════ 1 · ticho ═════════
const ticho: Modul = {
  tik(u, dt) {
    if (!u.plati) return;
    const G = u.G;
    u.mer = Math.max(0, u.mer - dt * 6.5);
    if (u.krok !== u.d.k) {
      u.d.k = u.krok;
      u.mer += (G.me.run ? 8.5 : 1.3) * ztiseni();
    }
    const n = u.mer > 72 ? 2 : u.mer > 34 ? 1 : 0;
    if (n > (u.d.n || 0)) {
      audio.sfx('static', { vol: 0.16 + n * 0.14, rate: 1.3 });
      G.ui.float(G.me.head, n > 1 ? 'Ticho!' : 'Pst', '#c9d2dc');
    }
    u.d.n = n;
    mericUlice(u.mer > 14 ? { ic: 'ear', mer: ['hluk', u.mer] } : null);
    if (u.mer < 100) return;
    u.mer = 0;
    if ((u.d.dalsi || 0) > u.t) return;
    u.d.dalsi = u.t + 70;
    hlidka(u, 'ostraha', 2, 'Kdo to tu dupe?');
  }
};
/** Hlídka, která přijde z kraje obrazovky: je vidět, odkud, a dá se jí utéct. */
function hlidka(u: Ul, foe: string, n: number, rec: string) {
  const G = u.G,
    me = G.me,
    L: Unit[] = [];
  for (let i = 0; i < 40 && L.length < n; i++) {
    const a = Math.random() * 6.28,
      p = volne(u, me.x + Math.cos(a) * 17, me.z + Math.sin(a) * 17, 2);
    if (!p || !u.E.lvl.path(p, [me.x, me.z], { near: true, max: 5000 })) continue;
    const q = G.foe(foe, `mh:${u.c}/${Math.floor(S.t)}/${i}`, p, G.units, 0, 'zly', n);
    if (!q) continue;
    q.angry = true;
    q.honi = 16;
    L.push(q);
  }
  if (!L.length) return;
  audio.sfx('siren', { vol: 0.22 });
  G.ui.toast(rec, CTVRTI_M[u.c].ic, -1);
  G.look2();
}

// ═════════ 2 · tenký led ═════════
const naLavce = (E: Estate, x: number, z: number) =>
  (E.lavky || []).some(q => x + 0.5 >= q[0] && x + 0.5 <= q[2] && z + 0.5 >= q[1] && z + 0.5 <= q[3]);
const vMelke = (E: Estate, x: number, z: number) => (E.melko || []).some(q => x >= q[0] && x < q[2] && z >= q[1] && z < q[3]);
const praskaTex = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.strokeStyle = 'rgba(12,26,38,.85)';
    for (let i = 0; i < 9; i++) {
      let a = 64 + R.f(-6, 6),
        b = 64 + R.f(-6, 6),
        u = (i / 9) * 6.28 + R.f(-0.2, 0.2);
      x.lineWidth = 3.4;
      x.beginPath();
      x.moveTo(a, b);
      for (let k = 0; k < 6; k++) {
        a += Math.cos(u) * 11;
        b += Math.sin(u) * 11;
        u += R.f(-0.6, 0.6);
        x.lineTo(a, b);
        x.lineWidth *= 0.8;
      }
      x.stroke();
    }
    return (t = new THREE.CanvasTexture(c));
  };
})();
const led: Modul = {
  vejdi(u) {
    const E = u.E;
    if (!E.led) {
      // v teple stojí voda nad dlažbou a brodí se
      const gb = new GB(3);
      for (const [a, b, c, d] of E.melko || []) gb.quad([a, 0, d], [c, 0, d], [c, 0, b], [a, 0, b], '#33605f', { e: -0.6 });
      const m = new THREE.Mesh(gb.build(), wmat({ grunge: 0.15, snow: 0, transparent: true, opacity: 0.6, key: 'mvoda' }));
      m.position.y = 0.15;
      m.receiveShadow = true;
      u.g.add(m);
      u.d.voda = m;
      return;
    }
    const T = (u.d.T = new Set<string>()),
      pos: number[] = [],
      uv: number[] = [],
      den = dayN();
    for (const [a, b, c, d] of E.melko || [])
      for (let x = Math.max(0, Math.ceil(a)); x < Math.min(c, E.w); x++)
        for (let z = Math.max(0, Math.ceil(b)); z < Math.min(d, E.h); z++) {
          if (hash(`led${x}:${z}:${den}`) % 100 >= 15 || naLavce(E, x, z) || !E.lvl.free(x, z)) continue;
          T.add(x + ',' + z);
          const q = 0.85,
            X = x + 0.5,
            Z = z + 0.5;
          pos.push(X - q, 0, Z + q, X + q, 0, Z + q, X + q, 0, Z - q, X - q, 0, Z + q, X + q, 0, Z - q, X - q, 0, Z - q);
          uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        map: praskaTex(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      })
    );
    m.position.y = 0.1;
    m.visible = u.plati;
    u.g.add(m);
  },
  tik(u, dt) {
    const G = u.G,
      me = G.me,
      E = u.E;
    if (u.d.voda) {
      u.d.voda.position.y = 0.15 + Math.sin(u.t * 1.2) * 0.012;
      if (u.krok !== u.d.k) {
        u.d.k = u.krok;
        if (vMelke(E, me.x, me.z) && !naLavce(E, me.x, me.z)) {
          audio.sfx('splouch', { vol: 0.14, rate: R.f(1, 1.3) });
          // kdo je promrzlejší, toho ledová voda nezahřeje
          uber('warm', 0.3, 18);
        }
      }
      return;
    }
    const T = u.d.T as Set<string> | undefined;
    if (!T || !u.plati) return;
    if (!T.has(u.krok)) {
      u.bezp = [me.x, me.z];
      u.d.p = 0;
      return;
    }
    if (!u.d.p) {
      u.d.p = 0.001;
      audio.sfx('glass', { vol: 0.3, rate: 0.6 });
      G.ui.float(me.head, 'Praská to', '#cfe6ff');
    }
    u.d.p += dt * (me.run ? 2.2 : 1);
    if (u.d.p < 0.85) return;
    // propadl se: zima a mokro, nic víc
    u.d.p = 0;
    T.delete(u.krok);
    const d = kolo(1, '#0b1a22', 1);
    (d.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
    d.position.set(me.x + 0.5, 0.13, me.z + 0.5);
    u.g.add(d);
    audio.sfx('splouch', { vol: 0.7 });
    audio.sfx('glass', { vol: 0.5, rate: 0.5 });
    for (let i = 0; i < 9; i++)
      u.cast.dej(me.px, 0.2, me.pz, { v: [R.f(-1.6, 1.6), R.f(1.5, 3), R.f(-1.6, 1.6)], s: [0.3, 0.7], a: 0.7, d: 0.7, c: 0xbfdcec });
    uber('warm', 26, 6);
    rana(u, 5, u.bezp);
    G.ui.toast('Voda byla starší než led. Ohřej se', 'cold', -1);
  }
};

// ═════════ 3 · světlomet nad třídou ═════════
const svetlomet: Modul = {
  vejdi(u) {
    const k = kolo(4.6, '#e6eeff', 0),
      gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    const p = new THREE.Mesh(
      gg,
      new THREE.MeshBasicMaterial({
        color: 0xdfe8ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    p.frustumCulled = false;
    k.position.y = 0.16;
    u.g.add(k, p);
    u.d.k3 = k;
    u.d.p3 = p;
    u.d.l = { x: 0, y: 5.5, z: 0, color: 0xe6eeff, int: 0, dist: 11 } as Lamp;
    u.lampy.push(u.d.l);
  },
  tik(u, dt) {
    const d = u.d,
      G = u.G,
      me = G.me,
      Z = u.E.mosk!.zona[0],
      noc = clamp((G.night() - 0.25) * 2.2, 0, 1) * (u.plati ? 1 : 0),
      b = vezVe(u.E)!,
      cz = clamp(me.pz + Math.sin(u.t * 0.37) * 17, Z[1], Z[3]),
      x = (Z[0] + Z[2]) / 2 + Math.sin(u.t * 0.9) * 11,
      z = (d.z = d.z == null ? cz : lerp(d.z, cz, Math.min(1, dt * 1.6)));
    d.k3.position.x = d.l.x = x;
    d.k3.position.z = d.l.z = z;
    d.k3.material.opacity = 0.55 * noc;
    d.l.int = 42 * noc;
    d.p3.material.opacity = 0.05 * noc;
    const P = d.p3.geometry.attributes.position as THREE.BufferAttribute,
      vx = b.x + VEZ_L / 2,
      vz = b.z + VEZ_D;
    P.setXYZ(0, vx, 46, vz);
    P.setXYZ(1, x - 3.4, 0.2, z + 3.4);
    P.setXYZ(2, x + 3.4, 0.2, z - 3.4);
    P.needsUpdate = true;
    if (noc < 0.5) return void (d.e = 0);
    // kdo přešel třídu a nikdo si ho nevšiml, má o čem vyprávět. Obejít se dá, ale počítá se jen to, kam světlo dosáhne
    if (me.z < Z[1] || me.z > Z[3]) d.str = '';
    const strana = me.x < Z[0] ? 'Z' : me.x >= Z[2] ? 'V' : '';
    if (strana) {
      if (d.str && d.str !== strana && !d.videt && !viM(3, 'prechod')) {
        nauc(3, 'prechod');
        G.ui.toast('Přes třídu a nikdo nic neviděl', 'quiet', 2);
        G.xp(60);
      }
      d.str = strana;
      d.videt = 0;
    }
    const L = u.E.lvl,
      kryt = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ].some(([a, b2]) => !L.in(me.x + a, me.z + b2) || !L.free(me.x + a, me.z + b2)),
      vSvetle = Math.hypot(me.px - x, me.pz - z) < 3.5 && !kryt;
    d.e = vSvetle && u.t > u.klid ? (d.e || 0) + dt : Math.max(0, (d.e || 0) - dt * 1.5);
    if (vSvetle && !d.hl) {
      d.hl = 1;
      audio.sfx('reload', { vol: 0.5 });
      G.ui.float(me.head, 'Schovej se', '#e6eeff', true);
    }
    if (!d.e) d.hl = 0;
    if (d.e < 0.95) return;
    d.e = 0;
    d.videt = 1;
    audio.sfx('rifle', { vol: 0.8 });
    rana(u, 17);
    if ((d.dalsi || 0) < u.t) {
      d.dalsi = u.t + 80;
      setTimeout(() => U === u && G.mode === 'volno' && hlidka(u, 'vojak', 2, 'Hlídka běží ke třídě'), 1200);
    }
  }
};

// ═════════ 4 · kapsáři ═════════
const kapsari: Modul = {
  tik(u, dt) {
    const d = u.d,
      G = u.G,
      me = G.me,
      M = u.E.mosk!,
      tu = [...M.zona, M.nam].some(q => uvnitr(q as Obd, me.x, me.z));
    if (!u.plati) return;
    const k = d.kluk as Unit | undefined;
    if (!k) {
      // koho dnes nakrmil nebo vyslechl, ten ostatním řekl, ať ho nechají
      if (!tu || uzDnes('kapsar')) return;
      d.do = (d.do ?? R.f(9, 18)) - dt;
      if (d.do > 0 || G.units.some(q => q.side === 'zly' && q.st === 'zly')) return;
      // vynoří se za zády
      const p = volne(u, me.x - Math.sin(me.ry) * 9, me.z - Math.cos(me.ry) * 9, 3);
      d.do = 24 + R.f(0, 22);
      if (!p || S.rub < 60) return;
      const n = G.npc({ id: 'mk:' + Math.floor(S.t), name: 'Kluk z tržiště', por: 'l37', f: false, vek: 0 } as any, p, G.units, 0);
      n.run = true;
      d.kluk = n;
      d.faze = 'jde';
      d.ct = 9;
      return;
    }
    d.ct -= dt;
    k.vis = G.sees(k) || k.dist(me) < 5;
    if (d.faze === 'jde') {
      if (!k.path.length) {
        const p = u.E.lvl.path([k.x, k.z], [me.x, me.z], { near: true, max: 1500 });
        if (p?.length) k.goto(p.slice(0, 3));
      }
      if (k.dist(me) < 2.3 && dosahne(u, k, me)) {
        d.faze = 'saha';
        d.ct = 2.1;
        k.path = [];
        k.face(me.x, me.z);
        k.play('search');
        audio.sfx('pipnuti', { vol: 0.12, rate: 0.5 });
        G.ui.float(me.head, 'Něco ti táhne za kapsu', '#ffd86a');
      } else if (d.ct < 0) zmiz(u, k);
      return;
    }
    if (d.faze === 'saha') {
      // na koho nedosáhne, tomu nic nevezme, ani když mu zrovna dobíhal čas
      if (k.dist(me) > 3.4 || !dosahne(u, k, me)) return void (d.faze = 'jde');
      if (d.ct > 0) return;
      // víc než tam je, z kapsy nevytáhne; z prázdné jde s prázdnou
      const n = Math.min(Math.floor(S.rub), Math.round(clamp(S.rub * 0.05, 30, 400) / 10) * 10);
      if (n > 0) {
        kapsa(-n);
        audio.sfx('mince', { vol: 0.5 });
        G.ui.float(me.head, `−${n} ₽`, '#ff8a6a', true);
        G.ui.hud();
      } else G.ui.float(me.head, 'V kapse nic nenašel', '#b9b29c');
      zmiz(u, k);
    }
  },
  zn(u) {
    const k = u.d.kluk as Unit | undefined;
    if (!k || u.d.faze !== 'saha' || !dosahne(u, k, u.G.me)) return [];
    return [zn('mkluk', [k.px, 2, k.pz], 'hand', 'p l', 'Chytit za ruku', () => void chytil(u, k))];
  }
};
/** Dosáhne na něj rukou? Přes stánek, frontu nebo plot ne, i když stojí pár kroků od sebe. */
let DOS = { k: '', ano: false };
const dosahne = (u: Ul, a: { x: number; z: number }, b: { x: number; z: number }) => {
  const k = [a.x, a.z, b.x, b.z].join();
  // ptá se na to každý snímek, cesta se hledá, jen když se někdo pohne
  if (DOS.k !== k) {
    const p = u.E.lvl.path([a.x, a.z], [b.x, b.z], { near: true, max: 400 });
    DOS = { k, ano: !!p && p.length <= 4 };
  }
  return DOS.ano;
};
function zmiz(u: Ul, k: Unit) {
  const p = volne(u, k.x + R.f(-14, 14), k.z + R.f(-14, 14), 4),
    L = p && u.E.lvl.path([k.x, k.z], p, { max: 3000 });
  u.d.kluk = undefined;
  if (L) k.goto(L);
  setTimeout(() => {
    k.dispose();
    u.G.units = u.G.units.filter(q => q !== k);
    if (!u.G.floor) u.G.street = u.G.units;
  }, 3800);
}
async function chytil(u: Ul, k: Unit) {
  const G = u.G;
  if (u.d.faze !== 'saha') return;
  u.d.faze = 'drzi';
  k.path = [];
  G.me.path = [];
  G.me.face(k.x, k.z);
  const klid = () => void dnesM('kapsar');
  await oknoM(
    G,
    'kapsar',
    'hand',
    'Ruka je menší než tvoje kapsa. „Já nic,“ řekl a podíval se jinam.',
    [
      {
        cs: 'Dát mu najíst',
        ic: 'food',
        p: 100,
        jid: 1,
        ok: { t: 'Jedl a u toho si tě prohlížel. „Dneska už ti nikdo nic nevezme.“', xp: 30, fce: klid }
      },
      { cs: 'Zeptat se na váhy', ic: 'vaha', p: 100, ok: { t: '„Lžou všechny. Ale jedna i Roze.“', xp: 10, fce: klid } },
      { cs: 'Pustit ho', ic: 'exit', p: 100, ok: { t: 'Zmizel tak rychle, že ti v dlani zůstal jeho knoflík.' } }
    ] as Vol[],
    { por: 'l37', name: 'Kluk z tržiště', f: false }
  );
  zmiz(u, k);
}

// ═════════ 5 · pyl ═════════
const pyl: Modul = {
  vejdi(u) {
    const E = u.E,
      M = E.mosk!;
    u.d.O = Array.from({ length: 7 }, (_, i) => {
      const q = (i % 2 ? M.zona[i % M.zona.length] : [8, 8, E.w - 8, E.h - 20]) as Obd,
        S3 = [0, 1, 2, 3].map(() => {
          const s = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: zareTex(), color: 0xd8b832, transparent: true, opacity: 0.2, depthWrite: false })
          );
          u.g.add(s);
          return s;
        });
      return { x: R.f(q[0], q[2]), z: R.f(q[1], q[3]), r: R.f(4, 6.5), vx: R.f(0.35, 0.9), vz: R.f(-0.4, 0.4), S3 };
    });
  },
  tik(u, dt) {
    const G = u.G,
      me = G.me,
      E = u.E;
    let vNem = false;
    for (const o of u.d.O) {
      o.x += o.vx * dt;
      o.z += (o.vz + Math.sin(u.t * 0.3 + o.r) * 0.3) * dt;
      if (o.x > E.w + 8) o.x = -8;
      if (o.z > E.h) o.z = 0;
      if (o.z < 0) o.z = E.h;
      o.S3.forEach((s: THREE.Sprite, i: number) => {
        const a = u.t * 0.2 + i * 1.6;
        s.visible = u.plati;
        s.position.set(o.x + Math.cos(a) * o.r * 0.4, 1 + i * 0.35, o.z + Math.sin(a) * o.r * 0.4);
        s.scale.set(o.r * 2.1, o.r * 1.5, 1);
        s.material.opacity = 0.17 + 0.05 * Math.sin(u.t + i);
      });
      if (!u.plati) continue;
      if (Math.random() < dt * 7 && Math.hypot(o.x - me.px, o.z - me.pz) < 26)
        u.cast.dej(o.x + R.f(-o.r, o.r), R.f(0.3, 2.4), o.z + R.f(-o.r, o.r), {
          v: [o.vx, 0.25, 0],
          s: [0.1, 0.16],
          a: 0.95,
          d: 2.4,
          c: 0xffe25a,
          svit: true
        });
      if (Math.hypot(o.x - me.px, o.z - me.pz) < o.r * 0.85) vNem = true;
    }
    if (!u.plati) return;
    const maska = S.eq.oblicej?.i === 'gp5';
    u.mer = clamp(u.mer + dt * (vNem && !maska ? 21 : -13), 0, 100);
    if (vNem && !maska && Math.floor(u.t / 2.4) !== u.d.f) {
      u.d.f = Math.floor(u.t / 2.4);
      G.ui.float(me.head, R.pick(['Medově to voní', 'Kousek odsud je moře', 'Sedni si na chvíli']), '#e8c83a');
      audio.sfx('breath', { vol: 0.25, rate: 1.3 });
    }
    mericUlice(u.mer > 6 ? { ic: 'plant', mer: ['pyl', u.mer] } : null);
    if (u.mer < 100) return;
    u.mer = 0;
    mericUlice(null);
    uber('nrg', 8, 8);
    usni(u);
  }
};
/** Omdlel na ulici. Energii už ztratil; probudí se o kus dál a jinde, než si pamatuje. */
const usni = (u: Ul) =>
  omdli(u.G, 'ulice', 30, 'Půl hodiny je pryč a na botách máš písek', () => {
    const { me } = u.G,
      p = volne(u, me.x + R.f(-9, 9), me.z + R.f(-9, 9), 6);
    if (p) me.at(p[0], p[1], 0);
  });

// ═════════ 6 · figuríny ═════════
const figuriny: Modul = {
  vejdi(u) {
    const E = u.E,
      M = E.mosk!,
      L: Unit[] = [],
      T = [...M.zona, M.nam, M.zona[0]] as Obd[];
    for (let i = 0; i < 11; i++) {
      const q = i < 7 ? T[i % T.length] : ([10, 10, E.w - 10, E.h - 24] as Obd),
        p = volne(u, R.f(q[0] + 2, q[2] - 2), R.f(q[1] + 4, q[3] - 1), 3);
      if (!p) continue;
      const f = new Unit('mf:' + i, FIG(i), p[0], p[1], 0, 'npc');
      f.ry = f.tr = Math.random() * 6.28;
      u.G.e.scene.add(f.a.root);
      u.G.units.push(f);
      f.play((['idle', 'talk', 'aim'] as const)[i % 3]);
      f.a.update(0.3 + i * 0.2);
      const zij = f.a.update.bind(f.a);
      // figurína stojí jako přibitá, jen ta první dýchá
      f.a.update = (dt: number) => (i === 0 && u.plati ? zij(dt * 0.7) : undefined);
      if (i === 0) f.play('idle');
      L.push(f);
    }
    u.d.F = L;
    u.d.dal = 7;
  },
  tik(u, dt) {
    const G = u.G,
      me = G.me,
      L = (u.d.F as Unit[]).filter(f => f.st !== 'mrtvy');
    for (const f of L) f.vis = G.sees(f);
    if (!u.plati) return;
    u.d.dal -= dt;
    if (u.d.dal > 0 || !L.length) return;
    const f = R.pick(L),
      uhel = Math.abs(((Math.atan2(f.px - me.px, f.pz - me.pz) - me.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI),
      d = f.dist(me);
    if (d > 40 || (uhel < 1.8 && d < 18)) return void (u.d.dal = 0.4);
    // jednou za noc stojí jedna hned za zády
    const blizko = d < 16 && G.night() > 0.45 && smiLek() && !me.path.length,
      kam = blizko ? 2 : clamp(d - R.f(3, 6), 4, 30),
      a = Math.atan2(f.px - me.px, f.pz - me.pz),
      p = volne(u, me.x + Math.sin(a) * kam, me.z + Math.cos(a) * kam, 1);
    u.d.dal = R.f(5, 10);
    if (!p) return;
    f.at(p[0], p[1], 0);
    f.ry = f.tr = Math.atan2(me.px - f.px, me.pz - f.pz);
    f.place();
    [0, 170, 350].forEach(ms =>
      setTimeout(() => U === u && audio.sfx('step_floor', { vol: 0.14 * (1 - d / 46), rate: 1.4, pan: vtk(u, f.px, f.pz) }), ms)
    );
    if (!blizko) return;
    bylLek();
    audio.srdce(1, 7);
    setTimeout(() => U === u && audio.sfx('breath', { vol: 0.8, rate: 0.6 }), 900);
  },
  zn(u, D) {
    if (!u.plati) return [];
    return (u.d.F as Unit[]).flatMap((f, i) =>
      f.st === 'mrtvy' || !f.vis || D(f.x, f.z) > 4
        ? []
        : [
            zn(
              'mf' + i,
              [f.px, 2.35, f.pz],
              'mask',
              D(f.x, f.z) < 2.4 ? 'l' : 'e',
              'Dýchá?',
              r => void u.G.act([[f.x, f.z]], true, () => void sahl(u, f, i), r)
            )
          ]
    );
  }
};
async function sahl(u: Ul, f: Unit, i: number) {
  const G = u.G;
  if (i) {
    audio.sfx('klepani', { vol: 0.5, rate: 0.8 });
    f.st = 'mrtvy';
    f.a.root.rotation.x = 1.45;
    G.ui.float(f.head, 'Sádra', '#c9b8ff');
    return;
  }
  // co už dala, to podruhé nedá; mluvit se s ní dá pořád
  const slib = !viM(6, 'figuriny'),
    kabat = !bylM('kabat'),
    // kdo je jen ve svetru, nemá co půjčit: ohřeje jí aspoň ruce
    ma = !!S.eq.telo || S.inv.some(s => it(s).slot === 'telo');
  if (!slib && !kabat) return void G.ui.float(f.head, '„Dívá se. Jdi.“', '#c9b8ff', true);
  await oknoM(
    G,
    'figurina',
    'mask',
    '„Nehýbejte se mnou,“ zašeptala figurína. „Hrajeme už třetí měsíc a on se dívá.“',
    [
      ...(slib
        ? [
            {
              cs: 'Slíbit, že to skončí',
              ic: 'hand',
              p: 100,
              ok: { t: 'Mrkla. Dala ti svoji masku, zevnitř ještě teplou.', xp: 40, fce: () => nauc(6, 'figuriny') }
            }
          ]
        : []),
      ...(kabat
        ? [
            {
              cs: ma ? 'Půjčit jí kabát na chvíli' : 'Zahřát jí na chvíli ruce',
              ic: 'heart2',
              p: 100,
              ok: {
                t: ma ? 'Ohřála se a vrátila ti ho i s tím, co nosila v ruce.' : 'Ohřála se a dala ti, co v nich celou dobu nosila.',
                loot: 'satnik',
                n: 2,
                xp: 25,
                fce: () => stalo('kabat')
              }
            }
          ]
        : [])
    ] as Vol[],
    { por: 'l45', name: 'Herečka', f: true }
  );
}
const MOD = [vlak, ticho, led, svetlomet, kapsari, pyl, figuriny];

// ═════════ prapory, světla a lidé pána ═════════
/** Rozsvícená okna věže a záře na špici; svítí jen tomu, kdo maják rozsvítil. */
function rozsvicena(u: Ul) {
  const b = vezVe(u.E)!,
    c = u.c,
    pos: number[] = [],
    col: number[] = [],
    q = (P: number[][], k: THREE.Color) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...P[i]);
        col.push(k.r, k.g, k.b);
      }
    },
    B = ['#ffb65e', '#ffd79a', '#ffc478'].map(x => new THREE.Color(x));
  oknaVeze(c, S.seed).forEach(([x, y, z, w, h, bok], i) => {
    if (hash(i + ':' + c) % 100 > 47) return;
    const X = b.x + x,
      Z = b.z + z,
      e = 0.07,
      k = B[i % 3];
    if (bok)
      q(
        [
          [X + e, y, Z + w / 2],
          [X + e, y, Z - w / 2],
          [X + e, y + h, Z - w / 2],
          [X + e, y + h, Z + w / 2]
        ],
        k
      );
    else
      q(
        [
          [X - w / 2, y, Z + e],
          [X + w / 2, y, Z + e],
          [X + w / 2, y + h, Z + e],
          [X - w / 2, y + h, Z + e]
        ],
        k
      );
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
  u.g.add(m);
  u.d.okna = m;
  const [lx, ly, lz] = lampaVeze(c),
    z = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: zareTex(),
        color: svetloVeze(c),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
  z.position.set(b.x + lx, ly, b.z + lz);
  z.scale.set(26, 26, 1);
  const k = kuzelMajaku(120, svetloVeze(c), 0.5);
  k.position.copy(z.position);
  u.kuzely.push(k);
  const sk = skloMajaku(c, svetloVeze(c));
  sk.position.copy(z.position);
  u.g.add(z, k, sk);
}
/** Lidé pána na náměstí: přátelé zdraví, uražení čekají. */
function lidePana(u: Ul) {
  const G = u.G,
    c = u.c,
    N = u.E.mosk!.nam,
    cx = (N[0] + N[2]) / 2,
    den = dayN();
  if (zlobiSe(c)) {
    for (let i = 0; i < 3; i++) {
      const id = `mz:${c}/${den}/${i}`,
        p = !G.c.dead[id] && !G.units.some(q => q.id === id) && volne(u, cx + (i - 1) * 9, N[1] + 9 + (i % 2) * 8, 6);
      if (p) G.foe(PANI[c].s[i % PANI[c].s.length], id, p, G.units, 0, 'bloudi', 3);
    }
    return;
  }
  if (!drziM(c) && !majM(c)) return;
  for (let i = 0; i < (majM(c) ? 5 : 3); i++) {
    const id = `mp:${c}/${den}/${i}`,
      r = hash(id),
      p = !G.units.some(q => q.id === id) && volne(u, cx + ((r % 26) - 13), N[1] + 5 + ((r >> 6) % 14), 5);
    if (!p) continue;
    const zena = (r >> 3) % 2,
      q = G.npc(
        { id, name: ['Soused', 'Sousedka'][zena], por: 'l' + (((r >> 4) % 55) * 2 + zena), f: !!zena, vek: (r >> 5) % 4 } as any,
        p,
        G.units,
        0
      );
    q.st = 'bloudi';
    q.home = [];
    for (let a = -5; a <= 5; a += 2)
      for (let b = -3; b <= 3; b += 2) if (u.E.lvl.in(p[0] + a, p[1] + b) && u.E.lvl.free(p[0] + a, p[1] + b)) q.home.push([p[0] + a, p[1] + b]);
  }
}
function postav(G: Hra, c: number) {
  const E = G.city,
    b = vezVe(E),
    g = new THREE.Group();
  if (!b || !E.mosk) return;
  const u: Ul = (U = {
    G,
    E,
    c,
    podpis: podpis(c),
    g,
    cast: new Castice(g),
    t: 0,
    d: {},
    plati: !majM(c) && !drziM(c),
    lampy: [],
    prapory: [],
    kuzely: [],
    pruhy: [],
    krok: '',
    pred: [G.me.x, G.me.z],
    bezp: [G.me.x, G.me.z],
    klid: 0,
    mer: 0
  });
  G.e.scene.add(g);
  mos();
  if (majM(c)) rozsvicena(u);
  // prapory visí nad vchodem; poraženému zůstal jeden a potrhaný
  const X = b.x + VEZ_L / 2,
    Z = b.z + VEZ_D,
    P = padlM(c)
      ? [[-7, 15]]
      : [
          [-7.4, 17],
          [7.4, 17],
          ...(drziM(c)
            ? [
                [-11, 14],
                [11, 14]
              ]
            : [])
        ];
  P.forEach(([dx, y], i) => {
    const p = new Prapor(2.7, 8.4, CTVRTI_M[c].barva, CTVRTI_M[c].ic, padlM(c), i * 1.7);
    p.o.position.set(X + dx, y, Z + 0.25);
    if (padlM(c)) p.o.rotation.z = 0.12;
    g.add(p.o);
    u.prapory.push(p);
  });
  if (drziM(c) || majM(c))
    for (const s of [-1, 1]) u.lampy.push({ x: X + s * 8, y: 7.5, z: Z + 3.4, color: svetloVeze(c), int: 26, dist: 15 } as Lamp);
  // vlastní maják obíhá náměstí, cizí přejíždějí přes celou čtvrť
  for (let i = 0; i < 7; i++) {
    if (!majM(i)) continue;
    const sv = i === c,
      o = pruhSvetla(sv ? 130 : 330, sv ? 26 : 34, CTVRTI_M[i].svetlo, 0),
      a = (i * 2.399 + c) % 6.28;
    if (sv) o.position.set(X, 0.2, b.z + VEZ_D / 2);
    else o.position.set(E.w / 2 + Math.cos(a) * 210, 0.22, E.h / 2 + Math.sin(a) * 210);
    g.add(o);
    u.pruhy.push({ o, f: i * 1.9, v: sv ? 0.42 : 0.5, a: sv ? 0.3 : 0.2, a0: sv ? null : Math.atan2(Math.sin(a), -Math.cos(a)) });
  }
  MOD[c].vejdi?.(u);
  lidePana(u);
  G.look2();
  // omdlel a hra se zavřela dřív, než se probral: probere se teď
  if (S.mos?.mdlo === 'ulice')
    proberSe(
      G,
      () => U === u && !G.floor,
      () => usni(u)
    );
}
function zrus() {
  if (!U) return;
  const u = U,
    G = u.G,
    pryc = (q: Unit) => /^m[fk]:/.test(q.id);
  U = null;
  u.cast.konec();
  u.g.removeFromParent();
  u.g.traverse((o: any) => {
    if (!o.isSprite) o.geometry?.dispose();
    o.material?.dispose?.();
  });
  G.e.lamps = G.e.lamps.filter(l => !u.lampy.includes(l));
  for (const q of new Set([...G.units, ...G.street])) if (pryc(q)) q.dispose();
  G.units = G.units.filter(q => !pryc(q));
  G.street = G.floor ? G.street.filter(q => !pryc(q)) : G.units;
  mericUlice(null);
}

export function tikUlice(G: Hra, dt: number) {
  const c = cM();
  if (SPD.sim) return;
  if (c == null || !G.city?.mosk) return zrus();
  if (U && (U.E !== G.city || U.G !== G || U.podpis !== podpis(c))) zrus();
  if (!U) {
    if (G.floor || G.mode === 'boj') return;
    postav(G, c);
  }
  const u = U;
  if (!u) return;
  u.g.visible = !G.floor;
  if (G.floor) return void mericUlice(null);
  const noc = G.night(),
    me = G.me,
    bezi = G.mode === 'volno' && !G.lock;
  for (const l of u.lampy) if (!G.e.lamps.includes(l)) G.e.lamps.push(l);
  u.cast.tik(dt);
  const t = performance.now() / 1000;
  for (const p of u.prapory) p.tik(t, 0.3);
  for (const p of u.pruhy) {
    const m = p.o.material as THREE.MeshBasicMaterial;
    m.opacity = p.a * clamp((noc - 0.2) * 1.6, 0, 1);
    p.o.visible = m.opacity > 0.01;
    // cizí světlo mine čtvrť jednou za pár vteřin, vlastní obíhá pořád
    p.o.rotation.y = p.a0 == null ? -t * p.v : p.a0 + Math.sin(t * p.v * 0.45 + p.f) * 0.95;
  }
  for (const k of u.kuzely) k.rotation.y = -t * 0.42;
  if (u.d.okna) (u.d.okna.material as THREE.MeshBasicMaterial).color.setScalar(0.35 + 0.75 * noc);
  const krok = me.x + ',' + me.z;
  if (krok !== u.krok) {
    u.pred = u.krok ? (u.krok.split(',').map(Number) as P2) : [me.x, me.z];
    u.krok = krok;
  }
  if (!bezi) return;
  u.t += dt;
  if (!bylM('prijezd')) return void prijezd(G, u);
  if (!bylM('c' + c)) {
    stalo('c' + c);
    G.ui.banner(CTVRTI_M[c].cs, CTVRTI_M[c].rad);
  }
  MOD[c].tik?.(u, dt);
}

// ═════════ první příjezd a pohled nahoru ═════════
/** Kamera vyjede od paty věže až na špici. */
async function vzhuru(G: Hra, u: Ul, ms = 5200) {
  const b = vezVe(u.E)!,
    m = Math.min(G.e.w, G.e.h * 1.5),
    [lx, ly, lz] = lampaVeze(u.c),
    t0 = performance.now();
  G.lock = true;
  document.body.classList.add('scena');
  G.scena = { x: b.x + VEZ_L / 2, z: b.z + VEZ_D + 8, ppm: m / 46, y: 2 };
  // po průčelí stoupá s kamerou světlo: teprve v něm je vidět, jak je ta věž veliká
  const sv = [-1, 1].map(
      s => ({ x: b.x + VEZ_L / 2 + s * 9, y: 5, z: b.z + VEZ_D + 11, color: svetloVeze(u.c), int: 0, dist: 44, prio: 60, quiet: true }) as Lamp
    ),
    svit = (y: number, sila: number) =>
      sv.forEach((l, i) => {
        l.y = y + 3;
        l.int = sila;
        // nahoře se věž zužuje, světlo se k ní přitáhne
        l.z = b.z + VEZ_D + lerp(11, 1, clamp(y / 80, 0, 1));
        l.x = b.x + VEZ_L / 2 + (i ? 1 : -1) * lerp(9, 7, clamp(y / 80, 0, 1));
      });
  u.lampy.push(...sv);
  await new Promise(r => setTimeout(r, 900));
  await new Promise<void>(hotovo => {
    const f = () => {
      const k = clamp((performance.now() - t0 - 900) / ms, 0, 1),
        q = k * k * (3 - 2 * k);
      if (G.scena) {
        G.scena.x = lerp(b.x + VEZ_L / 2, b.x + lx, q);
        G.scena.z = lerp(b.z + VEZ_D + 8, b.z + lz, q);
        G.scena.y = lerp(2, ly - 4, q);
        G.scena.ppm = m / lerp(46, 62, q);
        svit(G.scena.y, 170 * clamp(k * 5, 0, 1));
      }
      if (k < 1 && U === u) requestAnimationFrame(f);
      else hotovo();
    };
    f();
  });
  await new Promise(r => setTimeout(r, 1300));
  // další záběr už je obzor nebo zase ulice: tam světlo nepatří
  setTimeout(() => {
    u.lampy = u.lampy.filter(l => !sv.includes(l));
    G.e.lamps = G.e.lamps.filter(l => !sv.includes(l));
  }, 700);
}
function konecSceny(G: Hra) {
  G.scena = null;
  G.lock = false;
  document.body.classList.remove('scena');
}
async function prijezd(G: Hra, u: Ul) {
  stalo('prijezd');
  audio.sfx('gong', { vol: 0.35, rate: 0.6 });
  G.ui.banner(
    'Moskva',
    VETY.prijezd[0].replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (S.zena ? b : a))
  );
  await vzhuru(G, u);
  if (U === u && !G.floor) await panorama(G.ui as any, { t: kolikMaj() ? VETY.majak : VETY.prijezd[1] });
  konecSceny(G);
  G.save();
}
async function rozhled(G: Hra, u: Ul) {
  if (G.lock) return;
  await vzhuru(G, u, 3800);
  await panorama(G.ui as any, { t: kolikMaj() === 7 ? VETY.sedm : kolikMaj() ? `Svítí ${kolikMaj()} ze sedmi.` : VETY.prijezd[1] });
  konecSceny(G);
}
export function znackyUlice(G: Hra, L: Mk[]): Mk[] {
  const u = U;
  if (!u || G.floor) return L;
  const b = vezVe(u.E)!,
    me = G.me,
    D = (x: number, z: number) => Math.hypot(x - me.x, z - me.z),
    e = L.find(m => m.k === `e${b.id}/0`);
  if (e) {
    e.ic = CTVRTI_M[u.c].ic;
    e.c = 'd p l';
    e.l = CTVRTI_M[u.c].vez;
  }
  const N = u.E.mosk!.nam,
    x = (N[0] + N[2]) / 2 + 3,
    z = N[1] + 11,
    o = L.filter(m => !/^um[fkp]:/.test(m.k));
  if (D(x, z) < 16)
    o.push(
      zn(
        'mvzhuru',
        [x + 0.5, 1.7, z + 0.5],
        'eye',
        D(x, z) < 8 ? 'l' : '',
        'Podívat se nahoru',
        r => void G.act([volne(u, x, z) || [Math.floor(x), Math.floor(z)]], false, () => void rozhled(G, u), r)
      )
    );
  o.push(...(MOD[u.c].zn?.(u, D) || []));
  return o;
}
