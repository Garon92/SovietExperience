// Rozdělaná práce drží: kus na ponku nikdo nesebere, co je v hrnci, nikdo nesní, a cesta zavřená v půlce se dojde.
// Co hra předpoví, to se stane, a co slíbí jednomu, to platí všem stejně.
import { nova, nacti, over, konec, bez, druhe, osoba, auto, text, pocet, boj, presun, kolej, sestava } from './svet';
import * as D from '../../src/game/dilna';
import * as T from '../../src/game/trasy';
import * as H from '../../src/game/hrnec';
import * as DO from '../../src/game/domov';
import * as V from '../../src/game/vanice';
import * as SO from '../../src/game/souprava';
import { Hra } from '../../src/game/base';
import { Dvur } from '../../src/game/dvur';
import { dvorekZdalky } from '../../src/game/obrana';
import { VYZKUM } from '../../src/data/vyroba';
import { cvic, pokus } from '../../src/game/vyvoj';
import { dohraj, vloz } from '../../src/game/karty';
import { hlavniRys, makeNpc, povaha } from '../../src/game/people';
import { prodano } from '../../src/game/kram';
import { cenaTrafa, mer } from '../../src/game/moc';
import { splnenoMoc } from '../../src/game/hlas-moc';
import { soused } from '../../src/game/dalsikraj';
import { postav as postavMesto } from '../../src/game/svet';
import { jeMale, okoli } from '../../src/data/mista';
import { cenaVraku, prodejAuto } from '../../src/game/doprava';
import { doRana, moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { moznosti } from '../../src/game/rozhovor';
import { strana } from '../../src/ui/rozhovor';
import { denKrajove, predpoved } from '../../src/game/krajove';
import { klicCest } from '../../src/game/kudytam';
import { planSteh } from '../../src/game/stehovani';
import { prestehujPozvane } from '../../src/game/osudy';
import { hosteJedou } from '../../src/game/tma';
import { denLidi } from '../../src/game/obyvatele';
import { SPD } from '../../src/game/units';
import { uvodZnacky } from '../../src/game/uvod';
import { naVareni } from '../../src/game/paluba';
import { klicTrati } from '../../src/game/koleje';
import { dokonciSestup } from '../../src/game/moskva-metro';
import { omdli, mos, proberSe } from '../../src/game/moskva';
import { nalada, novyClovek } from '../../src/game/lide';
import { rng } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { JIDLO_DARY } from '../../src/data/lide';
import { hodiSe } from '../../src/data/dilna';
import { STANICE_M } from '../../src/data/moskva-metro';
import { S, add, boureCeka, dayN, has, kusy, mk, tempV, type St } from '../../src/core/state';

const chvili = () => new Promise(r => setTimeout(r, 0));
/** Čas, ve kterém lidé chodí do skladu pro kabáty a dny jdou, jak mají. */
const zivyCas = (G: any, N: string[] = []) => {
  G.pass = (m: number) => {
    const d = dayN();
    S.t += m;
    if (dayN() !== d) denKrajove(G, N);
  };
};
const LATKY = ['latka', 'kuze', 'kozesina', 'soucastky', 'izolepa', 'hrebiky', 'ocel', 'titan', 'drat', 'prkna', 'guma', 'olej', 'sklo'];
/** Patro, na kterém hráč bydlí a kde má výbavu. */
const doma = (c: any) => ({ b: { id: c.base.b }, sec: c.base.sec, f: c.base.floor });
/** Dílna doma krátce před zimní půlnocí, kdy si lidé ze skladu berou kabáty. */
function dilna(doPulnoci: number) {
  const q = nova('vorkuta', 61);
  Object.assign(S, { dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 80])), stats: {}, hp: 90, lvl: 12, umi: ['mecDilna'] });
  for (const i of LATKY) if (ITEMS[i] && !ITEMS[i].slot) (add(S.inv, mk(i, 5)), add(S.store, mk(i, 60)));
  S.t = 2 * 1440 - doPulnoci;
  const c = q.G.c;
  c.stations = Object.fromEntries(['ponk', 'sici', 'kamna'].map(k => [k, 4])) as any;
  c.lidi = 20;
  delete c.kab;
  Object.assign(q.G, { isHome: () => true, xp: () => 0, floor: doma(c) });
  zivyCas(q.G);
  return q;
}

// ——— kus na ponku je hráčův, ať se na něm dělá cokoliv a leží kdekoliv ———
const kus = (x: Partial<St> = {}): St => ({ ...kusy('vatnik', 1), q: 1, o: 60, ...x }) as St;
const PRACE: [string, (s: St) => void, (G: any, s: St) => unknown, (s: St) => boolean][] = [
  ['úprava', bez, (G, s) => D.uprav(G, s, hodiSe(ITEMS.vatnik).find(u => !D.braniUprave(G, s, u.id))!.id), s => !!s.up?.length],
  ['sundání', s => (s.up = [hodiSe(ITEMS.vatnik)[0].id]), (G, s) => D.sundej(G, s, s.up![0]), s => !s.up?.length],
  ['oprava', bez, (G, s) => D.oprav(G, s), s => (s.o || 0) < 60],
  // na lepší kus padne na díly druhý stejný, ten si dílna vezme odkudkoliv
  ['zdokonalení', () => void S.store.push(kus({ o: 30 })), (G, s) => Hra.prototype.upgrade.call(G, s), s => s.q === 2]
];
for (const [co, pred, delej, je] of PRACE)
  for (const kde of ['sklad', 'batoh', 'na sobě', 'bedna'])
    for (const doPulnoci of [5, 600]) {
      const { G } = dilna(doPulnoci),
        s = kus(),
        jiny = kusy('chleb', 3);
      pred(s);
      const L = kde === 'sklad' ? S.store : kde === 'batoh' ? S.inv : ((G.c.boxes ||= {}).b1 = [] as St[]),
        t0 = S.t;
      if (kde === 'na sobě') S.eq.telo = s;
      else {
        if (!L.length) L.push(mk('hrebiky', 1));
        L.splice(1, 0, s, jiny);
      }
      const jmeno = `${co}, ${kde}, půlnoc za ${doPulnoci} min`;
      delej(G, s);
      over(S.t > t0, `${jmeno}: práce nic netrvala`);
      over(je(s), `${jmeno}: není hotovo ${text(s)}`);
      const vsude = [S.store, S.inv, ...Object.values(G.c.boxes || {})].flat() as St[];
      over(vsude.filter(x => x === s).length + +(S.eq.telo === s) === 1, `${jmeno}: kus zmizel nebo je dvakrát`);
      if (kde !== 'na sobě') over(L[1] === s && L[2] === jiny, `${jmeno}: neleží, kde ležel`);
    }
// kdo u práce padne, ten o kus nepřijde a leží tam, kde ležel
for (const [co, pred, delej, je] of PRACE) {
  const { G } = dilna(600),
    s = kus();
  pred(s);
  S.store.splice(1, 0, s);
  const bylo = text(S.store);
  G.pass = (m: number) => ((S.t += m), (S.hp = 0));
  delej(G, s);
  over(text(S.store) === bylo && !(je(s) && co !== 'sundání'), `${co}: po smrti je sklad jiný`);
}
// hromadná oprava: co si mezitím někdo vzal, to se neopravuje, neplatí ani nepočítá
{
  const { G } = dilna(5),
    prvni = { ...kusy('usanka', 1), o: 60 } as St,
    druhy = kus();
  S.store.push(prvni, druhy);
  const L = D.keOprave(G, [prvni, druhy]),
    latek = LATKY.reduce((a, i) => a + pocet(S.store, i) + pocet(S.inv, i), 0);
  let po1 = 0;
  const hotovo = L.filter((s, i) => {
    const o = D.oprav(G, s);
    if (!i) po1 = LATKY.reduce((a, i) => a + pocet(S.store, i) + pocet(S.inv, i), 0);
    return o;
  });
  over(L.length === 2 && hotovo.length === 1 && hotovo[0] === prvni, `opravit vše: hlásí ${hotovo.length} z ${L.length}`);
  over(!S.store.includes(druhy) && druhy.o === 60, 'opravit vše: druhý kus si měl někdo vzít');
  over(LATKY.reduce((a, i) => a + pocet(S.store, i) + pocet(S.inv, i), 0) === po1 && po1 < latek, 'opravit vše: zaplatilo se i za cizí kabát');
}

// ——— hrnec: co je na další várku, zůstane; přikládá se, až když je co vařit ———
for (const L of [
  ['brambory', 'maso', 'voda'],
  ['brambory', 'cibule', 'voda']
])
  for (const lidi of [0, 12]) {
    const { G } = nova('vorkuta', 61);
    S.t = 2 * 1440 - 10;
    S.dov.var = 40;
    Object.assign(G, { isHome: () => true, floor: doma(G.c) });
    G.c.stations = { kamna: 2, linka: 1 } as any;
    G.c.topi = 0;
    G.c.lidi = lidi;
    S.parta = [osoba(G, 3), osoba(G, 4)];
    S.store = [...L.map(i => mk(i, 2)), kusy('drevo', 12), mk('tusonka', 9)];
    S.inv = [];
    const N: string[] = [];
    G.pass = (m: number) => {
      const d = dayN();
      S.t += m;
      if (dayN() === d) return;
      if (lidi) denLidi(G, G.c, N, bez, true);
      DO.denDoma(G, N, bez);
    };
    const o = H.uvarVic(G, L, 2);
    over(o && S.t >= 2 * 1440, `${L}: várky se nedovařily`);
    over(L.every(i => !has(S.store, i)) && S.stats.uvareno! > 0, `${L}, ${lidi} lidí: zbylo ${text(S.store)}`);
    over(pocet(S.store, 'tusonka') < 9, `${L}: k snídani se mělo sáhnout na konzervy`);
    over(!naVareni.size, 'po vaření zůstalo něco odložené');
  }
{
  const { G } = nova('vorkuta', 61);
  Object.assign(G, { isHome: () => true, floor: doma(G.c) });
  G.c.stations = { kamna: 2 } as any;
  G.c.topi = 0;
  S.store = [kusy('drevo', 12), mk('brambory', 1)];
  over(!H.uvar(G, ['brambory', 'brambory', 'voda']) && has(S.store, 'drevo') === 12, 'bez surovin se přiložilo');
}

// ——— ráno předem: kdo do rána vstane, ten vaří i v předpovědi ———
for (const zran of [0, 61, 200, 1561, 3000, 9000])
  for (const lekar of [0, 1, 2, 3])
    for (const doktor of [false, true])
      for (const vyp of [undefined, 'trasa'] as const) {
        const { G } = nova('vorkuta', 61);
        S.t = 2 * 1440 - 1;
        G.isHome = () => true;
        const vari = osoba(G, 5, { job: 'vari', lvl: 5, vyp }),
          jedlik = osoba(G, 6, { mood: -2.8, ver: 4.5, rysy: [] }),
          leci = osoba(G, 7, { job: 'leci', lvl: 3 });
        vari.rysy = leci.rysy = [];
        if (zran) vari.zran = S.t + zran;
        G.c.crew = [jedlik, vari, ...(doktor ? [leci] : [])];
        G.c.stations = { lekar } as any;
        S.store = [mk('chleb', 2 + +doktor)];
        const pred = text(G.c.crew),
          v = DO.variRano(G.c),
          r = doRana(G, jedlik),
          zbyva = DO.snidaniDen(G.c),
          jmeno = `zranění ${zran}, ošetřovna ${lekar}, doktor ${doktor}, ${vyp || 'doma'}`;
        over(text(G.c.crew) === pred, `${jmeno}: předpověď někoho uzdravila`);
        S.t += 1;
        const bylo = pocet(S.store, 'chleb');
        DO.denDoma(G, [], bez);
        const vstal = !vari.zran || vari.zran <= S.t;
        over(v > 0 === (vstal && !vyp), `${jmeno}: vaří ${v}, ráno ${vstal ? 'stojí' : 'leží'}`);
        const snedli = bylo - pocet(S.store, 'chleb');
        over(Math.abs(snedli - Math.min(bylo, zbyva)) < 1, `${jmeno}: předpověď ${zbyva} porcí, snědli ${snedli}`);
        const zustal = G.c.crew.includes(jedlik);
        if (/ a odejde/.test(r.t)) over(!zustal, `${jmeno}: měl jistě odejít`);
        else if (!/odejde/.test(r.t)) over(zustal, `${jmeno}: měl zůstat, čeká se „${r.t}“`);
      }

// ——— rozhovor s parťákem: kdo odejde uprostřed věty, ten už nic nenaučí ani nedá ———
for (const id of ['jak', 'recept', 'zpravy', 'osobe', 'novina', 'dej:chleb', 'caj', 'sachy'])
  for (const kdy of ['hned', 'potom', 'zůstane']) {
    const { G } = nova('vorkuta', 61),
      q = osoba(G, 8, { vek: 52, ver: 60, mood: 1 });
    S.parta = [q];
    G.c.crew = [q];
    S.inv = [mk('chleb', 3), mk('caj', 3), mk('sachy', 1)];
    G.drb = () => 'nic';
    let kolikrat = 0;
    G.pass = (m: number) => {
      S.t += m;
      if (++kolikrat === (kdy === 'hned' ? 1 : 2) && kdy !== 'zůstane') ((S.parta = []), (G.c.crew = []));
    };
    const bylo = S.hrnec.length,
      r = odpovezDruh(G, q, id, ''),
      odesel = !S.parta.length;
    over(!odesel || (!r.t && r.ok === false && !r.pozn?.length), `${id}, ${kdy}: odešel, a stejně mluví: ${text(r)}`);
    over(!odesel || (S.hrnec.length === bylo && !q.rec), `${id}, ${kdy}: naučil recept, i když odešel`);
    if (id === 'recept' && !odesel) over(S.hrnec.length === bylo + 1, 'recept: nenaučil');
  }
// hudbu slyší ten, kdo u ní je
for (const doma of [true, false]) {
  const { G } = nova('vorkuta', 61),
    [q, spolu, bytem, naCeste] = [1, 2, 3, 4].map(n => osoba(G, 20 + n, { mood: 0, rysy: [] }));
  naCeste.vyp = 'trasa';
  S.parta = [q, spolu];
  G.c.crew = [bytem, naCeste];
  S.inv = [mk('harmonika', 1)];
  G.isHome = () => doma;
  odpovezDruh(G, q, 'hudba', '');
  over(q.mood > 0 && spolu.mood > 0, 'hudba: parta ji neslyšela');
  over(bytem.mood > 0 === doma, `hudba ${doma ? 'doma' : 'na ulici'}: člověk v bytě má náladu ${bytem.mood}`);
  over(naCeste.mood === 0, 'hudba: slyšel ji i ten na cestě');
}

// ——— dary: co má hráč, na to v nabídce dosáhne ———
for (const n of [0, 8, 9, 12, 20])
  for (const kdo of ['parťák', 'cizí']) {
    const { G } = nova('vorkuta', 61);
    G.isHome = () => true;
    S.inv = [mk('vonavka', 1)];
    const druh = kdo === 'parťák';
    for (const i of JIDLO_DARY.slice(0, n)) add(druh ? S.store : S.inv, mk(i, 1));
    const c = novyClovek('vorkuta/x', rng(5), 'sever'),
      q = osoba(G, 9);
    G.c.crew = [q];
    const vse = druh ? moznostiDruh(G, q, 'dat') : moznosti(G, { npc: { c, hot: {} } } as any, 'dat'),
      videt = new Set<string>();
    over(
      vse.some(m => m.id.startsWith('dej:vonavka')),
      `${kdo}, ${n} jídel: voňavku nejde dát`
    );
    for (let i = 0; i < 6; i++) {
      const L = strana(vse, i);
      over(L.length <= 9, `${kdo}: na stránce je ${L.length} voleb`);
      over((L.at(-1)!.id === 'dalsi') === vse.length > 9, `${kdo}, ${vse.length} darů: další stránka nesedí`);
      for (const m of L) videt.add(m.id);
    }
    over(
      vse.every(m => videt.has(m.id)),
      `${kdo}: na některý dar se listováním nedojde`
    );
  }

// ——— trasy: řidič má stejné ceny jako hráč, stráž dostane, jen když se jede, a dvě trasy si nikdo nesplete ———
/** Jedna trasa Vorkuta – Inta s vlastními sklady na obou koncích. */
function trasa(tam: string, x: any = {}, K: any = { tdo: true }) {
  const q = nova('vorkuta', 171995);
  druhe('inta');
  S.trate = [klicTrati('vorkuta', 'inta')];
  S.t = 8 * 1440 + 600;
  Object.assign(q.G, { isHome: () => true, vozySem: bez });
  const a = auto('uaz', 'a1', 'vorkuta', x);
  S.auta = [a];
  return { ...q, a, zaloz: (straz = 0) => T.zalozTrasu(q.G, a, 'vorkuta', 'inta', tam, '', straz, K) };
}
const CENY = new Map<string, number>();
for (const hak of [false, true])
  for (const infl of [0, 0.5]) {
    // na kole se za den nedojede: náklad je večer ještě na nosiči
    let t: any,
      n: any,
      rub = 0;
    // když se kolo hned první den porouchá, nic neveze: zkusí se další den
    for (let i = 0; i < 8 && !n; i++) {
      const { G, a, zaloz } = trasa('obili');
      a.t = 'kolo';
      S.moc.infl = infl;
      if (hak) S.moc.hacky = ['neuroda'];
      for (const c of Object.values(S.cities)) Object.assign(c, { zak: [], zakD: dayN() });
      zaloz();
      rub = S.rub;
      T.denTras(G, []);
      t = T.trasy()[0];
      n = t.nak?.[0];
    }
    if (!n) {
      over(false, `obilí, neúroda ${hak}, tisk ${infl}: řidič nic nekoupil (${t.proc}, ${t.ne})`);
      continue;
    }
    over(rub - S.rub >= n[2] - 1, 'řidič nezaplatil, co veze');
    CENY.set(`${hak}${infl}`, n[2] / n[1]);
  }
over(CENY.get('true0')! > CENY.get('false0')! * 1.9, `neúroda: řidič platí ${CENY.get('true0')} proti ${CENY.get('false0')}`);
over(CENY.get('false0.5')! > CENY.get('false0')! * 1.4, `tisk talónů: řidič platí ${CENY.get('false0.5')} proti ${CENY.get('false0')}`);
for (const straz of [0, 1, 3])
  for (const proc of ['opotřebený', 'v opravně']) {
    const { G, a, zaloz } = trasa('ocel', {}, { sklad: true, tdo: true });
    S.store = [];
    zaloz(straz);
    a.st = proc === 'opotřebený' ? 11 : 60;
    if (proc !== 'opotřebený') T.trasy()[0].stoji = dayN() + 2;
    S.rub = 17;
    const N: string[] = [];
    T.denTras(G, N);
    const t = T.trasy()[0];
    over(!t.bezM, `${proc}, stráž ${straz}: řidič stojí kvůli mzdě stráže, která nejede`);
    if (proc === 'opotřebený') over(!!t.opr && S.rub < 1, `stráž ${straz}: oprava nezačala, zbývá ${S.rub}`);
    else over(S.rub === 8, `stráž ${straz}: za den v opravně zaplaceno ${17 - S.rub}`);
  }
{
  const { G } = trasa('ocel');
  S.auta = ['a9tc135', 'a9u135', 'b135'].map(id => auto('uaz', id));
  for (const a of S.auta as any[]) T.zalozTrasu(G, a, 'vorkuta', 'inta', 'ocel', '', 0);
  over(new Set(T.trasy().map(t => t.id)).size === 3, 'dvě trasy mají stejnou značku');
}

// ——— Moskva: sestup a omdlení se dokončí, i když se hra zavře v půlce, a právě jednou ———
over(STANICE_M.length > 9, 'chybí stanice');
for (const jak of ['načte se', 'padl', 'jinde', 'běží jinak']) {
  const { G } = nova('moskva', 61),
    sel: string[] = [];
  mos().dolu = 1;
  if (jak === 'padl') S.hp = 0;
  if (jak === 'jinde') S.city = 'moskva#2';
  G.city = { ...G.city, blds: [{ id: 0, x: 0, z: 0, stanic: 0 }] };
  G.enterFloor = () => sel.push('dolů');
  G.poSmrti = () => S.hp <= 0;
  if (jak === 'běží jinak') G.lock = true;
  dokonciSestup(G);
  await chvili();
  if (jak === 'běží jinak') {
    over(!sel.length && mos().dolu, 'sestup nepočkal, až se odemkne');
    G.lock = false;
  }
  for (let i = 0; i < 6; i++) await chvili();
  dokonciSestup(G);
  for (let i = 0; i < 6; i++) await chvili();
  const ma = jak === 'načte se' || jak === 'běží jinak';
  over(sel.length === +ma, `sestup, ${jak}: sešlo se ${sel.length}×`);
  over(!mos().dolu, `sestup, ${jak}: zůstal rozběhnutý`);
  if (ma) over(mos().vstup === 'moskva~vystaviste', `sestup, ${jak}: nahoru by se platilo`);
}
{
  const { G } = nova('moskva', 61),
    stopa: string[] = [];
  let dohasni: any;
  G.fade = (f: any) => (dohasni = f);
  const usni = () => omdli(G, 'ulice', 30, 'x', () => stopa.push('jinde')),
    t0 = S.t;
  usni();
  over(mos().mdlo === 'ulice' && G.lock && S.t === t0, 'omdlení se nezapsalo dřív, než se setmělo');
  // hra se zavřela a načetla: probere se právě jednou
  G.lock = false;
  G.fade = (f: any) => f();
  proberSe(G, () => true, usni);
  for (let i = 0; i < 4; i++) await chvili();
  over(stopa.length === 1 && S.t === t0 + 30 && !mos().mdlo && !G.lock, `po načtení: ${stopa.length}×, ${S.t - t0} min`);
  over(!!dohasni, 'nesetmělo se');
}

// ——— prodej: co leží ve vagonech, to s vlakem nezmizí ———
for (const co of ['nic', 'náklad', 'věc v zásuvce', 'past']) {
  const { G, a } = kolej('vorkuta');
  a.nak = [];
  if (co === 'náklad') a.nak = [kusy('uhli', 3)];
  const w = (a.ves = { boxes: {}, pasti: [] } as any);
  if (co === 'věc v zásuvce') w.boxes.x = [mk('chleb', 1)];
  if (co === 'past') w.pasti = [{ t: 'past', x: 1, z: 1 }];
  const rub = S.rub,
    jde = !SO.nejdeProdat(a);
  prodejAuto(a);
  over(jde === (co === 'nic'), `prodej vlaku, ${co}: „${SO.nejdeProdat(a)}“`);
  over(!(S.auta as any[]).includes(a) === jde && S.rub > rub === jde, `prodej vlaku, ${co}: okno a prodej se neshodnou`);
}

// ——— stěhování: jede tolik lidí, kolik je napsáno ———
for (const veci of [0, 1, 7])
  for (const vozu of [1, 2]) {
    const { G } = nova('vorkuta', 171995);
    druhe('inta');
    G.c.lidi = 30;
    G.isHome = () => true;
    S.store = [kusy('zapalky', veci || 1), kusy('drevo', 300)];
    if (!veci) S.store.shift();
    const P = planSteh(G, 'inta', { vozu }),
      l = P.K.find(k => k.id === 'lide');
    if (!l) {
      over(false, 'plán nezná lidi');
      continue;
    }
    over(l.ks === Math.floor(l.jede + 1e-9) && Number.isInteger(l.ks), `stěhování, ${vozu} vozů: ${l.ks} lidí na ${l.jede} místech`);
    over(P.K.reduce((a, k) => a + k.jede, 0) <= P.kap + 1e-6, 'veze se víc, než se vejde');
  }
for (const kolik of [0, 1, 2, 9]) {
  nova('vorkuta', 171995);
  druhe('inta');
  const L = [10, 80, 40].map((vz, i) => Object.assign(novyClovek('vorkuta/p' + i, rng(i), 'sever'), { prist: 1, vz, mesto: 'vorkuta', id: 'p' + i }));
  for (const c of L) S.lide[c.id] = c as any;
  prestehujPozvane('vorkuta', 'inta', kolik);
  const jeli = L.filter(c => c.mesto === 'inta').map(c => c.vz);
  over(text(jeli.sort((a, b) => b - a)) === text([80, 40, 10].slice(0, kolik)), `pozvaní, místo pro ${kolik}: jeli ${jeli}`);
}
for (const [hoste, jede, bylo] of [
  [[1, 1, 1], 1, 6],
  [[1, 1, 1], 3, 6],
  [[5, 3, 1], 4, 12],
  [[2, 2], 9, 9],
  [[7], 3, 20]
] as [number[], number, number][]) {
  nova('vorkuta', 171995);
  S.tma = { m: Object.fromEntries(hoste.map((u, i) => ['m' + i, { u, uk: { vorkuta: u } }])) } as any;
  hosteJedou('vorkuta', 'inta', jede, bylo);
  const M = Object.values(S.tma!.m) as any[],
    v = (m: string) => M.reduce((a, x) => a + (x.uk?.[m] || 0), 0),
    vsech = hoste.reduce((a, n) => a + n, 0);
  over(v('inta') <= jede && v('inta') + v('vorkuta') === vsech, `hosté ${hoste}, jede ${jede} z ${bylo}: jelo ${v('inta')}, zbylo ${v('vorkuta')}`);
  over(Math.abs(v('inta') - (vsech * jede) / bylo) <= 1, `hosté ${hoste}: jelo jich ${v('inta')}`);
  M.forEach((x, i) =>
    over((x.uk.inta || 0) <= hoste[i] && (x.uk.vorkuta || 0) >= 0, `hosté ${hoste}: z jednoho města jich jelo víc, než jich tam bylo`)
  );
}

// ——— souboj: překvapení skončí s prvním hlukem ———
for (const [i, tichy] of [
  ['granat', false],
  ['kourovka', true],
  ['plyn', true],
  ['molotov', false],
  ['svetlice', false],
  ['dynamit', false]
] as [string, boolean][]) {
  const d = ITEMS[i];
  const { G, f, postav } = boj();
  postav('lupic', 14);
  f.zaloha = f.zeTmy = true;
  f.my = true;
  await f.dopad(d, 6, 3, G.me);
  over(f.zaloha === tichy, `${d.cs}: po dopadu o hráči ${f.zaloha ? 'nevědí' : 'vědí'}`);
}
{
  const { f, postav } = boj(),
    u = postav('lupic', 3);
  f.zaloha = true;
  await f.harm(u, 3, false, ITEMS.nuz);
  over(!f.zaloha, 'kdo dostal ránu, ten o hráči nejspíš ví');
}
// Rozmach: co zbraň umí, to dostanou všichni, na které dosáhl, a dosah nikdo jiný
for (const jm of ['', 'kotva', 'atamanka'])
  for (const kolik of [1, 3]) {
    const { G, f, postav } = boj();
    S.cls = 'hornik';
    S.eq.zbran = { i: 'sekera', n: 1, q: 0, m: [], ...(jm && { jm }) } as any;
    const L = [
        [3, 3],
        [1, 3],
        [2, 4]
      ]
        .slice(0, kolik)
        .map(([x, z]) => postav('lupic', x, z)),
      mimo = postav('lupic', 9);
    for (const u of [...L, mimo]) ((u.hp = u.max = 5000), (u.anim = async () => {}));
    f.my = true;
    f.ap = 99;
    G.me.anim = async () => {};
    await f.skill();
    over(
      L.every(u => u.hp < 5000),
      `Rozmach ${jm}: někoho minul`
    );
    over(mimo.hp === 5000 && !mimo.prib, `Rozmach ${jm}: trefil i toho v dálce`);
    if (jm === 'kotva')
      over(
        L.every(u => u.prib),
        'Rozmach s kotvou: nepřibil všechny'
      );
    if (jm === 'atamanka') over(f.used.has('atamanka'), 'Rozmach s Atamankou: první rána zůstala na příště');
    over(!f.bije && !f.dozniva, 'Rozmach: něco po něm zůstalo viset');
  }

// ——— mapa: kdy se cesty přepočítají ———
{
  const { a } = kolej('vorkuta', ['sluzba', 'spaci']),
    k0 = klicCest();
  a.vag = ['sluzba', 'nakladni'];
  over(klicCest() !== k0, 'cesty: jiný vagon stejného počtu se nepoznal');
  const k1 = klicCest();
  S.parta[0].zran = S.t + 600;
  over(klicCest() !== k1, 'cesty: zraněný topič se nepoznal');
}

// ——— velká vánice: předpověď, dům i lano ———
for (const od of [-1, 6, 30, 50]) {
  const { G } = nova('vorkuta', 171995);
  S.t = 8 * 1440 + 600;
  if (od >= 0) S.van = { od: 8 * 1440 + od * 60, do: 8 * 1440 + od * 60 + 40 * 60, kr: G.c.kraj, dal: 1e9, b: [] } as any;
  G.c.stations.radio = 3;
  for (const p of predpoved()) {
    const d = dayN() + p.d,
      t0 = (d - 1) * 1440,
      v = S.van,
      je = !!v && v.od < t0 + 1440 && v.do > t0;
    over(p.velka === je, `předpověď na ${p.d}. den, vánice od ${od}: velká ${p.velka}`);
    if (!je) over(p.boure === boureCeka(d), 'předpověď: obyčejná vánice nesedí');
    let [a, b] = [99, -99];
    for (let h = 0; h < 24; h++) {
      const x = tempV(G.c, t0 + h * 60);
      ((a = Math.min(a, x)), (b = Math.max(b, x)));
    }
    over(p.od <= a + 0.6 && p.do >= b - 0.6, `předpověď na ${p.d}. den: ${p.od} až ${p.do}, bude ${a} až ${b}`);
  }
}
for (const k of ['ut', 'lano'] as const) {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  S.van = { od: S.t - 60, do: S.t + 3000, kr: G.c.kraj, dal: 1e9, b: [] } as any;
  G.isHome = () => true;
  for (const [i, n] of V.UKONY[k].da) add(S.store, mk(i, n * 3));
  over(V.udelejU(G, k) && V.maU(k, 'vorkuta') && !V.maU(k, 'inta'), `${k}: platí i v jiném městě`);
  over(!V.udelejU(G, k), `${k}: jde udělat dvakrát`);
  nacti();
  over(V.maU(k, 'vorkuta'), `${k}: po načtení zmizelo`);
  (S.van as any)[k] = 1;
  over(V.maU(k, 'vorkuta') && !V.maU(k, 'inta'), `${k}: ze starší hry platí jinde než doma`);
}
// příprava doma počítá batoh a hráče, jen když tam opravdu je
for (const kde of ['doma', 'jinde']) {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  G.c.stations.kamna = 2;
  S.van = { od: S.t + 60, do: S.t + 3000, kr: G.c.kraj, dal: 1e9, b: [] } as any;
  S.store = [mk('chleb', 20), kusy('uhli', 50)];
  if (kde === 'jinde') presun(G, 'inta');
  S.inv = [mk('chleb', 7)];
  const j = V.priprava().find(r => r.k === 'jidlo')!;
  over(V.zasobyDomu().jidlo === (kde === 'doma' ? 27 : 20), `příprava, hráč ${kde}: jídla ${V.zasobyDomu().jidlo}`);
  over(j.treba > 0 === (kde === 'doma'), `příprava, hráč ${kde}: potřeba ${j.treba}`);
}
// první večer: kdo stojí v domě mimo byt, toho značka dovede domů, ať je v kterémkoliv kroku
for (const krok of ['tma', 'kamna', 'okno', 'skrine', 'radio', 'zacatek'] as const)
  for (const kde of ['na svém patře', 'jinde v domě']) {
    const { G } = nova('vorkuta', 61),
      zn = (k: string, ic: string, c = 'd p l') => ({ k, ic, c, p: [1, 1, 1] as [number, number, number], f: bez });
    if (krok === 'zacatek') S.prolog = { id: 'polar', k: 99, z: {}, d: S.city } as any;
    else S.uvod = { k: krok } as any;
    Object.assign(G, { isHome: () => false, floor: { ...doma(G.c), y: 0, puts: [], rooms: [] }, lvl: { boxes: [], doors: [] } });
    const O = [
        zn('d0/1/2:10', 'door', 'd l'),
        zn('up', 'stairs', 'l'),
        zn('dn', 'dolu', 'l'),
        kde === 'na svém patře' ? zn('d0/1/2:11', 'home') : zn('domu', 'home', 'p l')
      ],
      L = ((SPD.sim = false), uvodZnacky(G, O)).filter(m => /uvz/.test(m.c));
    SPD.sim = true;
    over(L.length === 1 && L[0].ic === 'home', `úvod, ${krok}, ${kde}: vede ${text(L.map(m => m.k))}`);
  }
// ——— obrana: kolik děl opravdu pojede, tolik jich slíbí doma i na dálku ———
const NAJEZD = { p: [{ k: 'r' }] },
  KLID = { p: [{ k: 'r', ne: 1 }] },
  NOC = { p: [{ k: 'n' }] },
  CERVENA = { p: [{ k: 's', s: 0 }] };
const dvurV = (vitr: number) => {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  S.t = 29 * 1440 + 22 * 60;
  S.vyz = VYZKUM.filter(x => !x.nek).map(x => x.id);
  Object.assign(G, { lvl: G.city.lvl, defense: Hra.prototype.defense, dvorek: (Dvur.prototype as any).dvorek });
  Object.assign(G.yard.env, { obd: 2, spi: false, T: 20, vitr, snih: false, led: false });
  G.yard.night = true;
  S.store = [mk('voda', 20)];
  return G;
};
const DILA: [number, number][] = [
  [4, 0],
  [4, 3],
  [0, 5]
];
for (const [zdroj, zx] of [
  ['kotel', { in: { uhli: 9 } }],
  ['agregat', { in: { ropa: 9 } }],
  ['akumulator', { e: 300 }],
  ['kotel', {}]
] as [string, any][])
  for (const zKdy of [undefined, NAJEZD, KLID, NOC])
    for (const [dKdy, sig] of [
      [undefined, undefined],
      [NAJEZD, undefined],
      [CERVENA, undefined],
      [CERVENA, [{ p: [] }, NOC]],
      [CERVENA, [NOC]]
    ] as [any, any][])
      for (const del of [1, 3])
        for (const obr of [undefined, 0]) {
          const G = dvurV(1),
            Y = G.yard,
            c = G.c;
          Y.y.obr = obr;
          if (sig) Y.y.sig = structuredClone(sig);
          sestava(Y, [
            [zdroj, 0, 0, { ...structuredClone(zx), kdy: zKdy && structuredClone(zKdy) }],
            ...DILA.slice(0, del).map(([x, z]) => ['delo', x, z, { kdy: dKdy && structuredClone(dKdy) }] as [string, number, number, any]),
            ...(dKdy === CERVENA ? [['velin', 8, 0] as [string, number, number]] : [])
          ]);
          const kdo = `${zdroj}${zx.in || zx.e ? '' : ' bez paliva'} ${text(zKdy)}, ${del} děl ${text(dKdy)}, signály ${text(sig)}, přednost ${obr}`;
          Y.run(2);
          const doma = G.dvorek().bezi('delo'),
            pred = text(c.yard);
          G.dvorek().bezi('delo');
          over(text(c.yard) === pred, `${kdo}: dotaz na obranu něco změnil`);
          Y.naloz();
          presun(G, 'inta');
          const dal = dvorekZdalky(c).bezi('delo');
          presun(G, 'vorkuta');
          Y.env.najezd = true;
          Y.run(3);
          const jede = c.yard.m.filter((m: any) => m.k === 'delo' && Y.rt.get(m).st === 'jede').length;
          over(doma === jede && dal === jede, `${kdo}: při nájezdu jede ${jede}, doma slíbeno ${doma}, na dálku ${dal}`);
        }
// slabý vítr se dělí mezi všechna děla, i když přednost obrany hráč vypnul
for (const obr of [undefined, 0]) {
  const G = dvurV(0.4),
    Y = G.yard;
  Y.y.obr = obr;
  sestava(Y, [['vetrnik', 0, 0], ...DILA.map(([x, z]) => ['delo', x + 1, z, { kdy: structuredClone(NAJEZD) }] as [string, number, number, any])]);
  Y.run(2);
  over(G.dvorek().bezi('delo') === 0, `větrník, přednost ${obr}: slíbeno ${G.dvorek().bezi('delo')} děl z ${Math.round(Y.kw)} kW`);
}
// kulomet dostane každou ráži, které je celá krabička, i když jednu z nich má na starosti stojící dílna
for (const [i762, i9] of [
  [0, 36],
  [4, 36],
  [5, 36],
  [40, 0],
  [5, 0]
])
  for (const dilna of [false, true]) {
    const G = dvurV(1),
      Y = G.yard;
    S.store = [kusy('naboje762', i762), kusy('naboje9', i9)].filter(s => s.n);
    const M = sestava(Y, [
      ['kotel', 0, 0, { in: { uhli: 40 } }],
      ['vozovna', 4, 0],
      ['kulomet', 4, 4],
      ...(dilna ? [['municka', 5, 4, { r: 1 }] as [string, number, number, any]] : [])
    ]);
    Y.run(120);
    const krabic = Math.floor(i762 / kusy('naboje762', 1).n / 5) + Math.floor(i9 / 6);
    over(!krabic || (M[2].am || 0) > 0, `kulomet, ${i762}× 7,62 a ${i9}× 9 mm, dílna ${dilna}: v zásobníku ${M[2].am || 0}`);
  }

// ——— učení: jedna práce může učit dvě věci a žádná z nich není opakování té druhé ———
for (const L of [
  ['mec', 'riz'],
  ['riz', 'mec']
] as ('mec' | 'riz')[][]) {
  nova('vorkuta', 61);
  Object.assign(S, { cv: {}, volby: [], hp: 80 });
  Object.assign(S.dov, { mec: 12, riz: 24.8 });
  const sam = pokus('riz', 24.8, 30);
  for (const d of L) cvic(d, d === 'mec' ? 70 : 30, 'vrak');
  over(S.dov.riz === sam && S.volby.some(v => v[0] === 'riz' && v[1] === 25), `${L}: řízení ${S.dov.riz}, samostatně ${sam}`);
  const prvni = S.dov.riz - 24.8;
  cvic('riz', 30, 'vrak');
  over(S.dov.riz - sam < prvni * 0.7, 'opakování téže práce už tolik nenaučí');
  S.hp = 0;
  const pred = text(S.dov);
  cvic('mec', 70, 'jina');
  over(text(S.dov) === pred, 'kdo u práce padl, ten se něco naučil');
}

// ——— karty: vsadí se ten kus, který si hráč vybral, a po smrti přání počká ———
for (const [a, b] of [
  ['sever', 'stred'],
  ['stred', 'sever']
])
  for (const kdo of ['hráč', 'soused']) {
    const { G } = nova('vorkuta', 61),
      kus = (kr: string): St => ({ i: 'vatnik', n: 1, q: 2, o: 8, m: [['heat', 2]], kr }) as St,
      [prvni, druhy, jiny] = [kus(a), kus(b), kus('jih')];
    S.inv = kdo === 'hráč' ? [prvni, druhy] : [jiny];
    const n: any = { rub: 0, goods: kdo === 'hráč' ? [jiny] : [prvni, druhy], hot: {} },
      z: any = { id: 'vec', moje: { ...(kdo === 'hráč' ? druhy : jiny) }, jeho: { ...(kdo === 'hráč' ? jiny : druhy) } };
    over(vloz({ id: 'x', jm: 'x', f: false, por: 'l1', c: { id: 'x' }, n } as any, z, G), 'vsadit nešlo');
    const zbyl = (kdo === 'hráč' ? S.inv : n.goods) as St[];
    over(zbyl.length === 1 && zbyl[0].kr === a, `sázka, ${kdo}: na stůl šel jiný střih, zbyl ${zbyl[0]?.kr}`);
  }
for (const zije of [true, false]) {
  const { G } = nova('vorkuta', 61),
    c = novyClovek('vorkuta/k', rng(4), 'sever');
  c.prani = 'spolecnost';
  S.lide[c.id] = c;
  Object.assign(G, { maTip: () => false, tip: () => '' });
  if (!zije) G.pass = (m: number) => ((S.t += m), (S.hp = 0));
  const rub = S.rub,
    p: any = { id: 's1', jm: c.name, f: c.f, por: c.por, c, n: { c, rub: 100, goods: [], hot: {}, mood: 0 } },
    z: any = { id: 'rub', rub: 20 },
    veci = S.inv.length;
  vloz(p, z, G);
  dohraj(G, [p], z, 0);
  over(S.rub === rub - 20 && p.n.rub === 120, 'karty: sázka se nevypořádala');
  over(
    !c.prani === zije && !!S.stats.prosby === zije && S.inv.length > veci === zije,
    `karty, ${zije ? 'živý' : 'po smrti'}: přání ${c.prani}, proseb ${S.stats.prosby}`
  );
}

// ——— spěchající soused: dvě otázky, ať se hráč ptá v jakémkoliv pořadí ———
{
  const { G } = nova('vorkuta', 61),
    c = novyClovek('vorkuta/s', rng(6), 'sever');
  c.rysy = ['pracovity', 'hodny'];
  for (let d = 0; d < 200 && nalada(c) !== 'spech'; d++) S.t += 1440;
  over(nalada(c) === 'spech', 'spěchajícího souseda se nepodařilo najít');
  const PTANI = ['tip', 'zpravy', 'osobe', 'lidi'];
  for (const x of PTANI)
    for (const y of PTANI) {
      const hot: Record<string, number> = {},
        muze = () => moznosti(G, { npc: { c, hot, goods: [], mood: 0 } } as any, 'ptat').filter(m => PTANI.includes(m.id) && !m.off);
      over(muze().length === 4, 'na začátku se nedá ptát na všechno');
      hot[x] = (hot[x] || 0) + 1;
      over(muze().length === (x === 'osobe' ? 4 : 3), `po otázce „${x}“ zbývá ${muze().length}`);
      hot[y] = (hot[y] || 0) + 1;
      over(!muze().length, `po „${x}“ a „${y}“ odpovídá dál na ${muze().map(m => m.id)}`);
    }
}
// paměť na tváře: to hlavní je vidět hned, zbytek se musí poznat řečí
for (const pamet of [false, true])
  for (let i = 0; i < 40; i++) {
    nova('vorkuta', 61);
    S.str = pamet ? ['pamet'] : [];
    const n = makeNpc('s' + i, 30 + i, i % 5 === 0, 'sever');
    over(n.c!.zn.length === +pamet, `paměť ${pamet}: poznáno ${n.c!.zn}`);
    if (pamet)
      over(
        n.c!.zn[0] === hlavniRys(n.c!) && povaha({ ...n.c!, rysy: n.c!.zn } as any) === n.trait,
        `poznaná vlastnost ${n.c!.zn[0]} nesedí k povaze ${n.trait}`
      );
  }

// ——— úkoly: co je prodej, to se počítá, ať se prodává kdekoliv, a splněný slib z rádia je splněná prosba ———
{
  nova('vorkuta', 61);
  const k = (S.kram = {
      m: 'vorkuta',
      p: [0, 0, 0],
      l: 1,
      jm: 'A',
      b: 0,
      Z: [],
      c: {},
      d: {},
      t: S.t,
      pov: 40,
      D: [],
      dn: [0, 0, 0, 0],
      pr: {},
      ob: [],
      dl: [],
      den: dayN(),
      ch: {}
    } as any),
    zisk = mer('prodano');
  k.Z.push(kusy('zlato', 10));
  for (let i = 0; i < 10; i++)
    prodano(
      k,
      k.Z.find(s => s.i === 'zlato')!,
      1,
      110.3
    );
  over(mer('prodano') - zisk === 1103 && Math.round(S.stats.kramRub!) === 1103, `krám utržil ${S.stats.kramRub}, počítá se ${mer('prodano') - zisk}`);
}
{
  const { G } = nova('vorkuta', 61);
  S.stats = {};
  G.c.houses['3/0'] = {};
  S.ukoly = [{ id: 'h1', k: 'h_dum', n: 1, h: 0, mesto: 'vorkuta', key: '3/0/1/1', od: S.t, hl: 'zkouska' } as any];
  Object.assign(G, { xp: () => 0 });
  const pred = mer('ukoly');
  try {
    splnenoMoc(G, 'dum', '3/0');
  } catch {}
  over(mer('ukoly') === pred + 1, 'splněný slib z rádia se Věřícím nepočítá');
}

// ——— cizí kraj: k pultu vede cesta jen tam, kde nějaký je ———
for (let i = 0; i < 4; i++) {
  const { G } = nova('vorkuta', 4242),
    kde = ['saratov', ...okoli('saratov').map(m => m.id)][i];
  if (!kde) break;
  S.t = 30 * 1440;
  druhe(kde);
  presun(G, kde);
  const s = soused(),
    trh = postavMesto(S.cities[kde], true).spots.some(q => q.t === 'trh');
  over(!!s && !!s.tady === trh, `${kde}: trh ${trh}, rada ${text(s)}`);
  if (s && !trh) over(s.m === 'saratov', `${kde}: rada vede do ${s.m}`);
}
// opravy za polovic jsou za polovic u každé opravy
{
  nova('vorkuta', 61);
  const bez1 = cenaTrafa(),
    vrak: any = auto('uaz', 'v1', 'vorkuta', { vrak: 1 }),
    bezV = cenaVraku(vrak);
  S.umi = [...(S.umi || []), 'mecLevne'];
  for (const [co, A, B] of [
    ['trafo', bez1, cenaTrafa()],
    ['vrak', bezV, cenaVraku(vrak)]
  ] as [string, [string, number][], [string, number][]][])
    A.forEach(([i, n], k) => over(Math.abs(B[k][1] - n / 2) <= 0.6, `${co}: ${i} ${n}, se schopností ${B[k][1]}`));
}
konec();
