// Výhled říká to, co se pak opravdu stane, kdo padl, ten už nic neudělá, a co hráč vrátí nebo přeruší, to je přesně jako předtím.
import { auto, bez, boj, druhe, kolej, konec, nova, over, pocet, text } from './svet';
import { Level, E_WALL } from '../../src/world/level';
import { Efekty } from '../../src/game/efekty';
import { doslapl, sklapla } from '../../src/game/umim';
import { dosahZ, strili } from '../../src/game/combat';
import { ITEMS } from '../../src/data/items';
import { AUT } from '../../src/data/auta';
import * as T from '../../src/game/trasy';
import * as O from '../../src/game/obchod';
import * as D from '../../src/game/dilna';
import { RECM } from '../../src/data/kraft';
import { IX, M } from '../../src/game/svaz';
import { klicTrati, odkudVlak, stojici } from '../../src/game/koleje';
import { kudyTam } from '../../src/game/kudytam';
import { planCesty } from '../../src/game/doprava';
import * as Z from '../../src/game/zastavky';
import * as J from '../../src/game/nevysvetlene';
import { svitBaterky } from '../../src/game/strach';
import { pomuze, vNouzi } from '../../src/game/civil';
import { novyClovek, pribuzny } from '../../src/game/lide';
import { denLidi, svedci } from '../../src/game/osudy';
import * as P from '../../src/game/pani';
import { nocT } from '../../src/game/tma';
import { kontext } from '../../src/game/tahy';
import * as tov from '../../src/game/tovarna';
import { Dvur } from '../../src/game/dvur';
import { Stavby } from '../../src/ui/stavba';
import { R, rng } from '../../src/core/rng';
import { audio } from '../../src/audio/audio';
import { S, dayN, has, kg, kusy, maxKg, mk, mod, vahaKs, vyndejZe } from '../../src/core/state';

const blizko = (a: number, b: number, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b)),
  pokoj = (zed = false) => {
    const L = new Level('patro', 0, 0, 20, 9);
    if (zed) for (let z = 0; z < 9; z++) L.setEdge(3, z, 'W', E_WALL);
    return L;
  };

// ═════════ 1. boj: kdo padl, ten nestřílí ani nekouše; výbuch a kouř neprojdou zdí ═════════
{
  // mina vedle spojence: ať je to člověk z party, přivolaný střelec nebo kulomet
  for (const kdo of ['parta', 'pomoc', 'kulomet'])
    for (const hp of [5, 90]) {
      const { G, f, postav, parta } = boj(),
        w = postav('medved', 6),
        m = parta(5, 3);
      G.units.push(m);
      Object.assign(m, { side: 'druh', hp, max: 90, docasny: kdo === 'parta' ? undefined : true, kulomet: kdo === 'kulomet' || undefined });
      if (kdo === 'parta') S.parta = [m.crew];
      sklapla(G, 'mina', 6, 3, w);
      const padl = m.hp <= 0;
      over(padl === (hp === 5), `mina, ${kdo}: zbylo ${m.hp} z ${hp}`);
      over(f.mates.includes(m) === !padl, `mina, ${kdo}: ${padl ? 'padl a pořád bojuje' : 'zmizel z boje'}`);
      if (padl) over(kdo !== 'parta' || (m.crew.zran > S.t && f.down.includes(m)), `mina, ${kdo}: po boji ho nikdo neodnese`);
    }
  // vlk skáče do pasti: mrtvý nekousne, živý ano
  for (const [t, hp, zije] of [
    ['past', 5, false],
    ['past', 500, true],
    ['', 5, true]
  ] as [string, number, boolean][]) {
    const { G, f, postav } = boj(),
      w = postav('vlk', 6),
      dalsi = postav('vlk', 15);
    G.pastiM = [];
    w.hp = w.max = hp;
    if (t) G.c.pasti = [{ k: 'ulice', x: 3, z: 3, t }];
    w.goto = ([p]: any) => (([w.x, w.z] = p), doslapl(G, w));
    G.potichu = (u: any) => ((u.st = 'mrtvy'), (f.foes = f.foes.filter((q: any) => q !== u)));
    let kous = 0;
    f.udri = async () => void kous++;
    const dal = await f.skoc(w, { x: 2, z: 3 });
    over(kous > 0 === zije && dal === zije, `skok ${t || 'bez pasti'}, ${hp} životů: kousl ${kous}×, bojuje dál ${dal}`);
    over(f.foes.includes(dalsi), 'skok smazal druhého vlka');
  }
  // výbuch přes zeď
  for (const zed of [false, true]) {
    const { G, postav } = boj();
    G.lvl = pokoj(zed);
    Object.assign(G.me, { x: 2, z: 3 });
    const w = postav('medved', 3),
      vedle = postav('medved', 2, 4),
      zdr = S.hp;
    vedle.x = 2;
    sklapla(G, 'mina', 3, 3, w);
    over(w.hp < w.max, `mina${zed ? ' za zdí' : ''}: toho, kdo šlápl, netrefila`);
    over(S.hp < zdr === !zed && vedle.hp < vedle.max === !zed, `mina${zed ? ' za zdí' : ''}: hráč ${zdr} → ${S.hp}, vedle ${vedle.hp}`);
  }
  // kouř: rozhoduje, kam se opravdu dostal
  for (const zed of [false, true])
    for (const [x, z] of [
      [5, 5],
      [5, 3]
    ]) {
      const L = new Level('patro', 0, 0, 20, 9);
      if (zed) for (let i = 0; i < 20; i++) L.setEdge(i, 4, 'N', E_WALL);
      const ef: any = Object.create(Efekty.prototype);
      Object.assign(ef, { G: { lvl: L }, kourim: [{ x, z, r: 2.6, g: { userData: {} } }] });
      over(ef.vKouri(2, 3, 8, 3) === (!zed || z < 4), `kouř na ${x},${z}${zed ? ' a zeď' : ''}: ${ef.vKouri(2, 3, 8, 3)}`);
    }
  // zbraně: kosa seká, i když dosáhne dál. Stejně pro hráče i pro partu
  for (const d of Object.values(ITEMS).filter(d => d.slot === 'zbran')) {
    over(strili(d) === (d.rng || 0) > 2, `${d.id}: střílí ${strili(d)}`);
    over(strili(d) || !d.ammo, `${d.id}: má náboje a nestřílí`);
    over(dosahZ(d) >= 1.5 && (strili(d) || dosahZ(d) < 3), `${d.id}: dosah ${dosahZ(d)}`);
  }
  for (const r of [2, 3]) {
    const { G, f, postav, parta } = boj(),
      u = parta(2, 3),
      w = postav('lupic', 2 + r);
    G.me.x = 1;
    u.crew.eq.zbran = mk('kosa');
    w.hp = w.max = 9999;
    let kde = -1,
      kour = 0;
    f.ef.vKouri = () => (kour++, true);
    f.blow = async () => void (kde < 0 && (kde = w.x - u.x));
    f.harm = async () => {};
    await f.mateTurn(u);
    over(kde === 2, `parťák s kosou na ${r} pole: sekl ze ${kde}`);
    over(!kour, 'parťákovi s kosou vadí kouř jako střelci');
  }
  // kulomet: kdo je na šikmo dál, než dostřelí, ten nezastíní toho, na koho dosáhne
  for (const [cile, kam] of [
    [[[17, 3]], 17],
    [[[17, 3], [13, 13]], 17], // prettier-ignore
    [[[13, 13]], -1],
    [[[9, 3], [17, 3]], 9] // prettier-ignore
  ] as [[number, number][], number][])
    for (const rozk of ['', 'umne', 'kryj']) {
      const { G, f, postav, parta } = boj(),
        u = parta(3, 3);
      G.lvl = new Level('patro', 0, 0, 32, 20);
      u.kulomet = true;
      S.rozkaz = rozk as any;
      for (const [x, z] of cile) Object.assign(postav('vojak', x, z), { hp: 9999, max: 9999 });
      let kdo = -1;
      f.blow = async (_: any, w: any) => void (kdo = w.x);
      f.harm = async () => {};
      await f.mateTurn(u);
      over(kdo === kam, `kulomet, cíle ${text(cile)}, rozkaz ${rozk || 'po svém'}: střílel na ${kdo}`);
    }
}

// ═════════ 2. trasy: výhled dvou týdnů je to, co se pak opravdu odveze ═════════
{
  const zaloz = (G: any, a: any, x: string, y: string, tam: string, zpet = '', K: any = { sklad: true, tdo: true }) => {
      const r = T.zalozTrasu(G, a, x, y, tam, zpet, 0, K);
      over(r === 'ok', `${a.t} ${tam}/${zpet}: trasa nejde založit: ${r}`);
      return T.trasy().find(t => t.auto === a.id)!;
    },
    svet = (vozy: string[]) => {
      const q = nova('vorkuta', 171995);
      S.t = 8 * 1440 + 360;
      S.trate = [klicTrati('vorkuta', 'inta')];
      druhe('inta');
      S.auta = vozy.map((t, j) => auto(t, 'a' + j));
      S.store = [];
      S.stats = {};
      O.zapisCeny('inta');
      return q.G;
    },
    // ceny se drží, ať je vidět samotné pravidlo tras; přepadení se do slibu nepočítá
    projed = (G: any, dni = 14) => {
      const ch = R.ch;
      R.ch = (() => false) as any;
      for (let d = 0; d < dni; d++) ((S.t += 1440), T.denTras(G, []));
      R.ch = ch;
    };
  // stejná zásilka jedním vozem i po částech vynese stejně
  const trzby = [
    ['uaz', 40],
    ['ural', 20]
  ].map(([t, n]) => {
    const G = svet(Array(40 / (n as number)).fill(t)),
      i = O.ZB.leky.i,
      E = O.svaz(),
      q = IX.inta * M + O.ZBI.leky;
    E.zmena(IX.inta, O.ZBI.leky, 2 - E.s[q]);
    const spolu = E.prumer(IX.inta, O.ZBI.leky, -40) * 40 * (1 - O.prirazka() * 0.2) * O.znakKvality(i);
    S.store = [kusy(i, 40)];
    for (const a of S.auta as any[]) zaloz(G, a, 'vorkuta', 'inta', 'leky', '', { sklad: true });
    projed(G, 2);
    over(blizko(S.stats.trasyRub, spolu, 0.02), `40 lékárniček po ${n}: ${S.stats.trasyRub}, trh dá ${spolu}`);
    return S.stats.trasyRub;
  });
  over(Math.abs(trzby[0] - trzby[1]) < 3, `40 lékárniček najednou ${trzby[0]}, po částech ${trzby[1]}`);
  // výhled proti skutečnosti: dvě různě rychlá vozidla, náklad tam a zase zpátky, talóny, z nichž se platí i mzda
  const ryby = O.ZB.ryby.i;
  for (const [vozy, tam, zpet, K, ma] of [
    [['vlak'], 'i:naboje762', '', undefined, ['naboje762', 600]],
    [['drezina', 'vlak'], 'i:naboje762', '', undefined, ['naboje762', 600]],
    [['uaz'], 'ryby', '', undefined, [ryby, 120]],
    [['uaz'], 'ryby', 'ryby', { sklad: true, tdo: true, zsk: true, zdo: true }, [ryby, 120]],
    [['uaz'], 'i:talony', '', undefined, ['talony', 9]],
    [['uaz'], 'i:talony', '', undefined, ['talony', 120]],
    [['uaz'], 'i:talony', '', undefined, ['talony', 40]]
  ] as [string[], string, string, any, [string, number]][]) {
    const G = svet(vozy);
    S.store = [kusy(...ma)];
    const L = S.auta as any[],
      a = L[L.length - 1],
      kdo = `${vozy.join(' a ')}, ${tam}${zpet && ' a zpět'}, ${ma[1]}`,
      k = K || { sklad: true, tdo: true };
    for (const b of L.slice(0, -1)) zaloz(G, b, 'vorkuta', 'inta', tam, zpet, k);
    const o = T.odhad(G, a, 'vorkuta', 'inta', tam, zpet, 0, k);
    zaloz(G, a, 'vorkuta', 'inta', tam, zpet, k);
    let veze = 0;
    // co přiveze právě tenhle vůz: měří se podle toho, co na něm bylo
    const t = T.trasy().find(t => t.auto === a.id)!;
    for (let d = 0; d < 14; d++) {
      const jini = T.trasy().filter(x => x !== t);
      S.trasy = jini;
      projed(G, 1);
      S.t -= 1440;
      const m = S.stats.trasyKusu || 0;
      S.trasy = [t];
      projed(G, 1);
      veze += (S.stats.trasyKusu || 0) - m;
      S.trasy = [...jini, t];
    }
    over(blizko(o.kusu * 2, veze, 0.02), `${kdo}: výhled ${o.kusu * 2} za dva týdny, odveze ${veze}`);
  }
  // zaplacená oprava je hotová v den, kdy být měla, i bez peněz na řidiče
  for (const penize of [0, 9]) {
    const G = svet(['uaz']);
    S.store = [kusy(ryby, 120)];
    const t = zaloz(G, S.auta![0], 'vorkuta', 'inta', 'ryby');
    Object.assign(t, { opr: { st: 70, c: 200 }, stoji: dayN() + 2 });
    (S.auta![0] as any).st = 11;
    S.rub = penize;
    projed(G, 1);
    over((S.auta![0] as any).st === 11 && !!t.opr, 'oprava je hotová moc brzo');
    S.rub = penize;
    projed(G, 1);
    over((S.auta![0] as any).st > 60 && !t.opr, `oprava s ${penize} ₽ na řidiče: stav ${(S.auta![0] as any).st}`);
    over(!!t.bezM === !penize && /výplat/.test(T.coDela(t)) === !penize, `řidič s ${penize} ₽: ${T.coDela(t)}`);
  }
  // palivo se v odhadu počítá za cenu tam, odkud se jede
  for (const nasob of [0.6, 1, 1.8]) {
    const G = svet(['uaz']),
      E = O.svaz(),
      a = S.auta![0] as any,
      zb = O.ZBI[ITEMS[AUT.uaz.pali![0]].zb!];
    E.m[IX.vorkuta * M + zb] = nasob;
    S.store = [kusy(ryby, 120)];
    // přesně na první cestu a na řidiče
    let min = 0;
    for (S.rub = 1; S.rub < 400 && !min; S.rub++) {
      const o = T.odhad(G, a, 'vorkuta', 'inta', 'ryby', '', 0, { sklad: true, tdo: true });
      if (!o.bezPaliva && !o.bezMzdy) min = S.rub;
    }
    for (const o of [-2, 1]) {
      const G = svet(['uaz']);
      O.svaz().m[IX.vorkuta * M + zb] = nasob;
      S.store = [kusy(ryby, 120)];
      S.rub = min + o;
      zaloz(G, S.auta![0], 'vorkuta', 'inta', 'ryby');
      projed(G, 1);
      over(
        (pocet(S.store, ryby) === 0) === o > 0,
        `benzín ${nasob}×, ${min + o} ₽ (výhled chce ${min}): ${pocet(S.store, ryby) ? 'nevyjelo' : 'vyjelo'}`
      );
    }
  }
  // po nákupu i prodeji rádiem platí v radách nová cena
  for (const koupe of [true, false]) {
    const G = svet([]);
    G.c.stations.vysilacka = 1;
    S.umi = ['obcRadio'] as any;
    const i = O.ZB.leky.i;
    S.store = [kusy(i, 60)];
    for (let j = 0; j < 3; j++) O.radiem(G, 'inta', i, 8, koupe);
    const vi = O.znama('inta', 'leky')!.c / ITEMS[i].val,
      je = O.svaz().nas('inta', 'leky');
    over(blizko(vi, je, 0.05), `${koupe ? 'nákup' : 'prodej'} rádiem: rada počítá s ${vi}, cena je ${je}`);
    over(S.cenik!.inta[1].length === M, 'ceník má jinou délku');
  }
}

// ═════════ 3. osobní vlak: kam se vrátí, komu pomůže, že už stojí, a co o cestě řekne rádio ═════════
{
  kolej('vorkuta');
  const mez = Z.naUseku('vorkuta', 'inta')[0]?.id;
  for (const [L, z] of [
    [['vorkuta', 'inta'], 'vorkuta'],
    [['vorkuta', 'inta', 'pecora'], 'inta'],
    [['pecora', 'inta', 'vorkuta'], 'inta'],
    [['inta', 'vorkuta'], 'inta'],
    ...(mez
      ? [
          [['vorkuta', mez], 'vorkuta'],
          [['inta', mez], 'inta'],
          [['pecora', 'inta', mez], 'inta'],
          [[mez, 'inta'], 'vorkuta']
        ]
      : []),
    [['vorkuta'], ''],
    [undefined, '']
  ] as [string[] | undefined, string][])
    over(odkudVlak(L) === z, `přijel přes ${text(L)}: vrátí se do „${odkudVlak(L)}“, má do „${z}“`);
  const { G } = kolej('vorkuta'),
    spoj = () => ({ ...auto('spoj', 'spoj', S.city), zs: S.zs }) as any,
    zeptej = (stojici as any).zeptej,
    cas = (kam: string, stoji: string) => (((stojici as any).zeptej = () => stoji), planCesty(G, kam, spoj()));
  S.rub = 9000;
  const cile = ['inta', 'pecora', ...(mez && Z.opravenaZ?.(mez) ? [mez] : [])],
    U = cile.map(m => cas(m, '').den - cas(m, 'inta').den);
  over(U[0] > 0.01, `vlak do Inty stojí a nic neušetří: ${U}`);
  over(blizko(U[0], U[1], 0.02), `úspora do Inty ${U[0]}, přes Intu dál ${U[1]}: patří k jednomu úseku`);
  over(cas('inta', 'pecora').den === cas('inta', '').den, 'pomohl vlak, který jede jinam');
  (stojici as any).zeptej = zeptej;
  // oprava druhé lokomotivy změní rychlost i spotřebu: rádio to musí spočítat znovu
  const { a } = kolej('vorkuta');
  a.lok = [{ t: 'motorova', st: 7, up: [] }];
  a.nak = [kusy('uhli', 30)];
  const pred = kudyTam('pecora');
  a.lok[0].st = 60;
  over(kudyTam('pecora') !== pred, 'po opravě druhé lokomotivy platí starý odhad');
}

// ═════════ 4. průzkum: batoh se plní jednou, jev bez samoty nezazní, sundaná baterka nesvítí ═════════
{
  nova();
  for (const zbyva of [0, 1, 3.85, 8, 200]) {
    S.inv = [];
    const L: [string, number][] = [
      ['cihly', 4],
      ['prkna', 2],
      ['pisek', 3]
    ];
    S.inv = [kusy('soucastky', Math.max(0, Math.round((maxKg() * 1.25 - zbyva) / vahaKs('soucastky'))))];
    const volno = Math.max(0, maxKg() * 1.25 - kg()),
      V = O.vejdeSe(L),
      vaha = V.reduce((a, [i, n]) => a + n * vahaKs(i), 0);
    over(vaha <= volno + 1e-6 && V.every(([, n], j) => n >= 0 && n <= L[j][1]), `na ${volno} kg dá ${text(V)}, ${vaha} kg`);
    over(zbyva < 200 || text(V) === text(L), 'do prázdného batohu nedá všechno');
    // nic, co by se ještě vešlo, nezůstane ležet
    over(
      V.every(([i, n], j) => n === L[j][1] || vahaKs(i) > volno - vaha + 1e-6),
      `na ${volno} kg zůstalo ležet, co se vejde: ${text(V)}`
    );
  }
  for (const sam of [true, false]) {
    const { G } = nova(),
      Z: string[] = [],
      sfx = audio.sfx;
    G.floor = { b: { id: 1 } };
    G.units = sam ? [] : [{ st: 'bloudi', side: 'zly', vis: true }];
    audio.sfx = ((id: string) => Z.push(id)) as any;
    const o = J.JEVY.find(j => j.id === 'kroky')!.dej(G);
    await new Promise(r => setTimeout(r, 0));
    await new Promise(r => setTimeout(r, 0));
    audio.sfx = sfx;
    over(o === sam && Z.length > 0 === sam, `kroky nad hlavou, ${sam ? 'sám' : 'na očích'}: ${o}, zvuků ${Z.length}`);
  }
  // blikání mění jen světlo, ne vypínač
  const { G } = nova(),
    ted = performance.now;
  let t = 1e6;
  performance.now = () => t;
  Object.assign(G, { e: { lamps: [], shake: 0, scene: { add: bez } }, floor: null });
  S.torch = true;
  J.JEVY.find(j => j.id === 'baterka')!.dej(G);
  const svit = [0, 100, 200, 400, 750, 1000, 1300].map(d => ((t = 1e6 + d), svitBaterky()));
  over(text(svit) === '[0,0,1,0,1,0,1]', `blikání: ${svit}`);
  S.torch = false;
  t = 1e6 + 5000;
  await new Promise(r => setTimeout(r, 0));
  over(!S.torch, 'zhasnutá baterka se po blikání rozsvítila');
  performance.now = ted;
}

// ═════════ 5. dílna: co se odloží, to se vrátí takové, jaké bylo; co se shání, to doopravdy chybí ═════════
{
  nova();
  const lepsi = { ...mk('gp5', 4), m: [['arm', 6]] } as any,
    zbran = { ...mk('nuz', 3), kr: 'jih' } as any,
    byla = text(lepsi);
  S.store = [lepsi, zbran, kusy('ocel', 5)];
  const V = [...vyndejZe([S.store], 'gp5', 1), ...vyndejZe([S.store], 'nuz', 1), ...vyndejZe([S.store], 'ocel', 3)];
  over(text(V[0]) === byla, `odložená maska: ${text(V[0])}, byla ${byla}`);
  over(
    V[1]?.kr === 'jih' && has(V, 'ocel') === 3 && has(S.store, 'ocel') === 2 && !has(S.store, 'gp5'),
    `odloženo ${text(V)}, zbylo ${text(S.store)}`
  );
  // v ponožkách boty nedělají nic, jen se nesou
  nova();
  S.eq.nohy = { ...mk('valenky', 4), m: [['dodge', 7], ['heat', 4], ['arm', 3], ['kg', 5]] } as any; // prettier-ignore
  for (const m of ['dodge', 'heat', 'arm', 'kg'] as const) {
    S.boots = true;
    const obut = mod(m);
    S.boots = false;
    const bos = mod(m),
      nohy = S.eq.nohy;
    S.eq.nohy = undefined as any;
    const bezBot = mod(m);
    S.eq.nohy = nohy;
    over(m === 'kg' ? bos === obut : bos === bezBot && obut > bos, `${m}: v botách ${obut}, v ponožkách ${bos}, bez bot ${bezBot}`);
  }
  // hledaný recept: „jde vyrobit“ jen když to opravdu jde
  for (const id of ['sekera', 'nuz', 'suchary', 'obvaz'].filter(i => RECM[i])) {
    const { G } = nova(),
      r = RECM[id],
      c = G.c;
    G.isHome = () => true;
    for (const plno of [false, true]) {
      S.store = plno ? D.nutne(r).map(([i, n]) => kusy(i, n)) : [];
      for (const st of [0, 3]) {
        if (r.st) (c.stations as any)[r.st] = st;
        const q = D.stavHledaneho(G, r),
          jde = !q.C.length && !q.ne;
        over(jde === D.nejvic(G, r) > 0, `${id}, suroviny ${plno}, stanice ${st}: ${text(q)}, vyrobit jde ${D.nejvic(G, r)}×`);
      }
    }
  }
}

// ═════════ 6. lidé: co karta slíbí, to člověk udělá; koho má hráč na očích, ten nezmizí ═════════
{
  for (const rys of ['drsny', 'zbabely'])
    for (const vz of [30, 44.7, 45, 95])
      for (const vek of [10, 30]) {
        nova();
        const c = Object.assign(novyClovek('vorkuta/s5:0', rng(5), 'sever'), { vz, vek, rysy: [rys], zn: [rys] }) as any,
          s = vNouzi(c);
        over((s === 'ano') === pomuze(c), `${rys}, ${vz}, ${vek} let: karta „${s}“, pomůže ${pomuze(c)}`);
        c.zn = [];
        over(vNouzi(c) !== 'ano' || pomuze(c), `${rys}, ${vz}: karta neznámého slibuje jistotu`);
      }
  // příbuzní i s dvojtečkou v označení
  nova('vorkuta', 171995);
  const A = Object.assign(novyClovek('vorkuta/s5:0', rng(5), 'sever'), { vz: 10, vazby: ['pratel:vorkuta/trh'] }) as any,
    B = Object.assign(novyClovek('vorkuta/trh', rng(6), 'sever'), { vz: 10, vazby: ['pratel:vorkuta/s5:0'] }) as any;
  Object.assign(S.lide, { [A.id]: A, [B.id]: B });
  over(pribuzny('pratel:vorkuta/s5:0')[1] === A && pribuzny('pratel:vorkuta/s5:0')[0] === 'pratel', 'člověk s dvojtečkou se nenajde');
  // kdo je vidět, tomu se dnes nic nestane
  let jinam = 0;
  for (let i = 0; i < 220; i++)
    for (const vis of [true, false]) {
      const { G } = nova('vorkuta', 9000 + i),
        c = Object.assign(novyClovek('vorkuta/s1', rng(i + 1), 'sever'), {
          vek: 78,
          vz: 95,
          mesto: 'vorkuta',
          nem: dayN() - 9,
          taj: undefined,
          prani: 'lek',
          pn: 'obvaz',
          os: ['nemoc', dayN() - 9]
        }) as any,
        u: any = { npc: { c }, st: 'idle', side: 'npc', vis, x: 1, z: 0, dispose: bez };
      S.lide[c.id] = c;
      G.units = [u];
      G.street = [u];
      for (let d = 0; d < 6 && !c.mrtvy; d++) ((S.t += 1440), denLidi(G, []));
      const pryc = !!c.mrtvy || c.mesto !== 'vorkuta';
      if (vis) over(!pryc && G.units.includes(u), 'zmizel před očima');
      else if (pryc) (jinam++, over(!G.units.includes(u), 'odešel a pořád stojí na ulici'));
    }
  over(jinam > 3, `za rohem se nikomu nic nestalo: ${jinam}`);
  // totéž zdravý známý: osud si ho najde, jen když ho hráč zrovna nevidí
  const osudu = [true, false].map(vis => {
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const { G } = nova('vorkuta', 9000 + i),
        c = Object.assign(novyClovek('vorkuta/s1', rng(i + 1), 'sever'), { vek: 34, vz: 60, mesto: 'vorkuta' }) as any;
      c.os = c.nem = undefined;
      c.pam = [['zil', S.t - 4000]];
      S.lide[c.id] = c;
      G.units = [{ npc: { c }, st: 'idle', side: 'npc', vis, x: 1, z: 0, dispose: bez }];
      for (let d = 0; d < 4 && !c.os && !c.nem; d++) ((S.t += 1440), denLidi(G, []));
      n += +!!(c.os || c.nem);
    }
    return n;
  });
  over(osudu[0] === 0 && osudu[1] > 5, `osud potkal na očích ${osudu[0]}, za rohem ${osudu[1]} lidí`);
  // svědek je jen ten, kdo na to viděl
  for (const zed of [false, true]) {
    const c = Object.assign(novyClovek('vorkuta/s5:0', rng(5), 'sever'), { vz: 10 }) as any,
      L = pokoj(zed);
    S.lide[c.id] = c;
    const u: any = { npc: { c }, st: 'idle', side: 'npc', x: 5, z: 3, px: 5.5, pz: 3.5, dist: () => 3 };
    c.pam = [];
    svedci({ units: [u], me: { x: 1, z: 3, px: 1.5, pz: 3.5 } as any, lvl: L }, 'videldat', 9);
    over(c.pam.length > 0 === !zed, `svědek ${zed ? 'za zdí' : 'v místnosti'}: pamatuje si ${text(c.pam)}`);
  }
}

// ═════════ 7. noc a dvůr: jedna noc dopadne jednou, palivo je to, co je po ruce, krok zpět vrátí přesně ═════════
{
  const { G } = nova('vorkuta', 171995),
    d = S.dom!,
    k = P.panDomova(S.cities[d]);
  P.konecNoci(S.cities[d], k, 'dav', 'odrazen');
  const po = text([S.pani, S.cities[d].yard]);
  P.konecNoci(S.cities[d], k, 'dav', 'uspel');
  over(text([S.pani, S.cities[d].yard]) === po && P.posledniKonec() === 'odrazen', 'jedna noc dopadla dvakrát');
  over(S.cities[d].yard!.raid === nocT(), 'noc se nezapsala');
  S.store = [kusy('uhli', 40)];
  S.inv = [kusy('drevo', 40)];
  G.navic = [0, -1];
  over(kontext(G, k, 'dav').ma('uhli') === 40 && kontext(G, k, 'dav').ma('drevo') === 40, 'doma se topí ze skladu i z batohu');

  const st = (() => {
      const { G } = nova(),
        P = Dvur.prototype as any;
      Object.assign(G, { count: P.count, can: P.can, pay: P.pay, solids: bez, xp: bez, checkGoals: bez });
      Object.assign(G, { uklidCena: () => ({ ne: '' }), yv: { showPlan: bez, showGhost: bez, spark: bez } });
      const B: any = new Stavby({ G, toast: bez, float: bez, close: bez } as any);
      Object.assign(B, { tool: '', on: true, draw: bez, sfx: bez, hint: bez, bezNahledu: bez });
      return { G, B, Y: G.yard };
    })(),
    kam = (k: string): [number, number] => {
      for (let z = 6; z < st.Y.E.h - 6; z++) for (let x = 6; x < st.Y.E.w - 14; x++) if (!st.Y.why(k, x, z, 0)) return [x, z];
      throw Error('není místo pro ' + k);
    };
  S.vyz = ['k_ural'] as any;
  for (const i of ['srot', 'prkna', 'ocel', 'soucastky', 'plat', 'med', 'cihly', 'lozisko']) S.store.push(kusy(i, 300));
  // změna výrobku a zase zpět: rozdělaná práce, zásoba ani palivo se nehnou
  const [x, z] = kam('pec'),
    m = st.Y.put('pec', x, z, 0, {} as any) as any;
  st.B.zpetL.length = 0;
  m.in = { srot: 1 };
  m.am = 7;
  const byl = text(tov.opis(st.G, m)),
    obsah = () => text([m.id, m.in, m.am, m.hp]),
    pred = obsah();
  st.B.nastav(m, () => tov.nastavPodle(st.G, m, { ...tov.opis(st.G, m), pr: { pl: 1 } } as any));
  over(text(tov.opis(st.G, m)) !== byl && st.B.zpetL.length === 1, 'změna nastavení se nezapsala jako krok');
  st.B.zpet();
  over(
    st.Y.mach(x, z) === m && text(tov.opis(st.G, m)) === byl && obsah() === pred,
    `po kroku zpět ${text(tov.opis(st.G, m))} ${obsah()}, bylo ${byl} ${pred}`
  );
  over((st.B.nastav(m, bez), !st.B.zpetL.length), 'nic se nezměnilo a zapsal se krok');
  // na místo, kde někdo stojí, se stroj krokem zpět nevrátí
  for (const kdo of ['', 'clovek', 'mrtvy']) {
    const [x, z] = kam('sloup');
    st.B.zpetL.length = st.B.vpredL.length = 0;
    st.G.units = [];
    st.Y.put('sloup', x, z, 0, {} as any);
    over(!!st.Y.mach(x, z), 'sloup se nepostavil');
    st.B.zpetL.length = 0;
    st.B.jakoKrok(() => (st.B.dotkni(x, z), st.Y.take(x, z)));
    over(!st.Y.mach(x, z) && st.B.zpetL.length === 1, 'zbourání se nezapsalo');
    if (kdo) st.G.units = [{ x, z, st: kdo === 'mrtvy' ? 'mrtvy' : 'klid', side: 'npc' }];
    st.B.zpet();
    over(!!st.Y.mach(x, z) === (kdo !== 'clovek'), `krok zpět, na místě ${kdo || 'nikdo'}: ${st.Y.mach(x, z) ? 'postavilo se' : 'nepostavilo'}`);
    over(kdo !== 'clovek' || st.B.zpetL.length === 1, 'krok zpět se ztratil');
    st.G.units = [];
  }
}
konec();
