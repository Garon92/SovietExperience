// Moc: rozsvěcení měst, jejich pět čísel a problémy, pánové krajů, frakce, velké stavby, osady a pětiletky.
import { denTrati, otevriTrat, tratVzkaz } from './dalsikraj';
import { znamDum } from './misto';
import type { Hra } from './base';
import {
  S,
  City,
  Mach,
  Crew,
  ProbS,
  StavS,
  ZadF,
  it,
  clamp,
  dayN,
  stat,
  has,
  spend,
  um,
  cityS,
  temp,
  obdobi,
  dar,
  hacek,
  prizen,
  prizenZ,
  sviti,
  pan,
  St,
  boureCeka,
  kdeSviti,
  pribude,
  kapsa
} from '../core/state';
import { naladaV } from './vliv';
import { zdravy } from './parta';
import { klidZony } from './pravidla';
import { chceMluvit } from './pani';
import { dohotov, otevreny } from './vyzkum';
import { ITEMS } from '../data/items';
import { mn } from '../core/rod';
import { CITIES, MESTO, MEST_SVAZU, City as MestoD } from '../data/cities';
import { KRAJ, KRAJE_SVAZU } from '../data/kraje';
import { poKoleji } from '../data/auta';
import { VYZKUM } from '../data/vyroba';
import { misto, obecM, okoli, kMestu, jeMale, jeVlak, casti, DRUH, Male } from '../data/mista';
import { HLAVNI, DAR, FRAKCE, FR, STUPNE_F, CISLA, Cislo5, VYH, ST5, STAVBY5, Stavba5, PLANY5, P5, HODNOSTI } from '../data/moc';
import { MENSI, hotove, type Nove } from '../world/pridane';
import { PROBLEMY, PROBL, Problem } from '../data/problemy';
import { potizPryc, slabina, splnenoMoc, volaPotiz } from './hlas-moc';
import { vedi } from './osudy';
import { SEFOVE } from '../data/nepratele';
import { topiMesto } from './krajove';
import { SPRAVCI } from '../data/spravci';
import { ZB, BEDNA } from '../data/zbozi';
import { hash, rng, R } from '../core/rng';
import { svaz, naZak, odevzdej, bezSverenych, zapisCeny, znamPult } from './obchod';
import { NEDODELAL, zPoRuky, poKolejich, opraveno, trate, klicTrati, useky } from './doprava';
import { hotovyUsek, zKterych } from './koleje';
import { odpracuj, stranou } from './prace';
import { kmBetween } from '../map/worldmap';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { povest, sanceV } from './rezie';
import { hod } from '../core/stesti';
import { bylVeMeste, objev, zna } from './cestuj';
import { PROUD_DOMU, kwBudov, proudBudov } from './vynosy';
import { DOMY } from '../world/domy';
import type { BK } from '../world/panelak';
import { audio } from '../audio/audio';
import { maDomov, domov, trafVeCtvrti, skladDoma } from './svet';
import { zMist } from './vzpominky';
import { prijdou, zije, rozsviceno, mista } from './obyvatele';
import { krajSviti, panPryc, svetloSeZmenilo, vratSvetlo, zhaslo } from './tma';
type N = [string, number][];
export const mocS = () => S.moc;
const M = (id: string) => MESTO[kMestu(id)] as MestoD;

// ——— města, o kterých hráč rozhoduje ———
/** Záznamy všech čtvrtí jednoho města. */
export const zaznamy = (id: string): City[] => Object.values(S.cities).filter(c => !jeMale(c.id) && obecM(c.id) === obecM(id));
/** Hlavní záznam města: v něm jsou čísla a vyhláška. */
export const hlavniZ = (id: string): City | undefined => S.cities[obecM(id)] || zaznamy(id)[0];
/** Města, která se každý den počítají: kde hráč bydlí, nebo kde rozsvítil. */
export const spravovana = (): string[] => [
  ...new Set(
    Object.values(S.cities)
      .filter(c => !jeMale(c.id) && (maDomov(c) || sviti(c.id)))
      .map(c => obecM(c.id))
  )
];
export const kolikSviti = () => kdeSviti().length;
/** Kolik svítí z celého Svazu. Moskva je navíc, do součtu nepatří. */
export const svitiSvaz = () => kdeSviti().filter(m => m !== 'moskva').length;

// ——— proud ———
/** Kolik kW město potřebuje podle velikosti. */
export const POTREBA = [0, 20, 40, 70, 110, 170];
/** Změří, kolik proudu může tohle místo dát městu. Volá se, když je v něm hráč. */
export function zmer(G: Hra) {
  const c = G.c;
  if (!c || jeMale(c.id)) return;
  // hned po příjezdu a po přestavbě drátů ještě nic neteče: do té doby platí, co dvůr dával naposled
  const dvur = !G.yard ? 0 : G.yard.mereno || !G.yard.y.m.length ? Math.round(G.yard.prebytek) : Math.max(0, (c.kwp || 0) - kwBudov(c));
  c.druhy = [
    ...new Set(
      Object.entries(c.houses)
        .filter(([, h]) => h.mine)
        .map(([k, h]) => G.city.blds[+k.split('/')[0]]?.kind || h.druh)
        .filter(Boolean) as string[]
    )
  ];
  c.kwb = proudBudov(G, c);
  c.kwp = dvur + kwBudov(c);
}
export const potreba = (id: string) => POTREBA[M(id)?.pop || 1];
export const kwMesta = (id: string) => zaznamy(id).reduce((a, c) => a + (c.kwp || 0), 0);
/** Kraje, jejichž sítě jsou spojené vedením. */
function sousedniSit(kraj: string): Set<string> {
  const o = new Set([kraj]);
  for (let zm = true; zm;) {
    zm = false;
    for (const [k, od] of Object.entries(mocS().ved)) {
      if (!sviti(k)) continue;
      const a = M(k)?.kraj,
        b = M(od)?.kraj;
      if (a && b && a !== b && o.has(a) !== o.has(b)) {
        o.add(a).add(b);
        zm = true;
      }
    }
  }
  return o;
}
/** Kolik proudu kraj má a kolik ho svítící města berou. */
export const sit = (kraj: string) => sitSiti(sousedniSit(kraj));
/** Totéž pro víc spojených krajů: každá stavba se počítá jednou, ať krmí, koho chce. */
function sitSiti(L: Set<string>): { ma: number; chce: number; z: [string, number][] } {
  const z: [string, number][] = [];
  let ma = 0,
    chce = 0;
  for (const id of kdeSviti()) {
    // města, která se rozsvítila s celým krajem, si proud najdou sama
    if (S.svit![id] < 0 || !L.has(M(id)?.kraj)) continue;
    const n = kwMesta(id);
    if (n) z.push([M(id).cs, n]);
    ma += n;
    chce += potreba(id);
  }
  for (const s of mocS().st) {
    if (!s.hotovo) continue;
    const k = M(s.m).kraj,
      n = s.id === 'elektrarna' && L.has(k) ? 400 : s.id === 'prehrada' && (L.has(k) || [...L].some(x => SOUSEDI(k).includes(x))) ? 800 : 0;
    if (!n) continue;
    z.push([`${ST5[s.id].cs} ${M(s.m).cs}`, n]);
    ma += n;
  }
  return { ma, chce, z };
}
/** Sousední kraje podle vzdálenosti hlavních měst: čtyři nejbližší. */
const SOU: Record<string, string[]> = {};
export const SOUSEDI = (k: string): string[] =>
  (SOU[k] ||= KRAJE_SVAZU.map(x => x.id)
    .filter(x => x !== k)
    .sort((a, b) => kmBetween(HLAVNI[k], HLAVNI[a]) - kmBetween(HLAVNI[k], HLAVNI[b]))
    .slice(0, 4));

// ——— rozsvícení ———
const bity = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
export const trafa = (id: string) => ({
  ma: zaznamy(id).reduce((a, c) => a + bity(c.trafo || 0), 0),
  chce: casti(id).reduce((a, k) => a + trafVeCtvrti(k), 0)
});
/** Hlavní město kraje. Moskva žádnému kraji nevelí, je sama za sebe. */
export const jeHlavni = (id: string) => obecM(id) !== 'moskva' && HLAVNI[M(id)?.kraj] === obecM(id);
export interface Rozsv {
  traf: { ma: number; chce: number };
  /** proud: kolik je ho k mání a kolik je potřeba, z čeho se skládá */ kw: { ma: number; chce: number; z: [string, number][] };
  /** pán kraje sedí v tomhle městě */ pan: boolean;
  /** jen Moskva: kolik věží svítí */ veze?: { ma: number; chce: number };
  /** odkud by mohlo vést vedení a co stojí */ ved?: { od: string; km: number; co: N; hotovo: boolean; ma: number };
  jde: boolean;
}
export function rozsv(G: Hra, id: string): Rozsv {
  if (obecM(S.city) === obecM(id)) zmer(G);
  const traf = trafa(id),
    chce = potreba(id),
    vlastni = kwMesta(id),
    z: [string, number][] = [];
  // každý zdroj zvlášť: na druhé kotelně má být vidět, co přidala
  const bud: Record<string, [number, number]> = {};
  for (const c of zaznamy(id)) for (const [d, [n, kw]] of Object.entries(c.kwb || {})) bud[d] = [(bud[d]?.[0] || 0) + n, (bud[d]?.[1] || 0) + kw];
  const zDomu = Object.values(bud).reduce((a, q) => a + q[1], 0);
  if (vlastni > zDomu) z.push(['dvůr', vlastni - zDomu]);
  for (const [d, [n, kw]] of Object.entries(bud)) z.push([DOMY[d as BK].cs.toLowerCase() + (n > 1 ? ` ${n}×` : ''), kw]);
  let ved: Rozsv['ved'],
    ma = vlastni;
  // proud z elektráren kraje teče sám, z jiného města jen po vedení
  const kr = M(id).kraj,
    doma = sit(kr),
    velke = mocS().st.some(
      s =>
        s.hotovo &&
        ((s.id === 'elektrarna' && M(s.m).kraj === kr) || (s.id === 'prehrada' && (M(s.m).kraj === kr || SOUSEDI(M(s.m).kraj).includes(kr))))
    );
  // elektrárna v kraji krmí krajskou síť, z té se bere bez drátů
  const krajska = velke ? Math.max(0, doma.ma - doma.chce) : 0,
    svoje = velke ? sousedniSit(kr) : new Set<string>(),
    zbyva = zbytky(kr);
  if (krajska) {
    z.push(['síť kraje', krajska]);
    ma += krajska;
  }
  // zaplacené vedení vede pořád odtamtud, odkud se natáhlo, i kdyby se mezitím rozsvítilo něco blíž
  const stoji = mocS().ved[obecM(id)],
    od = stoji && stoji in S.svit! && M(stoji) ? stoji : odkudProud(id, chce - ma, zbyva, svoje);
  if (od) {
    const km = kmBetween(obecM(id), od),
      // co už teče krajskou sítí, to po drátech nepřiteče podruhé
      zb = svoje.has(M(od).kraj) ? 0 : zbyva(M(od).kraj),
      k = dar('vedeni') ? 0.5 : 1;
    ved = {
      od,
      km,
      hotovo: !!stoji,
      ma: zb,
      co: [
        ['cu', Math.max(4, Math.round(km * 0.09 * k))],
        ['drevo', Math.max(6, Math.round(km * 0.14 * k))]
      ]
    };
    if (ved.hotovo && zb) {
      z.push([`vedení z města ${M(od).cs}`, zb]);
      ma += zb;
    }
  }
  const p = jeHlavni(id) && !pan(kr);
  // Moskva nemá jeden vypínač: každá čtvrť se rozsvítí ze své věže a proud odjinud na tom nic nemění
  if (obecM(id) === 'moskva')
    return { traf, kw: { ma, chce, z }, pan: false, veze: { ma: Object.keys(S.mos?.maj || {}).length, chce: 7 }, jde: false };
  return { traf, kw: { ma, chce, z }, pan: p, ved, jde: !sviti(id) && !zhaslo(id) && traf.ma >= traf.chce && ma >= chce && !p };
}
/**
 * Kolik proudu by do kraje `kam` přiteklo z kterého jiného. Vedení obě sítě spojí: přehrada, která krmí obě, tím druhou vodu nedostane.
 * Co městům v kraji `kam` chybělo už předtím, to se novému vedení nepřičítá.
 */
const zbytky = (kam: string) => {
  const Z: Record<string, number> = {},
    doma = sousedniSit(kam);
  return (kr: string) => {
    if (Z[kr] !== undefined) return Z[kr];
    const s = sit(kr),
      dvakrat = doma.has(kr) ? 0 : sitSiti(doma).ma + s.ma - sitSiti(new Set([...doma, ...sousedniSit(kr)])).ma;
    return (Z[kr] = Math.max(0, s.ma - s.chce - dvakrat));
  };
};
/** Odkud táhnout nové vedení: nejbližší svítící město, které proudu zbývá dost, jinak aspoň nějaký, jinak prostě nejbližší. */
function odkudProud(id: string, chybi: number, zbyva: (kr: string) => number, krome: Set<string>): string | undefined {
  const L = kdeSviti()
    .filter(k => S.svit![k] >= 0 && k !== obecM(id) && M(k) && !krome.has(M(k).kraj))
    .map(k => [k, kmBetween(obecM(id), k)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(q => q[0]);
  return L.find(k => zbyva(M(k).kraj) >= Math.max(1, chybi)) || L.find(k => zbyva(M(k).kraj) > 0) || L[0];
}
export const mamNa = (L: N) => L.every(([i, n]) => bezSverenych(i) >= n);
export const vezmi = (L: N) => L.forEach(([i, n]) => zPoRuky(i, n));
export function postavVedeni(G: Hra, id: string): boolean {
  const v = rozsv(G, id).ved;
  if (!v || v.hotovo || !mamNa(v.co)) return false;
  vezmi(v.co);
  mocS().ved[obecM(id)] = v.od;
  stat('vedeni');
  cvic('mec', 60, 'vedeni');
  G.xp(40);
  zapis('sloup', `Vedení z města ${M(v.od).cs}`);
  audio.sfx('build');
  G.save();
  return true;
}
/** Oprava trafostanice: cena roste s velikostí města. */
export const cenaTrafa = (id = S.city): N => {
  const k = 0.6 + 0.35 * (M(id)?.pop || 1);
  return (
    [
      ['kabel', 1.6],
      ['cu', 4],
      ['soucastky', 5]
    ] as N
  ).map(([i, n]) => [i, Math.max(1, Math.round(n * k * (um('mecLevne') ? 0.5 : 1)))]);
};
/** Kolik minut zabere oprava trafostanice. */
export const TRAFO_MIN = 70;
/** Opraví k-tou trafostanici čtvrti. Vrátí, proč to nešlo. */
/** `min` = jak dlouho oprava trvá. Prázdné = hotovo. */
export function opravTrafo(G: Hra, k: number, min = 0): string {
  const c = cenaTrafa();
  if (G.city.trafo?.[k] === undefined) return 'Tahle nic nenapájí';
  if ((cityS().trafo || 0) & (1 << k)) return 'Už bzučí';
  for (const [x, n] of c) if (bezSverenych(x) < n) return `Chybí ${ITEMS[x].cs.toLowerCase()} ${n - bezSverenych(x)}×`;
  if (!odpracuj(G, min, stranou(zKterych(), c))) return NEDODELAL;
  cityS().trafo = (cityS().trafo || 0) | (1 << k);
  stat('trafa');
  cvic('mec', 50, 'trafo');
  G.xp(45);
  povest('m', 3);
  const t = trafa(S.city);
  zapis('bolt', `Trafostanice ${t.ma} z ${t.chce}, ${M(S.city).cs}`);
  return '';
}
/** Jak se městu změní čísla, když se rozsvítí. */
const poRozsviceni = (c: City): NonNullable<City['cis']> => {
  const x = cisla(c);
  return { ...x, proud: 70, lide: clamp(x.lide + 14, 0, 100), strach: clamp(x.strach - 12, 0, 100) };
};
/** Zapíše světlo a rozdá, co s ním přijde. Obraz dělá okno. */
export function rozsvit(G: Hra, id: string): { kraj?: string; got: string[] } {
  const m = M(id),
    got: string[] = [];
  // co si tma vzala, to se nahazuje pojistkami u trafostanice: sláva i odměna už byly
  if (zhaslo(id)) return { got };
  const znal = znamPult();
  (S.svit ||= {})[obecM(id)] = dayN();
  stat('svit');
  const c = hlavniZ(id)!;
  c.cis = poRozsviceni(c);
  G.xp(120 + m.pop * 60);
  povest('m:' + obecM(id), 15);
  povest('k:' + m.kraj, 5);
  // světlo nikomu nevadí: komu udělá radost, kvůli tomu se ostatní neurazí
  frakce(G, 'verici', 4, true);
  frakce(G, 'koop', 4, true);
  got.push(`+${dan(c)} ₽ denně`, `pověst +15`);
  // kdo rozsvítil, toho si překupník najde sám
  if (!znal && znamPult()) got.push('znáš překupníka');
  zapis('bulb', `${m.cs} svítí`);
  splnenoMoc(G, 'svetlo', id);
  vedi('rozsvitil', q => obecM(q.mesto) === obecM(id));
  for (const x of zaznamy(id)) for (const q of x.crew) if (!q.vyp) q.mood = clamp(q.mood + 1, -3, 3);
  for (const q of S.parta) q.mood = clamp(q.mood + 1, -3, 3);
  zapisCeny();
  const kraj = zkusKraj(G, m.kraj) ? m.kraj : undefined;
  svetloSeZmenilo();
  G.checkGoals();
  G.save();
  return { kraj, got };
}

// ——— kraje ———
export const KRAJ_OSTATNI = 3;
export function krajStav(k: string) {
  const L = CITIES.filter(c => c.kraj === k),
    s = L.filter(c => sviti(c.id));
  return {
    hl: HLAVNI[k],
    sviti: s.length,
    z: L.length,
    hlavni: sviti(HLAVNI[k]),
    ostatni: s.filter(c => c.id !== HLAVNI[k]).length,
    pan: pan(k),
    cely: !!mocS().kraje[k]
  };
}
/** Když svítí hlavní město a tři další, rozsvítí se celý kraj. */
export function zkusKraj(G: Hra, k: string): boolean {
  const s = krajStav(k);
  if (s.cely || !s.hlavni || s.ostatni < KRAJ_OSTATNI) return false;
  mocS().kraje[k] = dayN();
  for (const c of CITIES) if (c.kraj === k && !S.svit![c.id]) S.svit![c.id] = -dayN();
  mocS().dary.push('k:' + k);
  rozbehniStavby();
  krajSviti(k);
  stat('celychKraju');
  // kraj se může rozsvítit i bez hráče: sláva patří tam, ne tam, kde zrovna je
  povest('k:' + k, 25);
  G.xp(900);
  zapis(DAR[k].ic, `${KRAJ[k].cs} svítí celý. ${DAR[k].cs}`);
  return true;
}
export const krajuCelych = () => Object.keys(mocS().kraje).length;

// ——— pánové krajů ———
export function sefPadl(G: Hra, kraj: string) {
  if (pan(kraj)) return;
  mocS().sef[kraj] = dayN();
  stat('pani');
  povest('k:' + kraj, 20);
  povest('m', 15);
  G.xp(400);
  zapis('crown', `${SEFOVE[kraj].cs} už nevládne. ${KRAJ[kraj].cs}`);
  for (const c of Object.values(S.cities)) if (c.kraj === kraj && c.cis) c.cis.strach = clamp(c.cis.strach - 15, 0, 100);
  panPryc(kraj);
  splnenoMoc(G, 'pan', kraj);
  volnaTrat(G, kraj);
  vedi('pan', q => MESTO[obecM(q.mesto)]?.kraj === kraj);
}
/** Kolik chce pán kraje za to, že odejde do penze. Kdo na domově několikrát pohořel, řekne si míň. */
export const cenaSefa = (kraj: string) =>
  Math.round(
    ((900 + S.lvl * 90) *
      (um('recKraj') ? 0.6 : 1) *
      (chceMluvit(kraj) ? 0.65 : 1) *
      (slabina(kraj) === 'upis' ? 0.6 : 1) *
      (1 - Math.min(40, povestKraje(kraj)) / 200)) /
      10
  ) * 10;
export const povestKraje = (k: string) => S.pov['k:' + k] || 0;
export function sefDohoda(G: Hra, kraj: string) {
  mocS().sef[kraj] = -dayN();
  stat('pani');
  povest('k:' + kraj, 6);
  frakce(G, 'vor', 6);
  G.xp(260);
  zapis('hand', `${SEFOVE[kraj].cs} šel do penze. ${KRAJ[kraj].cs}`);
  panPryc(kraj);
  splnenoMoc(G, 'pan', kraj);
  volnaTrat(G, kraj);
}
/**
 * Dřív šel pán uplatit i v boji jako kdokoliv jiný: zmizel, vchod po něm zůstal hráči, ale vládl dál a město se kvůli němu nedalo
 * rozsvítit. Kdo doma prokazatelně není, ten končí dohodou. Jednou: podruhé už vládu nemá kdo ztratit.
 */
export function srovnejPany(G: Hra) {
  // s kým se hráč dohodl v metru, ten se dřív mezi pány, kteří už nevládnou, nepočítal
  S.stats.pani = Math.max(S.stats.pani || 0, Object.keys(mocS().sef).length);
  for (const c of Object.values(S.cities)) {
    const k = c.kraj;
    if (!k || !c.sef || !SEFOVE[k] || HLAVNI[k] !== c.id || pan(k)) continue;
    if (Object.keys(c.dead).some(d => d.startsWith(c.sef + '/') && d.endsWith(':d'))) sefDohoda(G, k);
  }
}
/** Trať, kterou pán držel zavřenou, se otevře. Řekne se to, až se dočte, že skončil. */
export function volnaTrat(G: Hra, kraj: string) {
  const t = otevriTrat(kraj);
  if (t) setTimeout(() => G.ui?.toast(tratVzkaz(t, kraj), 'train', 2), 4200);
}

// ——— pět čísel ———
export const cisla = (c: City) => ((hlavniZ(c.id) || c).cis ||= { lide: 40, jidlo: 45, teplo: 45, proud: 20, strach: 45 });
const zasDni = (dni: number) => 50 * Math.pow(clamp(dni / 20, 0.02, 4), 0.6);
/** Kam se které číslo tlačí a z čeho se to skládá. */
/** Co kdyby: s čím se cíle spočítají místo toho, jak to je teď. */
export interface Kdyby {
  /** město drží i tuhle budovu */ druh?: string;
  /** na trhu je tohohle zboží na tolik dní */ zb?: [string, number];
  /** kolik kW má kraj navíc */ kw?: number;
  /** pán kraje je pryč */ bezPana?: boolean;
  /** pověst ve městě */ pov?: number;
}
export function cile(id: string, kdyby: Kdyby = {}): Record<Cislo5, { v: number; z: [string, number][] }> {
  const c = hlavniZ(id)!,
    m = M(id),
    k = m.kraj,
    ma = (d: string) => kdyby.druh === d || zaznamy(id).some(x => x.druhy?.includes(d)),
    zas = (id: string, zb: string) => zasDni(kdyby.zb?.[0] === zb ? kdyby.zb[1] : svaz().vystaciDni(obecM(id), zb)),
    /** prodal sem hráč jídlo, které obilí nebo ryby zastane? */ nahrada = (zb: string) =>
      svaz().vystaciDni(obecM(id), zb) > svaz().zasobaDni(obecM(id), zb) + 0.05,
    s = sviti(id),
    st = sit(k),
    v = VYH[c.vyhl || '']?.c || {},
    vj = VYH[c.vyhl || '']?.cs || '',
    pr = mocS().prob.find(p => p.m === obecM(id) && !p.jak),
    o: any = {},
    dej = (n: Cislo5, L: [string, number][]) => {
      if (v[n]) L.push([vj, v[n]!]);
      if (pr && PROBL[pr.id].co === n) L.push([PROBL[pr.id].cs, n === 'strach' ? 22 : -22]);
      const z = L.map(([a, b]) => [a, Math.round(b)] as [string, number]).filter(x => x[1]);
      o[n] = {
        v: clamp(
          z.reduce((a, b) => a + b[1], 0),
          0,
          100
        ),
        z
      };
    },
    ob = obdobi(),
    pov = kdyby.pov ?? (S.pov['m:' + obecM(id)] || 0);
  dej('jidlo', [
    [nahrada('obili') ? 'obilí a jídlo na trhu' : 'obilí na trhu', zas(id, 'obili') * 0.72],
    [nahrada('ryby') ? 'ryby a konzervy na trhu' : 'ryby na trhu', zas(id, 'ryby') * 0.28],
    ['gastronom', ma('gastronom') ? 8 : 0],
    ['vývařovny v bytech', zMist(zaznamy(id), 'jidlo')],
    ['polní kuchyně', um('varMesto') && zaznamy(id).some(x => (x.varil || 0) >= dayN() - 1) ? 25 : 0],
    ['přehrada', mocS().st.some(x => x.hotovo && x.id === 'prehrada' && M(x.m).kraj === k) ? 12 : 0]
  ]);
  dej('teplo', [
    ['uhlí na trhu', zas(id, 'uhli') * 0.55],
    ['dřevo na trhu', zas(id, 'drevo') * 0.45],
    [['zima', 'jaro', 'léto', 'podzim'][ob], [0, 12, 34, 10][ob]],
    ['mráz v kraji', -Math.max(0, -KRAJ[k].mraz[ob] - 16) * 0.55],
    ['ohřívárny v bytech', zMist(zaznamy(id), 'teplo')],
    ['kotelna', ma('kotelna') ? 14 : 0],
    // teplárna hřeje celé město, ať stojí v kterékoli čtvrti
    ['tvoje teplárna', zaznamy(id).some(x => topiMesto(x)) ? 26 : 0]
  ]);
  dej(
    'proud',
    s
      ? [
          ['svítí se', 28],
          ['síť kraje', 58 * clamp(S.svit![obecM(id)] < 0 ? 1 : (st.ma + (kdyby.kw || 0)) / Math.max(1, st.chce), 0, 1.15)]
        ]
      : [
          ['baterie a svíčky', 14],
          ['trafostanice', 22 * (trafa(id).ma / Math.max(1, trafa(id).chce))]
        ]
  );
  dej('strach', [
    ['nebezpečí', 14 + c.danger * 6],
    ['pán kraje', pan(k) || kdyby.bezPana ? 0 : 12],
    ['světlo', s ? -10 : 6],
    ['pověst', -pov * 0.16],
    ['místa pro lidi', zMist(zaznamy(id), 'strach')],
    ['vojáci', ma('kasarna') ? -9 : 0],
    ['domobrana', um('velMesto') ? -14 : 0],
    ['vězení', ma('veznice') ? -8 : 0],
    ['armáda', -prizen('armada') * 2]
  ]);
  dej('lide', [
    ['kdo zůstal', 14],
    ['jídlo', o.jidlo.v * 0.24],
    ['teplo', o.teplo.v * 0.2],
    ['proud', o.proud.v * 0.22],
    ['strach', -o.strach.v * 0.26],
    ['místa pro lidi', zMist(zaznamy(id), 'lide')],
    ['hotel', ma('hotel') ? 7 : 0],
    ['obvodní doktor', um('lecMesto') ? 18 : 0],
    ['pověst', pov * 0.1]
  ]);
  return o;
}
/** Co by lidem pomohlo: které číslo to zvedne (u strachu srazí), o kolik a kam pro to jít. */
export interface Rada {
  co: Cislo5;
  /** o kolik se cíl opravdu pohne */ o: number;
  /** kam číslo míří teď a kam potom */ cil: [number, number];
  t: string;
  pod: string;
  kam?: 'trh' | 'stavby' | 'dum' | 'panske';
  /** zboží, které chybí na trhu */ zb?: string;
  /** dům, který stojí za to zabrat */ dum?: number;
}
const DUM_DA: [string, Cislo5, string][] = [
  ['gastronom', 'jidlo', 'Zabrat gastronom'],
  ['kotelna', 'teplo', 'Zabrat kotelnu'],
  ['kasarna', 'strach', 'Zabrat kasárna'],
  ['veznice', 'strach', 'Zabrat vězení'],
  ['hotel', 'lide', 'Zabrat hotel']
];
export function rady(G: Hra, id: string): Rada[] {
  const c = hlavniZ(id)!,
    m = M(id),
    o = obecM(id),
    x = cisla(c),
    ted = cile(id),
    L: Rada[] = [],
    /** Rada platí tolik, o kolik se s ní cíl opravdu pohne: co už míří na sto, výš nepůjde. */
    rad = (co: Cislo5, kdyby: Kdyby, q: Omit<Rada, 'co' | 'o' | 'cil'>) => {
      const a = ted[co].v,
        b = cile(id, kdyby)[co].v;
      L.push({ co, o: co === 'strach' ? a - b : b - a, cil: [a, b], ...q });
    },
    /** na trhu je zboží tak akorát, když vydrží dvacet dní */ CIL = 20,
    zbozi = (co: Cislo5, z: string) => {
      const d = svaz().vystaciDni(o, z);
      if (d >= CIL - 3) return;
      const n = Math.ceil((svaz().potrebaDne(o, z) * (CIL - d)) / ZB[z].ks);
      rad(
        co,
        { zb: [z, CIL] },
        {
          t: `Dovézt ${ZB[z].cs.toLowerCase()}`,
          pod: `vydrží ${d < 1.5 ? 'den' : `${Math.round(d)} ${d < 4.5 ? 'dny' : 'dní'}`}, chybí ${n} ${n === 1 ? 'bedna' : n < 5 ? 'bedny' : 'beden'}`,
          kam: 'trh',
          zb: z
        }
      );
    };
  zbozi('jidlo', 'obili');
  zbozi('jidlo', 'ryby');
  zbozi('teplo', 'uhli');
  zbozi('teplo', 'drevo');
  const st = sit(m.kraj);
  // město, které se rozsvítilo s celým krajem, si proud našlo samo: tomu by elektrárna nepomohla
  const chybi = sviti(o) && S.svit![o] >= 0 ? Math.max(0, Math.ceil(st.chce - st.ma)) : 0;
  if (chybi) rad('proud', { kw: chybi }, { t: 'Přidat proud', pod: `kraji chybí ${chybi} kW`, kam: 'stavby' });
  if (m.kraj !== 'moskva' && !pan(m.kraj))
    rad('strach', { bezPana: true }, { t: 'Zbavit se pána kraje', pod: `${SEFOVE[m.kraj].cs}, ${M(HLAVNI[m.kraj]).cs}`, kam: 'panske' });
  const pov = S.pov['m:' + o] || 0;
  if (pov < 60)
    rad(
      'strach',
      { pov: 60 },
      { t: 'Udělat si lepší jméno', pod: `pověst ${pov < 0 ? '−' : ''}${Math.abs(Math.round(pov))}: úkoly z nástěnky, zakázky, sliby` }
    );
  // domy, které hráč zná a ještě mu nepatří
  if (obecM(S.city) === o && G.city)
    for (const [d, co, t] of DUM_DA) {
      if (zaznamy(id).some(q => q.druhy?.includes(d))) continue;
      const b = G.city.blds.find(q => q.kind === d && G.view && znamDum(G, q));
      if (!b) continue;
      const kw = (chybi && PROUD_DOMU[d]) || 0,
        kdyby = { druh: d, kw },
        P = cile(id, kdyby),
        // strach se zlepší tím, že klesne
        lip = (P[co].v - ted[co].v) * (co === 'strach' ? -1 : 1),
        // kotelna dává i proud: když teplo už výš nejde, počítá se hlavně ten
        proud = kw ? P.proud.v - ted.proud.v : 0;
      rad(proud > lip ? 'proud' : co, kdyby, {
        t,
        pod: [
          'vyčisti dům a vyvěs vlajku',
          kw && `+${kw} kW pro kraj`,
          d === 'kotelna' && lip < 5 && `teplo už míří na ${ted.teplo.v}, ${obdobi() ? 'rezerva na zimu' : 'rezerva, až dojde uhlí'}`
        ]
          .filter(Boolean)
          .join(', '),
        kam: 'dum',
        dum: b.id
      });
    }
  // nejdřív to, co pomůže nejvíc tam, kde je nejhůř
  const zle = (q: Rada) => (q.co === 'strach' ? x.strach : 100 - x[q.co]) / 100;
  return L.filter(q => q.o >= 2)
    .sort((a, b) => b.o * (0.4 + zle(b)) - a.o * (0.4 + zle(a)))
    .filter((q, i, A) => A.slice(0, i).filter(a => a.co === q.co).length < 2)
    .slice(0, 7);
}
/** Kolik město zaplatí za den. */
export const dan = (c: City, vyhl = c.vyhl): number => (sviti(c.id) ? vybere(c, cisla(c), vyhl) : 0);
/** Kolik bude město platit hned po rozsvícení. */
export const danPo = (id: string): number => {
  const c = hlavniZ(id);
  return c ? vybere(c, poRozsviceni(c), c.vyhl) : 0;
};
function vybere(c: City, x: NonNullable<City['cis']>, vyhl?: string): number {
  if (vyhl === 'tma') return 0;
  const m = M(c.id);
  return Math.round(m.pop * m.pop * 4 * (x.lide / 50) * (1 - x.strach / 170) * (vyhl === 'talony' ? 2 : vyhl === 'vychazeni' ? 0.7 : 1) + m.pop * 3);
}
export function vyhlas(G: Hra, id: string, v: string) {
  const c = hlavniZ(id)!;
  c.vyhl = c.vyhl === v ? undefined : v;
  c.vyhlD = dayN();
  audio.sfx('psaci');
  setTimeout(() => audio.sfx('razitko'), 700);
  stat('vyhlasky');
  G.save();
}

// ——— problémy ———
export const naProblem = (id: string) => mocS().prob.find(p => p.m === obecM(id) && (!p.jak || p.den === dayN()));
/** Všechno, co město zrovna trápí, a co se dnes vyřešilo. To, co ještě trvá, je první. */
export const problemyM = (id: string) =>
  mocS()
    .prob.filter(p => p.m === obecM(id) && (!p.jak || p.den === dayN()))
    .sort((a, b) => +!!a.jak - +!!b.jak || a.do - b.do);
export const zijeProblem = () => mocS().prob.filter(p => !p.jak);
export const hodiSe = (p: Problem, m: MestoD) =>
  (!p.ob || p.ob.includes(obdobi())) && (!p.kr || p.kr.includes(m.kraj)) && (!p.tag || p.tag.some(t => m.tags.includes(t)));
export function novyProblem(id: string, r = R): ProbS | null {
  const c = hlavniZ(id)!,
    m = M(id),
    x = cisla(c),
    V: Record<string, number> = {};
  for (const p of PROBLEMY) {
    if (!hodiSe(p, m) || dayN() - (mocS().bylo[p.id] ?? -99) < 24) continue;
    // doma se odchází jen z hladu a ze zimy a ohlásí to okno Domov
    if (p.id === 'odchod' && obecM(id) === obecM(domov())) continue;
    const n = p.co === 'strach' ? x.strach - 35 : 65 - x[p.co];
    V[p.id] = Math.max(1, n) * (p.kr || p.tag ? 1.7 : 1);
  }
  if (!Object.keys(V).length) return null;
  const q: ProbS = { id: r.w(V), m: obecM(id), do: dayN() + 6, k: +(0.7 + 0.2 * m.pop).toFixed(2) };
  mocS().bylo[q.id] = dayN();
  mocS().prob.push(q);
  return q;
}
const krat = (L: N, k: number): N => L.map(([i, n]) => [i, Math.max(1, Math.round(n * k))]);
/** Co který způsob stojí a proč zrovna nejde. */
export function reseni(p: ProbS) {
  const D = PROBL[p.id],
    tu = obecM(S.city) === p.m,
    neni = tu ? '' : 'musíš být ve městě',
    o = D.obchod[1],
    rub = typeof o === 'number' ? Math.round((o * p.k) / 5) * 5 : 0,
    zbo = typeof o === 'number' ? [] : krat(o, p.k),
    /** poslat to po kooperativě: dráž, ale odkudkoliv */ dal = tu
      ? 0
      : Math.round((rub || zbo.reduce((a, [i, n]) => a + ITEMS[i].val * n, 0)) * 1.5),
    tz = krat(D.tech[1], 0.75 + p.k * 0.25),
    d = D.tech[2],
    // poradí ten, kdo to umí nejlíp; kdo leží, ten ne
    nej = S.parta.filter(q => zdravy(q)).reduce<[number, string]>((a, q) => ((q.dov?.[d] || 0) > a[0] ? [q.dov![d]!, q.name] : a), [S.dov[d], '']),
    um_ = nej[0],
    zaklad = Math.round(clamp(62 + (um_ - D.tech[3]) * 2.4 + S.a.roz * 1.5, 12, 97)),
    // stejná oprava, stejná šance: ať se k ní hráč dostane z okna, nebo přes toho, kdo volal
    sance = sanceV({ cs: '', ic: '', p: zaklad, ok: { t: '' } }).p;
  return {
    sila: { cs: D.sila[0], foe: D.sila[1], n: Math.max(1, Math.round(D.sila[2] * (0.75 + p.k * 0.25))), ne: neni },
    obchod: {
      cs: D.obchod[0],
      rub: tu ? rub : dal,
      zbo: tu ? zbo : [],
      dal: !tu,
      ne: tu
        ? rub > S.rub
          ? `chybí ${Math.ceil(rub - S.rub)} ₽`
          : mamNa(zbo)
            ? ''
            : 'chybí zboží'
        : dal > S.rub
          ? `chybí ${Math.ceil(dal - S.rub)} ₽`
          : ''
    },
    tech: { cs: D.tech[0], zbo: tz, dov: d, um: um_, kdo: nej[1], min: D.tech[3], zaklad, sance, ne: neni || (mamNa(tz) ? '' : 'chybí materiál') }
  };
}
/** Povedlo se: číslo se zvedne, pověst taky a ve městě po tom něco zůstane. */
export function vyreseno(G: Hra, p: ProbS, jak: 'sila' | 'obchod' | 'tech') {
  const D = PROBL[p.id],
    c = hlavniZ(p.m);
  // co už jednou dopadlo, to se nerozhoduje znovu
  if (!c || p.jak || !mocS().prob.includes(p)) return;
  if (resi?.p === p) resi = null;
  const x = cisla(c);
  p.jak = jak;
  p.den = dayN();
  x[D.co] = clamp(x[D.co] + (D.co === 'strach' ? -26 : 26), 0, 100);
  x.lide = clamp(x.lide + 4, 0, 100);
  povest('m:' + p.m, 9);
  const kr = M(p.m).kraj;
  povest('k:' + kr, 4);
  frakce(G, jak === 'sila' ? 'armada' : jak === 'obchod' ? 'koop' : R.ch(0.5) ? 'vedci' : 'odbory', 5);
  stat('problemu');
  G.xp(Math.round(70 * p.k + 30));
  zapis(D.ic, `${D.cs}: vyřešeno`);
  if (D.prop) G.pridejVec(p.m, D.prop);
  potizPryc(G, p);
  audio.sfx('potlesk', { vol: 0.6 });
  G.checkGoals();
  G.save();
}
export function zaplatProblem(G: Hra, p: ProbS) {
  const r = reseni(p).obchod;
  if (r.ne) return false;
  kapsa(-r.rub);
  vezmi(r.zbo);
  cvic('obc', 60, 'problem');
  vyreseno(G, p, 'obchod');
  return true;
}
/** Problém, který hráč zrovna řeší, a do kdy mu na to přes půlnoc nikdo nesáhne. */
let resi: { p: ProbS; do: number } | null = null;
/** Hráč se do toho pustil: o výsledku rozhodne, až skončí. */
export const pustilSe = (p: ProbS, min: number) => void (resi = { p, do: S.t + min });
const resiSe = (p: ProbS) => resi?.p === p && S.t <= resi.do;
/** Čas vypršel a nikdo nepomohl. Vrátí, co se o tom řekne ráno. */
function propadl(p: ProbS): string {
  const m = mocS(),
    D = PROBL[p.id],
    c = hlavniZ(p.m);
  m.prob = m.prob.filter(q => q !== p);
  if (!c) return '';
  const x = cisla(c);
  x[D.co] = clamp(x[D.co] + (D.co === 'strach' ? 24 : -24), 0, 100);
  x.lide = clamp(x.lide - 8, 0, 100);
  S.pov['m:' + p.m] = clamp((S.pov['m:' + p.m] || 0) - 8, -100, 100);
  return `${M(p.m).cs}: ${D.cs.toLowerCase()}. Nikdo nepomohl`;
}
/** Technika: zkouška dovednosti. Nezdar sebere půlku materiálu, problém zůstane. */
export function opravProblem(G: Hra, p: ProbS): boolean | null {
  const r = reseni(p).tech;
  if (r.ne) return null;
  const { ok } = hod(r.sance, 'prihoda'),
    z = stranou(zKterych(), ok ? r.zbo : krat(r.zbo, 0.5));
  if (!z) return null;
  // kdo začal včas, tomu půlnoc práci nevezme: o výsledku rozhodne až konec opravy
  pustilSe(p, 90);
  if (!odpracuj(G, 90, z)) return ((resi = null), null);
  cvic(r.dov, ok ? 80 : 40, 'problem');
  const t = dokonciOpravu(G, p, ok);
  if (t) G.ui.toast(t, PROBL[p.id].ic, -1);
  return ok;
}
/** Oprava skončila: o výsledku se rozhoduje teď, i když mezitím minula půlnoc. Vrátí, co se řekne, když na další pokus už čas nezbyl. */
export function dokonciOpravu(G: Hra, p: ProbS, ok: boolean): string {
  resi = null;
  if (ok) return (vyreseno(G, p, 'tech'), '');
  const t = p.do < dayN() && mocS().prob.includes(p) ? propadl(p) : '';
  audio.sfx('wreck');
  G.save();
  return t;
}

// ——— frakce ———
/** Přízeň roste, soupeři frakce se to nelíbí, leda by šlo o něco, co těší všechny. Nový stupeň se ohlásí. */
export function frakce(G: Hra, f: string, n: number, vsem = false) {
  if (!FR[f]) return;
  for (const [k, v] of poFrakci(f, n).slice(0, vsem ? 1 : 2)) S.pov[k] = v;
  kontrolaPrizne(G);
}
/** Kolik přízně bude mít frakce a její soupeři potom. */
function poFrakci(f: string, n: number): [string, number][] {
  const k = 'f:' + f,
    p = 'f:' + FR[f].proti,
    o: [string, number][] = [[k, clamp((S.pov[k] || 0) + n * (n > 0 && dar('povest') ? 1.33 : 1), -100, 100)]];
  if (n > 2 && !um('recSmir')) o.push([p, clamp((S.pov[p] || 0) - n * 0.35 * (hacek('hadky') ? 2 : 1), -100, 100)]);
  return o;
}
/** Za splněnou žádost. */
const ZA_ZADOST = 11;
/** Co splněná žádost udělá s přízní, v bodech, které hráč opravdu uvidí. */
export function zaZadost(f: string): string {
  // jako na kartě: i s tím, co přidá výřečnost, a nejvýš do sta
  const [a, b] = poFrakci(f, ZA_ZADOST).map(([k, v]) => prizenZ(v) - prizenZ(S.pov[k] || 0));
  return `${a > 0 ? `Přízeň +${a}` : 'Přízeň už výš nejde'}${b ? `, soupeřům −${-b}` : ''}.`;
}
/** Nejvyšší stupeň přízně u kterékoli frakce. */
export const prizenMax = () => Math.max(0, ...FRAKCE.map(f => prizen(f.id)));
/** Nové stupně přízně se ohlásí jednou. */
export function kontrolaPrizne(G: Hra) {
  for (const F of FRAKCE) {
    const n = prizen(F.id),
      b = mocS().stup[F.id] || 0;
    if (n > b) {
      mocS().stup[F.id] = n;
      // známosti, se kterými postava začíná, si teprve teď nezasloužila
      if (!S.stats.cile) continue;
      G.ui.toast(`${F.cs}: ${F.da[n - 1][1]}`, F.ic, 2);
      zapis(F.ic, `${F.cs}: ${F.da[n - 1][1]}`);
      G.xp(60 * n);
    }
  }
  // s přízní Vědců je výzkum levnější: co už má dávek dost, je hotové teď, i kdyby o slevu hráč hned zase přišel
  dohotov();
}
export function zadost(f: string): ZadF {
  const Z = mocS().zad,
    z = Z[f],
    F = FR[f];
  // dřív se počítaly jen hráčovy vlastní byty, teď každé okno, za kterým někdo bydlí
  if (z?.s != null && F.skutek[z.s][0] === 'okna' && !z.okna) ((z.okna = 1), (z.od = mer('okna')));
  // co už ve světě není, to se udělat nedá: přijde jiná prosba
  if (z?.s != null && z.do >= dayN() && nejde(F.skutek[z.s][0], z.n - postupZ(z, F.skutek[z.s][0]))) z.do = 0;
  if (z && z.do >= dayN()) {
    // rozdělaná ze starší verze: co už bylo postaveno, zůstane, dál se počítají stroje, které stojí
    if (z.s != null && z.sn == null && F.skutek[z.s][0] === 'strojeP') z.sn = S.stats.stroje || 0;
    if (z.s != null && z.n) zapisZ(z, F.skutek[z.s][0]);
    return z;
  }
  const r = rng(hash([S.seed, 'zad', f, dayN()].join('/'))),
    k = 1 + prizen(f) * 0.35;
  if (r.ch(0.62)) {
    const L = F.zada.filter(x => x[0] !== z?.i),
      [i, n] = r.pick(L);
    return (Z[f] = { i, n: Math.max(1, Math.round(n * k)), do: dayN() + 6 });
  }
  // koleje chce jen od toho, kdo má čím po nich jezdit
  const s = r.pick(
      F.skutek
        .map((_, j) => j)
        .filter(j => (F.skutek[j][0] !== 'trate' || (S.auta || []).some((a: any) => poKoleji(a.t))) && !nejde(F.skutek[j][0], F.skutek[j][1]))
    ),
    [p, n] = F.skutek[s];
  return (Z[f] = {
    s,
    n: n >= 6 ? Math.round(n * k) : n,
    od: mer(p),
    sn: S.stats.stroje || 0,
    do: dayN() + 8,
    ...(p === 'okna' && { okna: 1 as const }),
    ...(PO_JEDNOM.includes(p) && { kdo: [] })
  });
}
/** Čeho je na světě jen tolik a dost: když zbývá míň, než frakce chce, nemá smysl o to žádat. */
const KONECNE: Record<string, () => number> = {
  trate: () => useky().length - trate().length,
  mist: () => CITIES.reduce((a, c) => (a > 20 ? a : a + okoli(c.id).filter(m => !zna(m.id)).length), 0)
};
const nejde = (co: string, chce: number) => chce > 0 && !!KONECNE[co] && KONECNE[co]() < chce;
/** Co se počítá po jednom: obdarovaný člověk, odemčený zámek, vyfocený dům. Podruhé totéž nic nepřidá. */
const PO_JEDNOM = ['dary', 'dvere', 'fotky', 'okradeno'];
/** Co bylo hotové, než se to začalo počítat po jednom, platí. */
const zapisZ = (z: ZadF, p: string) => PO_JEDNOM.includes(p) && (z.kdo ||= Array(Math.max(0, mer(p) - (z.od || 0))).fill(''));
function jednou(p: string, id: string) {
  for (const [f, z] of Object.entries(mocS().zad)) {
    if (z.s == null || !z.n || FR[f]?.skutek[z.s][0] !== p) continue;
    zapisZ(z, p);
    if (!z.kdo!.includes(id)) z.kdo!.push(id);
  }
}
/** Dárek se počítá za člověka, ne za kus. */
export const obdarovan = (id: string) => jednou('dary', id);
/** Zámek, který hráč opravdu překonal. */
export const odemceno = (id: string) => jednou('dvere', S.city + '/' + id);
/** Kdo o něco opravdu přišel, ať z kapsy, nebo z ruky. Dvakrát jeden člověk jsou pořád jeden. */
export const okraden = (id: string) => {
  stat('okradeno');
  jednou('okradeno', S.city + '/' + id);
};
/** Komu by se fotka tohohle místa hodila do žádosti; kdo ji už má, ten podruhé nechce. */
export const chceFotku = (id: string): string | null => {
  for (const [f, z] of Object.entries(mocS().zad))
    if (z.s != null && z.n && FR[f]?.skutek[z.s][0] === 'fotky' && !z.kdo?.includes(id) && postupZ(z, 'fotky') < z.n) return FR[f].cs;
  return null;
};
/** Dům nebo místo na fotce. */
export const vyfoceno = (id: string) => jednou('fotky', id);
/** Kolik strojů postavených po tom daném pořád stojí. Rozebraný ani vzatý zpátky se nepočítá; plot, zeď a sloup nejsou stroj. */
const stojiOd = (n: number) =>
  Object.values(S.cities).reduce((a, c) => a + (c.yard?.m || []).filter(m => (m.nv || 0) > n && !['plot', 'sloup', 'zed'].includes(m.k)).length, 0);
const postupZ = (z: ZadF, p: string) => z.kdo?.length ?? mer(p) - (z.od || 0) + (p === 'strojeP' ? stojiOd(z.sn || 0) : 0);
export const stavZadosti = (f: string): { ma: number; n: number; jde: boolean } => {
  const z = zadost(f);
  // splněno a nová ještě nepřišla
  if (!z.n) return { ma: 0, n: 0, jde: false };
  const ma = z.i ? naZak(z.i) : postupZ(z, FR[f].skutek[z.s!][0]);
  return { ma: Math.max(0, ma), n: z.n, jde: ma >= z.n };
};
/** Komu ze žadatelů tohle přibylo: jméno a kolik už z toho je. Říká se to u skutku, ne až v okně Moc. */
export const pribylo = (co: string): string[] =>
  FRAKCE.filter(F => {
    const z = mocS().zad[F.id];
    return z?.s != null && z.n > 0 && z.do >= dayN() && F.skutek[z.s][0] === co;
  }).map(F => `${F.cs} ${Math.min(stavZadosti(F.id).ma, mocS().zad[F.id].n)} z ${mocS().zad[F.id].n}`);
export function splnZadost(G: Hra, f: string): boolean {
  const z = zadost(f),
    s = stavZadosti(f);
  if (!s.jde) return false;
  if (z.i) odevzdej(z.i, z.n);
  frakce(G, f, ZA_ZADOST);
  stat('zadosti');
  G.xp(45);
  // další žádost přijde až za pár dní
  mocS().zad[f] = { n: 0, do: dayN() + 2 };
  audio.sfx('trade');
  G.checkGoals();
  G.save();
  return true;
}
/** Frakce už nic nechce: žádost je splněná a nová ještě nepřišla. */
export const maKlid = (f: string) => mocS().zad[f]?.n === 0 && mocS().zad[f].do >= dayN();

// ——— velké stavby ———
export const stavbyZde = (id: string) => mocS().st.filter(s => s.m === obecM(id));
export const slevaStavby = () => (dar('k:kazach') ? 0.8 : 1) * (prizen('odbory') >= 4 ? 0.75 : 1);
export const cenaFaze = (s: Stavba5, f: number): N => s.f[f][1].map(([i, n]) => [i, Math.max(1, Math.round(n * slevaStavby()))]);
/** Starší verze psaly staveniště jinam a jinak: každá rozdělaná stavba dostane svoji parcelu. Volá se při načtení. */
export function srovnejStavby() {
  for (const a of S.auta || [])
    if (a.ves?.nove?.some((x: [string]) => x[0] === 'staveniste' || STAVBY5.some(s => s.prop === x[0]))) delete a.ves!.nove;
  for (const s of mocS().st) {
    const k = ST5[s.id].prop,
      c = (s.kde && S.cities[s.kde]) || hlavniZ(s.m);
    if (!c || zaznamy(s.m).some(z => z.nove?.some(x => x[0] === k || x[0] === MENSI[k]))) continue;
    c.nove = (c.nove || []).filter(x => x[0] !== 'staveniste');
    c.nove.push([k, -1, -1, 0, s.hotovo ? hotove(k) : 'st' + s.f]);
  }
}
/** Proč tu stavba nejde začít; '' = jde. */
export function stavbaNe(s: Stavba5, id: string): string {
  const m = M(id);
  if (s.id === 'vysilac' && obecM(id) === obecM(domov())) return stavbyZde(id).some(x => x.id === s.id) ? 'už tu stojí' : '';
  if (jeMale(id)) return 'jen ve městě';
  if (!sviti(id)) return 'město musí svítit';
  if (!s.smi(m)) return s.kde;
  if (stavbyZde(id).some(x => x.id === s.id)) return 'už tu stojí';
  if (s.id === 'elektrarna' && mocS().st.some(x => x.id === s.id && M(x.m).kraj === m.kraj)) return 'jedna na kraj stačí';
  if (s.id === 'kosmodrom' && mocS().st.some(x => x.id === s.id)) return 'jeden stačí';
  if (s.id === 'trat' && !kamTrat(obecM(id))) return 'koleje už vedou všude kolem';
  return '';
}
/** Kam má smysl vést dálkovou trať: do nejbližšího hlavního města, kam koleje ještě nedojedou. */
export function kamTrat(m: string): string | undefined {
  return SOUSEDI(M(m).kraj)
    .map(k => HLAVNI[k])
    .find(
      h =>
        // závěj ani zátaras trať nezruší, jen na ní překážejí
        poKolejich(m, h, false, 1.6, true) &&
        !poKolejich(m, h, true, 1.6, true) &&
        !mocS().st.some(q => q.id === 'trat' && ((q.kam === h && q.m === m) || (q.kam === m && q.m === h)))
    );
}
export function zacniStavbu(G: Hra, s: Stavba5): StavS | null {
  if (stavbaNe(s, S.city)) return null;
  const x: StavS = { id: s.id, m: obecM(S.city), f: 0, dano: {} };
  if (s.id === 'trat') x.kam = kamTrat(x.m);
  // z vlaku se staví ve městě, u kterého stojí
  x.kde = !jeVlak(S.city) && S.cities[S.city] ? S.city : hlavniZ(x.m)?.id;
  mocS().st.push(x);
  const P = G.stavbaVeMeste(x.kde || x.m, s.prop, 'st0');
  // tady se nic tak velkého nevejde: nic se nezačalo
  if (P && P.c === G.c && !P.p) {
    mocS().st.pop();
    P.c.nove!.splice(P.c.nove!.indexOf(P.q), 1);
    G.ui.toast('Tak velká stavba se tu nevejde', 'jerab');
    return null;
  }
  zapis(s.ic, `Začala stavba: ${s.cs}, ${kdeStavba(x)}`);
  audio.sfx('razitko');
  audio.sfx('build');
  G.save();
  return x;
}
/** Kolik dní se fáze staví; přízeň vědců den ubere. */
export const dobaFaze = (s: Stavba5, f: number) => Math.max(1, s.f[f][2] - (prizen('vedci') >= 4 ? 1 : 0));
/** Když je na fázi všechno navezené, začne se stavět. Termín se tím určí jednou provždy. */
function rozbehni(x: StavS): boolean {
  if (x.hotovo || x.do || !cenaFaze(ST5[x.id], x.f).every(([i, n]) => (x.dano[i] || 0) >= n)) return false;
  x.do = dayN() + dobaFaze(ST5[x.id], x.f);
  x.dano = {};
  return true;
}
/** Sleva může fázi doplatit sama, i ve městě, kde hráč zrovna není. Vrátí, kolik staveb se tím rozběhlo. */
export const rozbehniStavby = () => mocS().st.filter(rozbehni).length;
/** Přiveze na stavbu, co je po ruce. Vrátí, kolik kusů to bylo. */
export function navez(G: Hra, x: StavS): number {
  if (x.hotovo || x.do || obecM(S.city) !== x.m) return 0;
  // zkušenost je za fázi, ne za každé kliknutí: dovézt to najednou i po kusech dá stejně
  const prvni = !Object.values(x.dano).some(n => n > 0);
  let k = 0;
  for (const [i, n] of cenaFaze(ST5[x.id], x.f)) {
    const m = Math.min(n - (x.dano[i] || 0), bezSverenych(i));
    if (m <= 0) continue;
    zPoRuky(i, m);
    x.dano[i] = (x.dano[i] || 0) + m;
    k += m;
  }
  if (rozbehni(x)) audio.sfx('build');
  else if (k) audio.sfx('place');
  if (k && prvni) {
    cvic('mec', 40, 'stavba5');
    G.xp(20);
  }
  if (k) G.save();
  return k;
}
/** Co se na rozdělanou fázi ještě musí dovézt. Zaplacená fáze, která se zrovna staví, už nic nechce. */
export const chybiStavbe = (x: StavS): N =>
  x.hotovo || x.do ? [] : cenaFaze(ST5[x.id], x.f).flatMap(([i, n]) => (n > (x.dano[i] || 0) ? [[i, n - (x.dano[i] || 0)] as [string, number]] : []));
/** Kde stavba je; u dálkové trati i kam povede. */
export const kdeStavba = (x: StavS) => misto(x.m)!.cs + (x.kam ? ' → ' + misto(x.kam)!.cs : '');
/** Parcela stavby: ve které čtvrti je a kde přesně. Dokud tam hráč nebyl, místo ještě vybrané není. */
export function parcelaS(x: StavS): { c: City; q: Nove } | null {
  const k = ST5[x.id].prop;
  for (const c of [x.kde && S.cities[x.kde], ...zaznamy(x.m)]) {
    const q = c && c.nove?.find(q => q[4] !== undefined && (q[0] === k || q[0] === MENSI[k]));
    if (c && q) return { c, q };
  }
  return null;
}
/** Dálková trať leží celá, i když na ní zrovna něco překáží. Vrátí, kolik úseků přibylo. */
function polozTrat(x: StavS): number {
  if (x.id !== 'trat' || !x.kam || x.kol) return 0;
  const L = poKolejich(x.m, x.kam, false, 1.6, true)?.L || [];
  let n = 0;
  for (let i = 1; i < L.length; i++) if (!opraveno(L[i - 1], L[i])) (hotovyUsek(klicTrati(L[i - 1], L[i])), n++);
  if (L.length) x.kol = 1;
  return n;
}
function hotovaStavba(G: Hra, x: StavS, N: string[]) {
  const s = ST5[x.id],
    m = misto(x.m)!;
  x.hotovo = dayN();
  stat('stavby');
  G.xp(800);
  // stavba stojí tam, kde stojí, ne tam, kde je zrovna hráč
  povest('k:' + m.kraj, 12);
  for (const f of ['vedci', 'odbory']) frakce(G, f, 6);
  zapis(s.ic, `Stojí: ${s.cs}, ${kdeStavba(x)}`);
  N.push(x.kam ? `${s.cs} vede: ${kdeStavba(x)}. ${s.t}` : `${s.cs} ve městě ${m.cs} stojí. ${s.t}`);
  // na té samé parcele, kde rostla, ne tam, kde je zrovna hráč
  G.stavbaVeMeste(parcelaS(x)?.c.id || x.kde || x.m, s.prop, hotove(s.prop));
  polozTrat(x);
  if (x.id === 'kosmodrom') for (const c of CITIES) if (!S.cenik?.[c.id]) zapisCeny(c.id);
  G.poStavbe = x;
}

// ——— pětiletky ———
export const PET_KRAJU = 5;
const syta = () => spravovana().filter(id => sviti(id) && cisla(hlavniZ(id)!).jidlo >= 55).length;
/** Kolik má hráč teď toho, co plán měří. */
export function mer(co: string): number {
  if (co === 'svit') return kolikSviti();
  if (co === 'okna') return Object.values(S.cities).reduce((a, c) => a + rozsviceno(c), 0);
  if (co === 'syta') return syta();
  if (co === 'lidi') return Object.values(S.cities).reduce((a, c) => a + zije(c), 0);
  if (co === 'pratele') return FRAKCE.filter(f => prizen(f.id) >= 3).length;
  if (co === 'ukoly') return (S.stats.ukoly || 0) + (S.stats.prosby || 0);
  if (co === 'v:vse')
    return Object.values(S.cities).reduce((a, c) => a + Object.entries(c.yard?.made || {}).reduce((b, [k, n]) => b + (k[0] === '>' ? 0 : n), 0), 0);
  if (co === 'v:ocel') return (S.stats['v:ocel'] || 0) + Object.values(S.cities).reduce((a, c) => a + (c.yard?.made.ocel || 0), 0);
  // za obchod se počítá na desetníky, plán chce celé rubly
  return Math.floor((S.stats[co] || 0) + 1e-6);
}
export const petiletkaJde = () => krajuCelych() >= PET_KRAJU || mocS().hot.length > 0;
/** Tři plány na výběr; drží se, dokud si hráč nevybere. */
export function nabidka(): string[] {
  const m = mocS();
  // co v nabídce ještě dává smysl, to v ní zůstane; vymění se jen plán, který mezitím nejde splnit nebo mu zmizel háček
  const drzi = (m.nab || []).filter(id => dosazitelny(id) && platne([P5[id].hacek[0]]).length);
  if (m.nab?.length && drzi.length === m.nab.length) return m.nab;
  const hot = new Set(m.hot.map(h => h.id)),
    // háček, který dar kraje ruší, by nebyl háček
    L = PLANY5.filter(p => !hot.has(p.id) && !drzi.includes(p.id) && dosazitelny(p.id) && !(p.hacek[0] === 'myto' && dar('k:jih'))),
    r = rng(hash(S.seed + '/pet/' + m.hot.length));
  // když nových nezbývá dost, doplní se hotovými; plán s háčkem bez účinku až nakonec
  const zbyva = PLANY5.filter(p => !L.includes(p) && !drzi.includes(p.id) && dosazitelny(p.id)).sort(
    (a, b) => +!platne([a.hacek[0]]).length - +!platne([b.hacek[0]]).length
  );
  return (m.nab = [...drzi, ...[...r.shuf(L), ...zbyva].map(p => p.id)].slice(0, 3));
}
/** Cíl plánu: každá další pětiletka chce o něco víc. */
export const cilPlanu = (id: string) => {
  const p = P5[id];
  return p.stav ? p.n : Math.round(p.n * (1 + mocS().hot.length * 0.12));
};
/** Kolik toho ve světě ještě zbývá: pán, kterého už nikdo nehledá, hotový výzkum ani známé město se podruhé nepočítají. Do Moskvy se nemusí. */
const ZBYVA: Record<string, () => number> = {
  // výzkum bez konce se dá opakovat, kolikrát je potřeba: s ním je vědy vždycky dost
  veda: () => (VYZKUM.some(u => u.nek && otevreny(u)) ? Infinity : VYZKUM.filter(u => !u.nek && !S.vyz.includes(u.id)).length),
  pani: () => KRAJE_SVAZU.filter(k => !pan(k.id)).length,
  svetlo: () => MEST_SVAZU - svitiSvaz(),
  trat: () => useky().length - trate().length,
  // celá města, ne čtvrti: stejně, jak se počítá první návštěva
  cesty: () => CITIES.filter(c => c.kraj !== 'moskva' && !bylVeMeste(c.id)).length
};
/** Dá se plán ještě splnit? */
function dosazitelny(id: string): boolean {
  const n = cilPlanu(id),
    p = P5[id];
  return ZBYVA[id] ? ZBYVA[id]() >= n : !p.stav || mer(p.mer) < n;
}
/** Čeho už hráč dosáhl dřív, než si to naplánoval: plán, který měří stav, by jinak i s darem zmizel z nabídky. */
export const hotoveDilo = (): string[] =>
  petiletkaJde()
    ? PLANY5.filter(p => p.stav && mocS().p5?.id !== p.id && !mocS().dary.includes(p.dar[0]) && mer(p.mer) >= cilPlanu(p.id)).map(p => p.id)
    : [];
/** Uzná hotové dílo: dar navždy. Zkušenosti, bod za rychlost a pořadí plánů patří tomu, kdo plánoval. */
export function uznejDilo(G: Hra, id: string): boolean {
  if (!hotoveDilo().includes(id)) return false;
  const P = P5[id];
  mocS().dary.push(P.dar[0]);
  zapis('petiletka', `${P.cs}: uznáno i bez plánu. ${P.dar[2]}`);
  audio.slavnost('petiletka');
  G.save();
  return true;
}
/** Vzdá plán: háčky zmizí, dar nepřijde. */
export function vzdejPlan(G: Hra) {
  const m = mocS();
  if (!m.p5) return;
  zapis('petiletka', `Pětiletka ${m.hot.length + 1}: ${P5[m.p5.id].cs} zůstala na papíře`);
  m.p5 = undefined;
  m.hacky = [];
  m.nab = undefined;
  G.srovnejHacky();
  G.save();
}
export const postupPlanu = () => {
  const p = mocS().p5;
  if (!p) return null;
  const P = P5[p.id],
    ma = Math.max(0, P.stav ? mer(P.mer) : mer(P.mer) - p.z),
    // když mezitím ubylo i bez hráče, stačí dodělat, co ve světě zbývá: plán se nesmí zaseknout
    n = Math.max(1, Math.min(cilPlanu(p.id), ZBYVA[p.id] ? ma + Math.max(0, ZBYVA[p.id]()) : Infinity));
  return { P, n, ma: Math.min(n, ma), den: dayN() - p.od };
};
/** Háčky, které ke zvolenému plánu přibudou navíc: od třetí pětiletky jeden, od páté dva. */
export const hackyNavic = (id: string): string[] => {
  const k = mocS().hot.length,
    n = k >= 4 ? 2 : k >= 2 ? 1 : 0,
    r = rng(hash(S.seed + '/hac/' + k + id));
  return platne(r.shuf(PLANY5.filter(p => p.id !== id).map(p => p.hacek[0])).slice(0, n));
};
/** Háčky, které opravdu bolí: mýto po celém Svazu dar Jihu ruší, ať ho přinesl kterýkoli plán. */
export const platne = (L: string[]) => (dar('k:jih') ? L.filter(k => k !== 'myto') : L);
export function zacniPlan(G: Hra, id: string) {
  const m = mocS();
  m.p5 = { id, od: dayN(), z: P5[id].stav ? 0 : mer(P5[id].mer) };
  m.hacky = [P5[id].hacek[0], ...hackyNavic(id)];
  m.nab = undefined;
  G.srovnejHacky();
  zapis('petiletka', `Pětiletka ${m.hot.length + 1}: ${P5[id].cs}`);
  audio.sfx('level_up');
  G.save();
}
export function zkusPlan(G: Hra): { P: (typeof PLANY5)[0]; predem: boolean } | null {
  const p = postupPlanu();
  if (!p || p.ma < p.n) return null;
  const m = mocS(),
    predem = p.den <= 28;
  m.hot.push({ id: p.P.id, den: dayN(), za: p.den });
  if (!m.dary.includes(p.P.dar[0])) m.dary.push(p.P.dar[0]);
  m.hacky = [];
  m.p5 = undefined;
  G.srovnejHacky();
  stat('petiletek');
  if (predem) S.pts = (S.pts || 0) + 1;
  G.xp(1500);
  audio.slavnost('petiletka');
  zapis('petiletka', `Pětiletka ${m.hot.length} splněna${predem ? ' na 140 %' : ''}: ${p.P.dar[2]}`);
  G.save();
  return { P: p.P, predem };
}
export const hodnost = () => {
  let o = HODNOSTI[0];
  for (const h of HODNOSTI) if (kolikSviti() >= h[0] && krajuCelych() >= h[1]) o = h;
  return S.zena ? o[3] : o[2];
};

// ——— každý den ———
/** Kam se ve městě lidé ze slavnosti nastěhují: domů a do osad, jinde na ně žádné byty nečekají. */
export const kdeSeSlavi = (id: string) => zaznamy(id).filter(x => x.id === domov() || S.moc.osady[x.id]);
/** Kolik lidí by se po slavnostech mělo kam nastěhovat; -1 = hráč tam nemá dům ani osadu. */
export const mistProSlavnost = (id: string) => {
  const L = kdeSeSlavi(id);
  return L.length ? L.reduce((a, x) => a + Math.max(0, mista(x) - (x.lidi || 0)), 0) : -1;
};
/** Hotová přehrada v kraji zalévá pole sama. */
export const zavlaha = (kraj?: string) => !!S.moc?.st.some(x => x.hotovo && x.id === 'prehrada' && M(x.m).kraj === kraj);
export function denMoci(G: Hra, N: string[]) {
  const m = mocS(),
    get = (i: string, n: number) => pribude(skladDoma(), i, n);
  zmer(G);
  denTrati(N);
  let dane = 0,
    tisk = 0;
  for (const id of spravovana()) {
    const c = hlavniZ(id)!,
      C = cile(id),
      x = cisla(c);
    for (const { id: k } of CISLA) x[k] = clamp(+(x[k] + (C[k].v - x[k]) * 0.24 + R.f(-2, 2)).toFixed(1), 0, 100);
    dane += dan(c);
    if (c.vyhl === 'talony' && sviti(id)) tisk++;
    // vyhláška platí pro celé město, i pro jeho čtvrti
    // na brigádu chodí, kdo tu je a stojí na nohou: kdo je pryč, v zajetí nebo leží, tomu náladu nekazí
    if (c.vyhl === 'brigada')
      for (const q of zaznamy(id).flatMap(x => x.crew.filter(q => zdravy(q)))) q.mood = Math.max(-3, q.mood - 0.12 * naladaV());
    // kde se slaví, tam se zůstává
    if (c.vyhl === 'slavnost')
      for (const x of kdeSeSlavi(id)) {
        if (x.id === domov()) prijdou(x, R.int(1, 3), N, 'Ze slavnosti: ');
        else {
          const n = prijdou(x, R.int(1, 3));
          if (n)
            N.push(
              `${MESTO[x.id]?.cs || M(x.id).cs}: po slavnosti ${mn(n, 'člověk zůstal', 'lidé zůstali', 'lidí zůstalo')}. Žije jich tam ${x.lidi}`
            );
        }
      }
  }
  if (dane) {
    kapsa(dane);
    N.push(`Daně z měst: ${dane} ₽`);
  }
  m.infl = clamp(m.infl + tisk * 0.02 - (tisk ? 0 : 0.012), 0, 1);
  denProblemu(G, N);
  denStaveb(G, N);
  if (dar('k:zsibir')) get('ropa', 10);
  if (dar('k:vsibir')) get('drevo', 20);
  if (prizen('vedci') >= 3 && dayN() % 7 === 0) {
    const p = G.naucPlan();
    if (p) N.push('Vědci poslali plán: ' + p);
  }
  if (prizen('vedci') >= 2) {
    const b = boureCeka(dayN() + 1),
      h = (x: number) =>
        `${Math.floor(x)}:${String(Math.round((x % 1) * 6) * 10)
          .padStart(2, '0')
          .replace('60', '50')}`;
    if (b >= 0) N.push(`Vědci hlásí: zítra vánice od ${h(b)} do ${h(b + 5)}`);
    if (M(S.city)?.kraj === 'ukraj') N.push(`Vědci hlásí: zóna bude nejslabší ${klidZony()}`);
  }
  for (const k of KRAJE_SVAZU) if (zkusKraj(G, k.id)) N.push(`${k.cs} svítí celý. ${DAR[k.id].cs}: ${DAR[k.id].t}`);
  kontrolaPrizne(G);
}
function denProblemu(G: Hra, N: string[]) {
  const m = mocS();
  for (const p of [...m.prob]) {
    if (p.jak) {
      if (p.den! < dayN() - 1) m.prob = m.prob.filter(q => q !== p);
      continue;
    }
    if (p.do >= dayN() || resiSe(p)) continue;
    const t = propadl(p);
    if (t) N.push(t);
  }
  if (dayN() < 4 || zijeProblem().length >= 3) return;
  for (const id of R.shuf(spravovana())) {
    const c = hlavniZ(id)!;
    // v osadě se o všechno stará správce a po hráči nikdo nic nechce
    if (zaznamy(id).some(x => S.moc.osady[x.id])) continue;
    if (naProblem(id) || volaPotiz(id) || (!sviti(id) && zaznamy(id).reduce((a, x) => a + rozsviceno(x), 0) < 5)) continue;
    const x = cisla(c),
      nouze = CISLA.reduce((a, { id: k }) => a + Math.max(0, k === 'strach' ? x[k] - 58 : 40 - x[k]) / 40, 0);
    if (!R.ch(clamp(0.05 + nouze * 0.16, 0, 0.45))) continue;
    const p = novyProblem(id);
    if (p) N.push(`${M(id).cs}: ${PROBL[p.id].cs.toLowerCase()}`);
    break;
  }
}
function denStaveb(G: Hra, N: string[]) {
  rozbehniStavby();
  for (const x of mocS().st) {
    // trať, které dřív závěj spolkla koleje, se položí dodatečně
    if (x.hotovo && polozTrat(x)) N.push(`${ST5[x.id].cs}, ${M(x.m).cs}: koleje leží až do cíle`);
    if (x.hotovo || !x.do || x.do > dayN()) continue;
    const s = ST5[x.id];
    x.f++;
    x.do = undefined;
    if (x.f >= s.f.length) hotovaStavba(G, x, N);
    else {
      G.stavbaVeMeste(parcelaS(x)?.c.id || x.kde || x.m, s.prop, 'st' + x.f);
      N.push(`${s.cs}, ${kdeStavba(x)}: hotovo ${x.f} ze ${s.f.length}`);
    }
  }
}
/** Co zrovna stojí za pozornost: počet věcí, které na hráče čekají. */
export function ceka(G: Hra): number {
  return (
    zijeProblem().length +
    (petiletkaJde() && !mocS().p5 ? 1 : 0) +
    hotoveDilo().length +
    FRAKCE.filter(f => !maKlid(f.id) && mocS().zad[f.id] && stavZadosti(f.id).jde).length +
    (jeMale(S.city) ? 0 : +(!sviti() && trafa(S.city).ma > 0 && rozsv(G, S.city).jde))
  );
}
void has;
void spend;
void temp;
void STUPNE_F;
void objev;
void BEDNA;
export type { St, Mach };
