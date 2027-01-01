// Pohled z očí: každý dům má i stěny, které shora vidět nejsou, klávesy vedou rovně za nosem a po příchodu se nekouká do zdi.
//   npm run test:zady
import type * as THREE from 'three';
import { nova, over, konec } from './svet';
import { CITIES } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { GB } from '../../src/render/geo';
import { addProp, PROPS, PropKind } from '../../src/world/props';
import { skorapka } from '../../src/world/domy3d';
import { Floor } from '../../src/world/interior';
import { zada } from '../../src/world/zady';
import { kamKoukat, krokZOci, otoc, smerZOci, stujZOci, Z } from '../../src/game/zoci';
import { sklon, volby } from '../../src/core/volby';
import type { Bld } from '../../src/world/panelak';

nova('vorkuta', 5);
/** Domy, které jsou hotové dokola už samy, nebo k nim ze zadu nejde dojít. */
const BEZ_ZAD = new Set(['jurta', 'bunkr', 'lod']);

/** Bod, který není číslo, nebo plocha bez směru (ta ve hře svítí bíle). */
const rozbite = (g: THREE.BufferGeometry) => {
  const P = g.attributes.position.array as Float32Array,
    N = g.attributes.normal.array as Float32Array;
  for (let i = 0; i < P.length; i += 9) {
    const [ux, uy, uz, wx, wy, wz] = [
        P[i + 3] - P[i],
        P[i + 4] - P[i + 1],
        P[i + 5] - P[i + 2],
        P[i + 6] - P[i],
        P[i + 7] - P[i + 1],
        P[i + 8] - P[i + 2]
      ],
      velka = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
    if (velka !== velka) return true;
    for (const k of [0, 3, 6]) if (velka > 1e-4 && !(Math.hypot(N[i + k], N[i + k + 1], N[i + k + 2]) > 0.5)) return true;
  }
  return false;
};

// ——— zadní stěny ———
// od každého druhu domu v každém kraji jich stačí pár, ale ze všech měst: kraje mají vlastní výzdobu
{
  const [cast, zKolika] = (process.env.CAST || '1/1').split('/').map(Number),
    bez = new Map<string, number>(),
    bylo = new Map<string, number>(),
    pad = new Set<string>(),
    nan = new Set<string>(),
    dira: string[] = [];
  /** Dům, který si zadek staví sám: je aspoň z 60 % délky vidět plocha otočená dozadu? */
  const kryje = (g: THREE.BufferGeometry, L: number) => {
    const P = g.attributes.position.array as Float32Array,
      N = g.attributes.normal.array as Float32Array,
      kus = new Set<number>();
    for (let i = 0; i < P.length; i += 9) {
      if (N[i + 2] > -0.5 || P[i + 2] > 3) continue;
      const X = [P[i], P[i + 3], P[i + 6]],
        Y = [P[i + 1], P[i + 4], P[i + 7]];
      if (Math.max(...Y) < 1 || Math.min(...Y) > 2) continue;
      for (let x = Math.floor(Math.min(...X) * 2); x < Math.max(...X) * 2; x++) kus.add(x);
    }
    return kus.size >= L * 2 * 0.6;
  };
  let n = 0,
    sOkny = 0;
  for (const C of CITIES.filter((_, i) => i % zKolika === cast - 1)) {
    const E = postav(nove(C.id)),
      zima = E.biome.snow > 0.5;
    for (const b of E.blds) {
      const k = [b.kind, b.styl ?? '-', b.vez != null ? 'vez' : ''].join(' ').trim();
      if ((bylo.get(k) || 0) >= (/^(p5|p9|vez|stalinka|mestan|drevak)/.test(k) ? 7 : 30)) continue;
      bylo.set(k, (bylo.get(k) || 0) + 1);
      n++;
      const kde = `${C.id} ${b.id} ${k}`,
        lic = skorapka(b as Bld, zima).g.build();
      if (rozbite(lic)) nan.add(kde);
      let q: ReturnType<typeof zada> = null;
      try {
        q = zada(b as Bld, zima, lic);
      } catch (e) {
        pad.add(k + ': ' + String((e as Error).message).slice(0, 80));
        continue;
      }
      if (!q) {
        if (!BEZ_ZAD.has(b.kind) && !kryje(lic, b.L)) bez.set(k, (bez.get(k) || 0) + 1);
        continue;
      }
      if (rozbite(q.g)) nan.add(kde + ' vzadu');
      if (q.wins.length) sOkny++;
      // zadní stěna musí být dlouhá jako dům a vyšší než člověk (komín a věž už má dům sám)
      q.g.computeBoundingBox();
      const a = q.g.boundingBox!,
        del = (a.max.x - a.min.x) / b.L;
      if (del < 0.95 || a.max.y < 2.4) dira.push(`${kde}: délka ${del.toFixed(2)}, výška ${a.max.y.toFixed(1)} m`);
    }
  }
  over(n > 300 / zKolika && sOkny > n / 4, `domů na zkoušku: ${n}, se svítícími okny vzadu ${sOkny}`);
  over(!pad.size, 'zadní stěna se postaví vždycky ' + [...pad].slice(0, 4).join(' | '));
  over(!nan.size, 'domy nemají rozbité body ' + [...nan].slice(0, 6).join(' | '));
  over(!bez.size, 'bez zadní stěny: ' + [...bez].map(q => q.join(' ')).join(', '));
  over(!dira.length, `zadní stěna sedí na dům, špatně ${dira.length}: ` + dira.slice(0, 6).join(' | '));
}
// ——— předměty ———
{
  const zle = new Set<string>(),
    K = Object.keys(PROPS) as PropKind[];
  for (const k of K)
    for (const s of [1, 77]) {
      const g = new GB(s);
      addProp(g, k, s);
      if (rozbite(g.build())) zle.add(k);
    }
  over(K.length > 500 && !zle.size, `předměty nemají rozbité plochy: ${K.length} druhů ` + [...zle].join(', '));
}
// ——— sklon kamery, když se hráč nedívá z očí ———
{
  const bylo = [volby.shora, volby.naklon] as const,
    T: [0 | 1 | 2 | undefined, 0 | 1 | undefined, number][] = [
      [undefined, undefined, 0],
      [0, 1, 0],
      [1, 0, 1],
      [2, 0, 0],
      [2, 1, 1],
      [2, undefined, 0]
    ],
    zle = T.filter(([a, b, c]) => (([volby.shora, volby.naklon] = [a, b]), sklon() !== c));
  over(!zle.length, 'boj a stavění mají svůj sklon ' + JSON.stringify(zle));
  [volby.shora, volby.naklon] = bylo;
}

// ——— hlava a nohy ———
{
  const y0 = Z.yaw;
  Z.yaw = 0;
  Z.pit = 0;
  otoc(100, 0);
  over(Z.yaw < -0.1, 'myš doprava točí hlavu doprava');
  for (let i = 0; i < 60; i++) otoc(0, -200);
  const nahoru = Z.pit;
  for (let i = 0; i < 90; i++) otoc(0, 200);
  over(
    nahoru > 1.1 && nahoru < Math.PI / 2 && Z.pit < -1.1 && Z.pit > -Math.PI / 2,
    `hlava se nepřetočí: ${Z.pit.toFixed(2)} až ${nahoru.toFixed(2)}`
  );
  // klávesy po mřížce musí i v lichém směru vést rovně tam, kam se hráč dívá
  const zle: string[] = [];
  for (let i = 0; i < 48; i++)
    for (const [u, r, kam] of [
      [1, 0, 0],
      [-1, 0, Math.PI],
      [0, 1, -Math.PI / 2],
      [0, -1, Math.PI / 2],
      [1, 1, -Math.PI / 4]
    ]) {
      Z.yaw = (i * Math.PI) / 24 - Math.PI + 0.03;
      stujZOci();
      let x = 0,
        z = 0,
        bok = 0;
      const a = Z.yaw + kam,
        sx = Math.sin(a),
        sz = Math.cos(a);
      for (let k = 0; k < 24; k++) {
        const [q] = smerZOci(u, r);
        krokZOci(q, u, r);
        x += q[0];
        z += q[1];
        bok = Math.max(bok, Math.abs(x * sz - z * sx));
      }
      if (bok > 1 || x * sx + z * sz < 20)
        zle.push(`${Z.yaw.toFixed(2)}/${u},${r}: stranou ${bok.toFixed(1)}, dopředu ${(x * sx + z * sz).toFixed(1)}`);
    }
  over(!zle.length, 'chodí se rovně za nosem ' + zle.slice(0, 4).join(' | '));
  Z.yaw = y0;
}

// ——— kam se podívat po příchodu a co je vidět ———
{
  const E = postav(nove('vorkuta')),
    F = new Floor(
      E.blds.find(b => b.kind === 'p5' || b.kind === 'p9')!,
      0,
      1,
      5,
      { kraj: 'sever', own: new Set([1]) }
    ),
    L = F.lvl,
    zle: string[] = [];
  let n = 0,
    otocil = 0;
  for (let x = L.ox; x < L.ox + L.w; x++)
    for (let z = L.oz; z < L.oz + L.h; z++) {
      if (!L.free(x, z)) continue;
      for (const tr of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const [px, pz] = [x + 0.5, z + 0.5],
          kam = kamKoukat({ lvl: L } as never, px, pz, tr),
          vidi = (a: number, d: number) => L.volnyPohled(px, pz, px + Math.sin(a) * d, pz + Math.cos(a) * d, 0, 0);
        n++;
        if (Math.abs(kam - tr) > 0.01) otocil++;
        // kdo stojí nosem ke zdi, ten se otočí, pokud je kam
        const nekam = [0, 1, 2, 3, 4, 5, 6, 7].some(i => vidi((i * Math.PI) / 4, 2));
        if (nekam && !vidi(kam, 1)) zle.push(`${x},${z} z ${tr.toFixed(1)} na ${kam.toFixed(1)}`);
        // a kdo má před sebou místo, toho hra neotáčí
        if (vidi(tr, 2) && Math.abs(kam - tr) > 0.01) zle.push(`${x},${z} zbytečně z ${tr.toFixed(1)}`);
      }
    }
  over(n > 200 && otocil > 20, `doma ${n} postojů, ${otocil} u zdi`);
  over(!zle.length, 'po příchodu se nekouká do zdi ' + zle.slice(0, 5).join(' | '));
  // zdí vidět není, otevřenými dveřmi ano
  const D = L.doors.filter(d => d.side === 'N' && !d.brick);
  let skrz = 0,
    zed = 0;
  for (const d of D) {
    const [x, z] = [d.x + 0.5, d.z + 0.5],
      bylo = d.open;
    F.setDoor(d, true);
    if (L.volnyPohled(x, z, x, z - 1, 0, 9)) skrz++;
    F.setDoor(d, false);
    if (!L.volnyPohled(x, z, x, z - 1, 0, 9)) zed++;
    F.setDoor(d, bylo);
  }
  over(D.length > 0 && skrz === D.length && zed === D.length, `dveře: otevřenými vidět ${skrz}, zavřenými ne ${zed} z ${D.length}`);
}
konec();
