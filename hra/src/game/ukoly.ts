// Sliby: co hráč komu slíbil, jak daleko je a co za to dostane, až člověk přijde poděkovat.
import { rozsviceno } from './obyvatele';
import { adresa, odstehovany, popisUkol, ukolCs } from './adresa';
import { jmeno } from '../data/jmena';
import { konecParu } from './vztahy';
import type { Hra } from './base';
import { S, Clovek, Ukol, St, mk, add, take, zaplat, svoje, jeZam, zRuky, has, it, dayN, clamp, stat, cityS } from '../core/state';
import { R, hash, rng } from '../core/rng';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { PRN, RYS, CO_CHCE } from '../data/lide';
import { DOVCS, Dov } from '../data/postava';
import { pamatuj, uloz, veta, vylec, uHrace, praniJak, sklon, maRys, mestoMa, nesplnitelne, praniRec } from './lide';
import { povest } from './rezie';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import { kmCesty, jeSpoj } from './doprava';
import { mistV } from './sila-vlaku';
import { jeMale, jeVlak, kMestu, odVlaku } from '../data/mista';
import { maDomov } from './svet';
import type { Auto } from './obchod';
import { mn } from '../core/rod';
const L = () => (S.ukoly ||= []);
export const ukolOd = (id: string) => L().find(u => u.kdo === id);
const CS: Record<string, string> = {
  domu: 'Dovézt: {j} → {co}',
  pomsta: 'Pomsta za: {j}',
  vzkaz: 'Dopis od: {j}',
  najit: 'Najít, koho hledá {j}',
  svetlo: '{j} chce vidět {n}',
  klid: '{j} chce klidný vchod'
};
/** Co se slibuje, na tlačítku. */
export const SLIB: Record<string, string> = {
  domu: 'Vzít s sebou do: {co}',
  pomsta: 'Slíbit pomstu',
  vzkaz: 'Vzít dopis',
  najit: 'Slíbit hledání',
  svetlo: 'Slíbit světla',
  klid: 'Slíbit klidný vchod'
};
/**
 * Proč se to tady a teď slíbit nedá. '' = dá.
 * Přání toho, kdo s hráčem žije, se tím nemění: ve vlaku, v osadě i v cizím městě prostě počká, až bude kde ho splnit.
 */
export function slibNe(c: Clovek, G?: Hra): string {
  const p = c.prani || '';
  if (!['vzkaz', 'najit', 'svetlo', 'klid'].includes(p)) return '';
  // kde už žádný cizí byt nezbyl, tam není koho hledat ani komu psát
  if (G && (p === 'vzkaz' || p === 'najit') && !jeVlak(S.city) && mestoMa.byty && !G.jeVolnyByt())
    return uHrace(c.id) ? 'až v jiném městě' : 'cizí byt tu už žádný není';
  if (!uHrace(c.id)) return '';
  if (!jeVlak(S.city)) return !nesplnitelne(p) ? '' : p === 'svetlo' && mestoMa.byty ? 'až ve městě, kde bydlíš' : 'až ve městě';
  const m = odVlaku(S.city),
    c0 = S.cities[m];
  if (S.vlak?.j) return 'až vlak zastaví';
  if (jeMale(m) || !c0) return 'až ve městě';
  // byt se ve městě hledá, až když v něm hráč je; světla a klid se počítají i odsud
  if (p === 'vzkaz' || p === 'najit') return 'až vystoupíš';
  return p === 'svetlo' && !maDomov(c0) ? 'až ve městě, kde bydlíš' : '';
}
export const BEZ_TERMINU = 'Nespěchá to, a když to nevyjde, nic se nestane.';
/** Co přesně slib obnáší a jak na tom hráč je. Vidět to musí být dřív, než kývne. */
export function slibChce(c: Clovek): string {
  // z vlaku se slibuje městu, u kterého stojí
  const m = S.cities[odVlaku(S.city)] || cityS();
  if (c.prani === 'domu' && kMestu(S.city) === c.pn) return 'je to tady';
  if (c.prani === 'domu') return `${Math.round(kmCesty(S.city, c.pn!) / 10) * 10} km odsud, pojede s tebou`;
  if (c.prani === 'pomsta') return `vyřídit ${mn(+(c.pn || 2), 'lupiče nebo marodéra', 'lupiče nebo marodéry', 'lupičů nebo marodérů')}`;
  if (c.prani === 'vzkaz') return 'donést ho do bytu tady ve městě';
  if (c.prani === 'najit') return 'podívat se do jednoho bytu tady ve městě';
  if (c.prani === 'svetlo') return `rozsvítit ${mn(+(c.pn || 5), 'okno', 'okna', 'oken')}, teď svítí ${rozsviceno(m)}`;
  if (c.prani === 'klid') {
    const k = Math.max(-1, ...Object.values(m.houses).map(h => (h.mine ? h.klid : -1)));
    return k < 0 ? 'ovládnout vchod a mít v něm klid přes 70' : `klid ve vchodě přes 70, teď ${Math.round(k)}`;
  }
  return '';
}
/** Jak se jmenuje hromádka, která po hledaném zbyla. */
const csStopy = (u: Ukol) => `${u.osud === 'mrtvy' ? 'Věci' : 'Vzkaz'}: ${u.jm}`;
/** Hledá se v jiném bytě: stopa z toho starého zmizí, ať neleží na dvou místech. */
export function odnesStopu(G: Hra, u: Ukol) {
  if (u.k !== 'najit' || !u.key || !u.jm || u.osud === 'zije') return;
  const patro = `pytel|${u.key.split('/').slice(0, 3).join('/')}|`;
  for (const k of Object.keys(G.c.boxes)) if (k.startsWith(patro) && k.split('|')[3] === csStopy(u)) delete G.c.boxes[k];
}
/** Po hledaném zůstaly v bytě jeho věci, nebo vzkaz. Kdo žije, ten tam prostě je. */
function stopa(G: Hra, u: Ukol) {
  const [b, s, f, n] = u.key!.split('/');
  if (u.osud === 'zije') return;
  const cs = csStopy(u),
    patro = `pytel|${b}/${s}/${f}|`;
  if (Object.keys(G.c.boxes).some(k => k.startsWith(patro) && k.split('|')[3] === cs)) return;
  G.c.boxes[`${patro}?${n}|${cs}`] = u.osud === 'mrtvy' ? [mk('hodinky', 1), mk('zapalky', 1)] : [mk('tusonka', 1)];
}
/** Koho hráč hledá a zrovna před ním stojí. */
export const hledany = (G: Hra, id: string): Ukol | undefined =>
  L().find(u => u.k === 'najit' && !u.hot && u.osud === 'zije' && u.mesto === S.city && G.c.adr?.[u.key!] === id);
/** Našlo se to, co po něm zůstalo, nebo on sám. */
export function nalezen(G: Hra, u: Ukol) {
  const zle = u.osud === 'mrtvy';
  if (zle) u.zle = 1;
  if (u.osud === 'zije') povest('m', 4);
  G.ui.toast(
    zle ? 'Je tu. Už tři týdny.' : u.osud === 'zije' ? 'Žije! Posíláš ho domů' : 'Jen vzkaz: ODEŠEL JSEM NA JIH',
    zle ? 'hrob' : u.osud === 'zije' ? 'heart' : 'note',
    zle ? -1 : 1
  );
  zapis(
    zle ? 'hrob' : u.osud === 'zije' ? 'heart' : 'note',
    `${u.jm}: ${zle ? 'už se nevrátí' : u.osud === 'zije' ? 'žije a jde domů' : 'odešel na jih'}${u.kde ? ' · ' + u.kde : ''}`
  );
  splnen(G, u);
}
/** Hráč něco slíbí. Vrátí větu, kterou člověk odpoví. */
export function slib(G: Hra, c: Clovek): string {
  if (slibNe(c, G)) return uHrace(c.id) ? 'Teď ne. Až na to bude místo.' : 'Nech to být. Už tu nikdo z nich není.';
  uloz(c);
  // starší přání cizího člověka, které tady nejde splnit: řekne si o věc
  if (!uHrace(c.id) && nesplnitelne(c.prani)) {
    c.prani = 'vec';
    c.pn = CO_CHCE[hash(c.id) % CO_CHCE.length];
    return praniRec(c);
  }
  const k = c.prani!,
    n = k === 'pomsta' ? +(c.pn || 2) : k === 'svetlo' ? +(c.pn || 5) : 1,
    j = c.name.split(' ')[0],
    u: Ukol = {
      id: 'u' + Math.floor(R() * 1e9),
      k,
      kdo: c.id,
      cs: (CS[k] || PRN[k]?.cs || k)
        .replace('{j}', j)
        .replace('{co}', MESTO[c.pn || '']?.cs || '')
        .replace('{n}', mn(n, 'okno', 'okna', 'oken')),
      ic: PRN[k]?.ic || 'quest',
      n,
      h: 0,
      // prosba od někoho z party vyslovená ve vlaku patří k městu, ve kterém vlak stojí
      mesto: odVlaku(S.city),
      od: S.t
    };
  // vrátit se pro poděkování se dá, jen když hráč ví kam
  const dum = c.id.startsWith(S.city + '/') ? c.id.slice(S.city.length + 1).replace(/~+$/, '') : '';
  if (/^\d+\/\d+\/-?\d+\/\d+$/.test(dum)) u.dum = [dum, adresa(G, dum)];
  if (k === 'najit') {
    const x = R();
    u.osud = x < 0.4 ? 'mrtvy' : x < 0.75 ? 'zije' : 'vzkaz';
    u.jm = jmeno(c.kraj || 'stred', false, rng(hash(u.id))).split(' ')[0];
  }
  if (k === 'vzkaz' || k === 'najit') {
    u.key = G.volnyByt() || undefined;
    // stopa po někom, kdo tu už není, leží radši tam, kde se nebydlí
    for (
      let i = 0;
      i < 12 && u.key && u.osud && u.osud !== 'zije' && G.occ(...(u.key.split('/').map(Number) as [number, number, number, number])) !== 'nic';
      i++
    )
      u.key = G.volnyByt() || u.key;
    if (!u.key) return 'Teď ne. Zítra.';
    if (k === 'vzkaz' || u.osud === 'zije') G.adresat(u.key);
    if (k === 'najit') stopa(G, u);
    popisUkol(G, u);
  }
  if (k === 'domu') {
    u.mesto = c.pn!;
    // kdo už s hráčem dojel, ten je na místě
    if (kMestu(S.city) !== c.pn) (S.vezu ||= []).push({ id: c.id, kam: c.pn!, kde: tady() });
  }
  L().push(u);
  if (k === 'domu' && kMestu(S.city) === c.pn) return (splnen(G, u), dojel(c.id, c.pn!), 'Tak jsme tady. Děkuju.');
  audio.sfx('paper');
  G.ui.toast(ukolCs(u) + (u.kde ? ' · ' + u.kde : ''), u.ic);
  return veta(
    {
      domu: 'Nebudu tě zdržovat. Slibuju.',
      pomsta: 'Až to bude, řekni jim moje jméno.',
      vzkaz: 'Dej to do ruky. Jen do ruky.',
      najit: 'Tady bydlel. Dávej pozor.',
      svetlo: 'Budu se dívat každý večer.',
      klid: 'Když to dokážeš, přijdu.'
    }[k] || 'Platí.',
    c.f
  );
}
type Vez = NonNullable<typeof S.vezu>[number];
const tady = () => kMestu(odVlaku(S.city)),
  vParte = (id: string) => S.parta.some(q => q.id === id),
  /** Kde má postel ten, kdo u hráče bydlí. */
  postel = (id: string) => Object.values(S.cities).find(m => m.crew?.some(q => q.id === id))?.id || '';
/** Kde je ten, koho má hráč odvézt: v partě a na cestě je s hráčem, kdo u něj bydlí, čeká doma, ostatní tam, kde si to řekli. '' = neví se, dřív se to nepsalo. */
export const kdeCeka = (v: Vez): string => (v.jede || vParte(v.id) ? tady() : kMestu(postel(v.id)) || v.kde || '');
/**
 * Kdo ze slíbených pojede: kdo už sedí, a kdo čeká tam, odkud se vyjíždí, a má stejný cíl. V autě tolik lidí, kolik je
 * volných míst, napřed ten, kdo čeká nejdéle. Kdo jde v partě, místo už má. Kdo se nevejde, počká, a kdo čeká jinde
 * (jinde), pro toho se musí zajet. Pěšky jde každý, osobním vlakem taky. Kdo se cestou někde staví (pak = kam jede dál),
 * bere napřed toho, komu jede naproti cílem: toho hráč na mapě vybral, zastávka je jen po cestě.
 */
export function svezou(
  kam: string,
  auto: Auto | null,
  od = tady(),
  pak = S.pak?.z === kam ? S.pak.kam : ''
): { jede: string[]; ceka: string[]; jinde: string[] } {
  // kdo je zrovna na výpravě, ten s hráčem nejel: sveze se příště. Kdo má cíl až za zastávkou, nastupuje už teď
  const K = [kam, pak].filter(Boolean).map(kMestu),
    cil = kMestu(pak || kam),
    V = (S.vezu || []).filter(v => (v.jede || K.includes(v.kam)) && [undefined, 'cesta'].includes(uHrace(v.id)?.vyp)),
    slib = (v: Vez) => (v.jede ? -1 : (L().find(u => u.k === 'domu' && u.kdo === v.id)?.od ?? 0)),
    P = V.filter(v => vParte(v.id)),
    C = V.filter(v => !vParte(v.id)).sort((a, b) => +!!b.jede - +!!a.jede || +(b.kam === cil) - +(a.kam === cil) || slib(a) - slib(b)),
    T = C.filter(v => v.jede || ['', kMestu(od)].includes(kdeCeka(v))),
    mist = auto && !jeSpoj(auto) ? Math.max(0, mistV(auto) - 1 - S.parta.length) : T.length,
    id = (v: Vez) => v.id;
  return { jede: [...P, ...T.slice(0, mist)].map(id), ceka: T.slice(mist).map(id), jinde: C.filter(v => !T.includes(v)).map(id) };
}
/** Kam má hráč koho dovézt. */
export const vezKam = (id: string): string | undefined => S.vezu?.find(v => v.id === id)?.kam;
/** Kolik slíbených pojede navíc k partě: ti už nikomu cizímu lůžko neuvolní. */
export const slibeni = (kam: string, auto: Auto | null, od: string) =>
  S.vezu?.length ? svezou(kam, auto, od).jede.filter(id => !vParte(id)).length : 0;
/** Odjíždí se: kdo nastoupil, je s hráčem až do svého cíle, doma nepracuje a nejí. Kdo se tentokrát nevešel, zůstal tady. */
export function nasedli(kam: string, auto: Auto | null, od: string) {
  const { jede } = svezou(kam, auto, od);
  for (const v of S.vezu || []) {
    const q = vParte(v.id) ? undefined : uHrace(v.id);
    if (jede.includes(v.id)) {
      v.jede = 1;
      if (q) q.vyp = 'cesta';
    } else if (v.jede) {
      delete v.jede;
      v.kde = kMestu(od);
      if (q?.vyp === 'cesta') delete q.vyp;
    }
  }
}
/** Kolik z toho už je. Světla se počítají ve městě, kterému je hráč slíbil, ať je zrovna kdekoliv. */
export function hotovoZ(u: Ukol): number {
  const c = S.cities[u.mesto];
  return u.k === 'svetlo' && !u.hot && c ? Math.min(u.n, rozsviceno(c)) : u.h;
}
/** Komu to hráč slíbil, ten už nežije: dodržet se to dá, poděkovat nepřijde nikdo. */
export const poMrtvem = (u: Ukol) => !!u.kdo && (!S.lide[u.kdo] || !!S.lide[u.kdo].mrtvy);
const splnen = (G: Hra, u: Ukol) => {
  if (u.hot) return;
  const marne = poMrtvem(u);
  u.h = u.n;
  if (marne) {
    S.ukoly = L().filter(x => x !== u);
    zapis('hrob', `${S.lide[u.kdo!]?.name || u.cs}: slib je splněný`);
    stat('prosby');
  } else u.hot = 1;
  audio.sfx('level_up', { vol: 0.6 });
  G.ui.toast(
    (u.k === 'vzkaz' ? 'Doručeno: ' + (u.pro || u.cs) : 'Splněno: ' + u.cs) +
      (marne ? '. Poděkovat už nemá kdo' : u.kdo && uHrace(u.kdo) ? '. Díky čekají na kartě Lidé' : '. Přijdou ti poděkovat'),
    'check',
    2
  );
};
/** Koho hráč dovezl domů, ten tam od té chvíle bydlí a potkává se tam. Kdo žije s hráčem, ten u něj má postel dál. */
function dojel(id: string, m: string) {
  const c = S.lide[id];
  if (!c || c.mrtvy) return;
  c.puv = m;
  if (uHrace(id)) return;
  c.mesto = m;
  pamatuj(c, 'odvez');
}
/** Hrob je vykopaný: zůstane po něm na hřbitově jméno, ke kterému se dá přijít se svíčkou. */
export function pohrbeno(G: Hra, c: { id: string; kraj?: string }) {
  const r = rng(hash('hrob' + c.id + dayN())),
    jm = jmeno(c.kraj || 'stred', r.ch(0.4), r);
  if (!G.pohrbi(jm)) return;
  zapis('hrob', `${jm}: hrob je na hřbitově`);
  G.ui.toast(`${jm} má na hřbitově hrob. Dá se tam zapálit svíčka`, 'hrob');
}
/** Člověk zemřel: hotový slib se uzavře a domů už ho nikdo nedoveze. Ostatní sliby se dají dodržet i tak. */
export function poSmrti(id: string) {
  konecParu(id);
  S.ukoly = L().filter(u => u.kdo !== id || (!u.hot && u.k !== 'domu'));
  S.vezu = (S.vezu || []).filter(v => v.id !== id);
}
/** Něco se stalo; posune sliby, kterých se to týká. */
export const vUkolech = {
  zabit(G: Hra, foe: string, d: string) {
    for (const u of L())
      if (u.k === 'pomsta' && !u.hot && (['lupic', 'maroder'].includes(foe) || ['lupic', 'maroder'].includes(d)))
        (u.h++, u.h >= u.n ? splnen(G, u) : G.ui.toast(`${u.cs}: ${u.h}/${u.n}`, u.ic));
  },
  /** Dopis je u adresáta. */
  doruceno(G: Hra, u: Ukol) {
    splnen(G, u);
  },
  byt(G: Hra, key: string) {
    for (const u of L())
      if (u.key === key && !u.hot && u.mesto === S.city && u.k !== 'vzkaz' && !u.hl) {
        if (u.k !== 'najit') {
          splnen(G, u);
          continue;
        }
        u.jm ||= jmeno('stred', false, rng(hash(u.id))).split(' ')[0];
        // o život mohl přijít i mezitím: potom po něm zůstanou jen věci
        if (!u.osud || (u.osud === 'zije' && odstehovany(G, key))) u.osud = 'mrtvy';
        if (u.osud === 'zije') {
          const id = G.c.adr?.[key],
            q = id && G.units.find(q => q.npc?.id === id && q.st !== 'mrtvy');
          if (q) G.ui.float(q.head, 'Kdo je tam?', '#ffd9a0');
        } else {
          stopa(G, u);
          G.bags();
        }
      }
  },
  /** Hráč otevřel hromádku: jsou to věci hledaného, nebo vzkaz po něm? */
  hromadka(G: Hra, id: string) {
    const [p, kde, , cs] = id.split('|');
    if (p !== 'pytel') return;
    const u = L().find(u => u.k === 'najit' && !u.hot && u.mesto === S.city && u.key?.startsWith(kde + '/') && cs === csStopy(u));
    if (u) nalezen(G, u);
  },
  /** Světla v oknech a klid ve vchodě: splněno je ve chvíli, kdy to platí, na půlnoc se nečeká. */
  stav(G: Hra) {
    for (const u of L()) {
      if (u.hot) continue;
      const m = S.cities[u.mesto];
      if (u.k === 'svetlo' && hotovoZ(u) >= u.n) splnen(G, u);
      else if (u.k === 'klid' && m && Object.values(m.houses).some(h => h.mine && h.klid > 70)) splnen(G, u);
    }
  },
  den(G: Hra) {
    vUkolech.stav(G);
    for (const u of L()) {
      if (u.hot) continue;
      if (u.do && dayN() > u.do) {
        S.ukoly = L().filter(x => x !== u);
        const c = u.kdo && S.lide[u.kdo];
        if (c) pamatuj(c, 'lhal');
        G.ui.toast('Nestihlo se: ' + ukolCs(u), 'x', -1);
      }
    }
  },
  /** Zastavilo se tady: kdo má dojeto, vystoupí. Kdo tu bydlí a jede jinam, čeká zase doma; ostatní jedou s hráčem dál. */
  mesto(G: Hra, id: string) {
    const m = kMestu(id),
      doma = (v: Vez) => kMestu(postel(v.id)) === m,
      V = (S.vezu || []).filter(v => v.kam === m && (v.jede || vParte(v.id) || doma(v)));
    S.vezu = (S.vezu || []).filter(v => !V.includes(v));
    for (const v of S.vezu) if (v.jede && !vParte(v.id) && doma(v)) delete v.jede;
    const jede = new Set(S.vezu.filter(v => v.jede).map(v => v.id));
    for (const c of Object.values(S.cities)) for (const q of c.crew || []) if (q.vyp === 'cesta' && !jede.has(q.id)) delete q.vyp;
    for (const v of V) {
      const u = L().find(x => x.k === 'domu' && x.kdo === v.id);
      if (u) splnen(G, u);
      dojel(v.id, m);
    }
  }
};
/** Kdo má za co děkovat, přijde ke dveřím. */
export const diky = (tu: string[] = []): { u: Ukol; c: Clovek } | null => {
  // kdo už bydlí u hráče, stojí uvnitř nebo nežije, ten klepat nepřijde a nezdrží toho, kdo je na řadě po něm
  const doma = new Set([...S.parta, ...Object.values(S.cities).flatMap(m => m.crew || [])].map(q => q.id).concat(tu)),
    u = L().find(x => x.hot && x.kdo && S.lide[x.kdo] && !S.lide[x.kdo].mrtvy && !doma.has(x.kdo) && (x.k === 'domu' || x.mesto === S.city));
  return u ? { u, c: S.lide[u.kdo!] } : null;
};
/** Čím se člověk odvděčí: něco ze svého oboru, a podle povahy víc nebo míň. */
export function odmena(G: Hra, c: Clovek, v = 1): { t: string; got: St[] } {
  const got: St[] = [],
    st = sklon(c.rysy, 'dar'),
    d = (Object.entries(c.dov).sort((a, b) => b[1]! - a[1]!)[0]?.[0] || 'mec') as Dov,
    dle: Record<Dov, string[]> = {
      tez: ['vesta', 'krumpac', 'kladivo', 'obusek', 'helma'],
      str: ['pistole', 'naboje9', 'naboje12', 'dalekohled', 'revolver'],
      tic: ['kukla', 'sala', 'rukavice', 'nuz'],
      zam: ['paklice', 'klice', 'klice', 'baterka'],
      mec: ['naradi', 'civka', 'lozisko', 'soucastky', 'kabel'],
      che: ['kyselina', 'kourovka', 'svetlice', 'ledek'],
      var: ['kava', 'kaviar', 'med', 'salo', 'tusonka'],
      lec: ['penicilin', 'lekarnicka', 'morfium', 'dlaha'],
      riz: ['kanystr', 'pneu', 'aku', 'mapa'],
      obc: ['dolary', 'hodinky', 'dziny', 'vonavka'],
      rec: ['harmonika', 'kazeta', 'kniha', 'vino'],
      vel: ['odznak', 'propustka', 'vysilacka', 'medaile']
    },
    i = R.pick(dle[d].filter(x => ITEMS[x])),
    n = ITEMS[i].slot ? 1 : Math.max(1, Math.round((ITEMS[i].val < 10 ? 4 : ITEMS[i].val < 20 ? 2 : 1) * v));
  if (!maRys(c, 'zoufaly') || R.ch(0.4)) got.push(mk(i, n, 60, st > 15 ? 2 : 1));
  if (st > 20 && R.ch(0.6)) got.push(mk(R.pick(['chleb', 'med', 'caj', 'cokolada']), R.int(1, 2)));
  got.forEach(s => add(S.inv, s));
  G.xp(Math.round((40 + G.c.danger * 8) * v));
  povest('m', Math.round(5 * v));
  if (maRys(c, 'chytry') || c.vek > 60) {
    cvic(d, 30 * v);
    return { t: `Naučil${c.f ? 'a' : ''} tě trik: ${DOVCS[d].toLowerCase()}.`, got };
  }
  return { t: got.length ? 'Vem si to. Nic lepšího nemám.' : 'Nemám nic. Jen ruce. Kdybys je potřeboval' + (S.zena ? 'a' : '') + '…', got };
}
/** Splní přání, které jde vyřídit hned na místě. `kus` = ten, který hráč vybral sám. Když věc nejde dát z ruky, vrátí null a nestane se nic. */
export function splnPrani(G: Hra, c: Clovek, kus?: St): { t: string; got: St[] } | null {
  const k = c.prani!;
  if (
    (k === 'vec' || k === 'lek') &&
    !(kus ? !jeZam(kus) && !svoje(kus) && take(S.inv, kus) : zRuky([S.inv], c.pn!) && zaplat([S.inv], [[c.pn!, 1]], true))
  )
    return null;
  c.vz = clamp(c.vz + 10, -100, 100);
  pamatuj(c, 'splnil');
  if (k === 'lek') vylec(c);
  c.prani = c.pn = undefined;
  stat('prosby');
  zapis('heart', c.name + ': splněné přání');
  return odmena(G, c, k === 'lek' ? 1.4 : 1);
}
export function hotovyUkol(u: Ukol) {
  S.ukoly = L().filter(x => x !== u);
  const c = u.kdo ? S.lide[u.kdo] : null;
  if (c) {
    pamatuj(c, 'splnil');
    c.prani = c.pn = undefined;
    stat('prosby');
  }
}
export { praniJak, has, it, RYS };
