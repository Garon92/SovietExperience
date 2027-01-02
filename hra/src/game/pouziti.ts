// Co se stane, když hráč věc použije mimo boj. Každá věc, která jde použít, je tady; k čemu ještě je, říká data/uziti.ts.
import { rozhledniSe } from './venku';
import { jdeTopit, paliva, zatop } from './stanice';
import { sytiV } from './souprava';
import { jidloZ, poEsusu, ucinkyEsusu, zlePoBrecce } from './hrnec';
import { podMestem, vMetru } from './podzemi';
import { OPIJE, SYROVE, sytiSyrove, sytiVarene } from '../data/items';
import type { Hra } from './base';
import { nemocV } from './vliv';
import { dopis, nechyta, vHledacku, vodaU } from './drobnosti';
import { adresaDopisu, roztrid } from './posta';
import { MESTO } from '../data/cities';
import type { DruhVody } from '../data/mista';
import type { P2 } from '../world/level';
import type { Unit } from './units';
import {
  S,
  St,
  it,
  mod,
  take,
  add,
  mk,
  has,
  spend,
  maxHp,
  clamp,
  stat,
  um,
  povol,
  stranka,
  dnes,
  pouzij,
  hour,
  krajS,
  svetloZ,
  nabiti,
  temp,
  jeZam,
  radsiNe,
  hojeniV
} from '../core/state';
import type { Prisel } from '../core/state';
import { R } from '../core/rng';
import { DOVN, DOV } from '../data/postava';
import { audio } from '../audio/audio';
import { chranen, dejUc, zrusUc, vylec, ucin } from './ucinky';
import { cvic, uc } from './vyvoj';
import { vlastnich } from './dvory';
import { jedlici } from './domov';
import { podNohama } from './zivot';
import { prehravac } from './radio';
import { uSkladu } from './veci';
import { makeNpc } from './people';
import { smena } from './ulice';
import { UCINKY } from '../data/ucinky';
import { svickaZBatohu } from './uvod';
import { uPohledu } from './pohlednice';
import { dohrajStret, ohlasStret } from './stret';
type Fn = (G: Hra, s: St) => boolean | void;
const chyba = (G: Hra, t: string, i: string) => {
  G.ui.toast(t, i, -1);
  return false;
};
/** Volné místo kousek od hráče. */
const vedle = (G: Hra, r: number): P2 | null => {
  for (let i = 0; i < 60; i++) {
    const x = G.me.x + R.int(-r, r),
      z = G.me.z + R.int(-r, r);
    if (G.lvl.free(x, z) && !G.occu(x, z) && Math.max(Math.abs(x - G.me.x), Math.abs(z - G.me.z)) >= Math.min(r, 3)) return [x, z];
  }
  return null;
};
/** Uspí na tolik minut. Pamatuje si to město: kdo spí, spí i potom, co hráč odejde na jiné patro a zase se vrátí. */
const uspi = (G: Hra, u: Unit, min: number) => {
  const L = (G.c.spi ||= {});
  for (const id in L) if (L[id] <= S.t) delete L[id];
  // kdo už spí déle, toho píseň nevzbudí dřív
  L[u.id] = u.spi = Math.max(L[u.id] || 0, S.t + min);
  u.path = [];
};
/** V tunelech a štolách pod městem: s domem nahoře to nemá nic společného. */
const podZemi = (G: Hra) => podMestem(G.floor) || vMetru(G.floor);
const kdeHraje = (G: Hra) => 'hudba' + G.c.id + ':' + (podZemi(G) ? 'pod' : G.floor ? G.floor.b.id + '/' + G.floor.sec : 'ulice');
/** V tomhle vchodě už dnes někdo hrál a podruhé to nezabere. */
const uzZnaji = (G: Hra) => !!G.floor && !podZemi(G) && !G.isHome() && !!dnes(kdeHraje(G)) && !povol('hudebnik');
/** Plyn se drží při zemi a dveřmi neprojde: dojde jen tam, kam se odsud dá dojít a nic neotevřít. Kdo ho umí, tomu zaplní všechno kolem. */
export const plynSaha = (G: Hra): ((x: number, z: number) => boolean) => {
  const L = G.lvl,
    n = L.kroky(G.me.x, G.me.z, false),
    d = um('chePlyn') ? 1e9 : PLYN_KROKU;
  return (x, z) => L.in(x, z) && n[L.i(x, z)] >= 0 && n[L.i(x, z)] <= d;
};
const PLYN_KROKU = 9;
/** Gramofon, u kterého hráč stojí: v téhle místnosti, venku pár kroků odsud. */
const uGramofonu = (G: Hra): boolean => {
  const F = G.floor,
    m = F?.room(G.me.x, G.me.z);
  return F
    ? !!m && F.puts.some(p => p.k === 'gramofon' && !p.broken && F.rooms[p.room!] === m)
    : G.city.props.some(p => p.k === 'gramofon' && !p.off && !p.broken && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < 6);
};
/** Na čem tady jde pustit deska. */
const naCemHraje = (G: Hra): string =>
  uGramofonu(G) ? 'gramofon tady' : has(S.inv, 'magnetofon') ? 'magneťák z batohu' : G.isHome() ? 'doma máš na čem' : '';
/** Na kolik minut Siréna uspí a kolik z toho zabere samo hraní. */
const SIRENA = 60,
  HRANI = 20;
/** Co věc udělá, když ji hráč použije právě tady: totéž pak opravdu nastane. */
export function tadyUdela(G: Hra, s: St): [string, string, (0 | 1 | -1)?][] {
  if (s.i === 'fotak') {
    if (G.floor) return [['tady', 'málo světla, foť venku', -1]];
    if (uPohledu(G)?.tady) return [['v hledáčku', 'místo z pohlednice', 1]];
    const h = vHledacku(G);
    if (!h) return [];
    return [
      ['v hledáčku', h.jm.toLowerCase()],
      ['redakce', h.c ? `dá ${h.c} ₽` : h.zvl ? 'už ho má' : 'jeden dům odsud už má', h.c ? 1 : 0],
      ...(h.komu ? [[h.komu, 'fotka se počítá', 1] as [string, string, 1]] : [])
    ];
  }
  if (s.i === 'plyn')
    return G.floor ? [['odsud dojde', um('chePlyn') ? 'k nejbližším dveřím' : `do ${PLYN_KROKU} kroků, ne za dveře`]] : [['venku', 'vyvane', -1]];
  if (s.jm === 'sirena')
    return dnes('sirena')
      ? [['dnes', 'už hrála', -1]]
      : uzZnaji(G)
        ? [['tady', 'tuhle už znají', -1]]
        : [
            ['tady uspí', G.floor ? 'celé patro' : 'všechny venku', 1],
            ['až dohraješ, zbude', `${SIRENA - HRANI} min`]
          ];
  if (s.i === 'deska') return [['pustíš ji na', naCemHraje(G) || 'není na čem', naCemHraje(G) ? 1 : -1]];
  return [];
}
/** Hraní pro lidi kolem: uklidní dům, zahřeje náladu. */
const hudba = (G: Hra, sila: number, cs: string, zvuk: () => void, s?: St) => {
  const F = G.floor,
    k = kdeHraje(G);
  if (F && !podZemi(G) && !G.isHome()) {
    // kde to už znají, tam nástroj ani necekne
    if (uzZnaji(G)) return chyba(G, 'Tuhle už znají', 'music');
    zvuk();
    if (!dozil(G, HRANI, s)) return true;
    G.calm(povol('hudebnik') ? sila * 1.8 : sila, cs, 'music');
  } else {
    zvuk();
    if (!dozil(G, HRANI, s)) return true;
    dejUc('hudba', povol('hudebnik') ? 880 : 460);
    if (G.isHome() && !dnes('hudbadoma')) {
      pouzij('hudbadoma');
      for (const q of jedlici(G.c)) {
        q.mood = Math.min(3, q.mood + 0.4);
        if (q.ver != null) q.ver = clamp(q.ver + 1, 0, 100);
      }
    }
  }
  pouzij(k);
  cvic('rec', 34, 'hudba');
  G.me.play('talk');
  setTimeout(() => G.mode !== 'konec' && G.me.play('idle'), 1600);
  return true;
};
/** Uběhne čas, který to trvá. Koho to mezitím složilo, ten nic nedokončil a věc `s` mu zůstane. */
const dozil = (G: Hra, min: number, s?: St): boolean => {
  G.pass(min);
  if (!G.poSmrti()) return true;
  if (s) add(S.inv, s);
  return false;
};
const POUZIJ: Record<string, Fn> = {
  baterie: (G, s) => {
    if (svetloZ().i !== 'baterie') return chyba(G, 'Lampa pije benzín', 'torch');
    if (nabiti() > 95) return chyba(G, 'Baterka je plná', 'torch');
    take(S.inv, s);
    S.light = 100;
    audio.sfx('click');
  },
  filtr: (G, s) => {
    if (S.eq.oblicej?.i !== 'gp5') return chyba(G, 'Chybí plynovka', 'mask');
    if ((S.filt || 0) > 70) return chyba(G, 'Filtr je ještě dobrý', 'mask');
    take(S.inv, s);
    S.filt = 90;
    audio.sfx('click');
  },
  kniha: (G, s) => {
    const k = take(S.inv, s);
    if (!dozil(G, 45, k)) return;
    G.xp(14 + S.a.roz * 2);
    const d = R.pick(DOVN);
    uc(d, 0.8 + S.a.roz * 0.12);
    G.ui.toast('Naučil' + (S.zena ? 'a' : '') + ' ses něco: ' + DOV[d].cs.toLowerCase(), DOV[d].ic, 1);
    audio.sfx('paper');
  },
  noviny: (G, s) => {
    const k = take(S.inv, s);
    if (!dozil(G, 15, k)) return;
    G.xp(4);
    audio.sfx('paper');
    G.noviny();
  },
  svicka: (G, s) => {
    // první večer ve tmě: svíčka rozsvítí byt, ať je z okna, nebo z batohu
    if (svickaZBatohu(G as any)) return;
    take(S.inv, s);
    S.warm = clamp(S.warm + 6, 0, 100);
    zrusUc('tma');
    dejUc('plamen', 60);
    dejUc('zahrati', 60);
    audio.sfx('zapalka');
  },
  budik: (G, s) => {
    if (!G.floor) return chyba(G, 'Venku nikoho neodláká', 'bell');
    take(S.inv, s);
    audio.sfx('scale');
    G.lure();
  },
  radio: G => {
    G.ui.radio();
    return true;
  },
  magnetofon: G => {
    return hudba(G, 35, 'Hudba', () => (S.pasky?.length ? audio.kazeta(R.pick(S.pasky)) : audio.sfx('radio')));
  },
  harmonika: (G, s) => {
    const zvuk = () => audio.sfx('harmonika');
    if (s.jm === 'sirena') {
      if (dnes('sirena')) return chyba(G, 'Dnes už hrála', 'music');
      // kde se dnes hrálo, tam už ani Siréna nikoho neuspí: nesmí se kvůli tomu vyčerpat
      if (uzZnaji(G)) return chyba(G, 'Tuhle už znají', 'music');
      pouzij('sirena');
      for (const u of G.units)
        if (u.side === 'zly' && u.st !== 'mrtvy' && !u.foe?.stroj) {
          uspi(G, u, SIRENA);
        }
      G.ui.toast((G.floor ? 'Dům usnul' : 'Ulice ztichly') + `. Máš ${SIRENA - HRANI} minut`, 'sleep', 2);
    }
    return hudba(G, 24, 'Harmonika', zvuk);
  },
  kytara: G => {
    return hudba(G, 28, 'Písnička', () => audio.sfx('kytara'));
  },
  deska: (G, s) => {
    if (!naCemHraje(G)) return chyba(G, 'Není na čem pustit. Chce to gramofon', 'music');
    if (uzZnaji(G)) return chyba(G, 'Tuhle už znají', 'music');
    return hudba(G, 40, 'Jazz na rentgenu', () => audio.sfx('deska'), take(S.inv, s));
  },
  kazeta: (G, s) => {
    if (!prehravac(G)) return chyba(G, 'Chce to magneťák', 'music');
    const k = take(S.inv, s);
    return dozil(G, 15, k) && G.kazeta(s);
  },
  televizor: (G, s) => {
    const F = G.floor;
    if (!F || G.isHome()) return chyba(G, 'Patří do cizího vchodu', 'tv');
    if (F.f < -1 || vMetru(F)) return chyba(G, 'Pod zemí nikdo nebydlí', 'tv');
    const h = G.house(F.b.id, F.sec);
    if (h.tv && h.klid >= 100) return chyba(G, 'Televize tu už hraje', 'tv');
    take(S.inv, s);
    h.klid = 100;
    // zůstane viset na patře, kam ji hráč donesl. Do sklepa se nikdo koukat nechodí
    h.tv ||= Math.max(0, F.f) + 1;
    G.ui.banner('Vchod kouká na televizi', 'Tady už tě nikdo neřeší');
    audio.sfx('static');
  },
  cigarety: (G, s) => {
    take(S.inv, s);
    S.stats.kour = S.t;
    zrusUc('abstak');
    S.nrg = clamp(S.nrg + 3, 0, 100);
    audio.sfx('zapalka');
    setTimeout(() => audio.sfx('breath'), 900);
    G.pass(5);
    G.ui.float(G.me.head, R.pick(['Fuuu…', 'Bělomor.', 'Ještě jednu.']), '#ffe2b0');
  },
  adrenalin: (G, s) => {
    take(S.inv, s);
    S.nrg = clamp(S.nrg + 35, 0, 100);
    dejUc('odvaha', 60);
    audio.sfx('heal');
  },
  dopis: (G, s) => {
    // adresa se hledá jednou: dopis zmizí z batohu, jen když je komu ho donést
    const jinam = adresaDopisu(s);
    if (jinam && jinam !== S.city) return chyba(G, 'Patří do města: ' + MESTO[jinam].cs, 'dopis');
    const k = G.volnyByt();
    // nikdo cizí tu nebydlí: pošta patří do okolních měst
    if (!k) return roztrid(G);
    take(S.inv, s);
    audio.sfx('paper');
    return dopis(G, k, !!jinam, false);
  },
  mapa: (G, s) => {
    take(S.inv, s);
    audio.sfx('paper');
    G.mapaKraje();
  },
  dalekohled: G => {
    if (G.floor) return chyba(G, 'Venku uvidíš víc', 'eye');
    if (!dozil(G, 10)) return;
    rozhledniSe(G);
    G.ui.toast('Rozhlédl' + (S.zena ? 'a' : '') + ' ses', 'eye', 1);
  },
  fotak: G => {
    // na místě z pohlednice cvakne ta pravá fotka a film na ni nepadne
    if (uPohledu(G)?.tady) {
      G.vyfot();
      return false;
    }
    const L = [S.inv, ...(G.isHome() || uSkladu(G) ? [S.store] : [])];
    if (!L.some(l => has(l, 'film'))) return chyba(G, has(S.store, 'film') ? 'Film zůstal ve skladu' : 'Došel film', 'foto');
    // film padne, až když fotka za něco stojí
    if (!G.vyfot()) return false;
    spend(L, 'film', 1);
  },
  udice: G => {
    const ne = nechyta(G);
    if (ne) return chyba(G, ne, 'ryby');
    void G.ryby();
  },
  varic: G => {
    if (G.mode !== 'volno') return false;
    G.ui.hrnec();
  },
  spacak: G => {
    G.ui.rest();
  },
  past: (G, s) => {
    G.polozPast('past', s);
  },
  mina: (G, s) => {
    G.polozPast('mina', s);
  },
  plyn: (G, s) => {
    if (!G.floor) return chyba(G, 'Venku vyvane', 'plyn');
    take(S.inv, s);
    let n = 0;
    const kam = plynSaha(G);
    for (const u of G.units)
      if (u.side === 'zly' && u.st !== 'mrtvy' && u.a.look.face !== 'gp5' && kam(u.x, u.z)) {
        uspi(G, u, 90);
        n++;
      }
    audio.sfx('steam');
    G.ui.toast(n ? `Spí: ${n}` : 'Tam, kam došel, nikdo nebyl', 'sleep', n ? 1 : 0);
    cvic('che', 55, 'plyn');
    G.pass(2);
  },
  svetlice: (G, s) => {
    if (G.floor) return chyba(G, 'Venku', 'flare');
    take(S.inv, s);
    G.e.flash = 1;
    audio.sfx('svetlice');
    if (!dozil(G, 8)) return;
    const noc = G.night() > 0.5,
      k = R.w({ nikdo: noc ? 24 : 55, obchod: 26, clovek: 22, lupic: 28 }),
      p = vedle(G, 7);
    if (k === 'nikdo' || !p) return void G.ui.toast('Nikdo nepřišel', 'flare');
    if (k === 'lupic') {
      G.ui.toast('Přilákal' + (S.zena ? 'a' : '') + ' jsi někoho jiného', 'skull', -1);
      // dojdou sem, i když má hráč zrovna otevřený batoh nebo hru mezitím zavře
      ohlasStret([G.vyberNepritele(2), R.int(1, 2)]);
      dohrajStret(G, '');
      return;
    }
    const id = 'sv' + Math.floor(S.t),
      seed = Math.floor(R() * 1e9),
      n = makeNpc(id, seed, k === 'obchod', G.c.kraj);
    G.npc(n, p, G.units, 0);
    // nezmizí, ani když hráč hru zavře: počká jako ostatní na ulici
    G.c.svet = [
      ...([] as Prisel[]).concat(G.c.svet || []),
      { id, s: seed, o: k === 'obchod', p, k: smena(G).k, ...(S.lide[n.c!.id] ? { c: n.c!.id } : {}) }
    ];
    G.look2();
    G.ui.toast('Někdo přišel na světlici', 'people', 1);
  },
  kourovka: (G, s) => {
    const nej = G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy' && u.dist(G.me) < 14);
    if (!nej.length) return chyba(G, 'Není před kým', 'smoke');
    take(S.inv, s);
    S.stats.kourdo = S.t + 12;
    audio.sfx('steam');
    G.ui.toast('Chvíli tě nikdo neuvidí', 'smoke', 1);
  },
  mydlo: (G, s) => {
    if (ucin('cisty')) return chyba(G, 'Čistší už to nebude', 'water');
    if (!G.floor && temp() < 8) return chyba(G, 'V téhle zimě venku ne', 'cold');
    if (!spend(G.isHome() ? [S.inv, S.store] : [S.inv], 'voda', 1)) return chyba(G, 'Chybí voda', 'water');
    take(S.inv, s);
    dejUc('cisty', 1440);
    audio.sfx('splouch');
    G.pass(10);
  },
  zlato: G => chyba(G, 'Tohle se neutrácí doma', 'coin')
};
/** Přímé účinky jídla a pití, nad rámec čísel. */
const PO_JIDLE: Record<string, (G: Hra) => void> = {
  vodka: () => {
    dejUc('opily', 180);
  },
  vino: () => {
    dejUc('opily', 90);
  },
  kumys: () => {
    dejUc('opily', 45);
  },
  kava: () => {
    dejUc('bystry', 360);
  },
  caj: () => {
    dejUc('zahrati', 150);
  },
  salo: () => {
    dejUc('zahrati', 240);
  },
  cokolada: () => {
    dejUc('sladke', 120);
  },
  sguscenka: () => {
    dejUc('sladke', 120);
  },
  cesnek: () => {
    zrusUc('nachlaz');
  },
  morfium: G => {
    S.stats.morfium = (S.stats.morfium || 0) + 1;
    dejUc('odvaha', 180);
    if (S.stats.morfium > 2 && R.ch(0.45)) {
      dejUc('zvyk', 2880);
      G.ui.toast('Tělo si zvyklo', 'leky', -1);
    }
  }
};
/** Co jedno sousto určitě spustí nebo zažene, bez losování: podle toho se počítá, jak bude ve vlaku teplo. */
export function poSoustu(G: Hra, s: St) {
  if (s.i === 'esus') return poEsusu(jidloZ(s));
  vylec(s);
  if (s.i !== 'morfium') PO_JIDLE[s.i]?.(G);
}
/** Syrové a nejisté jídlo: jak často je po něm zle. */
const RISK: Record<string, number> = { maso: 0.4, ryba: 0.18, houby: 0.12 };
export const jidlo = (s: St) => {
  const d = it(s);
  return !d.slot && !d.dmg && !!(d.food || d.water || d.warm || d.nrg || d.hp || d.rad);
};
/** Kolik potřeby věc teď doplní, i s kamny a s tím, co hráč umí. Stejně to pak počítá `pouzijVec`. */
export function kolikDa(G: Hra, s: St, k: 'food' | 'water' | 'warm' | 'nrg' | 'hp' | 'rad'): number {
  const d = it(s),
    v = d[k] || 0;
  if (!v || s.jm) return 0;
  if (k === 'food') return v * (SYROVE.has(s.i) ? (jdeTopit(G) ? sytiVarene : sytiSyrove) : 1) * (1 + mod('jidlo') / 100) * sytiV();
  return k === 'hp' || (k === 'rad' && d.cat === 'leky') ? v * hojeniV() : v;
}
/** Jaká je šance, že bude z téhle porce zle. Totéž číslo vidí hráč předem i při jídle. */
export function hroziZle(G: Hra, s: St): number {
  if (s.jm) return 0;
  if (s.i === 'esus') return radsiNe(s) ? zlePoBrecce() : 0;
  return !RISK[s.i] || stranka('zaludek') || chranen('otrava') || (SYROVE.has(s.i) && jdeTopit(G)) ? 0 : Math.min(0.9, RISK[s.i] * nemocV());
}
/**
 * Co nabídnout, když hráč klikne na hlad nebo žízeň: každý druh jednou, ať dvojí chleba nevytlačí jablka.
 * Napřed vlastní, po čem nic nehrozí a co nepřebije dobré jídlo předtím, a z batohu dřív než ze skladu. Svěřené až nakonec. `dal` = kolik druhů se do prvního pohledu nevešlo.
 */
export function coDoplni(
  batoh: St[],
  sklad: St[],
  kolik: (s: St) => number,
  zle: (s: St) => number,
  vse = false,
  vejde = 8,
  ztrata: (s: St) => number = () => 0
): { L: St[]; dal: number } {
  const D = new Map<string, St>(),
    // vlastní kus odkudkoli má přednost před nákladem, který někdo čeká
    jeMoje = [batoh, sklad].map(vlastnich),
    cizi = (s: St) => (batoh.includes(s) ? jeMoje[0](s) : jeMoje[1](s)) < 1 && !(s.n < 1),
    vse0 = [...batoh, ...sklad];
  for (const s of [...vse0.filter(s => !cizi(s)), ...vse0.filter(cizi)]) {
    // dva hrnce téhož jídla nemusí zasytit stejně: pak jsou to dvě volby
    const n = kolik(s),
      k = s.i + '|' + it(s).cs + '|' + Math.round(n);
    if (n > 0 && !D.has(k)) D.set(k, s);
  }
  const L = [...D.values()].sort(
    (a, b) => +cizi(a) - +cizi(b) || zle(a) - zle(b) || ztrata(a) - ztrata(b) || kolik(b) - kolik(a) || it(a).val - it(b).val
  );
  return vse || L.length <= vejde ? { L, dal: 0 } : { L: L.slice(0, vejde), dal: L.length - vejde };
}
/** Vzal by si to ve vlaku k jídlu sám od sebe? Nic, kvůli čemu by se muselo topit cizím nákladem, nic zamčeného, nic, po čem může být zle nebo se motá hlava, a léky taky ne. */
export const snimSam = (G: Hra, s: St): boolean => vezmeSi(s, jdeTopit(G, paliva()));
/** Totéž dopředu, ještě z nástupiště. `varit` = ve vlaku jsou kamna a je čím zatopit. */
/** Nají se tím člověk hned, z ruky? Voda, sůl ani syrové brambory nejsou oběd a po vodce se jen motá hlava. */
export const kJidlu = (s: St, varit = false): boolean => {
  const d = it(s);
  return !!d.food && d.cat !== 'leky' && !OPIJE.has(s.i) && (!SYROVE.has(s.i) || varit);
};
export function vezmeSi(s: St, varit: boolean): boolean {
  const d = it(s);
  if (jeZam(s) || s.jm) return false;
  // svařák ani víno z hrnce si k jídlu nikdo nevezme bez ptaní: motá se po nich hlava
  if (s.i === 'esus') return !radsiNe(s) && !jidloZ(s).e.some(x => x[0] === 'opily');
  return kJidlu(s, varit);
}
/** Sní jeden kus potichu, bez řečí a bez ztráty času: tak se jí ve vlaku. S tělem udělá totéž, jako když si hráč vezme sám. */
/** Láhev, která v batohu večer nevydrží. Zamčená vydrží. */
export const vecerni = (s: St) => (s.i === 'vodka' || s.i === 'vino') && !jeZam(s) && !s.jm;
export function snezTise(G: Hra, L: St[], s: St) {
  if (s.i === 'esus') return void ucinkyEsusu(s, L);
  const d = it(s),
    f = kolikDa(G, s, 'food');
  if (SYROVE.has(s.i)) zatop(G);
  take(L, s);
  S.food = clamp(S.food + f, 0, 100);
  for (const k of ['water', 'warm', 'nrg'] as const) if (d[k]) S[k] = clamp(S[k] + d[k]!, 0, 100);
  vylec(s);
  PO_JIDLE[s.i]?.(G);
  stat('snezeno');
}
/** Jde věc použít z batohu? Vrátí popisek tlačítka. */
export function jdePouzit(s: St): [string, string] | null {
  const d = it(s);
  if (s.i === 'esus') return s.jm ? null : ['food', 'Sníst'];
  if (jidlo(s))
    return [d.hp ? 'plus' : d.food ? 'food' : d.water ? 'water' : 'check', d.hp ? 'Ošetřit' : d.food ? 'Sníst' : d.water ? 'Vypít' : 'Použít'];
  // dopis s adresou jinde: tady s ním není co dělat
  if (s.i === 'dopis' && s.u?.[0] && s.u[0] !== S.city) return null;
  if (['cesnek', 'adrenalin'].includes(s.i)) return ['plus', 'Vzít si'];
  const P: Record<string, [string, string]> = {
    kniha: ['book', 'Přečíst'],
    noviny: ['book', 'Přečíst'],
    dopis: ['dopis', 'Přečíst'],
    mapa: ['map', 'Prostudovat'],
    harmonika: ['music', 'Zahrát'],
    kytara: ['music', 'Zahrát'],
    magnetofon: ['music', 'Pustit'],
    kazeta: ['music', 'Pustit'],
    deska: ['music', 'Pustit'],
    cigarety: ['cig', 'Zapálit'],
    past: ['trap', 'Položit'],
    mina: ['mina', 'Položit'],
    fotak: ['foto', 'Vyfotit'],
    udice: ['ryby', 'Chytat'],
    varic: ['pot', 'Vařit'],
    spacak: ['bed', 'Spát'],
    dalekohled: ['eye', 'Rozhlédnout'],
    televizor: ['tv', 'Postavit'],
    svetlice: ['flare', 'Vystřelit'],
    plyn: ['plyn', 'Pustit'],
    kourovka: ['smoke', 'Zakouřit'],
    radio: ['radio', 'Ladit'],
    mydlo: ['water', 'Umýt se']
  };
  return P[s.i] || (POUZIJ[s.i] && s.i !== 'zlato' ? ['check', 'Použít'] : null);
}
/** Použije věc, ať leží kdekoliv: z cizího seznamu si ji hráč nejdřív vezme do ruky. Pravda = použila se. */
export function pouzijZ(G: Hra, s: St, z: St[]): boolean {
  // domácí sklad je po ruce stejně jako batoh
  const zVozu = z !== S.inv && z !== S.store;
  if (zVozu) {
    const x = take(z, s, 1);
    if (!x) return false;
    // drží se zvlášť: jídlo z auta se nesmí smíchat s tím v batohu dřív, než se sní
    S.inv.push((s = x));
  }
  const slo = G.use(s);
  // co po použití zbylo, se srovná k ostatním; když to nešlo, vrátí se to, odkud to bylo
  const x = zVozu && take(S.inv, s, s.n);
  if (x) {
    add(slo ? S.inv : z, x);
    // použití se uložilo, dokud věc byla v ruce: ať v uložené hře leží tam, kde doopravdy je
    G.save();
  }
  return slo;
}
export function pouzijVec(G: Hra, s: St): boolean {
  const d = it(s),
    L = S.inv.includes(s) ? S.inv : S.store;
  if (s.i === 'esus') return !s.jm && G.snez(s);
  if (!jidlo(s) && s.i !== 'cesnek') {
    const f = POUZIJ[s.i];
    if (!f) return false;
    if (!S.inv.includes(s) && L === S.store) {
      // ze skladu si věc nejdřív vezme do ruky
      const x = take(S.store, s);
      if (!x) return false;
      s = add(S.inv, x);
      if (f(G, s) !== false) return true;
      // nešlo to: věc se vrátí, odkud byla
      const zpet = take(S.inv, s);
      if (zpet) add(S.store, zpet);
      return false;
    }
    return f(G, s) !== false;
  }
  const lek = d.cat === 'leky',
    H = hojeniV(),
    syrove = SYROVE.has(s.i),
    zle = hroziZle(G, s),
    varit = syrove && jdeTopit(G) && zatop(G),
    J = (1 + mod('jidlo') / 100) * sytiV();
  // lék se neplýtvá: musí umět aspoň jednu věc, která hráči opravdu schází
  if (lek && !pomuze(s)) return chyba(G, S.hp >= maxHp() && S.rad <= 0 ? 'Nic ti není' : `${d.cs}: na tohle nepomáhá`, 'plus');
  take(L, s);
  if (d.food) S.food = clamp(S.food + d.food * (varit ? sytiVarene : syrove ? sytiSyrove : 1) * J, 0, 100);
  if (d.water) S.water = clamp(S.water + d.water, 0, 100);
  if (d.warm) S.warm = clamp(S.warm + d.warm, 0, 100);
  if (d.nrg) S.nrg = clamp(S.nrg + d.nrg, 0, 100);
  if (d.rad) S.rad = clamp(S.rad + d.rad * (lek ? H : 1), 0, 100);
  // napřed zmizí nemoc, která zdraví drží dole, teprve pak se doplňuje
  const pryc = vylec(s),
    predtim = S.hp;
  if (d.hp) S.hp = clamp(S.hp + d.hp * H, 0, maxHp());
  if (pryc.length) G.ui.toast('Pryč: ' + pryc.join(', ').toLowerCase(), 'plus', 1);
  PO_JIDLE[s.i]?.(G);
  // nad hlavou se ukáže, co opravdu přibylo, ne co dávka umí: strop zdraví mohla sama i snížit
  const pribylo = Math.round(Math.min(S.hp, maxHp()) - predtim);
  if (zle && !varit && R.ch(zle) && dejUc('otrava', 420)) G.ui.toast('Tohle nebylo dobré', 'otrava', -1);
  audio.sfx(d.hp ? 'heal' : (d.water && !d.food) || s.i === 'vodka' ? 'drink' : 'eat');
  G.pass(d.hp ? (um('lecObvaz') ? 1 : 3) : 5);
  if (G.poSmrti()) return true;
  if (lek) cvic('lec', d.hp && d.hp > 30 ? 45 : 26, 'osetreni');
  if (varit) cvic('var', 22, 'plotna');
  G.ui.float(
    G.me.head,
    d.hp
      ? pribylo
        ? (pribylo > 0 ? '+' : '−') + Math.abs(pribylo)
        : 'Lepší.'
      : syrove && !varit
        ? R.pick(['Syrové…', 'Křupe to.', 'Chtělo by to oheň.'])
        : R.pick(['Mňam.', 'Lepší.', 'Jak od babičky.']),
    d.hp ? (pribylo < 0 ? '#ff9a7a' : '#9fd67a') : '#ffe2b0'
  );
  stat('snezeno');
  return true;
}
/** Pomůže teď ten lék? Rána, záření, únava, nebo nemoc, na kterou je. */
export const pomuze = (s: St) => {
  const d = it(s);
  if (s.i === 'esus') return spravi(s).length > 0;
  return (
    (d.hp! > 0 && S.hp < maxHp()) ||
    (!!d.rad && S.rad > 0) ||
    (d.nrg! > 0 && S.nrg <= 100 - d.nrg!) ||
    S.uc.some(u => u.do > S.t && lecitelne(s, u.id))
  );
};
/** Které účinky, co hráč právě má, tahle věc spraví. */
export const spravi = (s: St): string[] => (s.jm && s.i !== 'esus' ? [] : S.uc.filter(u => u.do > S.t && lecitelne(s, u.id)).map(u => u.id));
/** Bez čeho se dá ještě chvíli být: rána z boje má přednost. */
const LEHKE = ['nachlaz', 'kocovina', 'abstak'];
/** Kam až může zdraví vystoupat, když tahle věc spraví, co umí: nemoc strop drží dole a zmizí dřív, než se doplňuje. */
export function stropPo(s: St): number {
  const P = spravi(s);
  if (!P.length) return maxHp();
  const uc = S.uc;
  try {
    S.uc = uc.filter(u => !P.includes(u.id));
    return maxHp();
  } finally {
    S.uc = uc;
  }
}
/** Jak moc teď pomůže na zdraví: napřed vážná zranění, pak kolik životů opravdu přidá. Co je zrovna k ničemu, zůstane na konci. */
export function pomocZdravi(G: Hra, s: St): number {
  const h = kolikDa(G, s, 'hp'),
    v = spravi(s).reduce((a, u) => a + (LEHKE.includes(u) ? 25 : 1000), 0) + (h > 0 ? Math.min(h, Math.max(0, stropPo(s) - S.hp)) : 0);
  // co hráče zbaví aspoň záření nebo únavy, to je před tím, co by teď nepomohlo vůbec
  return v || (h > 0 ? (pomuze(s) ? 0.1 : 0.01) : 0);
}
const lecitelne = (s: St, id: string) => (s.i === 'esus' ? jidloZ(s).lek === id : !!UCINKY[id]?.lek?.includes(s.i));
/** Co lék udělá, i když hráče nic nebolí: kolik záření vezme a kolik odpočinku přidá. Nula = k tomu by se teď nepoužil. */
export const krome = (G: Hra, s: St): { rad: number; nrg: number } => ({
  rad: pomuze(s) ? Math.min(S.rad, Math.max(0, -kolikDa(G, s, 'rad'))) : 0,
  nrg: pomuze(s) ? Math.max(0, Math.min(kolikDa(G, s, 'nrg'), 100 - S.nrg)) : 0
});
export { hour, krajS, mk, ucin };

/** Z čeho se dá pít; co tu není, z toho ne. */
const Z_CEHO: Partial<Record<DruhVody, string>> = {
  reka: 'z řeky',
  jezero: 'z jezera',
  bazina: 'z bažiny',
  nadrz: 'z nádrže',
  kaluz: 'z kaluže',
  bazen: 'z bazénu'
};
/** Pití venku, když není co: sníh zchladí, z kaluže může být zle. Vrátí, co je kolem, nebo nic. */
export function kolemVoda(G: Hra): { cs: string; ic: string; t: string; f: () => void } | null {
  if (G.floor || G.mode === 'boj') return null;
  const k = podNohama();
  if (k === 'snih')
    return {
      cs: 'Sníst sníh',
      ic: 'cold',
      t: '+14 voda, −9 teplo',
      f: () => {
        audio.sfx('drink');
        G.pass(6);
        if (G.poSmrti()) return;
        S.water = clamp(S.water + 14, 0, 100);
        S.warm = clamp(S.warm - 9, 0, 100);
      }
    };
  // mořská ani slaná voda se pít nedá
  const u = G.city.sul ? undefined : vodaU(G),
    z = u && Z_CEHO[u];
  if (z || k === 'voda')
    return {
      cs: 'Pít ' + (z || Z_CEHO.kaluz),
      ic: 'water',
      t: stranka('zaludek') || chranen('otrava') ? '+16 voda' : '+16 voda, občas otrava',
      f: () => {
        audio.sfx('drink');
        G.pass(6);
        if (G.poSmrti()) return;
        S.water = clamp(S.water + 16, 0, 100);
        if (!stranka('zaludek') && R.ch(0.22) && dejUc('otrava', 480)) G.ui.toast('Voda byla špatná', 'otrava', -1);
      }
    };
  return null;
}
