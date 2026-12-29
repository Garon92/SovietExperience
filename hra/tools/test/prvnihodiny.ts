// První hodiny hry: ticho ve tmě má konec, rádio se ozve jednou, z cely se dá odejít každou cestou
// a boj, který příhoda ohlásila, se po zavření hry nevytratí ani nezdvojí.
import { bez, konec, nova, over, zpatky } from './zaklad';
import { audio } from '../../src/audio/audio';
import { SPD } from '../../src/game/units';
import { uvodTicho, uvodTick, zacniUvod } from '../../src/game/uvod';
import { AKCE, zacTick, zalozZac } from '../../src/game/zacatky';
import { dohrajStret, konecStretu, ohlasStret, ubyloStret, zacniStret } from '../../src/game/stret';
import { smi, ucin, zaplat } from '../../src/game/rezie';
import { add, has, mk, S, setS, zTextu } from '../../src/core/state';

// hodiny, které jdou, jen když se jim řekne
let ted = 0,
  Q: [number, () => void][] = [];
(globalThis as any).setTimeout = (f: () => void, ms = 0) => (Q.push([ted + ms, f]), Q.length);
const plyn = async (ms: number) => {
  for (const cil = ted + ms; ;) {
    for (let i = 0; i < 6; i++) await Promise.resolve();
    Q.sort((a, b) => a[0] - b[0]);
    if (!Q.length || Q[0][0] > cil) return void (ted = cil);
    const [t, f] = Q.shift()!;
    ted = Math.max(ted, t);
    f();
  }
};
let hlas = 1,
  sumu = 0,
  ulozeno = 0;
audio.pritlum = (v: number) => void (hlas = v);
audio.sfx = ((k: string) => void (k === 'static' && sumu++)) as any;

const { G, zpravy } = nova('vorkuta', 4242);
SPD.sim = false;
G.save = () => void ulozeno++;
G.ui.st = { on: false };
const b = G.c.base,
  PATRO = { b: G.city.blds[b.b], sec: b.sec, f: b.floor, o: { own: new Set([b.flat]) }, puts: [], rooms: [], lvl: { doors: [], boxes: [] } },
  JINDE = { ...PATRO, b: G.city.blds.find((x: any) => x.id !== b.b), o: {} };
G.lvl = PATRO.lvl;
let kde = 'doma';
G.isHome = () => kde === 'doma';
const jdi = (k: string) => {
  kde = k;
  G.floor = k === 'doma' || k === 'chodba' ? PATRO : k === 'cizi' ? JINDE : null;
};
const ZAKLAD = JSON.stringify(S);
const stav = (o: any = {}) => {
  zpatky(G, ZAKLAD);
  Object.assign(G, { mode: 'volno', lock: false, scena: null, units: [], floor: null });
  Object.assign(S, o);
  G.ui.cur = '';
  jdi('doma');
};
const tik = (n = 3) => {
  for (let i = 0; i < n; i++) uvodTick(G, 0.31);
};

// ═════════ ticho prvního večera platí jen doma a jen do té doby, než je hotovo ═════════
const KROKY: [string, any, number][] = [
  ['tma', {}, 0.1],
  ['tma', { sv: 1 }, 0.35],
  ['kamna', {}, 0.35],
  ['okno', {}, 1],
  ['skrine', {}, 1],
  ['vchod', {}, 1],
  ['vecer', {}, 1],
  ['radio', {}, 1]
];
for (const [k, o, ma] of KROKY)
  for (const m of ['doma', 'chodba', 'ulice', 'cizi'])
    for (const nacist of [false, true]) {
      stav({ t: 14 * 60, uvod: { k, ...o } });
      jdi(m);
      hlas = 1;
      zacniUvod(G);
      if (nacist) {
        setS(zTextu(JSON.stringify(S)) as any);
        G.c = S.cities[S.city];
        zacniUvod(G);
      }
      uvodTick(G, 0.02);
      uvodTick(G, 0.02);
      const u = m === 'doma' || m === 'chodba';
      over(hlas === (u ? ma : 1), `${k} ${m}${nacist ? ' po načtení' : ''}: hlasitost ${hlas}`);
      // tam a zpátky: ztišení se vrátí jen s hráčem domů
      jdi('ulice');
      uvodTick(G, 0.02);
      uvodTick(G, 0.02);
      over(hlas === 1, `${k}: na ulici je slyšet všechno (${hlas})`);
      jdi('doma');
      uvodTick(G, 0.02);
      uvodTick(G, 0.02);
      over(hlas === ma || !S.uvod, `${k}: doma zase ${ma} (${hlas})`);
      // čtvrtý den úvod končí, ať je hráč kdekoliv, a ticho s ním
      jdi(m);
      S.t = 1440 * 3 + 600;
      tik();
      over(!S.uvod && hlas === 1 && !uvodTicho(G), `${k} ${m}: po třech dnech je konec a hudba hraje (${hlas})`);
    }
// jiný začátek hraje naplno, i když doma čeká tma
stav({ t: 14 * 60, uvod: { k: 'tma' } });
zalozZac('polar');
over(!!S.prolog && S.city === S.prolog.m, 'jiný začátek běží');
G.c = S.cities[S.city];
jdi('ulice');
zacniUvod(G);
uvodTick(G, 0.02);
over(hlas === 1, `jiný začátek: hlasitost ${hlas}`);

// ═════════ rádio: hlasy se přihlásí jednou a hra se kvůli tomu neukládá pořád dokola ═════════
for (const h of [17 * 60 + 39, 17 * 60 + 40, 19 * 60 + 59, 20 * 60, 21 * 60, 22 * 60 + 59, 23 * 60, 23 * 60 + 40])
  for (const k of ['vecer', 'radio']) {
    stav({ t: 1440 + h, uvod: { k: 'vecer' } });
    if (k === 'radio') {
      // rádio už mluvilo, než hodiny došly až sem
      S.t = 1440 + 20 * 60;
      tik(1);
      over((S.uvod as any)?.k === 'radio', 'večer se rádio ozve');
      S.t = 1440 + h;
    }
    ulozeno = sumu = 0;
    tik(10);
    const jm = `${Math.floor(h / 60)}.${h % 60} ${k}`,
      ozve = k === 'vecer' && h >= 17 * 60 + 40 && h < 23 * 60;
    over(ulozeno === (ozve ? 1 : 0), `${jm}: za tři vteřiny uloženo ${ulozeno}×`);
    over(sumu <= (ozve ? 2 : 1), `${jm}: šum ${sumu}×`);
    over((S.uvod as any)?.k === (k === 'radio' || ozve ? 'radio' : 'vecer'), `${jm}: krok ${(S.uvod as any)?.k}`);
    if ((S.uvod as any)?.k !== 'radio') continue;
    // praská dál, jen dokud ho nikdo nepustil
    ulozeno = sumu = 0;
    tik(100);
    over(sumu >= 3 && sumu <= 6 && !ulozeno, `${jm}: za půl minuty zapraská ${sumu}×, uloženo ${ulozeno}×`);
    const H = S.hl!.L;
    over(H.length > 0, `${jm}: někdo volá`);
    H[0].st = 1;
    tik(2);
    over(!S.uvod && ulozeno === 1, `${jm}: kdo ho poslechl, má úvod za sebou`);
  }

// ═════════ kdo z města odjede dřív, než vejde do bytu, hraje naplno: cíle i hlasy jsou zpátky ═════════
for (const kam of ['doma', 'ulice', 'inta', 'zpatky'])
  for (const nacist of [false, true]) {
    stav({ t: 14 * 60, uvod: { k: 'tma' } });
    zalozZac('polar');
    const p = S.prolog!;
    p.k = 90;
    S.city = p.d;
    G.c = S.cities[S.city];
    jdi('ulice');
    zacTick(G, 0.6);
    over(!!S.prolog, 'na ulici doma se ještě jde k bytu');
    if (kam === 'inta' || kam === 'zpatky') {
      S.cities.inta ||= { ...JSON.parse(JSON.stringify(G.c)), id: 'inta', base: { b: -1, sec: 0, floor: 0, flat: 1 } };
      S.city = 'inta';
      G.c = S.cities.inta;
    } else jdi(kam);
    if (nacist) {
      setS(zTextu(JSON.stringify(S)) as any);
      G.c = S.cities[S.city];
    }
    zacTick(G, 0.6);
    zacTick(G, 0.6);
    over(!!S.prolog === (kam === 'ulice'), `${kam}: začátek ${S.prolog ? 'běží' : 'skončil'}`);
    if (kam === 'inta') {
      S.t = 1440 * 4 + 600;
      G.floor = null;
      tik();
      over(!S.uvod && !uvodTicho(G), 'pátý den v jiném městě: nic neutichá');
    }
    if (kam === 'zpatky') {
      S.city = p.d;
      G.c = S.cities[p.d];
      jdi('doma');
      tik(1);
      over((S.uvod as any)?.k === 'tma', 'kdo se vrátí první den, toho doma čeká obyčejný první večer');
    }
  }

// ═════════ cela: každá odpověď vede ven a dát se dá jen drát, který hráč opravdu má ═════════
/** Odehraje okno příhody: vybere volbu, a když to jde, zaplatí ji a stane se, co má. Vrátí, jestli šla. */
let volba = 0,
  uspech = true,
  sla = true;
G.spust = ({ s }: any) => {
  const o = s.o[volba],
    m = smi(o, G, 'ulice');
  sla = m.ok;
  if (!m.ok) return;
  zaplat(o, 'ulice', G, {});
  ucin(G, uspech ? o.ok : o.no || o.ok, {}, 'ulice');
};
G.ui.busy = async () => true;
for (const [v, u] of [
  [0, true],
  [1, true],
  [2, true],
  [2, false]
] as [number, boolean][])
  for (const s of [0, 1, 2])
    for (const nacist of [false, true]) {
      stav({ t: 14 * 60, uvod: { k: 'tma' }, zena: false });
      S.a.sil = 9;
      zalozZac('vezeni');
      G.c = S.cities[S.city];
      const dvere: any[] = [],
        soused = { id: 'zac:soused', x: 5, z: 5, st: '', dispose: () => (soused.st = 'pryc') };
      Object.assign(G, { units: [soused], floor: { ...PATRO, lvl: { doors: [], boxes: [] }, setDoor: (d: any) => dvere.push(d) }, druhSem: bez });
      G.lvl = { ...PATRO.lvl, free: () => true };
      const obnov = () => {
        if (!nacist) return;
        setS(zTextu(JSON.stringify(S)) as any);
        G.c = S.cities[S.city];
        zacTick(G, 0.6);
      };
      const jm = `cela ${v}${u ? '' : ' nevyšlo'}/${s}${nacist ? ' s načtením' : ''}`,
        cekej = async (f: Promise<any>) => {
          let hotovo = false;
          void f.then(() => (hotovo = true));
          for (let i = 0; i < 20 && !hotovo; i++) await plyn(500);
        };
      [volba, uspech] = [v, u];
      await cekej(AKCE.klepe(G));
      await plyn(4000);
      obnov();
      const vyrazil = !!S.prolog!.z.dvere;
      over(vyrazil === (v === 2 && u), `${jm}: dveře`);
      over(has(S.inv, 'drat') === (vyrazil ? 0 : 1), `${jm}: drátů ${has(S.inv, 'drat')}`);
      over(S.prolog!.k === (vyrazil ? 2 : 1), `${jm}: po klepání krok ${S.prolog!.k}`);
      if (!vyrazil) {
        await cekej(AKCE.zamek(G));
        obnov();
      }
      over(S.prolog!.k === 2, `${jm}: otevřeno, krok ${S.prolog!.k}`);
      const drat = has(S.inv, 'drat'),
        povest = S.pov['f:vor'] || 0;
      [volba, uspech, sla] = [s, true, true];
      await cekej(AKCE.soused(G));
      if (s === 1 && !drat) {
        over(!sla && S.prolog!.k === 2 && (S.pov['f:vor'] || 0) === povest, `${jm}: drát, který není, se dát nedá`);
        // ale když ho hráč najde, jde to
        add(S.inv, mk('drat', 1));
        sla = true;
        await cekej(AKCE.soused(G));
      }
      over(sla && S.prolog!.k === 3, `${jm}: jde se dál, krok ${S.prolog!.k}`);
      if (s === 1) over(has(S.inv, 'drat') === 0 && S.pov['f:vor'] === povest + 6, `${jm}: drát je pryč a pověst je o 6 lepší`);
      over(!G.units.includes(soused) === (s !== 2), `${jm}: soused ${G.units.includes(soused) ? 'sedí' : 'je pryč'}`);
      over((S.parta?.length || 0) === (s === 0 ? 1 : 0), `${jm}: s sebou ${S.parta?.length}`);
    }

// ═════════ ohlášený boj: přežije zavření hry, nezdvojí se a kdo padl, nevstane ═════════
const boje: [string, number][] = [],
  noze: string[] = [];
G.jump = (k: string, n: number) => {
  boje.push([k, n]);
  G.mode = 'boj';
};
G.naNoze = (u: any) => void setTimeout(() => (noze.push(u.id), (G.mode = 'boj')), 350);
const cisto = () => {
  konecStretu();
  Q = [];
  boje.length = noze.length = 0;
  stav();
};
const nacti = () => {
  konecStretu_ztrata();
  setS(zTextu(JSON.stringify(S)) as any);
  G.c = S.cities[S.city];
  Object.assign(G, { mode: 'volno', lock: false });
  Q = [];
  dohrajStret(G);
};
/** Zavřená hra zapomene, co bylo jen v paměti. */
function konecStretu_ztrata() {
  const s = S.stret;
  konecStretu();
  if (s) S.stret = s;
}
for (const padlo of [0, 1, 2])
  for (const okno of [false, true]) {
    cisto();
    ohlasStret(['vlk', 3]);
    over(S.stret?.n === 3, 'ohlášený boj je zapsaný');
    nacti();
    if (okno) {
      G.ui.cur = 'deník';
      await plyn(5000);
      over(!boje.length, 'pod otevřeným oknem se nezačne');
      G.ui.cur = '';
    }
    await plyn(1500);
    over(boje.length === 1 && boje[0].join() === 'vlk,3', `po načtení začne: ${JSON.stringify(boje)}`);
    await plyn(5000);
    over(boje.length === 1 && !!S.stret, 'jen jednou, a dokud se bojuje, platí');
    if (padlo) {
      ubyloStret(3 - padlo);
      nacti();
      await plyn(1500);
      over(boje.length === 2 && boje[1][1] === 3 - padlo, `po ${padlo} padlých jich zbylo ${boje[1]?.[1]}`);
    }
    konecStretu();
    over(!S.stret, 'po boji je vyřízeno');
    nacti();
    await plyn(3000);
    over(boje.length === (padlo ? 2 : 1), 'a znovu už nepřijdou');
  }
// bez načtení: tlačítko Do boje pustí právě jeden
cisto();
ohlasStret(['vlk', 2]);
zacniStret(G);
over(boje.length === 1 && !!S.stret, 'tlačítko pustí boj');
konecStretu();
over(!S.stret, 'dobojováno');
// kdo mluvil, ten vytáhne nůž; když tu není, přijdou ti ohlášení
for (const tu of [true, false]) {
  cisto();
  const u: any = { id: 'zac:kdo', npc: {}, st: '' };
  G.units = tu ? [u] : [];
  ohlasStret(['lupic', 1], u);
  nacti();
  G.units = tu ? [u] : [];
  await plyn(3000);
  over(noze.length === (tu ? 1 : 0) && boje.length === (tu ? 0 : 1), `mluvčí ${tu ? 'je' : 'není'}: ${noze.length} nožů, ${boje.length} skoků`);
  over(!!S.stret, 'běží a je zapsaný');
  konecStretu();
}
// cizí rvačka, která se mezitím připlete, ohlášený boj nevyřídí
cisto();
ohlasStret(['vlk', 2]);
nacti();
G.mode = 'boj';
ubyloStret(0);
konecStretu();
over(S.stret?.n === 2, 'cizí boj ho nesmaže');
await plyn(4000);
over(!boje.length, 'a počká, až skončí');
G.mode = 'volno';
await plyn(1000);
over(boje.length === 1, 'pak teprve začne');
konecStretu();
// v jiném městě ani po konci hry se nic nespustí
for (const jak of ['jinde', 'konec']) {
  cisto();
  ohlasStret(['vlk', 2]);
  if (jak === 'jinde') S.stret!.m = 'inta';
  nacti();
  if (jak === 'konec') G.mode = 'konec';
  await plyn(5000);
  over(!boje.length, `${jak}: nic`);
  if (jak === 'jinde') over(!S.stret, 'co zůstalo v jiném městě, je pryč');
}
// nikdo se nemá odkud vzít: po marném pokusu nezůstane viset
cisto();
G.jump = bez;
ohlasStret(['vlk', 1]);
zacniStret(G);
over(!S.stret, 'boj, který nezačal, se po načtení neopakuje donekonečna');
void zpravy;
konec();
