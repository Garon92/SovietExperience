// Plánovač výroby: kolik strojů, surovin a proudu stojí tolik a tolik kusů za minutu. A co dvůr brzdí.
import type { Mach } from '../core/state';
import type { Yard } from './yard';
import type { Rec, Stavba } from '../data/vyroba';
import { STAVBY, PORADI, MODULY, RUCNE, LAZEN } from '../data/vyroba';
import { S } from '../core/state';
import { ITEMS } from '../data/items';
import { mazlicek, rid, umiStavet } from './yard';
import { vazne, zatimNe } from './odjinud';
export interface Radek {
  i: string;
  /** kusů za minutu */ n: number;
  /** jak hluboko v řetězu */ h: number;
  k?: Stavba;
  r?: Rec;
  /** kolik strojů je potřeba a kolik jich tu na to stojí */ s: number;
  mam: number;
  kw: number;
  kour: number;
  /** stroj ještě není vyzkoumaný */ zam?: boolean;
  /** teď kvůli počasí stojí: na co čeká */ ceka?: string;
  /** samo se to nedělá, vzniká to vedle něčeho jiného: v čem a vedle čeho */ vedle?: { k: Stavba; out: string };
}
export interface Plan {
  L: Radek[];
  /** co při tom vznikne navíc a musí mít kam téct: kusů za minutu */ vedl: [string, number][];
  kw: number;
  kour: number;
  /** kolik proudu chce lázeň, aby se vůbec rozjela. Průměr na to nestačí */ lazen?: number;
  /** co se sází jednou, když se stroj zakládá: věc, kolik kusů a pro kolik kterých strojů. Co už někde roste, to se nepočítá */ sadba: [
    string,
    number,
    Stavba,
    number
  ][];
}
/** Kolik strojů to chce, když jich nový dá za minutu `n`. Napřed se naplno využije, co stojí; na zbytek přijdou stroje jako ty ostatní,
 * jen bez mazlíčka, ten je na dvoře jediný. */
const kolikS = (Y: Yard, k: Stavba, r: Rec, n: number, lide: number) => {
  const M = stroje(Y, k, r),
    da = n / lide,
    dal = (m: Mach) => (Y.davky(m) * Y.zVarky(m)) / r.n,
    ma = M.reduce((a, m) => a + dal(m), 0);
  if (!M.length) return da / ((Y.tempoNove(k, r.h) * Y.zNove(k, r)) / r.n);
  if (da <= ma) return (M.length * da) / ma;
  return M.length + (da - ma) / (M.reduce((a, m) => a + dal(m) / mazlicek(m), 0) / M.length);
};
const stroje = (Y: Yard, k: Stavba, r: Rec) =>
  Y.y.m.filter(m => {
    const q = m.k === k && m.hp > 0 ? Y.rec(m) : undefined;
    return !!q && rid(q) === rid(r);
  });
/** Jede stroj v tomhle ročním období? Tavič chce sníh, pole teplo. */
export const jedeTed = (Y: Yard, k: Stavba) => (k === 'tavic' ? Y.env.snih : k !== 'pole' || (Y.env.obd > 0 && !Y.env.spi));
/** Čím se věc v tomhle kraji dělá: přednost má to, co už stojí, pak to, co jde postavit. `vedle` = hledá se, u čeho vzniká navíc. */
export function cimSeDela(Y: Yard, i: string, vedle = false): { k: Stavba; r: Rec; zam: boolean } | null {
  let o: { k: Stavba; r: Rec; zam: boolean; b: number } | null = null;
  for (const k of PORADI) {
    const d = STAVBY[k]!;
    if (!d.recs) continue;
    for (const r of d.recs) {
      if ((vedle ? r.b?.[0] : r.out) !== i || (r.kr && !r.kr.includes(Y.c.kraj || ''))) continue;
      if (r.h && !Y.heaps.some(h => h.k === r.h)) continue;
      const zam = !umiStavet(k) || (!!r.v && !S.vyz.includes(r.v)) || !Y.umim([{ ...r, h: undefined }]).length,
        // z domácího napřed: recept na věc odjinud se nabídne, až když jiný není
        dalek = r.in.some(([j]) => ITEMS[j].jen && ITEMS[j].jen !== Y.c.kraj) ? 3 : 0,
        // co teď kvůli počasí stojí, to se poradí, až když nic jiného není
        b = (jedeTed(Y, k) ? stroje(Y, k, r).length * 10 : -40) + (zam ? 0 : 5) + (k === 'rypadlo' ? 2 : 1) - dalek;
      if (!o || b > o.b) o = { k, r, zam, b };
    }
  }
  return o;
}
/** Co všechno jde na dvoře vyrobit, od surovin po raketu. */
export const vyrobky = (Y: Yard): string[] => {
  const o = new Set<string>();
  for (const k of PORADI)
    for (const r of STAVBY[k]!.recs || []) {
      if (r.out && !o.has(r.out) && cimSeDela(Y, r.out)) o.add(r.out);
      if (r.b && !o.has(r.b[0]) && cimSeDela(Y, r.b[0], true)) o.add(r.b[0]);
    }
  return [...o];
};
export function spocitej(Y: Yard, cil: string, zaMin: number, lide = 1): Plan {
  const need = new Map<string, { n: number; h: number }>(),
    dela = new Map<string, ReturnType<typeof cimSeDela>>(),
    pridej = (i: string, n: number, h: number, cesta: string[]) => {
      const q = need.get(i);
      if (q) {
        q.n += n;
        q.h = Math.max(q.h, h);
      } else need.set(i, { n, h });
      if (cesta.includes(i) || h > 14) return;
      if (!dela.has(i)) dela.set(i, cimSeDela(Y, i));
      const d = dela.get(i);
      if (!d) return;
      // zboží, které v tomhle kraji nevznikne ani z ničeho, se vozí: stroje na něj by neměly z čeho dělat
      if (cesta.length && !stroje(Y, d.k, d.r).length && vazne(i, Y.c.kraj)?.i === i && !zatimNe(i, Y.c.kraj)) return void dela.set(i, null);
      const nav = 1 + navicPrumer(Y, d.k, d.r);
      for (const [j, k] of Y.vstupyR(d.k, d.r)) pridej(j, (n * k) / d.r.n / nav, h + 1, [...cesta, i]);
    };
  pridej(cil, zaMin, 0, []);
  // co samo nikdo nedělá, ale vzniká to vedle něčeho: hlavní věci se udělá víc a její přebytek pak musí mít kam téct
  const vedle = new Map<string, { k: Stavba; out: string }>(),
    navic = new Map<string, number>(),
    zkus = new Set<string>(),
    vznikne = (i: string) =>
      [...need].reduce((a, [j, q]) => {
        const d = dela.get(j);
        return d?.r.b?.[0] === i ? a + (q.n / d.r.n / (1 + navicPrumer(Y, d.k, d.r))) * d.r.b[1] : a;
      }, 0);
  for (let kolo = 0; kolo < 8; kolo++) {
    const i = [...need.keys()].find(i => !dela.get(i) && !zkus.has(i) && cimSeDela(Y, i, true));
    if (!i) break;
    zkus.add(i);
    const z = cimSeDela(Y, i, true)!,
      uz = dela.get(z.r.out),
      q = need.get(i)!;
    // hlavní věc už se v plánu dělá jinak: druhý postup k ní nejde přimíchat
    if (need.has(z.r.out) && uz?.r !== z.r) continue;
    vedle.set(i, { k: z.k, out: z.r.out });
    const chybi = q.n - vznikne(i);
    if (chybi < 0.01) continue;
    const kusu = (chybi / z.r.b![1]) * z.r.n * (1 + navicPrumer(Y, z.k, z.r));
    dela.set(z.r.out, z);
    navic.set(z.r.out, (navic.get(z.r.out) || 0) + kusu);
    // co si hráč vybral sám, to se počítá, i když se suroviny vozí; jinak platí totéž, co pro všechno ostatní
    const bylo = need.get(z.r.out)?.n || 0;
    pridej(z.r.out, kusu, q.h + 1, i === cil ? [] : [i]);
    if (!dela.get(z.r.out)) {
      if (bylo) need.get(z.r.out)!.n = bylo;
      else need.delete(z.r.out);
      vedle.delete(i);
      navic.delete(z.r.out);
    }
  }
  const L: Radek[] = [...need].map(([i, q]) => {
    const d = dela.get(i);
    if (!d) return { i, n: q.n, h: q.h, s: 0, mam: 0, kw: 0, kour: 0, vedle: vedle.get(i) };
    const M = stroje(Y, d.k, d.r),
      s = kolikS(Y, d.k, d.r, q.n / ((60 / d.r.t) * d.r.n), lide),
      D = STAVBY[d.k]!,
      kw1 = M.length ? M.reduce((a, m) => a + Y.kwOf(m), 0) / M.length : Y.kwOf({ k: d.k } as Mach),
      // moduly i Naplno mění kouř stejně, jako když stroj doopravdy jede
      kour1 = M.length ? M.reduce((a, m) => a + Y.dym(m), 0) / M.length : (D.kour || 0) * (S.vyz.includes('filtry') ? 0.5 : 1);
    return {
      i,
      n: q.n,
      h: q.h,
      k: d.k,
      r: d.r,
      s,
      mam: M.length,
      kw: s * kw1,
      kour: s * kour1,
      zam: d.zam,
      ceka: jedeTed(Y, d.k) ? undefined : d.k === 'tavic' ? 'čeká na sníh' : 'v zimě neroste'
    };
  });
  // vedlejší produkty: co z nich plán sám spotřebuje, to se odečte
  const V = new Map<string, number>();
  // modul výtěžku přidává jen hlavní věc: vedlejší se počítá z dávek, ne z kusů
  for (const q of L) if (q.r?.b) V.set(q.r.b[0], (V.get(q.r.b[0]) || 0) + (q.n / q.r.n / (1 + navicPrumer(Y, q.k!, q.r))) * q.r.b[1]);
  const vedl = [...[...V].map(([i, n]) => [i, n - (need.get(i)?.n || 0)] as [string, number]), ...navic].filter(q => q[1] > 0.05),
    // co se do nového stroje sází jednou a pak už v něm roste
    sadba = L.flatMap(q => {
      const n = Math.max(q.s > 0 ? 1 : 0, Math.ceil(q.s - 0.02)) - q.mam;
      return n > 0 && q.k ? (q.r?.z || []).map(([i, k]) => [i, k * n, q.k!, n] as [string, number, Stavba, number]) : [];
    });
  L.sort((a, b) => a.h - b.h || b.n - a.n);
  // lázeň se rozjede, jen když na ni najednou zbude dost: jede-li desetinu času, průměr vypadá desetkrát menší
  const lazen = L.filter(q => q.k === 'elektrolyza').map(q =>
    Math.ceil(LAZEN.sat * (q.mam ? Math.max(...stroje(Y, q.k!, q.r!).map(m => Y.kwOf(m))) : Y.kwOf({ k: 'elektrolyza' } as Mach)))
  )[0];
  return { L, vedl, sadba, lazen, kw: L.reduce((a, q) => a + q.kw, 0), kour: L.reduce((a, q) => a + q.kour, 0) };
}
/** O kolik víc kusů je z jedné dávky, než říká recept: kombajn, podzim, hnojivo a moduly. Rychlejší stroj jich udělá víc, tak má i větší slovo. */
const navicPrumer = (Y: Yard, k: Stavba, r: Rec) => {
  const M = stroje(Y, k, r),
    d = M.reduce((a, m) => a + Y.davky(m), 0);
  return (d > 0 ? M.reduce((a, m) => a + Y.davky(m) * Y.zVarky(m), 0) / d : Y.zNove(k, r)) / r.n - 1;
};
// ——— co brzdí ———
export interface Brzda {
  k: Stavba;
  out: string;
  n: number;
  /** průměrné vytížení */ use: number;
  /** nejčastější důvod: 'ceka:věc', 'vedl:věc' (přebytek nemá kam téct), 'plno', 'stoji', 'proud', 'rozbity', 'konec' */ proc: string;
  /** kterého se to týká nejvíc: sem se dá skočit */ kde: { x: number; z: number; m?: Mach };
  /** proč který stojí, od nejčastějšího: kolik strojů a na kterém je to nejvíc vidět */ duv: { proc: string; n: number; kde: Brzda['kde'] }[];
}
/** Skupiny strojů, které stojí víc, než je zdravé, od nejhorší. */
export function brzdy(Y: Yard): Brzda[] {
  const G = new Map<string, Mach[]>();
  for (const m of Y.y.m) {
    const d = STAVBY[m.k as Stavba];
    if (!d || (!d.recs?.some(r => r.out) && m.k !== 'ustav')) continue;
    const k = m.k + '|' + (Y.rec(m)?.out || '');
    (G.get(k) || G.set(k, []).get(k)!).push(m);
  }
  const o: Brzda[] = [];
  for (const [q, M] of G) {
    const [k, out] = q.split('|'),
      use = M.reduce((a, m) => a + (Y.rt.get(m)?.use || 0), 0) / M.length,
      c = new Map<string, number>();
    const proc = (m: Mach) => {
      const r = Y.rt.get(m)!,
        malo = !!STAVBY[k as Stavba]!.kw && Y.satM(m) < 0.95;
      return m.hp <= 0
        ? 'rozbity'
        : // co stojí na povel, to nic nebrzdí
          r.us === 'vypnuto'
          ? ''
          : r.us === 'ceka'
            ? 'ceka:' + r.um
            : r.us === 'jede'
              ? malo
                ? 'proud'
                : ''
              : r.us === 'plno' && r.um
                ? 'vedl:' + r.um
                : r.us;
    };
    for (const m of M) {
      const p = proc(m);
      if (p) c.set(p, (c.get(p) || 0) + 1 - (Y.rt.get(m)!.use || 0) * 0.5);
    }
    const p = [...c].sort((a, b) => b[1] - a[1])[0];
    if (!p || (use > 0.75 && p[0] !== 'proud')) continue;
    // každý důvod má svoje stroje a ukáže se ten, na kterém je nejvíc vidět
    const duv = [...c]
      .sort((a, b) => b[1] - a[1])
      .map(([d]) => {
        const S = M.filter(m => proc(m) === d).sort((a, b) => (Y.rt.get(a)?.use || 0) - (Y.rt.get(b)?.use || 0));
        return { proc: d, n: S.length, kde: { x: S[0].x, z: S[0].z, m: S[0] } };
      });
    o.push({ k: k as Stavba, out, n: M.length, use, proc: p[0], kde: duv[0].kde, duv });
  }
  // podchod, kterému chybí druhý konec: nic neveze a na první pohled to není vidět
  const P = Y.y.b.filter(b => b.u && !Y.spojeny(b));
  if (P.length)
    o.push({ k: 'podchod' as Stavba, out: '', n: P.length, use: 0, proc: 'konec', kde: P[0], duv: [{ proc: 'konec', n: P.length, kde: P[0] }] });
  return o.sort((a, b) => b.n * (1 - b.use) - a.n * (1 - a.use));
}
/** O kolik věci za minutu víc by stroje spolykaly: počítají se jen ty, které stojí a čekají právě na ni. */
export function hlad(Y: Yard, i: string, lide = 1): number {
  let n = 0;
  for (const m of Y.y.m) {
    const r = Y.rec(m),
      t = Y.rt.get(m);
    // jakou část času na ni stroj čekal, o tolik víc by jí spotřeboval
    const c = t?.du['ceka:' + i] || 0;
    if (!r?.out || m.hp <= 0 || !t || c < 0.03) continue;
    const q = r.in.find(x => x[0] === i);
    if (q) n += (60 / r.t) * q[1] * Y.tempo(m) * lide * (RUCNE + (1 - RUCNE) * (STAVBY[m.k as Stavba]!.kw ? (t.sat ?? 1) : 1)) * c;
  }
  return n;
}
export { MODULY };
