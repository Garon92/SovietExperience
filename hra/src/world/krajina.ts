// Krajina podél trati a silnice pro pohledy z očí: pás země, stromy podle kraje a ročního období, sloupy s dráty a vesnice v dálce.
// Cesta vede po ose X v z = 0; kreslí se jen to, co je z ní vidět.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { clamp, hash, rng } from '../core/rng';
import type { Rng } from '../core/rng';
import { DRUHY, sum2 } from './obzor';
import { STAV } from './stavebnice';
import type { Obzor } from './stavebnice';
import { SEZ } from './sezona';
import { addProp } from './props';
import type { PropKind } from './props';
import { nos } from './dominanty';
import { q4 } from './props-street';
import { hladce, kus, li, TAU, V3, zareTex } from './pohled-ramy';

export interface KrajinaO {
  kraj: string;
  seed: number;
  /** odkud kam podél cesty */ x0: number;
  x1: number;
  /** co je vidět: jen strana +Z, nebo obě */ obe?: boolean;
  /** jak hluboko do krajiny */ hloubka?: number;
  cesta: 'kolej' | 'silnice';
  /** jak vysoko nad okolím cesta vede */ nasep?: number;
  /** jede se po zamrzlé řece: jak daleko od cesty je protější břeh */ reka?: number;
  /** kde má být rovno a holo (0–1): nástupiště, vesnice */ volno?: (x: number, z: number) => number;
  /** kolik metrů země je i na straně kamery (z < 0): zvlněná a jemnější, ať je na ní vidět rychlost */ pred?: number;
  /** 1 = kamera se dívá z kladné strany Z, jako když je hráč ve vlaku */ kamera?: 1;
  /** kde jen nerostou stromy, ať je kudy vidět */ holo?: (x: number, z: number) => boolean;
  /** hustota porostu */ hust?: number;
  /** kvalita obrazu */ q?: number;
  /** kus delšího pásu, který se posouvá: terén na sebe navazuje podle seed, stromy má každý kus svoje */ kus?: number;
  /** předlohy stromů, ať se pro každý kus nevyrábějí znovu */ predloha?: Map<string, THREE.BufferGeometry>;
}
export interface Krajina {
  g: THREE.Group;
  Y: (x: number, z: number) => number;
  /** výška povrchu, jak je opravdu nakreslený: síť má daleko od cesty řídké řady a mezi nimi je rovina */ povrch: (x: number, z: number) => number;
  typ: Obzor;
}
/** Řádky sítě: u cesty hustě, k obzoru řídce. */
const RADY = [1.9, 2.6, 3.4, 4.6, 6, 8, 10.5, 14, 18, 23, 29, 36, 44, 54, 66, 80, 97, 117, 140, 168, 200, 238, 282, 332, 390];
const lin = (c: string) => new THREE.Color(c);
/** Vzdálený strom: z dálky stačí obrys. */
function obrys(d: string): THREE.BufferGeometry {
  const g = new GB(5),
    r = rng(hash(d));
  if (d === 'smrk' || d === 'smrcek' || d === 'cypris') {
    const h = d === 'smrk' ? 9.4 : d === 'cypris' ? 8.6 : 3.3,
      s = d === 'cypris' ? 0.55 : 1;
    for (const [k, c] of ['#22332a', '#2a3d30', '#33483a', '#3d5342'].entries())
      g.at(0, h * (0.08 + 0.21 * k), 0, g => g.cyl(0.02, h * (0.185 - 0.037 * k) * s, h * (0.36 - 0.02 * k), c, { seg: 6, j: 0.14 }), k);
  } else if (d === 'borovice') {
    g.cyl(0.07, 0.16, 6.6, '#6d4a30', { seg: 5 });
    for (let i = 0; i < 6; i++)
      g.at(r.f(-0.9, 0.9), 5.4 + i * 0.55, r.f(-0.9, 0.9), g =>
        g.s(1.5, 0.62, 1.4).sph(0.95 - i * 0.07, i % 2 ? '#31473a' : '#3b5342', { seg: 6, j: 0.16 })
      );
  } else {
    // holý nebo olistěný listnáč
    const h = d === 'topol' ? 10 : 7.6,
      c = d === 'briza' ? '#b9b5a8' : '#5a4e40';
    g.cyl(0.03, 0.13, h, c, { seg: 5 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        y = h * (0.3 + i * 0.066),
        l = (d === 'topol' ? 0.6 : 1.5) * (1.1 - i * 0.07);
      g.tube(
        [
          [0, y, 0],
          [Math.cos(a) * l, y + h * 0.15, Math.sin(a) * l]
        ],
        0.03,
        '#4d443a',
        { seg: 3 }
      );
    }
    if (SEZ.list > 0.15)
      for (let i = 0; i < 7; i++)
        g.at(r.f(-0.8, 0.8), h * (0.42 + i * 0.075), r.f(-0.8, 0.8), g =>
          g.s(1.2, 1, 1.2).sph((d === 'topol' ? 0.8 : 1.35) * (0.6 + 0.4 * SEZ.list), SEZ.barvy[i % SEZ.barvy.length], { seg: 6, j: 0.2 })
        );
  }
  return g.build();
}
/** Co kde roste: druh, díl z celku, odkud jak daleko od cesty, a jak moc drží v hájcích. */
const POROST: Record<Obzor, [druh: string, dil: number, od: number, haj: number][]> = {
  tajga: [['smrk', 1, 20, 0.3], ['smrcek', 0.25, 11, 0.4], ['briza', 0.16, 16, 0.5]], // prettier-ignore
  brizy: [['briza', 0.8, 14, 0.36], ['smrk', 0.34, 40, 0.5], ['smrcek', 0.12, 12, 0.5]], // prettier-ignore
  les: [['borovice', 0.72, 18, 0.34], ['briza', 0.3, 15, 0.4], ['smrk', 0.3, 40, 0.5]], // prettier-ignore
  step: [['topol', 0.13, 34, 0.62], ['saxaul', 0.07, 14, 0.5]], // prettier-ignore
  pole: [['topol', 0.32, 24, 0.6], ['briza', 0.1, 60, 0.6]], // prettier-ignore
  poust: [['saxaul', 0.3, 10, 0.46]],
  hory: [['smrk', 0.62, 24, 0.42], ['smrcek', 0.25, 12, 0.4]], // prettier-ignore
  tundra: [['smrcek', 0.34, 14, 0.5], ['smrk', 0.1, 70, 0.6]], // prettier-ignore
  bazina: [['pahyl', 0.3, 13, 0.4], ['smrcek', 0.24, 16, 0.44], ['smrk', 0.2, 80, 0.5]], // prettier-ignore
  mesto: [['briza', 0.5, 18, 0.5], ['topol', 0.2, 22, 0.55]] // prettier-ignore
};
const DROBNE: Partial<Record<Obzor, [string, number][]>> = {
  step: [['trava', 1]],
  pole: [['trava', 0.5], ['balik', 0.05]], // prettier-ignore
  poust: [['trava', 0.35], ['kamen', 0.07]], // prettier-ignore
  tundra: [['trava', 0.5], ['kamen', 0.12]], // prettier-ignore
  bazina: [['rakosi', 0.6], ['trava', 0.5]], // prettier-ignore
  hory: [['kamen', 0.2], ['trava', 0.3]] // prettier-ignore
};

/** Žebra, která na pláni navál vítr, napříč trati: shora je podle nich vidět, jak rychle zem ubíhá. Bez sněhu jsou to pruhy hlíny a trávy. */
const ZEBRA = `{ vec2 q=vec2(vWp.x*.42+vWp.z*.91,vWp.x*.91-vWp.z*.42);
  float v1=texture2D(uNoise,vec2(q.x*.0065,q.y*.031)).r, v2=texture2D(uNoise,vec2(q.x*.021+.3,q.y*.093)).r, z1=smoothstep(.38,.64,v1*.62+v2*.38), dal=smoothstep(1.7,3.2,abs(vWp.z));
  diffuseColor.rgb*=mix(vec3(1.),mix(mix(vec3(.80,.77,.70),vec3(1.06,1.04,.98),z1),mix(vec3(.62,.73,.88),vec3(1.07),z1),ksn),dal);
  gH+=dal*z1*.42*(.35+.65*ksn); }`;
export function krajina(o: KrajinaO): Krajina {
  const g = krajinaG(o);
  for (;;) {
    const q = g.next();
    if (q.done) return q.value;
  }
}
/** Totéž po částech: za jízdy se další kus staví během několika snímků, aby vlak necukl. */
export function* krajinaG(o: KrajinaO): Generator<void, Krajina> {
  const G = new THREE.Group(),
    K = STAV[o.kraj] || STAV.stred,
    typ = K.obzor[0] === 'mesto' ? (K.obzor[1] ?? 'brizy') : K.obzor[0],
    r = rng(o.kus == null ? o.seed ^ 0x4b1d : hash(o.seed + 'kus' + o.kus)),
    n = sum2(o.seed),
    nasep = o.nasep ?? 0.9,
    HL = o.hloubka ?? 390,
    volno = o.volno ?? (() => 0),
    kam = o.kamera ?? -1,
    q = o.q ?? 2;
  const kopce = (x: number, z: number, d: number): number => {
    switch (typ) {
      case 'hory': {
        const h = Math.pow(1 - Math.abs(n(x * 0.0065 + 7, z * 0.0065) * 2 - 1), 1.5);
        return n(x * 0.013, z * 0.013) * 7 - 2 + clamp((d - 135) / 200, 0, 1.25) ** 1.25 * 50 * (0.3 + 0.85 * h);
      }
      case 'poust': {
        const v = Math.abs(Math.sin(x * 0.018 + z * 0.034 + n(x * 0.01, z * 0.012) * 5));
        return Math.pow(1 - v, 1.5) * 8 + n(x * 0.02, z * 0.02) * 4 - 1;
      }
      case 'step':
        return n(x * 0.0075, z * 0.0075) * 11 - 4;
      case 'pole':
        return n(x * 0.008, z * 0.008) * 6 - 2;
      case 'bazina':
        return n(x * 0.02, z * 0.02) * 1.4 - 0.6;
      case 'tundra':
        return n(x * 0.012, z * 0.012) * 7 + n(x * 0.05, z * 0.05) * 1.2 - 3;
      default:
        return n(x * 0.0105, z * 0.0105) * 13 - 4;
    }
  };
  const Y = (x: number, z: number) => {
    const d = Math.abs(z),
      u = hladce(13, 56, d) * (1 - volno(x, z));
    if (o.reka) {
      // koryto: pod ledem dno, na druhé straně břeh a za ním teprve kraj; na straně kamery je led až k ní
      const b = !o.obe && z * kam > 0 ? 0 : hladce(o.reka - 1.5 + 2.5 * n(x * 0.04, 3), o.reka + 5, d);
      return -0.7 + b * (2 + 1.1 * n(x * 0.05, z * 0.09)) + b * kopce(x, z, d) * u;
    }
    // závěje u cesty a příkop podél ní
    const val =
      o.cesta === 'silnice' ? (0.2 + 0.55 * SEZ.snih) * (0.65 + 0.7 * n(x * 0.13, z * 0.4 + 9)) * hladce(3.4, 4.5, d) * (1 - hladce(4.7, 6.6, d)) : 0;
    // na straně kamery leží hřbítky navátého sněhu, v létě jen drobné vlny
    const vlny =
      o.pred && z * kam > 2.6
        ? (0.1 + 0.42 * SEZ.snih) * Math.pow(1 - Math.abs(n(x * 0.11 + z * 0.08 + 31, z * 0.34) * 2 - 1), 2.2) * hladce(2.8, 5.4, d)
        : 0;
    return (
      vlny -
      nasep * hladce(o.cesta === 'silnice' ? 4.6 : 2.3, o.cesta === 'silnice' ? 8 : 4.6, d) +
      val +
      kopce(x, z, d) * u +
      (n(x * 0.09, z * 0.09) - 0.5) * 0.5 * hladce(6, 16, d)
    );
  };
  const zem = [lin(K.zem[0]), lin(K.zem[1]), lin(K.zem[2]), lin(K.zem[3])],
    trava = (t: number) =>
      zem[0]
        .clone()
        .lerp(zem[3], SEZ.rost === 2 ? 0.8 : SEZ.rost === 1 ? 0.45 : 0)
        .lerp(zem[1], t),
    skala = lin(o.kraj === 'kavkaz' ? '#776a5c' : o.kraj === 'asie' ? '#94806a' : '#66645f'),
    pisek = lin('#a98a58'),
    orba = lin('#3a2d20'),
    strniste = lin('#8a7440'),
    podklad = lin(o.cesta === 'kolej' ? '#5c564c' : '#4b463d');
  const barva = (x: number, y: number, z: number, sklon: number) => {
    const d = Math.abs(z);
    let c = trava(n(x * 0.05, z * 0.05));
    if (typ === 'poust') c = pisek.clone().multiplyScalar(0.8 + 0.4 * n(x * 0.05, z * 0.09));
    if (typ === 'hory') c.lerp(skala, Math.max(clamp((sklon - 0.5) * 1.7, 0, 1), clamp((y - 26) / 20, 0, 1)));
    if (typ === 'pole' && d > 16) {
      const k = Math.floor(x / 74) + Math.floor(z / 58);
      if (k % 3 === 0) c = orba.clone().lerp(zem[2], (Math.sin((k % 2 ? x : z) * 0.9) + 1) / 2);
      else if (k % 3 === 1) c = strniste.clone().lerp(zem[1], 0.3);
    }
    return c.lerp(podklad, 1 - hladce(o.cesta === 'silnice' ? 3 : 2.2, 4.2, d));
  };
  const zeme = (Z: number[], krok: number) => {
    const nx = Math.ceil((o.x1 - o.x0) / krok),
      P: number[] = [],
      N: number[] = [],
      C: number[] = [],
      I: number[] = [];
    for (const z of Z)
      for (let i = 0; i <= nx; i++) {
        const x = o.x0 + i * krok,
          y = Y(x, z),
          e = Math.max(0.4, Math.abs(z) * 0.05),
          dx = (Y(x + e, z) - Y(x - e, z)) / (2 * e),
          dz = (Y(x, z + e) - Y(x, z - e)) / (2 * e),
          l = Math.hypot(dx, 1, dz),
          c = barva(x, y, z, Math.hypot(dx, dz));
        P.push(x, y, z);
        N.push(-dx / l, 1 / l, -dz / l);
        C.push(c.r, c.g, c.b);
      }
    for (let j = 0; j < Z.length - 1; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('emi', new THREE.BufferAttribute(new Float32Array(P.length / 3), 1));
    g.setIndex(I);
    const m = new THREE.Mesh(
      g,
      wmat({ snow: SEZ.snih, mask: false, grunge: 1, pevne: o.kus != null, ...(o.kamera ? { frag: ZEBRA, key: 'zebra' } : {}) })
    );
    m.receiveShadow = true;
    // hory vrhají stín samy na sebe
    m.castShadow = typ === 'hory' || typ === 'poust';
    m.frustumCulled = false;
    G.add(m);
  };
  {
    const R = RADY.filter(z => z <= HL),
      P = [1.9];
    for (let z = 2.5; z < (o.pred || 0); z += 0.55 + z * 0.045) P.push(z);
    if (o.kamera) {
      zeme([...R.map(z => -z).reverse(), -0.9, 0, 0.9, 1.9], 5);
      yield;
      zeme([...P, ...R.filter(z => z > (o.pred || 0) + 1)], 1.5);
    } else {
      zeme([...(o.obe ? R.map(z => -z).reverse() : [-1.9]), -0.9, 0, 0.9, ...R], 5);
      if (o.pred) zeme([-o.pred, ...P.map(z => -z).reverse()], 1.4);
    }
    yield;
  }
  // stromy: u cesty stejné jako za městem, dál jen obrysy
  const L = o.x1 - o.x0,
    mista = new Map<string, THREE.Matrix4[]>(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    p = new THREE.Vector3(),
    s3 = new THREE.Vector3(),
    zasad = (d: string, kolik: number, od: number, az: number, haj: number, m: [number, number], blizko: number) => {
      for (let i = 0; i < kolik; i++) {
        const strana = o.obe && r.ch(0.5) ? -1 : 1,
          // u cesty řidčeji, ať je vidět do dálky, ale se vzdáleností jich na metr ubývá
          dd = od + (az - od) * r() ** 1.25,
          x = o.x0 + r() * L,
          z = strana * dd;
        if (n(x * 0.021 + 40, z * 0.021) < haj && dd < 250) continue;
        if (volno(x, z) > 0.15 || o.holo?.(x, z)) continue;
        Q.setFromAxisAngle(UP, r() * TAU);
        const k = r.f(...m),
          b = dd < blizko;
        const kl = `${d}|${b ? 1 : 0}|${Math.floor(x / (b ? 60 : 160))}|${strana}`;
        let M = mista.get(kl);
        if (!M) mista.set(kl, (M = []));
        M.push(new THREE.Matrix4().compose(p.set(x, Y(x, z) - 0.12, z), Q, s3.set(k, k * r.f(0.86, 1.2), k)));
      }
    },
    hust = (o.hust ?? 1) * (q > 1 ? 1 : q ? 0.75 : 0.5) * (o.obe ? 1.5 : 1);
  for (const [d, dil, od, haj] of POROST[typ]) zasad(d, Math.round(L * 3.1 * dil * hust), od, Math.min(HL, 330), haj, [0.75, 1.5], q > 1 ? 62 : 40);
  // zblízka z vlaku by velké balvany vypadaly jako kulisa: je jich míň a jsou menší
  for (const [d, dil] of DROBNE[typ] ?? [])
    zasad(
      d,
      Math.round(L * 1.6 * dil * (d === 'kamen' && o.kus != null ? 0.8 : hust)),
      5.2,
      46,
      0.2,
      d === 'kamen' && o.kus != null ? [0.25, 0.7] : [0.7, 1.6],
      99
    );
  const mat = wmat({ snow: SEZ.snih * 0.78, mask: false, double: true, pevne: o.kus != null }),
    predloha = o.predloha || new Map<string, THREE.BufferGeometry>();
  for (const [kl, M] of mista) {
    const [d, b] = kl.split('|'),
      k = d + b;
    let g = predloha.get(k);
    if (!g) {
      if (+b || !['smrk', 'smrcek', 'cypris', 'borovice', 'briza', 'topol'].includes(d)) {
        const gb = new GB(17);
        DRUHY[d](gb, rng(hash(d)));
        g = gb.build();
      } else g = obrys(d);
      predloha.set(k, g);
    }
    const im = new THREE.InstancedMesh(g, mat, M.length);
    M.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = d !== 'trava';
    im.receiveShadow = true;
    im.computeBoundingSphere();
    G.add(im);
  }
  // stejné řady a kroky jako u kreslené země, aby na ní domy opravdu stály
  const povrch = (x: number, z: number) => {
    const R = RADY.filter(a => a <= HL),
      vpredu = z > 0 && !!o.kamera,
      a = Math.abs(z);
    if (a < R[0] || a >= R[R.length - 1] || (o.pred && a < o.pred && (vpredu || (!o.kamera && z < 0)))) return Y(x, z);
    const j = R.findIndex(q => q > a),
      [z0, z1] = z > 0 ? [R[j - 1], R[j]] : [-R[j], -R[j - 1]],
      krok = vpredu ? 1.5 : 5,
      i = Math.floor((x - o.x0) / krok),
      xa = o.x0 + i * krok,
      u = (x - xa) / krok,
      v = (z - z0) / (z1 - z0),
      h = (p: number, q: number) => Y(xa + p * krok, q ? z1 : z0);
    return u + v <= 1
      ? h(0, 0) + u * (h(1, 0) - h(0, 0)) + v * (h(0, 1) - h(0, 0))
      : h(1, 1) + (1 - u) * (h(0, 1) - h(1, 1)) + (1 - v) * (h(1, 0) - h(1, 1));
  };
  return { g: G, Y, povrch, typ };
}
/** Koleje: pražce a dvě lesklé kolejnice podél osy X. `pevne` = trať, která ubíhá: sníh a špína jedou s ní, ne s vlakem. */
export function kolejnice(x0: number, x1: number, z: number, y = 0, pevne = false): THREE.Mesh {
  const g = new GB(9),
    r = rng(31);
  for (let x = x0; x < x1; x += 0.72)
    g.at(
      x,
      y - 0.04,
      z + r.f(-0.05, 0.05),
      g => g.box(0.26, 0.13, 2.5 + r.f(-0.12, 0.12), r.pick(['#4a3a2a', '#54432f', '#3e3126']), { j: 0.2 }),
      r.f(-0.03, 0.03)
    );
  for (const o of [-0.76, 0.76])
    for (let x = x0; x < x1; x += 40) {
      g.at(x + 20, y + 0.08, z + o, g => g.box(40, 0.05, 0.15, '#4d3a30', { e: -0.2 }));
      g.at(x + 20, y + 0.12, z + o, g => g.box(40, 0.11, 0.075, '#9a9793', { e: -0.6 }));
    }
  return kus(g, { snih: SEZ.snih * 0.62, stin: false, pevne });
}
/** Jak moc jsou pražce rozmazané jízdou: kolik metrů ujely během jednoho snímku. */
export const TAH = { value: 0 };
const PRAZCU = 1 / 0.72,
  SIRE = 0.26;
/** Kus trati, která jede pod vlakem: každý pražec je jiný a veze si svůj sníh. Ostrý pražec by v rychlosti pro oko stál nebo couval
 * (jako kola ve filmu), proto se za jízdy protáhne a zprůhlední, přesně jako když ho zachytí kamera. */
export function trat(x0: number, x1: number, seed: number): THREE.Group {
  const G = new THREE.Group(),
    p = new GB(seed & 1023),
    k = new GB((seed & 1023) + 1),
    r = rng(seed ^ 0x7a1),
    n = Math.round((x1 - x0) * PRAZCU),
    krok = (x1 - x0) / n;
  // novější pražce leží v trati po skupinách, jak je kdysi měnili
  let novy = 0;
  for (let i = 0; i < n; i++) {
    if (novy > 0) novy--;
    else if (r.ch(0.05)) novy = r.int(2, 6);
    const x = x0 + (i + 0.5) * krok,
      c = novy ? r.pick(['#6b5536', '#644e30', '#725c3c']) : r.pick(['#3a2c20', '#453525', '#31251b', '#291f17', '#4b3b2a']);
    p.at(x, -0.04, r.f(-0.09, 0.09), g => g.box(SIRE - 0.02, 0.13, 2.5 + r.f(-0.16, 0.16), c, { j: 0.2 }), r.ch(0.07) ? r.f(-0.05, 0.05) : 0);
  }
  const V = 'float c=(floor(transformed.x/uKrok)+.5)*uKrok; transformed.x+=clamp((transformed.x-c)*40.,-1.,1.)*uTah*.5;',
    m = new THREE.Mesh(
      p.build(),
      wmat({
        // vichr od vlaku pražce ometá
        snow: SEZ.snih * 0.3,
        mask: false,
        grunge: 0.7,
        pevne: true,
        transparent: true,
        decl: 'uniform float uTah;',
        declV: ' uniform float uTah, uKrok;',
        vert: V,
        frag: `diffuseColor.a*=${SIRE}/(${SIRE}+uTah);`,
        uni: { uTah: TAH, uKrok: { value: krok } },
        key: 'prazce'
      })
    );
  m.receiveShadow = true;
  m.renderOrder = 1;
  for (const o of [-0.76, 0.76]) {
    k.at((x0 + x1) / 2, 0.08, o, g => g.box(x1 - x0, 0.05, 0.15, '#4d3a30', { e: -0.2 }));
    k.at((x0 + x1) / 2, 0.12, o, g => g.box(x1 - x0, 0.11, 0.075, '#9a9793', { e: -0.6 }));
    // spojky: na každé to pod vlakem klapne
    for (let x = x0 + 6 + (o > 0 ? 0 : 0.9); x < x1; x += 12)
      for (const s of [-1, 1]) k.at(x, 0.115, o + s * 0.052, g => g.box(0.62, 0.07, 0.03, '#5e4a3c', { e: -0.3 }));
  }
  // kamení a led mezi pražci
  for (let x = x0; x < x1; x += r.f(0.25, 0.9)) {
    const z = r.f(-1.5, 1.5);
    if (Math.abs(Math.abs(z) - 0.76) > 0.16)
      k.at(x, 0, z, g => g.sph(r.f(0.03, 0.075), r.pick(['#5c574e', '#4b4740', '#6a655b']), { seg: 5, j: 0.3 }));
  }
  G.add(m, kus(k, { snih: SEZ.snih * 0.62, stin: false, pevne: true }));
  return G;
}
/** Silnice: ujetý sníh se dvěma kolejemi, na jihu popraskaný asfalt. */
export function silnice(x0: number, x1: number, seed: number): THREE.Mesh {
  const g = new GB(seed),
    r = rng(seed ^ 0x77),
    s = SEZ.snih,
    mis = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(),
    // napříč: krajnice, kolej, hřbet uprostřed, kolej, krajnice
    P: [number, number, string][] = [
      [-3.6, 0.05, mis('#5c564a', '#9aa3ad', s)],
      [-2.5, 0.03, mis('#4e4b47', '#8a939c', s)],
      [-1.35, 0.0, mis('#44423f', '#565c63', s)],
      [-0.72, 0.0, mis('#44423f', '#565c63', s)],
      [-0.35, 0.035, mis('#4e4b47', '#8a939c', s)],
      [0.35, 0.035, mis('#4e4b47', '#8a939c', s)],
      [0.72, 0.0, mis('#44423f', '#565c63', s)],
      [1.35, 0.0, mis('#44423f', '#565c63', s)],
      [2.5, 0.03, mis('#4e4b47', '#8a939c', s)],
      [3.6, 0.05, mis('#5c564a', '#9aa3ad', s)]
    ],
    KR = 3;
  let w0 = 0,
    d0 = 1;
  for (let x = x0; x < x1; x += KR) {
    // koleje se trochu klikatí a místy je zavál sníh
    const w1 = Math.sin((x + KR) * 0.05) * 0.12 + r.f(-0.05, 0.05),
      d1 = 0.92 + r() * 0.16;
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, ya, c] = P[i],
        [b, yb, c2] = P[i + 1],
        ka = Math.abs(a) < 3 ? 1 : 0.3,
        kb = Math.abs(b) < 3 ? 1 : 0.3,
        H = (k: string, m: number) => '#' + lin(k).multiplyScalar(m).getHexString();
      q4(
        g,
        [x, 0.03 + yb, b + w0 * kb],
        [x + KR, 0.03 + yb, b + w1 * kb],
        [x + KR, 0.03 + ya, a + w1 * ka],
        [x, 0.03 + ya, a + w0 * ka],
        H(c2, d0),
        H(c2, d1),
        H(c, d1),
        H(c, d0),
        0,
        0.03
      );
    }
    w0 = w1;
    d0 = d1;
  }
  const m = kus(g, { snih: s * 0.28, stin: false, grunge: 0.9 });
  m.frustumCulled = false;
  return m;
}
/** Zamrzlá řeka: led se závějemi a prasklinami, dvě vyjeté stopy a tyče s hadrem, které ukazují, kudy se smí. */
export function zamrzla(x0: number, x1: number, seed: number, breh: number): THREE.Group {
  const G = new THREE.Group(),
    r = rng(seed ^ 0x3c1),
    n = sum2(seed ^ 0x51),
    g = new GB(seed & 255),
    LED = lin('#4f7384'),
    TMA = lin('#2c4a5a'),
    SNIH = lin('#b9c8d4'),
    Z: number[] = [
      -26,
      -20,
      -15,
      -11,
      -8,
      -6,
      -4.6,
      -3.4,
      -2.4,
      -1.45,
      -1.3,
      -0.72,
      -0.58,
      0,
      0.58,
      0.72,
      1.3,
      1.45,
      2.4,
      3.4,
      4.6,
      6,
      8,
      11,
      14,
      18,
      breh + 5
    ],
    KR = 1.6,
    // sníh leží v jazycích po větru, mezi nimi svítí holý led; v kolejích je ujetý do tmava
    barva = (x: number, z: number) => {
      const d = Math.abs(z),
        sn = hladce(0.44, 0.62, n(x * 0.045 + z * 0.1, z * 0.21 - x * 0.02) * 0.7 + n(x * 0.21, z * 0.6) * 0.3),
        kolej = d > 0.6 && d < 1.4 ? 1 : 0,
        c = LED.clone()
          .lerp(TMA, n(x * 0.09 + 9, z * 0.13) * 0.8)
          .lerp(SNIH, Math.max(sn, d < 3 ? 0.42 : 0, hladce(breh - 4, breh + 1, z)) * (kolej ? 0.45 : 1));
      return '#' + c.getHexString();
    },
    vyska = (x: number, z: number) => 0.012 + 0.05 * hladce(0.5, 0.7, n(x * 0.045 + z * 0.1, z * 0.21 - x * 0.02)) * hladce(1.6, 3, Math.abs(z));
  for (let x = x0; x < x1; x += KR)
    for (let i = 0; i + 1 < Z.length; i++) {
      const [a, b] = [Z[i], Z[i + 1]],
        X = x + KR;
      q4(
        g,
        [x, vyska(x, b), b],
        [X, vyska(X, b), b],
        [X, vyska(X, a), a],
        [x, vyska(x, a), a],
        barva(x, b),
        barva(X, b),
        barva(X, a),
        barva(x, a),
        0,
        0.02
      );
    }
  const led = kus(g, { snih: 0, stin: false, grunge: 0.35 });
  led.frustumCulled = false;
  // praskliny, zmrzlé kry a tyče
  const p = new GB((seed >> 3) & 255);
  for (let x = x0 + 4; x < x1; x += r.f(5, 11)) {
    let X = x,
      z = r.f(-7, breh - 3),
      a = r() * TAU;
    for (let i = 0, k = r.int(3, 6); i < k; i++) {
      const l = r.f(0.9, 2.6),
        X2 = X + Math.cos(a) * l,
        z2 = z + Math.sin(a) * l * 0.7,
        w = 0.02 + 0.02 * (k - i);
      p.tri([X - w, 0.075, z], [X2, 0.075, z2], [X + w, 0.075, z + w], '#dfeaf0');
      ((X = X2), (z = z2));
      a += r.f(-0.7, 0.7);
    }
  }
  for (let x = x0; x < x1; x += r.f(9, 20)) {
    const z = r.ch(0.35) ? r.f(-6.2, -4.2) : r.f(6, breh - 1);
    for (let i = 0; i < r.int(2, 4); i++)
      p.at(x + r.f(-0.7, 0.7), 0.02, z + r.f(-0.5, 0.5), g =>
        g
          .ry(r() * TAU)
          .rz(r.f(0.25, 0.8))
          .box(r.f(0.4, 1), 0.09, r.f(0.3, 0.7), r.pick(['#8fb0bf', '#a9c3cf', '#7d9fb0']), { j: 0.05 })
      );
  }
  for (let x = x0; x < x1; x += 16)
    for (const z of [-3.5, 3.5]) {
      const na = r.f(-0.1, 0.1);
      p.at(x + r.f(-1, 1), 0, z, g => {
        g.rz(na).cyl(0.022, 0.035, 1.75, '#4b3f33', { seg: 5 });
        g.at(0.1, 1.5, 0, g => g.box(0.2, 0.15, 0.015, '#a8372a', { j: 0.08 }));
      });
    }
  G.add(led, kus(p, { snih: 0.15 }));
  return G;
}
/** Patníky podél silnice; odrazky jsou zvlášť, svítí jen ve světlometech. */
export function patniky(Y: Krajina['Y'], x0: number, x1: number, krok = 25): { g: THREE.Mesh; odrazky: V3[] } {
  const g = new GB(3),
    L: V3[] = [];
  for (let x = x0; x < x1; x += krok)
    for (const z of [-4.15, 4.15]) {
      const y = Y(x, z) - 0.25;
      g.at(x, y, z, g => {
        g.box(0.12, 1.15, 0.14, '#c9c6bb', { j: 0.05 });
        g.at(0, 0.82, 0, g => g.box(0.125, 0.2, 0.145, '#1d1d1d', { ao: 0 }));
      });
      L.push([x - 0.08, y + 0.92, z]);
    }
  return { g: kus(g, { snih: SEZ.snih * 0.7 }), odrazky: L };
}
/** Trs suché trávy: tenká stébla z jednoho místa, každé jinak ohnuté. */
function trs(g: GB, r: Rng, h: number, c: string[]) {
  const n = r.int(7, 13);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      l = h * r.f(0.45, 1),
      o = r.f(0.12, 0.5) * l,
      x = Math.cos(a),
      z = Math.sin(a),
      p = r.f(0, 0.07),
      s = 0.011;
    g.tri([x * p - z * s, 0, z * p + x * s], [x * p + z * s, 0, z * p - x * s], [x * (p + o), l, z * (p + o)], c[i % c.length]);
  }
}
/** Popředí mezi kamerou a cestou (z < 0, nebo s `strana` = 1 z > 0): nízké věci, které se jen mihnou. Bez nich by nebylo vidět,
 * jak rychle se jede. Nic z toho nesahá před kola. */
export function popredi(
  Y: Krajina['Y'],
  x0: number,
  x1: number,
  od: number,
  az: number,
  seed: number,
  strana: 1 | -1 = -1,
  vynech?: (x: number) => boolean
): THREE.Mesh {
  const g = new GB(seed & 1023),
    r = rng(seed ^ 0x35),
    c = SEZ.rost === 2 ? ['#5d6437', '#6b6f3f', '#4d5530'] : SEZ.rost === 1 ? ['#59663a', '#6a7544', '#4c5a33'] : ['#6e6148', '#5a4f3b', '#7d7055'];
  for (let x = x0; x < x1; x += r.f(0.8, 2.6)) {
    const z = strana * (od + r() ** 1.4 * (az - od)),
      // u trati jen drobnosti, blíž ke kameře smí být vyšší
      v = Math.min(1, 0.45 + (Math.abs(z) - od) * 0.09);
    if (vynech?.(x)) continue;
    if (r.ch(0.72))
      // trsy rostou po hnízdech
      for (let i = r.int(1, 5); i > 0; i--) {
        const a = x + r.f(-0.9, 0.9),
          b = z + r.f(-0.5, 0.5);
        g.at(a, Y(a, b) - 0.03, b, g => trs(g, r, r.f(0.3, 0.62) * v, c));
      }
    else if (r.ch(0.7))
      // kameny napůl v zemi
      g.at(
        x,
        Y(x, z) - 0.03,
        z,
        g => (
          g.push().s(r.f(0.9, 1.7), r.f(0.55, 0.8), 1),
          g.sph(r.f(0.07, 0.17), r.pick(['#4d4a45', '#5a564f', '#433f3a']), { seg: 6, j: 0.3 }),
          g.pop()
        ),
        r.f(0, 6)
      );
    // holé pruty keře
    else
      g.at(x, Y(x, z) - 0.05, z, g => {
        for (let i = r.int(5, 9); i > 0; i--) {
          const a = r() * TAU,
            h = r.f(0.35, 0.85) * v,
            o = h * r.f(0.2, 0.6);
          g.tube(
            [
              [0, 0, 0],
              [Math.cos(a) * o * 0.4, h * 0.6, Math.sin(a) * o * 0.4],
              [Math.cos(a) * o, h, Math.sin(a) * o]
            ],
            0.011,
            '#3d332a',
            { seg: 3 }
          );
        }
      });
  }
  // kilometrovníky a kůly u náspu
  for (let x = x0 + 9; x < x1 && strana < 0; x += 25)
    g.at(x, Y(x, -od - 0.6) - 0.12, -od - 0.6, g => {
      g.box(0.1, 0.62, 0.1, '#cfcab9', { j: 0.05 });
      g.at(0, 0.44, 0, g => g.box(0.105, 0.1, 0.105, '#1d1d1d', { ao: 0 }));
    });
  return kus(g, { snih: SEZ.snih * 0.8, stin: strana > 0, pevne: strana > 0 });
}
/** Telegrafní sloupy s prověšenými dráty podél osy X. */
export function sloupy(
  Y: Krajina['Y'],
  x0: number,
  x1: number,
  z: number,
  krok = 42,
  volno: (x: number) => boolean = () => false,
  /** všechny stejné: dají se posouvat dokola */ stejne = false
): THREE.Mesh {
  const g = new GB(12),
    r = rng(8),
    H = 7.6,
    DREVO = '#4a3c2e',
    hlavy: V3[][] = [];
  for (let x = x0, i = 0; x <= x1; x += krok, i++) {
    const X = x + (stejne ? 0 : r.f(-1, 1)),
      y = Y(X, z) - 0.4,
      nah = stejne ? 0 : r.f(-0.025, 0.025),
      P: V3[] = [];
    if (volno(X)) {
      hlavy.push([]);
      continue;
    }
    g.push().t(X, y, z).rz(nah);
    g.cyl(0.1, 0.16, H, DREVO, { seg: 7, j: 0.1 });
    for (const [k, w] of [
      [0, 2.3],
      [0.62, 2.3],
      [1.24, 1.5]
    ]) {
      // příčka napříč tratí
      g.at(0.1, H - 0.35 - k, 0, g => g.box(0.1, 0.12, w, '#554636', { j: 0.08 }));
      for (const s of [-1, 1]) {
        g.at(0.1, H - 0.23 - k, s * (w / 2 - 0.12), g => g.cyl(0.035, 0.05, 0.14, '#cfd6d2', { seg: 6, j: 0 }));
        P.push([X + 0.1 - nah * H, y + H - 0.12 - k, z + s * (w / 2 - 0.12)]);
      }
    }
    // každý čtvrtý sloup má vzpěru
    if (i % 4 === 1) nos(g, [-2.6, 0.1, 0], [-0.05, H - 1.9, 0], 0.15, 0.15, DREVO);
    g.pop();
    hlavy.push(P);
  }
  for (let i = 0; i + 1 < hlavy.length; i++)
    for (let k = 0; k < 6; k++) {
      const a = hlavy[i][k],
        b = hlavy[i + 1]?.[k];
      if (!a || !b) continue;
      const D: V3[] = [];
      for (let j = 0; j <= 10; j++) {
        const t = j / 10;
        D.push([li(a[0], b[0], t), li(a[1], b[1], t) - 4 * (0.55 + (k % 3) * 0.1) * t * (1 - t), li(a[2], b[2], t)]);
      }
      g.tube(D, 0.014, '#2b2c2e', { seg: 3, j: 0, ao: 0 });
    }
  return kus(g, { snih: SEZ.snih * 0.7 });
}
/** Čím se v kraji bydlí mimo město. */
const STAVENI: Record<string, { st: string[]; sr: string; plocha?: boolean; jurta?: boolean }> = {
  asie: { st: ['#a88a64', '#b3966e', '#9c7f5c'], sr: '#8f7656', plocha: true },
  kazach: { st: ['#c9c0aa', '#b8ae98'], sr: '#8a7f6c', jurta: true },
  kavkaz: { st: ['#8a7f70', '#7b7164', '#968a78'], sr: '#5c4a3e' },
  pobalti: { st: ['#7c3f33', '#c7bea8', '#6d5a45'], sr: '#7a4030' },
  ukraj: { st: ['#d9d3c2', '#cfc8b4'], sr: '#7d6a48' },
  jih: { st: ['#cfc6ae', '#b9a987'], sr: '#6f5442' }
};
export interface Vesnice {
  g: THREE.Group;
  /** rozsvícená okna a komíny: místo, kde svítí, a místo, odkud se kouří */ okna: V3[];
  /** půdorysy domů, výška podlahy a spodek podezdívky */ domy: { x: number; z: number; w: number; d: number; ry: number; y: number; dno: number }[];
  tik(t: number): void;
}
/** Kde pod půdorysem je zem nejníž a kde nejvýš. */
export function sedi(Y: Krajina['Y'], x: number, z: number, w: number, d: number, ry: number): [number, number] {
  let a = 1e9,
    b = -1e9;
  const cs = Math.cos(ry),
    sn = Math.sin(ry);
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const lx = (i / 4 - 0.5) * w,
        lz = (j / 4 - 0.5) * d,
        y = Y(x + lx * cs + lz * sn, z - lx * sn + lz * cs);
      a = Math.min(a, y);
      b = Math.max(b, y);
    }
  return [a, b];
}
/** Pár stavení v dálce. `sviti` = v kolika z nich je světlo. `Y` = povrch, jak je nakreslený. */
export function vesnice(Y: Krajina['Y'], kraj: string, X: number, Z: number, kolik: number, sviti: number, seed: number): Vesnice {
  const G = new THREE.Group(),
    g = new GB(seed),
    r = rng(seed ^ 0x51),
    T = STAVENI[kraj] ?? { st: ['#5a4836', '#66543f', '#4f4030', '#6f6048'], sr: '#4a4038' },
    okna: V3[] = [],
    domy: Vesnice['domy'] = [],
    kour: { s: THREE.Sprite; k: number; p: V3 }[] = [],
    dolu = Math.sign(Z) || 1;
  for (let i = 0; i < kolik; i++) {
    let x = X + (i - (kolik - 1) / 2) * r.f(11, 14),
      z = Z + r.f(-9, 9);
    const w = r.f(6.5, 9),
      d = r.f(5, 6.4),
      h = r.f(2.4, 2.9),
      sv = i % Math.max(1, Math.floor(kolik / Math.max(1, sviti))) === 1 && okna.length < sviti,
      ry = (dolu > 0 ? 0 : Math.PI) + r.f(-0.3, 0.3),
      cs = Math.cos(ry),
      sn = Math.sin(ry);
    // staví se na nejrovnějším kousku poblíž; co ze svahu zbude, srovná kamenná podezdívka
    let [ymin, ymax] = sedi(Y, x, z, w + 0.6, d + 0.6, ry);
    for (const [dx, dz] of [
      [0, -6],
      [0, 6],
      [-2.2, 0],
      [2.2, 0],
      [-2, -9],
      [2, -9],
      [-2, 9],
      [2, 9],
      [0, -13],
      [0, 13]
    ] as const) {
      if (Math.abs(z + dz) < 18 || Math.sign(z + dz) !== Math.sign(z)) continue;
      const [a, b] = sedi(Y, x + dx, z + dz, w + 0.6, d + 0.6, ry);
      if (b - a < (ymax - ymin) * 0.8) ((x += dx), (z += dz), (ymin = a), (ymax = b));
      if (ymax - ymin < 0.7) break;
    }
    const jurta = !!T.jurta && r.ch(0.75),
      y = jurta ? (ymin + ymax) / 2 - 0.1 : ymax - 0.12,
      svet = (lx: number, ly: number, lz: number): V3 => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    domy.push({ x, z, w, d, ry, y, dno: jurta ? y : ymin - 0.5 });
    if (jurta) {
      g.at(x, y, z, g => addProp(g, 'jurta' as PropKind, 7 + i, { on: sv }), ry + Math.PI);
      if (sv) okna.push(svet(0, 1.2, -2.7));
      continue;
    }
    g.at(
      x,
      y,
      z,
      g => {
        const c = r.pick(T.st),
          sokl = ymax - ymin + 0.7;
        g.box(w, h, d, c, { j: 0.07 });
        // podezdívka jde až pod nejnižší roh a kousek vyčnívá
        if (sokl > 0.75) g.at(0, -sokl, 0, g => g.box(w + 0.35, sokl + 0.06, d + 0.35, '#6e675b', { j: 0.13 }));
        const W = w / 2 + 0.4,
          D = d / 2 + 0.45,
          vy = T.plocha ? 0.25 : d * 0.5;
        if (T.plocha) g.at(0, h, 0, g => g.box(w + 0.3, 0.3, d + 0.3, T.sr));
        else {
          g.quad([W, h - 0.15, -D], [-W, h - 0.15, -D], [-W, h + vy, 0], [W, h + vy, 0], T.sr, { j: 0.05 });
          g.quad([-W, h - 0.15, D], [W, h - 0.15, D], [W, h + vy, 0], [-W, h + vy, 0], T.sr, { j: 0.05 });
          for (const s of [-1, 1]) {
            const a: V3 = [(s * w) / 2, h, d / 2],
              b: V3 = [(s * w) / 2, h, -d / 2],
              v: V3 = [(s * w) / 2, h + vy * 0.94, 0];
            if (s > 0) g.tri(a, b, v, c);
            else g.tri(b, a, v, c);
          }
          g.at(w * 0.22, h + vy * 0.45, 0.5, g => g.box(0.55, vy * 0.55 + 0.9, 0.55, '#6d4a3e', { j: 0.08 }));
        }
        for (const [j, ox] of [-w * 0.3, 0, w * 0.3].entries()) {
          const l = sv && j === 2;
          g.quad(
            [ox + 0.55, 0.85, -d / 2 - 0.04],
            [ox - 0.55, 0.85, -d / 2 - 0.04],
            [ox - 0.55, 1.95, -d / 2 - 0.04],
            [ox + 0.55, 1.95, -d / 2 - 0.04],
            l ? '#ffb964' : '#14171a',
            { e: l ? 1.6 : -0.35, j: 0 }
          );
          if (!l) g.at(ox, 0.85, -d / 2 - 0.05, g => g.box(0.06, 1.1, 0.03, '#8f8a7a'));
        }
      },
      ry
    );
    if (sv) {
      okna.push(svet(w * 0.3, 1.4, -d / 2 - 0.4));
      const p0 = svet(w * 0.22, h + d * 0.5 + 0.8, 0.5);
      for (let k = 0; k < 7; k++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0x8b98a8, transparent: true, depthWrite: false, opacity: 0.1 }));
        kour.push({ s, k, p: p0 });
        G.add(s);
      }
    }
    // plot kolem dvora
    if (r.ch(0.7))
      for (let k = -3; k <= 3; k++) {
        const px = x + k * 2.2,
          pz = z - dolu * (d / 2 + 4) + r.f(-0.1, 0.1);
        // plot jde po zemi, ne po rovině dvora
        g.at(px, Math.min(Y(px - 1.05, pz), Y(px + 1.05, pz)) - 0.12, pz, g => g.box(2.1, 1.05, 0.05, '#5b4c3a', { j: 0.12 }), r.f(-0.05, 0.05));
      }
  }
  G.add(kus(g, { snih: SEZ.snih * 0.95 }));
  for (const o of okna) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: zareTex(),
        color: 0xff9a44,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55
      })
    );
    s.position.set(...o);
    s.scale.setScalar(4.4);
    // světlo z okna leží na sněhu před domem
    const z = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: zareTex(),
        color: 0xff8f3c,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.3
      })
    );
    z.position.set(o[0], Y(o[0], o[2] - dolu * 3) + 0.12, o[2] - dolu * 3);
    G.add(s, z);
  }
  return {
    g: G,
    okna,
    domy,
    tik(t) {
      for (const { s, k, p } of kour) {
        const f = (((t * 0.055 + k / 7) % 1) + 1) % 1;
        s.position.set(p[0] + f * f * 9, p[1] + f * 11, p[2] + f * 1.5);
        s.scale.setScalar(0.9 + f * 5.5);
        s.material.opacity = 0.13 * Math.min(1, f * 6) * (1 - f);
      }
    }
  };
}
/** Čím je kraj z dálky poznat: stavba na obzoru a kolikrát je proti té ve městě větší. */
export const ZNAK: Record<string, [druh: string, zvetseni: number, on?: boolean][]> = {
  sever: [['tezni_vez', 2.3]],
  stred: [['stozar', 2.1]],
  povolzi: [['silo', 2.2]],
  ural: [['vysoka_pec', 2.4], ['vysoka_pec', 1.8]], // prettier-ignore
  zsibir: [['horak', 2.6, true]],
  vsibir: [['hraz', 4.2]],
  jakut: [['vrtna_vez', 2.6]],
  dalny: [['jerab', 2.4], ['jerab', 1.9]], // prettier-ignore
  jih: [['mlyn_vetrny', 3.6]],
  ukraj: [['chladici_vez', 2.8], ['chladici_vez', 2.4]], // prettier-ignore
  pobalti: [['vez_cihlova', 2.4]],
  kavkaz: [['vez_svan', 2.6], ['vez_svan', 2.1], ['vez_svan', 1.8]], // prettier-ignore
  kazach: [['rampa', 2.4]],
  asie: [['minaret', 2.9], ['medresa', 2.6]] // prettier-ignore
};
/** Znak kraje na obzoru, otočený čelem k cestě. */
export function znak(Y: Krajina['Y'], kraj: string, X: number, Z: number, seed: number): THREE.Group {
  const G = new THREE.Group(),
    dolu = Math.sign(Z) || 1;
  let x = X;
  for (const [i, [d, k, on]] of (ZNAK[kraj] ?? ZNAK.stred).entries()) {
    const g = new GB(seed + i);
    g.push().s(k);
    addProp(g, d as PropKind, seed + i * 7, { on: !!on });
    g.pop();
    const m = kus(g, { snih: SEZ.snih * 0.8 }),
      z = Z + i * 14 * dolu;
    m.position.set(x, Y(x, z) - 0.5, z);
    m.rotation.y = dolu > 0 ? Math.PI : 0;
    G.add(m);
    if (on) {
      // hořící plyn: je vidět na míle a barví nebe
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: zareTex(),
          color: 0xff7a2a,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.6
        })
      );
      s.position.set(x, Y(x, z) + 17.5 * k, z - 3 * dolu);
      s.scale.setScalar(70);
      s.name = 'zar';
      G.add(s);
    }
    x += (i % 2 ? -1 : 1) * (22 + i * 16) * (k / 2.2);
  }
  return G;
}
/** Závoje kouře od lokomotivy: visí nad tratí a vlak jimi projíždí. */
export function para(x0: number, x1: number, kolik: number, seed: number): { g: THREE.Group; tik(oko: V3, svetlo: THREE.Color): void } {
  const G = new THREE.Group(),
    r = rng(seed),
    L: THREE.Sprite[] = [];
  for (let i = 0; i < kolik; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 }));
    s.position.set(x0 + ((x1 - x0) * (i + r())) / kolik, r.f(2.4, 7.5), r.f(3, 13));
    s.scale.set(r.f(5, 13), r.f(2.4, 5.5), 1);
    s.userData.o = r.f(0.1, 0.26);
    L.push(s);
    G.add(s);
  }
  return {
    g: G,
    tik(oko, c) {
      for (const s of L) {
        const d = Math.hypot(s.position.x - oko[0], s.position.z - oko[2]);
        s.material.color.copy(c);
        s.material.opacity = s.userData.o * hladce(2, 9, d) * (1 - hladce(60, 110, d));
      }
    }
  };
}
