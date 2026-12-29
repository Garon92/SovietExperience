// Pult „jen tady“: krajová věc se prodává jen ve svém kraji, po troškách a za slušnou cenu. Kdo tam jednou byl, může pro ni posílat řidiče.
import type { Hra } from './base';
import type { City } from '../core/state';
import { S, add, cityS, clamp, dayN, kusy, stat, sviti } from '../core/state';
import { KRAJOVA } from '../data/krajove';
import { MESTO } from '../data/cities';
import { jeMale, obecM } from '../data/mista';
import { cenaKoupe, naCenu, nakladK, obrat, plat, vejde, type Kam } from './obchod';
import { cvic } from './vyvoj';
/** Kolik kusů za den přibude ve středním rozsvíceném městě. Co se spaluje a taví, toho je hodně, stroje jsou po kuse. */
const DENNE: Record<string, number> = {
  vorkut: 110,
  hlaven: 2,
  podvozek: 0.6,
  plat: 3,
  surova: 130,
  bauxit: 120,
  diamant: 1.4,
  lodnik: 0.6,
  lista: 0.6,
  letmotor: 0.4,
  krystal: 2,
  sazenice: 6,
  tryska: 0.6,
  dlbavlna: 80
};
/** Víc dní se na pultu nehromadí. */
const DNI = 5;
/** Podíl podle velikosti: osada, městečko, … velkoměsto. */
const VEL = [0.25, 0.45, 0.7, 1, 1.5, 2.2];
/** Která věc je jen tady; '' = v tomhle kraji nic takového není. */
export const jenTu = (c: City | undefined = cityS()) => KRAJOVA[c?.kraj || '']?.vec || '';
/** Kolik za den přibude v tomhle městě. Zhasnuté město stačí jen na zlomek. */
export function denneJen(c: City): number {
  const i = jenTu(c);
  if (!i) return 0;
  const v = jeMale(c.id) ? 0 : MESTO[obecM(c.id)]?.pop || 1;
  return DENNE[i] * VEL[clamp(v, 0, 5)] * (sviti(c.id) ? 1 : 0.4);
}
export const stropJen = (c: City) => Math.max(1, Math.floor(denneJen(c) * DNI));
type Pult = NonNullable<City['jen']>;
/** Úplně první pult: zásoba na tři dny, a aspoň jeden kus. Nikdo nejede přes půl Svazu nadarmo. */
const novyPult = (za: number): Pult => ({ d: dayN(), n: Math.max(1, za * 3), r: za });
/** Jak to na pultu vypadá právě teď. Co na něm leží, to z něj nezmizí, ani když město zhasne; jen už nepřibývá. */
function pult(c: City): Pult {
  const j = c.jen,
    za = denneJen(c);
  if (!j) return novyPult(za);
  // dokud z něj nikdo nebral a ve městě se nic nezměnilo, leží tam pořád to samé
  if (j.r === za) return { ...j, d: dayN() };
  return { d: dayN(), n: Math.max(j.n, Math.min(stropJen(c), j.n + za * Math.max(0, dayN() - j.d))) };
}
/** Každé ráno se na pulty dá, co za noc přibylo: podle toho, jestli se v tom městě zrovna svítí. */
export function denPultu() {
  for (const c of Object.values(S.cities)) if (jenTu(c)) c.jen = pult(c);
}
/** Kolik kusů tu dnes leží. */
export function zasobaJen(id = S.city): number {
  const c = S.cities[id];
  return c && jenTu(c) ? Math.floor(pult(c).n + 1e-6) : 0;
}
/** Za kolik dní tu bude další celý kus: počítá se i to, co už se nastřádalo. */
export function dalsiJen(id = S.city): number {
  const c = S.cities[id],
    za = c ? denneJen(c) : 0;
  if (!za || !c.jen) return 1;
  const ma = pult(c).n;
  return Math.max(1, Math.ceil((Math.floor(ma + 1e-6) + 1 - ma) / za - 1e-6));
}
/** Odebere z pultu a zapíše, odkdy se zase plní. */
export function odeberJen(id: string, n: number) {
  const c = S.cities[id];
  if (c && jenTu(c)) c.jen = { d: dayN(), n: Math.max(0, pult(c).n - n) };
}
export function koupitJen(G: Hra, n: number, kam: Kam): number {
  const i = jenTu();
  if (!i) return 0;
  n = Math.min(n, vejde(kam, i), zasobaJen());
  if (n < 1) return 0;
  const c = naCenu(cenaKoupe(i, n));
  if (!plat(c)) return 0;
  odeberJen(S.city, n);
  add(nakladK(kam), kusy(i, n));
  obrat('koupeno', c);
  stat('krajovychKs', n);
  cvic('obc', clamp(6 + c / 25, 6, 60), 'trh');
  G.ui.hud();
  return n;
}
/** Kudy pro krajovou věc může jet řidič: z města, kde ji mají a kde hráč už byl. */
export const jenProRidice = (mesto: string) => (S.cities[mesto] ? jenTu(S.cities[mesto]) : '');
