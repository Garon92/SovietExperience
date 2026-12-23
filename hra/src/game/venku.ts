// POZOR, PROZRAZUJE: co jde dělat s věcmi venku: nabrat vodu, sklidit záhon, vylézt na věž, zvednout telefon. Každá se po čase obnoví.
import type { Hra } from './base';
import type { P2 } from '../world/level';
import type { Prop as Put } from '../world/estate';
import { S, add, mk, has, take, it, clamp, dayN, stat, stranka, temp, obdobi, um, maxHp, mod, cityS } from '../core/state';
import { PROPS } from '../world/props';
import { R } from '../core/rng';
import { misto } from '../data/mista';
import { dejUc, zrusUc } from './ucinky';
import { cvic } from './vyvoj';
import { hod as kostka } from '../core/stesti';
import { audio, Sfx } from '../audio/audio';
import { zapis } from './denik';
import { vyber, povest } from './rezie';
import { objevU } from './cestuj';
/** Zkouška: šance 0–1. */
const hod = (p: number, k: string) => kostka(Math.round(p * 100), k).ok;
type Vysl = {
  t?: string;
  dej?: [string, number][];
  q?: number;
  xp?: number;
  hp?: number;
  food?: number;
  water?: number;
  nrg?: number;
  warm?: number;
  min?: number;
};
interface VecV {
  cs: string;
  ic: string;
  /** vysvětlivka po najetí */ t: string;
  /** kolik minut to trvá */ min: number;
  /** za kolik dní to jde znovu; 0 = jen jednou */ dny: number;
  /** co se řekne během práce */ dela?: string;
  /** proč to teď nejde */ ne?: (G: Hra, p: Put) => string;
  f: (G: Hra, p: Put) => Vysl | void;
}
const zima = () => obdobi() === 0,
  leto = () => obdobi() === 2,
  podzim = () => obdobi() === 3,
  kraj = () => cityS()?.kraj || '',
  rodak = () => S.rod === kraj(),
  sekera = () => has(S.inv, 'sekera') || Object.values(S.eq).some(s => s?.i === 'sekera');
/** Úroda: kdy co zraje. */
const uroda = (cs: string, ic: string, co: [string, number, number][], kdy: number[], t: string): VecV => ({
  cs,
  ic,
  t,
  min: 18,
  dny: 6,
  dela: 'Sklízím',
  ne: () => (kdy.includes(obdobi()) ? '' : zima() ? 'V zimě tu nic není' : 'Ještě není zralé'),
  f: () => {
    cvic('var', 16, 'sklizen');
    const k = 1 + S.dov.var / 90;
    return { dej: co.map(([i, a, b]) => [i, Math.max(1, Math.round(R.int(a, b) * k))] as [string, number]), xp: 6 };
  }
});
const rozhled = (cs: string, r: number): VecV => ({
  cs,
  ic: 'rozhled',
  t: 'Shora uvidíš půl města. Nesmíš se dívat dolů.',
  min: 14,
  dny: 0,
  dela: 'Lezu nahoru',
  ne: () => (S.nrg < 14 ? 'Na to nemáš sílu' : ''),
  f: (G, p) => {
    S.nrg = clamp(S.nrg - 9, 0, 100);
    if (!hod(0.72 + S.a.mrs * 0.035 + (stranka('vysky') ? -0.25 : 0), 'pad')) return { t: 'Uklouzla ti ruka', q: -1, hp: -Math.round(6 + r / 6) };
    G.view.reveal(p.x, p.z, r);
    G.packSeen();
    const n = G.city.blds.length,
      nov = objevU(S.city, r > 60 ? 2 : 1);
    if (nov.length) G.ui.toast('V dálce: ' + nov.map(m => m.cs).join(', '), 'map', 1);
    cvic('tic', 20, 'vez');
    return { t: `Odsud je vidět ${n} domů`, xp: 18 };
  }
});
const pocta = (cs: string, t: string): VecV => ({
  cs,
  ic: 'socha',
  t,
  min: 4,
  dny: 0,
  dela: 'Stojím a dívám se',
  f: () => {
    zrusUc('svedomi');
    povest('k', 1);
    zapis('star', cs + ', ' + (misto(S.city)?.cs || ''));
    return { t: 'Někdo tu nechal čerstvé květiny', xp: 14 };
  }
});
const houpani = (cs: string): VecV => ({
  cs,
  ic: 'houpacka',
  t: 'Na chvíli zapomeneš, kde jsi.',
  min: 8,
  dny: 1,
  dela: 'Vrže to jako tenkrát',
  f: () => {
    audio.sfx('squeak');
    dejUc('odvaha', 240);
    return { t: 'Na chvíli ti je zase osm', nrg: 3 };
  }
});
const voda: VecV = {
  cs: 'Nabrat vodu',
  ic: 'studna',
  t: 'Čistá voda. Studna dá za den jen pár lahví.',
  min: 8,
  dny: 1,
  dela: 'Nabírám vodu',
  ne: () => (temp() < -14 && !sekera() ? 'Zamrzlá, chce to sekeru' : ''),
  f: () => {
    // v Asii je voda na příděl
    const n = kraj() === 'asie' || (kraj() === 'kazach' && !rodak()) ? 1 : 3;
    S.water = clamp(S.water + 25, 0, 100);
    return { t: n === 1 ? 'Víc ti nedají, je na příděl' : 'Studená, až bolí zuby', dej: [['voda', n]], min: temp() < -14 ? 14 : 0 };
  }
};
const automat = (cs: string, t: string): VecV => ({
  cs,
  ic: 'cup',
  t,
  min: 2,
  dny: 1,
  ne: (_, p) => (p.on === false ? 'Nejde do toho proud' : ''),
  f: () => (R.ch(0.72) ? { t: 'Bublinky! Opravdové bublinky', water: 22, nrg: 4 } : { t: 'Zabručel a nedal nic', q: -1 })
});
/** Co je u té věci slyšet, než se to stane. */
const ZVUKY: Record<string, [Sfx, { vol?: number }?]> = {
  studna: ['splouch'],
  kolonka: ['splouch'],
  pumpa: ['squeak'],
  kasna: ['splouch', { vol: 0.6 }],
  automat_voda: ['mince'],
  kvas: ['mince'],
  drevnik: ['pila', { vol: 0.7 }],
  hromada_uhli: ['dig', { vol: 0.6 }],
  kurnik: ['kohout', { vol: 0.5 }],
  hrob: ['zapalka'],
  ohniste: ['ohen', { vol: 0.6 }],
  kadibudka: ['skrip'],
  plakatovaci_sloup: ['paper'],
  stul_hostina: ['harmonika', { vol: 0.6 }],
  jerab: ['skrip', { vol: 0.8 }],
  jerab_vez: ['skrip', { vol: 0.8 }],
  ruske_kolo: ['skrip', { vol: 0.8 }]
};
export const VENKU_D: Record<string, VecV> = {
  studna: voda,
  kolonka: { ...voda, cs: 'Zapumpovat vodu', t: 'Tři zapumpování a teče. Za den dá pár lahví.' },
  pumpa: {
    cs: 'Stočit ropu',
    ic: 'ropa',
    t: 'Ropa je pod zemí pořád. Stačí odpustit ventil.',
    min: 20,
    dny: 2,
    dela: 'Stáčím ropu',
    f: () => ({ dej: [['ropa', 3]] })
  },
  kasna: { ...voda, cs: 'Napít se z kašny', ne: () => (temp() < -2 ? 'Zamrzlá' : ''), dny: 1 },
  automat_voda: automat('Dát si sodovku', 'Sklenice je na řetízku. Jedna pro všechny.'),
  kvas: { ...automat('Načepovat kvas', 'Žlutá cisterna. Kdysi u ní stála fronta.'), ne: () => (zima() ? 'V zimě se kvas netočí' : '') },
  zelnik: uroda(
    'Sklidit záhon',
    'obili',
    [
      ['brambory', 2, 5],
      ['cibule', 0, 2]
    ],
    [2, 3],
    'V létě a na podzim tu něco vyroste.'
  ),
  sklenik: uroda(
    'Sklidit skleník',
    'obili',
    [
      ['cibule', 1, 3],
      ['bylinky', 1, 2]
    ],
    [1, 2, 3],
    'Pod sklem se daří i na jaře.'
  ),
  jablon: uroda('Otrhat jablka', 'jablko', [['kompot', 1, 2]], [2, 3], 'Jablka na kompot.'),
  moruse: uroda('Otrhat moruše', 'hrozny', [['kompot', 1, 2]], [1, 2], 'Prsty budou fialové do večera.'),
  vinice: uroda('Sklidit hrozny', 'hrozny', [['vino', 1, 2]], [2, 3], 'Tady se umí dělat víno.'),
  kukurice: uroda('Nalámat kukuřici', 'obili', [['mouka', 1, 3]], [2, 3], 'Vyšší než ty.'),
  slunecnice: uroda('Vyloupat slunečnice', 'slunecnice', [['pohanka', 1, 2]], [2, 3], 'Na semínka je čas vždycky.'),
  bavlnik: uroda('Natrhat bavlnu', 'bavlna', [['bavlna', 2, 5]], [2, 3], 'Bílé zlato. Prsty bolí.'),
  cajovnik: uroda('Natrhat čaj', 'cup', [['caj', 1, 3]], [1, 2, 3], 'Jen horní lístky.'),
  vcelin: {
    cs: 'Vybrat med',
    ic: 'vcely',
    t: 'Med je lék i zboží. Včely s tím nesouhlasí.',
    min: 12,
    dny: 7,
    dela: 'Kouřím do úlu',
    ne: () => (zima() ? 'Včely spí' : ''),
    f: () =>
      hod(0.5 + S.a.roz * 0.04, 'med')
        ? { dej: [['med', leto() || podzim() ? 2 : 1]], xp: 10 }
        : { t: 'Poštípaly tě', q: -1, hp: -7, dej: [['med', 1]] }
  },
  kurnik: {
    cs: 'Sebrat vejce',
    ic: 'vejce',
    t: 'Slepice nesou, i když se svět skončil.',
    min: 5,
    dny: 2,
    dela: 'Šátrám v slámě',
    f: () => (R.ch(0.7) ? { t: 'Ještě teplá vejce', food: 14, xp: 4 } : { t: 'Kohout tě vyhnal', q: -1, hp: -2 })
  },
  drevnik: {
    cs: 'Naštípat dřevo',
    ic: 'wood',
    t: 'Se sekerou z něj budou polena.',
    min: 25,
    dny: 2,
    dela: 'Štípu dřevo',
    ne: () => (sekera() ? '' : 'Chce to sekeru'),
    f: () => ((S.nrg = clamp(S.nrg - 6, 0, 100)), cvic('mec', 10, 'stipani'), { dej: [['drevo', 3]] })
  },
  hromada_uhli: {
    cs: 'Nabrat uhlí',
    ic: 'uhli',
    t: 'Na zimu se hodí každý kus.',
    min: 12,
    dny: 2,
    dela: 'Nabírám uhlí',
    f: () => ({ dej: [['uhli', 4]] })
  },
  stoh: {
    cs: 'Prohledat stoh',
    ic: 'search',
    t: 'V seně se dá schovat ledacos.',
    min: 10,
    dny: 0,
    dela: 'Hrabu se senem',
    f: G =>
      R.ch(0.35)
        ? { dej: [[R.pick(['samovar', 'naboje12', 'vodka', 'kompot', 'odznak']), 1]], xp: 8 }
        : { t: R.ch(0.2) ? (void G, 'Vyplašil' + (S.zena ? 'a' : '') + ' jsi myš') : 'Jen seno' }
  },
  psi_bouda: {
    cs: 'Zavolat psa',
    ic: 'dog',
    t: 'Za kus masa se z hlídače stane kamarád.',
    min: 6,
    dny: 1,
    ne: () => (S.zver?.includes('pes') ? 'Psa už máš' : has(S.inv, 'maso') || has(S.inv, 'tusonka') ? '' : 'Chce to maso'),
    f: () => {
      take(S.inv, S.inv.find(s => s.i === 'maso') || S.inv.find(s => s.i === 'tusonka')!, 1);
      audio.sfx('bark');
      if (!hod(0.3 + S.a.vyr * 0.045 + (stranka('psi') ? 0.3 : 0), 'pes')) return { t: 'Vzal si maso a zavrčel', q: -1 };
      (S.zver ||= []).push('pes');
      zapis('dog', 'Máš psa');
      return { t: 'Jde za tebou. Máš psa!', xp: 30 };
    }
  },
  kadibudka: {
    cs: 'Nahlédnout',
    ic: 'bouda',
    t: 'Srdíčko ve dveřích. Uvnitř bývá čtení.',
    min: 3,
    dny: 3,
    f: () => (R.ch(0.6) ? { dej: [['noviny', 1]] } : { t: 'Obsazeno!', q: -1 })
  },
  telefon_boudy: {
    cs: 'Zvednout sluchátko',
    ic: 'telefon',
    t: 'Dráty vedou nikam. Občas přesto někdo zavolá.',
    min: 2,
    dny: 1,
    f: G => {
      const zvoni = (cityS().met.zvoni || 0) > S.t;
      delete cityS().met.zvoni;
      if (!zvoni && !R.ch(0.3)) return { t: 'Jen dlouhý tón' };
      const v = vyber(G, 'mesto');
      if (!v) return { t: 'Někdo dýchá a zavěsí' };
      setTimeout(() => G.mode === 'volno' && void G.ui.situace(v, 'mesto'), 500);
      return { t: 'Někdo tam je' };
    }
  },
  plakatovaci_sloup: { cs: 'Přečíst plakáty', ic: 'dopis', t: 'Kdo co hledá, prodává a slibuje.', min: 4, dny: 2, f: G => (tipSloup(G), {}) },
  tabule_cti: {
    cs: 'Přečíst jména',
    ic: 'badge',
    t: 'Nejlepší pracovníci roku, který už nepřišel.',
    min: 4,
    dny: 0,
    f: () => ({ t: 'Všichni se usmívají', xp: 10 })
  },
  rozhlas: {
    cs: 'Pustit rozhlas',
    ic: 'tlampac',
    t: 'Tlampač na sloupu. Lidem je pak veseleji.',
    min: 4,
    dny: 1,
    ne: G => (has(S.inv, 'baterie') || G.yard.kw > 0 ? '' : 'Chce to baterii'),
    f: G => {
      if (!(G.yard.kw > 0))
        take(
          S.inv,
          S.inv.find(s => s.i === 'baterie')!,
          1
        );
      dejUc('hudba', 720);
      audio.sfx('radio');
      return { t: 'Hraje to po celé ulici', xp: 6 };
    }
  },
  sachy: {
    cs: 'Rozehraná partie',
    ic: 'sach',
    t: 'Černý je na tahu. Už dlouho.',
    min: 20,
    dny: 1,
    dela: 'Přemýšlím',
    f: () => (hod(0.2 + S.a.roz * 0.06, 'sachy') ? { t: 'Mat ve čtyřech tazích', xp: 26 } : { t: 'Bílý vyhrál i bez hráče', xp: 5 })
  },
  hrob: {
    cs: 'Zapálit svíčku',
    ic: 'svicka',
    t: 'Na svědomí to pomáhá.',
    min: 5,
    dny: 1,
    ne: () => (has(S.inv, 'svicka') ? '' : 'Chce to svíčku'),
    f: () => (
      take(
        S.inv,
        S.inv.find(s => s.i === 'svicka')!,
        1
      ),
      zrusUc('svedomi'),
      zrusUc('tma'),
      { t: 'Je tu klid', xp: 12, nrg: 4 }
    )
  },
  teplovod: { cs: 'Ohřát se u trubky', ic: 'warm', t: 'Teplovod ještě hřeje. Někdo tedy topí.', min: 20, dny: 0.04, f: () => ({ warm: 34 }) },
  teplovod_brana: { cs: 'Ohřát se u trubky', ic: 'warm', t: 'Teplovod ještě hřeje. Někdo tedy topí.', min: 20, dny: 0.04, f: () => ({ warm: 34 }) },
  ohniste: {
    cs: 'Ohřát se',
    ic: 'fire',
    t: 'Oheň je oheň, i cizí.',
    min: 20,
    dny: 0.04,
    ne: (_, p) => (p.on === false ? 'Je vyhaslé' : ''),
    f: () => ({ warm: 40 })
  },
  stul_hostina: {
    cs: 'Přisednout ke stolu',
    ic: 'pot',
    t: 'Kdo si přisedne, je host. A host se nebije.',
    min: 40,
    dny: 1,
    dela: 'Jím a poslouchám',
    ne: G => (G.units.some(u => u.npc && u.st !== 'mrtvy' && u.dist(G.me) < 14) || rodak() ? '' : 'Bez hostitele se nejí'),
    f: () => (dejUc('hostina', 720), povest('k', 1), { t: 'Na zdraví!', food: 45, water: 30, warm: 20, xp: 10 })
  },
  houpacka: houpani('Zhoupnout se'),
  kolotoc: houpani('Roztočit kolotoč'),
  raketa: houpani('Vlézt do rakety'),
  ruske_kolo: rozhled('Vylézt na ruské kolo', 70),
  jerab_vez: rozhled('Vylézt na jeřáb', 90),
  jerab: rozhled('Vylézt na jeřáb', 60),
  hlidkova_vez: rozhled('Vylézt na věž', 48),
  vez_cihlova: rozhled('Vylézt na věž', 60),
  vez_svan: rozhled('Vylézt na věž', 60),
  vodojem: rozhled('Vylézt na vodojem', 64),
  minaret: rozhled('Vylézt na minaret', 70),
  majak: rozhled('Vylézt na maják', 80),
  tezni_vez: rozhled('Vylézt na těžní věž', 70),
  stozar_vn: rozhled('Vylézt na stožár', 56),
  pomnik_raketa: pocta('Pomník dobyvatelům vesmíru', 'Mířili tam. My jsme zůstali tady.'),
  pomnik_delnik: pocta('Pomník dělníkům', 'Bronz, který nikdo neukradl.'),
  pomnik_tank: pocta('Pomník s tankem', 'Prý by ještě nastartoval.'),
  socha: pocta('Socha na náměstí', 'Ukazuje cestu. Nikdo neví kam.'),
  mozaika_zed: pocta('Mozaika', 'Budoucnost z barevných střepů.')
};
/** Z plakátů se hráč dozví o místě, nebo o trhu. */
function tipSloup(G: Hra) {
  const nov = R.ch(0.5) ? objevU(S.city, 1) : [];
  if (nov.length) return G.ui.toast('Inzerát: ' + nov[0].cs, 'map', 1);
  const z = G.zpravaTrhu();
  if (z) return G.ui.toast(z, 'dopis', 1);
  const k = G.volnyByt();
  if (k) G.c.tips.push({ key: k, ic: 'crate' });
  G.ui.toast(k ? 'Adresa bytu se zásobami' : 'Jen staré sliby', k ? 'crate' : 'dopis', k ? 1 : 0);
}
const klic = (i: number) => 'v:' + i;
/** Kdy půjde věc znovu: v zápisu města je den, od kterého je hotová. */
const hotovo = (i: number) => (cityS().venku ||= {})[klic(i)] ?? 0;
export interface VenkuZn {
  i: number;
  p: Put;
  d: VecV;
}
/** Věci v dosahu, se kterými jde teď něco dělat. */
export function okolo(G: Hra, r = 7): VenkuZn[] {
  const o: VenkuZn[] = [],
    m = G.me;
  G.city.props.forEach((p, i) => {
    const d = VENKU_D[p.k];
    if (!d || p.off || p.broken || Math.abs(p.x - m.px) > r + 3 || Math.abs(p.z - m.pz) > r + 3) return;
    if (p.k === 'raketa' && (PROPS[p.k] as any).h < 1) return;
    if (hotovo(i) > S.t) return;
    if (Math.hypot(p.x - m.px, p.z - m.pz) - Math.max(PROPS[p.k].w, PROPS[p.k].d) / 2 < r) o.push({ i, p, d });
  });
  return o.sort((a, b) => Math.hypot(a.p.x - m.px, a.p.z - m.pz) - Math.hypot(b.p.x - m.px, b.p.z - m.pz)).slice(0, 4);
}
export function dlazdice(p: Put): P2[] {
  const d = PROPS[p.k],
    sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    o: P2[] = [];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) o.push([Math.round(p.x - w / 2) + x, Math.round(p.z - h / 2) + z]);
  return o;
}
/** Hráč už stojí u věci: udělá to. */
export async function pouzijVenku(G: Hra, i: number) {
  const p = G.city.props[i],
    d = p && VENKU_D[p.k];
  if (!d || G.mode !== 'volno' || G.lock) return;
  const ne = d.ne?.(G, p);
  if (ne) return G.ui.toast(ne, d.ic, -1);
  G.lock = true;
  G.me.face(Math.floor(p.x), Math.floor(p.z));
  G.me.play('search');
  if (ZVUKY[p.k]) audio.sfx(...ZVUKY[p.k]);
  const ok = await G.ui.busy(Math.min(2200, 500 + d.min * 60), d.dela || d.cs);
  G.lock = false;
  G.me.play('idle');
  if (ok === false) return;
  const v = d.f(G, p) || {};
  (cityS().venku ||= {})[klic(i)] = d.dny ? S.t + d.dny * 1440 : 1e9;
  stat('venku');
  G.pass(d.min + (v.min || 0));
  for (const [k, n] of v.dej || []) {
    if (n <= 0) continue;
    add(S.inv, mk(k, n));
    G.ui.float(G.me.head, `+${n} ${it(k).cs}`, '#e8d9a0');
  }
  if (v.dej?.length) audio.sfx('loot');
  if (v.food) S.food = clamp(S.food + v.food, 0, 100);
  if (v.water) S.water = clamp(S.water + v.water, 0, 100);
  if (v.nrg) S.nrg = clamp(S.nrg + v.nrg, 0, 100);
  if (v.warm) S.warm = clamp(S.warm + v.warm, 0, 100);
  if (v.hp) v.hp < 0 ? G.hurt(-v.hp) : (S.hp = clamp(S.hp + v.hp, 0, maxHp()));
  if (v.t) G.ui.toast(v.t, d.ic, v.q ?? 1);
  if (v.xp) G.xp(v.xp);
  G.checkGoals();
  G.ui.hud();
  G.save();
}
void um;
void mod;
void dayN;
