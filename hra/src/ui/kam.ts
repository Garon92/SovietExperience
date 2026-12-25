// Tlačítko u úkolu: dovede hráče na místo, nebo otevře okno, kde se úkol plní.
import type { Ui } from './ui';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { lezi } from '../data/odkud';
import { STAVBY } from '../data/vyroba';
import type { Stavba as K } from '../data/vyroba';
import { S, add, it, type Mach } from '../core/state';
import { audio } from '../audio/audio';
import { SCRAP, SPOTREBICE } from '../data/rules';
import { fk, hk } from '../game/game';
import type { Box, Door } from '../world/level';
import { umiStavet } from '../game/yard';
import { az, dojdi, dojdiK, domuPak, keDverim, napadni, zvenku } from '../game/misto';
import { domovMesto, maDomov } from '../game/svet';
import { bytyPatra, obytny } from '../world/domy';
import { nejblizVenku } from '../game/venku';
import { RECEPTY } from '../data/kraft';
import { brani, nutne, znaPlan } from '../game/dilna';
import { kdeStoji } from '../game/stanice';
import { mocOkno } from './moc';
import { stavStroje, takt } from './stroj';
import { vyzkumOkno } from './tovarna';
import { prehledOkno } from './prehled';
export interface Kam {
  ic: string;
  cs: string;
  /** co se stane po kliknutí */ t: string;
  /** totéž na jeden řádek zápisníku */ k?: string;
  f(): void;
}
/** Co se staví na dvoře: stroj, který úkol chce. */
const STROJ: Record<string, K> = {
  pas: 'pas',
  srot: 'pas',
  pec: 'pec',
  ocel: 'pec',
  proud: 'kotel',
  kulomet: 'kulomet',
  najezd: 'kulomet',
  kreslirna: 'kreslirna',
  cervene: 'kreslirna',
  ustav: 'ustav',
  zarovky: 'elektro',
  hotove: 'montaz',
  zelene: 'kreslirna',
  modre: 'kreslirna',
  zlate: 'kreslirna',
  voziky: 'vozovna'
};
/** Co má ten stroj kvůli úkolu vyrábět; prázdné = stačí, že jede. */
const VYROBEK: Record<string, string[]> = {
  ocel: ['ocel'],
  proud: [],
  kulomet: [],
  najezd: [],
  cervene: ['v_cerv'],
  zelene: ['v_zel'],
  modre: ['v_modr'],
  zlate: ['v_zlat'],
  zarovky: ['zarovka'],
  hotove: ['radio', 'televizor', 'motor']
};
/** Stroj, který úkol potřebuje, už na dvoře stojí: který to je a na čem to vázne. */
export function strojUkolu(ui: Ui, id: string): { m: Mach; cs: string; ok: boolean } | null {
  const Y = ui.G.yard,
    V = VYROBEK[id],
    L = V && Y ? Y.y.m.filter(m => m.k === STROJ[id] && Y.rt.get(m)) : [];
  if (!L.length) return null;
  const dela = (m: Mach) => !V.length || V.includes(Y!.rec(m)?.out || ''),
    jede = (m: Mach) => Y!.rt.get(m)!.st === 'jede',
    m = L.find(m => dela(m) && jede(m)) || L.find(dela) || L[0],
    s = stavStroje(ui, m),
    jm = STAVBY[m.k]!.cs;
  return dela(m)
    ? { m, cs: `${jm}: ${s[0][0].toLowerCase()}${s[0].slice(1)}`, ok: s[1] === 'ok' }
    : { m, cs: `${jm}: přepni výrobu na ${ITEMS[V[0]].cs.toLowerCase()}`, ok: false };
}
/** Co se staví doma: vybavení bytu, které úkol chce. */
const BYT: Record<string, string> = { kamna: 'kamna', dilna: 'ponk', radio: 'vysilacka' },
  VYZKUM = ['vyzkum', 'stupen', 'hala', 'moduly', 'bezkonce'],
  PLAN = ['domovnik', 'domy'],
  ZEME = ['cesta', 'mesto', 'osada', 'pan'],
  MOC: Record<string, 'mesto' | 'svaz' | 'stavby' | 'frakce'> = {
    svetlo: 'mesto',
    problem: 'mesto',
    frakce: 'frakce',
    mesta3: 'svaz',
    kraj: 'svaz',
    kraje5: 'svaz',
    petiletka: 'svaz',
    svaz: 'svaz',
    stavba5: 'stavby',
    raketa: 'stavby',
    druzice5: 'stavby'
  };
/** Na vlastním dvoře nebo ve vlastním domě: odtud jde stavět hned. */
function naSvem(ui: Ui) {
  const G = ui.G,
    F = G.floor,
    b = G.c.base;
  return F ? G.house(F.b.id, F.sec).mine || (F.b.id === b.b && F.sec === b.sec) : G.naDvore();
}
/** Domů na dvůr a tam `pak`; kdo už tam je, začne hned. */
function naDvur(ui: Ui, pak: () => void) {
  const G = ui.G,
    b = G.c.base,
    en = G.city.entries.find(e => e.b === b.b && e.sec === b.sec);
  if (naSvem(ui)) pak();
  else if (en) dojdiK(G, en.out, pak);
}
/** Kliknutí na „Dnes v noci“: stavět obranu. */
export const kObrane = (ui: Ui) => naDvur(ui, () => ui.yard(null, 'obrana'));
/** Nejbližší místo daného druhu na ulici. */
function nejbliz<T extends { x: number; z: number }>(ui: Ui, L: T[]): T | undefined {
  const G = ui.G,
    F = G.floor,
    b = F && G.city.entries.find(e => e.b === F.b.id && e.sec === F.sec)?.out,
    [x, z] = b || [G.me.x, G.me.z];
  return [...L].sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
}
/** Stojí hráč venku u toho vchodu? Pak už se nejde ke dveřím, ale dovnitř. */
const uVchodu = (G: Ui['G'], en: { out: [number, number] }) => !G.floor && Math.abs(G.me.x - en.out[0]) + Math.abs(G.me.z - en.out[1]) < 2;
/** Vchody, kde už dnes není co otevřít ani prohledat: další krok vede jinam, ne zase tam. */
const PROSLE = new Map<string, number>(),
  prosly = (b: number, s: number) => PROSLE.get(S.city + ':' + hk(b, s)) === Math.floor(S.t / 1440);
/** Dostane se k té věci hráč, aniž by musel vyrážet dveře? */
const dosahne = (G: Ui['G'], b: Box) => !!G.lvl.path([G.me.x, G.me.z], G.boxTiles(b), { near: true, shut: true });
/** Co si doma nikdo sám nerozebere: na čem se spí a čím se svítí. */
const DOMA_NECHAT = new Set(['postel', 'pohovka', 'lampa']);
/** Do té schránky už se koukal a něco v ní nechal: sebere to a rovnou ji rozebere. */
const nedobrana = (G: Ui['G'], b: Box) => !!G.c.boxes[b.id]?.length;
function vzitARozebrat(ui: Ui, b: Box) {
  const G = ui.G;
  G.act(G.boxTiles(b), true, () => {
    for (const s of G.c.boxes[b.id]!.splice(0)) {
      add(S.inv, s);
      ui.toast(`+${s.n} ${it(s).cs}`, 'bag', 1);
    }
    audio.sfx('loot');
    ui.hud();
    G.vybrano(b);
    G.checkGoals();
    void G.takeApart(b);
  });
}
/** Na tomhle patře: k nábytku, ze kterého ta věc bude. Jen doma a v otevřených bytech, kde nikdo není. */
function kNabytku(ui: Ui, i: string): Kam | null {
  const G = ui.G,
    F = G.floor;
  if (!F) return null;
  const otevrene = new Set(G.lvl.doors.filter(d => d.kind === 'byt' && d.open).map(d => d.flat)),
    kus = (b: Box, plny: boolean) => ({ b, plny, d: Math.hypot(b.x + b.w / 2 - G.me.px, b.z + b.d / 2 - G.me.pz) - (b.w + b.d - 2) * 0.25 }),
    q = [...G.lvl.boxes.map(b => kus(b, !G.empty(b))), ...F.nabytek().map(b => kus(b, false))]
      .filter(({ b }) => {
        const k = b.kind as string,
          byt = F.rooms[b.room!]?.flat;
        if (!SCRAP[k]?.some(n => n[0] === i) || !G.scrap(b)) return false;
        // doma jen staré spotřebiče a co není skříň: do skříní se ukládá
        if (G.isStore(b)) return SPOTREBICE.has(k) || (!DOMA_NECHAT.has(k) && !G.lvl.boxes.includes(b));
        return (!byt || otevrene.has(byt)) && !G.units.some(u => u.npc && u.st !== 'mrtvy' && F.room(u.x, u.z)?.flat === byt);
      })
      .sort((a, b) => +a.plny - +b.plny || a.d - b.d)
      .find(q => dosahne(G, q.b));
  if (!q) return null;
  const { b, plny } = q,
    zbylo = nedobrana(G, b),
    ruce = !plny && q.d < 2.2,
    zisk = `Získáš: ${ITEMS[i].cs.toLowerCase()}.`;
  return {
    ic: plny ? 'search' : 'hammer',
    cs: ruce ? 'Rozebrat' : 'Dojít',
    t: `${b.cs}: ${ruce ? 'rozebereš' : zbylo ? 'vezmeš, co zbylo uvnitř, a rozebereš' : plny ? 'napřed prohledat, potom rozebrat' : 'dojdeš tam a půjde rozebrat'}. ${zisk}`,
    k: `${b.cs}: rozebrat`,
    f: () => {
      ui.close();
      if (zbylo) vzitARozebrat(ui, b);
      else if (plny) void G.search(b);
      else if (ruce) void G.takeApart(b);
      else G.act(G.boxTiles(b), true, () => {});
    }
  };
}
/** Co se neprohledává jen tak mimochodem: na trezor a hrob se jde schválně. */
const SCHVALNE = new Set(['trezor', 'hrob', 'sarkofag', 'trafo', 'zbrane']);
/** K nejbližší neprohledané skříni, popelnici nebo vraku, kde ta věc bývá. Jistota to není. */
function kSkrini(ui: Ui, i: string): Kam | null {
  const G = ui.G,
    F = G.floor,
    L = lezi(i),
    kde = new Map(L.filter(x => !SCHVALNE.has(x[0]) && x[1] > L[0][1] * 0.25)),
    ma = (b: Box) => kde.has(b.tbl) && !G.opened(b),
    dal = (b: Box, x: number, z: number) => Math.hypot(b.x + b.w / 2 - x, b.z + b.d / 2 - z);
  if (F) {
    const otevrene = new Set(G.lvl.doors.filter(d => d.kind === 'byt' && d.open).map(d => d.flat)),
      b = G.lvl.boxes
        .filter(b => {
          const byt = F.rooms[b.room!]?.flat;
          return (
            ma(b) && (G.isStore(b) || otevrene.has(byt)) && !G.units.some(u => u.npc && !u.crew && u.st !== 'mrtvy' && F.room(u.x, u.z)?.flat === byt)
          );
        })
        .sort((a, b) => dal(a, G.me.px, G.me.pz) - dal(b, G.me.px, G.me.pz))
        .find(b => dosahne(G, b));
    if (b)
      return {
        ic: 'search',
        cs: 'Dojít',
        t: `${b.cs} na tomhle patře. Možná tam bude: ${ITEMS[i].cs.toLowerCase()}.`,
        k: `${b.cs}: možná tam bude`,
        f: () => {
          ui.close();
          void G.search(b);
        }
      };
  }
  const [x, z] = F ? G.city.entries.find(e => e.b === F.b.id && e.sec === F.sec)?.out || [0, 0] : [G.me.px, G.me.pz],
    b = G.city.lvl.boxes.filter(b => ma(b) && dal(b, x, z) < 70).sort((a, b) => dal(a, x, z) - dal(b, x, z))[0];
  if (!b) return null;
  const kroku = mn(Math.round(dal(b, x, z)), 'krok', 'kroky', 'kroků');
  return {
    ic: 'search',
    cs: 'Dojít',
    t: `${b.cs}, ${kroku} odsud. Možná tam bude: ${ITEMS[i].cs.toLowerCase()}.`,
    k: `${b.cs}, ${kroku}: možná`,
    f: () => {
      ui.close();
      zvenku(G, () => void G.search(b));
    }
  };
}
/** Kde ta věc jistě je: nábytek na patře, jinak nejbližší halda, suť nebo strom venku. */
function kJiste(ui: Ui, i: string): Kam | null {
  const G = ui.G,
    n = nejblizVenku(G, i),
    kroku = n ? mn(n.kroku, 'krok', 'kroky', 'kroků') : '';
  return (
    kNabytku(ui, i) ||
    (n && {
      ic: n.ic,
      cs: 'Dojít',
      t: `${n.cs}, ${kroku} odsud. Získáš: ${ITEMS[i].cs.toLowerCase()}.`,
      k: `${n.cs}, ${kroku}`,
      f: () => {
        ui.close();
        zvenku(G, n.jdi);
      }
    })
  );
}
/** Co se v bytech povaluje ve skříních. */
const V_BYTE = new Set(['kuchyn', 'lednice', 'obyvak', 'satnik', 'botnik', 'postel', 'knihy', 'koupelna', 'lekar', 'dilna', 'kufr', 'krabice']);
/** Když poblíž nic není: do cizích bytů. Tam se skoro všechno do domácnosti najde nebo rozebere. */
function kCizim(ui: Ui, i: string): Kam | null {
  const nabytek = Object.values(SCRAP).some(L => L.some(n => n[0] === i)),
    k =
      nabytek ||
      lezi(i)
        .slice(0, 3)
        .some(x => V_BYTE.has(x[0]))
        ? kamUkol(ui, 'vchod')
        : null;
  // všechny vchody okolo už prošel: místo plánu města řekne zápisník, kde se to shání
  return (
    k &&
    k.ic !== 'map' && {
      ...k,
      t: `${k.t} ${nabytek ? 'Z nábytku tam získáš' : 'Ve skříních tam bývá'}: ${ITEMS[i].cs.toLowerCase()}.`,
      k: 'cizí byty'
    }
  );
}
/** Co si hráč vyrobí sám a má na to všechno: dílna rovnou s tím receptem. `nech` se na to nespotřebuje, chce to stejný úkol. */
function kDilne(ui: Ui, i: string, nech: string[]): Kam | null {
  const G = ui.G,
    b = G.c.base,
    L = RECEPTY.filter(r => r.out === i && !nutne(r).some(([x]) => nech.includes(x))),
    r = L.find(r => !brani(G, r)),
    // doma na to stojí stanice i leží suroviny
    d =
      !r && !G.isHome() && maDomov(G.c)
        ? L.find(r => znaPlan(r) && kdeStoji(G.c, r.st) === fk(b.b, b.sec, b.floor, b.flat) && G.can(nutne(r)))
        : null,
    q = r || d;
  if (!q) return null;
  const okno = () => ui.dilna('vyrob', undefined, undefined, q.id),
    z = nutne(q)
      .map(([x]) => ITEMS[x].cs.toLowerCase())
      .join(', ');
  return {
    ic: 'hammer',
    cs: r ? 'Vyrobit' : 'Dojít',
    t: `${r ? 'Otevře dílnu' : 'Dojdeš domů do dílny'}. Vyrobíš: ${ITEMS[i].cs.toLowerCase()} (${z}).`,
    k: r ? 'vyrobit v dílně' : 'vyrobit doma v dílně',
    f: () => {
      ui.close();
      if (r) okno();
      else domuPak(G, okno);
    }
  };
}
/** Vlastní stroj, který tu věc zrovna dělá: ukáže se, na čem to vázne. */
function kStroji(ui: Ui, i: string): Kam | null {
  const Y = ui.G.yard;
  if (!Y || !maDomov(ui.G.c)) return null;
  const L = Y.y.m.filter(m => Y.rt.get(m) && Y.rec(m)?.out === i),
    m = L.find(m => Y.rt.get(m)!.st === 'jede') || L[0];
  if (!m) return null;
  const [stav, jak] = stavStroje(ui, m),
    n = takt(ui, m).n,
    jm = STAVBY[m.k]!.cs;
  return {
    ic: 'gears',
    cs: 'Ukázat',
    t: `${jm} na dvoře vyrábí: ${ITEMS[i].cs.toLowerCase()}. ${jak === 'ok' ? `${(n < 10 ? n.toFixed(1) : n.toFixed(0)).replace('.', ',')} za min` : stav}.`,
    k: `${jm} na dvoře`,
    f: () => {
      ui.close();
      naDvur(ui, () => ui.st.ukaz({ x: m.x, z: m.z, m }));
    }
  };
}
/** Pro věc do okolí: co jde hned vyrobit, kde jistě je, co dělá vlastní stroj, kde bývá, a nakonec do cizích bytů. */
export function kProVec(ui: Ui, L: string[], nech: string[] = []): Kam | null {
  for (const kudy of [kDilne, kJiste, kStroji, kSkrini, kCizim])
    for (const i of L) {
      const k = kudy(ui, i, nech);
      if (k) return k;
    }
  return null;
}
/** Kam vede úkol; null = není kam kliknout, plní se tím, že hráč hraje. */
export function kamUkol(ui: Ui, id: string): Kam | null {
  const G = ui.G;
  // pás už je celý a čeká na rypadlo: vede se k němu
  if (id === 'pas' && G.pasCeka() && !S.goals.rypadlo) return kamUkol(ui, 'rypadlo');
  const okno = (ic: string, cs: string, t: string, f: () => void): Kam => ({ ic, cs, t, f }),
    pesky = (ic: string, t: string, f: () => void): Kam => ({
      ic,
      cs: 'Dojít',
      t,
      f: () => {
        ui.close();
        f();
      }
    }),
    // bez materiálu se stavět nedá: nejdřív pro něj. Co neleží poblíž, u toho aspoň kde to sehnat
    chybi = G.chybiNa(id).map(q => q[0]),
    sehnat = chybi.length
      ? kProVec(
          ui,
          chybi,
          G.naUkol(id).map(q => q[0])
        ) || okno('search', 'Kde sehnat', `Ukáže, kde sehnat: ${ITEMS[chybi[0]].cs.toLowerCase()}.`, () => ui.zapisnik('veci', chybi[0]))
      : null,
    k = STROJ[id];
  if (id === 'pas' && G.pasCeka()) {
    // opravené rypadlo jede a pás je celý: ukáže se, kudy to teče
    const m = G.yard?.y.m.find(m => m.k === 'rypadlo');
    return m ? pesky('pas', 'Ukáže rypadlo a pás.', () => naDvur(ui, () => ui.st.ukaz({ x: m.x, z: m.z, m }))) : null;
  }
  if (k) {
    if (!maDomov(G.c)) return domovMesto() ? okno('map', 'Mapa', 'Ukáže cestu domů.', () => ui.map('zeme', domovMesto())) : null;
    if (!umiStavet(k)) return okno('vyzkum', 'Výzkum', 'Nejdřív se to musí vyzkoumat.', () => vyzkumOkno(ui, STAVBY[k]!.v));
    if (sehnat) return sehnat;
    // stroj už stojí a na něčem vázne: ukáže se on, další se do ruky nedává
    const uz = strojUkolu(ui, id);
    if (uz && id === 'proud' && uz.ok)
      return pesky('bolt', 'Kotel jede. Sloup do ruky, spojí ho se strojem.', () => naDvur(ui, () => ui.yard('sloup')));
    if (uz && !(id === 'najezd' && uz.ok))
      return pesky('search', uz.cs + '. Ukáže, kde stojí.', () => naDvur(ui, () => ui.st.ukaz({ x: uz.m.x, z: uz.m.z, m: uz.m })));
    if (!naSvem(ui)) return pesky('home', 'Dojdeš na svůj dvůr a začneš stavět.', () => naDvur(ui, () => ui.yard(k)));
    return okno('hammer', 'Stavět', STAVBY[k]!.cs + ' do ruky.', () => ui.yard(k));
  }
  if (id === 'rypadlo') {
    const Y = G.yard,
      m = Y?.y.m.find(m => m.k === 'rypadlo');
    if (!Y || !m) return null;
    if (m.hp <= 0 && G.count('soucastky') < 2) {
      const k = keSporaku(ui);
      if (k) return k;
    }
    return pesky('oprava', 'Dojdeš k rypadlu na dvoře.', () =>
      zvenku(G, () =>
        G.act(
          Y.cells(m),
          true,
          () => {
            const [x, z] = Y.mid(m);
            G.me.face(x - 0.5, z - 0.5);
            ui.st.machine(m);
          },
          true
        )
      )
    );
  }
  if (id === 'krabice') {
    if (!maDomov(G.c)) return null;
    if (!G.isHome()) return pesky('home', 'Dojdeš až k sobě domů.', () => domuPak(G, () => {}));
    const dal = (b: Box) => Math.hypot(b.x - G.me.x, b.z - G.me.z),
      b = G.lvl.boxes.filter(b => G.isStore(b) && !G.c.boxes[b.id]).sort((a, b) => dal(a) - dal(b))[0];
    return b ? pesky('search', 'Dojdeš k nejbližší skříni a podíváš se dovnitř.', () => void G.search(b)) : null;
  }
  if (id === 'okno' || /^o\d/.test(id)) return sehnat || volnyByt(ui);
  if (VYZKUM.includes(id)) return okno('vyzkum', 'Výzkum', 'Otevře výzkum.', () => vyzkumOkno(ui));
  if (BYT[id]) {
    if (!maDomov(G.c)) return domovMesto() ? okno('map', 'Mapa', 'Ukáže cestu domů.', () => ui.map('zeme', domovMesto())) : null;
    if (sehnat) return sehnat;
    // stavět jde jen doma: kdo má všechno u sebe, toho tam tlačítko rovnou dovede
    const k = G.cenaStanice(BYT[id]);
    if (!G.isHome() && k && G.can(k)) return pesky('home', 'Všechno máš. Dojdeš domů a otevře se stavba.', () => domuPak(G, () => ui.base()));
    return okno('home', 'Domov', 'Otevře domov.', () => ui.base());
  }
  if (id === 'vchod') {
    const F = ui.G.floor;
    if (F && !naSvem(ui)) return cizByt(ui);
    // nejbližší vchod, který není hráčův; dovnitř už vejde sám
    const e = nejbliz(
      ui,
      G.city.entries
        .filter(e => !(e.b === G.c.base.b && e.sec === G.c.base.sec) && !G.c.houses[hk(e.b, e.sec)]?.mine && !prosly(e.b, e.sec))
        .map(e => ({ e, x: e.out[0], z: e.out[1] }))
    );
    if (e)
      return uVchodu(G, e.e)
        ? pesky('door', 'Vejdeš dovnitř.', () => ui.vejdi(e.e))
        : pesky('door', 'Dojdeš k nejbližšímu cizímu vchodu.', () => keDverim(G, e.e));
  }
  if (PLAN.includes(id) || id === 'vchod') return okno('map', 'Plán', 'Plán města: na dům se dá kliknout.', () => ui.map('mesto'));
  if (ZEME.includes(id)) return okno('map', 'Mapa', 'Mapa země: na město se dá kliknout.', () => ui.map('zeme'));
  if (id === 'norma') return okno('prapor', 'Norma', 'Plán závodu.', () => prehledOkno(ui, 'norma'));
  if (MOC[id]) return okno('bulb', 'Moc', 'Otevře okno Moc.', () => mocOkno(ui, MOC[id]));
  if (id === 'prodej' && G.city.spots.some(s => s.t === 'trh')) return pesky('scales', 'Dojdeš na tržiště.', () => dojdi(G, 'trh'));
  if (id === 'trafo') {
    const s = nejbliz(
      ui,
      G.city.spots.filter(s => /^trafo\d/.test(s.t) && (s as any).tx !== 'Bzučí.')
    );
    return s ? pesky('bolt', 'Dojdeš k trafostanici.', () => dojdi(G, s.t)) : null;
  }
  if (id === 'sud' || id === 'clovek') {
    // k sudu, u kterého zrovna někdo stojí; když nikde nikdo, tak k nejbližšímu člověku venku
    const sudy = G.city.spots.filter(s => s.t === 'barel'),
      lide = G.street.filter(u => u.side === 'npc' && u.npc && !u.crew && u.st !== 'mrtvy' && u.cin !== 'spi'),
      u = nejbliz(
        ui,
        lide.filter(u => sudy.some(s => Math.hypot(s.x - u.x, s.z - u.z) < 6))
      ),
      kdo = u || nejbliz(ui, lide);
    if (kdo)
      return pesky('talk', u ? 'Dojdeš k sudu a oslovíš toho, kdo se tam hřeje.' : 'Dojdeš za nejbližším člověkem venku a oslovíš ho.', () =>
        zvenku(G, () => G.talk(kdo, true))
      );
    const s = nejbliz(ui, sudy);
    return s ? pesky('fire', 'Dojdeš k sudu, kde se lidi hřejí.', () => dojdiK(G, [s.x, s.z])) : null;
  }
  return null;
}
/** Součástky do začátku jsou ve starém sporáku nebo ledničce doma. */
function keSporaku(ui: Ui): Kam | null {
  const G = ui.G,
    B = G.c.base,
    F = G.floor;
  if (!maDomov(G.c)) return null;
  if (!F || F.b.id !== B.b || F.sec !== B.sec || F.f !== B.floor)
    return {
      ic: 'home',
      cs: 'Dojít',
      t: 'Součástky jsou u tebe doma. Dojdeš až tam.',
      f: () => {
        ui.close();
        domuPak(G, () => {});
      }
    };
  const b = G.lvl.boxes.find(b => SCRAP[b.kind as string]?.some(n => n[0] === 'soucastky') && G.isStore(b) && G.scrap(b));
  if (!b) return null;
  const prazdny = G.empty(b),
    zbylo = nedobrana(G, b);
  return {
    ic: prazdny ? 'hammer' : 'search',
    cs: prazdny ? 'Rozebrat' : 'Dojít',
    t: `${b.cs} u tebe v bytě: ${prazdny ? 'budou z toho součástky.' : zbylo ? 'vezmeš, co zbylo uvnitř, a rozebereš.' : 'napřed prohledat, potom rozebrat.'}`,
    f: () => {
      ui.close();
      if (zbylo) vzitARozebrat(ui, b);
      else void (prazdny ? G.takeApart(b) : G.search(b));
    }
  };
}
/** Zazděné byty, o kterých hráč ví: podruhé k nim úkol nevede. */
const ZED = new Set<string>();
interface Volny {
  b: number;
  sec: number;
  f: number;
  n: number;
  /** 0 = prázdný, 1 = havěť, 2 = někdo tam je a sám nepůjde */ r: number;
}
/** Byty, které jde rozsvítit, od nejsnazšího: u sebe na patře a hned vedle něj, a v ovládnutých vchodech. */
function volneByty(G: Ui['G']): Volny[] {
  const c = G.c,
    B0 = c.base,
    F = G.floor,
    V: [number, number, number[]][] = [[B0.b, B0.sec, [B0.floor, B0.floor - 1, B0.floor + 1]]],
    L: Volny[] = [];
  if (F) for (const q of F.flats) q.brick ? ZED.add(fk(F.b.id, F.sec, F.f, q.n)) : ZED.delete(fk(F.b.id, F.sec, F.f, q.n));
  for (const k in c.houses) {
    const [b, sec] = k.split('/').map(Number),
      B = G.city.blds[b];
    if (c.houses[k].mine && B && obytny(B)) V.push([b, sec, Array.from({ length: B.top?.[sec] ?? B.floors }, (_, f) => f)]);
  }
  const videl = new Set<string>();
  for (const [b, sec, P] of V) {
    const B = G.city.blds[b];
    for (const f of P) {
      if (f < 0 || f >= (B.top?.[sec] ?? B.floors)) continue;
      for (const n of bytyPatra(B, sec, f)) {
        const k = fk(b, sec, f, n);
        if (videl.has(k) || c.own.includes(k) || ZED.has(k)) continue;
        videl.add(k);
        const o = c.dead[k] ? 'nic' : G.occ(b, sec, f, n);
        if (o !== 'lide' && o !== 'domovnik') L.push({ b, sec, f, n, r: o === 'nic' ? 0 : o === 'krysy' || o === 'psi' ? 1 : 2 });
      }
    }
  }
  // napřed prázdné, pak co nejblíž k domovu
  const dal = (q: Volny) => (q.b === B0.b && q.sec === B0.sec ? 0 : 50) + Math.abs(q.f - B0.floor);
  return L.sort((x, y) => x.r - y.r || dal(x) - dal(y));
}
/** Kdo v bytě vadí, aby se dal rozsvítit, a cesta k nejbližšímu z nich. */
export function kdoVadi(G: Ui['G'], byt: number): { cs: string; jdi: () => void } | null {
  const F = G.floor,
    L = G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy' && F?.room(u.x, u.z)?.flat === byt).sort((a, b) => a.dist(G.me) - b.dist(G.me)),
    N = new Map<string, number>();
  for (const u of L) N.set(u.name || u.foe!.cs, (N.get(u.name || u.foe!.cs) || 0) + 1);
  return L.length ? { cs: 'Obsazeno: ' + [...N].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', '), jdi: () => napadni(G, L[0]) } : null;
}
/** K bytu, který jde rozsvítit. Zazděný se pozná až na místě, pak se jde k dalšímu. */
export function volnyByt(ui: Ui): Kam | null {
  const G = ui.G;
  if (!maDomov(G.c)) return null;
  // stojí v bytě, kde ještě někdo straší: napřed s ním skoncovat
  const F0 = G.floor,
    zde = F0?.room(G.me.x, G.me.z)?.flat,
    jde = zde ? G.canSettle(F0!.b.id, F0!.sec, F0!.f, zde) : '',
    vadi = jde === 'Někdo tu je' ? kdoVadi(G, zde!) : null;
  if (jde === 'ok')
    return {
      ic: 'bulb',
      cs: 'Rozsvítit',
      t: 'Byt, ve kterém stojíš, je volný. Můžeš v něm rozsvítit.',
      f: () => {
        ui.close();
        ui.settle(zde!);
      }
    };
  if (vadi)
    return {
      ic: 'swords',
      cs: 'Dojít',
      t: `${vadi.cs}. Dokud tu někdo je, byt nerozsvítíš. Jdeš na něj.`,
      f: () => {
        ui.close();
        vadi.jdi();
      }
    };
  const L = volneByty(G);
  if (!L.length)
    return { ic: 'map', cs: 'Plán', t: 'Vedle tebe už volný byt není. Další okna rozsvítíš v domě, který ovládneš.', f: () => ui.map('mesto') };
  const vynech = new Set<string>(),
    klic = (q: Volny) => fk(q.b, q.sec, q.f, q.n),
    kBytu = (q: Volny): void => {
      const d = G.lvl.doors.find(d => d.kind === 'byt' && d.flat === q.n);
      if (!d || G.floor!.flat(q.n)?.brick) return (vynech.add(klic(q)), jdi());
      if (!d.open) return G.atDoor(d);
      // dveře dokořán: rovnou dovnitř, kde se svítí
      const r = G.floor!.rooms.filter(r => r.flat === q.n).sort((a, b) => b.cells.length - a.cells.length)[0];
      G.act(r.cells, false, () => {});
    },
    jdi = (): void => {
      const q = volneByty(G).find(q => !vynech.has(klic(q))),
        F = G.floor,
        en = q && G.city.entries.find(e => e.b === q.b && e.sec === q.sec);
      if (!q || !en) return ui.toast('Poblíž není volný byt', 'door', -1);
      const nahoru = () => G.naPatro(q.f, false, () => kBytu(q));
      if (F && F.b.id === q.b && F.sec === q.sec) return nahoru();
      zvenku(G, () =>
        G.act(
          en.out,
          false,
          () => {
            G.enter(en);
            az(G, () => !!G.floor, nahoru);
          },
          true
        )
      );
    };
  return {
    ic: 'door',
    cs: 'Dojít',
    t: [
      'Dojdeš k volnému bytu u sebe v domě.',
      'V nejbližším volném bytě je havěť. Dojdeš ke dveřím.',
      'Prázdný byt tu není. V tomhle někdo je a sám odtud nepůjde.'
    ][L[0].r],
    f: () => {
      ui.close();
      jdi();
    }
  };
}
/** V cizím domě: k neprohledané skříni v otevřeném bytě, jinak ke dveřím dalšího bytu, nakonec o patro výš. */
function cizByt(ui: Ui): Kam {
  const G = ui.G,
    F = G.floor!,
    blizko = (a: { x: number; z: number }, b: { x: number; z: number }) =>
      Math.hypot(a.x - G.me.x, a.z - G.me.z) - Math.hypot(b.x - G.me.x, b.z - G.me.z),
    byt = (d: Door) => d.kind === 'byt' && !!d.flat && !G.c.own.includes(fk(F.b.id, F.sec, F.f, d.flat)),
    otevrene = new Set(G.lvl.doors.filter(d => byt(d) && d.open).map(d => d.flat)),
    skrin = G.lvl.boxes
      .filter(b => b.room != null && otevrene.has(F.rooms[b.room].flat) && !SCHVALNE.has(b.tbl) && !G.c.boxes[b.id])
      .sort(blizko)
      .find(b => dosahne(G, b)),
    // odemčený byt má přednost, a kde před chvílí neotevřeli, tam se hned znovu nechodí
    rung = G.house(F.b.id, F.sec).rung,
    rada = (d: Door) => (!d.lock ? 0 : S.t - (rung?.[d.id] ?? -99) < 45 ? 2 : 1),
    dvere = G.lvl.doors.filter(d => byt(d) && !d.open && !d.brick).sort((a, b) => rada(a) - rada(b) || blizko(a, b))[0],
    r = dvere ? rada(dvere) : 2,
    // kino nebo hala mají v pohledu dvě patra, ale schody nahoru ne
    vys = !!F.up && F.f + 1 < (F.b.top?.[F.sec] ?? F.b.floors),
    K = (t: string, k: () => void): Kam => ({
      ic: 'door',
      cs: 'Dojít',
      t,
      f: () => {
        ui.close();
        k();
      }
    });
  if (skrin) return K('Dojdeš k nejbližší skříni v otevřeném bytě.', () => void G.search(skrin));
  if (dvere && !(vys && r === 2))
    return K(
      ['Dojdeš k bytu, který je odemčený.', 'Dojdeš ke dveřím nejbližšího bytu.', 'Nikdo neotvírá. Dojdeš ke dveřím, které zbývá vykopnout.'][r],
      () => G.atDoor(dvere)
    );
  if (!vys) PROSLE.set(S.city + ':' + hk(F.b.id, F.sec), Math.floor(S.t / 1440));
  return vys
    ? K(dvere ? 'Tady neotvírají. Vyjdeš o patro výš.' : 'Tady už není kam. Vyjdeš o patro výš.', () => G.naPatro(F.f + 1, false, () => {}))
    : K('Tady už není kam. Vyjdeš ven, zkus jiný vchod.', () => G.ven());
}
/** K bytu z adresy „dům/vchod/patro/byt“. Odjinud ke vchodu, ve vchodě až k jeho dveřím. */
export function kamByt(ui: Ui, key?: string): Kam | null {
  if (!key) return null;
  const G = ui.G,
    [b, s, f, n] = key.split('/').map(Number),
    F = G.floor,
    jdi = (t: string, k: () => void): Kam => ({
      ic: 'door',
      cs: 'Dojít',
      t,
      f: () => {
        ui.close();
        k();
      }
    });
  if (F && F.b.id === b && F.sec === s)
    return jdi('Dojdeš ke dveřím bytu.', () =>
      G.naPatro(f, false, () => {
        const d = G.lvl.doors.find(d => d.kind === 'byt' && d.flat === n);
        if (d) G.atDoor(d);
      })
    );
  const en = G.city.entries.find(e => e.b === b && e.sec === s);
  return !en ? null : uVchodu(G, en) ? jdi('Vejdeš dovnitř.', () => ui.vejdi(en)) : jdi('Dojdeš ke vchodu.', () => keDverim(G, en));
}
/** Nástěnka, kde se odevzdávají hotové lístky. */
export function kamNastenka(ui: Ui): Kam | null {
  const G = ui.G,
    p = nejbliz(
      ui,
      G.city.props.filter(p => (p.k as string) === 'nastenka' && !p.off)
    );
  return p
    ? {
        ic: 'note',
        cs: 'Dojít',
        t: 'Dojdeš k nástěnce.',
        f: () => {
          ui.close();
          dojdiK(G, [p.x, p.z], () => ui.board());
        }
      }
    : null;
}
