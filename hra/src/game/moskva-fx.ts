// Moskva: částice, prapory a pruhy světla. Nic o ději, jen kresba.
import * as THREE from 'three';
import { SPD } from './units';
import { lerp } from '../core/rng';
import { kourTex, zareTex } from '../world/moskva-vyhled';
import { IC } from '../ui/icons.gen';

interface Cast1 {
  o: THREE.Sprite;
  t: number;
  d: number;
  v: [number, number, number];
  s: [number, number];
  a: number;
}
/** Pár desítek obláčků v zásobě: pára, sníh ve větru, pyl, jiskry. */
export class Castice {
  private L: Cast1[] = [];
  constructor(private g: THREE.Group) {}
  dej(
    x: number,
    y: number,
    z: number,
    o: { v?: [number, number, number]; d?: number; s?: [number, number]; a?: number; c?: number; svit?: boolean } = {}
  ) {
    if (SPD.sim || this.L.length > 130) return;
    const m = new THREE.SpriteMaterial({
        map: o.svit ? zareTex() : kourTex(),
        color: o.c ?? 0xdfe6ea,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: o.svit ? THREE.AdditiveBlending : THREE.NormalBlending
      }),
      q = new THREE.Sprite(m);
    q.position.set(x, y, z);
    m.rotation = Math.random() * 6;
    this.g.add(q);
    this.L.push({ o: q, t: 0, d: o.d ?? 1.4, v: o.v || [0, 1.2, 0], s: o.s || [0.5, 1.6], a: o.a ?? 0.5 });
  }
  tik(dt: number) {
    this.L = this.L.filter(q => {
      q.t += dt;
      const k = q.t / q.d;
      if (k >= 1) {
        q.o.removeFromParent();
        q.o.material.dispose();
        return false;
      }
      q.o.position.x += q.v[0] * dt;
      q.o.position.y += q.v[1] * dt;
      q.o.position.z += q.v[2] * dt;
      const s = lerp(q.s[0], q.s[1], k);
      q.o.scale.set(s, s, 1);
      q.o.material.opacity = q.a * Math.sin(Math.PI * Math.min(1, k * 1.25 + 0.06));
      return true;
    });
  }
  konec() {
    for (const q of this.L) {
      q.o.removeFromParent();
      q.o.material.dispose();
    }
    this.L = [];
  }
}

/** Dlouhý pruh světla po zemi, který se směrem od věže rozšiřuje a slábne. Počátek je u věže, míří na +X. */
export function pruhSvetla(delka: number, sirka: number, barva: string, sila: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const x = c.getContext('2d')!,
    d = x.createImageData(256, 64);
  for (let i = 0; i < 256; i++)
    for (let j = 0; j < 64; j++) {
      const u = i / 255,
        v = Math.abs(j / 31.5 - 1),
        s = 0.16 + 0.84 * u,
        a = v > s ? 0 : Math.pow(1 - v / s, 1.4) * Math.min(1, u * 9) * Math.pow(1 - u, 0.8);
      const q = (j * 256 + i) * 4;
      d.data[q] = d.data[q + 1] = d.data[q + 2] = Math.round(255 * a);
      d.data[q + 3] = 255;
    }
  x.putImageData(d, 0, 0);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(delka, sirka).rotateX(-Math.PI / 2).translate(delka / 2, 0, 0),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      color: barva,
      transparent: true,
      opacity: sila,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  m.renderOrder = 4;
  return m;
}
/** Prapor pána věže: látka v jeho barvě a jeho znak. Potrhaný = už nevládne. */
export class Prapor {
  o: THREE.Mesh;
  private x0: Float32Array;
  constructor(
    private w: number,
    private h: number,
    barva: string,
    ikona: string,
    private potrhany: boolean,
    private f: number
  ) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 384;
    const x = c.getContext('2d')!,
      g = x.createLinearGradient(0, 0, 128, 0);
    x.fillStyle = barva;
    x.fillRect(0, 0, 128, 384);
    for (const [k, a] of [
      [0, 0.34],
      [0.3, 0],
      [0.52, 0.26],
      [0.75, 0.02],
      [1, 0.38]
    ])
      g.addColorStop(k, `rgba(0,0,0,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 384);
    x.strokeStyle = '#e8d9b0';
    x.lineWidth = 5;
    x.strokeRect(9, 9, 110, 366);
    const d = [...(IC[ikona] || '').matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
    x.save();
    x.translate(20, 120);
    x.scale(88 / 512, 88 / 512);
    x.fillStyle = '#efe2bd';
    for (const q of d) x.fill(new Path2D(q));
    x.restore();
    // spodek do dvou cípů; potrhaný má díry a chybí mu kus
    x.globalCompositeOperation = 'destination-out';
    x.beginPath();
    x.moveTo(0, 384);
    x.lineTo(64, potrhany ? 250 : 336);
    x.lineTo(128, potrhany ? 330 : 384);
    x.fill();
    if (potrhany)
      for (const [a, b, r] of [
        [30, 90, 13],
        [92, 150, 20],
        [40, 230, 24],
        [100, 270, 16]
      ]) {
        x.beginPath();
        x.ellipse(a, b, r, r * 1.7, 0.4, 0, 7);
        x.fill();
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(w, h, 5, 9).translate(0, -h / 2, 0);
    this.x0 = Float32Array.from(geo.attributes.position.array);
    this.o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.4 }));
    this.o.castShadow = true;
  }
  tik(t: number, vitr: number) {
    const P = this.o.geometry.attributes.position as THREE.BufferAttribute,
      a = 0.12 + vitr * 0.5;
    for (let i = 0; i < P.count; i++) {
      const y = -this.x0[i * 3 + 1] / this.h,
        x = this.x0[i * 3] / this.w;
      P.setZ(i, 0.12 + (Math.sin(t * 2.1 + y * 4.2 + x * 2 + this.f) * 0.5 + 0.5) * a * y * (this.potrhany ? 1.7 : 1));
    }
    P.needsUpdate = true;
  }
}
/** Kolo světla na zemi. */
export function kolo(r: number, barva: string | number, sila: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: zareTex(),
      color: barva,
      transparent: true,
      opacity: sila,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  m.renderOrder = 4;
  return m;
}
