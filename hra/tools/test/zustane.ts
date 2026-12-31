// Co hráč udělá, to je vidět a platí: dary v metru, vozík za Inženýrem, překladiště, osady, noční opravy, boršč a jídlo na cestu.
import { konec, nova, osoba, over, pocet, presun, sestava } from './svet';
import { S, add, dayN, kusy, mk } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import { STANICE_M, TUNELY } from '../../src/data/moskva-metro';
import { JIDLA, BRECKA } from '../../src/data/kuchyne';
import { STAVBY, UZEL } from '../../src/data/vyroba';
import * as THREE from 'three';
import { Floor } from '../../src/world/interior';
import { fStanice, fTunelu } from '../../src/world/moskva-metro';
import { DARY_M, NAVIC_SEDI, stopyDaru } from '../../src/world/moskva-dary';
import { maNosic } from '../../src/world/nosic';
import { audio } from '../../src/audio/audio';
import * as MM from '../../src/game/moskva-metro';
import * as T from '../../src/game/moskva-tunely';
import { bylM, mos } from '../../src/game/moskva';
import { poEsusu, prijdesO } from '../../src/game/hrnec';
import { dejUc } from '../../src/game/ucinky';
import { planCesty } from '../../src/game/doprava';
import { porciZaDen, setriParta } from '../../src/game/naklad';
import { porceLidi } from '../../src/game/domov';
import { dozen } from '../../src/game/cestuj';
import { VYNOS } from '../../src/game/vynosy';
import { chybiNaOpravy, nocniOpravy, type Smer } from '../../src/game/obyvatele';
import { planOprav, rozbite, spravStroje, vydrzStroje, Yard } from '../../src/game/yard';
import { zapomen } from '../../src/game/mesto';
import { auto } from './svet';

const zvuky: string[] = [];
(audio as any).sfx = (k: string) => void zvuky.push(k);

/** Projde tunel do půlky a počká, až tam světlo zhasne. Vrátí značky, které pak hráč vidí. */
function potme(G: any, t: number) {
  const b = G.city.blds.find((q: any) => q.stanic != null),
    F: any = new Floor(b, 0, fTunelu(t), S.seed, { own: new Set(), fixed: {}, kraj: 'moskva' } as any),
    q: any = { s: -1, t, G, F, g: new THREE.Group(), d: {}, lidi: [] };
  Object.assign(G, { floor: F, units: [], lvl: F.lvl, visRooms: new Set(), look2() {}, occu: () => false });
  G.e.lamps = [];
  G.ui.hud = () => {};
  Object.assign(G.me, { px: F.body.x0[0], pz: F.body.x0[1], y: F.y });
  MM.nanecisto(q);
  T.vstupTunelu(q);
  const osa = q.d.tt.osa,
    [x, z] = osa[Math.floor(osa.length / 2)];
  Object.assign(G.me, { px: x, pz: z });
  for (let i = 0; i < 300 && S.torch; i++) T.tikTunelu(q, 0.1, true);
  const L = T.znackyTunelu(q);
  T.konecTunelu(q);
  return L;
}
/** Stanice tak, jak ji hráč uvidí, i s pravidly kolem ní. */
function stanice(G: any, s: number) {
  const b = G.city.blds.find((q: any) => q.stanic != null),
    F: any = new Floor(b, 0, fStanice(s), S.seed, { own: new Set(), fixed: {}, kraj: 'moskva' } as any),
    q: any = { s, t: -1, G, F, d: {}, lidi: [] };
  G.floor = F;
  G.units = [];
  G.lvl = F.lvl;
  G.visRooms = new Set(F.rooms.map((r: any) => r.id));
  return { F, q, P: MM.nanecisto(q) };
}
/** Promluví s tím, kdo stanici drží, a projde, co nabízí. */
async function rekni(G: any, { P, q }: any, f: (v: any) => void) {
  G.ui.situace = async ({ s }: any) => s.o.forEach(f);
  await P.mluvKdo(q);
}
const trojuhelniku = (o: any) => {
  let n = 0;
  const h: number[] = [];
  o.traverse((m: any) => {
    const p = m.geometry?.attributes?.position;
    if (p) {
      n += p.count;
      for (let i = 0; i < p.count * 3; i += 97) h.push(Math.round(p.array[i] * 100));
    }
  });
  return n + ':' + h.reduce((a, x) => (a * 31 + x) | 0, 7);
};
{
  // každý dar po sobě něco nechá, hned se to ukáže a nikomu to nepřekáží
  const { G } = nova();
  presun(G, 'moskva');
  G.load();
  G.npc = () => ({});
  mos();
  over(new Set(DARY_M.map(d => d.k)).size === 8, 'darů je ' + DARY_M.length);
  for (const { k, s, t } of DARY_M) {
    delete mos().byl[k];
    const kde = `${STANICE_M[s].cs}, ${k}: `,
      pred = stanice(G, s),
      bez = trojuhelniku(stopyDaru(s, bylM).o),
      byl = structuredClone(mos().byl);
    let nasel = false,
      prestaveno = 0;
    G.enterFloor = () => void prestaveno++;
    await rekni(G, pred, v => {
      if (nasel || !v.dar) return;
      v.ok.fce();
      if ((nasel = bylM(k))) return;
      mos().byl = byl;
    });
    G.enterFloor = () => {};
    over(prestaveno === (k === 'deky' ? 0 : 1), kde + (prestaveno ? 'deky se ušily samy' : 'změna počká na příště'));
    over(nasel, kde + 'dar se nedá předat');
    mos().byl[k] ||= 1;
    const po = stanice(G, s);
    over(trojuhelniku(stopyDaru(s, bylM).o) !== bez, kde + 'na místě se nic nezměnilo');
    over(t.length > 5 && t.length < 50, kde + 'plán neříká, co tam je');
    // ke všem ústím, schodům a lidem se dá dojít stejně jako předtím
    const L = po.F.lvl,
      D = L.dosah(L.ox + 2, L.oz + 9),
      B = po.F.body;
    for (const [j, b] of Object.entries(B) as [string, number[]][])
      if (/^(x\d|esk|plan)/.test(j)) {
        let ok = false;
        for (let a = -2; a <= 2; a++)
          for (let c = -2; c <= 2; c++)
            if (L.in(Math.floor(b[0]) + a, Math.floor(b[1]) + c) && D[L.i(Math.floor(b[0]) + a, Math.floor(b[1]) + c)]) ok = true;
        over(ok, kde + 'nedá se dojít k ' + j);
      }
    // kdo si k daru přisedl, sedí na opravdové židli
    for (const [x, z] of NAVIC_SEDI[k] || [])
      over(
        po.F.puts.some((p: any) => p.k === 'zidle' && Math.abs(p.x - L.ox - x) < 1 && Math.abs(p.z - L.oz - z) < 1),
        kde + 'sedí ve vzduchu'
      );
    // co stojí na stanici, to někomu patří
    for (const b of po.F.puts as any[]) {
      Object.assign(G.me, { px: b.x + 0.5, pz: b.z + 0.5, moving: false });
      over(!G.kRozebrani().length, kde + 'hráč smí rozebrat ' + b.k);
    }
  }
  // jinde se rozebírá dál
  const dum = G.city.blds.find((b: any) => b.stanic == null && b.floors > 2),
    F: any = new Floor(dum, 0, 1, S.seed, { own: new Set(), fixed: {}, kraj: 'moskva' } as any);
  G.floor = F;
  G.visRooms = new Set(F.rooms.map((r: any) => r.id));
  over(
    F.puts.some((b: any) => (Object.assign(G.me, { px: b.x + 0.5, pz: b.z + 0.5 }), G.kRozebrani().length > 0)),
    'v domě už nejde rozebrat nic'
  );
}
{
  // divadlo: po sedmi svíčkách ticho, jinak se tleská
  const { G } = nova();
  presun(G, 'moskva');
  G.load();
  G.npc = () => ({});
  for (const n of [0, 3, 6, 7]) {
    mos().maj = {} as any;
    for (let c = 0; c < n; c++) mos().maj[c] = 3;
    S.dnes = {} as any;
    zvuky.length = 0;
    let hralo = false;
    await rekni(G, stanice(G, 6), v => /představení/.test(v.cs) && ((hralo = true), v.ok.fce()));
    over(hralo, 'loutky nehrají');
    over(zvuky.includes('potlesk') === n < 7, `po ${n} věžích ${n < 7 ? 'nikdo netleská' : 'se tleská'}`);
  }
}
{
  // Volokolamská: odkud se nedá odjet, tam se dá zavolat, a co se rozsvítí, tam stojí vlak
  const { G } = nova();
  presun(G, 'moskva');
  G.load();
  G.npc = () => ({});
  const znacka = () => {
      const { F } = stanice(G, 10);
      Object.assign(G.me, { px: F.body.jizda[0], pz: F.body.jizda[1] + 2, y: F.y });
      return MM.znackyMetro(G, []).find(m => /drez|metro/i.test(m.l || ''))?.l;
    },
    B = mos().byl;
  TUNELY.forEach((t, i) => (t.a === 10 || t.b === 10) && (mos().tun[i] = 1));
  over(znacka() === 'Přivolat drezínu' && !MM.stojiVolok(), 'potmě u prázdné koleje: ' + znacka());
  B.drez10 = 1;
  over(znacka() === 'Odjezd drezínou' && MM.stojiVolok(), 's drezínou: ' + znacka());
  B.vlaky = 1;
  over(znacka() === 'Odjezd drezínou', 'potmě tu ještě žádné metro nestojí: ' + znacka());
  B.volok = 1;
  over(znacka() === 'Poslední metro', 'po rozsvícení: ' + znacka());
  delete B.drez10;
  over(MM.stojiVolok(), 'po rozsvícení není čím odjet');
}
MM.nanecisto(null);
{
  // v tunelu petrolejka zhasne průvanem, baterka špatným kontaktem
  const { G } = nova();
  presun(G, 'moskva');
  G.load();
  const rec: string[] = [];
  G.ui.float = (_: any, t: string) => void rec.push(t);
  for (const [svetlo, ano, ne] of [
    ['petrolejka', /lamp/i, /baterk|kontakt|zatřást/i],
    ['baterka', /baterk|kontakt|zatřást/i, /lamp/i]
  ] as [string, RegExp, RegExp][])
    for (let t = 0; t < TUNELY.length; t++) {
      if (!['krysy', 'tma'].includes(TUNELY[t].k)) continue;
      rec.length = 0;
      S.eq.svetlo = mk(svetlo);
      S.torch = true;
      S.light = 100;
      (S as any).lamp = 100;
      const L = potme(G, t);
      over(!S.torch, `tunel ${t}, ${svetlo}: světlo nezhaslo`);
      const slova = [...rec, ...L.map(m => m.l)].join(' ');
      over(ano.test(slova) && !ne.test(slova), `tunel ${t}, ${svetlo}: „${slova}“`);
    }
}
{
  // vozík jede za každým, komu ho slíbila cesta nebo schopnost
  const { G } = nova();
  void G;
  for (const [c, u] of [
    [[], []],
    [['inzenyr'], []],
    [[], ['mecNosic']],
    [['inzenyr'], ['mecNosic']]
  ] as [string[], string[]][]) {
    S.cesty = c as any;
    S.umi = u as any;
    over(maNosic() === !!(c.length || u.length), `vozík: ${c} ${u}`);
  }
  // pravidla krajů neslibují nic, co neplatí
  const veta = (id: string) => KRAJE.find(k => k.id === id)!.prav;
  over(!/ponk/.test(veta('stred')) && !/jen v mrazu/.test(veta('zsibir')) && !/nikdo není/.test(veta('vsibir')), 'staré sliby krajů');
  over(!/dvakrát/.test(JSON.stringify(UZEL.mlyn)), 'mlýn slibuje dvojnásobek');
  const [r] = STAVBY.mlyn!.recs!;
  over(r.in[0][0] === 'obili' && r.in[0][1] === 3 && r.n === 4, 'mlýn mele jinak, než říká výzkum');
}
{
  // těžba zrychlí všechno, co těží
  const { G } = nova(),
    Y = G.yard;
  for (const k of ['rypadlo', 'vrt', 'hlubina', 'katr']) {
    const m: any = { id: 1, k, x: 40, z: 40, r: 0, hp: 9, rec: 0, in: {}, out: 0, p: 0 };
    (S as any).vyzN = {};
    const a = Y.tempoStale(m);
    (S as any).vyzN = { n_tezba: 3 };
    over(Y.tempoStale(m) > a === (k !== 'katr'), `Těžba a ${k}: ${a} → ${Y.tempoStale(m)}`);
  }
}
{
  // jídlo na cestu: střídmý a kuchař šetří i tomu, s kým jedou
  const { G } = nova('vorkuta', 4242);
  S.auta = [auto('uaz', 'u1'), auto('kamaz', 'k1')] as any;
  for (const [i, n] of [
    ['chleb', 200],
    ['kanystr', 40],
    ['ropa', 400]
  ] as [string, number][])
    add(S.store, mk(i, n));
  const lide = (rysy: string[][]) => rysy.map((r, i) => Object.assign(osoba(G, i + 1), { rysy: r, dov: {} }));
  for (const kam of ['inta', 'pecora', 'syktyvkar'])
    for (const a of [null, ...S.auta!] as any[])
      for (const rysy of [
        [['stridmy'], ['stridmy']],
        [['kuchar'], []],
        [['stridmy'], ['kuchar']]
      ] as string[][][]) {
        S.parta = lide(rysy.map(() => []));
        const bez = planCesty(G, kam, a).jidlo,
          bezD = porciZaDen(a || undefined);
        over(!setriParta(), 'obyčejná parta prý šetří');
        S.parta = lide(rysy);
        const s = planCesty(G, kam, a).jidlo,
          sD = porciZaDen(a || undefined),
          pomer = (1 + porceLidi(S.parta)) / 3;
        over(Math.abs(sD / bezD - pomer) < 1e-6, `${kam}: za den ${sD}, bez vlastností ${bezD}`);
        over(s <= bez && (bez < 4 || s < bez), `${kam} ${a?.t || 'pěšky'} ${rysy}: ${s} místo ${bez}`);
        over(setriParta() > 5, 'mapa neřekne, kolik parta ušetří');
      }
}
{
  // boršč: jiné jídlo ho tomu, kdo ho umí, nezkrátí
  nova();
  for (const umiB of [false, true])
    for (const j of [...JIDLA, BRECKA]) {
      S.uc = [];
      S.umi = umiB ? ['varBorsc'] : [];
      dejUc('borsc', 2460);
      const slib = prijdesO(j).some(q => q[0] === 'borsc');
      poEsusu(j);
      const zb = (S.uc.find(u => u.id === 'borsc')?.do || S.t) - S.t;
      over(slib === zb < 2460, `${j.cs}: po jídle zbývá ${zb} minut, varování ${slib}`);
      if (umiB) over(zb >= 2460, `${j.cs} zkrátilo boršč na ${zb}`);
    }
}
{
  // osada: co budova dává každý den, to dá za každý den, ať se tam hráč zastaví, nebo ne
  const druhy = Object.entries(VYNOS).filter(([, v]) => v!.L || v!.ob);
  for (const [k, v] of druhy)
    for (const dni of [3, 24, 47]) {
      const zkus = (po: number[]) => {
        const { G } = nova('vorkuta', 4242),
          D = zapomen.nove('inta', 77, 1, MESTO.inta) as any;
        S.cities.inta = D;
        S.dom = 'inta';
        S.t = 1440 * 40 + 600;
        const c = G.c;
        c.houses = { '999/0': { klid: 90, mine: true, druh: k } };
        c.stations = {};
        c.crew = [];
        S.store = [];
        for (const d of po) {
          c.left = S.t;
          c.bez = { dni: 0, co: {}, N: [] };
          S.t += d * 1440;
          dozen(G);
        }
        return Object.fromEntries(
          (v!.L || []).concat((v!.ob && v!.ob[1] !== '?' ? [[v!.ob[1], 1]] : []) as any).map(([i]) => [i, pocet(S.store, i)])
        );
      };
      const najednou = JSON.stringify(zkus([dni])),
        postupne = JSON.stringify(zkus(Array(dni).fill(1)));
      over(najednou === postupne, `${k} za ${dni} dní: najednou ${najednou}, po dnech ${postupne}`);
      const den = zkus([1]);
      if (v!.L)
        over(
          den[v!.L[0][0]] > 0 && JSON.parse(najednou)[v!.L[0][0]] === den[v!.L[0][0]] * dni,
          `${k} za ${dni} dní dal ${najednou}, za den ${JSON.stringify(den)}`
        );
    }
}
{
  // noční opravy: co bublina slíbí, to se v noci stane
  const { G } = nova('vorkuta', 4242),
    c = G.c;
  c.yard = c.yard || ({ m: [], b: [] } as any);
  for (let i = 0; i < 9; i++)
    c.yard!.m.push({ id: 900 + i, k: i % 2 ? 'katr' : 'plot', x: 1, z: 1, r: 0, hp: i % 3 ? 20 : 0, rec: 0, in: {}, out: 0, p: 0 } as any);
  for (const smer of [undefined, 'stroje', 'hlidka'] as (Smer | undefined)[]) {
    c.hlavne = smer;
    for (let n = 0; n <= 60; n++) {
      c.lidi = n;
      const o = nocniOpravy(c),
        ch = chybiNaOpravy(c);
      over(!!o === !ch, `${n} lidí, ${smer}: oprav ${o}, chybí ${ch}`);
      if (ch) over(nocniOpravy(c, smer, n + ch) > 0 && !nocniOpravy(c, smer, n + ch - 1), `${n} lidí, ${smer}: chybí prý ${ch}`);
    }
  }
  over(
    chybiNaOpravy(Object.assign(c, { lidi: 9 }), 'stroje') === 1 && nocniOpravy(Object.assign(c, { lidi: 10 }), 'stroje') === 1,
    'deset dospělých s předností spraví jeden stroj'
  );
  for (const [srot, dily, prkna] of [
    [0, 0, 0],
    [4, 0, 1],
    [6, 2, 1],
    [99, 99, 99]
  ])
    for (const n of [0, 1, 3, 12]) {
      const kopie = structuredClone(c),
        L = [mk('srot', srot), mk('soucastky', dily), mk('prkna', prkna)].filter(s => s.n > 0),
        plan = planOprav(kopie, L, n),
        slib = plan.length,
        zle = rozbite(kopie).length,
        k = spravStroje(kopie, L, n);
      for (const [i, ma] of [
        ['srot', srot],
        ['soucastky', dily],
        ['prkna', prkna]
      ] as [string, number][])
        over(plan.flatMap(q => q[1]).reduce((a, q) => a + (q[0] === i ? q[1] : 0), 0) <= ma, `plán oprav chce víc ${i}, než je`);
      over(slib === k && rozbite(kopie).length === zle - k, `materiál ${srot}/${dily}/${prkna}, ${n} oprav: slib ${slib}, opraveno ${k}`);
      over(
        L.every(s => s.n >= 0),
        'oprava šla do mínusu'
      );
      over(kopie.yard!.m.filter(m => m.hp >= vydrzStroje(m)).length === kopie.yard!.m.length - zle + k, 'počty oprav nesedí');
    }
}
{
  // překladiště: nezáleží na pořadí stavby, jen na tom, kde se dá vyložit
  const { G } = nova('vorkuta', 4242);
  S.vyz = ['k_dalny'];
  for (const prvni of [0, 1])
    for (const druhe of ['vypnuta', 'bez pasu', 'plna', 'stejna']) {
      G.c.yard = undefined;
      const Y: any = (G.yard = new Yard(G.c, G.city)),
        // A: rampa, pás, sklad. B: rampa s vadou
        A: [string, number, number][] = [
          ['prekladiste', 0, 0],
          ['prekladiste', 0, 5]
        ],
        R = sestava(Y, [...(prvni ? [...A].reverse() : A), ['sklad', 6, 1], ['sklad', 6, 6]]),
        a = R.find((m: any) => m.k === 'prekladiste' && m.z === Math.min(R[0].z, R[1].z)),
        b = R.find((m: any) => m.k === 'prekladiste' && m !== a);
      for (let x = 3; x < 6; x++) Y.lay(a.x + x, a.z + 1, 1);
      if (druhe !== 'bez pasu') for (let x = 3; x < 6; x++) Y.lay(b.x + x, b.z + 1, 1);
      Y.index();
      if (druhe === 'vypnuta') Y.rt.get(b).vyp = true;
      if (druhe === 'plna') b.pri = [['uhli', 500]];
      const kde = `${druhe}, ${prvni ? 'obráceně' : 'popořadě'}: `;
      S.store = [];
      over(Y.privez('ocel', 20), kde + 'nikdo nevyložil');
      const na = (m: any) => (m.pri || []).reduce((n: number, q: any) => n + (q[0] === 'ocel' ? q[1] : 0), 0);
      over(na(a) + na(b) === 20, kde + 'kusů je ' + (na(a) + na(b)));
      over(druhe === 'stejna' ? na(a) === 10 && na(b) === 10 : na(a) === 20, kde + `na dobré rampě ${na(a)}, na druhé ${na(b)}`);
      // hráč smí rampě určit, co vozí
      b.jen = 'ocel';
      a.pri = [];
      b.pri = [];
      Y.privez('ocel', 7);
      Y.privez('uhli', 5);
      over(na(b) === 7 && !na(a), kde + 'vybrané zboží jelo jinam');
      over(!(b.pri || []).some((q: any) => q[0] === 'uhli'), kde + 'rampa bere i to, co nemá');
    }
  void [kusy, dayN];
}
konec();
