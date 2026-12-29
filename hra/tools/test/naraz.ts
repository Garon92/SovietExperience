// Víc dní naráz dopadne stejně jako den po dni a hra po načtení ví totéž co před ním: milníky, noviny a peněženka, osudy známých,
// výcvik a páry po odchodu, sousedi a osady, noční návštěvy i osobní vlak u zátarasu.
import { over, konec, nova, nacti, osoba, druhe, bez } from './svet';
import { S, dayN, kusy, type Crew } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import * as Z from '../../src/game/zastavky';
import { SPOJ, klicTrati, pomocnici, useky, vlakyTed, cenaUseku } from '../../src/game/koleje';
import { prijelK } from '../../src/game/doprava';
import { denKram } from '../../src/game/kram';
import { penize } from '../../src/game/noviny';
import { denLidi } from '../../src/game/osudy';
import { denTras, zalozTrasu } from '../../src/game/trasy';
import { denDoma } from '../../src/game/domov';
import { rozluc } from '../../src/game/druh';
import { manzel, denVztahu } from '../../src/game/vztahy';
import { prijdou, oken, prepocti, obyvane, sami, mista } from '../../src/game/obyvatele';
import { denOsad, staneSeDomovem } from '../../src/game/osady';
import { konecNoci, kdyPrijde, tahNoci, nastavTah } from '../../src/game/pani';
import { zaNoci } from '../../src/game/noc';
import { nocT, zhasniMesto } from '../../src/game/tma';
import { bytyPatra, DOMY } from '../../src/world/domy';

const suma = (N: string[]) => N.reduce((a, l) => a + (penize(l)?.c || 0), 0);

// ═════════ Velká cesta: každá hranice se vyplatí jednou, ať se trať dostaví po kouskách, nebo celá naráz ═════════
{
  const odmeny: string[] = [];
  for (const kusu of [1, 3, 12, 999]) {
    nova('gorkij', 13);
    S.rub = 0;
    S.trate = [];
    const L: string[] = [];
    for (let i = 0; i < 400; i++) {
      const c = Z.velka()!;
      if (c.p < 1)
        for (let q = 0; q < kusu && Z.velka()!.p < 1; q++) {
          const v = Z.velka()!;
          if (v.chybi.length) S.trate = [...S.trate!, klicTrati(v.chybi[0][0], v.chybi[0][1])];
          else S.zast = { ...S.zast, [v.mosty[0].id]: 1 };
        }
      const p = Z.jeCoSlavit() ? Z.pokrok() : null;
      if (p) L.push(p.cs);
      else if (Z.velka()!.p >= 1) break;
    }
    over(!!S.expres && !Z.jeCoSlavit(), `Velká cesta po ${kusu}: expres nejezdí`);
    odmeny.push(L.join() + '/' + S.rub);
  }
  over(new Set(odmeny).size === 1 && odmeny[0].split(',').length === 4, 'Velká cesta: odměny se liší: ' + odmeny.join(' × '));
}
// ═════════ krám: co noviny ohlásí v rublech, o to se pohnula peněženka ═════════
for (const splatka of [0, 35, 60])
  for (const prodej of [0, 10, 44])
    for (const pauza of [0, 1, 3]) {
      nova('vorkuta', 5);
      S.t = 1440 * 6 + 480;
      const k: any = { m: 'vorkuta', p: [0, 0, 0], l: 1, jm: 'X', b: 0, Z: [], c: {}, d: {}, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0] };
      S.kram = Object.assign(k, { den: dayN(), ch: {}, pr: {}, ob: [], dl: [], zav: 1 });
      if (splatka) k.dl.push({ c: splatka, den: dayN() + 1, kdo: 'Lidija Gavrilova', ok: true });
      const r0 = S.rub,
        N: string[] = [];
      for (let d = 0; d < 4 + pauza; d++) {
        S.t += 1440;
        denKram(N);
        if (d === 1 && prodej) ((S.rub += prodej), (k.dn[0] += prodej), k.dn[1]++);
      }
      over(
        Math.abs(suma(N) - (S.rub - r0)) < 0.5,
        `krám, splátka ${splatka}, prodej ${prodej}: noviny ${suma(N)}, peněženka ${S.rub - r0}: ${N.join(' | ')}`
      );
    }
// ═════════ trasy: i oprava, na kterou nebylo dost, je v novinách jako výdaj ═════════
for (const rub of [30, 50, 400, 5000]) {
  const { G } = nova('vorkuta', 188);
  druhe('inta');
  const a: any = { id: 'uaz', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] };
  S.auta = [a];
  S.store = [kusy('uhli', 50)];
  const co = zalozTrasu(G, a, 'vorkuta', 'inta', 'uhli', '', 0, { sklad: true, tdo: true } as any);
  over(co === 'ok', 'trasa nejde založit: ' + co);
  a.st = 10;
  S.rub = rub;
  S.t += 1440;
  const N: string[] = [],
    r0 = S.rub;
  denTras(G, N);
  over(
    N.some(l => /je v opravně/.test(l)) && Math.abs(suma(N) - (S.rub - r0)) < 0.5,
    `trasa s ${rub} ₽: noviny ${suma(N)}, peněženka ${S.rub - r0}: ${N.join(' | ')}`
  );
}
// ═════════ známí žijí stejně, ať hráč sedí doma, nebo je na cestě ═════════
{
  const { G } = nova('vorkuta', 171995);
  const q = osoba(G, 81);
  Object.assign(S.lide[q.id], { mesto: 'vorkuta', nem: dayN() });
  let den = 0;
  for (; den < 30 && S.lide[q.id].nem; den++) ((S.t += 1440), denLidi(G, []));
  over(den < 30 || S.lide[q.id].mrtvy, 'nemoc známého nikdy neskončí');
}
// ═════════ kdo odejde, umí pořád to, co se u hráče naučil, a manželé o sobě vědí ═════════
for (const jak of ['propuštění', 'hlad'] as const)
  for (const svatba of [false, true]) {
    const { G } = nova('vorkuta', 171995);
    S.t = 1440 * 11 + 600;
    const L = [1, 2, 3].map(i => Object.assign(osoba(G, 60 + i, { job: 'hlida' }), { rysy: [], f: i % 2 === 0 })) as Crew[],
      [a, b] = L;
    G.c.crew = [...L];
    S.parta = [];
    if (svatba) S.vzt = { [[a.id, b.id].sort().join('|')]: { v: 90, t: 'man', od: 3 } } as any;
    for (const q of [a, b]) Object.assign(q, { lvl: 4, xp: 33, dov: { ...q.dov, str: 61.5 } });
    if (jak === 'hlad') {
      for (const q of [a, b]) Object.assign(q, { ver: 1, mood: -3 });
      Object.assign(L[2], { ver: 90, mood: 1 });
      S.store = [];
      S.inv = [];
      S.t += 1440;
      denDoma(G, [], bez);
    } else {
      rozluc(G, a);
      if (!svatba) rozluc(G, b);
    }
    over(!G.c.crew.includes(a) && !G.c.crew.includes(b), `${jak}: neodešli`);
    for (let d = 0; d < 20; d++) ((S.t += 1440), denVztahu(G));
    G.lvl = G.city.lvl;
    G.occu = () => false;
    for (const q of [a, b]) {
      const n = G.recruit({ c: S.lide[q.id] } as any, 'parta');
      // ten den ještě hlídal, takže se mohl i něco přiučit
      const umi = (x?: Crew | null) => x && [x.lvl, x.xp, x.dov?.str].join('/');
      over(umi(n) === umi(q) && q.lvl === 4 && (q.xp || 0) >= 33, `${jak}: odešel s ${umi(q)}, vrátil se s ${umi(n)}`);
    }
    const n = S.parta.find(q => q.id === a.id)!;
    over(!!manzel(n) === svatba, `${jak}, ${svatba ? 'manželé' : 'známí'}: po návratu ${manzel(n)?.name}`);
  }
// ═════════ odstupné: hláška přijde, jen když něco opravdu zmizelo ═════════
for (const sklad of [[], [kusy('pistole', 1)], [kusy('srot', 30)], [kusy('pistole', 1), kusy('srot', 3)]]) {
  const { G } = nova('vorkuta', 171995);
  const q = Object.assign(osoba(G, 60, { ver: 1, mood: -3, job: 'hlida' }), { rysy: ['lhar'] });
  S.lide[q.id].rysy = ['lhar'] as any;
  G.c.crew = [q, osoba(G, 61, { ver: 90, job: 'hlida' })];
  S.parta = [];
  S.store = structuredClone(sklad);
  S.inv = [];
  const N: string[] = [],
    pred = S.store.reduce((x, s) => x + s.n, 0);
  denDoma(G, N, bez);
  over(!G.c.crew.includes(q), 'lhář neodešel');
  over(
    N.some(l => /si odstupné/.test(l)) === S.store.reduce((x, s) => x + s.n, 0) < pred,
    `odstupné ze skladu ${sklad.map(s => s.i)}: ${N.join(' | ')}`
  );
}
// ═════════ okna: svítí jen byty, které v domě jsou, a každý jednou ═════════
{
  let chalup = 0;
  for (const [id, seed] of [
    ['kirov', 4242],
    ['vorkuta', 5],
    ['tula', 9],
    ['jakutsk', 3]
  ] as [string, number][]) {
    // prettier-ignore
    if (!MESTO[id]) continue;
    const { G } = nova(id, seed);
    const dum = G.city.blds.findIndex((b: any, i: number) => DOMY[b.kind as keyof typeof DOMY].dum && i !== G.c.base.b);
    G.c.houses[G.c.base.b + '/' + G.c.base.sec] = { klid: 90, mine: true, el: 1, top: 1 };
    if (dum >= 0) (chalup++, (G.c.houses[dum + '/0'] = { klid: 90, mine: true, el: 2, top: 2 }));
    G.occZaklad = () => 'nic';
    prepocti(G);
    for (let l = 0; l <= mista(G.c); l += 3) {
      G.c.lidi = l;
      const V = [...obyvane(G)] as string[];
      for (const k of V) {
        const [b, s, f, n] = k.split('/').map(Number);
        over(bytyPatra(G.city.blds[b], s, f).includes(n) && !G.c.own.includes(k), `${id}: svítí byt ${k}, který není`);
      }
      over(oken(G.c) === V.length + G.c.own.length, `${id}, ${l} lidí: počítadlo ${oken(G.c)}, svítí ${V.length} a ${G.c.own.length} vlastní`);
    }
  }
  over(chalup > 0, 'žádná chalupa na zkoušku');
}
// ═════════ první sousedé přijdou, ať se dítě narodí před opravou, nebo po ní; a osada počítá dny od prvního příchodu ═════════
{
  const { G } = nova('vorkuta', 5);
  const N: string[] = [];
  Object.assign(G.c, { lidi: 1, lidiMax: 1, lidiOd: dayN() });
  G.c.houses[G.c.base.b + '/' + G.c.base.sec] = { klid: 90, mine: true, el: 1, top: 1, byt: 6 };
  prijdou(G.c, 3, N);
  over(G.c.lidi === 4 && G.c.lidiMax === 4 && /první lidé/.test(N.join()), `po dítěti: ${G.c.lidi}, ${N.join()}`);
  const { G: H } = nova('vorkuta', 5),
    c = druhe('inta');
  void H;
  c.houses[c.base.b + '/' + c.base.sec].byt = 6;
  for (let d = 0; d < 60; d++) ((S.t += 1440), denOsad([]));
  over(c.lidi > 0 && c.lidiOd > 0 && c.lidiOd < dayN() - 40 && c.lidiMax >= c.lidi, `osada: lidí ${c.lidi}, od ${c.lidiOd}, dnes ${dayN()}`);
  staneSeDomovem(c);
  over(sami(c) > 12 + 5, 'osada se po dvou měsících sama uživí stejně jako první den: ' + sami(c));
}
// ═════════ noc: domluvené na zítra dnešek nesmaže, hlášení řekne všechno, co zmizelo, a po načtení se rozhoduje znovu ═════════
for (const [vynuc, zbyde] of [
  [0, 0],
  [1, 0],
  [2, 1],
  [3, 1]
]) {
  // prettier-ignore
  const { G } = nova('vorkuta', 171995);
  G.c.yard = G.yard.y;
  const n = nocT();
  if (vynuc) G.c.vynuc = n + vynuc;
  konecNoci(G.c, '', 'zvedove', 'nic');
  over(!!G.c.vynuc === !!zbyde, `odveta za ${vynuc - 1} dní po dnešní noci: ${G.c.vynuc}`);
  if (vynuc === 2) ((S.t += 1440), over(kdyPrijde(G.c) > 0, 'zítřejší odveta nepřijde'));
}
{
  let kradezi = 0;
  for (let q = 0; q < 60; q++) {
    const { G } = nova('vorkuta', 171995);
    druhe('inta');
    G.c.yard = G.yard.y;
    for (let i = 0; i < 6; i++) G.yard.y.m.push({ id: 50 + i, k: 'pec', x: 2 + i * 3, z: 3, r: 0, hp: 160, in: {}, out: 0, p: 0, rec: 0 });
    G.c.sklad = [kusy('ocel', 40), kusy('prkna', 50), kusy('tusonka', 30)];
    S.city = 'inta';
    S.store = [];
    S.t = 1440 * 17 + 1430;
    nastavTah(G.c, (['tisi', 'zespoda', 'zhari', 'nakladak', 'dav'] as any)[q % 5]);
    const pred = Object.fromEntries(G.c.sklad.map((s: any) => [s.i, s.n])),
      N: string[] = [],
      { k, t } = tahNoci(G.c);
    void k;
    S.t += 400;
    zaNoci(N);
    const rozb = G.c.yard.m.filter((m: any) => m.k === 'pec' && m.hp <= 0).length,
      pryc = Object.entries(pred).filter(([i, n]) => (G.c.sklad.find((s: any) => s.i === i)?.n || 0) < (n as number));
    if (pryc.length) kradezi++;
    over(!rozb || N.some(l => /Rozbito|Shořelo/.test(l)), `${t}: rozbilo se ${rozb} pecí a hlášení mlčí: ${N.join(' | ')}`);
    over(
      !pryc.length || N.some(l => /Odnesli|Snědli|Spálili|vzali si/.test(l)),
      `${t}: zmizelo ${pryc.map(x => x[0])} a hlášení mlčí: ${N.join(' | ')}`
    );
  }
  over(kradezi > 8, 'málo krádeží na zkoušku: ' + kradezi);
  const { G } = nova('vorkuta', 171995);
  G.prislo = nocT();
  over(G.prislo === nocT(), 'noc se nepamatuje');
  nacti();
  over(G.prislo === -1, 'po načtení starší hry platí, že už přišli');
}
// ═════════ osobní vlak: zátaras před ním po načtení nezmizí, jízdní řád patří ke své hře a tmavé město nepomáhá ═════════
{
  nova('vorkuta', 5);
  const L = useky().filter(q => Z.naUseku(q[0], q[1]).length);
  let zkus = 0;
  for (const [a, b] of L.slice(0, 40)) {
    const z = Z.naUseku(a, b)[0].id;
    S.zatar = [{ k: klicTrati(a, b), z, t: 'pan', kr: 'sever', od: 3, do: 99 }] as any;
    S.city = z;
    delete S.zs;
    prijelK(SPOJ(), [a, z]);
    const pred = JSON.stringify(SPOJ().zs);
    over(pred, `${a}–${b}: vlak neví, ze které strany přijel`);
    S.city = 'vorkuta';
    nacti();
    over(JSON.stringify(SPOJ().zs) === pred, `${a}–${b}: po načtení ${JSON.stringify(SPOJ().zs)} místo ${pred}`);
    zkus++;
  }
  over(zkus > 10, 'málo úseků na zkoušku');
  S.zatar = [];
  const vlaky = (i: number) => ((S.trate = [klicTrati(useky()[i][0], useky()[i][1])]), new Set(vlakyTed(5000).map(v => klicTrati(v.a, v.b))));
  for (let i = 0; i < 20; i++) for (const k of vlaky(i)) over(S.trate!.includes(k), `jede vlak po cizí trati ${k}`);
  for (const [a, b] of useky().slice(0, 30)) {
    S.svit = { [a]: 3 };
    const sv = pomocnici(a, b).some(p => p.ic === 'bulb'),
      c = cenaUseku(a, b).co.reduce((x, q) => x + q[1], 0);
    zhasniMesto(a, 'zkouska');
    const svPo = pomocnici(a, b).some(p => p.ic === 'bulb'),
      po = cenaUseku(a, b).co.reduce((x, q) => x + q[1], 0);
    over(sv && !svPo && po >= c, `${a}: svítí ${sv}, potmě ${svPo}, materiál ${c} a ${po}`);
    delete S.tma;
  }
}
konec();
