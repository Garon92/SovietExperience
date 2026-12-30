// Celé vlaky: drží pohromadě a nic do sebe nejede, každé číslo u vagonu opravdu platí, starý stroj vyjde levněj než nový,
// oprava celé trati stojí přesně to, co je napsané, ve vlaku se jí samo a místo v partě jde uvolnit odkudkoliv.
// node tools/test/spust.mjs souprava
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { SPD } from '../../src/game/units';
import { GB } from '../../src/render/geo';
import { POV } from '../../src/data/postava';
import { AUT, AUTA } from '../../src/data/auta';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { semeno } from '../../src/data/mista';
import { MAX_LOK, MUSTEK, pudorysVlaku, TAH, TAH_NAVIC, VAG, VAG_L, VAGONY, vykupVagonu, zacatek, type Dava } from '../../src/data/vagony';
import { AUTA3D } from '../../src/world/auta3d';
import { celyVlak, rozmeryVlaku, SAMA, zadStroje } from '../../src/world/vlak-celek';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { cestujici } from '../../src/game/zastavky';
import * as K from '../../src/game/koleje';
import * as D from '../../src/game/doprava';
import * as N from '../../src/game/naklad';
import * as P from '../../src/game/paluba';
import * as SV from '../../src/game/sila-vlaku';
import { cenaDepa, cenaLok, kdeMaji, kupLok, maDepo, sVozem, V_DEPU } from '../../src/game/depo';
import { kapacita, objem, volnoNa, zabira, type Auto } from '../../src/game/obchod';
import { odpoj, odpojLok, pripojLok, presun, sytiV, vagTah, vlakU } from '../../src/game/souprava';
import { domu, kolikParty, mistVeVlaku, vem } from '../../src/game/parta';
import { procNejde, uvolniMisto, zaKoho } from '../../src/game/druh';
import { volnoJmen } from '../../src/game/obyvatele';
import { topeni } from '../../src/game/stanice';
import { slib } from '../../src/game/ukoly';
import { uloz } from '../../src/game/lide';
import { prinosy } from '../../src/ui/prinosy';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, kusy, has, it, temp } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 40 && console.log('CHYBA ' + t))),
  bez = () => {},
  J = JSON.stringify,
  blizko = (a: number, b: number, e = 1e-6) => Math.abs(a - b) <= e;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function mesto(id: string, seed: number) {
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } } as any;
  return { c, city };
}
const HOTOVE: Record<string, ReturnType<typeof mesto>> = {};
/** Čerstvá hra ve městě `id`; město samo se staví jen jednou. */
function nova(id = 'jakutsk', seed = 171995) {
  setS(null as any);
  semeno(seed);
  const vzor = (HOTOVE[id + seed] ||= mesto(id, seed)),
    c = JSON.parse(J(vzor.c)),
    city = vzor.city,
    tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: MESTO[id].kraj, str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 720;
  delete (S as any).uvod;
  Object.assign(S, {
    inv: [],
    store: [],
    eq: {},
    parta: [],
    zamky: [],
    umi: [],
    uc: [],
    vyz: [],
    rub: 1e6,
    dluhy: [],
    auta: [],
    trate: [],
    prace: [],
    depa: []
  });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], floor: null, mode: 'volno', lock: false },
      ...{
        me: { x: 1, z: 1, path: [], play: bez, head: null },
        isHome: () => true,
        naDvore: () => false,
        hrozi: () => null,
        save: bez,
        fireNear: () => true
      },
      ui: { toast: (t: string) => zpravy.push(t), float: bez, hud: bez, banner: bez, close: bez, news: bez, vyklid: bez, cur: '' },
      fade: (f: () => void) => f(),
      poSmrti: () => false
    };
  for (const k of ['xp', 'look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'pass', 'oblecParty']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  return { G, c, city, zpravy };
}
const stroj = (t: string, vag: string[] = [], o: Partial<Auto> = {}): Auto =>
    ({ id: 'zk' + t, t, kde: S.city, st: 90, nak: [], up: [], vag, ...o }) as Auto,
  /** hráč sedí uvnitř vlaku */ uvnitr = (vag: string[], t = 'parni', o: Partial<Auto> = {}) => {
    const a = stroj(t, vag, o);
    S.auta = [a] as any;
    S.vlak = { a: a.id } as any;
    vlakU(a, S.city);
    return a;
  },
  clovek = (id: string, o: object = {}) =>
    ({ id, name: id + ' Zkušební', lvl: 5, ver: 50, mood: 1, rysy: [], dov: {}, job: 'hleda', eq: {}, ...o }) as any;

// ═════════ 1. vlak drží pohromadě: mezi stroji ani vagony není mezera a nikdo nikomu nevjede do čela ═════════
/** Rozsah tvaru podél vlaku v pásu výšek `y` a vzdáleností od osy `z`: kusy, mezi kterými je vidět skrz. */
function pas(g: GB, y0: number, y1: number, z0: number, z1: number) {
  const L: [number, number][] = [],
    P = g.pos;
  for (let i = 0; i < P.length; i += 9) {
    const x = [P[i], P[i + 3], P[i + 6]],
      y = [P[i + 1], P[i + 4], P[i + 7]],
      z = [P[i + 2], P[i + 5], P[i + 8]].map(Math.abs);
    if (Math.max(...y) < y0 || Math.min(...y) > y1 || Math.min(...z) > z1 || Math.max(...z) < z0) continue;
    L.push([Math.min(...x), Math.max(...x)]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const o: [number, number][] = [];
  for (const q of L) {
    const p = o.at(-1);
    if (p && q[0] <= p[1] + 1e-4) p[1] = Math.max(p[1], q[1]);
    else o.push([...q]);
  }
  return o;
}
const LOKY = Object.keys(TAH),
  O3 = { on: true, st: 90, bezKoleji: true };
for (const t of LOKY) {
  const g = new GB(1),
    [a, b] = SAMA[t];
  AUTA3D[t](g, g.r, { ...O3, up: [], jen: true } as any);
  // háky přesahují schválně, ale nárazníky musí být přesně tam, kde s nimi vlak počítá
  const q = pas(g, 0.8, 1.25, 0.6, 1.2);
  over(
    q.length && Math.abs(q[0][0] - a) < 0.05 && Math.abs(q.at(-1)![1] - b) < 0.05,
    `${t}: stroj sahá od ${q[0]?.[0].toFixed(2)} do ${q.at(-1)?.[1].toFixed(2)}, počítá se s ${a} až ${b}`
  );
}
const VAGY = [['sluzba'], VAGONY.map(v => v.id), [...VAGONY.map(v => v.id)].reverse()];
for (const t of LOKY)
  for (const up of [[], ...LOKY.flatMap(k => [[`k:${k}`], [`k:${k}`, `k:${k}`], [`z:${k}`]])])
    for (const vag of up.length ? VAGY.slice(0, 1) : VAGY) {
      const g = new GB(1),
        [zad] = celyVlak(g, t, vag, { ...O3, up }),
        q = pas(g, 0.4, 2.2, 0, 1.3),
        dira = q.slice(1).map((x, i) => x[0] - q[i][1]),
        [z] = rozmeryVlaku(t, vag, up);
      over(Math.max(0, ...dira) < 0.05, `${t} ${up.join()} ${vag.length} vagonů: mezera ${Math.max(...dira).toFixed(2)} m`);
      over(
        blizko(-zad, z, 0.01) && Math.abs(q[0][0] - zad) < 0.25,
        `${t} ${up.join()}: vlak končí na ${q[0][0].toFixed(2)}, počítá se s ${zad.toFixed(2)} a ${(-z).toFixed(2)}`
      );
      over(q[0][0] < -zadStroje(t), `${t} ${up.join()}: za strojem nic není`);
    }
// uvnitř: přechod mezi vagony je zakrytý a užší než vagon, dveře na sebe navazují
for (const V of [['sluzba'], ['sluzba', 'spaci'], VAGONY.map(v => v.id)]) {
  const { radek, kraj, doors } = pudorysVlaku(V);
  over(
    radek.length === MUSTEK + V.length * VAG_L + (V.length - 1) * MUSTEK && kraj.length === radek.length,
    `půdorys ${V.length} vagonů má ${radek.length} metrů`
  );
  over(doors.length === 1 + 1 + (V.length - 1) * 2 && new Set(doors).size === doors.length, `půdorys ${V.length} vagonů: dveří ${doors.length}`);
  for (let i = 0; i < V.length; i++) {
    over(new Set(radek.slice(zacatek(i), zacatek(i) + VAG_L)).size === 1, `${V[i]}: vagon není vcelku`);
    if (i < V.length - 1) over(kraj.slice(zacatek(i) + VAG_L, zacatek(i + 1)) === 'XX', `za vagonem ${V[i]} je místo přechodu chodník`);
  }
}

// ═════════ 2. čísla u vagonů platí: každý dá přesně to, co má napsané, a nic navíc ═════════
/** Co vagony změní proti vlaku bez nich, změřeno pravidly hry. */
const MERI: Record<keyof Dava, (v: string[]) => number> = {
  bedny: v => kapacita(stroj('parni', v)) - kapacita(stroj('parni')),
  nadrz: v => volnoNa(stroj('parni', v), 'ropa') - volnoNa(stroj('parni', v), 'srot'),
  cest: v => cestujici(v, 'leningrad', 'moskva', 100, 0).mist,
  jizdne: v => {
    const q = (L: string[]) => cestujici(L, 'leningrad', 'moskva', 1e6, 0).rub;
    return (
      Math.round(
        (q(['spaci', ...v]) / Math.max(1, q(['spaci', ...v.map(x => (VAG[x].d.cest ? x : 'sluzba'))].filter(x => x !== 'sluzba' || !v.length))) - 1) *
          100
      ) || 0
    );
  },
  parta: v => ((S.auta = [stroj('parni', v)] as any), mistVeVlaku()),
  ruce: v => D.chybiRuce('kolos', []) - D.chybiRuce('kolos', v),
  odp: v => {
    // stejná minuta ve vlaku s vozem a bez něj
    const ub = (L: string[]) => (uvnitr(L), Game.prototype.tok.call(Object.assign(G0, { warmFlow: () => 0 }), {})[3]);
    return Math.round((ub(['sluzba']) - ub(v)) * 60 * 100) / 100;
  },
  koupel: v => (uvnitr(v), (S.nrg = 20), delete (S as any).den, P.koupel(G0), S.nrg - 20),
  syti: v => (uvnitr(v), Math.round((sytiV() - 1) * 100)),
  nalada: v => {
    const a = uvnitr(v);
    S.parta = [clovek('p', { mood: 0 })];
    P.dnyVeVlaku(a, 1440, bez);
    return Math.round(S.parta[0].mood * 100) / 100;
  },
  zel: v => {
    let k = 0;
    P.dnyVeVlaku(uvnitr(v), 1440, (_, m) => (k += m));
    return k;
  },
  oprava: v => {
    const a = uvnitr(v, 'parni', { st: 40 });
    P.dnyVeVlaku(a, 1440, bez);
    return Math.round((a.st - 40) * 100) / 100;
  },
  teplo: v => SV.teploV(stroj('parni', v)) - SV.teploV(stroj('parni')),
  proud: v => (uvnitr(v), +P.proudTu()),
  noc: v => Math.round((1 - SV.nocVlaku(stroj('parni', v)) / SV.nocVlaku(stroj('parni'))) * 100),
  lupici: v => Math.round((1 - SV.kolikV(stroj('parni', v)) / SV.kolikV(stroj('parni'))) * 100),
  rany: v => Math.round((1 - SV.zivotV(stroj('parni', v)) / SV.zivotV(stroj('parni'))) * 100),
  vcas: v => +SV.vcas(stroj('parni', v)),
  nocni: v => +SV.oslni(stroj('parni', v)),
  proraz: v => SV.prorazV(stroj('parni', v)) - SV.prorazV(stroj('parni')),
  trat: v => Math.round((1 - SV.kolejeV(stroj('parni', v))) * 100)
};
let G0: any;
const pouzite = new Set<string>();
for (const v of VAGONY) {
  for (const k of Object.keys(MERI) as (keyof Dava)[]) {
    if (k === 'jizdne') continue;
    ({ G: G0 } = nova());
    const m = MERI[k]([v.id]),
      ma = v.d[k] || 0;
    if (ma) pouzite.add(k);
    over(blizko(m, ma, 0.011), `${v.cs}: ${k} má napsané ${ma}, hra dá ${m}`);
  }
  // jízdné: stejní cestující, jen s pohodlím navíc
  {
    const q = (L: string[]) => cestujici(L, 'leningrad', 'moskva', 1e6, 0),
      a = q(['spaci']),
      b = q(['spaci', v.id]);
    if (v.d.jizdne) pouzite.add('jizdne');
    over(
      blizko(b.rub / b.n / (a.rub / a.n), (1 + ((VAG.spaci.d.jizdne || 0) + (v.d.jizdne || 0)) / 100) / (1 + (VAG.spaci.d.jizdne || 0) / 100), 1e-4),
      `${v.cs}: jízdné`
    );
  }
  // a hráč to vidí: číslo na kartě je to z pravidel, a každý vagon aspoň něco dá
  const L = prinosy(v.id);
  over(L.length > 0, `${v.cs}: v obchodě není napsané, k čemu je`);
  over(
    L.length === Object.keys(v.d).length + Object.keys(v.st || {}).length,
    `${v.cs}: na kartě chybí ${Object.keys(v.d).length + Object.keys(v.st || {}).length - L.length} vlastnost`
  );
  for (const [k, m] of Object.entries(v.d))
    if (!['vcas', 'nocni', 'proud'].includes(k))
      over(
        L.some(p => p[1].replace(/[^\d,]/g, '').replace(',', '.') === String(m)),
        `${v.cs}: ${k} ${m} není na kartě: ${L.map(p => p[1]).join(' ')}`
      );
  over(
    L.every(p => p[2] && p[3]),
    `${v.cs}: vlastnost bez vysvětlení`
  );
}
over(
  Object.keys(MERI).every(k => pouzite.has(k)),
  `tohle žádný vagon nedává: ${Object.keys(MERI).filter(k => !pouzite.has(k))}`
);
// co se sčítá, to se sčítá, a co jen zlepšuje, to nejde přes strop
{
  ({ G: G0 } = nova());
  over(MERI.bedny(['nakladni', 'nakladni', 'nakladni']) === 3 * VAG.nakladni.d.bedny!, 'tři nákladní vagony neuvezou třikrát tolik');
  for (const k of ['noc', 'lupici', 'rany', 'trat'] as (keyof Dava)[]) {
    const v = VAGONY.find(q => q.d[k])!,
      jeden = MERI[k]([v.id]),
      tri = MERI[k]([v.id, v.id, v.id]);
    over(tri > jeden && tri < 100, `${k}: tři vagony ${v.cs} dají ${tri} %`);
  }
}
// tekutiny jdou napřed do cisterny a místo v ostatních vagonech neberou; přes strop se nedostanou
{
  nova();
  const cist = VAGONY.find(v => v.d.nadrz)!.id,
    a = stroj('parni', [cist, 'nakladni']),
    kap = kapacita(a);
  over(volnoNa(a, 'ropa') === kap + VAG[cist].d.nadrz!, `do prázdného vlaku s cisternou se vejde ${volnoNa(a, 'ropa')}`);
  a.nak = [kusy('ropa', Math.floor(VAG[cist].d.nadrz! / objem('ropa')))];
  over(zabira(a) < 1 && volnoNa(a, 'srot') > kap - 1, `plná cisterna ubrala ${zabira(a)} beden vagonům`);
  a.nak.push(kusy('ropa', Math.floor(kap / objem('ropa'))));
  over(volnoNa(a, 'ropa') < 2 && volnoNa(a, 'srot') < 2, 'plný vlak není plný');
}

// ═════════ 3. pořízení: levnější cesta je opravdu levnější a na strojích se nedá točit peníze ═════════
const cenaMat = (L: [string, number][]) => L.reduce((a, [i, k]) => a + it(i).val * k, 0),
  NA_KOLEJE = AUTA.filter(a => a.kudy === 'koleje' && a.id !== 'spoj');
for (const id of ['jakutsk', 'moskva', 'vorkuta']) {
  nova(id);
  const C = V_DEPU.map(cenaLok);
  over(
    C.every((c, i) => !i || c > C[i - 1] * 2),
    `${id}: ceny strojů nerostou po krocích: ${C}`
  );
  for (const t of V_DEPU) {
    if (!maDepo(t)) {
      const m = kdeMaji(t);
      over(m && maDepo(t, m), `${id}: ${t} tu nemají a hra neví, kde ano (${m})`);
      continue;
    }
    // první stroj může být rovnou kterýkoliv: nic se nemusí kupovat před ním
    S.auta = [];
    S.rub = cenaDepa(t);
    over(kupLok(t) === 'ok' && S.rub === 0 && S.auta!.length === 1, `${id}: ${t} za ${cenaDepa(t)} nejde koupit jako první, zbylo ${S.rub}`);
    const a = S.auta![0] as Auto;
    over(!sVozem(t).length || a.vag?.length, `${id}: v ${t} se nedá jet uvnitř`);
    over(D.vykupAuta(a) < cenaDepa(t), `${id}: ${t} za ${cenaDepa(t)} vykoupí za ${D.vykupAuta(a)}`);
    over(kupLok(t) !== 'ok', `${id}: ${t} dali zadarmo`);
  }
}
for (const v of VAGONY) over(vykupVagonu(v.id) < v.cena, `${v.cs}: koupit za ${v.cena} a prodat za ${vykupVagonu(v.id)}`);
for (const d of NA_KOLEJE) {
  nova();
  const vrak = { id: 'v', t: d.id, kde: S.city, st: 5, nak: [], up: [], vrak: 1 } as unknown as Auto,
    mat = cenaMat(D.cenaVraku(vrak)),
    novy = V_DEPU.includes(d.id) ? cenaDepa(d.id) : 1e6;
  over(mat > 0 && mat < novy * 0.3, `${d.cs}: oprava vraku stojí ${Math.round(mat)}, nový ${novy}`);
  // na kolejích ho opraví i ten, kdo má jen to, co je napsané
  S.auta = [vrak] as any;
  S.store = D.cenaVraku(vrak).map(([i, k]) => kusy(i, k));
  const r = D.opravVrak(nova0(), vrak);
  over(r === 'ok' && !(vrak as any).vrak && S.store.every(s => !s.n), `${d.cs}: s přesným materiálem oprava nejde: ${r} ${J(S.store)}`);
}
function nova0(): any {
  return { pass: bez, poSmrti: () => false, xp: bez, ui: { toast: bez, hud: bez }, checkGoals: bez, save: bez, c: S.cities[S.city] };
}
// další lokomotiva: připojit, odpojit a prodat nesmí vydělat, stroj po odpojení zůstane stejný a vlak neztratí vagony
for (const t of ['parni', 'vlak', 'kolos'])
  for (const k of Object.keys(TAH_NAVIC)) {
    nova();
    const a = stroj(t, ['sluzba', 'spaci', 'nakladni']),
      x = stroj(k, [], { id: 'druhy', jm: 'Druhá', up: [] });
    delete x.vag;
    S.auta = [a, x] as any;
    const tah = vagTah(a),
      suma = D.vykupAuta(a) + D.vykupAuta(x),
      byl = J({ t: x.t, st: x.st, jm: x.jm });
    pripojLok(a, x);
    over(S.auta!.length === 1 && a.lok?.length === 1 && vagTah(a) === tah + TAH_NAVIC[k], `${t} + ${k}: utáhne ${vagTah(a)}, sám ${tah}`);
    over(D.vykupAuta(a) <= suma + 5, `${t} + ${k}: spojené vykoupí za ${D.vykupAuta(a)}, zvlášť za ${suma}`);
    over(odpojLok(a, 0, 'zas') === '' && S.auta!.length === 2, `${t} + ${k}: nejde odpojit`);
    const z = S.auta![1] as Auto;
    over(J({ t: z.t, st: z.st, jm: z.jm }) === byl && !a.lok && a.vag!.length === 3, `${t} + ${k}: po odpojení je z něj ${J(z)}`);
  }
over(MAX_LOK >= 3, 'souprava nesmí mít víc lokomotiv');

// ═════════ 4. staré stroje v depech: v každém kraji, každý jinde, a na mapě jsou, jen dokud tam hráč nebyl ═════════
for (const seed of [3, 171995, 88112])
  for (const k of Object.keys(KRAJ)) {
    const start = KRAJ[k].start;
    if (!start || !MESTO[start]) continue;
    S.seed = seed;
    const p = K.depo(k),
      d = K.depoD(k);
    if (!Object.values(MESTO).some(c => c.kraj === k && c.id !== start && K.naTrati(c.id))) continue;
    over(p && K.naTrati(p) && MESTO[p].kraj === k && p !== start, `${k}: stará pára stojí v ${p}`);
    over(!d || (d !== p && d !== start && K.naTrati(d) && MESTO[d].kraj === k), `${k}: diesel stojí v ${d}, pára v ${p}`);
    over(K.depo(k) === p && K.depoD(k) === d, `${k}: stroj se přestěhoval`);
  }
{
  nova();
  const p = K.depo('jakut')!,
    d = K.depoD('jakut');
  over(!D.vrakyVim().length, 'o stroji v depu se ví dřív, než to někdo řekl');
  K.ptejSeNaDepo();
  over(
    D.vrakyVim(p).some(a => a.t === 'parni'),
    'na nádraží neřeknou, kde stojí stará pára'
  );
  if (d) {
    over(!D.vrakyVim(d).length, 'o dieselu se ví moc brzo');
    S.auta = [stroj('parni', ['sluzba'])] as any;
    over(
      D.vrakyVim(d).some(a => a.t === 'vlak'),
      'o dieselu neřeknou ani tomu, kdo jezdí parou'
    );
  }
  const V = D.vrakyVim();
  over(new Set(V.map(a => a.kde + a.t)).size === V.length, `stroj je v seznamu dvakrát: ${V.map(a => a.kde + a.t)}`);
  // kdo tam dojel, vidí skutečný stroj a řeči přestanou
  for (const [m, t] of [[p, 'parni'], ...(d ? [[d, 'vlak']] : [])]) {
    S.cities[m] = mesto(m, 5511).c;
    S.city = m;
    const V = D.vrakyTu();
    over(
      V.some(a => a.t === t && a.vrak),
      `${m}: v depu ${t} nestojí, jen ${V.map(a => a.t)}`
    );
    over(!D.vrakyVim(m).length, `${m}: v městě samém je stroj pořád „jinde“`);
    S.city = 'jakutsk';
    over(D.vrakyVim(m).filter(a => a.t === t).length === 1, `${m}: po návratu je ${t} na mapě ${D.vrakyVim(m).filter(a => a.t === t).length}×`);
  }
}

// ═════════ 5. celá trať dopředu: kolik je rozbité, co to stojí a kdy je hotovo ═════════
for (const id of ['jakutsk', 'vorkuta', 'moskva', 'novosibirsk'].filter(m => MESTO[m] && K.naTrati(m))) {
  nova(id);
  S.rub = 0;
  const L = K.smery(id);
  over(L.length === K.sousedi(id).length && L.length > 0, `${id}: směrů ${L.length}`);
  for (const T of L) {
    over(T[0] === id && T.every((m, i) => !i || K.sousedi(T[i - 1]).includes(m)), `${id}: linka na sebe nenavazuje ${T}`);
    S.prace = [];
    S.trate = [];
    const vse = K.celaTrat(T),
      c = K.cenaVice(vse.U);
    over(vse.n === T.length - 1 && vse.U.length === vse.n && !vse.prace.length, `${T}: úseků ${vse.n}, rozbitých ${vse.U.length}`);
    const zvlast = new Map<string, number>();
    for (const u of vse.U) for (const [i, k] of K.cenaUseku(...u).co) zvlast.set(i, (zvlast.get(i) || 0) + k);
    over(
      c.co.every(([i, k]) => zvlast.get(i) === k),
      `${T}: cena dohromady ${J(c.co)}`
    );
    over(c.dni === Math.max(...vse.U.map(u => K.cenaUseku(...u).dni)), `${T}: čety pracují vedle sebe, a přesto ${c.dni} dní`);
    // o jediný kus míň: nic se nevezme a řekne se, co chybí
    for (const [bezCeho] of [...c.co, ['rub']] as [string][]) {
      S.store = c.co.map(([i, k]) => kusy(i, i === bezCeho ? k - 1 : k)).filter(s => s.n > 0);
      S.rub = c.mzda - (bezCeho === 'rub' && c.mzda ? 1 : 0);
      if (bezCeho === 'rub' && !c.mzda) continue;
      const pred = J([S.store, S.rub, S.prace]),
        ch = K.chybiVice(vse.U),
        r = K.opravUseky(vse.U);
      over(ch && r !== 'ok' && J([S.store, S.rub, S.prace]) === pred, `${T}: bez jednoho kusu ${bezCeho}: „${ch}“, ${r}`);
    }
    S.store = c.co.map(([i, k]) => kusy(i, k));
    S.rub = c.mzda;
    over(!K.chybiVice(vse.U) && K.celaTrat(T).na === vse.n, `${T}: s přesným materiálem prý chybí ${K.chybiVice(vse.U)}`);
    over(K.opravUseky(vse.U) === 'ok' && S.rub === 0 && S.store.every(s => !s.n), `${T}: zbylo ${J(S.store)} a ${S.rub} ₽`);
    const po = K.celaTrat(T);
    over(!po.U.length && po.prace.length === vse.n && po.prace.every(p => p.do - 1 - S.t / 1440 <= c.dni), `${T}: na čem se dělá: ${J(po.prace)}`);
    for (const p of [...(S.prace as any[])]) K.hotovyUsek(p.k);
    over(!K.celaTrat(T).U.length && !K.celaTrat(T).prace.length && !K.celaTrat(T).km, `${T}: hotová trať je pořád rozbitá`);
  }
}

// ═════════ 6. ve vlaku se jí a pije samo ═════════
for (const [jak, inv, vlak, sni] of [
  ['jídlo v nákladu', [], [['tusonka', 6]], true],
  ['jídlo jen v batohu', [['tusonka', 6]], [], true],
  ['nic k jídlu', [], [], false],
  ['jen zamčené', [], [['tusonka', 6]], false]
] as [string, [string, number][], [string, number][], boolean][]) {
  const { G } = nova(),
    a = uvnitr(['sluzba']);
  S.inv = inv.map(q => kusy(...q));
  a.nak = S.store = vlak.map(q => kusy(...q));
  if (jak === 'jen zamčené') S.zamky = ['tusonka'];
  S.food = 5;
  S.water = 5;
  P.palubaKus(G, 30);
  over(S.water >= P.PIT, `${jak}: žízeň ${S.water}, i když je ve vlaku samovar`);
  over(sni ? S.food >= P.JIST : S.food === 5, `${jak}: sytost ${S.food}`);
  over(
    (has(S.inv, 'tusonka') + has(a.nak, 'tusonka') < 6 && jak !== 'nic k jídlu') === sni,
    `${jak}: konzerv zbylo ${has(S.inv, 'tusonka') + has(a.nak, 'tusonka')}`
  );
  // odhad předem říká totéž
  const v = [5, 5, 50];
  P.palubaOdhad(G, [])(v);
  over(v[1] >= P.PIT, `${jak}: odhad čeká žízeň ${v[1]}`);
}
{
  // kdo je najedený, tomu zásoby zůstanou; a mimo vlak se nejí samo
  const { G } = nova(),
    a = uvnitr(['sluzba']);
  a.nak = S.store = [kusy('tusonka', 6)];
  S.food = 80;
  S.water = 90;
  P.palubaKus(G, 30);
  over(has(a.nak, 'tusonka') === 6 && S.food === 80 && S.water === 90, 'najedený hráč jí dál');
  S.vlak = undefined;
  S.city = 'jakutsk';
  S.food = 5;
  P.palubaKus(G, 30);
  over(S.food === 5, 'mimo vlak se jí samo');
}
{
  // koupel jen jednou za den
  const { G } = nova(),
    v = VAGONY.find(q => q.d.koupel)!;
  uvnitr([v.id]);
  S.nrg = 10;
  P.koupel(G);
  const po = S.nrg;
  P.koupel(G);
  over(po > 10 && S.nrg === po && S.warm === 100, `koupel: ${po}, podruhé ${S.nrg}`);
}

// ═════════ 7. náklad: doma se vyloží, na cestu se doplní ═════════
{
  nova();
  const a = stroj('parni', ['sluzba', 'nakladni'], {
    nak: [kusy('srot', 30), kusy('uhli', 50), kusy('tusonka', 5), kusy('ocel', 7), kusy('obvaz', 2)]
  });
  S.auta = [a] as any;
  S.zamky = ['obvaz'];
  over(N.kVylozeniN(a) === 37 && N.vyloz(a) === 37, `k vyložení je ${N.kVylozeniN(a)} kusů`);
  over(
    has(S.store, 'srot') === 30 &&
      has(S.store, 'ocel') === 7 &&
      has(a.nak, 'uhli') === 50 &&
      has(a.nak, 'tusonka') === 5 &&
      has(a.nak, 'obvaz') === 2,
    `po vyložení ve vlaku ${J(a.nak)}`
  );
  over(N.vyloz(a, true) > 0 && !has(a.nak, 'uhli'), 'vyložit všechno nechá uhlí ve vlaku');
  // cestou ani v cizím městě se nemá kam vykládat
  a.nak = [kusy('srot', 9)];
  a.kde = 'aldan';
  over(!N.vyloz(a) && has(a.nak, 'srot') === 9, 'vyložilo se na dálku');
}
for (const z of ['pal', 'jidlo', 'trat'] as N.Zasoba[]) {
  nova();
  const a = stroj('parni', ['sluzba', 'nakladni']);
  S.auta = [a] as any;
  S.store = [kusy('uhli', 4000), kusy('tusonka', 300), kusy('ocel', 300), kusy('prkna', 300), kusy('hrebiky', 300)];
  const pred = N.vydrzi(a, z),
    kolik = N.dopln(a, z),
    po = N.vydrzi(a, z),
    chce = { pal: 500, jidlo: 3, trat: 100 }[z];
  over(kolik > 0 && po - pred >= chce * 0.98, `${z}: doplnění přidá ${po - pred}, slibuje ${chce}`);
  // plný vlak se nepřeplní
  a.nak.push(kusy('srot', Math.floor(volnoNa(a, 'srot') / objem('srot'))));
  N.dopln(a, z);
  over(zabira(a) <= kapacita(a) + 0.01, `${z}: přeplněno ${zabira(a)} z ${kapacita(a)}`);
}
// jede se z domova zevnitř vlaku: palivo i jídlo na cestu se samy naloží ze skladu města
{
  const { c } = nova();
  c.sklad = [kusy('uhli', 900), kusy('tusonka', 60)];
  S.store = c.sklad;
  S.trate = K.useky().map(([a, b]) => K.klicTrati(a, b));
  const a = uvnitr(['sluzba', 'nakladni']);
  a.nak = S.store = [];
  const p = D.planCesty({ c, domaci: () => [], power: () => 1, haldyU: () => [] } as any, 'aldan', a, undefined, true),
    q = D.nalozit(a, p);
  over(!p.ne && !q.ne && q.L.some(x => x[0] === 'uhli') && q.L.some(x => it(x[0]).food), `z domova se nenaloží: ${p.ne} ${J(q)}`);
  D.naloz(a, q.L);
  over(
    q.L.every(([i, k]) => has(a.nak, i) === k && has(c.sklad!, i) === (i === 'uhli' ? 900 : 60) - k),
    `naloženo ${J(a.nak)}, doma ${J(c.sklad)}`
  );
}

// ═════════ 8. kdo jede se mnou: místo v partě jde uvolnit odkudkoliv a nikdo se přitom neztratí ═════════
const lidi = () =>
  [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew || [])]
    .map(q => q.id)
    .sort()
    .join();
for (const kde of ['doma', 've vlaku doma', 've stojícím vlaku jinde', 'za jízdy'])
  for (const nacist of [false, true]) {
    let { G, c } = nova();
    S.parta = [clovek('oleg', { eq: { telo: kusy('vatnik', 1) } })];
    c.crew = [clovek('anna')];
    if (kde !== 'doma') {
      const a = uvnitr(['sluzba']);
      if (kde !== 've vlaku doma') vlakU(a, 'aldan');
      if (kde === 'za jízdy')
        S.vlak!.j = { od: 'jakutsk', kam: 'aldan', t0: S.t - 60, t1: S.t + 600, km: 500, pres: ['jakutsk', 'aldan'], ud: [], vc: 1 } as any;
    }
    if (nacist) zTextuSem();
    const vsichni = lidi(),
      oleg = S.parta[0],
      Z = zaKoho();
    // ve vlaku je hráč doma všude, i na druhém konci Svazu
    G.isHome = () => true;
    over(Z.length === 1 && Z[0].q === oleg && Z[0].jak === 'domu', `${kde}: místo uvolní ${J(Z.map(z => [z.q.id, z.jak]))}`);
    uvolniMisto(G, Z[0]);
    over(!S.parta.length && S.cities.jakutsk.crew.some(q => q.id === 'oleg') && lidi() === vsichni, `${kde}: po poslání domů ${lidi()}`);
    over(S.cities.jakutsk.crew.find(q => q.id === 'oleg')!.eq?.telo, `${kde}: domů došel bez kabátu`);
    // vzít zpátky jde z domova a z vlaku, který doma stojí; odjinud ne
    const anna = S.cities.jakutsk.crew.find(q => q.id === 'anna')!,
      ne = procNejde(G, anna),
      ma = kde === 'doma' || kde === 've vlaku doma';
    over(!ne === ma, `${kde}: vzít s sebou: „${ne}“`);
    if (ma) {
      over(vem(anna) && S.parta.length === 1 && lidi() === vsichni, `${kde}: po přibrání ${lidi()}`);
      over(/Místo přidá/.test(procNejde(G, S.cities.jakutsk.crew[0])), `${kde}: do plné party se vejde další`);
      over(!vem(S.cities.jakutsk.crew[0]) && S.parta.length === kolikParty(), `${kde}: parta je větší, než smí`);
    }
  }
function zTextuSem() {
  const t = J(S);
  setS(zTextu(t) as any);
}
{
  // plno je i doma: nový člověk může vystřídat kohokoliv, ale ten pak odejde nadobro
  const { G, c } = nova();
  S.parta = [clovek('oleg')];
  while (volnoJmen() > 0) c.crew.push(clovek('d' + c.crew.length));
  const Z = zaKoho(),
    bylo = lidi().split(',').length;
  over(Z.length === bylo && Z.every(z => z.jak === 'pryc'), `při plném domě: ${J(Z.map(z => z.jak))}`);
  uvolniMisto(G, Z[0]);
  over(volnoJmen() === 1 && !S.parta.length, `po odchodu je volno ${volnoJmen()}`);
  // kdo nemá domov, nemá koho kam poslat
  nova();
  S.parta = [clovek('oleg')];
  S.dom = undefined as any;
  for (const x of Object.values(S.cities)) x.base = { ...x.base, b: -1 };
  over(
    zaKoho().every(z => z.jak === 'pryc'),
    'bez domova někdo jde domů'
  );
}
{
  // kasárenský vůz přidá místa; když ho hráč prodá, nikdo nezmizí, jen se už nikdo nepřidá
  const { G, c } = nova(),
    v = VAGONY.find(q => q.d.parta)!,
    a = stroj('parni', ['sluzba', v.id]);
  S.auta = [a] as any;
  const max = kolikParty();
  c.crew = [clovek('x')];
  while (S.parta.length < max) S.parta.push(clovek('p' + S.parta.length));
  const kdo = lidi();
  odpoj(a, 1);
  over(
    kolikParty() === max - v.d.parta! && lidi() === kdo && S.parta.length === max,
    `po prodeji kasáren: míst ${kolikParty()}, jede ${S.parta.length}`
  );
  over(procNejde(G, c.crew[0]) && !vem(c.crew[0]), 'přes limit se dá přibrat další');
  over(domu(G, S.parta[0]) && S.parta.length === max - 1, 'přes limit nejde nikoho poslat domů');
}

// ═════════ 9. přeskládat vlak: v každém vagonu zůstane, co v něm stálo ═════════
for (const nacist of [false, true]) {
  nova();
  const V = ['sluzba', 'spaci', 'jidelni', 'nakladni'];
  let a = uvnitr([...V], 'vlak');
  if (nacist) (zTextuSem(), (a = S.auta![0] as Auto));
  const kde = () => {
      const o: Record<string, string> = {};
      for (const [i, v] of a.vag!.entries())
        o[v] = (a.ves!.puts['0/0/0/1'] as any[])
          .filter(p => p.x >= 8 + zacatek(i) && p.x < 8 + zacatek(i) + VAG_L)
          .map(p => `${p.k}:${(p.x - zacatek(i)).toFixed(1)}:${p.z.toFixed(1)}`)
          .sort()
          .join();
      return o;
    },
    pred = kde();
  over(Object.values(pred).every(Boolean), `ve vlaku je prázdný vagon: ${J(Object.keys(pred).filter(k => !pred[k]))}`);
  presun(a, 0, 3);
  presun(a, 2, 1);
  over(J(Object.entries(kde()).sort()) === J(Object.entries(pred).sort()), 'po přeskládání je zařízení jinde');
  const kam = odpoj(a, a.vag!.indexOf('spaci'));
  over(kam.includes(-1) && a.vag!.length === 3, 'odpojený vagon zůstal');
  const po = kde();
  over(
    ['sluzba', 'jidelni', 'nakladni'].every(k => po[k] === pred[k]),
    'po odpojení se zařízení posunulo'
  );
}

// ═════════ 10. podlaha vlaku je v každém kraji stejně vysoko, ať pod ní koleje nelítají ═════════
const vysky = new Set<number>();
for (const k of Object.keys(KRAJ)) {
  const id = [
    KRAJ[k].start,
    ...Object.values(MESTO)
      .filter(c => c.kraj === k)
      .map(c => c.id)
  ].find(m => MESTO[m] && K.naTrati(m));
  if (!id) continue;
  nova('jakutsk');
  S.cities[id] ||= Game.fresh(id, 77, 1, KRAJ[k].biome, { kraj: k, vel: velikost(MESTO[id]) } as any);
  S.city = id;
  const a = uvnitr(['sluzba', 'spaci']),
    E = postav(S.cities[S.city] || a.ves!, false),
    b = E.blds.find(q => q.kind === ('souprava' as any));
  over(b, `${k}: vlak se nepostavil`);
  if (b) vysky.add(b.y0 || 0);
}
over(vysky.size === 1 && vysky.has(0), `podlaha vlaku je podle kraje různě vysoko: ${[...vysky]}`);

// ═════════ 11. teplo ve vagonech: mapa slibuje totéž, co je pak uvnitř, a každé topení je opravdu znát ═════════
{
  const nahore = SV.teploVoze({ t: 'parni', up: [], vag: ['sluzba'] }, -40, true);
  for (const [up, vag, o] of [
    [['kamna'], ['sluzba'], 14],
    [['kamna2'], ['sluzba'], 24],
    [['kamna3'], ['sluzba'], 34],
    [[], ['sluzba', 'elektrarna'], VAG.elektrarna.d.teplo]
  ] as [string[], string[], number][])
    over(
      blizko(SV.teploVoze({ t: 'parni', up, vag }, -40, true) - nahore, o),
      `${up.join() || vag[1]}: ve vagonech přidá ${SV.teploVoze({ t: 'parni', up, vag }, -40, true) - nahore}, má ${o}`
    );
  over(blizko(SV.teploVoze({ t: 'parni', up: [], vag: ['sluzba'] }, -40, true) - SV.teploVoze({ t: 'parni', up: [], vag: ['sluzba'] }, -40, false), AUT.parni.teplo), 'kotel za jízdy nehřeje'); // prettier-ignore
}
for (const t of ['parni', 'vlak', 'obrneny', 'kolos'])
  for (const den of [3, 17])
    for (const up of [[], ['kamna2'], ['kamna3']])
      for (const uhli of [0, 60]) {
        const { G, c } = nova();
        S.t = den * 1440 + 700;
        c.lidi = 4;
        S.trate = [K.klicTrati('jakutsk', 'aldan')];
        const a = uvnitr(['sluzba', 'spaci'], t, {
          up: [...up] as any,
          nak: [
            { i: AUT[t].pali![0], n: 400 },
            { i: 'tusonka', n: 40 }
          ] as any
        });
        S.store = a.nak;
        const jak = `${t} den ${den} ${up.join() || 'bez topení'} uhlí do kamen ${uhli}`,
          p = D.planCesty(G, 'aldan', a);
        over(
          !p.ne && p.vuz != null && p.zima === 0 && D.dopad(p).mraz === 0,
          `${jak}: na mapě ${p.ne || ''} ve vagonech ${p.vuz} chybí ${p.zima} stojí ${D.dopad(p).mraz}`
        );
        // stejná cesta uvnitř: palivo pro stroj je zaplacené, do kamen zbývá jen `uhli`
        Object.assign(G, { fireNear: () => false, floor: { b: { id: 0 }, sec: 0, f: 0, room: () => null } });
        a.nak.length = 0;
        if (uhli) a.nak.push({ i: 'uhli', n: uhli } as any);
        S.vlak!.j = { od: 'jakutsk', kam: 'aldan', t0: S.t, t1: S.t + 900, km: p.km, pres: p.pres, ud: [], vc: 1 } as any;
        over(G.warmFlow({}) > -0.12, `${jak}: v jedoucím vlaku se mrzne: ${G.warmFlow({}).toFixed(3)} za minutu`);
        S.warm = 80;
        const [, , teplo] = G.odhad(600, {});
        over(teplo > 40, `${jak}: po deseti hodinách jízdy zbylo tepla ${teplo}`);
        // co nestačí stroj, dotopí kamna, a když stačí, nic se nespálí
        topeni(G, 600);
        const spalil = uhli - has(a.nak, 'uhli'),
          treba = SV.teploVoze(a, temp(), true) < 14;
        over(
          uhli ? spalil > 0 === treba : !spalil,
          `${jak}: v kamnech shořelo ${spalil}, ve vagonech ${Math.round(SV.teploVoze(a, temp(), true))} °C`
        );
      }

// ═════════ 12. co se stane ve vlaku, patří k městu, kde vlak stojí: nic se nesmí zapsat do vlaku samotného ═════════
for (const nacist of [false, true]) {
  const { G } = nova();
  const a = uvnitr(['sluzba']);
  over(!D.vrakyTu().length && !(S.auta as any[]).some(q => q.vrak), 've vlaku se objevil vrak');
  G.dluh('lichvar', 100, 5);
  const c = { ...clovek('novak'), vek: 40, vz: 10, zn: [], prani: 'lek', pn: '1' };
  slib(G, c);
  uloz({ ...c, id: 'druhy', name: 'Druhý Zkušební' });
  const umi = AUTA.find(d => d.stavba)!;
  S.inv.push(...(D.cenaStavby(umi).map(([i, n]) => ({ i, n: n + 5 })) as any));
  D.postavVozidlo(G, umi.id);
  // starší hra si takový vrak přinesla uložený
  S.auta!.push({ id: 'stary', t: 'ural', kde: S.city, st: 5, nak: [], up: [], vrak: 1 } as any);
  if (nacist) zTextuSem();
  D.srovnejVlek();
  const bez2 = { auta: S.auta!.map(q => ({ ...q, ves: 0 })), dluhy: S.dluhy, ukoly: S.ukoly, lide: S.lide },
    spatne = Object.entries(bez2).filter(([, q]) => J(q).includes('~vlak'));
  over(!spatne.length, `do vlaku místo do města se zapsalo: ${spatne.map(([k]) => k)}`);
  over(
    S.dluhy!.length === 1 && S.dluhy![0].mesto === 'jakutsk' && S.ukoly!.at(-1)?.mesto === 'jakutsk',
    `dluh ${S.dluhy?.[0]?.mesto}, slib ${S.ukoly?.at(-1)?.mesto}`
  );
  over(S.auta!.find(q => q.id === 'stary')?.kde === 'jakutsk', 'starý vrak zůstal zapsaný ve vlaku');
  void a;
}

console.log(zle ? `${zle} chyb z ${n}` : `vlaky drží pohromadě a čísla sedí: ${n} situací`);
if (zle) process.exitCode = 1;
