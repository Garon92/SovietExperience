// Návrh: Svaz v noci. Skutečný terén a kolejnice z mapy hry, přes ně kraje, rozsvícená města a vlaky.
import M from '../../assets/ussr.json';
import { createWorldMap, project } from '../../src/map/worldmap';
import { CITIES } from '../../src/data/cities';
import { rng } from '../../src/core/rng';
import { host, vec, NAVRH, ic } from './spol';
type P = [number, number];
const dec = (o: number[], k = 0) => {
  const p: P[] = [];
  let X = 0,
    Y = 0;
  for (let i = k; i < o.length; i += 2) {
    X += o[i];
    Y += o[i + 1];
    p.push([X, Y]);
  }
  return p;
};
/** Rozsvícená města: cesta z Vorkuty po kolejích. */
const LIT: Record<string, number> = {
  vorkuta: 1,
  inta: 0.3,
  pecora: 0.45,
  uchta: 0.5,
  syktyvkar: 0.45,
  kotlas: 0.35,
  kirov: 0.7,
  perm: 0.85,
  berezniki: 0.3,
  'niznij-tagil': 0.5,
  sverdlovsk: 1,
  celjabinsk: 0.85,
  magnitogorsk: 0.7,
  ufa: 0.6,
  kurgan: 0.35,
  tumen: 0.5,
  surgut: 0.55,
  nojabrsk: 0.3,
  omsk: 0.8,
  novosibirsk: 0.95,
  barnaul: 0.4,
  kujbysev: 0.6,
  uralsk: 0.3,
  aktjubinsk: 0.35,
  bajkonur: 0.55,
  'kzyl-orda': 0.3,
  taskent: 0.9,
  archangelsk: 0.5,
  vologda: 0.4,
  leningrad: 0.75
};
const ZIV: string[][] = [
  ['vorkuta', 'inta', 'pecora', 'uchta', 'syktyvkar', 'kotlas', 'kirov', 'perm', 'sverdlovsk'],
  ['perm', 'berezniki'],
  ['kotlas', 'vologda', 'leningrad'],
  ['vologda', 'archangelsk'],
  ['sverdlovsk', 'niznij-tagil'],
  ['sverdlovsk', 'celjabinsk', 'magnitogorsk'],
  ['sverdlovsk', 'tumen', 'surgut', 'nojabrsk'],
  ['tumen', 'omsk', 'novosibirsk', 'barnaul'],
  ['celjabinsk', 'ufa', 'kujbysev', 'uralsk', 'aktjubinsk', 'bajkonur', 'kzyl-orda', 'taskent'],
  ['celjabinsk', 'kurgan']
];
/** Kraje: jméno, co vozí, jaké tam platí pravidlo, města podle pořadí v datech. */
export const KRAJE: { id: string; cs: string; vec: string[]; ik: string; od: string; po: string; lat?: number; lon?: number }[] = [
  { id: 'stred', cs: 'STŘED', vec: ['elektronka', 'lekarnicka'], ik: 'metro', od: 'moskva', po: 'desnogorsk', lat: 55.6, lon: 37.6 },
  { id: 'sever', cs: 'SEVER', vec: ['uhli', 'sproty'], ik: 'věčná tma', od: 'leningrad', po: 'belusja-guba', lat: 67.3, lon: 40.5 },
  { id: 'povolzi', cs: 'POVOLŽÍ', vec: ['obili', 'soucastky'], ik: 'řeka', od: 'joskar-ola', po: 'elista', lat: 51.2, lon: 47.2 },
  { id: 'ural', cs: 'URAL', vec: ['ocel', 'naboje762'], ik: 'tajná města', od: 'perm', po: 'kurgan', lat: 62.2, lon: 59.6 },
  { id: 'zsib', cs: 'ZÁPADNÍ SIBIŘ', vec: ['ropa', 'uhli'], ik: 'bažiny', od: 'tumen', po: 'mezdurecensk', lat: 65.2, lon: 77.5 },
  { id: 'vsib', cs: 'VÝCHODNÍ SIBIŘ', vec: ['prkna', 'ocel'], ik: 'přehrady', od: 'acinsk', po: 'cara', lat: 60.8, lon: 101 },
  { id: 'jakut', cs: 'JAKUTSKO', vec: ['ocel', 'elektronka'], ik: '−50 °C', od: 'mirnyj', po: 'cerskij', lat: 65, lon: 126 },
  { id: 'dv', cs: 'DÁLNÝ VÝCHOD', vec: ['sproty', 'radio'], ik: 'pašeráci', od: 'tynda', po: 'uelen', lat: 60.5, lon: 146 },
  { id: 'jih', cs: 'JIH', vec: ['obili', 'sul'], ik: 'gangy', od: 'rostov-na-donu', po: 'derbent', lat: 47.0, lon: 42.4 },
  { id: 'ukr', cs: 'UKRAJINA', vec: ['uhli', 'obili'], ik: 'záření', od: 'kyjev', po: 'kerc', lat: 49.4, lon: 31 },
  { id: 'zapad', cs: 'POBALTÍ A BĚLORUSKO', vec: ['radio', 'lekarnicka'], ik: 'lesy', od: 'minsk', po: 'tiraspol', lat: 55.6, lon: 25 },
  { id: 'kavkaz', cs: 'KAVKAZ', vec: ['caj', 'ropa'], ik: 'klany', od: 'tbilisi', po: 'lenkoran', lat: 40.0, lon: 45.6 },
  { id: 'kaz', cs: 'KAZACHSTÁN', vec: ['obili', 'uhli'], ik: 'kosmodrom', od: 'alma-ata', po: 'taldy-kurgan', lat: 48.4, lon: 67.5 },
  { id: 'asie', cs: 'STŘEDNÍ ASIE', vec: ['bavlna', 'latka'], ik: 'písek', od: 'taskent', po: 'murgab', lat: 39.6, lon: 62 }
];
const regOf = (() => {
  const ix = Object.fromEntries(CITIES.map((c, i) => [c.id, i]));
  return CITIES.map((_, i) => KRAJE.findIndex(k => i >= ix[k.od] && i <= ix[k.po]));
})();

/** Nejkratší cesta po kolejích mezi městy (body tratí, sousední trati se spojují do 45 km). */
function koleje() {
  const L = [...M.rails, ...M.dead].map(r => dec(r)),
    N: P[] = [],
    E: [number, number][][] = [],
    add = (p: P) => {
      N.push(p);
      E.push([]);
      return N.length - 1;
    },
    lnk = (a: number, b: number, k = 1) => {
      const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) * k;
      E[a].push([b, d]);
      E[b].push([a, d]);
    };
  for (const l of L) {
    let q = -1;
    for (let i = 0; i < l.length; i++) {
      const n = i ? Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 25)) : 1;
      for (let j = 1; j <= n; j++) {
        const t = j / n,
          p: P = i ? [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t] : l[0],
          k = add(p);
        if (q >= 0) lnk(q, k);
        q = k;
      }
    }
  }
  for (let i = 0; i < N.length; i++)
    for (let j = 0; j < i; j++)
      if (Math.abs(N[i][0] - N[j][0]) < 45 && Math.abs(N[i][1] - N[j][1]) < 45 && Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]) < 45)
        lnk(i, j, 1.6);
  const by = (id: string) => {
      const c = CITIES.find(c => c.id === id)!;
      return project(c.lat, c.lon) as P;
    },
    near = (p: P) => {
      let b = 0,
        m = 1e9;
      N.forEach((q, i) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d < m) {
          m = d;
          b = i;
        }
      });
      return b;
    };
  return (a: string, b: string): P[] => {
    const A = by(a),
      B = by(b),
      s = near(A),
      e = near(B),
      D = new Float64Array(N.length).fill(1e9),
      F = new Int32Array(N.length).fill(-1),
      done = new Uint8Array(N.length);
    D[s] = 0;
    for (;;) {
      let u = -1,
        m = 1e9;
      for (let i = 0; i < N.length; i++)
        if (!done[i] && D[i] < m) {
          m = D[i];
          u = i;
        }
      if (u < 0 || u === e) break;
      done[u] = 1;
      for (const [v, w] of E[u])
        if (D[u] + w < D[v]) {
          D[v] = D[u] + w;
          F[v] = u;
        }
    }
    const o: P[] = [B];
    const dir = Math.hypot(A[0] - B[0], A[1] - B[1]);
    if (D[e] < dir * 2.2 + 200) for (let i = e; i >= 0; i = F[i]) o.push(N[i]);
    o.push(A);
    return o.reverse();
  };
}

export async function svaz(o: { panel?: boolean } = {}) {
  host.innerHTML = `<style>#mapa>div>canvas:last-of-type{display:none!important}.kr{position:absolute;transform:translate(-50%,-50%);text-align:center;font:15px 'Russo One';letter-spacing:.16em;color:#e9dcb0;text-shadow:0 0 9px #000,0 0 5px #000,0 0 3px #000,0 1px 2px #000;white-space:nowrap}.kr div.r{display:flex;gap:3px;justify-content:center;align-items:center;margin-top:3px}.kr .v{position:relative;width:40px;height:40px;filter:drop-shadow(0 2px 3px #000)}.kr .v .im{position:absolute;inset:0}.kr small{display:block;font:14px 'PT Mono';letter-spacing:.02em;color:#ffcf7a;margin-top:-1px}.vl{position:absolute;transform:translate(-50%,-50%);display:flex;gap:5px;align-items:center;font:13px 'PT Mono';color:#1c1306;background:#ffcf7a;border-radius:3px;padding:2px 7px 2px 5px;box-shadow:0 0 14px #ffb35a99,0 1px 3px #000}.vl svg{font-size:15px}.vl.bad{background:#d24a34;color:#fff1dc;box-shadow:0 0 16px #ff4a2a88}</style><div id="mapa" style="position:absolute;inset:0"></div>`;
  const box = document.getElementById('mapa')!,
    S = { here: 'vorkuta', visited: {} as Record<string, number> },
    m = createWorldMap(box, { state: S, onPick() {} });
  m.whole(0);
  await new Promise<void>(ok => {
    const t = setInterval(() => {
      if (performance.getEntriesByName('mapa:terén').length) {
        clearInterval(t);
        setTimeout(ok, 5200);
      }
    }, 100);
  });
  m.whole(0);
  await new Promise(r => setTimeout(r, 300));
  const v = m.view,
    W = innerWidth,
    H = innerHeight,
    D = devicePixelRatio || 1,
    X = (x: number) => (x - v.x) * v.s + W / 2,
    Y = (y: number) => (y - v.y) * v.s + H / 2;
  const gl = box.querySelector('canvas') as HTMLCanvasElement;
  for (const c of box.querySelectorAll('canvas')) (c as HTMLCanvasElement).style.filter = 'brightness(.86) contrast(1.18) saturate(.62)';
  const c = document.createElement('canvas');
  c.width = W * D;
  c.height = H * D;
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;filter:none';
  host.append(c);
  void gl;
  const x = c.getContext('2d')!;
  x.scale(D, D);
  // noc: modrý závoj, mimo Svaz skoro tma
  const cesta = (r: number[][]) => {
      const p = new Path2D();
      for (const q of r) {
        dec(q).forEach(([a, b], i) => (i ? p.lineTo(X(a), Y(b)) : p.moveTo(X(a), Y(b))));
        p.closePath();
      }
      return p;
    },
    U = cesta(M.ussr);
  x.save();
  {
    const inv = new Path2D();
    inv.rect(0, 0, W, H);
    inv.addPath(U);
    x.fillStyle = 'rgba(3,5,9,.62)';
    x.fill(inv, 'evenodd');
  }
  x.restore();
  {
    const n = document.createElement('div');
    n.style.cssText = 'position:absolute;inset:0;background:#7d92c4;mix-blend-mode:multiply';
    c.before(n);
  }
  // kraje: každý bod patří kraji, jehož města jsou nejblíž; hranice se jemně zvlní
  const pt = CITIES.map(q => project(q.lat, q.lon) as P),
    G = 3,
    gw = Math.ceil(W / G),
    gh = Math.ceil(H / G),
    id = new Int8Array(gw * gh).fill(-1),
    hit = document.createElement('canvas').getContext('2d')!;
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const px = i * G,
        py = j * G;
      if (!hit.isPointInPath(U, px, py, 'evenodd')) continue;
      const wx = (px - W / 2) / v.s + v.x + 60 * Math.sin(py * 0.021 + px * 0.013),
        wy = (py - H / 2) / v.s + v.y + 60 * Math.sin(px * 0.024 - py * 0.011),
        sc = new Float64Array(14);
      for (let k = 0; k < pt.length; k++) {
        const d2 = (pt[k][0] - wx) ** 2 + (pt[k][1] - wy) ** 2;
        sc[regOf[k]] += 1 / (d2 * d2 + 1e7);
      }
      let b = 0;
      for (let k = 1; k < 14; k++) if (sc[k] > sc[b]) b = k;
      id[j * gw + i] = b;
    }
  const svit = new Float32Array(14);
  for (const k in LIT) svit[regOf[CITIES.findIndex(q => q.id === k)]] += LIT[k];
  x.save();
  for (let j = 1; j < gh - 1; j++)
    for (let i = 1; i < gw - 1; i++) {
      const a = id[j * gw + i];
      if (a < 0) continue;
      if (svit[a]) {
        x.fillStyle = `rgba(255,176,84,${Math.min(0.12, 0.03 + svit[a] * 0.016)})`;
        x.fillRect(i * G, j * G, G, G);
      }
      const e = id[j * gw + i + 1],
        f = id[(j + 1) * gw + i];
      if ((e >= 0 && e !== a) || (f >= 0 && f !== a)) {
        x.fillStyle = (i + j) % 6 < 4 ? 'rgba(233,220,176,.42)' : 'rgba(233,220,176,.1)';
        x.fillRect(i * G, j * G, 1.7, 1.7);
      }
    }
  x.restore();
  x.strokeStyle = 'rgba(233,220,176,.45)';
  x.lineWidth = 1;
  x.stroke(U);
  // tratě: mrtvé jen tuší, živé svítí
  x.lineJoin = x.lineCap = 'round';
  for (const r of M.rails) {
    x.beginPath();
    dec(r).forEach(([a, b], i) => (i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))));
    x.strokeStyle = 'rgba(160,176,205,.20)';
    x.lineWidth = 1.2;
    x.stroke();
  }
  const lc = document.createElement('canvas');
  lc.width = c.width;
  lc.height = c.height;
  lc.style.cssText = c.style.cssText + ';mix-blend-mode:plus-lighter';
  c.after(lc);
  const y = lc.getContext('2d')!;
  y.scale(D, D);
  y.lineJoin = y.lineCap = 'round';
  const po = koleje(),
    tr: P[][] = [];
  y.globalCompositeOperation = 'lighter';
  const hl = (p: P[]) => {
    const q = p.map(([a, b]) => [X(a), Y(b)] as P);
    for (let k = 0; k < 3; k++)
      for (let i = 1; i < q.length - 1; i++) q[i] = [(q[i - 1][0] + 2 * q[i][0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * q[i][1] + q[i + 1][1]) / 4];
    return q;
  };
  for (const z of ZIV)
    for (let i = 1; i < z.length; i++) {
      const q = hl(po(z[i - 1], z[i]));
      tr.push(q);
      for (const [w, a] of [
        [9, 0.06],
        [4, 0.13],
        [1.4, 0.72]
      ]) {
        y.beginPath();
        q.forEach(([a, b], i) => (i ? y.lineTo(a, b) : y.moveTo(a, b)));
        y.strokeStyle = `rgba(255,176,88,${a})`;
        y.lineWidth = w;
        y.stroke();
      }
    }
  // města: tmavá jen modře bliknou, rozsvícená jsou hrst teplých oken jako na snímku z družice
  const r = rng(5),
    gs = () => {
      let u = 0;
      for (let i = 0; i < 4; i++) u += r();
      return u - 2;
    };
  CITIES.forEach((q, i) => {
    const [a, b] = pt[i],
      px = X(a),
      py = Y(b),
      l = LIT[q.id];
    if (!l) {
      for (let k = 0; k < Math.max(1, q.pop - 1); k++) {
        y.fillStyle = `rgba(118,160,235,${0.32 + r() * 0.38})`;
        y.beginPath();
        y.arc(px + gs() * q.pop, py + gs() * q.pop, 0.7 + r() * 0.5, 0, 7);
        y.fill();
      }
      return;
    }
    const R = 7 + l * 17,
      g = y.createRadialGradient(px, py, 0, px, py, R * 2.4);
    g.addColorStop(0, `rgba(255,196,110,${0.38 + 0.3 * l})`);
    g.addColorStop(0.35, `rgba(255,160,70,${0.13 + 0.1 * l})`);
    g.addColorStop(1, 'rgba(255,140,50,0)');
    y.fillStyle = g;
    y.fillRect(px - R * 3, py - R * 3, R * 6, R * 6);
    const n = 26 + l * 170;
    for (let k = 0; k < n; k++) {
      const e = 0.5 + r() * 0.9,
        w = Math.abs(gs()) * 1.25,
        an = r() * 6.283,
        arm = r() < 0.4 ? Math.round(an / 1.047) * 1.047 + gs() * 0.12 : an;
      y.fillStyle =
        r() < 0.82 ? `rgba(255,${(196 + r() * 44) | 0},${(120 + r() * 70) | 0},${0.5 + r() * 0.5})` : `rgba(210,226,255,${0.4 + r() * 0.4})`;
      y.fillRect(px + Math.cos(arm) * w * R, py + Math.sin(arm) * w * R * 0.8, e, e);
    }
    y.fillStyle = 'rgba(255,240,205,.95)';
    y.beginPath();
    y.arc(px, py, 1.3 + l * 1.8, 0, 7);
    y.fill();
  });
  const g = x.createRadialGradient(W * 0.5, H * 0.52, H * 0.42, W * 0.5, H * 0.52, W * 0.66);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,.72)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  // popisky krajů, vlaky, hlavička
  let h = '';
  KRAJE.forEach(k => {
    const [a, b] = project(k.lat!, k.lon!),
      on = svit[KRAJE.indexOf(k)] > 0;
    h += `<div class="kr" style="left:${X(a)}px;top:${Y(b)}px;${on ? '' : 'color:#b4bfd4;'}"><span>${k.cs}</span><div class="r">${k.vec.map(q => `<div class="v">${vec(q)}</div>`).join('')}</div><small>${k.ik}</small></div>`;
  });
  const vl = (t: P[], k: number, i: string, s: string, bad = '', dy = -17) => {
    const q = t[Math.floor((t.length - 1) * k)];
    h += `<div class="vl ${bad}" style="left:${q[0]}px;top:${q[1] + dy}px">${ic(i)}${s}</div>`;
  };
  vl(tr[2], 0.45, 'vlak', 'uhlí 40 t');
  vl(tr[25], 0.42, 'vlak', 'bavlna 25 t');
  vl(tr[19], 0.5, 'skull', 'přepadení', 'bad');
  h += `<div class="pl" style="position:absolute;left:16px;top:14px;padding:9px 16px;border-radius:4px"><div style="font:26px 'Russo One';letter-spacing:.06em;color:#f1e2b0">ROZSVIŤ SVAZ</div><div style="font:16px 'PT Mono';color:#cbbd92;margin-top:3px">${Object.keys(LIT).length} měst z ${CITIES.length}</div></div>`;
  host.insertAdjacentHTML('beforeend', h + NAVRH);
}
