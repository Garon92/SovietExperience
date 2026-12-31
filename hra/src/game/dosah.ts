// Kam stavba dosáhne a na co. Stejná čísla pro kruh na zemi při stavění i pro kartu hotového stroje.
import type { Mach } from '../core/state';
import { slysiPisne, vozimeK, type Yard } from './yard';
import { DOSAH, DRAT, DELO, HLAVEN, KOMBAJN, KULOMET, OPRAVNA, REFLEKTOR, ROZHLAS, STAVBY, VEZ, VOZY, type Stavba } from '../data/vyroba';
import { mn } from '../core/rod';
const kwK = (k: string) => STAVBY[k as Stavba]?.kw || 0,
  zdroj = (k: string) => kwK(k) < 0,
  uzel = (k: string) => k === 'sloup' || zdroj(k),
  /** o kolik dál než střed sahá drát ke strojům: zdroj je větší než sloup */ odKraje = (k: string) => (zdroj(k) ? 1 : 0.5);
/** Dosah od středu stavby, 0 = žádný. */
export function dosahStavby(k: string, hlaven = false): number {
  const R: Record<string, number> = {
    opravna: OPRAVNA.r,
    rozhlas: ROZHLAS.r,
    vozovna: VOZY.r,
    kombajn: KOMBAJN.r,
    reflektor: REFLEKTOR.r,
    kulomet: KULOMET.dost,
    vez: VEZ.dost,
    delo: DELO.dost
  };
  return uzel(k) ? DOSAH + odKraje(k) : (R[k] || 0) * (hlaven ? HLAVEN.dost : 1);
}
/** Kreslení na zem: kruh dosahu (0), rám kolem stroje, na který dosáhne (1), drát k uzlu (2). */
export type Obrys = { t: 0 | 1 | 2; x: number; z: number; a: number; b: number; uhel?: number; slabe?: boolean };
export interface Dosah {
  L: Obrys[];
  /** na co dosáhne, krátce pro lištu */ t: string;
}
type Y = Pick<Yard, 'y' | 'mid' | 'size' | 'rt' | 'def' | 'dojede'>;
/** Co by stavba druhu `k` se středem [x, z] měla v dosahu. `ja` = už stojí. */
export function dosahy(Y: Y, k: string, x: number, z: number, ja?: Mach, /** natočení, když ještě nestojí */ ot = 0): Dosah {
  const r = dosahStavby(k, !!ja?.pr?.hl),
    L: Obrys[] = [],
    kolem = Y.y.m.filter(q => q !== ja),
    d = (q: Mach) => {
      const [a, b] = Y.mid(q);
      return Math.hypot(a - x, b - z);
    },
    pul = (q: { k: string; r?: number }) => Y.size(q.k as Stavba, q.r || 0)[0] / 2,
    ram = (q: Mach) => {
      const [a, b] = Y.mid(q),
        [w, h] = Y.size(q.k as Stavba, q.r);
      L.push({ t: 1, x: a, z: b, a: w / 2 + 0.12, b: h / 2 + 0.12 });
    },
    drat = (q: Mach) => {
      const [a, b] = Y.mid(q);
      L.push({ t: 2, x: (a + x) / 2, z: (b + z) / 2, a: 0.06, b: d(q) / 2, uhel: Math.atan2(a - x, b - z) });
    },
    /** dosah stejných staveb opodál, ať je vidět, kde už pokryto je */
    sousedi = (ktere: (q: Mach) => boolean, dal: number) => {
      for (const q of kolem)
        if (q.hp > 0 && ktere(q) && d(q) < dal) {
          const [a, b] = Y.mid(q),
            v = dosahStavby(q.k, !!q.pr?.hl);
          L.push({ t: 0, x: a, z: b, a: v, b: v, slabe: true });
        }
    };
  let t = '';
  if (r) L.push({ t: 0, x, z, a: r, b: r });
  if (uzel(k)) {
    const M = kolem.filter(q => !uzel(q.k) && kwK(q.k) > 0 && d(q) - pul(q) < r),
      // z každé sítě jen nejbližší uzel, tak drát opravdu povede
      S = new Map<number, Mach>();
    for (const q of kolem) {
      if (!uzel(q.k) || q.hp <= 0 || d(q) > DRAT || (zdroj(k) && zdroj(q.k) && d(q) > 4)) continue;
      const n = Y.rt.get(q)?.net ?? -1 - q.id,
        o = S.get(n);
      if (!o || d(q) < d(o)) S.set(n, q);
    }
    M.forEach(ram);
    if (!ja) S.forEach(drat);
    if (!ja) sousedi(q => uzel(q.k), 18);
    const jini = kolem.some(q => uzel(q.k) && q.hp > 0);
    t =
      (M.length ? `dosáhne na ${mn(M.length, 'stroj', 'stroje', 'strojů')}` : 'žádný stroj v dosahu') +
      (S.size > 1
        ? ` · spojí ${mn(S.size, 'síť', 'sítě', 'sítí')}`
        : S.size
          ? ' · napojí se na síť'
          : jini
            ? ' · <span class="no">na další sloup nedosáhne</span>'
            : '');
    return { L, t };
  }
  if (r) {
    const [w0, h0] = Y.size(k as Stavba, ot),
      // vozík nejezdí skrz zdi: dosáhne jen tam, kam se od vozovny dá dojet
      cesta = k === 'vozovna' && new Set(Y.dojede(ja || ({ k, x: Math.round(x - w0 / 2), z: Math.round(z - h0 / 2), r: ot } as Mach)).map(q => q.m)),
      M = kolem.filter(q =>
        k === 'opravna'
          ? d(q) < r
          : k === 'rozhlas'
            ? slysiPisne(q.k) && d(q) <= r + pul(q)
            : cesta
              ? cesta.has(q)
              : k === 'kombajn'
                ? q.k === 'pole' && d(q) <= r
                : k === 'reflektor'
                  ? q.k === 'kulomet' && d(q) <= r + 1e-6
                  : false
      ),
      n = M.length,
      zavreno = cesta ? kolem.filter(q => vozimeK(q.k) && d(q) <= r && !cesta.has(q)).length : 0;
    M.forEach(ram);
    if (!ja) sousedi(q => q.k === k, r * 2.2);
    t =
      k === 'kombajn'
        ? n ? `obslouží ${mn(n, 'pole', 'pole', 'polí')}` : 'žádné pole v dosahu'
        : k === 'reflektor'
          ? n ? `pomůže ${mn(n, 'kulometu', 'kulometům', 'kulometům')}` : 'žádný kulomet v dosahu'
          : k === 'kulomet' || k === 'vez' || k === 'delo'
            ? `dostřelí ${mn(Math.round(r), 'políčko', 'políčka', 'políček')} daleko`
            : n
              ? `${k === 'opravna' ? 'opraví' : k === 'rozhlas' ? 'zrychlí' : 'obslouží'} ${mn(n, 'stroj', 'stroje', 'strojů')}`
              : zavreno ? '' : 'žádný stroj v dosahu'; // prettier-ignore
    if (zavreno)
      t += `${t ? ' · ' : ''}<span class="no">k ${mn(zavreno, 'stroji', 'strojům', 'strojům')} se vozík nedostane, něco stojí v cestě</span>`;
  }
  // stroj na proud: drát k uzlu, ze kterého ho dostane, nebo varování
  if (!ja && kwK(k) > 0) {
    const h = pul({ k }),
      U = kolem
        .filter(q => uzel(q.k) && q.hp > 0)
        .map(q => [d(q) - h - odKraje(q.k), q] as [number, Mach])
        .sort((a, b) => a[0] - b[0]);
    if (U[0]?.[0] < DOSAH) drat(U[0][1]);
    else if (U.length) {
      t += `${t ? ' · ' : ''}<span class="no">proud sem nedosáhne, přidej sloup</span>`;
      sousedi(q => uzel(q.k), 18);
    }
  }
  return { L, t };
}
