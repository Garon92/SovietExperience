// Dvůr s krajovými věcmi: pláty kolem strojů, tulské hlavně, kontejnery na skladech a sonda, která opravdu vzlétne.
import * as THREE from 'three';
import type { Mach } from '../core/state';
import type { Yard } from '../game/yard';
import type { Lamp } from '../render/engine';
import { dayN } from '../core/state';
import { GB } from '../render/geo';
import { STROJE, CASTI, StrojKind } from './stroje';
import { kresliHlaven, kresliHlavenVeze, kresliKontejnery, kresliPlat, kresliSondu, kresliTeplovod, RAMPA_OSA, TEPLOVOD_Y } from './stroje4';
const UP = new THREE.Vector3(0, 1, 0),
  M4 = new THREE.Matrix4(),
  T4 = new THREE.Matrix4(),
  QQ = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  P3 = new THREE.Vector3(),
  S1 = new THREE.Vector3(1, 1, 1),
  XO = new THREE.Vector3(1, 0, 0);
const geos = new Map<string, THREE.BufferGeometry>();
const tvar = (k: string, f: (g: GB) => void) => {
  let g = geos.get(k);
  if (!g) {
    const b = new GB(11);
    f(b);
    geos.set(k, (g = b.build()));
  }
  return g;
};
/** Sonda opřená o kolejnici, pro obrázek do nabídky. */
export const vyrobSondu = () => {
  let g = geos.get('sondaR');
  if (!g)
    geos.set(
      'sondaR',
      (g = tvar('sonda', kresliSondu)
        .clone()
        .applyMatrix4(new THREE.Matrix4().makeRotationX(RAMPA_OSA.rx).setPosition(...RAMPA_OSA.p)))
    );
  return g;
};
/** Co dvůr od pohledu potřebuje: kam přidávat, čím kreslit, kam míří hlaveň a kudy pustit kouř. */
export interface Hostitel {
  root: THREE.Object3D;
  mat: THREE.Material;
  y: Yard;
  /** směr hlavně kulometu ve světě */ aim: Map<number, number>;
  kour(x: number, y: number, z: number, s: number, tma: number): void;
  svetla(L: Lamp[]): void;
}
/** Letící sonda. */
interface Let {
  o: THREE.Object3D;
  x: number;
  z: number;
  t: number;
  /** kolik chomáčů kouře ještě dluží */ n: number;
  ry: number;
  l: Lamp;
}
export class DvorKraje {
  private ims = new Map<string, THREE.InstancedMesh>();
  private hlavne: Mach[] = [];
  private lety: Let[] = [];
  /** teplovody: roura, klíč její cesty a kde syčí */ private topne = new Map<
    number,
    { k: string; o: THREE.Mesh; spoje: [number, number][]; t: number }
  >();
  constructor(private h: Hostitel) {}
  private sada(k: string, g: () => THREE.BufferGeometry, n: number) {
    let m = this.ims.get(k);
    if (!m || m.instanceMatrix.count < n) {
      m?.removeFromParent();
      m?.dispose();
      m = new THREE.InstancedMesh(g(), this.h.mat, Math.max(4, Math.ceil(n * 1.5)));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      this.h.root.add(m);
      this.ims.set(k, m);
    }
    m.count = n;
    m.visible = n > 0;
    return m;
  }
  private kde(m: Mach, y = 0) {
    const [x, z] = this.h.y.mid(m);
    return M4.compose(P3.set(x, y, z), QQ.setFromAxisAngle(UP, (-m.r * Math.PI) / 2), S1);
  }
  /** Kudy z teplárny do domů: nejvýš tři nejbližší zdi, vždycky rovně nebo s jedním rohem a ne skrz cizí dům. */
  private cestyTepla(m: Mach): [number, number][][] {
    const [cx, cz] = this.h.y.mid(m),
      R = this.h.y.E.blds.filter(b => !b.sv).map(b => ({ x0: b.x, z0: b.z, x1: b.x + (b.dir ? b.D : b.L), z1: b.z + (b.dir ? b.L : b.D) })),
      v = (a: number, b: number, c: number) => Math.min(c, Math.max(b, a)),
      skrz = (q: (typeof R)[0], a: [number, number], b: [number, number]) =>
        R.some(
          p =>
            p !== q &&
            Math.min(a[0], b[0]) < p.x1 + 0.4 &&
            Math.max(a[0], b[0]) > p.x0 - 0.4 &&
            Math.min(a[1], b[1]) < p.z1 + 0.4 &&
            Math.max(a[1], b[1]) > p.z0 - 0.4
        );
    return R.map(q => {
      const x = v(cx, q.x0 + 1.2, q.x1 - 1.2),
        z = v(cz, q.z0 + 1.2, q.z1 - 1.2),
        // kde se zeď dívá na teplárnu
        svisle = cx > q.x0 && cx < q.x1,
        vodor = cz > q.z0 && cz < q.z1,
        kz: [number, number] = [x, cz < q.z0 ? q.z0 - 0.35 : q.z1 + 0.35],
        kx: [number, number] = [cx < q.x0 ? q.x0 - 0.35 : q.x1 + 0.35, z],
        L: [number, number][] = svisle
          ? [[cx, cz], [cx, kz[1]]]
          : vodor
            ? [[cx, cz], [kx[0], cz]]
            : [[cx, cz], [kz[0], cz], kz]; // prettier-ignore
      return { L, d: L.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - L[i][0], p[1] - L[i][1]), 0), q };
    })
      .filter(o => o.d > 3 && o.d < 42 && !o.L.slice(1).some((p, i) => skrz(o.q, o.L[i], p)))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map(o => o.L);
  }
  /** Teplovody se překreslí, jen když se cesta nebo stroje pod ní pohnou. */
  private teplo() {
    const Y = this.h.y,
      ma = new Set<number>();
    for (const m of Y.y.m) {
      if (m.k !== 'teplarna' || m.hp <= 0) continue;
      ma.add(m.id);
      const [w, d] = Y.size(m.k, m.r),
        [cx, cz] = Y.mid(m),
        C = this.cestyTepla(m).map(L => {
          // začíná až na kraji teplárny
          const [a, b] = L,
            dx = Math.sign(Math.round(b[0] - a[0])),
            dz = Math.sign(Math.round(b[1] - a[1]));
          return [[cx + (dx * w) / 2, cz + (dz * d) / 2] as [number, number], ...L.slice(1)];
        }),
        S: [number, number, boolean][] = [],
        spoje: [number, number][] = [];
      for (const L of C)
        for (let i = 0; i + 1 < L.length; i++) {
          const [a, b] = [L[i], L[i + 1]],
            D = Math.hypot(b[0] - a[0], b[1] - a[1]),
            naX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
          for (let t = 2.2; t < D - 0.6; t += 3) {
            const x = Math.floor(a[0] + ((b[0] - a[0]) * t) / D) + 0.5,
              z = Math.floor(a[1] + ((b[1] - a[1]) * t) / D) + 0.5;
            // sloupek jen tam, kde nic nestojí a nevede pás
            if (!Y.zabrano(Math.floor(x), Math.floor(z))) S.push([naX ? x : a[0], naX ? a[1] : z, naX]);
          }
          spoje.push(i ? a : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
        }
      const k = JSON.stringify([C, S]),
        q = this.topne.get(m.id);
      if (q?.k === k) continue;
      q?.o.removeFromParent();
      q?.o.geometry.dispose();
      if (!C.length) {
        this.topne.delete(m.id);
        continue;
      }
      const g = new GB(m.id);
      C.forEach((L, i) => kresliTeplovod(g, L, i ? [] : S));
      const o = new THREE.Mesh(g.build(), this.h.mat);
      o.castShadow = o.receiveShadow = true;
      this.h.root.add(o);
      this.topne.set(m.id, { k, o, spoje, t: 1 });
    }
    for (const [id, q] of this.topne)
      if (!ma.has(id)) {
        q.o.removeFromParent();
        q.o.geometry.dispose();
        this.topne.delete(id);
      }
  }
  /** Přestavěné stroje a sondy na rampách. Volá se, když se dvůr změní. */
  sync() {
    this.teplo();
    const G = new Map<string, [() => THREE.BufferGeometry, Mach[]]>(),
      dej = (k: string, f: (g: GB) => void, m: Mach) => (G.get(k) || G.set(k, [() => tvar(k, f), []]).get(k)!)[1].push(m);
    this.hlavne = [];
    for (const m of this.h.y.y.m) {
      if (m.k === 'rampa' && m.hp > 0 && m.den !== dayN()) dej('sonda', kresliSondu, m);
      if (!m.pr || m.hp <= 0) continue;
      const d = STROJE[m.k as StrojKind];
      if (!d) continue;
      if (m.pr.pl) dej(`pl${d.w}x${d.d}`, g => kresliPlat(g, d.w, d.d), m);
      if (m.pr.ko) dej(`ko${Math.min(2, m.pr.ko)}|${m.id % 4}`, g => kresliKontejnery(g, Math.min(2, m.pr!.ko!), m.id % 4), m);
      if (m.pr.hl) {
        if (m.k === 'kulomet') this.hlavne.push(m);
        else dej('hv', kresliHlavenVeze, m);
      }
    }
    for (const [k, m] of this.ims) if (!G.has(k) && k !== 'hl') ((m.count = 0), (m.visible = false));
    for (const [k, [g, L]] of G) {
      const im = this.sada(k, g, L.length);
      L.forEach((m, i) => {
        const A = this.kde(m);
        if (k === 'sonda') A.multiply(T4.compose(P3.set(...RAMPA_OSA.p), Q2.setFromAxisAngle(XO, RAMPA_OSA.rx), S1));
        im.setMatrixAt(i, A);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  }
  /** Sonda odlétá z rampy uprostřed na x, z. */
  start(x: number, z: number, r = 0) {
    const o = new THREE.Mesh(
        tvar('sonda', g => kresliSondu(g)),
        this.h.mat
      ),
      l: Lamp = { x, y: 1, z, color: 0xffa04a, int: 90, dist: 26, flicker: 0.4, prio: 9 };
    this.h.root.add(o);
    this.lety.push({ o, x, z, t: 0, n: 0, ry: (-r * Math.PI) / 2, l });
    this.h.svetla([l]);
    this.sync();
  }
  tick(dt: number) {
    // hlavně se točí s kulometem
    if (this.hlavne.length || this.ims.get('hl')?.visible) {
      const c = CASTI.kulomet!,
        im = this.sada('hl', () => tvar('hl', kresliHlaven), this.hlavne.length);
      this.hlavne.forEach((m, i) => {
        const w = this.h.aim.get(m.id) ?? (-m.r * Math.PI) / 2;
        im.setMatrixAt(i, this.kde(m).multiply(T4.compose(P3.set(c.x, c.y, c.z), Q2.setFromAxisAngle(UP, w + (m.r * Math.PI) / 2), S1)));
      });
      im.instanceMatrix.needsUpdate = true;
    }
    // ve spojích teplovodu ucházi pára, dokud se topí
    for (const [id, q] of this.topne) {
      if ((q.t -= dt) > 0) continue;
      q.t = 0.5 + Math.random() * 0.9;
      const m = this.h.y.y.m.find(m => m.id === id);
      if (!m || this.h.y.rt.get(m)?.st !== 'jede') continue;
      const [x, z] = q.spoje[Math.floor(Math.random() * q.spoje.length)];
      this.h.kour(x, TEPLOVOD_Y + 0.15, z, 0.34, 0.02);
    }
    if (!this.lety.length) return;
    for (const q of this.lety) {
      q.t += dt;
      // chvíli hoří na místě, pak se odlepí a zrychluje; nahoře ji vítr trochu nakloní
      const [ox, oy, oz] = RAMPA_OSA.p,
        t = Math.max(0, q.t - 1.1),
        y = oy + 1.1 * t * t * (1 + t * 0.35),
        n = RAMPA_OSA.rx * Math.max(0, 1 - t * 0.3);
      q.o.position.set(q.x + ox * Math.cos(q.ry) + oz * Math.sin(q.ry) + t * t * 0.05, y, q.z - ox * Math.sin(q.ry) + oz * Math.cos(q.ry));
      q.o.rotation.set(n, q.ry, -t * 0.02);
      q.l.x = q.o.position.x;
      q.l.y = Math.max(0.6, y);
      q.l.z = q.o.position.z;
      q.l.int = 90 * Math.max(0, 1 - t / 6);
      // u země se kouř rozlévá do kruhu přes celou rampu, za sondou zůstává sloup
      for (q.n += y < 60 ? dt * (q.t < 2.2 ? 75 : 34) : 0; q.n >= 1; q.n--) {
        const zem = !t || (q.t < 2.2 && Math.random() < 0.55),
          a = Math.random() * 6.283,
          d = zem ? Math.sqrt(Math.random()) * (0.5 + q.t * 1.5) : Math.random() * 0.15;
        this.h.kour(
          (zem ? q.x : q.o.position.x) + Math.cos(a) * d,
          zem ? 0.45 + Math.random() * 0.5 : Math.max(0.6, y - 0.3 - Math.random() * 1.6),
          (zem ? q.z : q.o.position.z) + Math.sin(a) * d,
          zem ? 0.9 + Math.random() * 0.5 : 0.5,
          0.7 + Math.random() * 0.35
        );
      }
    }
    const pryc = this.lety.filter(q => q.t > 8);
    if (!pryc.length) return;
    for (const q of pryc) q.o.removeFromParent();
    this.lety = this.lety.filter(q => q.t <= 8);
    this.h.svetla([]);
  }
  /** Světla letících sond: pohled je přidá k lampám dvora. */
  get lampy() {
    return this.lety.map(q => q.l);
  }
  dispose() {
    for (const m of this.ims.values()) m.dispose();
    for (const q of this.lety) q.o.removeFromParent();
    for (const q of this.topne.values()) q.o.geometry.dispose();
  }
}
