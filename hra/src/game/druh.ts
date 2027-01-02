// POZOR, PROZRAZUJE: řeč s vlastními lidmi. Co jim je, co si myslí o ostatních, co jim jde dát a jak s nimi posedět.
import { naladaDolu } from './vliv';
import { S, add, clamp, dayN, has, it, kPraci, proNedam, stat, take, val, volne, zRuky, zaplat, kapsa, radsiNe } from '../core/state';
import type { City, Clovek, Crew, St } from '../core/state';
import { hash, R } from '../core/rng';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { CO_POMUZE, DALSI, DAREK, JAK_JE, NAZOR, POSEZENI, type JakMu } from '../data/druh';
import { MESTO } from '../data/cities';
import { misto, odVlaku } from '../data/mista';
import { mestoNaSnimku, rodne, slovoKeSnimku, ukazat } from './snimek';
import { uCekarny, uOdstavne } from './nadrazi';
import { STAV_V } from '../data/vztahy';
import { PRN } from '../data/lide';
import { naVlaku } from './souprava';
import { bonusyT } from './bonusy';
import { QN } from '../data/items';
import type { Hra } from './base';
import { chceJit, dozrajeDoRana, jedlici, nezbyde, pijeTen, probuzeni, smir, snidane, variRano, zabava } from './domov';
import { spoluhraci } from './karty';
import { obdarovan } from './moc';
import { kamDomu, nocRec, pamatuj, poznej, praceRec, praniJak, praniRec, maRys, odhal, tajD, tajnaCesta, tajRec, veta, vylec } from './lide';
import { naDvaTip, neumiJidla, naucJidlo, procNeCaj, procNeNaDva, rukopis, sednoutKJidlu } from './hrnec';
import { dojdiK } from './misto';
import { druhyPoklop, ukazCestu } from './podzemi';
import { zapis } from './denik';
import { PROVEDE } from '../data/vzpominky';
import { domu, jeMuj, kdePryc, kolikParty, lezi, osetreni, osetri, vem } from './parta';
import { volnoJmen } from './obyvatele';
import { vejde, zeZasilky } from './obchod';
import { srovnejVypravy } from './vyprava';
import { cerstva, chut, DARKY, JIDLO_DAR, jdeDat, klicKusu, tajemstvi, tajOff, zeZakazky, ZE_ZAK, type Moz, type Odp } from './rozhovor';
import { domov, maDomov } from './svet';
import { dejUc, zrusUc } from './ucinky';
import { hotovyUkol, pohrbeno, slib, SLIB, slibChce, slibNe, ukolOd, BEZ_TERMINU } from './ukoly';
import { ukolCs } from './adresa';
import { vedle } from './veci';
import { cvic } from './vyvoj';
import { chemie, manzel, odejde, protejsek, stavV, vsichni, vztah } from './vztahy';

const krestni = (q: Crew) => q.name.split(' ')[0];
const zn = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/** Tvary podle rodu toho, o kom je řeč. */
const oNem = (t: string, x: Crew) => t.replace(/<([^<>|]*)\|([^<>|]*)>/g, (_, a, b) => (x.f ? b : a));
/** Jiná věta, než jakou právě řekl. */
const jinak = (L: string[], bylo = '') => R.pick(L.length > 1 ? L.filter(t => t !== bylo) : L);
/** Je sklad na dosah? Doma, na dvoře a u skladu venku. V cizím bytě přes půl města ne. */
export const nadosah = (G: Hra) => G.isHome() || G.naDvore() || vedle(G).includes('sklad');
/** Odkud se jim dává: z batohu, a kde je sklad na dosah, i z něj. */
export const zCeho = (G: Hra): St[][] => (nadosah(G) ? [S.inv, S.store] : [S.inv]);
/** Co se s ním dneska už dělalo. Zítra se začíná znova. */
const dnes = (q: Crew): Record<string, number> => (q.dnes?.[0] === dayN() ? q.dnes : (q.dnes = [dayN(), {}]))[1];
/** Karta člověka. Kdo ji ze staré pozice nemá, mluví podle toho, co se o něm ví. */
const kdoTo = (q: Crew): Clovek =>
  S.lide[q.id] ||
  ({
    ...q,
    prani: undefined,
    vek: q.vek || 32,
    kraj: q.kraj || '',
    rysy: q.rysy || [],
    zn: (q.zn ||= []),
    dov: q.dov || {},
    pam: [],
    vz: 30,
    mesto: ''
  } as any);
/** Pozná kus jeho povahy a zapíše ho na kartu. */
function zjisti(q: Crew, sila: number, x: string | null = poznej(kdoTo(q), sila)): string | undefined {
  if (!x) return undefined;
  odhal(q, x);
  return x;
}
/** Přidá věrnost a náladu, a řekne kolik. Kdo by za hráče dýchal, tomu se přidává pomaleji, stejně jako ráno. */
export function pridej(q: Crew, v: number, m: number): string[] {
  const bylo = q.ver ?? 50;
  q.ver = clamp(bylo + v * (bylo > 80 && v > 0 ? 0.4 : 1), 0, 100);
  q.mood = clamp(q.mood + naladaDolu(m), -3, 3);
  const d = Math.round(q.ver) - Math.round(bylo);
  return d ? ['věrnost ' + zn(d)] : [];
}

/** Kolik věrnosti opravdu přibude: přes sto už to nejde. */
export const verNavic = (q: Crew, n = 25) => Math.max(0, Math.round(clamp((q.ver ?? 50) + n, 0, 100)) - Math.round(q.ver ?? 50));
/** Totéž větou pod tlačítko. */
const verCs = (q: Crew) => (verNavic(q) ? `Věrnost +${verNavic(q)}.` : 'Víc už ti věřit nemůže, ale potěší to.');
/** Kolik přibylo za poslední splněné přání. Říká se to, co se opravdu stalo. */
let pribylo = 0;
export const pribyloVer = () => pribylo;
const pozVer = (cs = '') => (pribylo ? [`${cs ? cs + ': ' : ''}věrnost +${pribylo}`] : cs ? [cs] : []);

/** Nálada slovem a jejím znakem. Všude stejně: na kartě, v rozhovoru i pod myší. */
export const naladaCs = (q: Crew): [string, string] =>
  q.mood < -1
    ? ['chce pryč', 'vztek']
    : q.mood < 0
      ? [q.f ? 'nespokojená' : 'nespokojený', 'vztek']
      : [q.mood > 1.5 ? 'jako doma' : 'v pohodě', 'heart'];

// ——— jak mu je ———
/** Město, kde bydlí ten, kdo s hráčem nejde. */
const bydliV = (q: Crew) => (S.parta.includes(q) ? undefined : Object.values(S.cities).find(x => x.crew?.includes(q)));
/** Ráno u něj: s kým spí a jí, z čeho a ve kterém městě. Kdo jde s hráčem, jí s ním, ostatní doma ze svého. */
function ranoU(G: Hra, q: Crew): { c: City; naj: Crew[]; zas: St[][]; doma: boolean; vlak: boolean } {
  const m = bydliV(q);
  if (maDomov(G.c) && (!m || m === G.c)) return { c: G.c, naj: jedlici(G.c), zas: [S.store], doma: true, vlak: false };
  if (m && m !== G.c) return { c: m, naj: m.crew.filter(x => !x.vyp), zas: [m.sklad || []], doma: maDomov(m), vlak: false };
  return { c: G.c, naj: S.parta, zas: naVlaku() ? [S.store, S.inv] : [S.inv], doma: false, vlak: naVlaku() };
}
export const sKym = (G: Hra, q: Crew) => ranoU(G, q).naj;
/** Na jak velkou část z nich ráno nezbyde jídlo: 0 nikdo, 1 všichni. */
function hladRano(G: Hra, q: Crew): number {
  const { c, naj, zas, vlak } = ranoU(G, q);
  return naj.length ? nezbyde(c, naj, zas, vlak, dozrajeDoRana(G, c)) / naj.length : 0;
}
/** Jedno možné ráno: jestli se najedl, co udělá věrnost a jestli odejde. */
type Rano = { hlad: boolean; mood: number; ver: number; v: number; jde: boolean };
/**
 * Jak může ráno dopadnout, když se do té doby nic nezmění. Na koho nezbyde, kdo dostane teplé a kdo láhev, to rozhoduje pořadí u stolu,
 * a manželé u něj sedí spolu: počítají se jen rána, která se společnou zásobou opravdu můžou přijít.
 */
function rana(G: Hra, q: Crew): { hlad: number; L: Rano[] } {
  const r = ranoU(G, q),
    N = r.naj.length,
    den = dayN() + 1,
    m = manzel(q),
    // manželé odejdou spolu, nebo vůbec; kdo u toho není, ten nikam nejde a druhému to rozmluví
    s = m && r.naj.includes(m) ? m : undefined;
  // kdo s nimi nejí, toho se ráno netýká
  if (!r.naj.includes(q)) return { hlad: 0, L: [{ hlad: false, mood: q.mood, ver: q.ver ?? 50, v: 0, jde: false }] };
  const lahvi = zRuky(r.zas, 'vodka'),
    R0 = { ...r, zab: zabava(), den },
    vari = variRano(r.c) > 0,
    pije = (x: Crew) => pijeTen(x, den),
    jinych = r.naj.filter(x => x !== q && x !== s && pije(x)).length,
    L = new Map<string, Rano>();
  for (const { hlad, tepla } of snidane(r.c, r.naj, r.zas, r.vlak, dozrajeDoRana(G, r.c))) {
    // stačí okraje: první dva a poslední dva hladoví, najedení teplým a najedení studeným
    const mista = [...new Set([0, hlad, hlad + tepla, N].flatMap(x => [x - 2, x - 1, x, x + 1]))].filter(i => i >= 0 && i < N),
      jak = (x: Crew, i: number, lahev: boolean) => {
        const p = probuzeni(x, R0, { hlad: i < hlad, tepla: vari || i - hlad < tepla, lahev });
        return { hlad: i < hlad, ...p, jde: chceJit(x, p.ver, p.mood, i < hlad) };
      },
      pridej = (a: Rano, b?: Rano) => {
        const jde = a.jde && (!m || !!b?.jde),
          o = { ...a, jde, ver: a.jde && !jde ? Math.max(a.ver, 12) : a.ver };
        L.set([o.hlad, o.mood, o.ver, o.jde].join(), o);
      };
    for (const i of mista)
      for (const j of s ? mista : [-1]) {
        if (i === j) continue;
        // kolik jiných pijáků si vezme láhev před prvním z nich a kolik mezi nimi
        const [a, b] = s ? [Math.min(i, j), Math.max(i, j)] : [i, N],
          za = Math.max(0, N - 1 - b),
          mezi = b - a - 1;
        for (let x = Math.max(0, jinych - mezi - za); x <= Math.min(a, jinych); x++)
          for (let y = Math.max(0, jinych - x - za); y <= Math.min(mezi, jinych - x); y++) {
            const prvni = lahvi > x,
              druhy = lahvi > x + y + +pije(!s || i < j ? q : s);
            if (!s) pridej(jak(q, i, prvni));
            else pridej(jak(q, i, i < j ? prvni : druhy), jak(s, j, i < j ? druhy : prvni));
          }
      }
  }
  return { hlad: hladRano(G, q), L: [...L.values()] };
}
/** O kolik se do rána pohne jeho věrnost, když se nic nezmění: `v` když se nají, `h` když na něj nezbyde, `hlad` jak je to jisté. */
export function vernostZitra(G: Hra, q: Crew) {
  const { hlad, L } = rana(G, q),
    nej = (h: boolean) => Math.min(...(L.some(x => x.hlad === h) ? L.filter(x => x.hlad === h) : L).map(x => x.v));
  return { v: nej(false), h: nej(true), hlad };
}
/** Totéž slovy, i s tím, jestli ráno neodejde. */
export function doRana(G: Hra, q: Crew): { t: string; v: number } {
  const { L } = rana(G, q),
    o = (x: Rano) => Math.round(x.ver - (q.ver ?? 50)),
    vse = L.every(x => x.jde),
    muze = L.some(x => x.jde),
    [a, b] = [Math.min(...L.map(o)), Math.max(...L.map(o))],
    // jen jídlo není jisté: řekne se to horší a proč
    H = [...new Set(L.filter(x => x.hlad).map(o))],
    jenHlad = a !== b && H.length === 1 && H[0] === a && new Set(L.filter(x => !x.hlad).map(o)).size === 1,
    t = jenHlad
      ? `${a ? zn(a) : 'beze změny'}, když na ${q.f ? 'ni' : 'něj'} nezbyde jídlo`
      : a === b
        ? a
          ? zn(a)
          : 'beze změny'
        : `${zn(a)} až ${zn(b)}`;
  return { t: t + (muze ? `${jenHlad ? ',' : ''} a ${vse ? '' : 'možná '}odejde` : ''), v: muze ? Math.min(-1, a) : a };
}
/** Co ho zrovna nejvíc tíží. */
export function jakMu(G: Hra, q: Crew): { k: JakMu; co?: Crew } {
  if (lezi(q)) return { k: 'rana' };
  // hlad má, na koho dnes opravdu nezbylo; kdo se najedl, toho trápí až zítřek
  if (hladRano(G, q)) return { k: q.hl === dayN() && q.jed !== dayN() ? 'hlad' : 'rano' };
  if ((q.ver ?? 50) < 20) return { k: 'odejit' };
  const x = sKym(G, q).find(x => x !== q && smir(q, x)),
    p = protejsek(q);
  if (x) return { k: 'nesnese', co: x };
  if (p && S.parta.includes(q) !== S.parta.includes(p)) return { k: 'stesk', co: p };
  if (q.mood < -1) return { k: 'spatne' };
  if (maRys(q, 'opilec') && !ranoU(G, q).zas.some(L => volne(L, 'vodka'))) return { k: 'zizen' };
  return { k: q.mood > 1.4 || (q.ver ?? 50) >= 80 ? 'dobre' : 'ujde' };
}
/** První věta, když ho hráč osloví. */
export function osloven(G: Hra, q: Crew): string {
  const { k, co } = jakMu(G, q);
  // co nespěchá, s tím nezačíná pokaždé
  const kk = ['nesnese', 'stesk', 'zizen', 'dobre'].includes(k) && R.ch(0.4) ? 'ujde' : k;
  return veta(R.pick(JAK_JE[kk]), q.f, co ? krestni(co) : '');
}

// ——— co s ním jde dělat ———
/** Proč s hráčem zrovna nemůže jít, nebo zůstat doma. Prázdné = může. Stejně na kartě i v rozhovoru. */
export function procNejde(G: Hra, q: Crew): string {
  if (S.parta.includes(q)) return domov() ? '' : 'Zatím nemáš domov, nemá kde zůstat.';
  if (q.vyp) return `Teď ${kdePryc(q)}.`;
  // ve vlaku i v každém vlastním bytě je hráč doma, ale na člověka zavolá, jen když je ve městě, kde ten člověk bydlí
  const uNej = (bydliV(q)?.id || domov()) === S.city;
  if (naVlaku() ? !uVlakuDoma(G) : !(uNej && (G.isHome() || G.naDvore())) && !uVlakuDoma(G))
    return `Musíš se pro ${q.f ? 'ni' : 'něj'} zastavit doma.`;
  if (lezi(q)) return 'Nejdřív se musí vyležet.';
  return S.parta.length >= kolikParty() ? 'Víc lidí s tebou nepůjde. Místo přidá Velení nebo kasárenský vůz.' : '';
}
/** Ve městě, kde je domov, sedí hráč ve stojícím vlaku nebo je na nádraží: na lidi z domu zavolá a přijdou. */
const uVlakuDoma = (G: Hra) => {
  if (odVlaku(S.city) !== domov()) return false;
  if (naVlaku()) return !S.vlak!.j;
  if (G.floor || !G.city) return false;
  return [uCekarny(G.city), uOdstavne(G.city)?.p].some(p => p && Math.hypot(p[0] - G.me.x, p[1] - G.me.z) < 45);
};
/** Kam jdou jeho věci: do skladu města, kde bydlí. Kdo je s hráčem, tomu do batohu, pokud sklad není po ruce. */
export function kamVeci(G: Hra, q: Crew): St[] {
  const m = !S.parta.includes(q) && Object.values(S.cities).find(x => x.crew?.includes(q));
  if (m && m.id !== S.city) return (m.sklad ||= []);
  return (S.parta.includes(q) ? nadosah(G) : maDomov(G.c)) ? S.store : S.inv;
}
/** Co má od hráče na sobě, to nechá na místě: přesně ty kusy, i s náboji a vylepšením. Vrátí, co to bylo. */
export function nechaVystroj(q: Crew, kam: St[]): string {
  const L = Object.values(q.eq || {}).filter(Boolean) as St[];
  for (const s of L) add(kam === S.store && vejde('sklad', s.i) < 1 ? S.inv : kam, s);
  delete q.eq;
  return L.map(s => it(s).cs.toLowerCase()).join(', ');
}
/** Odejde od hráče i s tím, s kým je svůj, ať z jakéhokoliv důvodu. Jejich výstroj zůstane tam, kde bydleli. */
export function odejdeOd(G: Hra, q: Crew, vz?: number): { L: Crew[]; nechali: string } {
  const kde = new Map([q, manzel(q)].filter(Boolean).map(y => [y!, kamVeci(G, y!)])),
    L = odejde(q, vz);
  return {
    L,
    nechali: L.map(y => nechaVystroj(y, kde.get(y)!))
      .filter(Boolean)
      .join(', ')
  };
}
/** Rozloučí se s ním nadobro. Odejde i s tím, s kým je svůj, a co mají od hráče na sobě, to mu nechají. */
export function rozluc(G: Hra, q: Crew) {
  for (const y of odejdeOd(G, q, 0).L) if (S.lide[y.id]) pamatuj(S.lide[y.id], 'nechal');
  srovnejVypravy();
  (G as any).oblecParty?.();
}
/**
 * Kdo může uvolnit místo novému člověku a co s ním bude: z plné party se jde domů.
 * Když hráč neuživí víc lidí ani doma, nebo domov nemá, odejde ten vybraný nadobro.
 */
export function zaKoho(): { q: Crew; jak: 'domu' | 'pryc' }[] {
  const plno = volnoJmen() < 1,
    L = plno ? [...S.parta, ...(S.cities[domov()]?.crew || [])] : S.parta;
  return L.filter(q => !q.vyp && !manzel(q)?.vyp).map(q => ({ q, jak: plno || !domov() ? 'pryc' : 'domu' }));
}
export const uvolniMisto = (G: Hra, z: { q: Crew; jak: 'domu' | 'pryc' }) => (z.jak === 'pryc' ? rozluc(G, z.q) : void domu(G as any, z.q));
/** Totéž malým písmem pod volbou. */
const male = (t: string) => t && t[0].toLowerCase() + t.slice(1).replace(/\.$/, '');
const NACINI = ['krumpac', 'lopatka'];
/** Proč teď není čím kopat; '' = je. Lopata zavřená doma na druhém konci města nepomůže. */
export const bezNacini = (G: Hra): string => {
  const ma = (L: (St | null | undefined)[]) => L.some(s => !!s && NACINI.includes(s.i));
  return ma([...zCeho(G).flat(), ...Object.values(S.eq)]) ? '' : ma(S.store) ? 'náčiní leží ve skladu' : 'chybí lopatka nebo krumpáč';
};
/** Proč na něj hráč zrovna nedosáhne: je v zajetí, na výpravě, nebo doma a hráč ne. '' = stojí u něj. */
export const daleko = (G: Hra, q: Crew): string =>
  q.vyp ? kdePryc(q) : S.parta.includes(q) || (bydliV(q)?.id === S.city && (G.isHome() || G.naDvore())) ? '' : 'je doma';
/** Co s ním jde vyřídit i na dálku: zaplatit za něj, vykopat hrob, odevzdat hotový slib. Všechno ostatní chce, aby tu byl. */
const naDalku = (k: Clovek, id: string) =>
  ['nic', 'karta', 'ven'].includes(id) || (id === 'prani' && (!!ukolOd(k.id)?.hot || ['dluh', 'hrob'].includes(k.prani!)));
/** Jaký kus výbavy to je: jakost, opotřebení a co má navíc. */
const jakyKus = (s: St) =>
  it(s).slot ? [QN[s.q || 0], (s.o || 0) > 4 ? `opotřebení ${Math.round(s.o!)} %` : '', ...bonusyT(s.m || [])].filter(Boolean).join(', ') : undefined;
/** Šachovnice postavená v bytě, kde hráč zrovna je: přenosné šachy k ní nejsou potřeba. */
const maStolek = (G: Hra) => G.isHome() && !!G.floor?.puts.some(p => (p.k as string) === 'sachy_stolek' && !p.broken);
/** Kolik si toho za den vezme. */
const DARU = 3;
export function moznostiDruh(G: Hra, q: Crew, sub = ''): Moz[] {
  const pryc = daleko(G, q),
    L = nabidka(G, q, sub);
  return pryc ? L.map(m => (m.off || naDalku(kdoTo(q), m.id) ? m : { ...m, off: pryc })) : L;
}
function nabidka(G: Hra, q: Crew, sub: string): Moz[] {
  const k = kdoTo(q),
    d = dnes(q),
    Z = zCeho(G),
    o: Moz[] = [];
  if (sub.startsWith('zas:')) {
    const id = sub.slice(4);
    return zeZakazky(id, id === 'prani' ? k.pn! : Z.flat().find(s => 'dej:' + klicKusu(s) === id)?.i);
  }
  if (sub === 'dat') {
    if ((d.dar || 0) >= DARU) return [{ id: 'nic', cs: 'Dneska už si nic nevezme', ic: 'x', off: 'zkus to zítra' }];
    const videt = new Set<string>();
    for (const s of Z.flat()
      .filter(s => jdeDat(s) && !radsiNe(s) && (JIDLO_DAR.includes(s.i) || DARKY.includes(s.i)))
      .sort((a, b) => val({ ...a, n: 1 }) - val({ ...b, n: 1 }))) {
      const id = klicKusu(s);
      if (videt.has(id)) continue;
      videt.add(id);
      const cizi = zeZasilky(s.i, 1) > 0;
      o.push({
        // co patří zákazníkovi, to se nedá jedním klikem, ani když ten druhý patří k partě
        id: (cizi ? '>zas:' : '') + 'dej:' + id,
        cs: it(s).cs,
        // dvě ušanky nejsou totéž: ať je vidět, kterou dává
        pod: cizi ? ZE_ZAK : jakyKus(s),
        ic: 'gift',
        im: s.i,
        n: Z.reduce((a, L) => a + L.reduce((b, x) => b + (jdeDat(x) && klicKusu(x) === id ? x.n : 0), 0), 0),
        zl: cizi,
        t: cizi
          ? 'Patří k nákladu, který vezeš na zakázku.'
          : d.dar
            ? 'Dáš jeden kus. Dneska už potěší míň.'
            : 'Dáš jeden kus. Zvedne to věrnost i náladu.'
      });
    }
    if (!o.length) o.push({ id: 'nic', cs: 'Nemáš co dát', ic: 'x', off: 'jídlo, tabák, čaj, drobnosti' });
    return o;
  }
  if (sub === 'ptat') {
    const L = znami(q);
    o.push({
      id: 'jak',
      cs: 'Jak ti je?',
      ic: 'heart2',
      t: 'Co ho trápí a co s tím.'.replace('ho', q.f ? 'ji' : 'ho'),
      off: (d.jak || 0) > 1 ? 'to už víš' : undefined
    });
    if (L.length)
      o.push({
        id: 'lidi',
        cs: 'Co ostatní?',
        ic: 'people',
        t: 'Koho má rád[|a] a koho nesnese.'.replace('[|a]', q.f ? 'a' : ''),
        off: (d.lidi || 0) >= Math.min(3, L.length) ? 'víc neřekne' : undefined
      });
    o.push({
      id: 'osobe',
      cs: 'Kdo jsi byl{|a} dřív?'.replace('{|a}', q.f ? 'a' : ''),
      ic: 'person',
      t: 'Poznáš povahu a kus minulosti.' + ((q.ver ?? 50) < 60 ? ' Co jinak tají, řekne až od věrnosti 60.' : ''),
      off: (d.osobe || 0) > 2 ? 'víc neřekne' : undefined
    });
    o.push({ id: 'zpravy', cs: 'Co je nového?', ic: 'note', t: 'Nájezdy a co se povídá.', off: d.zpravy ? 'to už víš' : undefined });
    if (neumiJidla().length)
      o.push({
        id: 'recept',
        cs: 'Znáš nějaký recept?',
        ic: 'pot',
        t: 'Naučí tě jedno jídlo, které ještě neumíš.',
        off: k.rec ? 'víc jich nezná' : (q.dov?.var || 0) < 25 && (q.vek || 30) < 50 && (q.ver ?? 50) < 45 ? 'až ti bude víc věřit' : undefined
      });
    if (S.sni)
      o.push({
        id: 'snimek',
        cs: 'Ukázat snímek z družice',
        ic: 'foto',
        t: k.sni === 1 && ukazat(k) ? 'Teď už tam jeho město svítí.'.replace('jeho', q.f ? 'její' : 'jeho') : 'Bude hledat svoje město.',
        off: ukazat(k)
          ? undefined
          : k.sni === 1
            ? 'její město tam pořád není'.replace('její', q.f ? 'její' : 'jeho')
            : 'už ho viděl' + (q.f ? 'a' : '')
      });
    const nov = cerstva(q.name);
    o.push({
      id: 'novina',
      cs: 'Říct novinu',
      ic: 'note',
      t: nov ? `„${nov}“` : 'Co se ti stalo v posledních dnech.',
      off: !nov ? 'nic čerstvého nevíš' : d.novina ? 'už to slyšel' + (q.f ? 'a' : '') : undefined
    });
    return o;
  }
  if (sub === 'spolu') {
    const mam = (i: string) =>
      zRuky(Z, i) ? (Z.some(L => kPraci(L, i) >= 1) ? undefined : 'zbylo jen svěřené') : proNedam(Z, i) || 'chybí ' + it(i).cs.toLowerCase();
    o.push({
      id: 'durak',
      cs: 'Karty: durak',
      ic: 'karty',
      t: 'Sblíží vás to. Přisednout může i někdo další.',
      off: lezi(q) ? 'napřed se musí vyležet' : spoluhraci(G).some(x => x.id === q.id) ? undefined : 'karty se hrají doma'
    });
    o.push({
      id: 'caj',
      cs: 'Uvařit čaj',
      ic: 'cup',
      im: 'caj',
      t: 'Zahřeje oba. Jeden čaj a dvacet minut.',
      off: d.caj ? 'dnes stačilo' : mam('caj') || procNeCaj(G) || undefined
    });
    o.push({
      id: 'vecere',
      cs: 'Najíst se spolu',
      ic: 'pot',
      im: 'esus',
      t: naDvaTip(Z, q.id, krestni(q), q.f),
      off: lezi(q) ? 'napřed se musí vyležet' : procNeNaDva(Z, q.id, d.vecere)
    });
    o.push({
      id: 'vodka',
      cs: 'Napít se spolu',
      ic: 'vodka',
      im: 'vodka',
      t: 'Rozváže jazyk oběma. Jedna vodka.',
      off: d.vodka ? 'dnes stačilo' : mam('vodka')
    });
    const stolek = maStolek(G);
    if (stolek || Z.concat([S.store]).some(L => has(L, 'sachy')))
      o.push({
        id: 'sachy',
        cs: 'Šachy',
        ic: 'sachy',
        im: 'sachy',
        t: 'Hodina ticha ve dvou.',
        off: d.sachy ? 'dnes už ne' : stolek || Z.some(L => has(L, 'sachy')) ? undefined : 'máš je doma'
      });
    const h = ['harmonika', 'kytara'].find(i => Z.some(L => has(L, i)));
    if (h) o.push({ id: 'hudba', cs: 'Zahrát', ic: 'music', im: h, t: 'Zlepší náladu všem tvým kolem.', off: d.hudba ? 'dnes už ne' : undefined });
    return o;
  }
  o.push(...prani(G, q, k, Z), ...sverene(G, q, k, Z));
  const os = osetreni(G, q),
    ven = S.parta.includes(q),
    ne = male(procNejde(G, q));
  if (os)
    o.push({
      id: 'osetrit',
      cs: os.cizi && !os.zbyt ? 'Ošetřit ze zásilky' : 'Ošetřit',
      ic: 'bandage',
      im: os.s?.i,
      off: os.s ? os.zbyt : 'chybí obvaz nebo lék',
      t: lezi(q) ? `Vstane dřív, o ${mn(os.hod, 'hodinu', 'hodiny', 'hodin')}.` : `Přidá ${os.hp} životů.`
    });
  o.push({ id: '>ptat', cs: 'Zeptat se', ic: 'talk', sub: 'ptat', t: 'Jak je, co si myslí o ostatních a co má za sebou. Jednou denně to potěší.' });
  o.push({
    id: '>dat',
    cs: 'Dát něco',
    ic: 'gift',
    sub: 'dat',
    off: (d.dar || 0) >= DARU ? 'dneska už si nic nevezme' : undefined,
    t: 'Jídlo nebo dárek. Zvedne to věrnost.'
  });
  if (k.prani !== 'spolecnost' || !S.lide[q.id])
    o.push({ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t: 'Karty, čaj, vodka nebo šachy.' });
  o.push({
    id: 'ven',
    cs: ven ? 'Zůstaň doma' : 'Pojď se mnou',
    ic: ven ? 'home' : 'walk',
    off: ne || undefined,
    t: ven ? (G.c.id === domov() ? 'Zůstane doma a pomůže tam, kde je třeba.' : 'Vrátí se domů po svých.') : 'Bude bojovat po tvém boku.'
  });
  o.push({ id: 'karta', cs: 'Výbava a karta', ic: 'armor', t: 'Co má na sobě, co umí a jestli má jít na výpravu.' });
  return o;
}
/** Co by chtěl a jestli to jde splnit hned. */
function prani(G: Hra, q: Crew, k: Clovek, Z: St[][]): Moz[] {
  if (!S.lide[q.id]) return [];
  const u = ukolOd(k.id),
    p = k.prani,
    t = praniJak(k) + ' ' + verCs(q);
  if (u?.hot) return [{ id: 'prani', cs: 'Je to hotové', ic: 'check', t: ukolCs(u) + '. ' + verCs(q) }];
  if (u) return [{ id: 'nic', cs: ukolCs(u), ic: u.ic, off: 'ještě to není' }];
  if (!p || p === 'prace') return [];
  if (p === 'vec' || p === 'lek')
    return [
      {
        id: zRuky(Z, k.pn!) && zeZasilky(k.pn!, 1) ? '>zas:prani' : 'prani',
        pod: zRuky(Z, k.pn!) && zeZasilky(k.pn!, 1) ? ZE_ZAK : undefined,
        cs: 'Dát: ' + it(k.pn!).cs,
        ic: 'gift',
        im: k.pn,
        off: zRuky(Z, k.pn!) ? undefined : proNedam(Z, k.pn!) || 'nemáš u sebe',
        t
      }
    ];
  if (p === 'dluh')
    return [{ id: 'prani', cs: `Zaplatit ${k.pn} ₽`, ic: 'coin', off: S.rub >= +k.pn! ? undefined : `máš jen ${Math.floor(S.rub)} ₽`, t }];
  if (p === 'hrob') return [{ id: 'prani', cs: 'Vykopat hrob', ic: 'hrob', off: bezNacini(G) || undefined, t: 'Hodina a půl práce. ' + verCs(q) }];
  if (p === 'spolecnost') return [{ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t }];
  return [
    {
      id: 'slib',
      cs: SLIB[p]?.replace('{co}', MESTO[k.pn!]?.cs || '?') || 'Slíbit pomoc',
      ic: 'quest',
      pod: slibChce(k),
      off: slibNe(k, G) || undefined,
      t: `${praniJak(k)} ${BEZ_TERMINU}`
    }
  ];
}
/** Co jde u parťáka udělat s tím, s čím se svěřil: k udavači nejde a vyhodit se dá jinde. */
const JAKO_DRUH = ['mlcet', 'pulka', 'zaplatit', 'lecit', 'kod', 'obratit', 'ucit', 'vratit', 'vzit', 'slibit', 'mapa', 'odpustit'],
  /** tohle jde jen tam, kde to ten člověk zná */ TAM = ['pulka', 'vratit', 'mapa', 'vede'];
/** Čím se tají, na co přijetím do party nepřišel. Zůstává mu to, dokud to spolu nevyřeší. */
function sverene(G: Hra, q: Crew, k: Clovek, Z: St[][]): Moz[] {
  if (!S.lide[q.id] || !k.taj || !k.tajz) return [];
  const doma = k.tajm || S.city,
    jinde = doma !== S.city ? 'jen tam, kde to zná: ' + (misto(doma)?.cs || '') : undefined,
    jmeno = krestni(q),
    V = tajD(k).o.filter(([id]) => JAKO_DRUH.includes(id) && !(id === 'mlcet' && ['gang', 'nemoc'].includes(k.taj!)));
  const L: Moz[] = V.flatMap(([id, cs, ic]) => {
    // o tentýž lék už prosí: dvakrát se nedává
    if (id === 'lecit' && k.prani === 'lek' && k.pn === 'penicilin') return [];
    const kam = id === 'slibit' ? kamDomu(k) : '';
    return [
      {
        id: 'taj:' + id,
        cs: veta(cs, q.f, kam && MESTO[kam].cs),
        ic,
        zl: id === 'vzit',
        pod: kam ? slibChce({ ...k, prani: 'domu', pn: kam }) : undefined,
        off:
          (TAM.includes(id) && jinde) ||
          (id === 'mapa' && tajnaCesta() < 0 && !G.maTip() ? 'tady už každý vchod znáš' : tajOff(id, k, Z)) ||
          (kam ? slibNe({ ...k, prani: 'domu', pn: kam }, G) || undefined : undefined),
        t: kam ? `${praniJak({ ...k, prani: 'domu', pn: kam })} ${BEZ_TERMINU}` : `${jmeno} ti to řekl${q.f ? 'a' : ''}. Jde to jednou.`
      }
    ];
  });
  if (k.taj === 'pruchod' && tajnaCesta(doma) >= 0 && S.parta.includes(q))
    L.push({
      id: 'taj:vede',
      cs: 'Ukaž mi kudy',
      ic: 'steps',
      off: jinde || (lezi(q) ? 'napřed se musí vyležet' : undefined),
      t: `${jmeno} tě k tomu poklopu dovede ${q.f ? 'sama' : 'sám'}. Sblíží vás to.`
    });
  return L;
}
/** Parťák jde napřed k poklopu, který zná, povolí ho a řekne, odkud ho zná. Dokud tam spolu nedojdou, nic se nestalo a nabídne to znovu. */
export function vedeKudy(G: Hra, q: Crew) {
  const k = kdoTo(q),
    cil = druhyPoklop(),
    mesto = S.city;
  if (!cil) return;
  const telo = () => G.units.find(u => u.npc?.c?.id === q.id || u.id === q.id);
  dojdiK(G, cil.p, () => {
    // cestou se mohlo stát cokoliv: platí, jen když jsou tu pořád oba a poklop ještě drží
    const ted = druhyPoklop();
    if (S.city !== mesto || k.taj !== 'pruchod' || !S.parta.includes(q) || ted?.i !== cil.i) return;
    const kudy = ukazCestu(G, ted)!;
    k.taj = k.tajz = k.tajm = undefined;
    const u = telo(),
      t = veta(PROVEDE[hash(q.id) % PROVEDE.length], q.f);
    if (u) G.ui.float(u.head, t, '#ffe2b0', true);
    G.ui.toast(`Druhý poklop povolil: ${kudy[1].toLowerCase()}`, 'metro', 1);
    zapis('metro', `${q.name}: ${t}`);
    audio.sfx('door', { vol: 0.6 });
    pridej(q, 12, 1);
    pamatuj(k, 'vedl');
    G.save();
  });
}
/** Co člověk chce, krátce nad volbami. */
export const coChce = (q: Crew): [string, string] | null => {
  const k = S.lide[q.id];
  return k?.prani && k.prani !== 'prace' ? [PRN[k.prani]?.ic || 'heart', praniRec(k)] : null;
};
/** Koho z ostatních zná, nejdřív ty, na které má největší názor. */
const znami = (q: Crew): Crew[] =>
  vsichni()
    .filter(x => x !== q)
    .sort((a, b) => Math.abs(vztah(q, b).v) - Math.abs(vztah(q, a).v));

/**
 * Splní, co si přeje: z karty i z rozhovoru stejně. Vrátí, proč to nejde, nebo prázdno.
 * Sliby se tu neplní, ty se dávají přes `slib` a tady se jen předají hotové.
 */
export function splnDruhovi(G: Hra, q: Crew, Z: St[][], kus?: St): string {
  const k = S.lide[q.id],
    u = k && ukolOd(k.id);
  if (!k) return 'Nic nechce.';
  // odevzdaný úkol si vzpomínku zapíše sám
  const zapsal = !!u?.hot;
  if (zapsal) hotovyUkol(u!);
  else if (k.prani === 'vec' || k.prani === 'lek') {
    // bez předané věci žádná věrnost
    const L = kus && Z.find(L => L.includes(kus));
    if (kus ? !L || !jdeDat(kus) || !take(L, kus, 1) : !zRuky(Z, k.pn!) || !zaplat(Z, [[k.pn!, 1]], true)) return 'Nemáš to u sebe.';
    if (k.prani === 'lek') vylec(k);
    // předaná věc je dar, ať se dala přes přání, z nabídky dárků, nebo na kartě
    obdarovan(q.id);
  } else if (k.prani === 'dluh') {
    if (S.rub < +k.pn!) return `Nemáš ${k.pn} ₽.`;
    kapsa(-+k.pn!);
  } else if (k.prani === 'hrob') {
    const z = bezNacini(G);
    if (z) return z[0].toUpperCase() + z.slice(1) + '.';
    G.pass(90);
    if (G.poSmrti()) return '…';
    S.nrg = clamp(S.nrg - 14, 0, 100);
    pohrbeno(G, k);
    // hrob je hotový, ale kdo se mezitím sbalil, ten už to neocení
    if (!jeMuj(q)) {
      k.prani = k.pn = undefined;
      return `${krestni(q)} mezitím ${q.f ? 'odešla' : 'odešel'}.`;
    }
  } else if (k.prani !== 'spolecnost') return 'Napřed to musíš slíbit.';
  k.prani = k.pn = undefined;
  q.prani = q.pn = undefined;
  pribylo = verNavic(q);
  q.ver = clamp((q.ver ?? 50) + 25, 0, 100);
  q.mood = Math.min(3, q.mood + 1.2);
  // splněná prosba je splněná prosba, ať se vyřídí v rozhovoru, nebo na kartě
  if (!zapsal) (pamatuj(k, 'splnil'), stat('prosby'));
  audio.sfx('level_up', { vol: 0.5 });
  return '';
}

// ——— co odpoví ———
/** Hráče to složilo uprostřed řeči: nikdo už nic neřekne a nikdo nic nedostane. */
const PADL: Odp = { t: '…', ok: false };
/** Mezi dvěma větami uběhl čas a on se sbalil. Okno to pozná samo a řekne to. */
const ODESEL: Odp = { t: '', ok: false };
export function odpovezDruh(G: Hra, q: Crew, id: string, bylo = ''): Odp {
  const k = kdoTo(q),
    f = q.f,
    d = dnes(q),
    Z = zCeho(G),
    m = moznostiDruh(G, q)
      .concat(moznostiDruh(G, q, 'ptat'), moznostiDruh(G, q, 'spolu'))
      .find(x => x.id === id),
    rec = (L: string[], co = '') => veta(jinak(L, bylo), f, co);
  // kdo tu není, ten neodpoví ani tím, že má dost
  const pryc = daleko(G, q);
  if (pryc && !naDalku(k, id)) return { t: '', pozn: [`${krestni(q)} ${pryc}.`], ok: false };
  if (m?.off) return { t: rec(DALSI.vic), ok: false };
  if (id === 'prani') {
    const vec = k.pn && (k.prani === 'vec' || k.prani === 'lek'),
      z = splnDruhovi(G, q, Z);
    if (G.poSmrti()) return PADL;
    return z
      ? { t: 'A kde to máš?', pozn: [z], ok: false }
      : { t: rec(vec ? DAREK.dar : ['To ti nezapomenu.', 'Děkuju. Vážně.']), pozn: pozVer(), ok: true };
  }
  if (id === 'slib') {
    const ne = slibNe(k, G);
    return { t: slib(G, k), pozn: ne ? [ne] : undefined, ok: !ne };
  }
  if (id === 'osetrit') {
    const z = osetri(G, q);
    G.oblecParty?.();
    return z ? { t: rec(DALSI.osetren), pozn: [z], ok: true } : { t: 'Není čím.', ok: false };
  }
  if (id === 'ven') {
    const ven = S.parta.includes(q),
      ne = procNejde(G, q);
    if (ne || !vem(q)) return { t: rec(DALSI.vic), pozn: ne ? [ne] : [], ok: false };
    audio.sfx('door', { vol: 0.5 });
    G.oblecParty?.();
    return { t: rec(ven ? DALSI.doma : DALSI.jdu), ok: true, ev: ven && G.c.id !== domov() ? 'pryc' : undefined };
  }
  if (id.startsWith('dej:')) return dar(G, q, id.slice(4), Z, bylo);
  if (id === 'taj:vede') return { t: 'Pojď. Je to kousek.', ev: 'vede', ok: true };
  if (id.startsWith('taj:')) {
    let P: string[] = [];
    const r = tajemstvi(G, k, id.slice(4), {
      // parťák už hráči věří: co u cizího přidá hodně, to u něj přidá o půlku míň
      vz: x => (P = pridej(q, x / 2, x / 40)),
      pryc: () => {},
      Z,
      hodinky: () => false,
      // kdo se svěřil svému veliteli, ten už si vybral, na čí je straně
      spion: () => true,
      druh: true
    });
    return { ...r, pozn: [...(r.pozn || []), ...P] };
  }
  if (id === 'vecere') return vecere(G, q, Z);
  if (['caj', 'vodka', 'sachy', 'hudba'].includes(id)) return posedet(G, q, id, Z, bylo);
  // první otázka dne potěší: aspoň se někdo zeptal
  const zajem = d.rec ? [] : pridej(q, 1, 0.15).map(t => `Potěšilo ${f ? 'ji' : 'ho'}, že se ptáš: ${t}`);
  d.rec = 1;
  d[id] = (d[id] || 0) + 1;
  G.pass(id === 'jak' ? 2 : 4);
  if (G.poSmrti()) return PADL;
  // než domluvil, sbalil se: nic už neřekne ani nenaučí
  if (!jeMuj(q)) return ODESEL;
  cvic('rec', 4, 'ptat' + q.id);
  if (id === 'jak') {
    const { k: jak, co } = jakMu(G, q),
      doma = maDomov(G.c),
      vlak = !doma && naVlaku();
    // komu nic nechybí, ten si aspoň něco přeje
    const pomuze = ['dobre', 'ujde'].includes(jak) && S.lide[q.id] && k.prani && k.prani !== 'prace' ? praniJak(k) : CO_POMUZE[jak];
    return {
      t: rec(JAK_JE[jak], co ? krestni(co) : ''),
      pozn: [
        veta(
          pomuze
            .replace('{kam}', doma ? 'do skladu' : vlak ? 'do vlaku' : 'do batohu')
            .replace('{odkud}', doma ? 'ze skladu' : vlak ? 'z vlaku' : 'z batohu'),
          f
        ),
        `Věrnost ${Math.round(q.ver ?? 50)}, do rána ${doRana(G, q).t}.`,
        ...zajem
      ],
      ok: !['odejit', 'hlad', 'rano', 'spatne'].includes(jak)
    };
  }
  if (id === 'lidi') {
    const x = znami(q)[d.lidi - 1];
    if (!x) return { t: rec(DALSI.vic) };
    const st = stavV(q, x),
      v = vztah(q, x).v,
      duvod = chemie(q, x)
        .z.filter(([t, n]) => t !== 'první dojem' && t !== 'družnost' && Math.sign(n) === Math.sign(v || 1))
        .map(([t]) => t);
    return {
      t: veta(oNem(R.pick(NAZOR[st === 'znami' ? (v > 14 ? 'sympatie' : v < -9 ? 'nelibost' : 'znami') : st]), x), f, krestni(x)),
      pozn: [`${krestni(q)} a ${krestni(x)}: ${STAV_V[st].cs}${duvod.length ? `, ${duvod.join(', ')}` : ''}.`, ...zajem],
      ok: v >= 0
    };
  }
  if (id === 'zpravy') return { t: G.drb(maRys(q, 'lhar') && (q.ver ?? 50) < 40), pozn: zajem, rys: zjisti(q, 1), ok: true };
  if (id === 'osobe') {
    // kdo věří, ten se svěří i s tím, co jinak nikomu
    if (S.lide[q.id] && k.taj && !k.tajz && (q.ver ?? 50) >= 60 && d.osobe > 1) {
      k.tajz = q.tajz = 1;
      audio.sfx('paper', { vol: 0.8 });
      return { t: tajRec(k), pozn: [veta(tajD(k).cs, f), ...zajem], ok: true };
    }
    const x = zjisti(q, 3);
    return { t: d.osobe === 1 ? veta(praceRec(k), f) : d.osobe === 2 ? veta(nocRec(k), f) : rec(DALSI.vic), rys: x, pozn: zajem, ok: true };
  }
  if (id === 'recept') {
    G.pass(6);
    if (G.poSmrti()) return PADL;
    if (!jeMuj(q)) return ODESEL;
    const j = naucJidlo(undefined, k);
    // koho karta nezná, u toho se to pamatuje přímo
    k.rec = q.rec = 1;
    if (!j) return { t: rec(DALSI.vic) };
    cvic('var', 20, 'recept' + q.id);
    audio.sfx('paper');
    return { t: rukopis(), pozn: ['Nový recept: ' + j, ...zajem], ok: true };
  }
  if (id === 'snimek') {
    if (!S.lide[q.id] || !ukazat(k)) return { t: rec(DALSI.vic) };
    const jak = mestoNaSnimku(k),
      m = misto(rodne(k))?.cs || '';
    k.sni = jak === 'tma' ? 1 : 2;
    return { t: veta(slovoKeSnimku(q.id, jak, m), q.f), pozn: pridej(q, jak === 'sviti' ? 8 : 3, jak === 'tma' ? -0.1 : 0.6), ok: jak !== 'tma' };
  }
  if (id === 'novina') {
    const z = maRys(q, 'zvedavy');
    cvic('rec', 14, 'novina' + q.id);
    return {
      t: rec(DALSI.novina),
      rys: z ? zjisti(q, 1, 'zvedavy') : undefined,
      pozn: [...pridej(q, z ? 5 : 1.5, z ? 0.5 : 0.2), ...zajem].slice(0, 1),
      ok: true
    };
  }
  return { t: rec(DALSI.vic) };
}
/** Sednou si k jednomu hrnci. Nad jídlem, které hráče naučil on sám, řekne i to, co jinak nikomu. */
function vecere(G: Hra, q: Crew, Z: St[][]): Odp {
  const k = kdoTo(q);
  G.pass(30);
  if (G.poSmrti()) return PADL;
  if (!jeMuj(q)) return ODESEL;
  const J = sednoutKJidlu(G, Z, k);
  if (!J) return { t: '…', ok: false };
  dnes(q).vecere = 1;
  // kdo se s hráčem najedl, ten už dnes hlad nemá, stejně jako když porci dostane
  q.jed = dayN();
  if (S.lide[q.id]) pamatuj(k, J.jeho ? 'jeho' : 'stul');
  if (J.poprve) G.xp(20);
  const sam = J.jeho && S.lide[q.id] && k.taj && !k.tajz;
  if (sam) k.tajz = q.tajz = 1;
  const rys = zjisti(q, 3),
    // co řekl, to zazní vždycky: i když si tím zároveň splnil přání
    t = sam ? `${J.t} …${tajRec(k)}` : J.t,
    rekl = sam ? [veta(tajD(k).cs, q.f)] : [];
  if (S.lide[q.id] && k.prani === 'spolecnost' && !splnDruhovi(G, q, Z))
    return { t, rys, pozn: [...rekl, ...pozVer('Přesně tohle chybělo')], ok: true };
  return { t, rys, pozn: [...rekl, ...pridej(q, J.jeho ? 9 : 4, J.jeho ? 0.8 : 0.4)], ok: true };
}
/** Dárek nebo jídlo z batohu či ze skladu. První potěší, další týž den už míň. */
function dar(G: Hra, q: Crew, klic: string, Z: St[][], bylo: string): Odp {
  const k = kdoTo(q),
    d = dnes(q),
    L = Z.find(L => L.some(s => jdeDat(s) && klicKusu(s) === klic)),
    s = L?.find(s => jdeDat(s) && klicKusu(s) === klic);
  if (!L || !s) return { t: 'Nemáš to.', ok: false };
  // dal zrovna to, co si přál: to je splněné přání, ne dárek
  if (S.lide[q.id] && s.i === k.pn && (k.prani === 'vec' || k.prani === 'lek') && !ukolOd(k.id)) {
    if (splnDruhovi(G, q, Z, s)) return { t: 'Nemáš to.', ok: false };
    return { t: veta(jinak(DAREK.dar, bylo), q.f), pozn: pozVer('Přesně to chtěl' + (q.f ? 'a' : '')), ok: true };
  }
  const kolik = d.dar || 0;
  if (kolik >= DARU) return { t: veta(jinak(DAREK.dost, bylo), q.f), ok: false };
  const i = s.i,
    jidlo = JIDLO_DAR.includes(i),
    // jak na tom byl předtím: poslední porce sama o sobě hlad nedělá
    hlad = jidlo && q.jed !== dayN() && ['hlad', 'rano'].includes(jakMu(G, q).k);
  take(L, s, 1);
  d.dar = kolik + 1;
  G.pass(3);
  if (G.poSmrti()) return PADL;
  if (!jeMuj(q)) return ODESEL;
  const nepije = maRys(q, 'stridmy') && ['vodka', 'vino'].includes(i),
    v = nepije ? 0.5 : Math.min(9, (2 + Math.sqrt(it(i).val) * 0.9) * chut(q, i) * (hlad ? 1.5 : 1)) * [1, 0.5, 0.25][kolik];
  if (jidlo) k.jed = q.jed = dayN();
  if (S.lide[q.id]) pamatuj(k, jidlo ? 'dal' : 'dar', false);
  obdarovan(q.id);
  stat('dary');
  zrusUc('svedomi');
  audio.sfx(jidlo ? 'eat' : 'loot');
  const pozn = pridej(q, v, v / 12);
  if (jidlo && jakMu(G, q).k === 'rano') pozn.push(`Na ráno už jídlo není. Jednu snídani ale ${q.f ? 'najedená' : 'najedený'} vydrží.`);
  return {
    t: veta(jinak(DAREK[nepije ? 'nepije' : kolik > 1 ? 'treti' : jidlo ? 'jidlo' : 'dar'], bylo), q.f),
    pozn,
    rys: nepije ? zjisti(q, 1, 'stridmy') : zjisti(q, 1.2),
    ok: true
  };
}
/** Čaj, vodka, šachy nebo hudba. Každé jednou za den. */
function posedet(G: Hra, q: Crew, id: string, Z: St[][], bylo: string): Odp {
  const d = dnes(q),
    k = kdoTo(q);
  d[id] = 1;
  if (id === 'vodka' && maRys(q, 'stridmy')) return { t: 'Díky, nepiju. Ale ty si dej.', rys: zjisti(q, 1, 'stridmy') };
  if (id === 'caj' || id === 'vodka') zaplat(Z, [[id, 1]]);
  G.pass({ caj: 20, vodka: 40, sachy: 60, hudba: 20 }[id]!);
  if (G.poSmrti()) return PADL;
  // než se dopilo, stihl se sbalit
  if (!jeMuj(q)) return ODESEL;
  if (id === 'vodka') dejUc('opily', 420);
  if (id === 'caj') {
    dejUc('zahrati', 600);
    S.warm = clamp(S.warm + 14, 0, 100);
  }
  if (id === 'hudba') {
    audio.sfx(Z.some(L => has(L, 'harmonika')) ? 'harmonika' : 'kytara');
    dejUc('hudba', 600);
    if (G.floor) G.calm(8, 'Hudba', 'music');
    // slyší to všichni kolem, i ti, kdo zrovna nemluví
    for (const x of new Set([...S.parta, ...G.c.crew])) if (x !== q && !daleko(G, x)) x.mood = clamp(x.mood + 0.2, -3, 3);
  }
  if (S.lide[q.id]) pamatuj(k, id === 'vodka' ? 'pil' : id, false);
  cvic('rec', 14, 'sedet' + q.id);
  const t = veta(jinak(POSEZENI[id], bylo), q.f),
    rys = zjisti(q, 3);
  // komu chyběla společnost, ten ji právě dostal
  if (S.lide[q.id] && k.prani === 'spolecnost' && !splnDruhovi(G, q, Z)) return { t, rys, pozn: pozVer('Přesně tohle chybělo'), ok: true };
  return { t, rys, pozn: pridej(q, { caj: 2, vodka: maRys(q, 'opilec') ? 6 : 3, sachy: 4, hudba: 2 }[id]!, 0.4), ok: true };
}
