// Popis materiálu předmětu. Všechno nepovinné; shader z toho skládá barvu, vzor, hrboly, oděrky, rez a špínu.
export type Mt = {
  c?: string;
  r?: number;
  m?: number; // barva, drsnost, kov
  t?: number;
  ior?: number;
  thin?: boolean;
  ab?: [number, number, number]; // sklo: propustnost, lom, tenká stěna, pohlcování
  coat?: number;
  coatR?: number; // lak
  c2?: string;
  pat?: number;
  ps?: number | number[];
  pa?: number;
  pc?: number; // vzor: druhá barva, typ, měřítko, síla, kontrast
  b?: number;
  bs?: number | number[];
  ba?: number; // hrboly
  b2?: number;
  bs2?: number;
  ba2?: number; // jemné hrboly
  sh?: number;
  shc?: string; // chlup / sametový okraj
  va?: number; // tónové skvrny
  w?: number;
  wc?: string;
  wr?: number;
  wm?: number; // odřené hrany
  le?: number; // kovový lem po hranách, barva a lesk z wc a wr
  d?: number;
  dc?: string;
  ru?: number;
  sc?: number; // špína, rez, škrábance
  tex?: HTMLCanvasElement;
  tm?: number; // obrázek: 0 přes barvu podle alfy, 1 násobit, 2 výřez
  bt?: HTMLCanvasElement;
  bta?: number; // výškový obrázek
  e?: string;
  ei?: number;
  al?: number; // svit, neprůhlednost
  nofit?: boolean; // nepočítat do výřezu
};
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const hex = (c: string): [number, number, number] => {
  const h = c.replace('#', ''),
    f = h.length === 3 ? [...h].map(x => x + x).join('') : h;
  return [0, 2, 4].map(i => lin(parseInt(f.slice(i, i + 2), 16) / 255)) as any;
};
export const M = (o: Mt): any => o; // any: aby šel rovnou do THREE.Mesh
/** Odvozený materiál. */
export const mod = (a: any, o: Mt): any => ({ ...a, ...o });

export const MW = 14;
const v3 = (v: number | number[] | undefined, d: number) => (v == null ? [d, d, d] : typeof v === 'number' ? [v, v, v] : v);
export function packMats(ms: Mt[], layer: (c: HTMLCanvasElement) => number) {
  const o = new Float32Array(ms.length * MW * 4);
  ms.forEach((m, i) => {
    const e = hex(m.e ?? '#000'),
      ei = m.e ? (m.ei ?? 1) : 0;
    o.set(
      [
        ...hex(m.c ?? '#888'),
        m.r ?? 0.6,
        m.m ?? 0,
        m.t ?? 0,
        m.ior ?? 1.5,
        m.coat ?? 0,
        ...hex(m.c2 ?? m.c ?? '#888'),
        m.pat ?? 0,
        ...v3(m.ps, 4),
        m.pa ?? 1,
        m.b ?? 0,
        m.ba ?? 0.3,
        m.coatR ?? 0.12,
        m.sh ?? 0,
        ...v3(m.bs, 20),
        m.va ?? 0.25,
        m.w ?? 0,
        m.wr ?? 0.45,
        m.wm ?? 1,
        m.d ?? 0.35,
        ...hex(m.wc ?? '#a8a49a'),
        m.ru ?? 0,
        ...hex(m.dc ?? '#2a2118'),
        m.sc ?? 0,
        m.tex ? layer(m.tex) : -1,
        m.tm ?? 0,
        m.bt ? layer(m.bt) : -1,
        m.bta ?? 1,
        e[0] * ei,
        e[1] * ei,
        e[2] * ei,
        m.al ?? 1,
        ...(m.ab ?? [0, 0, 0]),
        m.thin ? 1 : 0,
        ...hex(m.shc ?? '#ffffff'),
        m.pc ?? 0.18,
        m.b2 ?? 0,
        m.bs2 ?? 60,
        m.ba2 ?? 0.15,
        m.le ?? 0
      ],
      i * MW * 4
    );
  });
  return o;
}
