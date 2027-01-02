// Stavební kostky rozhraní: písma, ikony, obrázky věcí, portréty.
import { AUT, AUTA } from '../data/auta';
import { IC } from './icons.gen';
import { druhVeci, stavV } from '../data/dilna';
import { ITEMS, ORDER, QN, SYROVE, sytiSyrove, sytiVarene } from '../data/items';
import type { Mod } from '../data/rules';
import { mn } from '../core/rod';
import { bonusT } from '../game/bonusy';
import { sance } from '../core/stesti';
import { sytiV } from '../game/souprava';
import { MESTO } from '../data/cities';
import { S, St, Crew, hodCs, it, jeZam, kdyby, maxAp, mistoZbrani, mod, pancirKusu, hojeniV } from '../core/state';
import { akceDruha, dostrelDruha } from '../game/parta';
import { akciNaRanu, prebitAp, zasekne } from '../game/vystroj';
import { POV } from '../data/postava';
import { hlavniSur } from '../data/kuchyne';
import { LIDI, LW, tvarPodle } from '../render/portret/lide';
import r1 from '@fontsource/russo-one/files/russo-one-latin-400-normal.woff2';
import r2 from '@fontsource/russo-one/files/russo-one-latin-ext-400-normal.woff2';
import r3 from '@fontsource/russo-one/files/russo-one-cyrillic-400-normal.woff2';
import m1 from '@fontsource/pt-mono/files/pt-mono-latin-400-normal.woff2';
import m2 from '@fontsource/pt-mono/files/pt-mono-latin-ext-400-normal.woff2';
import n1 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-400-normal.woff2';
import n2 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-ext-400-normal.woff2';
import b1 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-700-normal.woff2';
import b2 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-ext-700-normal.woff2';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  LX = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2C60-2C7F',
  CY = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
const ff = (n: string, u: string, r: string, w = 400) =>
  `@font-face{font-family:'${n}';font-weight:${w};font-display:block;src:url(${u}) format('woff2');unicode-range:${r}}`;
export const FONTS =
  ff('Russo One', r1, LA) +
  ff('Russo One', r2, LX) +
  ff('Russo One', r3, CY) +
  ff('PT Mono', m1, LA) +
  ff('PT Mono', m2, LX) +
  ff('PT Sans Narrow', n1, LA) +
  ff('PT Sans Narrow', n2, LX) +
  ff('PT Sans Narrow', b1, LA, 700) +
  ff('PT Sans Narrow', b2, LX, 700);
const A = (globalThis as any).__ASSETS__ || {};
export const asset = (n: string): string => A[n] || '/assets/' + n;
export const el = (html: string): HTMLElement => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
/** Jak dlouho něco potrvá: 45 min, 4 h 15 min. */
export const potrva = (m: number) => {
  m = Math.max(1, Math.round(m));
  return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};
/** Jak dlouho práce potrvá a kdy bude hotová: „5 h 32 min, do 17:32“. */
export const casPrace = (min: number) => {
  const dnu = Math.floor((S.t + min) / 1440) - Math.floor(S.t / 1440);
  return `${potrva(min)}, do ${hodCs(S.t + min)}${dnu ? (dnu > 1 ? ` za ${dnu} dny` : ' zítra') : ''}`;
};
/** Totéž jako řádek do bubliny. Patří ke každému tlačítku, po kterém se hodiny posunou. */
export const trvaR = (min: number): [string, string] => ['trvá', casPrace(min)];
/** Překreslí okno a nechá na místě všechno, co se nezměnilo: posun seznamů, rozjeté kolečko, najetou myš i rozepsané pole. */
export function prekresli(e: Element, html: string) {
  const t = document.createElement('template');
  t.innerHTML = html;
  deti(e, t.content);
}
function deti(a: Node, b: Node) {
  const B = [...b.childNodes];
  for (const [i, n] of B.entries()) {
    const s = a.childNodes[i];
    if (!s) a.appendChild(n);
    else if (s.nodeType !== n.nodeType || s.nodeName !== n.nodeName) a.replaceChild(n, s);
    else if (n.nodeType !== 1) {
      if (s.nodeValue !== n.nodeValue) s.nodeValue = n.nodeValue;
    } else {
      const x = s as Element,
        y = n as Element;
      if (x.outerHTML === y.outerHTML) continue;
      for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
      for (const { name, value } of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
      deti(x, y);
    }
  }
  while (a.childNodes.length > B.length) a.lastChild!.remove();
}
/** Oddělovače bubliny v samotném textu: schovají se do znaků, které nikdo nepíše, a při kreslení se vrátí. */
const ODD = '|;=';
export const schovej = (s: string | number | undefined) => String(s ?? '').replace(/[|;=]/g, c => String.fromCharCode(0xe100 + ODD.indexOf(c)));
export const vytahni = (s: string) => s.replace(/[\ue100-\ue102]/g, c => ODD[c.charCodeAt(0) - 0xe100]);
export const ic = (k: string) => `<svg class="i" viewBox="0 0 512 512">${IC[k] || IC.search}</svg>`;
const IW = 9,
  IH = Math.ceil(ORDER.length / IW);
export const im = (id: string) => {
  const k = ORDER.indexOf(id),
    x = k % IW,
    y = Math.floor(k / IW);
  return `<div class="im" data-i="${id}" style="background-size:${IW * 100}% ${IH * 100}%;background-position:${(x / (IW - 1)) * 100}% ${(y / (IH - 1)) * 100}%"></div>`;
};
// atlas úrovní (tools/kiln/urovne.mjs): pět kusů výbavy na řádek a čtyři úrovně jako bloky vedle sebe
const VYB = ORDER.filter(i => ITEMS[i].slot),
  UR: Record<number, number> = { 0: 0, 2: 1, 3: 2, 4: 3 },
  UW = 20,
  UH = Math.ceil(VYB.length / 5);
/** Výbava vypadá podle úrovně: od rzi a záplat po černý kov se zlatým kováním. Obyčejný dobrý kus je v hlavním atlasu. */
const imQ = (id: string, q: number) => {
  const k = VYB.indexOf(id),
    l = UR[q];
  if (k < 0 || l === undefined || !A['urovne.webp']) return im(id);
  const x = l * 5 + (k % 5),
    y = Math.floor(k / 5);
  return `<div class="im imu u${q}" data-i="${id}" style="background-size:${UW * 100}% ${UH * 100}%;background-position:${(x / (UW - 1)) * 100}% ${(y / (UH - 1)) * 100}%"></div>`;
};
/** Obrázek konkrétního kusu: výbava podle úrovně, na kotlíku s jídlem je vidět, z čeho je. */
export const imK = (s: St) => {
  if (it(s).slot) return imQ(s.i, s.q || 0);
  const h = s.i === 'esus' && s.u ? hlavniSur(s.u[0]) : null;
  return im(s.i) + (h ? `<span class="zc">${im(h)}</span>` : '');
};
/** Obrázek vozidla; dokud není atlas, aspoň ikona. */
// pořadí sloupců v atlasu je pořadí v seznamu vozidel (tools/kiln/auta.mjs)
const AUTAPOR = AUTA.map(a => a.id);
export const autoIm = (t: string, vrak = false) =>
  A['auta.webp'] && AUTAPOR.includes(t)
    ? `<div class="aim" style="background-position:${(Math.max(0, AUTAPOR.indexOf(t)) / (AUTAPOR.length - 1)) * 100}% ${vrak ? 100 : 0}%"></div>`
    : ic(AUT[t]?.ic || 'truck');
export const PORD = [
  'hornik',
  'doktorka',
  'zlodejka',
  'veteran',
  'babka',
  'deda',
  'obchodnik',
  'kluk',
  'vojak',
  'zek',
  'vedkyne',
  'pop',
  'maskovany',
  'opilec',
  'najemnik',
  'najemnice',
  'domovnik',
  'pes',
  'vlk',
  'krysa',
  'maroder',
  'lupic',
  'medved'
];
const PW = 5,
  PH = Math.ceil(PORD.length / PW);
/** Portrét celý (4:5), nebo kulatý výřez hlavy. id: jméno z obsazení, l12 = tvář z atlasu lidí, ja = hráčova fotka. */
export const porCss = (id: string, round = false): string => {
  if (id === 'ja') {
    if (S?.foto)
      return round
        ? `background-image:url(${S.foto});background-size:155% auto;background-position:50% 22%;background-repeat:no-repeat`
        : `background-image:url(${S.foto});background-size:cover;background-position:center`;
    id = POV[S?.cls]?.por[S?.zena ? 1 : 0] || 'hornik';
  }
  const l = /^l(\d+)$/.exec(id),
    [img, pw, ph] = l ? ['--lide', LW, Math.ceil(LIDI / LW)] : ['--por', PW, PH],
    k = l ? +l[1] % LIDI : Math.max(0, PORD.indexOf(id)),
    x = k % (pw as number),
    y = Math.floor(k / (pw as number));
  return vyrez(img as string, pw as number, ph as number, x, y, round);
};
const vyrez = (img: string, pw: number, ph: number, x: number, y: number, round: boolean) => {
  if (!round)
    return `background-image:var(${img});background-size:${pw * 100}% ${ph * 100}%;background-position:${(x / (pw - 1)) * 100}% ${(y / (ph - 1)) * 100}%`;
  const Z = 1.55,
    I = pw * Z,
    J = ph * Z * 1.25,
    px = (0.5 - ((x + 0.5) / pw) * I) / (1 - I),
    py = (0.5 - ((y + 0.4) / ph) * J) / (1 - J);
  return `background-image:var(${img});background-size:${I * 100}% ${J * 100}%;background-position:${px * 100}% ${py * 100}%;background-repeat:no-repeat`;
};
/** Tvář soupeře: kdo nemá vlastní portrét, bere si ji z atlasu lidí podle vzhledu, ať je v boji i v zápisníku stejná. */
export const porFoe = (f: { por: string; look?: any[] }, look: any = f.look?.[0]) => (f.por === 'lide' ? 'l' + tvarPodle(look) : f.por);
export const por = (id: string, round = false, cls = '') => `<div class="por ${cls}" style="${porCss(id, round)}"></div>`;
/** Věc jako obrázek; `pri` = co ještě přikreslit přes něj (cenovka, zámek). */
export const itm = (s: St, k: string | number, cls = '', pri = '') =>
  `<div class="it q${it(s).slot ? s.q || 0 : Math.min(it(s).q, 3)} ${cls}" data-k="${k}" data-i="${s.i}" data-n="${s.n}" data-q="${s.q || 0}"${s.m?.length ? ` data-mody='${JSON.stringify(s.m)}'` : ''}${s.mt || s.up || s.jm || s.o || s.u || s.z ? ` data-dal='${JSON.stringify({ mt: s.mt, up: s.up, jm: s.jm, o: s.o && Math.round(s.o), u: s.u, z: s.z || undefined })}'` : ''}>${imK(s)}${s.jm ? '<span class="jm">★</span>' : ''}${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}${it(s).slot && better(s) ? '<span class="up">▲</span>' : ''}${pri}</div>`;
export const zamek = (s: St) => (jeZam(s) ? `<span class="zk">${ic('zamek')}</span>` : '');
let cmp: (s: St) => boolean = () => false;
export const setBetter = (f: (s: St) => boolean) => {
  cmp = f;
};
const better = (s: St) => cmp(s);
export const sg = (v: number) => (v > 0 ? '+' : '−') + String(Math.abs(Math.round(v * 10) / 10)).replace('.', ',');
/** Kolik akcí bude hráč mít, až si zbraň vezme do ruky: sama může nějakou přidat a ta odložená ji vzít s sebou. */
export const akciS = (s: St): number => {
  if (it(s).slot !== 'zbran' || Object.values(S.eq).includes(s)) return maxAp();
  const k = mistoZbrani(s),
    drzi = S.hold,
    o = S.eq[k];
  S.eq[k] = s;
  S.hold = k;
  try {
    return maxAp();
  } finally {
    S.hold = drzi;
    if (o) S.eq[k] = o;
    else delete S.eq[k];
  }
};
/** Kolikrát se s ní dá zaútočit za jeden tah s tolika akcemi, kolik hráč má. Začíná s plným zásobníkem, a když dojde, přebíjí se. Parťák nepřebíjí. */
export const zaTah = (s: St, q?: Crew): number => {
  const d = it(s);
  if (q) return Math.floor(akceDruha(q) / Math.max(1, d.ap || 1));
  const cena = akciNaRanu(d),
    // šipky Šeptandy se do zásobníku vracejí
    ran = d.ammo && d.mag && s.jm !== 'septanda' ? Math.max(1, Math.floor(d.mag / (d.use || 1))) : Infinity;
  let ap = akciS(s),
    n = 0;
  for (; n < 30; n++) {
    if (n && !(n % ran)) ap -= prebitAp();
    if (ap < cena) break;
    ap -= cena;
  }
  return n;
};
/** Karta s akcí navíc: co se změní s těmi zbraněmi, které má hráč u sebe. Kdy se do tahu vejde další rána, a kdy poprvé z obou. */
export const tahZbrani = (v: number): { t: string; z: string }[] => {
  const L = [S.eq.zbran, S.eq.zbran2].filter((s): s is St => !!s && !!it(s).dmg);
  if (!v || !L.length) return [];
  const R = L.map(s => ({ cs: it(s).cs, a: zaTah(s), b: kdyby('ap', v, () => zaTah(s)) })).filter(q => q.a !== q.b);
  if (R.length) return [{ t: 'Ran za tah:', z: R.map(q => `${q.cs} ${q.a}\u00a0→\u00a0${q.b}`).join(', ') }];
  const obe = L.length > 1 ? L.reduce((n, s) => n + akciNaRanu(it(s)), 0) : 0;
  return obe > maxAp() && obe <= kdyby('ap', v, maxAp)
    ? [{ t: 'Do jednoho tahu se nově vejde rána z každé zbraně.', z: L.map(s => it(s).cs).join(' + ') }]
    : [];
};
/** Co s hráčem udělá jídlo, pití a lék: ikona z ukazatelů nahoře, co, a o kolik. Čísla rovnou s tím, co hráč umí: kolik je napsáno, tolik to dá. */
export const coUdela = (s: St): [string, string, number][] => {
  const d = it(s),
    J = (1 + mod('jidlo') / 100) * sytiV(),
    H = hojeniV(),
    syr = SYROVE.has(s.i);
  return (
    [
      ['food', 'jídlo', Math.round((d.food || 0) * J * (syr ? sytiSyrove : 1))],
      ['pot', 'uvařené', syr ? Math.round((d.food || 0) * J * sytiVarene) : 0],
      ['water', 'voda', d.water || 0],
      ['warm', 'teplo', d.warm || 0],
      ['nrg', 'odpočinek', d.nrg || 0],
      ['heart', 'zdraví', Math.round((d.hp || 0) * H)],
      ['rad', 'záření', Math.round((d.rad || 0) * (d.cat === 'leky' ? H : 1))]
    ] as [string, string, number][]
  ).filter(q => q[2]);
};
/** Totéž na štítcích, ať je to vidět hned a ne až pod myší. Bez popisku jen ikona a číslo. */
export const stitky = (s: St, popis = true) =>
  coUdela(s)
    .map(([i, t, v]) => `<span class="${v < 0 !== (i === 'rad') ? 'hor' : ''}">${ic(i)}${popis ? t + ' ' : ''}${sg(v)}</span>`)
    .join('');
/** Krátký popis věci: jen čísla. `q` = drží ji parťák, a tak platí to, co s ní svede on. */
export const facts = (s: St, q?: Crew): string[] => {
  const d = it(s),
    o: string[] = [];
  if (d.dmg) o.push(`rána ${d.dmg[0]}–${d.dmg[1]}`, mn(q ? d.ap! : akciNaRanu(d), 'akce', 'akce', 'akcí'), `${zaTah(s, q)}× za tah`);
  if (d.rng && d.rng > 2) o.push(`dostřel ${q && dostrelDruha(d) < d.rng ? `${dostrelDruha(d)} z ${d.rng}` : d.rng} m`);
  if (zasekne(s) >= 1) o.push(`zaseknutí ${q ? 0 : Math.round(zasekne(s))} %`);
  if (d.arm) o.push('ochrana ' + String(d.arm).replace('.', ','));
  if (d.heat) o.push(`teplo ${sg(d.heat)}°`);
  if (d.chlad) o.push('v horku ' + sg(d.chlad));
  if (d.cap) o.push(`nosnost ${sg(d.cap)} kg`);
  for (const [, t, v] of coUdela(s)) o.push(`${t} ${sg(v)}`);
  for (const [m, v] of [...((d.mm || []) as [Mod, number][]), ...(s.m || [])]) if (!q || (m === 'arm' && !d.dmg)) o.push(bonusT(m, v));
  if (s.i === 'dopis' && s.u?.[0]) o.push('adresa: ' + MESTO[s.u[0]].cs);
  else if (d.hint) o.push(d.hint);
  o.push(`${String(Math.round(d.kg * s.n * 100) / 100).replace('.', ',')} kg`);
  return o;
};
export const qn = (s: St) => (it(s).slot ? QN[s.q || 0] : '');
/** Štítek s barvou a jménem jakosti; u toho, co se opotřebuje, i v jakém je to stavu. */
export const stitekQ = (s: St) =>
  !it(s).slot
    ? ''
    : `<span class="jakq" style="--jq:var(--q${s.q || 0})">${QN[s.q || 0]}</span>${druhVeci(it(s)) ? `<span class="jakq st">${stavV(s, it(s))}</span>` : ''}`;
/** Pruh s poměrem jakostí a jménem té nejlepší, na kterou se tu dá narazit. */
export const pruhQ = (P: number[]) => {
  const n = P.reduce((a, x, i) => (x >= 0.05 ? i : a), 0);
  return `<span class="pruq">${P.map((x, i) => (x >= 0.05 ? `<i style="flex:${Math.max(2.5, x)};background:var(--q${i})"></i>` : '')).join('')}</span><b style="color:var(--q${n})">až ${QN[n]}</b>`;
};
/** Zvětšení rozhraní podle obrazovky. Uvnitř #ui se počítá v jednotkách rozhraní, myš a svět jsou v bodech obrazovky. */
export const U = { k: 1 };
export const vh = () => innerHeight / U.k,
  vw = () => innerWidth / U.k,
  /** Obdélník prvku v jednotkách rozhraní. */
  obr = (e: Element) => {
    const r = e.getBoundingClientRect(),
      k = U.k;
    return new DOMRect(r.x / k, r.y / k, r.width / k, r.height / k);
  },
  /** vh a vw uvnitř zvětšeného rozhraní nesedí, proto se v celém CSS mění za proměnné. */
  jed = (css: string) => css.replace(/url\([^)]*\)|(\d*\.?\d+)(vh|vw)\b/g, (m, n, j) => (j ? `calc(var(--${j})*${n})` : m)),
  small = () => innerWidth <= 760 || innerHeight <= 520;
/** Prázdná záložka: velká ikona uprostřed a věta, co s tím. */
export const prazdno = (i: string, b: string, t = '', dal = '') => `<div class="prz">${ic(i)}<b>${b}</b>${t ? `<p>${t}</p>` : ''}${dal}</div>`;
/** Šance na tlačítku: s čím pomůže štěstí, u toho je kostka. */
export const pct = (zaklad: number, klic = '') => {
  const { p, stesti } = sance(zaklad, klic);
  return `<span class="p ${p < 40 ? 'lo' : p > 74 ? 'hi' : ''}">${stesti ? ic('dice') : ''}${p} %</span>`;
};
/** Totéž do vysvětlivky: z čeho se číslo na tlačítku skládá. Prázdné, když štěstí nemá co dělat. */
export const stestiR = (zaklad: number, klic = ''): [string, string, number?][] => {
  const s = sance(zaklad, klic);
  return s.stesti
    ? [['na první pokus', `${s.poprve} %`], s.stesti === 'jiste' ? ['Štěstí 10', 'dnes jednou jistě', 1] : ['druhý pokus', `+${s.p - s.poprve} %`, 1]]
    : [];
};
export const dni = (n: number) => n + (n === 1 ? ' den' : n > 1 && n < 5 ? ' dny' : ' dní');
/** Klávesa bez ohledu na rozložení: číslice i na české klávesnici (tam jsou až se Shiftem), písmena i v azbuce. */
export const klavesa = (ev: KeyboardEvent): string => {
  const k = ev.key.toLowerCase(),
    c = /^(?:Digit|Numpad)(\d)$/.exec(ev.code || '');
  if (c) return c[1];
  const p = /^Key([A-Z])$/.exec(ev.code || '');
  return p && !/^[a-z]$/.test(k) ? p[1].toLowerCase() : k;
};
/** Píše se zrovna do políčka? Pak písmena patří jemu a hru ovládat nesmí. */
export const pise = (ev: Event): boolean => {
  const t = ev.target as HTMLInputElement | null;
  return (
    t?.tagName === 'TEXTAREA' || (t?.tagName === 'INPUT' && !/^(range|checkbox|radio|button|file|color)$/.test(t.type)) || !!t?.isContentEditable
  );
};
/** Klávesy v políčku neřídí hru pod oknem. Enter i klik jinam uloží, co hráč napsal, Escape vrátí, co tam bylo předtím; okno zůstane otevřené. */
export const klavPole = (ev: KeyboardEvent, i: HTMLInputElement, uloz = () => i.blur()) => {
  ev.stopPropagation();
  if (ev.key === 'Escape') {
    i.value = i.defaultValue;
    // náhled vedle políčka se vrátí s ním
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (ev.key === 'Enter' || ev.key === 'Escape') uloz();
};
let stisk = false;
globalThis.addEventListener?.('mousedown', () => (stisk = true), true);
globalThis.addEventListener?.('mouseup', () => (stisk = false), true);
/** Psaní často ukončí klik na jiné tlačítko. Překreslení na něj počká, jinak by tlačítko pod myší zmizelo a klik s ním. */
export const poKliku = (f: () => void) => void (stisk ? addEventListener('mouseup', () => setTimeout(f), { once: true, capture: true }) : f());
