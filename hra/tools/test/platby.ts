// Placení v depu a u prodejce aut: kde berou rubly, kde jen věc za věc, co zůstane na dluh a co se stane, když to nejde.
// A k tomu jízda přes napůl spravenou trať: zlomek kilometru není rozbitá trať a cestující kvůli němu nevystoupí.
import { over, nova, konec, bez } from './zaklad';
import { S, dayN } from '../../src/core/state';
import { MESTO, CITIES } from '../../src/data/cities';
import { NATERY, CELA } from '../../src/data/nater';
import * as O from '../../src/game/obchod';
import { cenaCela, cenaNatru, cenaSt, dalsiSt, namontuj, natri, nejdeSt, ozdob, prevlec, sCelem } from '../../src/game/tuning';
import { kupAuto, planCesty, zaCestujici } from '../../src/game/doprava';
import { klicTrati, rozbiteNa, useky, usek } from '../../src/game/koleje';
import { castka, sDluhem, zapl } from '../../src/ui/platba';
import { naUseku } from '../../src/data/zastavky';

const text = (x: unknown) => JSON.stringify(x);
const male = CITIES.find(m => m.pop === 1 && useky().some(u => u[0] === m.id || u[1] === m.id))!.id,
  velke = 'saratov';
over(male && MESTO[velke].pop > 1, 'není město na zkoušku');

// ═════════ co se kde a jak platí ═════════
type Penize = { jm: string; rub: (c: number) => number; u: (c: number) => number; umi?: string[]; dluh?: boolean };
const PENIZE: Penize[] = [
    { jm: 'nic', rub: () => 0, u: () => 0 },
    { jm: 'rubly přesně', rub: c => c, u: () => 0 },
    { jm: 'rubly o korunu míň', rub: c => c - 1, u: () => 0 },
    { jm: 'rublů dost', rub: c => c * 3 + 7, u: () => 0 },
    { jm: 'u nich přesně', rub: () => 0, u: c => c },
    { jm: 'u nich dost i rubly', rub: c => c * 2, u: c => c * 2 },
    { jm: 'napůl', rub: c => Math.ceil(c / 2), u: c => Math.floor(c / 2) },
    { jm: 'na dluh', rub: c => Math.ceil(c * 0.5), u: () => 0, umi: ['obcSekera'] },
    { jm: 'na dluh, část u nich', rub: c => Math.ceil(c * 0.2), u: c => Math.ceil(c * 0.2), umi: ['obcSekera'] },
    { jm: 'na dluh, moc málo', rub: c => Math.floor(c * 0.29), u: () => 0, umi: ['obcSekera'] },
    { jm: 'už dluží', rub: c => Math.ceil(c * 0.5), u: () => 0, umi: ['obcSekera'], dluh: true }
  ],
  MISTA = [
    { jm: 'velké', m: velke },
    { jm: 'malé potmě', m: male },
    { jm: 'malé, bere peníze', m: male, umi: ['obcPenize'] },
    { jm: 'malé svítí', m: male, svetlo: true }
  ];
for (const { m, jm, umi, svetlo } of MISTA)
  for (const vlak of [false, true]) {
    const { G } = nova(m, 4711);
    G.save = bez;
    const c = S.cities[m];
    if (svetlo) (S.svit ||= {} as any)[m] = 5;
    if (vlak) {
      S.cities[m + '~vlak'] = { ...c, id: m + '~vlak', crew: [], ucet: 0 } as any;
      S.city = m + '~vlak';
    }
    const vecZaVec = jm === 'malé potmě';
    S.umi = [...(umi || [])];
    over(O.smena() === vecZaVec, `${jm}${vlak ? ', vlak' : ''}: rubly ${O.smena() ? 'neberou' : 'berou'}`);
    const stroj = () => ({ id: 'v', t: 'parni', kde: m, st: 90, nak: [], up: [] as string[], vag: ['sluzba'] }) as any;
    const UKONY: Record<string, (a: any) => { c: number; f: () => string; proc?: () => string; hot: () => boolean }> = {
      montáž: a => {
        const d = dalsiSt(a, 'kamna')!,
          q = cenaSt(a, d);
        S.store = q.c.map(([i, n]) => ({ i, n: n * 3 }));
        S.inv = [];
        return { c: q.rub, f: () => namontuj(G, a, 'kamna'), proc: () => nejdeSt(a, 'kamna'), hot: () => a.up.includes(d.id) };
      },
      nátěr: a => {
        const id = NATERY.find(q => cenaNatru(a, '', q.id) > 0)!.id;
        return { c: cenaNatru(a, '', id), f: () => natri(a, '', id), hot: () => a.up.length > 0 };
      },
      čelo: a => {
        const id = CELA.find(q => cenaCela(a, q.id) > 0)!.id;
        return { c: cenaCela(a, id), f: () => ozdob(a, id), hot: () => a.up.includes('c:' + id) };
      },
      obojí: a => {
        const id = CELA.find(q => cenaCela(a, q.id) > 0)!.id,
          c = cenaCela(a, id) + 340;
        return { c, f: () => prevlec(a, sCelem(a.up, id), c), hot: () => a.up.includes('c:' + id) };
      },
      auto: () => ({
        c: 1230,
        f: () => kupAuto({ id: 'n1', t: 'ural', st: 70, up: [], cena: 1230 } as any),
        hot: () => S.auta!.some(x => x.t === 'ural')
      })
    };
    for (const [uk, u] of Object.entries(UKONY))
      for (const p of PENIZE) {
        const a = stroj(),
          q = u(a),
          T = `${jm}${vlak ? ', vlak' : ''}, ${uk}, ${p.jm}`;
        S.auta = [a];
        S.umi = [...(umi || []), ...(p.umi || [])];
        S.rub = p.rub(q.c);
        c.ucet = p.u(q.c);
        S.dluhy = p.dluh ? [{ kdo: 'trh', kolik: 50, do: dayN() + 3, mesto: m }] : [];
        S.t = 1440 * 17 + 477;
        const pred = text([S.rub, c.ucet, S.dluhy, a.up, S.auta!.length, S.store]),
          rub0 = S.rub,
          u0 = c.ucet,
          d0 = S.dluhy!.length,
          Z = zapl(q.c),
          hlasky: string[] = [];
        // tlačítko, důvod a samotné zaplacení mluví o tomtéž
        if (q.proc) over((q.proc() === '') === Z.jde, `${T}: tlačítko ${Z.jde ? 'svítí' : 'nesvítí'}, důvod „${q.proc()}“`);
        const r = sDluhem({ toast: (t: string) => hlasky.push(t) } as any, q.f);
        over((r === 'ok') === Z.jde && q.hot() === Z.jde, `${T}: ukázalo ${Z.jde}, vrátilo „${r}“, hotovo ${q.hot()}`);
        if (!Z.jde) {
          over(text([S.rub, c.ucet, S.dluhy, a.up, S.auta!.length, S.store]) === pred, `${T}: nezaplatil a něco se změnilo`);
          over(r === O.maloPenez() && !!Z.t, `${T}: „${r}“`);
          // kde rubly neberou, tam o rublech nikdo netvrdí, že jich je málo
          over(vecZaVec ? /neberou/.test(r) && /neberou/.test(Z.t) : r === 'Málo rublů', `${T}: „${r}“, pod myší „${Z.t}“`);
          over(!hlasky.length, `${T}: hlásí dluh, který nevznikl`);
          continue;
        }
        const dal = rub0 - S.rub + (u0 - c.ucet!),
          D = S.dluhy!.slice(d0),
          zbylo = q.c - dal;
        over(S.rub >= 0 && c.ucet! >= 0, `${T}: pod nulou ${S.rub} / ${c.ucet}`);
        if (vecZaVec) over(S.rub === rub0, `${T}: vzali rubly, které neberou`);
        if (D.length) {
          over(D.length === 1 && D[0].kolik === Math.ceil(O.zaplatim ? Math.round(zbylo * 1.15 * 10) / 10 : 0), `${T}: dluh ${text(D)} za ${zbylo}`);
          over(
            hlasky.length === 1 && hlasky[0].includes(O.cz(D[0].kolik)) && Z.r.some(x => x[0] === 'na dluh'),
            `${T}: o dluhu neví ${text(hlasky)}`
          );
        } else over(Math.abs(zbylo) < 0.05 && !hlasky.length, `${T}: z ${q.c} zaplaceno ${dal}`);
        over(castka(q.c).includes('₽') !== vecZaVec, `${T}: cena „${castka(q.c)}“`);
      }
    // peníze zpátky: kde rubly neberou, jdou na účet; pokladna obchodů se tím nehne
    S.rub = 100;
    c.ucet = 5;
    c.kasa = 40;
    O.vyplat(60);
    over(S.rub === (vecZaVec ? 100 : 160) && c.ucet === (vecZaVec ? 65 : 5) && c.kasa === 40, `${jm}: výkup ${S.rub} / ${c.ucet} / ${c.kasa}`);
    O.pripis(60);
    over(S.rub === (vecZaVec ? 100 : 220) && c.ucet === (vecZaVec ? 125 : 5) && c.kasa === 100, `${jm}: prodej ${S.rub} / ${c.ucet} / ${c.kasa}`);
  }

// ═════════ trať napůl spravená ═════════
{
  const { G } = nova('saratov', 99);
  S.umi = ['rizVlak'];
  // po rozbité trati projede jen motorový vůz a pancíř, parní lokomotiva čeká na opravu
  const vlak = (kde: string, t: string) => ({ id: 'v', t, kde, st: 100, up: [], nak: [], vag: ['sluzba', 'spaci', 'osobni'] }) as any,
    // dva a tři úseky za sebou
    SOUS: Record<string, string[]> = {};
  for (const [a, b] of useky()) ((SOUS[a] ||= []).push(b), (SOUS[b] ||= []).push(a));
  let cest = 0,
    zlomek = 0;
  // z města přes dva úseky, a ze zastávky uprostřed trati do města a ještě o jedno dál
  const CESTY = [
    ...Object.keys(SOUS)
      .filter(m => MESTO[m])
      .flatMap(od => SOUS[od].flatMap(b => SOUS[b].filter(x => x !== od && MESTO[x]).map(x => [od, b, x])).slice(0, 4)),
    ...useky()
      .flatMap(([a, b]) => naUseku(a, b))
      .flatMap(z => [z.a, z.b].flatMap(b => SOUS[b].filter(x => x !== z.a && x !== z.b && MESTO[x]).map(x => [z.id, b, x])).slice(0, 2))
  ];
  {
    for (const L of CESTY) {
      const od = L[0];
      const U: [string, string][] = [
        [L[0], L[1]],
        [L[1], L[2]]
      ];
      for (let maska = 0; maska < 8; maska++)
        for (const spravi of [false, true]) {
          S.trate = U.filter((_, k) => maska & (1 << k)).map(u => klicTrati(...u));
          S.city = od;
          S.prace = [];
          S.zatar = [];
          const a = vlak(od, maska & 4 ? 'motorova' : 'obrneny');
          S.auta = [a];
          G.c = S.cities[od] ||= { ...S.cities.saratov, id: od, crew: [], sklad: [] } as any;
          S.store = [
            { i: 'uhli', n: 900 },
            { i: 'ropa', n: 900 },
            { i: 'ocel', n: 900 },
            { i: 'prkna', n: 900 },
            { i: 'hrebiky', n: 900 }
          ];
          const c = planCesty(G, L[2], a, od, spravi),
            T = `${a.t} ${L.join('–')}, hotové ${maska & 3}, ${spravi ? 's opravou' : 'bez opravy'}`;
          if (c.ne || !c.pres) continue;
          const R = rozbiteNa(c.pres),
            zbude = R.filter(([x, y]) => !c.oprava?.U.some(q => klicTrati(...q) === klicTrati(x, y))),
            Z = zbude.map(([x, y]) => klicTrati(x, y)),
            // ze zastávky uprostřed trati se jede jen kus úseku
            kmZ = c.pres.reduce(
              (q: number, m: string, i: number, P: string[]) => q + (i && Z.includes(klicTrati(P[i - 1], m)) ? usek(P[i - 1], m)[2] : 0),
              0
            ),
            radek = c.rych.find((q: any) => /rozbitá trať/.test(q[0]));
          if (!zbude.length && c.oprava) {
            const presne = c.pres.reduce((q: number, m: string, i: number, P: string[]) => q + (i ? usek(P[i - 1], m)[2] : 0), 0);
            if (Math.abs(presne - Math.round(presne)) > 0.01) zlomek++;
          }
          over(!!radek === zbude.length > 0, `${T}: řádek ${text(radek)}, zbývá ${text(zbude)}`);
          if (radek)
            over(
              !/ 0 km/.test(radek[0]) && Math.abs(+radek[0].match(/([\d ]+) km/)![1].replace(/\s/g, '') - kmZ) < 2,
              `${T}: ${text(radek)}, zbývá ${kmZ}`
            );
          // vagon pro cestující po sjízdné trati lidi veze, po rozbité ne
          if (zbude.length) over(!c.cest, `${T}: po rozbité trati veze cestující`);
          else if (c.cest) {
            cest++;
            over(!c.cest.rub || !!zaCestujici(c), `${T}: cestující nezaplatili`);
          }
        }
    }
  }
  over(cest > 30 && zlomek > 5, `málo jízd na zkoušku: s cestujícími ${cest}, zlomek kilometru ${zlomek}`);
}
konec();
