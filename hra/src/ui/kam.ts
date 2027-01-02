// Tlačítko u úkolu: dovede hráče na místo, nebo otevře okno, kde se úkol plní.
import { stavetDum } from './pristav';
import type { Ui } from './ui';
import { mn } from '../core/rod';
import { ITEMS, LOOT } from '../data/items';
import { lezi, sanceV, TRUHLY } from '../data/odkud';
import { STAVBY } from '../data/vyroba';
import type { Stavba as K } from '../data/vyroba';
import { S, add, it, type Job, type Mach, type Ukol } from '../core/state';
import { audio } from '../audio/audio';
import { SCRAP, SPOTREBICE } from '../data/rules';
import { fk, hk } from '../game/game';
import type { Box, Door } from '../world/level';
import { umiStavet } from '../game/yard';
import { az, dojdi, dojdiK, domuPak, keDverim, napadni, opravenaT, zvenku } from '../game/misto';
import { naUliciBy } from '../game/podzemi';
import { domov, domovMesto, maDomov, jeDomov } from '../game/svet';
import { cM, majM, vMoskve } from '../game/moskva';
import { doMetra } from '../game/moskva-metro';
import { CTVRTI_M } from '../data/moskva';
import { smerCile } from '../data/smery';
import type { Bld } from '../world/panelak';
import { bytyPatra, obytny } from '../world/domy';
import { krokyNa, krokyOdsud, nejblizVenku, type Nejbliz } from '../game/venku';
import { RECEPTY } from '../data/kraft';
import { brani, nepujdeDoma, nutne } from '../game/dilna';
import { kdeCs, kdeStoji, kusStanice, tady, zatop } from '../game/stanice';
import { dlazdiceVeci } from '../world/interior';
import { mocOkno } from './moc';
import { vchodPop } from './vchod';
import { kdeSidli } from '../game/obsazeni';
import { stavStroje, takt } from './stroj';
import { vyzkumOkno } from './tovarna';
import { KRAJOVA } from '../data/krajove';
import { soused, vezu } from '../game/dalsikraj';
import { CITIES, MESTO } from '../data/cities';
import { odVlaku } from '../data/mista';
import { kmCesty, poSouse } from '../game/doprava';
import { PLNY_BATOH, ks, naSklade, smena } from '../game/obchod';
import { zasobaJen } from '../game/jentady';
import { uOhnu } from '../world/hori';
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
  ZEME = ['cesta', 'mesto', 'osada', 'pan', 'trasa', 'trasy5', 'dalka'],
  /** úkoly, ke kterým vede cesta přes rádio */ POSLECH = ['poslech', 'hlasem', 'hlasy5', 'hlasy25', 'vysilac'],
  MOC: Record<string, 'mesto' | 'svaz' | 'stavby' | 'frakce'> = {
    svetlo: 'mesto',
    problem: 'mesto',
    frakce: 'frakce',
    mesta3: 'svaz',
    kraj: 'svaz',
    kraje5: 'svaz',
    petiletka: 'svaz',
    svaz: 'svaz',
    mest343: 'svaz',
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
/** Nejbližší místo daného druhu na ulici: tam, kam je to nejmíň kroků, ne vzdušnou čarou. `jen` = co nejde obejít, to se nenabídne. */
function nejbliz<T extends { x: number; z: number }>(ui: Ui, L: T[], jen = false): T | undefined {
  if (!L.length) return undefined;
  const [x, z] = naUliciBy(ui.G),
    na = krokyNa(ui.G),
    u = krokyOdsud(ui.G),
    V = L.map(p => {
      const k = na([p.x, p.z]);
      // ke stromu, sudu nebo nástěnce se chodí vedle
      return { p, k: k >= 0 ? k : u([[Math.floor(p.x), Math.floor(p.z)]]), d: Math.hypot(p.x - x, p.z - z) };
    }).sort((a, b) => +(a.k < 0) - +(b.k < 0) || a.k - b.k || a.d - b.d);
  return jen && V[0].k < 0 ? undefined : V[0].p;
}
/** Stojí hráč venku u toho vchodu? Pak už se nejde ke dveřím, ale dovnitř. */
const uVchodu = (G: Ui['G'], en: { out: [number, number] }) => !G.floor && Math.abs(G.me.x - en.out[0]) + Math.abs(G.me.z - en.out[1]) < 2;
/** Vchody, kde už dnes není co otevřít ani prohledat: další krok vede jinam, ne zase tam. */
const PROSLE = new Map<string, number>(),
  prosly = (b: number, s: number) => PROSLE.get(S.city + ':' + hk(b, s)) === Math.floor(S.t / 1440);
/** Bydlí se za tím vchodem, a není to jen vlastní byt? V kině ani ve skladu se žádný cizí byt nenajde. */
const ciziByt = (G: Ui['G'], e: { b: number; sec: number }) => {
  const B = G.city.blds[e.b];
  if (!obytny(B)) return false;
  for (let f = B.top?.[e.sec] ?? B.floors; f-- > 0;) if (bytyPatra(B, e.sec, f).some(n => !G.c.own.includes(fk(e.b, e.sec, f, n)))) return true;
  return false;
};
/** Dostane se k té věci hráč, aniž by musel vyrážet dveře? */
const dosahne = (G: Ui['G'], b: Box) => !!G.lvl.mine(() => G.lvl.path([G.me.x, G.me.z], G.boxTiles(b), { near: true, shut: true }));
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
        // kam si hráč něco odložil, to se nerozebírá
        if (G.c.odl?.includes(b.id) && nedobrana(G, b)) return false;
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
/** Pod půl procenta na jeden kus už to rada není. */
const NADEJE = 0.005;
/** K nejbližší neprohledané skříni, popelnici nebo vraku, kde ta věc bývá. Jistota to není. */
function kSkrini(ui: Ui, i: string): Kam | null {
  const G = ui.G,
    F = G.floor,
    kraj = G.c.kraj!,
    // počítá se s krajem, kde hráč stojí: věc, která je jen z Pobaltí, ve vorkutském ponku nebude
    L = Object.keys(LOOT)
      .filter(t => TRUHLY[t] && !SCHVALNE.has(t))
      .map(t => [t, sanceV(i, t, kraj, S.city)] as const),
    nejv = Math.max(...L.map(x => x[1])),
    kde = new Set(L.filter(x => x[1] > Math.max(NADEJE, nejv * 0.25)).map(x => x[0])),
    ma = (b: Box) => kde.has(b.tbl) && G.neprohledana(b),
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
  const [x, z] = naUliciBy(G),
    kr = krokyOdsud(G),
    [n, b] = G.city.lvl.boxes
      .filter(b => ma(b) && dal(b, x, z) < 70)
      .map(b => [kr(G.boxTiles(b)), b] as const)
      .filter(q => q[0] >= 0 && q[0] < 110)
      .sort((a, b) => a[0] - b[0])[0] || [0];
  if (!b) return null;
  const kroku = mn(n, 'krok', 'kroky', 'kroků');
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
const kJiste = (ui: Ui, i: string): Kam | null => kNabytku(ui, i) || kUlici(ui, i, false);
/** Kde se venku jen občas najde: hromada pneumatik, staré sítě. */
const kMozna = (ui: Ui, i: string): Kam | null => kUlici(ui, i, true);
/** Co si odtud hráč odnese: kolik toho je a kolik z toho opravdu unese. */
function kusu({ ks }: Nejbliz, i: string, mozna: boolean): string {
  const co = ITEMS[i].cs.toLowerCase();
  if (mozna) return `Občas se tam najde: ${co}.`;
  if (!ks) return `Získáš: ${co}.`;
  const [n, v] = ks;
  return v ? `Získáš: ${co} ${v}×${v < n ? `, na všech ${n} nemáš v batohu místo` : ''}.` : `Je tam ${co}, ale batoh je plný a neuneseš ani kus.`;
}
function kUlici(ui: Ui, i: string, mozna: boolean): Kam | null {
  const G = ui.G,
    n = nejblizVenku(G, i),
    kroku = n ? mn(n.kroku, 'krok', 'kroky', 'kroků') : '',
    plno = !!n?.ks && !n.ks[1];
  return (
    n &&
    !!n.mozna === mozna && {
      ic: n.ic,
      cs: 'Dojít',
      t: `${n.cs}, ${kroku} odsud. ${kusu(n, i, mozna)}`,
      k: `${n.cs}, ${kroku}${mozna ? ': občas' : plno ? ': neuneseš' : ''}`,
      f: () => {
        if (plno) return ui.toast(PLNY_BATOH, 'weight', -1);
        ui.close();
        zvenku(G, n.jdi);
      }
    }
  );
}
/** Co se v bytech povaluje ve skříních. */
const V_BYTE = new Set(['kuchyn', 'lednice', 'obyvak', 'satnik', 'botnik', 'postel', 'knihy', 'koupelna', 'lekar', 'dilna', 'kufr', 'krabice']);
/** Pod dvě desetiny procenta na skříň se to u sousedů nenajde ani za týden: věc z jiného kraje tu prostě neleží. */
const V_BYTE_JE = 0.002;
/** Bývá tahle věc ve skříních v bytech tady, v tomhle městě? */
export const byvaVByte = (i: string, kraj: string, mesto: string) =>
  lezi(i)
    .slice(0, 3)
    .some(x => V_BYTE.has(x[0])) && [...V_BYTE].some(t => sanceV(i, t, kraj, mesto) >= V_BYTE_JE);
/** Když poblíž nic není: do cizích bytů. Tam se skoro všechno do domácnosti najde nebo rozebere. */
function kCizim(ui: Ui, i: string): Kam | null {
  const nabytek = Object.values(SCRAP).some(L => L.some(n => n[0] === i)),
    k = nabytek || byvaVByte(i, ui.G.c.kraj!, S.city) ? kamUkol(ui, 'vchod') : null;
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
    L = RECEPTY.filter(r => r.out === i && !nutne(r).some(([x]) => nech.includes(x))),
    r = L.find(r => !brani(G, r)),
    // umí to, doma na to stojí dost dobrá stanice i leží suroviny: pro nic se domů neposílá
    d = !r && !G.isHome() && maDomov(G.c) ? L.find(r => !nepujdeDoma(G, r) && G.can(nutne(r))) : null,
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
    m = L.reduce((a, b) => (a && Y.rt.get(a)!.use >= Y.rt.get(b)!.use ? a : b), L[0]);
  if (!m) return null;
  const [stav, jak] = stavStroje(ui, m),
    n = takt(ui, m).ted,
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
  for (const kudy of [kDilne, kJiste, kStroji, kMozna, kSkrini, kCizim])
    for (const i of L) {
      const k = kudy(ui, i, nech);
      if (k) return k;
    }
  return null;
}
/** Kraje, odkud ta věc je; prázdné = bývá všude stejně. */
const zKraju = (i: string) => (ITEMS[i].jen ? [ITEMS[i].jen!] : ITEMS[i].kr || []);
/** Nejbližší město v kraji, odkud ta věc je, kde na ni na trhu zrovna něco je. Trh mají i ta nejmenší. Měří se cesta, kterou pak ukáže mapa. */
export function mestoSVeci(i: string, odkud = odVlaku(S.city)): { id: string; km: number } | undefined {
  const K = zKraju(i),
    V = CITIES.filter(c => K.includes(c.kraj)),
    // kde hráč ještě nebyl, tam na něj aspoň jeden kus čeká
    M = V.filter(c => (ITEMS[i].jen ? !S.cities[c.id] || zasobaJen(c.id) > 0 : naSklade(i, c.id) > 0));
  return (M.length ? M : V).map(c => ({ id: c.id, km: kmCesty(odkud, c.id) })).sort((a, b) => a.km - b.km)[0];
}
/** Věc z jiného kraje, kterou tady není kde najít: ukáže na mapě, kam pro ni. */
function kKraji(ui: Ui, i: string): Kam | null {
  const m = zKraju(i).includes(ui.G.c.kraj!) ? undefined : mestoSVeci(i);
  if (!m) return null;
  const km = ks(Math.round(m.km / 10) * 10);
  return {
    ic: 'map',
    cs: 'Ukázat',
    t: `Tady se to nenajde. Nejblíž to ${ITEMS[i].jen ? 'prodává' : 'mívá'} ${MESTO[m.id].cs}, ${km} km odsud${poSouse(odVlaku(S.city), m.id).voda ? ', po zemi a přívozem' : ''}.${smena(m.id) ? ' Rubly tam neberou, nejdřív jim něco prodej.' : ''}`,
    k: `${MESTO[m.id].cs}, ${km} km`,
    f: () => {
      ui.close();
      ui.map('zeme', m.id);
    }
  };
}
/** Rada u věci v Zápisníku: kam pro ni odsud, a když tady není kde, tak do kterého kraje. */
export const kVeci = (ui: Ui, i: string): Kam | null => kProVec(ui, [i]) || kKraji(ui, i);
/** Dojde ke kamnům, která už doma stojí, a přiloží. */
function keKamnum(ui: Ui) {
  const G = ui.G,
    p = tady(G as any, 'kamna') && kusStanice(G as any, 'kamna');
  if (!p) return ui.toast('Kamna stojí: ' + kdeCs(G as any, 'kamna'), 'fire');
  G.act(dlazdiceVeci(p), true, () => {
    audio.sfx('zapalka');
    if (!zatop(G as any)) return ui.toast('Není čím topit. Chce to dřevo nebo uhlí', 'fire', -1);
    audio.sfx('ohen');
    G.rebuild();
    G.checkGoals();
    G.save();
    ui.hud();
  });
}
/** Úkoly kolem Moskvy. Odjinud vedou na mapu Svazu, na místě pěšky ke dveřím, a co je v jiné čtvrti, to na plán města. */
function moskevsky(ui: Ui, id: string): Kam | null {
  const G = ui.G,
    c = cM(),
    plan = (t: string): Kam => ({ ic: 'map', cs: 'Plán', t, f: () => ui.map('mesto') }),
    pesky = (ic: string, t: string, f: () => void): Kam => ({
      ic,
      cs: 'Dojít',
      t,
      f: () => {
        ui.close();
        f();
      }
    }),
    dvere = (ic: string, t: string, jaky: (b: Bld) => boolean): Kam | null => {
      const e = G.city.entries.find(e => jaky(G.city.blds[e.b]));
      return !e ? null : uVchodu(G, e) ? pesky(ic, 'Vejdeš dovnitř.', () => ui.vejdi(e)) : pesky(ic, t, () => keDverim(G, e));
    };
  if (!vMoskve()) return { ic: 'map', cs: 'Mapa', t: 'Ukáže cestu: Moskva.', f: () => ui.map('zeme', 'moskva') };
  if (id === 'm_dojed') return null;
  const F = G.floor;
  if (id === 'm_vysilej') {
    const v = G.city.vyst;
    return v
      ? pesky('televize', 'Dojdeš k televizní věži.', () => dojdiK(G, [Math.floor(v.uVeze[0]), Math.floor(v.uVeze[1])]))
      : plan('Nahoře na plánu vybereš Výstaviště a jak se tam dostat.');
  }
  if (id === 'm_dolu') {
    // z vestibulu už jen po schodech
    if (F?.b.stanic != null)
      return F.f === 0 && F.down ? pesky('metro', 'Sejdeš po schodech dolů.', () => G.act(F.down!.at, false, () => doMetra(G, false))) : null;
    return dvere('metro', 'Dojdeš ke vchodu do metra.', b => b.stanic != null) || plan('Nahoře na plánu vybereš čtvrť, kde je vchod do metra.');
  }
  // věž: v téhle čtvrti, dokud nesvítí, jinak v jiné. Uvnitř už se jde jen nahoru
  if (F?.b.vez != null) return null;
  return (
    (c != null && !majM(c) ? dvere(CTVRTI_M[c].ic, `Dojdeš ke vchodu: ${CTVRTI_M[c].vez}.`, b => b.vez != null) : null) ||
    plan('Nahoře na plánu vybereš čtvrť, kde maják ještě nesvítí.')
  );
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
  const domu = okno('map', 'Mapa', 'Ukáže cestu domů.', () => ui.map('zeme', domovMesto()));
  if (k) {
    if (!jeDomov(G.c)) return domu;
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
  if (id === 'rypadlo' || id === 'vrak') {
    const Y = G.yard,
      co = id === 'vrak' ? KRAJOVA[G.c.kraj || '']?.vrak : id,
      m = Y?.y.m.find(m => m.k === co);
    if (!Y || !m) return null;
    if (id === 'vrak' && sehnat) return sehnat;
    if (id === 'rypadlo' && m.hp <= 0 && G.count('soucastky') < 2) {
      const k = keSporaku(ui);
      if (k) return k;
    }
    return pesky('oprava', id === 'vrak' ? 'Dojdeš k němu na dvoře.' : 'Dojdeš k rypadlu na dvoře.', () =>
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
  if (/^soused/.test(id)) {
    // věc už má: teď ji jenom donést domů
    if (vezu()) return jeDomov(G.c) ? pesky('home', 'Dojdeš až k sobě domů.', () => domuPak(G, () => {})) : domu;
    const s = soused();
    if (s?.tady) return pesky('scales', 'Dojdeš na tržiště.', () => dojdi(G, 'trh'));
    return s ? okno('map', 'Mapa', 'Ukáže cestu: ' + MESTO[s.m].cs + '.', () => ui.map('zeme', s.m)) : null;
  }
  if (smerCile[id] === 'mosk') return moskevsky(ui, id);
  if (id === 'zakazka' && G.city.spots.some(s => s.t === 'trh')) return pesky('scales', 'Dojdeš na tržiště.', () => dojdi(G, 'trh'));
  if (id === 'zatrat') {
    const t = Object.values(S.moc?.trat || {}).sort((a, b) => b.den - a.den)[0];
    return t ? okno('map', 'Mapa', 'Ukáže cestu: ' + MESTO[t.m].cs + '.', () => ui.map('zeme', t.m)) : null;
  }
  if (id === 'krabice') {
    if (!jeDomov(G.c)) return domu;
    if (!G.isHome()) return pesky('home', 'Dojdeš až k sobě domů.', () => domuPak(G, () => {}));
    const dal = (b: Box) => Math.hypot(b.x - G.me.x, b.z - G.me.z),
      b = G.lvl.boxes.filter(b => G.isStore(b) && G.neprohledana(b)).sort((a, b) => dal(a) - dal(b))[0];
    // doma už je prohledané všechno: další skříně jsou v cizích bytech
    return b ? pesky('search', 'Dojdeš k nejbližší skříni a podíváš se dovnitř.', () => void G.search(b)) : kamUkol(ui, 'vchod');
  }
  if (id === 'okno' || id === 'topeni')
    return jeDomov(G.c) ? sehnat || okno('hammer', 'Opravit', 'Domy, které jsou tvoje, a co chtějí.', () => ui.base('domy')) : domu;
  if (id === 'pristav' || id === 'ctvrt')
    return jeDomov(G.c) ? okno('jerab', 'Postavit', 'Vybereš dům a místo, kde bude stát.', () => stavetDum(ui, id === 'ctvrt')) : domu;
  if (/^(o|lidi)\d/.test(id)) return !jeDomov(G.c) ? domu : okno('people', 'Domov', 'Co chybí, aby přišli další lidé.', () => ui.base());
  if (VYZKUM.includes(id)) return okno('vyzkum', 'Výzkum', 'Otevře výzkum.', () => vyzkumOkno(ui));
  if (BYT[id]) {
    if (!jeDomov(G.c)) return domu;
    if (sehnat) return sehnat;
    if (id === 'kamna' && S.cities[domov()]?.stations.kamna)
      return pesky('fire', 'Dojdeš ke kamnům a zatopíš.', () => domuPak(G, () => keKamnum(ui), undefined, kdeStoji(G.c, 'kamna')));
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
        .filter(e => !(e.b === G.c.base.b && e.sec === G.c.base.sec) && !G.c.houses[hk(e.b, e.sec)]?.mine && !prosly(e.b, e.sec) && ciziByt(G, e))
        .map(e => ({ e, x: e.out[0], z: e.out[1] })),
      true
    );
    if (e)
      return uVchodu(G, e.e)
        ? pesky('door', 'Vejdeš dovnitř.', () => ui.vejdi(e.e))
        : pesky('door', 'Dojdeš k nejbližšímu cizímu vchodu.', () => keDverim(G, e.e));
  }
  if (PLAN.includes(id) || id === 'vchod') return okno('map', 'Plán', 'Plán města: na dům se dá kliknout.', () => ui.map('mesto'));
  if (POSLECH.includes(id)) return okno('radio', 'Rádio', 'Kdo volá a odkud. Na kartě hlasu je cesta k němu.', () => ui.radio());
  if (ZEME.includes(id)) return okno('map', 'Mapa', 'Mapa země: na město se dá kliknout.', () => ui.map('zeme'));
  if (id === 'norma') return okno('prapor', 'Norma', 'Plán závodu.', () => prehledOkno(ui, 'norma'));
  if (MOC[id]) return okno('bulb', 'Moc', 'Otevře okno Moc.', () => mocOkno(ui, MOC[id]));
  if (id === 'prodej' && G.city.spots.some(s => s.t === 'trh')) return pesky('scales', 'Dojdeš na tržiště.', () => dojdi(G, 'trh'));
  if (id === 'trafo') {
    const s = nejbliz(
      ui,
      G.city.spots.filter(s => /^trafo\d/.test(s.t) && !opravenaT(+s.t.slice(5)))
    );
    return s ? pesky('bolt', 'Dojdeš k trafostanici.', () => dojdi(G, s.t)) : null;
  }
  if (id === 'sud' || id === 'clovek') {
    // k sudu, u kterého zrovna někdo stojí; když nikde nikdo, tak k nejbližšímu člověku venku
    const sudy = uOhnu(G.city),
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
/** Kdo v bytě vadí, aby se dal rozsvítit, a cesta k nejbližšímu z nich. */
export function kdoVadi(G: Ui['G'], byt: number): { cs: string; jdi: () => void } | null {
  const F = G.floor,
    L = G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy' && F?.room(u.x, u.z)?.flat === byt).sort((a, b) => a.dist(G.me) - b.dist(G.me)),
    N = new Map<string, number>();
  for (const u of L) N.set(u.name || u.foe!.cs, (N.get(u.name || u.foe!.cs) || 0) + 1);
  return L.length ? { cs: 'Obsazeno: ' + [...N].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', '), jdi: () => napadni(G, L[0]) } : null;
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
  if (F && F.b.id === b && F.sec === s) {
    const byty = obytny(F.b);
    // kde nejsou byty, tam se dojde na patro a dál už hráč vidí sám
    if (!byty && F.f === f) return null;
    return jdi(byty ? 'Dojdeš ke dveřím bytu.' : 'Dojdeš na to patro.', () =>
      G.naPatro(f, false, () => {
        const d = G.lvl.doors.find(d => d.kind === 'byt' && d.flat === n);
        if (d) G.atDoor(d);
      })
    );
  }
  const en = G.city.entries.find(e => e.b === b && e.sec === s);
  return !en ? null : uVchodu(G, en) ? jdi('Vejdeš dovnitř.', () => ui.vejdi(en)) : jdi('Dojdeš ke vchodu.', () => keDverim(G, en));
}
/** Kam s lístkem z nástěnky: k bytu, a co se má spravit dole ve vchodě, to do přízemí ke dveřím. */
export function kamJob(ui: Ui, j: Job): Kam | null {
  if (j.k !== 'oprav' || !j.key) return kamByt(ui, j.key);
  const G = ui.G,
    [b, s] = j.key.split('/').map(Number),
    F = G.floor;
  if (!F || F.b.id !== b || F.sec !== s) return kamByt(ui, j.key + '/0/0');
  return {
    ic: 'up',
    cs: 'Dojít',
    t: 'Dojdeš dolů k výtahu.',
    f: () => {
      ui.close();
      G.naPatro(0, false, () => {
        const v = G.floor?.exit?.[1];
        if (v) G.act(v, false, () => vchodPop(ui));
      });
    }
  };
}
/** Kam vede slib: k bytu, a co hráč slíbil hlasu z rádia, to do okna Moc nebo k sídlu pána. */
export function kamSlib(ui: Ui, u: Ukol): Kam | null {
  if (u.k === 'h_svetlo') return { ic: 'bulb', cs: 'Moc', t: 'Otevře okno Moc.', f: () => mocOkno(ui, 'mesto') };
  if (u.k === 'h_pan') return kamByt(ui, kdeSidli(ui.G));
  return kamByt(ui, u.key);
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
