// Co hra řekne o zítřku, to zítra přijde: věrnost lidí, zásoby na vánici, počasí, závod o místo z rádia i sliby, které už jsou splněné.
import { over, konec, nova, nacti, presun, osoba, bez } from './svet';
import { denDoma, snidane, proLidi } from '../../src/game/domov';
import * as DR from '../../src/game/druh';
import * as V from '../../src/game/vanice';
import { denLidi } from '../../src/game/obyvatele';
import * as H from '../../src/game/hlasy';
import { porceZ } from '../../src/game/hrnec';
import { BRECKA, JIDLA } from '../../src/data/kuchyne';
import { VELKE } from '../../src/data/hlasy';
import { S, coJeTo, dayN, it, kusy, lasts, mk, radsiNe, temp, tokTepla, vyjasni, type Crew } from '../../src/core/state';

const J = (x: unknown) => JSON.stringify(x),
  bors = (n: number) => ({ ...porceZ(JIDLA.find(j => j.id === 'borsc')!), n });

// ═════════ do rána: každá možnost, kterou karta vypíše, je v rozmezí, a kdo „odejde“, ten odejde ═════════
const najdi = (id: string): Crew | undefined => [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)].find(q => q.id === id);
/** Rozmezí a slovo o odchodu z karty. */
function slib(t: string) {
  const c = [...t.matchAll(/([+−]?)(\d+)/g)].map(m => (m[1] === '−' ? -1 : 1) * +m[2]),
    beze = /beze změny/.test(t);
  return {
    od: Math.min(...(beze ? [0] : []), ...c),
    do: Math.max(...(beze ? [0] : []), ...c, ...(/když na/.test(t) ? [6] : [])),
    jde: /odejde/.test(t),
    jiste: / a odejde/.test(t)
  };
}
for (const [cs, jidlo] of [
  ['nic', () => []],
  ['jedna konzerva', () => [kusy('tusonka', 1)]],
  ['jeden boršč', () => [bors(1)]],
  ['dost', () => [kusy('tusonka', 40)]],
  ['konzerva a boršč', () => [kusy('tusonka', 1), bors(1)]]
] as [string, () => any[]][])
  for (const ver of [3, 4, 6, 12, 50])
    for (const mood of [-2.6, -1, 0.5])
      for (const par of [false, true])
        for (const rysy of [[], ['opilec'], ['verny']])
          for (const vodka of rysy[0] === 'opilec' ? [0, 1] : [0]) {
            const { G } = nova('vorkuta', 171995);
            S.t = 1440 * 11 + 600;
            const L = [1, 2, 3].map(i => Object.assign(osoba(G, 60 + i, { ver: 60, mood: 0, job: 'hlida' }), { rysy: [], f: i % 2 === 0 })),
              q = L[0];
            Object.assign(q, { ver, mood, rysy: [...rysy] });
            if (par) S.vzt = { [[L[0].id, L[1].id].sort().join('|')]: { v: 90, t: 'man', od: 3 } } as any;
            if (par) Object.assign(L[1], { ver, mood });
            for (const x of L) if (S.lide[x.id]) S.lide[x.id].rysy = x.rysy as any;
            S.parta = [];
            G.c.crew = L;
            S.store = [...jidlo(), ...(vodka ? [kusy('vodka', vodka)] : [])];
            S.inv = [];
            const jm = `${cs}, věrnost ${ver}, nálada ${mood}, ${par ? 'manželé' : 'sám'} ${rysy} ${vodka ? 's vodkou' : ''}: `,
              t = DR.doRana(G, q).t,
              s = slib(t),
              pred = q.ver!;
            S.t = 1440 * 12 + 1;
            denDoma(G, [], bez);
            const po = najdi(q.id);
            if (!po) over(s.jde, jm + `odešel a karta říkala „${t}“`);
            else {
              over(!s.jiste, jm + `zůstal a karta říkala „${t}“`);
              const d = Math.round(po.ver! - pred);
              over(d >= s.od && d <= s.do, jm + `změna ${d}, karta říkala „${t}“`);
            }
          }
{
  // teplá snídaně se počítá od nejlevnějšího jídla a jen na tolik lidí, kolik jí dosáhne
  const { G } = nova('vorkuta', 171995);
  const L = [1, 2, 3].map(i => osoba(G, 60 + i, { job: 'hlida' }));
  G.c.crew = L;
  for (const [n, k] of [
    [0, 0],
    [3, 0],
    [0, 3],
    [1, 1],
    [1, 5]
  ]) {
    const zas = [[...(n ? [kusy('chleb', n)] : []), ...(k ? [bors(k)] : [])]];
    for (const r of snidane(G.c, L, zas))
      over(r.tepla <= k && r.hlad >= 0 && r.hlad + Math.min(n + k, 9) >= Math.min(3, r.hlad), `chleba ${n}, boršče ${k}: ${J(r)}`);
  }
}

// ═════════ vánice: „Vystačí“ znamená, že se nikdo nerozejde hlady ani zimou, ať začne kdykoliv ═════════
for (const [od, delka] of [
  [23, 3],
  [23, 1.02],
  [1, 20],
  [1, 24],
  [10, 14.5],
  [10, 38]
])
  for (const lidi of [0, 12, 42])
    for (const chleb of [0, 8, 40, 400])
      for (const uhli of [0, 5, 60]) {
        const { G } = nova('vorkuta', 171995),
          c = G.c;
        c.lidi = lidi;
        c.lidiOd = 1;
        c.houses['0/1'] = { mine: 1, el: 1, top: 1, byt: 14 };
        c.stations = {};
        S.store = [...(chleb ? [kusy('chleb', chleb)] : []), ...(uhli ? [kusy('uhli', uhli)] : [])];
        const d0 = 20;
        S.van = { od: d0 * 1440 + od * 60, do: d0 * 1440 + od * 60 + delka * 60, kr: c.kraj, dal: 1e9, b: [] } as any;
        S.t = d0 * 1440 + od * 60 - 30;
        const jm = `vánice od ${od} h na ${delka} h, ${lidi} lidí, ${chleb} chleba, ${uhli} uhlí: `;
        // hráč jí ze stejného skladu, na sousedy zbyde to ostatní
        const P = V.priprava(),
          konecB = S.van!.do;
        for (const p of P) {
          over(p.treba >= 0 && p.ma >= 0 && p.ma <= p.vse, jm + `${p.k} ${p.ma}/${p.treba} z ${p.vse}`);
          over(p.vse === V.zasobyDomu()[p.k], jm + `${p.k}: na skladě ${V.zasobyDomu()[p.k]}, okno říká ${p.vse}`);
        }
        const staci = P.every(p => p.ma >= p.treba),
          zpr: string[] = [];
        for (let pul = d0 * 1440 + (od ? 1440 : 0); pul < konecB; pul += 1440) {
          S.t = pul + 1;
          denLidi(G, c, zpr, bez, true);
        }
        const trpi = zpr.some(t => /hladov|zima|zim[aěu]/i.test(t));
        if (staci) over(!trpi, jm + `mělo to vystačit a ${zpr.join(' | ')}`);
      }

// ═════════ počasí a teplo: co se vyjasní, to nezkrátí nic dalšího, a výdrž počítá stejně jako skutečnost ═════════
for (const a of [60, 300, 1440])
  for (const b of [60, 300, 1440]) {
    nova();
    vyjasni(a);
    S.t += 30;
    vyjasni(b);
    over(S.jasno === Math.max(S.t - 30 + a, S.t + b), `vyjasněno na ${a} a pak na ${b}: zbývá ${S.jasno! - S.t}`);
  }
for (const [m, den] of [
  ['vorkuta', 4],
  ['vorkuta', 20],
  ['taskent', 27]
] as const)
  for (const dar of [false, true])
    for (const warm of [0.1, 40, 100]) {
      nova(m, 171995);
      S.t = den * 1440 + 720;
      S.warm = warm;
      S.food = S.water = S.nrg = 100;
      if (dar) S.moc.dary.push('k:sever');
      const w = tokTepla(temp()),
        [min, proc] = lasts();
      over(!(proc === 'zima' && w >= 0), `${m} den ${den}${dar ? ' s darem' : ''}: teplo přibývá ${w} a batoh hlásí zimu za ${min}`);
      if (w < 0) over(min <= warm / -w + 1e-6, `${m} den ${den}: zima přijde za ${warm / -w}, batoh říká ${min}`);
    }

// ═════════ rádio: kdo závod prohrál, ten ho nevyhraje dalším příchodem ═════════
{
  let zkouseno = 0;
  for (const v of VELKE.filter((x: any) => x.d === 'souper'))
    for (const load of [false, true]) {
      const { G } = nova('vorkuta', 171995);
      S.t = 15 * 1440 + 1080;
      S.hl = undefined as any;
      H.hl().dal = [1e9, 1e9, 1e9] as any;
      presun(G, (v as any).u);
      const h = H.pridejHlas(0, v.id);
      if (!h) continue;
      zkouseno++;
      H.slys(G, h);
      const r = h.r!;
      over(r != null, `${v.id}: soupeř nemá čas příjezdu`);
      S.t = r - 60;
      over(H.kdoDriv(h) !== null, `${v.id}: neví se, kdo přijede dřív`);
      S.t = r + 4 * 1440 + 1;
      H.denHlasu([]);
      // volání skončí a zapomene se, výsledek ne
      S.t = (h.do + 1) * 1440 + 5;
      H.denHlasu([]);
      if (load) nacti();
      const z = H.zavod(
        v.id,
        S.hl!.L.find(x => x.id === v.id)
      );
      over(z != null && S.t > z, `${v.id}${load ? ' po načtení' : ''}: na prohraný závod se zapomnělo (${z})`);
    }
  over(zkouseno >= 16, `závodů se zkusilo jen ${zkouseno}`);
}
// co už je hotové, to se neslibuje
{
  const { G } = nova('vorkuta', 171995);
  S.hl = undefined as any;
  H.hl();
  for (const [m, id] of [
    ['poltava', 'm:svetlo:77:poltava:0'],
    ['sumy', 'm:svetlo:77:sumy:0']
  ]) {
    const v = H.vel(id);
    if (!v) continue;
    S.svit = {} as any;
    over(!H.uzHotovo(v), `${id}: hotovo, i když je tam tma`);
    S.svit = { [m]: dayN(), kyjev: 1, charkov: 1 } as any;
    over(H.uzHotovo(v), `${id}: svítí a slib se nabízí znovu`);
  }
  void G;
}

// ═════════ břečka: nouzovka, na kterou sama nikdo nesáhne ═════════
{
  nova();
  const b = porceZ(BRECKA),
    p = bors(1);
  if (coJeTo(b) === 'brecka') {
    over(radsiNe(b) && !proLidi([b]).length, 'lidé jedí břečku ze skladu');
    over(!radsiNe(p) && proLidi([p]).length === 1, 'boršč lidé nejedí');
  } else over(false, 'z věcí na břečku vznikne ' + coJeTo(b));
  over((it(p).food || 0) > 4, 'boršč nezasytí');
}
konec();
