// POZOR, PROZRAZUJE: pravidla krajů: čím se v kterém kraji žije jinak. Jádro hry se jich ptá na pár míst, příjezd a nové ráno je pouští.
import { domuLide } from './obyvatele';
import type { Hra } from './base';
import type { Unit } from './units';
import type { Auto } from './obchod';
import {
  S,
  cityS,
  clamp,
  dayN,
  hour,
  temp,
  obdobi,
  krajS,
  mk,
  add,
  has,
  take,
  spend,
  volne,
  zRuky,
  it,
  um,
  mod,
  stat,
  prizen,
  lasts,
  storm
} from '../core/state';
import { R, hash } from '../core/rng';
import { KRAJ } from '../data/kraje';
import { MESTO } from '../data/cities';
import { misto, jeMale, kMestu } from '../data/mista';
import { AUT } from '../data/auta';
import type { Vol, Fx } from '../data/events';
import { pristav, naOcich } from './doprava';
import { povest, vuzCesty } from './rezie';
import { dejUc } from './ucinky';
import { tma } from './nebe';
import { zapis } from './denik';
import { ZAVR } from './sila';
import { mrazMotoru, mytoV } from './vliv';
import { zimaNavic } from './vanice';
const tady = () => cityS()?.kraj || misto(S.city)?.kraj || 'stred';
/** Hráč je v kraji, kde se narodil. */
export const rodak = (k = tady()) => S.rod === k;
const povK = (k = tady()) => S.pov['k:' + k] || 0;

// ——— co se počítá pořád ———
/** Vidí ho z dálky: ve stepi se není kam schovat. */
export const vidiK = () => (tady() === 'kazach' && tma() < 0.5 ? 1.6 : 1);
/** O kolik dál vidí hráč. */
export const dohledK = () => (tady() === 'kazach' ? 8 : tady() === 'asie' ? 4 : 0);
/** Žízeň roste s horkem, uvnitř je líp. */
export const zizenK = (uvnitr: boolean) => 1 + clamp((temp() - 14) / 24, 0, 1) * (uvnitr ? 0.25 : 0.9) * (tady() === 'kazach' && rodak() ? 0.5 : 1);
/** Rodák ze Severu a teplovod: o kolik stupňů je líp, než ukazuje teploměr. */
export function teploK(G: Hra | any): number {
  let t = 0;
  if (rodak() && ['sever', 'jakut'].includes(tady()) && obdobi() !== 2) t += 7;
  if (!G.floor && uTeplovodu(G)) t += 26;
  return t;
}
/** Jak dlouho hráč vydrží venku a co mu dojde první. Počítá totéž co ukazatel tepla, jen pro místo pod širým nebem. */
export const venkuVydrzi = (): [number, string] =>
  lasts(teploK({ floor: 1 }) - zimaNavic({ floor: null, me: null }) + (S.a.vyd >= 6 ? storm() * 9 : 0), zizenK(false));
export const uTeplovodu = (G: any) =>
  !G.floor &&
  G.city?.props.some(
    (p: any) =>
      (p.k === 'teplovod' || p.k === 'teplovod_brana') &&
      !p.off &&
      Math.abs(p.x - G.me.x - 0.5) < 5 &&
      Math.abs(p.z - G.me.z - 0.5) < 5 &&
      Math.hypot(p.x - G.me.x - 0.5, p.z - G.me.z - 0.5) < 3.6
  );
/** Zóna dýchá: během dne záření zesílí a zase povolí. 0.25 až 1.6. */
export function zareniK(h = hour(), den = dayN()): number {
  if (tady() !== 'ukraj') return 1;
  const f = ((hash('zona' + S.city + den) % 1000) / 1000) * 24;
  return (0.9 + 0.7 * Math.sin(((h - f) / 12) * Math.PI)) * (rodak() ? 0.6 : 1);
}
/** Kdy bude v zóně nejklidněji během příštích čtyřiadvaceti hodin. Po půlnoci má záření jiný rytmus, proto i s dnem. */
export function klidZony(): string {
  let b = '',
    m = 9;
  for (let k = 0; k < 24; k++) {
    const h = Math.ceil(hour()) + k,
      z = zareniK(h % 24, dayN() + Math.floor(h / 24));
    if (z < m) ((m = z), (b = `${h < 24 ? 'dnes' : 'zítra'} v ${h % 24}:00`));
  }
  return b;
}
/** Kdo v kraji nezaútočí první: lesní v Pobaltí a horalé, dokud jsi host. */
export function smir(u: Unit): boolean {
  const f = u.foe?.id;
  if (!f || u.raid) return false;
  if (u.pritel) return true;
  const k = tady();
  if (k === 'pobalti' && f === 'partyzan') return povK() > (rodak() ? -45 : -8);
  if (k === 'kavkaz' && f === 'horal') return (cityS().host || 0) > S.t || povK() > (rodak() ? -30 : 12);
  return false;
}
/** Kolik stojí věc navíc kvůli kraji. */
export function cenaK(i: string, k: string): number {
  if (k === 'asie' && i === 'voda') return 3;
  if (k === 'kazach' && i === 'voda') return 2;
  if (k === 'jakut' && (i === 'aku' || i === 'baterie')) return 1.35;
  return 1;
}
/** Tady se pod pultem prodává všem. */
export const pultVsem = () => tady() === 'dalny';
export const slevaPult = () => (tady() === 'dalny' && rodak() ? 0.82 : 1);

// ——— Střed: zlaté ruce ———
/** Ponk stojí v každém domě, tak se opravuje i bez vlastního a za polovinu. */
export const ponkVsude = () => tady() === 'stred';

// ——— zavřená města ———
/** Město, které na mapě není. */
export const zavrene = (id: string) => ZAVR.has(id);
export const znaMesto = (id: string) => !ZAVR.has(id) || !!S.zna?.includes(id) || !!S.cities[id];
/** Město, které na mapě nebylo, na ní teď je. Vrátí true, když je to novinka. */
export function odhalMesto(id: string): boolean {
  if (znaMesto(id)) return false;
  (S.zna ||= []).push(id);
  zapis('secret', 'Není na mapě: ' + MESTO[id].cs);
  return true;
}
/** Někdo se prořekl: na mapě přibude nejbližší město, které neexistuje. */
export function prozrad(od: string, km: (a: string, b: string) => number, do_ = 900): string | null {
  const L = [...ZAVR].filter(z => !znaMesto(z)).map(z => [z, km(od, z)] as const);
  L.sort((a, b) => a[1] - b[1]);
  if (!L.length || L[0][1] > do_) return null;
  odhalMesto(L[0][0]);
  return L[0][0];
}

// ——— příjezd ———
const F = (t: string, x: Partial<Fx> = {}): Fx => ({ t, ...x });
const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
/** `byla` se zavolá, až když si hráč opravdu něco vybral: na co se jen čekalo, to se příště nabídne znovu. */
const sit = (id: string, ic: string, t: string, o: Vol[], k: any = {}, byla?: () => void) => ({
  s: { id, kde: ['cesta'], ic, t, o },
  k,
  probehla: byla
});
type Sit = ReturnType<typeof sit>;
const naklad = (a: Auto | null) => naOcich(a);
const okr = (n: number) => Math.max(5, Math.round(n / 5) * 5);

/** `znova` = po nepovedeném smlouvání: cena už stoupla a mluvit s nimi nejde. */
function myto(a: Auto | null, znova = 0): Sit | null {
  if ((S.stats.myto || 0) >= dayN()) return null;
  const c = znova || okr((14 + naklad(a) * 0.05) * (rodak() ? 0.5 : 1)),
    draz = okr(c * 1.4),
    n = clamp(2 + Math.floor(cityS().danger / 2), 2, 4),
    zapl = () => void (S.stats.myto = dayN() + 3);
  return sit(
    znova ? 'myto2' : 'myto',
    'zavora',
    znova
      ? `Závora je pořád dole. „Říkali jsme ${c}.“`
      : R.pick(['Závora z kolejnice. „Tady se platí.“', 'Dva žigulíky napříč a stolek s pokladnou.', 'Chlap v čepici počítá auta. A lidi.']),
    [
      V('Zaplatit', 'coin', 100, F('Dal ti stvrzenku. Platí tři dny.', { fce: zapl }), undefined, { rub: c }),
      ...(znova
        ? []
        : [
            V(
              'Smlouvat',
              'conv',
              38,
              F('Dneska výjimečně. Prý.', { fce: zapl, xp: 20 }),
              // bez peněz žádná stvrzenka: závora zůstane dole a je potřeba to vyřešit jinak
              S.rub >= draz
                ? F(`Cena právě stoupla. ${draz} ₽.`, { rub: -draz, fce: zapl })
                : F(`Cena právě stoupla. ${draz} ₽. Tolik nemáš a oni to vidí.`, {
                    fce: () => {
                      // u závory se stojí dál, i kdyby se hra teď zavřela
                      const m = myto(a, (cityS().draz = draz));
                      cityS().uv = a?.id || '';
                      if (m) hra?.spust(m, 'cesta', 300, true);
                    }
                  }),
              { m: 'talk' }
            )
          ]),
      a
        ? V(
            'Prorazit závoru',
            'volant',
            Math.round(30 + S.dov.riz * 0.5),
            F('Závora letí. Ty taky.', { xp: 30 }),
            F('Závora vyhrála.', { boj: ['gopnik', n], fce: () => void (a.st = clamp(a.st - 9, 3, 100)) })
          )
        : V('Obejít to polem', 'quiet', 45, F('Nikdo se neohlédl.', { xp: 18 }), F('Pes štěkl. Pak všichni.', { boj: ['gopnik', n] }), {
            m: 'quiet'
          }),
      V('Neplatím', 'fist', 100, F('Tak si o to řekl{|a}.'.replace('{|a}', S.zena ? 'a' : ''), { boj: ['gopnik', n], fce: zapl }))
    ],
    {},
    znova ? () => (delete cityS().draz, delete cityS().uv) : undefined
  );
}
function hostina(): Sit | null {
  const c = cityS();
  if (c.met['host'] || povK() < -20) return null;
  const vse = ['vino', 'cokolada', 'caj', 'vodka', 'med'].filter(i => has(S.inv, i)),
    // napřed to, co se smí dát z ruky: zamčená láhev nesmí zakrýt volný čaj
    ma = [...vse.filter(i => zRuky([S.inv], i) > 0), ...vse],
    st = () => {
      c.host = S.t + 1440;
      S.warm = Math.max(S.warm, 80);
      return 'Do zítřka jsi host. Hosta se nikdo nedotkne';
    };
  return sit(
    'host',
    'cup',
    R.pick([
      'U brány prostřený stůl. „Odkud jdeš? Sedni!“',
      'Děda s fajfkou ukáže na lavici. Nejde odmítnout.',
      'Tři ženy už krájejí chleba. Pro tebe.'
    ]),
    [
      V(
        'Přisednout',
        'cup',
        100,
        F('Šest přípitků. Ten poslední na tebe.', { food: 60, water: 45, uc: ['hostina', 1], pov: { k: 3 }, h: 2, fce: st })
      ),
      ...(ma.length
        ? [
            V(
              'Přinést dar',
              'gift',
              100,
              F('Dar šel dokola. Pak zpívali.', { food: 60, water: 45, uc: ['hostina', 2], pov: { k: 9 }, xp: 35, h: 3, fce: st }),
              undefined,
              { da: [[ma[0], 1]] } as any
            )
          ]
        : []),
      V('Omluvit se', 'end', 100, F('Chleba zůstal na stole. Dívají se.', { pov: { k: -5 } }))
    ],
    {},
    () => (c.met['host'] = 1)
  );
}
function vratnice(a: Auto | null): Sit | null {
  const c = cityS();
  if (c.met['vrata']) return null;
  const papir =
      prizen('armada') >= 2 ||
      um('recMaska') ||
      has(S.inv, 'propustka') ||
      has(S.inv, 'razitko') ||
      Object.values(S.eq).some(s => s?.i === 'propustka'),
    u = okr(90 + naklad(a) * 0.04),
    dovn = () => void (c.met['vrata'] = 1);
  return sit('vrata', 'secret', 'Brána, budka a voják. „Tohle město neexistuje.“', [
    ...(papir ? [V('Ukázat propustku', 'badge', 100, F('Zasalutoval. Na papír se ani nepodíval.', { fce: dovn, xp: 25 }))] : []),
    V(`Zapomenout tu ${u} ₽`, 'coin', 100, F('Otočil se k tobě zády. Dlouze.', { fce: dovn }), undefined, { rub: u }),
    V(
      'Tvářit se důležitě',
      'conv',
      30,
      F('„Soudruh inspektor? Prosím.“', { fce: dovn, xp: 45, dov: ['rec', 6] as any }),
      F('Volá veliteli. Velitel se směje.', { boj: ['ostraha', 3], fce: dovn }),
      { m: 'talk' }
    ),
    V(
      'Dírou v plotě',
      'quiet',
      46,
      F('Plot má díru. Vždycky má.', { fce: dovn, xp: 30, dov: ['tic', 6] as any }),
      F('Díra je hlídaná.', { boj: ['ostraha', 2], fce: dovn }),
      { m: 'quiet' }
    )
  ]);
}
/** Co zrovna připlulo. Loď zůstává v přístavu tři dny. */
export function lodTyp(d = dayN()): 'nic' | 'zbozi' | 'lide' | 'prazdna' | 'balik' {
  if (tady() !== 'dalny' || !pristav(S.city)) return 'nic';
  return (['zbozi', 'nic', 'lide', 'zbozi', 'prazdna', 'balik'] as const)[hash('lod' + S.city + Math.floor(d / 3.5) + S.seed) % 6];
}
const CIZI = ['kava', 'cokolada', 'cigarety', 'kazeta', 'magnetofon', 'vonavka', 'televizor', 'hodinky', 'cip', 'baterie'];
function lod(): Sit | null {
  const v = lodNabidka();
  if (!v) return null;
  const c = cityS(),
    k = 'lod' + Math.floor(dayN() / 3.5);
  return { ...v, probehla: () => void (c.met[k] = 1) };
}
function lodNabidka(): Sit | null {
  const c = cityS(),
    t = lodTyp(),
    k = 'lod' + Math.floor(dayN() / 3.5);
  if (t === 'nic' || c.met[k]) return null;
  const sl = rodak() ? 0.8 : 1;
  if (t === 'zbozi') {
    const i = CIZI[hash(k + S.city) % CIZI.length],
      n = Math.max(1, Math.round(90 / it(i).val)),
      p = okr(n * it(i).val * 0.62 * sl);
    return sit('lod_z', 'lod', 'V noci připlula loď bez jména. Kapitán má otevřený kufr.', [
      V(
        `${n}× ${it(i).cs} za ${p} ₽`,
        'coin',
        100,
        F('Potřásl si s tebou. Ruka od nafty.', { fce: () => (add(S.inv, mk(i, n)), `+${n} ${it(i).cs}`) }),
        undefined,
        { rub: p }
      ),
      V(
        'Smlouvat',
        'conv',
        42,
        F('„Pro krajana.“ A mrkl.', { fce: () => (add(S.inv, mk(i, n)), `+${n} ${it(i).cs}`) }),
        F('Kufr zaklapl. Loď taky.', { rub: okr(p * 0.7) }),
        { m: 'talk', rub: okr(p * 0.7) }
      ),
      V(
        'Udat je hlídce',
        'badge',
        60,
        F('Odměna je menší než kufr.', { rub: okr(p * 0.5), pov: { 'f:armada': 4, 'f:vor': -6 } }),
        F('Hlídka jede s nimi.', { boj: ['paserak', 3], pov: { 'f:vor': -4 } })
      ),
      V('Nic nevidět', 'end', 100, F('Ráno tu žádná loď nestála.'))
    ]);
  }
  if (t === 'lide')
    return sit('lod_l', 'lidi', 'Z lodi vystoupili lidé s jedním kufrem. Nemají kam jít.', [
      V('Dát jim najíst', 'food', 100, F('Jedli mlčky. Pak plakali.', { pov: { m: 7, k: 3 }, xp: 40 }), undefined, { jid: 2 }),
      V(
        'Nabídnout místo',
        'home',
        62,
        F('Jeden zůstane. Umí šroubovat.', { fce: () => (domuLide(1) ? 'Doma přibyl člověk' : 'Doma není volný byt'), xp: 30 }),
        F('Bojí se tě. Odešli k nádraží.'),
        { m: 'talk' }
      ),
      V('Prodat jim jídlo draze', 'coin', 100, F('Zaplatili prstenem.', { rub: 60, pov: { m: -6 }, uc: ['svedomi', 1] }), undefined, { jid: 1 }),
      V('Jít dál', 'end', 100, F('Dívají se za tebou.'))
    ]);
  if (t === 'prazdna')
    return sit('lod_p', 'ghost', 'Loď narazila do mola. Na můstku nikdo není.', [
      V(
        'Prohledat ji',
        'search',
        58,
        F('V podpalubí je zboží. A ticho.', { loot: 'bedna', n: 4, xp: 40 }),
        F('Nebyla prázdná.', { boj: ['krysa', 4] })
      ),
      V('Zapálit ji', 'fire', 100, F('Hořela do rána. Přístav ti děkuje.', { pov: { m: 5 }, xp: 25 })),
      V('Nechat ji být', 'end', 100, F('Odliv si ji vzal zpátky.'))
    ]);
  return sit('lod_b', 'secret', 'Námořník ti podal balík. „Kluk z trhu ho čeká.“', [
    V(
      'Vzít a donést',
      'bag',
      72,
      F('Kluk zaplatil. Neptal se. Ty taky ne.', { rub: 95, pov: { 'f:vor': 4 }, h: 1, dov: ['tic', 4] as any }),
      F('Hlídka. A balík tiká.', { boj: ['strazny', 2], pov: { 'f:vor': -2 } }),
      { m: 'quiet' }
    ),
    V(
      'Rozbalit ho',
      'eye',
      100,
      F('Kazety, káva a dopis v japonštině.', {
        fce: () => (add(S.inv, mk('kazeta', 1)), add(S.inv, mk('kava', 2)), '+1 Kazeta, +2 Káva'),
        pov: { 'f:vor': -7 }
      })
    ),
    V('Odmítnout', 'end', 100, F('Pokrčil rameny a šel dál.'))
  ]);
}
let hra: Hra | null = null;
/** Hráč dorazil: co ho v kraji čeká jako první. Vrátí situaci, nebo null. */
export function prijezd(G: Hra, a: Auto | null, nov: boolean): Sit | null {
  hra = G;
  const k = tady();
  if (zavrene(S.city)) return vratnice(a);
  if (jeMale(S.city)) return null;
  if (mytoV() >= 0 && (k === 'jih' || mytoV() > 0) && (!a || AUT[a.t].kudy === 'silnice')) {
    const m = myto(a, cityS().draz);
    if (m) return m;
  }
  if (k === 'kavkaz') return hostina();
  if (k === 'dalny') return lod();
  void nov;
  return null;
}
/** Ráno v kraji: co přibylo, co zamrzlo. */
export function rano(G: Hra, N: string[], get: (i: string, n?: number) => void) {
  hra = G;
  const k = tady(),
    r = rodak();
  if (k === 'kazach' && r) get('voda', 1);
  if (k === 'kavkaz' && r) {
    S.food = clamp(S.food + 30, 0, 100);
    N.push('Sousedé ti nechali oběd na schodech');
  }
  if (k === 'dalny' && G.mode === 'volno' && !G.floor) {
    const l = lod();
    if (l) G.spust(l, 'mesto', 2500);
  }
  // půlnoc při zdržení na cestě: vůz, kterým se jede, nikde nestojí
  zamrzne(N, vuzCesty());
}
/** Mínus padesát: auto na dvoře musí běžet, nebo do rána zamrzne. `jede` = hráč je na cestě a čím: to auto běží a z batohu na jiná nedolije. */
export function zamrzne(N: string[], jede?: Auto | null) {
  if (S.rod === 'jakut' || !mrazMotoru()) return;
  for (const a of (S.auta || []) as Auto[]) {
    if (a === jede || a.vrak || a.trasa || AUT[a.t].kudy !== 'silnice' || !AUT[a.t].pali || AUT[a.t].pali![0] === 'maso') continue;
    const m = misto(a.kde);
    if (m?.kraj !== 'jakut' || KRAJ.jakut.mraz[obdobi()] > -30) continue;
    const i = AUT[a.t].pali![0],
      benz = i === 'kanystr',
      L = a.kde === S.city ? [...(jede === undefined ? [S.inv] : []), S.store, a.nak] : [S.cities[a.kde]?.sklad || [], a.nak],
      je = L.reduce((n, l) => n + volne(l, i), 0);
    // běží celou noc: dvě nafty, ať leží kdekoliv, nebo necelá půlka kanystru. Na poslední naftu se to do rána taky dotáhne
    if (benz && (a.nad || 0) >= 0.4) a.nad = Math.round((a.nad! - 0.4) * 10) / 10;
    else if (je) {
      spend(L, i, benz ? 1 : Math.min(2, je));
      if (benz) a.nad = Math.round(((a.nad || 0) + 0.6) * 10) / 10;
    } else {
      a.st = clamp(a.st - 22, 4, 100);
      N.push(`${a.jm || AUT[a.t].cs} v noci zamrzl${AUT[a.t].cs.endsWith('a') ? 'a' : ''}. Chtěl${AUT[a.t].cs.endsWith('a') ? 'a' : ''} palivo`);
    }
  }
}
/** Zrada na Kavkaze: kdo okradne nebo napadne hostitele, má na krku celý klan. */
export function zrada(G: Hra) {
  if (tady() !== 'kavkaz') return;
  const c = cityS();
  c.host = 0;
  povest('k', -12);
  if ((c.met['msta'] || 0) > dayN()) return;
  c.met['msta'] = dayN() + 2;
  G.ui.toast('Klan to ví. Přijdou si pro tebe', 'krvaci', -1);
}
/** Msta přijde další den, venku. */
export function msta(G: Hra) {
  const c = cityS();
  // ode druhého dne, a kdo se schová doma, má je na krku ještě tři dny
  const od = (c.met['msta'] || 0) - 1;
  if (
    tady() !== 'kavkaz' ||
    !c.met['msta'] ||
    dayN() < od ||
    dayN() > od + 3 ||
    c.met['mstaHotova'] === c.met['msta'] ||
    G.floor ||
    G.mode !== 'volno'
  )
    return;
  c.met['mstaHotova'] = c.met['msta'];
  G.ui.toast('Krevní msta', 'swords', -1);
  G.jump('horal', clamp(1 + c.danger, 2, 4));
}
/** Jak dlouho trvá krok mimo cestu: na jaře se boří, v bažinách pořád. */
export function blato(G: any, x: number, z: number): number {
  const T = temp();
  if (T <= 0) return 1;
  const k = tady(),
    baz = k === 'zsibir' && !rodak(),
    s = G.city.splat,
    i = (Math.floor((z + 0.5) * s.s) * s.w * s.s + Math.floor((x + 0.5) * s.s)) * 4,
    pevna = s.d[i] > 90 || s.d[i + 2] > 90 || s.d[i + 1] > 150;
  if (pevna) return 1;
  const boty = S.eq.nohy?.i === 'holinky' ? 0.4 : 1;
  return 1 + (baz ? 1 : obdobi() === 1 || (obdobi() === 3 && T < 8) ? 0.35 : 0) * boty * (um('rizTeren') ? 0.4 : 1);
}
/** Co o kraji říct, když se na něj hráč zeptá myší: řádky pro vysvětlivku. */
export function radkyKraje(): [string, string][] {
  const k = krajS(),
    o: [string, string][] = [[k.pravidlo.toLowerCase(), k.prav]];
  if (k.id === 'ukraj') o.push(['záření nejslabší', klidZony()]);
  if (k.id === 'jih' && (S.stats.myto || 0) >= dayN()) o.push(['mýto zaplacené do', (S.stats.myto || 0) + '. dne']);
  if (k.id === 'kavkaz' && (cityS().host || 0) > S.t) o.push(['jsi host', 'do zítřka']);
  if (rodak()) o.push(['jsi odsud', k.rodak]);
  void kMestu;
  void mod;
  void dejUc;
  void stat;
  return o;
}
