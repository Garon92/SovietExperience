// Postavy naruby: obrys se kreslí odvrácenými stranami, takže plocha lícem dovnitř je zvenku černá.
// Každý vzhled se překreslí ze čtyř stran a hledá se, kde je ke kameře nejblíž odvrácený trojúhelník.
import { makeActor, LOOKS, Look } from '../../src/render/actors';
const W = 110,
  H = 190,
  NEJVIC = 0.18;
const TELA = 'vatnik kabat kozich parka bunda zupan natelnik svetr plast oblek chalat uniforma cerkeska monterky maskac'.split(' '),
  HLAVY = 'nic usanka satek cepice helma kukla brigadyrka papacha tubetejka tankukla hornicka furazka turban klobouk kapuce natacky'.split(' ');
const V: Record<string, Look> = { ...LOOKS };
const clovek = (o: object): Look => ({ kind: 'clovek', body: 'svetr', head: 'nic', face: 'oblicej', legs: 'kalhoty', seed: 3, ...o }) as Look;
for (const female of [false, true]) {
  for (const body of TELA) V[`${body}${female ? ' (žena)' : ''}`] = clovek({ body, female });
  for (const head of HLAVY) V[`${head}${female ? ' (žena)' : ''}`] = clovek({ head, female });
}
for (const pack of [true, 'krosna']) V[`na zádech ${pack}`] = clovek({ pack });
for (const vest of [true, 'plat']) V[`vesta ${vest}`] = clovek({ vest });

function podil(look: Look): number {
  let m: any = null;
  makeActor(look, { detail: 2 }).root.traverse((o: any) => {
    if (!m && o.isSkinnedMesh && o.geometry.attributes.position) m = o;
  });
  const p = m.geometry.attributes.position,
    ix = m.geometry.index,
    n = ix ? ix.count : p.count,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.count; i++)
    [p.getX(i), p.getY(i), p.getZ(i)].forEach((x, k) => {
      lo[k] = Math.min(lo[k], x);
      hi[k] = Math.max(hi[k], x);
    });
  const mer = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / (H - 10),
    [cx, cy, cz] = lo.map((x, k) => (x + hi[k]) / 2);
  let zle = 0,
    vse = 0;
  for (let d = 0; d < 4; d++) {
    const a = Math.PI / 4 + (d * Math.PI) / 2 - 0.35,
      [ca, sa, ce, se] = [Math.cos(a), Math.sin(a), Math.cos(0.5), Math.sin(0.5)],
      hl = new Float32Array(W * H).fill(-1e9),
      co = new Int8Array(W * H),
      bod = (i: number) => {
        const x = p.getX(i) - cx,
          y = p.getY(i) - cy,
          z = p.getZ(i) - cz,
          Z = x * sa + z * ca;
        return [(x * ca - z * sa) / mer + W / 2, H / 2 - (y * ce - Z * se) / mer, y * se + Z * ce];
      };
    for (let t = 0; t < n; t += 3) {
      const [A, B, C] = [0, 1, 2].map(k => bod(ix ? ix.getX(t + k) : t + k)),
        S = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if (Math.abs(S) < 1e-6) continue;
      const x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))),
        y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= y1; y++)
        for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= x1; x++) {
          const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / S,
            v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / S,
            w = 1 - u - v;
          if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
          const z = u * A[2] + v * B[2] + w * C[2],
            k = y * W + x;
          if (z <= hl[k]) continue;
          hl[k] = z;
          co[k] = S > 0 ? 1 : 2;
        }
    }
    // jednotlivé body na okrajích se nepočítají, jen souvislý kus 3 × 3
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const k = y * W + x;
        if (!co[k]) continue;
        vse++;
        let c = 0;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (co[k + j * W + i] === 1) c++;
        if (c === 9) zle++;
      }
  }
  return (100 * zle) / vse;
}
let chyb = 0,
  max = 0;
for (const [k, l] of Object.entries(V)) {
  const q = podil(l);
  max = Math.max(max, q);
  if (q <= NEJVIC) continue;
  chyb++;
  console.log(`CHYBA ${k}: naruby ${q.toFixed(2)} % toho, co je vidět`);
}
console.log(`vzhledů ${Object.keys(V).length}, nejvíc naruby ${max.toFixed(2)} %`);
console.log(chyb ? `chyb ${chyb}` : 'OK');
process.exit(chyb ? 1 : 0);
