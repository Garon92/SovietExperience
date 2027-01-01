// Na co hráč klepne, to se ozve, a co hra slíbí, to platí: vagon, vlaky v depu, poklopy, vozíky, písně, plánovač, sousedé i budík.
import fs from 'node:fs';
import * as THREE from 'three';
import { konec, nova, osoba, over, pocet, presun, sestava, umi } from './svet';
import { postav } from '../../src/game/svet';
import { S, add, dayN, mk, radsiNe, type Clovek } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { MESTO } from '../../src/data/cities';
import { mestaP } from '../../src/data/podzemi';
import { ITEMS } from '../../src/data/items';
import { CO_CHCE, CO_DAR, JIDLO_DARY, LEKY_CHCE } from '../../src/data/lide';
import { KOMBAJN, STAVBY, VYZKUM } from '../../src/data/vyroba';
import { hledaSe } from '../../src/data/uziti';
import { VYHLASKY } from '../../src/data/vyhlasky';
import { zaklepej, okenVagonu, prijelVlak, vagonZije, txtVagonu } from '../../src/game/vagon';
import { oblecDomov } from '../../src/game/okoli';
import { kamPoklop, svetloZahrady } from '../../src/game/podzemi';
import { naNastence, vyhlaska } from '../../src/game/nastenka';
import { sVozem, V_DEPU } from '../../src/game/depo';
import { dosahy } from '../../src/game/dosah';
import { slysiPisne, vozimeK, Yard } from '../../src/game/yard';
import { spocitej } from '../../src/game/planovac';
import { nalada, novyClovek, pamatuj, tajSedi, uloz } from '../../src/game/lide';
import { moznosti, odpovez, zClovek } from '../../src/game/rozhovor';
import { zvoni } from '../../src/game/plizeni';
import { Vozy } from '../../src/world/vozy';
import { STROJE } from '../../src/world/stroje';
import { Floor } from '../../src/world/interior';
import { jeDum, obytny } from '../../src/world/domy';

// ——— vagon: odpověď je slyšet nad ním, okna podle hodin a nic v něm nestojí ———
{
  const { G } = nova('vorkuta', 777),
    c = G.c;
  prijelVlak(c, { lide: true, kluk: true, slib: false });
  oblecDomov(c, G.city);
  over(okenVagonu(c) === 0 && txtVagonu(c) === 'byd0', 'než k vagonu hráč přijde, je tmavý');
  c.vagon.vid = 1;
  const den = Math.floor(S.t / 1440) * 1440,
    v = (h: number) => ((S.t = den + h * 60), okenVagonu(c));
  over(v(12) === 6 && v(20) === 6, 'přes den a večer svítí šest oken');
  let minule = 6;
  for (let h = 22; h < 24; h += 0.25) {
    const n = v(h);
    over(n <= minule && n >= 1, `ve ${h} svítí ${n}, před chvílí ${minule}`);
    minule = n;
  }
  over(v(3) === 1 && v(7.2) === 6, 'jedno okno svítí do rána a ráno se rozsvítí všechna');
  const kde: any[] = [],
    T = globalThis.setTimeout;
  G.ui.float = (p: any, t: string) => kde.push([p, t]);
  (globalThis as any).setTimeout = (f: any) => f();
  for (let d = 0; d < 9; d++) ((S.t = den + d * 1440 + 600), zaklepej(G));
  (globalThis as any).setTimeout = T;
  over(
    kde.length === 9 && kde.every(([p, t]) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && t),
    'odpověď z vagonu má kde být: ' + JSON.stringify(kde[0])
  );
  // vlečka ani vůz nestojí ve stroji
  const vuz = G.city.props.find((q: any) => q.okl === 'vagon');
  over(vuz, 'vagon stojí');
  nova('vorkuta', 777);
}
for (const [id, sem] of [
  ['vorkuta', 777],
  ['tula', 5],
  ['norilsk', 11],
  ['irkutsk', 4242]
] as const) {
  const { G } = nova(id, sem),
    c = G.c,
    e = G.city.entries.find((q: any) => q.b === c.base.b && q.sec === c.base.sec);
  // dvůr zastavěný skladem kolem dokola: vagon si najde jiné místo, nebo nepřijede vůbec
  for (let i = 0; i < 260; i++) {
    const r = rng(i + sem),
      x = Math.round(e.out[0] + r.f(-32, 32)),
      z = Math.round(e.out[1] + r.f(-32, 32));
    if (!G.yard.why('sklad', x, z, 0)) (G.yard.put('sklad', x, z, 0), G.yard.index());
  }
  prijelVlak(c, { lide: true, kluk: false, slib: false });
  c.vagon.vid = 1;
  oblecDomov(c, G.city);
  for (const p of G.city.props.filter((q: any) => ['vagon', 'koleje'].includes(q.okl || '') || ['vlecka', 'zarazedlo'].includes(q.k))) {
    if (p.off) continue;
    const dl = p.k === 'vagon_osobni' ? 14 : p.k === 'zarazedlo' ? 2 : 4,
      svis = Math.abs(Math.sin(p.ry || 0)) > 0.5,
      [w, d] = svis ? [2.4, dl] : [dl, 2.4],
      v = G.yard.y.m.find((m: any) => {
        const D = STROJE[m.k as 'sklad'];
        return m.x < p.x + w / 2 && m.x + D.w > p.x - w / 2 && m.z < p.z + d / 2 && m.z + D.d > p.z - d / 2;
      });
    over(!v, `${id}: ${p.k} na ${p.x},${p.z} stojí ve stroji ${v?.x},${v?.z}`);
  }
}
// památka po nich je i v domku a v jurtě, a visí tam, kudy se vchází
{
  let domku = 0;
  for (const m of Object.values(MESTO).filter((_: any, i: number) => i % 9 === 0)) {
    const { G } = nova(m.id, 31);
    for (const b of G.city.blds.filter((b: any) => jeDum(b)).slice(0, 2)) {
      const F: any = new Floor(b, 0, 0, 31, { biome: 'sever', danger: 1, poVlaku: { lucerna: true, krida: true } } as any),
        P = F.puts.filter((p: any) => /^krida_|^lucerna_hak/.test(p.k)),
        vstup = (F.exit || []).map((t: any) => F.room(...t)?.id);
      domku++;
      over(P.length === 2, `${m.id} ${b.kind}: památek ${P.map((p: any) => p.k)}`);
      over(
        P.some((p: any) => vstup.includes(p.room)) ||
          P.every((p: any) => ['sin', 'jurta', 'chodba', 'predsin', 'svetnice'].includes(F.rooms[p.room].type)),
        `${m.id} ${b.kind}: památka je v ${P.map((p: any) => F.rooms[p.room].type)}`
      );
      const pryc: any = new Floor(b, 0, 0, 31, { biome: 'sever', danger: 1, poVlaku: {} } as any);
      over(!pryc.puts.some((p: any) => /^krida_|^lucerna_hak/.test(p.k)), `${m.id}: bez nich tam nic není`);
    }
  }
  over(domku > 12, `domků jen ${domku}`);
}

// ——— vlak z depa: buď stojí u nádraží, nebo hra předem řekne, že za městem ———
{
  let venku = 0,
    zkousek = 0;
  let kusych = 0;
  const { G } = nova('vorkuta', 4242);
  S.t = 720;
  // města, kam se přijede: tam bývá u nádraží i krátká kolej
  for (const m of Object.values(MESTO).filter(
    (m: any, i: number) => i % 8 === 0 || ['kandalaksa', 'aralsk', 'elista', 'tobolsk', 'pinsk', 'termez'].includes(m.id)
  )) {
    presun(G, m.id);
    const E = postav(S.cities[m.id]);
    if (!E.trat) continue;
    // i ty, co se tu nekupují: na kolej přijedou odjinud
    for (const t of V_DEPU) {
      const V = new Vozy(E, new THREE.MeshBasicMaterial(), null),
        vag = sVozem(t),
        slib = V.naKoleji(t, vag.length);
      zkousek++;
      V.srovnej([{ id: 'x', t, st: 60, up: [], nak: 0, vag } as any], [1, 1]);
      const s = V.L.get('x');
      over(!!s === (slib !== 'mesto'), `${m.id} ${t}: slib ${slib}, na koleji ${!!s}`);
      over(V.naKoleji(t, vag.length, 'x') === slib, `${m.id} ${t}: před koupí ${slib}, po ní ${V.naKoleji(t, vag.length, 'x')}`);
      if (s) over(slib === (s.videt! < vag.length ? 'stroj' : 'kolej'), `${m.id} ${t}: slib ${slib}, vozů ${s.videt}`);
      else venku++;
      if (slib === 'stroj') kusych++;
    }
  }
  over(kusych >= 8, `krátkých kolejí jen ${kusych}`);
  over(zkousek > 40 && !venku, `z ${zkousek} vlaků jich ${venku} stojí za městem`);
}

let popisku = 0,
  daleko = 0;
// ——— poklopy: dům v popisku je kousek pěšky, jinak hra řekne, jak daleko ———
for (const id of mestaP().filter((_: string, i: number) => i % 6 === 0)) {
  const { G } = nova(id, 4242),
    pz = G.c.pz;
  if (!pz) continue;
  const J: string[] = pz.p.map((_: unknown, i: number) => kamPoklop(G, i));
  over(new Set(J).size === J.length, `${id}: ${J}`);
  J.forEach((t, i) => {
    const n = /^U domu ([^,]+)/.exec(t)?.[1];
    if (!n) return;
    const K = G.city.lvl.kroky(Math.round(pz.p[i][0]), Math.round(pz.p[i][1]) + 1),
      dal = Math.min(
        ...G.city.entries.filter((e: any) => String(G.city.blds[e.b].no) === n).map((e: any) => K[G.city.lvl.i(...(e.out as [number, number]))]).filter((q: number) => q >= 0) // prettier-ignore
      ),
      rekl = +(/(\d+) krok/.exec(t)?.[1] || 0);
    popisku++;
    if (rekl) daleko++;
    over(rekl ? rekl >= dal : dal < 40 || dal === Infinity, `${id}: „${t}“ je ${dal} kroků`);
  });
}
over(popisku > 30 && daleko < popisku * 0.1, `z ${popisku} popisků je ${daleko} daleko od domu`);
// zahrada v šachtě: zlaté slunce jen kolem poledne, v noci nic
{
  S.t = 1440 * 10 + 720;
  const L = Array.from({ length: 96 }, (_, i) => svetloZahrady(i / 4)),
    zlate = L.filter(q => q > 0.5).length / 4;
  over(zlate >= 0.75 && zlate <= 1.5, `zlatý paprsek svítí ${zlate} h`);
  over(svetloZahrady(2) === 0 && svetloZahrady(9.5) > 0 && svetloZahrady(9.5) < 0.3, 'dopoledne měkké světlo, v noci tma');
}
// nástěnky uvnitř: na úřadě práce, jinde stará vyhláška, pořád tatáž
over(
  naNastence({ b: { kind: 'urad' }, f: 0 }) && !naNastence({ b: { kind: 'p5' }, f: 0 }) && !naNastence({ b: { kind: 'urad' }, f: -1 }),
  'kde visí lístky'
);
{
  const F = { b: { id: 3 }, f: 1 },
    ruzne = new Set(Array.from({ length: 60 }, (_, i) => vyhlaska({ b: { id: i }, f: 0 }, { x: i, z: 2 })));
  over(vyhlaska(F, { x: 4, z: 5 }) === vyhlaska(F, { x: 4, z: 5 }) && ruzne.size > 5 && [...ruzne].every(t => VYHLASKY.includes(t)), 'vyhlášky');
}
// dvě věci v jednom sloupci nesmějí sdílet značku
{
  const t: string = (fs as any).readFileSync('src/ui/ui.ts', 'utf8'),
    zle = [...t.matchAll(/k: '([a-z]+)' \+ [a-z]\.x,/g)].map(m => m[1]);
  over(!zle.length, 'značka jen podle x: ' + zle);
}

// ——— dvůr: komu vozovna a rozhlas opravdu pomůžou ———
for (const plotu of [0, 1]) {
  const { G } = nova('vorkuta', 11),
    Y: any = G.yard,
    plot: [string, number, number][] = [];
  if (plotu) for (let i = 0; i < 6; i++) plot.push(['zed', 7 + i, 0], ['zed', 7 + i, 5]);
  if (plotu) for (let i = 1; i < 5; i++) plot.push(['zed', 7, i], ['zed', 12, i]);
  const [pec] = sestava(Y, [['pec', 9, 2], ...plot]),
    [w, d] = Y.size('vozovna', 0),
    vx = pec.x - 9,
    vz = pec.z;
  Y.index();
  const D = dosahy(Y, 'vozovna', vx + w / 2, vz + d / 2),
    m = Y.put('vozovna', vx, vz, 0);
  Y.index();
  const kol = Y.dojede(m);
  over(kol.length === (plotu ? 0 : 1), `zeď ${plotu}: vozík dojede k ${kol.length}`);
  over(D.L.filter(q => q.t === 1).length === kol.length, `zeď ${plotu}: náhled ${D.t}`);
  over(plotu ? /1 stroji se vozík nedostane/.test(D.t) : /obslouží 1 stroj/.test(D.t), `zeď ${plotu}: ${D.t}`);
  over(dosahy(Y, 'vozovna', vx + w / 2, vz + d / 2, m).t === D.t, 'karta hotové vozovny říká totéž co náhled');
}
over(['pec', 'dilna', 'pole', 'ustav', 'elektrolyza'].every(slysiPisne) && !['kotel', 'turbo', 'teplarna', 'agregat', 'cajovna', 'pochoden', 'sklad', 'kulomet'].some(slysiPisne), 'komu hraje rozhlas'); // prettier-ignore
over(vozimeK('kulomet') && !vozimeK('plot'), 'kam jezdí vozíky');
{
  const { G } = nova('vorkuta', 11),
    Y: any = G.yard,
    [kotel, ustav] = sestava(Y, [
      ['kotel', 0, 0],
      ['ustav', 5, 0]
    ]),
    [x, z] = Y.mid(kotel),
    D = dosahy(Y, 'rozhlas', x, z + 5),
    o = D.L.filter(q => q.t === 1);
  over(o.length === 1 && Math.abs(o[0].x - Y.mid(ustav)[0]) < 0.1 && /zrychlí 1 stroj/.test(D.t), 'rozhlas zvýrazní Ústav, ne kotel: ' + D.t);
  Y.put('rozhlas', Math.round(x), Math.round(z + 4), 0);
  Y.index();
  over(!Y.rt.get(kotel).rb.length && Y.rt.get(ustav).rb.length === 1, 'po stavbě hraje Ústavu, ne kotli');
}

// ——— plánovač: co slíbí před stavbou, platí i po ní, a počítá s kombajnem ———
{
  const { G } = nova('vorkuta', 11),
    Y: any = G.yard,
    V0 = VYZKUM.map((v: any) => v.id);
  Y.c.kraj = 'zsibir';
  for (const [t, u] of [
    [0, 0],
    [2, 1],
    [4, 4],
    [5, 0]
  ]) {
    S.vyz = V0 as any;
    S.vyzN = { n_tezba: t, n_uspora: u };
    for (const m of [...Y.y.m]) Y.y.m.splice(Y.y.m.indexOf(m), 1);
    Y.index();
    const pred = spocitej(Y, 'voda', 30).L[0];
    if (pred.k !== 'vrt') {
      over(false, 'vodu prý dělá ' + pred.k);
      break;
    }
    const [vrt] = sestava(Y, [['vrt', 0, 0]]);
    delete vrt.co;
    vrt.rec = Y.recs(vrt).findIndex((r: any) => r.out === 'voda');
    if (Y.rt.get(vrt)) Y.rt.get(vrt).Rn = -1;
    Y.rt.get(vrt).k = Y.tempoStale(vrt);
    const po = spocitej(Y, 'voda', 30).L[0];
    over(po.mam === 1, 'plánovač vrt na vodu vidí');
    over(Math.abs(pred.s - po.s) < 0.01 && Math.abs(pred.kw - po.kw) < 0.1, `Těžba ${t}, Úspora ${u}: před ${pred.s.toFixed(2)}/${pred.kw.toFixed(1)}, po ${po.s.toFixed(2)}/${po.kw.toFixed(1)}`); // prettier-ignore
  }
  S.vyzN = {};
  const chce: Record<string, number> = {};
  let R0 = 0;
  for (const obd of [1, 3])
    for (const kom of [0, 1]) {
      for (const m of [...Y.y.m]) Y.y.m.splice(Y.y.m.indexOf(m), 1);
      Y.index();
      Y.env = { ...Y.env, obd, spi: false };
      const [pole] = sestava(Y, [['pole', 0, 0]]),
        r = Y.rt.get(pole);
      r.k = 1;
      if (kom) {
        const f = { k: 'kombajn' };
        r.kom = [f];
        Y.rt.set(f, { us: 'jede', st: 'jede', outs: [], tr: [] });
      }
      R0 = Y.rec(pole).n;
      const vec = Y.rec(pole).out,
        da = (60 / Y.rec(pole).t) * Y.zVarky(pole) * Y.davky(pole),
        P = spocitej(Y, vec, da).L[0];
      chce[obd + '/' + kom] = spocitej(Y, vec, 30).L[0].s;
      over(Math.abs(P.s - 1) < 0.01, `obd ${obd}, kombajn ${kom}: pole dá ${da.toFixed(1)} za minutu, plán chce ${P.s.toFixed(2)} polí`);
      over(Y.zVarky(pole) === Y.rec(pole).n + (obd === 3 ? 1 : 0) + kom, `obd ${obd}, kombajn ${kom}: z várky ${Y.zVarky(pole)}`);
    }
  // kombajn: o kus víc z várky a o polovinu rychleji, takže polí stačí míň
  const n0 = R0;
  over(Math.abs(chce['1/0'] / chce['1/1'] - ((n0 + 1) / n0) * KOMBAJN.t) < 0.02, `kombajn ušetří ${(chce['1/0'] / chce['1/1']).toFixed(2)}×`);
  over(Math.abs(chce['1/0'] / chce['3/0'] - (n0 + 1) / n0) < 0.02, `podzim ušetří ${(chce['1/0'] / chce['3/0']).toFixed(2)}×`);
}

// ——— sousedé ———
{
  const { G } = nova('vorkuta', 11),
    soused = (i: number, x: Partial<Clovek> = {}) => {
      const c = novyClovek('vorkuta/d' + i, rng(900 + i), 'sever');
      Object.assign(c, { taj: undefined, rysy: ['pracovity'], prani: undefined, pn: undefined }, x);
      uloz(c);
      const n = zClovek('d' + i, c, 60 + i),
        u: any = { npc: n, id: n.id, st: 'klid', head: null, play: () => {}, x: 3, z: 3 };
      G.units = [u];
      return { c, u, n };
    };
  Object.assign(G, { naNoze: () => {}, zmizi: () => {}, tip: () => 'Tip', drb: () => 'Drb', kdoTuJe: () => 'Nikdo' });
  // Zpovědník: kdo něco tají, řekne to hned, ostatní ukážou byt a nelžou
  for (const um of [0, 1]) {
    if (um) umi('recTajemstvi');
    let taj = 0,
      dum = 0;
    for (let i = 0; i < 40; i++) {
      const { c, u } = soused(i + um * 100, i % 2 ? { taj: 'vina', vek: 40 } : { rysy: ['lhar'] }),
        t0 = G.c.tips.length,
        B = G.city.blds.filter(obytny)[i % 3];
      over(tajSedi('vina', 40), 'věk');
      G.floor = { b: B, sec: 0, f: 0 };
      const o = odpovez(G, u, 'osobe');
      G.floor = null;
      if (c.taj) taj += c.tajz ? 1 : 0;
      else if (c.svr) {
        dum++;
        const tip = G.c.tips[G.c.tips.length - 1];
        over(o.ok && !tip.bad && tip.key.split('/')[0] === String(B.id), `Zpovědník: tip ${JSON.stringify(tip)} z domu ${B.id}`);
        G.floor = { b: B, sec: 0, f: 0 };
        const n1 = G.c.tips.length;
        odpovez(G, u, 'osobe');
        over(G.c.tips.length === n1, 'podruhé už nic neprozradí');
        G.floor = null;
      } else over(!um && G.c.tips.length === t0, `bez Zpovědníka se nic neukáže (${um})`);
    }
    over(um ? taj === 20 && dum === 20 : taj < 20 && !dum, `Zpovědník ${um}: tajemství ${taj} z 20, domů ${dum} z 20`);
  }
  S.umi = [];
  // dárek: co hledání slíbí, to nabídka opravdu má
  const vse = Object.keys(ITEMS).filter(i => !ITEMS[i].slot);
  S.inv = vse.map(i => mk(i, 1));
  const { u, c } = soused(300),
    nab = new Set(
      moznosti(G, u, 'dat')
        .filter(m => !m.off)
        .map(m => m.im)
    );
  for (const i of vse) {
    const dar = CO_DAR.includes(i) || JIDLO_DARY.includes(i),
      hleda = hledaSe({ i }, ITEMS[i].cs, 'dárek');
    if (!/dárek/i.test(ITEMS[i].cs) && !['kazeta'].includes(i)) over(dar === hleda, `${i}: hledání dárku ${hleda}, darovat jde ${dar}`);
    if (hleda && i !== 'esus') over(nab.has(i), `${i} se jako dárek najde, ale nabídka ho nemá`);
    if (!dar && (CO_CHCE.includes(i) || LEKY_CHCE.includes(i))) over(hledaSe({ i }, ITEMS[i].cs, 'řekne'), `${i}: na prosbu`);
  }
  // hlad: jídlo se nezapomene po pár partiích ani jako třetí dárek
  over(c, 'soused je');
  let hladovych = 0;
  for (let i = 0; i < 400 && hladovych < 12; i++) {
    const { c, u, n } = soused(1000 + i);
    if (nalada(c) !== 'hlad') continue;
    hladovych++;
    S.inv = [mk('chleb', 3), mk('mydlo', 3), mk('caj', 3)];
    if (hladovych % 2) n.hot.dar = 2;
    odpovez(G, u, 'dej:' + 'chleb');
    over(pocet(S.inv, 'chleb') === 2, 'chleba si vzal');
    for (let k = 0; k < 6; k++) pamatuj(c, 'zahral', false);
    over(nalada(c) !== 'hlad', `${i}: dneska jedl a zase má hlad`);
    S.t += 1440;
    over(c.jed !== dayN(), 'zítra už to neplatí');
    S.t -= 1440;
  }
  over(hladovych === 12, 'hladových jen ' + hladovych);
  // Břečku si nevezme nikdo, guláš ano
  const brecka = { ...mk('esus', 1), u: ['brecka', 1] } as any,
    gulas = { ...mk('esus', 1), u: ['gulas', 1] } as any;
  over(radsiNe(brecka) && !radsiNe(gulas), 'co je Břečka');
  S.inv = [brecka, gulas];
  const { u: u2, c: c2 } = soused(400),
    M = moznosti(G, u2, 'dat'),
    ven = M.filter(m => m.off),
    jde = M.filter(m => !m.off);
  over(ven.length === 1 && jde.length === 1, `ešusy v nabídce: ${M.map(m => m.id + (m.off ? ' ✗' : ''))}`);
  const vz = c2.vz;
  odpovez(G, u2, ven[0].id);
  over(S.inv.length === 2 && c2.vz === vz && c2.jed === undefined, 'Břečka se nedala');
  odpovez(G, u2, jde[0].id);
  over(S.inv.length === 1 && radsiNe(S.inv[0]) && c2.vz > vz && c2.jed === dayN(), 'guláš si vzal');
  over(osoba(G, 5), 'parťák');
}

// ——— budík: přijde i lupič, kdo spí po plynu nebo stojí na hráčově straně, ten ne ———
{
  const { G } = nova('vorkuta', 11),
    kdo = (x: any) => ({ foe: {}, side: 'zly', st: 'klid', slys: 0, path: [], x: 5, z: 5, face() {}, play() {}, a: { look: {} }, ...x });
  Object.assign(G, { klidny: () => false });
  const L = [kdo({}), kdo({ st: 'sedi' }), kdo({ spi: S.t + 99 }), kdo({ side: 'npc' }), kdo({ foe: { boss: 1 } }), kdo({ st: 'mrtvy' })];
  G.units = L;
  zvoni(G, 9, 9);
  over(L.map(u => +!!u.lure).join('') === '110000' && L[0].lure[0] === 9, 'za budíkem jde ' + L.map(u => +!!u.lure).join(''));
  over(L[4].slys > 0, 'šéf se aspoň otočí');
  over(ITEMS.budik.hint === 'odláká celé patro' && hledaSe({ i: 'budik' }, 'Budík', 'odláká celé patro'), 'na obou místech stojí totéž');
}

// ——— „Našela“ a „Odešela“: ženský tvar od šel je šla ———
{
  const chodi = /(?<![a-zá-ž])(?:[a-zá-ž]*[aeoáěyžš]|v|s|)[šŠ]el(?:\{\|a\}|\[\|a\]|\{o\})/gi,
    projdi = (d: string): string[] =>
      (fs as any).readdirSync(d, { withFileTypes: true }).flatMap((f: any) => (f.isDirectory() ? projdi(d + '/' + f.name) : /\.ts$/.test(f.name) && !/icons\.gen/.test(f.name) ? [d + '/' + f.name] : [])); // prettier-ignore
  let vet = 0;
  for (const f of projdi('src')) {
    const t: string = (fs as any).readFileSync(f, 'utf8');
    for (const m of t.matchAll(chodi)) if (!/slyšel|věšel|kašel/i.test(m[0])) over(false, `${f}: ${m[0]}`);
    vet += (t.match(/šel\|[A-Za-zÁ-ž]*šla/g) || []).length;
  }
  over(vet >= 9, `správných tvarů jen ${vet}`);
}
over(Object.keys(STAVBY).length > 20 && vagonZije({} as any) === false && add && Yard, 'pomůcky');
konec();
