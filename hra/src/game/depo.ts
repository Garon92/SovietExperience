// Depo u nádraží: stroje na koleje, které mají na prodej, za kolik a kde. Lokomotivu dávají i se služebním vozem, ať se do ní dá hned nastoupit.
import { S, stat, sviti } from '../core/state';
import { AUT } from '../data/auta';
import { CITIES } from '../data/cities';
import { jeMale, kMestu, misto, odVlaku } from '../data/mista';
import { VAG } from '../data/vagony';
import { cenaAuta, novaIdA } from './doprava';
import { zapis } from './denik';
import { naTrati, poKolejich } from './koleje';
import { maloPenez, plat, prirazka, type Auto } from './obchod';
import { cvic } from './vyvoj';

/** Které stroje v depu prodávají. Obrněný vlak a kolos se staví doma. */
export const V_DEPU = ['drezina', 'motorova', 'parni', 'vlak'];
/** V jakém stavu je dostaneš. */
export const ST_DEPA = 78;
/** Co k lokomotivě patří: bez služebního vozu by se v ní nedalo jet uvnitř. */
export const sVozem = (t: string): string[] => (t === 'parni' || t === 'vlak' ? ['sluzba'] : []);
/** Samotný stroj, třeba jako další do soupravy. */
export const cenaLok = (t: string) => {
  const c = cenaAuta(t, ST_DEPA) * (1.06 + prirazka()),
    k = c < 1000 ? 10 : 50;
  return Math.round(c / k) * k;
};
/** Stroj i s vozem, který k němu patří. */
export const cenaDepa = (t: string) => cenaLok(t) + sVozem(t).reduce((n, v) => n + VAG[v].cena, 0);
/** Mají v tomhle městě takový stroj? Velké lokomotivy jen tam, kde je velké depo; světlo pomůže. */
export function maDepo(t: string, kde = odVlaku(S.city)): boolean {
  if (jeMale(kde) || !naTrati(kMestu(kde))) return false;
  const m = kMestu(kde);
  return V_DEPU.includes(t) && AUT[t].od <= (misto(m)?.pop || 0) + 1 + (sviti(m) ? 1 : 0);
}
/** Nejbližší město po kolejích, kde ho mají. */
export function kdeMaji(t: string): string | undefined {
  const tu = kMestu(S.city);
  let o: string | undefined,
    km = 1e9;
  for (const c of CITIES) {
    if (c.id === tu || !maDepo(t, c.id)) continue;
    const q = poKolejich(tu, c.id, false, 1, true)?.km ?? 1e9;
    if (q < km) ((km = q), (o = c.id));
  }
  return o;
}
/** Koupí stroj v depu. Vrátí 'ok', nebo proč to nejde. */
export function kupLok(t: string): string {
  if (!maDepo(t)) return 'Tady ho nemají';
  if (!plat(cenaDepa(t))) return maloPenez();
  const V = sVozem(t),
    a: Auto = { id: novaIdA(), t, kde: odVlaku(S.city), st: ST_DEPA, nak: [], up: [], ...(V.length ? { vag: V } : {}) };
  (S.auta ||= []).push(a);
  cvic('obc', 40, 'auto');
  stat('auta');
  zapis(AUT[t].ic, `${AUT[t].cs} je tvoje. ${misto(kMestu(S.city))!.cs}`);
  return 'ok';
}
