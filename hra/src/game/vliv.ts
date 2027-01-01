// Vliv moci na zbytek hry: dary krajů, přízeň frakcí, odměny a háčky pětiletek, vyhlášky.
// Všechno na jednom místě. Ostatní pravidla se sem jen ptají na násobek nebo na ano/ne.
import type { Stavba } from '../data/vyroba';
import { STAVBY } from '../data/vyroba';
import { S, dar, druz, hacek, prizen, spojenecM, sviti, hour, um } from '../core/state';
import { obecM } from '../data/mista';
type N = [string, number][];
/** Vyhláška platí pro celé město, i pro jeho čtvrti. */
const vyhl = (id = S.city) => S.cities[obecM(id)]?.vyhl;

// ——— tělo ———
/** Ural: zbraně i zbroj se opotřebí o polovinu míň. */
export const opotrV = () => (dar('k:ural') ? 0.5 : 1);
/** Střed: co opravíš, je zase jako nové. */
export const jakoNove = () => dar('k:stred');
/** Ukrajina: záření ublíží o třetinu míň. */
export const zareniV = () => (dar('k:ukraj') ? 0.67 : 1);
/** Nemoci v pětiletce vědy chodí dvakrát častěji. */
export const nemocV = () => (hacek('nemoci') ? 2 : 1);

// ——— auta, vlaky, lodě ———
/** Kolik uveze navíc: lodě z Povolží, vlaky a korby z pětiletek. */
export const korbaV = (kudy: string) =>
  (kudy === 'voda' && dar('k:povolzi') ? 1.5 : 1) * (kudy === 'koleje' && dar('vlak') ? 1.25 : 1) * (dar('korba') ? 1.17 : 1);
export const palivoV = () => (hacek('palivo') ? 1.5 : 1) * (1 - 0.05 * druz('nav'));
export const cestaV = () => (hacek('cesty') ? 0.8 : 1);
/** Jakutsko: motory už nezamrznou. */
export const mrazMotoru = () => !dar('k:jakut');
/** 1 = mýto vybírají všude, −1 = už nikde, 0 = podle kraje. */
export const mytoV = () => (dar('k:jih') ? -1 : hacek('myto') ? 1 : 0);

// ——— obchod ———
export const prirazkaV = () => (prizen('koop') >= 1 ? 0.8 : 1);
export const prirazkaM = () => (dar('prirazka') ? 0.03 : 0);
/** Kolikrát je kvůli neúrodě dražší: při nákupu i při prodeji. */
export const neurodaV = (zb?: string) => (zb === 'obili' && hacek('neuroda') ? 2 : 1);
/** Neúroda zdvojnásobí obilí, horší odbyt srazí výkup. Tisk talónů zvedá všechny ceny stejně. */
export const nakupV = (zb?: string) => (1 + (S.moc?.infl || 0)) * neurodaV(zb);
export const vykupV = () => (1 + (S.moc?.infl || 0) * 0.5) * (hacek('odbyt') ? 6 / 7 : 1) * (1 + 0.03 * druz('spoj')) * (spojenecM(4) ? 1.06 : 1);
export const pultNavic = () => (dar('k:dalny') ? 3 : 0);
/** Zákaz vycházení: po šesté večer je trh prázdný. */
export const trhZavren = () => vyhl() === 'vychazeni' && (hour() >= 18 || hour() < 7);
const VETY_TRHU = ['Zákaz vycházení. Stánky otevřou v sedm.', 'Zavřeno není nikdy. Co potřebuješ?', 'Co bude dneska?'];
/** Čím tě přivítá trhovec: neslíbí otevřeno, když má zavřeno. Co řekl jinak, to mu zůstane. */
export const vetaTrhu = (noc: boolean, ted?: string) => (ted && !VETY_TRHU.includes(ted) ? ted : VETY_TRHU[trhZavren() ? 0 : noc ? 1 : 2]);

// ——— dvůr a výzkum ———
export const vyzkumV = () =>
  (dar('k:pobalti') ? 0.75 : 1) * (prizen('vedci') >= 1 ? 5 / 6 : 1) * (dar('vyzkum') ? 0.75 : 1) * (1 - 0.04 * druz('ved'));
/** Staví se zrovna se slevou od Odborů? */
export const slevaStroju = () => prizen('odbory') >= 2;
/** Co stavba stojí. `sl` = platila při ní sleva; bez něj podle toho, jak to je teď. */
export const cenaStroje = (k: Stavba, sl: boolean | 0 | 1 = slevaStroju()): N => {
  const c = STAVBY[k]!.cost as N;
  // podchod se platí po koncích a slevu na něj Odbory nedávají
  return sl && k !== 'podchod' ? c.map(([i, n]) => [i, Math.max(1, Math.round((n * 5) / 6))]) : c;
};
/** Tempo dvora: brigáda přidá pětinu, zatemnění ho v noci zastaví. */
/** Stojí při zatemnění v tuhle hodinu? */
export const stojiVTme = (id: string, h: number) => S.cities[obecM(id)]?.vyhl === 'tma' && (h >= 21 || h < 5);
/** Dvůr, u kterého hráč není, má zákaz už započítaný v rozdělení dne: měří se, jak jede, když smí. */
let bezZakazu = false;
export function kdyzSmi<T>(f: () => T): T {
  bezZakazu = true;
  try {
    return f();
  } finally {
    bezZakazu = false;
  }
}
export const dvurV = () => {
  const v = vyhl();
  if (!bezZakazu && stojiVTme(S.city, hour())) return 0;
  return (v === 'brigada' ? 1.2 : 1) * (dar('stroje') ? 1.1 : 1);
};
/** Odbory pošlou do každé haly dělníka navíc: jako půl patra. */
export const halaV = () => (prizen('odbory') >= 3 ? 0.5 : 0);
export const poruchyV = () => (hacek('poruchy') ? 2 : 1);

// ——— nájezdy a soupeři ———
/** Jak často nájezd přijde. Světlo je vidět z dálky, zatemnění ho schová. Rozhoduje město, na které jdou, ne to, kde je hráč. */
export const najezdV = (id = S.city) =>
  (vyhl(id) === 'tma' ? 0.15 : 1) * (hacek('najezdy') ? 1.5 : 1) * (sviti(id) ? 1.15 : 1) * (um('velMesto') ? 0.4 : 1) * (spojenecM(3) ? 0.67 : 1);
/** Kolik jich přijde. */
export const najezdSila = (id = S.city) => (dar('klid') ? 0.8 : 1) * (sviti(id) ? 1.12 : 1) * (1 - 0.05 * druz('pruz'));
export const soupeV = () => (hacek('sila') ? 1.2 : 1);
/** Vojáci tě nechají být, vorové pozdraví. h = stálé číslo jednotky. */
export const pratelsky = (fr: string | undefined, druh: string | undefined, h: number) =>
  (fr === 'armada' && (prizen('armada') >= 1 || um('recMaska'))) || (druh === 'lupic' && prizen('vor') >= 4 && h % 3 === 0);

// ——— domy a lidé ———
export const pravidelNavic = () => (hacek('rady') ? 1 : 0);
export const ucniV = () => (dar('ucni') ? 2 : 1);
/** O kolik se nálada pohne po něčem, co se stalo naráz. Věřící ji podrží i tady; háček zrychluje jen to, co klesá pořád. */
export const naladaDolu = (n: number) => (n < 0 ? n * Math.min(1, naladaV()) : n);
/** Jak moc klesá nálada: věřící ji podrží, háček ji zdvojnásobí. */
export const naladaV = () => (prizen('verici') >= 3 ? 0 : hacek('nalada') ? 2 : 1) * (spojenecM(6) ? 0.5 : 1);
