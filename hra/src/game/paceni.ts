// Vyrážení dveří: čím se do nich jde, z čeho se skládá šance a kolik je dohromady. Stejná čísla má hra, bublina u dveří i okno postavy.
import { S, clamp, has, maNastroj, um } from '../core/state';
import { STROP } from '../core/stesti';

export type Cim = 'pacidlo' | 'sekera' | 'noha';
const CIM: Record<Cim, [string, number]> = { pacidlo: ['páčidlo', 87], sekera: ['sekera', 74], noha: ['noha', 40] };
export function cimPaci(): Cim {
  const h = (i: string) => S.eq.zbran?.i === i || S.eq.zbran2?.i === i || has(S.inv, i) > 0;
  return h('pacidlo') ? 'pacidlo' : h('sekera') ? 'sekera' : 'noha';
}
/** Z čeho se skládá šance na dveře se zámkem `lock`: [popis, body]. */
export function pacRozpis(lock: number, cim = cimPaci()): [string, number][] {
  if (um('tezDvere')) return [['Klepu jednou', 100]];
  if (maNastroj('hladove')) return [['Hladové páčidlo', 100]];
  const o: [string, number][] = [CIM[cim], ['síla', S.a.sil * 6]];
  if (lock) o.push(['pevné dveře', -lock * 17]);
  if (S.dov.tez >= 10) o.push(['těžké zbraně', Math.round(S.dov.tez * 0.25)]);
  return o;
}
export const pacSance = (L: [string, number][]) =>
  Math.round(
    clamp(
      L.reduce((a, x) => a + x[1], 0),
      4,
      um('tezDvere') || maNastroj('hladove') ? 100 : STROP
    )
  );
/** Kolik procent lidí a zvuků za dveřmi hráč uslyší, když k nim přiloží ucho. */
export const sluchDveri = () => Math.min(100, 32 + S.a.roz * 9);
