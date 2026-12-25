// Moskva je pozvánka, nikdy podmínka: projde všechna data a pravidla a dohraje celý Svaz bez ní.   node tools/test/spust.mjs moskva
// Texty nevypisuje (spoilery), jen kde ležely.
import { S, setS, newSave, stat, pan, dayN } from '../../src/core/state';
import { KRAJE, KRAJE_SVAZU, KRAJ } from '../../src/data/kraje';
import { CITIES, MESTO, MEST_SVAZU } from '../../src/data/cities';
import * as DMoc from '../../src/data/moc';
import * as DVyroba from '../../src/data/vyroba';
import * as DRaketa from '../../src/data/raketa';
import * as DAuta from '../../src/data/auta';
import * as DKraft from '../../src/data/kraft';
import * as DDilna from '../../src/data/dilna';
import * as DPostava from '../../src/data/postava';
import * as DProblemy from '../../src/data/problemy';
import * as DPoruchy from '../../src/data/poruchy';
import * as DRules from '../../src/data/rules';
import * as DItems from '../../src/data/items';
import * as DVeci from '../../src/data/veci';
import * as DUziti from '../../src/data/uziti';
import * as DOdkud from '../../src/data/odkud';
import * as DKuchyne from '../../src/data/kuchyne';
import * as DZbozi from '../../src/data/zbozi';
import * as DNajezdy from '../../src/data/najezdy';
import * as DBoj from '../../src/data/boj';
import * as DUcinky from '../../src/data/ucinky';
import * as DLide from '../../src/data/lide';
import * as DKorist from '../../src/data/korist';
import * as DJmena from '../../src/data/pojmenovane';
import { SIT } from '../../src/data/situace';
import { NEPRATELE, KRAJANE, SEFOVE } from '../../src/data/nepratele';
import { STANICE } from '../../src/data/radio';
import { VELKE, VSECHNY } from '../../src/data/hlasy';
import { okoli, jeMale } from '../../src/data/mista';
import { nove } from '../../src/game/cestuj';
import { velikost, zapomen } from '../../src/game/mesto';
import * as M from '../../src/game/moc';
import { zachyt } from '../../src/game/radio';

const { HLAVNI, SIDLO, DAR, STAVBY5, PLANY5, HODNOSTI, FRAKCE, STUPNE_F } = DMoc;
const chyby: string[] = [];
let kolik = 0;
const chci = (ano: any, co: string) => {
  kolik++;
  if (!ano) chyby.push(co);
};

// ——— 1. v datech, která něco chtějí nebo odemykají, o Moskvě není ani slovo ———
const videl = new Set<any>();
let retezcu = 0;
const projdi = (x: any, kde: string, h = 0) => {
  if (typeof x === 'string') {
    retezcu++;
    if (/moskv|москв/i.test(x) && !(kde.startsWith('moc.HLAVNI') || /\.(kraj|kr)\.\d+$/.test(kde))) chyby.push('zmínka: ' + kde);
    return;
  }
  // podmínky psané jako funkce: stačí přečíst, co v nich stojí
  if (typeof x === 'function') {
    if (/moskv/i.test(String(x))) chyby.push('podmínka: ' + kde);
    return;
  }
  if (!x || typeof x !== 'object' || h > 9 || videl.has(x)) return;
  videl.add(x);
  for (const k of Object.keys(x)) {
    if (/^moskva/.test(k) && !/\.(HLAVNI|VYROBA|LOZISKA|RAD_KRAJE)$/.test(kde)) chyby.push('klíč: ' + kde + '.' + k);
    projdi(x[k], kde + '.' + (Array.isArray(x) ? (x[k]?.id ?? k) : k), h + 1);
  }
};
for (const [n, d] of Object.entries({
  ...{ moc: DMoc, vyroba: DVyroba, raketa: DRaketa, auta: DAuta, kraft: DKraft, dilna: DDilna, postava: DPostava, problemy: DProblemy },
  ...{ poruchy: DPoruchy, rules: DRules, items: DItems, veci: DVeci, uziti: DUziti, odkud: DOdkud, kuchyne: DKuchyne, zbozi: DZbozi },
  ...{ najezdy: DNajezdy, boj: DBoj, ucinky: DUcinky, lide: DLide, korist: DKorist, jmena: DJmena }
}))
  // soupeři mají vlastní kontrolu níž
  for (const [k, v] of Object.entries(d)) if (k !== 'FOES') projdi(v, n + '.' + k);

// ——— 2. co je vázané na kraj, nesmí být jen v Moskvě ———
for (const d of Object.values(DItems.ITEMS)) chci(!d.kr || d.kr.some(k => k !== 'moskva'), 'věc jen z Moskvy: ' + d.id);
for (const j of DJmena.JMENA)
  chci(
    j.kr.some(k => k !== 'moskva'),
    'pojmenovaná věc jen z Moskvy: ' + j.id
  );
chci(!SEFOVE.moskva?.jm, 'po moskevském pánovi zbude věc, která jinde není');
/** Kořist z příhody, kterou jde potkat jen v Moskvě, musí jít získat i v jiné příhodě nebo z tabulek. */
const zeSituaci = (L: typeof SIT) =>
  new Set(L.flatMap(s => s.o.flatMap(v => [v.ok, v.no].flatMap(f => (f ? [f.give, f.jm, f.auto, f.plan, f.zver] : [])))).filter(Boolean) as string[]);
const jinde = zeSituaci(SIT.filter(s => !s.kraj || s.kraj.some(k => k !== 'moskva')));
for (const i of zeSituaci(SIT.filter(s => s.kraj?.every(k => k === 'moskva'))))
  chci(jinde.has(i) || DOdkud.odkudJe(i).some(z => z.jak !== 'hlavně'), 'jen z moskevské příhody: ' + i);
for (const f of Object.values(NEPRATELE))
  if (f.kr?.length && f.kr.every(k => k === 'moskva'))
    for (const [i] of f.loot) chci(DOdkud.odkudJe(i).some(z => z.jak !== 'mívá' && z.jak !== 'hlavně') || !DItems.ITEMS[i], `${i} má jen ${f.id}`);

// ——— 3. součty: celý Svaz je čtrnáct krajů ———
chci(KRAJE.length === 15 && KRAJE_SVAZU.length === 14 && !KRAJE_SVAZU.some(k => k.id === 'moskva'), 'celý Svaz nemá čtrnáct krajů');
chci(
  MEST_SVAZU === CITIES.length - 1 && MESTO.moskva.kraj === 'moskva' && CITIES.filter(c => c.kraj === 'moskva').length === 1,
  'Moskva není svůj vlastní kraj'
);
for (const k of KRAJE_SVAZU) {
  chci(HLAVNI[k.id] !== 'moskva' && MESTO[HLAVNI[k.id]]?.kraj === k.id, 'hlavní město leží jinde: ' + k.id);
  chci(SIDLO[k.id]?.length && DAR[k.id] && SEFOVE[k.id]?.jm && KRAJANE[k.id]?.length && STANICE[k.id], 'kraji něco chybí: ' + k.id);
  chci(k.start !== 'moskva' && MESTO[k.start]?.kraj === k.id, 'začátek leží jinde: ' + k.id);
  chci(!/metr[oaueě]/i.test(k.pravidlo + k.prav + k.rodak + DAR[k.id]?.cs + DAR[k.id]?.t), 'metro patří Moskvě: ' + k.id);
  chci(CITIES.filter(c => c.kraj === k.id).length > M.KRAJ_OSTATNI, 'kraj nemá dost měst: ' + k.id);
}
chci(!DAR.moskva && !SIDLO.moskva, 'Moskva se počítá mezi kraje, které něco dávají');
chci(!!KRAJ.moskva, 'chybí kraj moskva');

// ——— 4. velké stavby a raketa: všude i bez Moskvy, vysílač v každém kraji ———
for (const s of STAVBY5) {
  const L = CITIES.filter(c => c.id !== 'moskva' && s.smi(c));
  chci(L.length > 0, 'stavba jde jen v Moskvě: ' + s.id);
  if (['elektrarna', 'vysilac', 'trat'].includes(s.id))
    for (const k of KRAJE_SVAZU)
      chci(
        L.some(c => c.kraj === k.id),
        `${s.id} nejde v kraji ${k.id}`
      );
}

// ——— 5. dohraje se to bez ní: rozsvítí 342 měst, splní každý plán, dosáhne na nejvyšší hodnost ———
const G: any = {
  ui: { hud() {}, toast() {}, banner() {} },
  xp() {},
  pass() {},
  checkGoals() {},
  isHome: () => false,
  save() {},
  pridejVec() {},
  floor: null,
  city: null,
  yard: null,
  naucPlan: () => '',
  beds: () => 0,
  recruit: () => null
};
zapomen.nove = (id, seed, danger, m) =>
  ({
    ...{
      id,
      seed,
      danger,
      biome: 'tajga',
      gen: 2,
      kraj: m.kraj,
      vel: velikost(m),
      base: { b: 0, sec: 0, floor: 0, flat: 1 },
      own: [],
      houses: {},
      doors: {},
      boxes: {}
    },
    ...{ dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} }
  }) as any;
setS({ cities: {}, city: 'tula', seed: 77, zna: [], stats: {}, moc: undefined } as any);
const c0 = nove('tula');
setS(
  newSave(
    { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'stred', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
    77,
    'tula',
    c0
  )
);
G.c = S.cities.tula;
const m = M.mocS();
S.svit = {};
S.stanice = [];
for (const k of KRAJE_SVAZU) {
  S.svit![HLAVNI[k.id]] = 1;
  M.sefPadl(G, k.id);
  let n = 0;
  for (const c of CITIES) if (c.kraj === k.id && c.id !== HLAVNI[k.id] && n++ < M.KRAJ_OSTATNI) S.svit![c.id] = 1;
  chci(M.zkusKraj(G, k.id), 'kraj nejde rozsvítit: ' + k.id);
}
chci(M.krajuCelych() === 14 && S.stats.celychKraju === 14, 'krajů svítí ' + M.krajuCelych());
chci(M.svitiSvaz() === MEST_SVAZU, `svítí ${M.svitiSvaz()} z ${MEST_SVAZU}`);
chci(!S.svit!.moskva && !m.kraje.moskva && !pan('moskva'), 'Moskva se rozsvítila sama');
const N = HODNOSTI.at(-1)!;
chci(M.hodnost() === N[2] && M.kolikSviti() >= N[0], 'na nejvyšší hodnost nestačí celý Svaz');
chci(!M.zkusKraj(G, 'moskva'), 'Moskva se počítá mezi kraje');
for (const k of KRAJE_SVAZU) zachyt(G, k.id);
chci(KRAJE_SVAZU.every(k => S.stanice!.includes(k.id)) && !S.stanice!.includes('moskva'), 'stanice');
for (const k of KRAJE) chci(!M.SOUSEDI(k.id).includes('moskva') && M.SOUSEDI(k.id).length === 4, 'Moskva je v sousedech kraje ' + k.id);

/** Každý plán pětiletky splní svět, ve kterém Moskva není: spočítá, kam se dá nejdál dojít. */
const STROP: Record<string, () => number> = {
  svit: () => MEST_SVAZU,
  pani: () => KRAJE_SVAZU.length,
  mest: () => MEST_SVAZU,
  osad: () => CITIES.filter(c => c.kraj !== 'moskva').reduce((a, c) => a + okoli(c.id).filter(x => jeMale(x.id)).length, 0),
  stavby: () => STAVBY5.reduce((a, s) => a + CITIES.filter(c => c.kraj !== 'moskva' && s.smi(c)).length, 0),
  vyzkumu: () => DVyroba.VYZKUM.filter(u => !u.nek).length,
  pratele: () => FRAKCE.length
};
for (const p of PLANY5) {
  chci(p.n > 0 && (STROP[p.mer]?.() ?? 1e9) >= p.n, 'plán bez Moskvy nevyjde: ' + p.id);
  if (!STROP[p.mer]) chci(!/moskv/i.test(p.mer), 'plán měří Moskvu: ' + p.id);
}
for (const f of FRAKCE) {
  S.pov['f:' + f.id] = 100;
  chci(STUPNE_F.length === 4, 'stupně přízně');
  for (const [co] of f.skutek) chci(!/moskv/i.test(co), 'frakce chce Moskvu: ' + f.id);
}

// ——— 6. hlasy zvou všude, do Moskvy jen její vlastní ———
for (const h of VSECHNY as any[]) {
  const kr = h.kr || h.kraj;
  chci(!kr || kr !== 'moskva', 'běžný hlas volá do Moskvy: ' + h.id);
}
for (const k of KRAJE_SVAZU) chci((VELKE as any[]).filter(h => (h.kr || h.kraj) === k.id).length >= 5, 'málo velkých hlasů: ' + k.id);

void stat;
void dayN;
console.log(`prošel ${retezcu} textů a ${kolik} podmínek, ${KRAJE_SVAZU.length} krajů, ${MEST_SVAZU} měst`);
if (chyby.length) {
  console.log([...new Set(chyby)].slice(0, 60).join('\n'));
  console.log('CHYB', chyby.length);
  process.exitCode = 1;
} else console.log('OK');
