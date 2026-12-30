// Podzemí velkých měst: každý druh jde postavit, všechno je dosažitelné a srdce je až za vodou.
import { DRUHY_P, mestaP, podzemiM, RTP_CS, type DruhP } from '../../src/data/podzemi';
import { pudorysP, vodyP } from '../../src/world/podzemi';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { IC } from '../../src/ui/icons.gen';
import { PROPS } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
let zle = 0;
const chyba = (t: string) => (zle++, console.log('CHYBA ' + t));
const D = Object.keys(DRUHY_P) as DruhP[],
  vypis = process.argv.includes('kresli');
const POCET: Record<string, number> = {};
for (const m of mestaP()) POCET[podzemiM(m)!] = (POCET[podzemiM(m)!] || 0) + 1;
console.log(`měst s podzemím: ${mestaP().length}`, JSON.stringify(POCET));
for (const d of D) {
  const P = DRUHY_P[d];
  if (!POCET[d]) chyba(d + ': není v žádném městě');
  for (const i of [P.ic, P.dar.ic]) if (!(IC as any)[i]) chyba(`${d}: ikona ${i}`);
  for (const [i] of [...P.srdce.vec, ...(P.dar.den ? [P.dar.den] : [])]) if (!ITEMS[i]) chyba(`${d}: věc ${i}`);
  for (const [f] of P.kdo) if (!FOES[f]) chyba(`${d}: soupeř ${f}`);
  if (!(PROPS as any)['ps_' + d]) chyba(`${d}: chybí srdce`);
  const t0 = performance.now(),
    pocty: number[] = [];
  for (let s = 1; s <= 14; s++) {
    const T = pudorysP(d, s * 977),
      seno = new Map<string, Set<string>>(),
      par = (a: string, b: string) => (seno.get(a) || seno.set(a, new Set()).get(a)!).add(b);
    for (const p of [...T.doors, ...(T.volne || [])]) {
      par(p[0], p[1]);
      par(p[1], p[0]);
      // dvojice se musí opravdu dotýkat
      let dotyk = 0;
      T.rows.forEach((r, z) =>
        [...r].forEach((c, x) =>
          (c === p[0] && (r[x + 1] === p[1] || T.rows[z + 1]?.[x] === p[1])) || (c === p[1] && (r[x + 1] === p[0] || T.rows[z + 1]?.[x] === p[0]))
            ? dotyk++
            : 0
        )
      );
      if (!dotyk) chyba(`${d}/${s}: ${p} se nedotýká`);
    }
    const kam = (bez?: string) => {
      const V = new Set(['0']),
        Q = ['0'];
      while (Q.length) for (const n of seno.get(Q.pop()!) || []) if (n !== bez && !V.has(n)) (V.add(n), Q.push(n));
      return V;
    };
    const vse = kam(),
      voda = Object.keys(T.map).find(k => T.map[k] === 'p_voda')!,
      sr = Object.keys(T.map).find(k => (T.map[k] as string) === `p_${d}3`)!,
      bezV = kam(voda);
    for (const k of Object.keys(T.map)) {
      if (['X'].includes(k)) continue;
      if (!vse.has(k)) chyba(`${d}/${s}: ${k} (${T.map[k]}) je odříznutá`);
      // krk mezi vodou a srdcem za vodu patří
      if (k !== voda && k !== sr && !bezV.has(k) && ![...(seno.get(k) || [])].every(q => q === voda || q === sr))
        chyba(`${d}/${s}: ${k} (${T.map[k]}) je až za vodou`);
      if (!(RTP_CS as any)[T.map[k]] && !['schody', 'skala'].includes(T.map[k])) chyba('jméno ' + T.map[k]);
    }
    if (bezV.has(sr)) chyba(`${d}/${s}: srdce jde obejít`);
    pocty.push(Object.keys(T.map).length);
    if (vypis && s === 1) console.log(d + '\n' + T.rows.map(r => r.replace(/X/g, '·')).join('\n'));
    if (s <= 5) {
      const b: any = {
          id: 3,
          kind: 'p9',
          x: 10,
          z: 10,
          dir: s & 1,
          L: 16,
          D: 11,
          floors: 9,
          tpl: [T],
          secW: 16,
          seed: 5,
          ruin: 0.3,
          no: 4,
          pod: [T, T],
          podz: { sec: 0, d },
          styl: 'sever'
        },
        F = new Floor(b, 0, -2, s * 31, { own: new Set(), fixed: {}, pz: s & 1 ? {} : { sv: 1, vo: 1 } } as any);
      for (const k of ['z0', 'z1', 'z2', 'stroj', 'cerp', 'srdce']) if (!F.body?.[k]) chyba(`${d}/${s}: chybí ${k}`);
      // od schodů se dá dojít ke všemu, co hráč potřebuje
      const od = F.up!.at,
        cile = ['z0', 'z1', 'z2', 'stroj', 'cerp', ...(s & 1 ? [] : ['srdce'])];
      for (const k of cile) {
        const q = F.body?.[k];
        if (!q) continue;
        const C: [number, number][] = [];
        for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const p: [number, number] = [Math.floor(q[0]) + x, Math.floor(q[1]) + z]; if (F.lvl.in(...p) && F.lvl.free(...p)) C.push(p); } // prettier-ignore
        if (!C.length || !F.lvl.path(od, C, { shut: true, max: 20000 } as any)) chyba(`${d}/${s}: k „${k}“ se nedá dojít`);
      }
      if (s & 1 && F.body?.srdce) {
        const q = F.body.srdce,
          C: [number, number][] = [];
        for (let x = -2; x <= 2; x++) for (let z = -2; z <= 3; z++) { const p: [number, number] = [Math.floor(q[0]) + x, Math.floor(q[1]) + z]; if (F.lvl.in(...p) && F.room(...p)?.id === F.room(Math.floor(q[0]), Math.floor(q[1]))?.id && F.lvl.free(...p)) C.push(p); } // prettier-ignore
        if (F.lvl.path(od, C, { shut: true, max: 20000 } as any)) chyba(`${d}/${s}: k srdci se dá dojít přes vodu`);
      }
      F.dispose();
      // co hráč dole udělá, to nepřestaví zbytek patra: schránky, stroje i žebříky stojí, kde stály
      const stav = (pz: any) => {
        const G = new Floor(b, 0, -2, s * 31, { own: new Set(), fixed: {}, pz } as any),
          vo = G.rooms.find(r => (r.type as string) === 'p_voda')!.id,
          o = {
            veci: G.puts.filter(p => p.room !== vo).map(p => `${p.k}${p.x};${p.z};${p.ry.toFixed(2)}`),
            boxy: G.lvl.boxes.filter(q => q.room !== vo).map(q => q.id),
            nove: G.lvl.boxes.filter(q => q.room === vo).length,
            kanal: vodyP(G)
              .tece.filter(q => (q.R.type as string) === 'p_stoky3')
              .flatMap(q => q.c)
          };
        if (d === 'stoky') {
          const R = G.rooms.find(r => (r.type as string) === 'p_stoky3')!,
            K = o.kanal;
          // voda pod loďkami někam teče: aspoň k jedné zdi, a nejde po ní chodit
          if (!K.length || !K.some(([x, z]) => (x === R.x0 && G.lvl.edge(x, z, -1, 0) === 1) || G.lvl.edge(x, z, 1, 0) === 1))
            chyba(`${d}/${s}: přístav je louže uprostřed podlahy`);
          if (K.some(([x, z]) => G.lvl.free(x, z))) chyba(`${d}/${s}: po vodě v přístavu se dá chodit`);
        }
        G.dispose();
        return o;
      };
      const A = stav({});
      for (const pz of [{ sv: 1 }, { sv: 1, vo: 1 }, { sv: 1, vo: 1, sr: 1, o: [0, 1, 2] }]) {
        const B = stav(pz);
        if (A.veci.join() !== B.veci.join())
          chyba(`${d}/${s}: ${JSON.stringify(pz)} přerovná ${A.veci.filter(q => !B.veci.includes(q)).length} věcí`);
        if (A.boxy.some(q => !B.boxy.includes(q)))
          chyba(`${d}/${s}: ${JSON.stringify(pz)}: zmizelo ${A.boxy.filter(q => !B.boxy.includes(q)).length} schránek`);
      }
    }
  }
  console.log(`${d.padEnd(10)} místností ${Math.min(...pocty)}–${Math.max(...pocty)}, ${((performance.now() - t0) / 14).toFixed(0)} ms na jedno`);
}
console.log(zle ? `chyb: ${zle}` : 'podzemí v pořádku');
if (zle) process.exitCode = 1;
