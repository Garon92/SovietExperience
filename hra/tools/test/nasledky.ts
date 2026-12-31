// Co se stalo, je vidět: místo po hlasu vypadá podle toho, co hráč zvolil a jak to dopadlo, a věci stojí tam, kde dávají smysl.
import { nova, konec, over } from './svet';
import { dayN, dnes, mk, S } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { MESTO } from '../../src/data/cities';
import { DRUHY_V } from '../../src/data/druhy';
import { VELKE } from '../../src/data/hlasy';
import { ITEMS } from '../../src/data/items';
import { hlasMista, okoli } from '../../src/data/mista';
import { nove } from '../../src/game/cestuj';
import { hl, konecU, volbaZ } from '../../src/game/hlasy';
import * as K from '../../src/game/kram';
import * as O from '../../src/game/obchod';
import { postav } from '../../src/game/svet';
import { V_DOMECH, uVeciTu } from '../../src/game/uveci';
import { VENKU_D } from '../../src/game/venku';
import { filtrHtml } from '../../src/ui/vyber';
import { DOMY, pudorysy } from '../../src/world/domy';
import { Floor } from '../../src/world/interior';
import type { BK, Bld } from '../../src/world/panelak';
import { lidiVidet } from '../../src/world/pohled-jizda';
import { Stavitel } from '../../src/world/stavitel';
import { VYJEVY } from '../../src/world/vyjevy';
import { hash, rng } from '../../src/core/rng';

// co se na místo nevešlo: porost a výplň uhnou, stopa po hráčově volbě ne
const P0 = Stavitel.prototype as any,
  vec0 = P0.vec;
let neveslo: string[] = [];
P0.vec = function (k: string, ...a: any[]) {
  const r = vec0.call(this, k, ...a);
  if (!r) neveslo.push(k);
  return r;
};
// rozházené věci zkoušejí místo, dokud ho nenajdou: počítá se, jestli se nakonec vešly
const kolem0 = P0.kolem;
P0.kolem = function (k: any, ...a: any[]) {
  const n = neveslo.length,
    c = kolem0.call(this, k, ...a);
  neveslo.length = n;
  if (!c && typeof k === 'string') neveslo.push(k);
  return c;
};
const { G } = nova('vorkuta', 4242);

// ——— konce hlasů ———
const kde: Record<string, string> = {};
for (const m of Object.keys(MESTO))
  for (const q of okoli(m)) {
    const h = hlasMista(q.id);
    if (h) kde[h] = q.id;
  }
const POROST = new Set('smrk borovice briza ker topol vrba cypris jablon saxaul rakosi vinice moruse slunecnice skala'.split(' '));
const podoba = (id: string, jak?: 1 | 2, v?: [number, 0 | 1]) => {
  const m = kde[id],
    H = hl();
  delete H.h[id];
  H.jak = {};
  H.dary = [];
  if (jak) {
    H.h[id] = jak;
    if (v) H.jak[id] = v;
    if (jak === 1) H.dary.push({ id });
  }
  neveslo = [];
  const E = postav((S.cities[m] ||= nove(m)));
  return {
    E,
    ne: neveslo,
    P: new Set(E.props.filter(p => !p.off).map(p => [p.k, p.x.toFixed(1), p.z.toFixed(1), !!p.on, !!(p as any).broken].join('|')))
  };
};
const lisi = (a: Set<string>, b: Set<string>) => [...a].filter(x => !b.has(x)).length + [...b].filter(x => !a.has(x)).length;
let zlych = 0,
  stop = 0;
for (const v of VELKE) {
  // kdo je pořád na cestě, ten místo nemá
  over(kde[v.id] || v.trasa, `${v.id}: nemá místo`);
  if (!kde[v.id]) continue;
  const L: [number, 0 | 1, any][] = v.o
    .flatMap((o, i) => [[i, 1, o.ok] as [number, 1, any], ...(o.no ? [[i, 0, o.no] as [number, 0, any]] : [])])
    .filter(k => k[2]?.hl);
  for (const [i, ok, f] of L) {
    const z = volbaZ(v.id, f.t);
    over(z?.[0] === i && z[1] === ok, `${v.id}: konec ${i}/${ok} se podle věty nenajde`);
  }
  const pred = podoba(v.id),
    T = L.map(([i, ok, f]) => ({ hl: f.hl as 1 | 2, ...podoba(v.id, f.hl, [i, ok]) }));
  // co se vešlo před volbou, to se vejde i po ní, a co po ní přibylo, to tam opravdu stojí
  for (const [n, t] of T.entries()) {
    const uz = [...pred.ne];
    const X = t.ne.filter(k => {
      const j = uz.indexOf(k);
      if (j >= 0) uz.splice(j, 1);
      return j < 0 && !POROST.has(k);
    });
    over(!X.length, `${v.id}: konec ${L[n].slice(0, 2).join('/')} nemá kam dát ${X.join(', ')}`);
    if (lisi(pred.P, t.P)) stop++;
  }
  const zle = T.find(t => t.hl === 2),
    dobre = T.find(t => t.hl === 1);
  if (zle && dobre) {
    zlych++;
    over(lisi(zle.P, dobre.P) >= 8, `${v.id}: neúspěch vypadá skoro stejně jako úspěch`);
  }
  over(!T.length || konecU(kde[v.id]), `${v.id}: místo neví, jak skončilo`);
}
over(zlych >= 6, `špatných konců se svou podobou je jen ${zlych}`);
over(stop > 150, `konců, po kterých něco zbylo, je jen ${stop}`);
hl().h = {};

// ——— elektrárna má jméno podle toho, čím topí, a vodní stojí u vody ———
let el = 0;
for (const m of Object.keys(MESTO)) {
  const E = postav(S.cities[m] || nove(m)),
    voda = !!E.voda?.length || E.props.some(p => p.k === 'hraz');
  for (const b of E.blds)
    if (b.kind === 'elektrarna') {
      el++;
      over(b.name !== 'ГЭС' || voda, `${m}: vodní elektrárna bez vody`);
      over(b.name !== 'АЭС' || !!(E as any).zona?.length || E.spots.some(s => s.t === 'zona'), `${m}: jaderná elektrárna mimo zónu`);
    }
  // po molu se dá dojít až na konec
  for (const p of E.props)
    if (p.k === 'molo')
      over(
        [-2, 0, 2].every(
          d => !E.lvl.in(Math.round(p.x - 0.5), Math.round(p.z + d)) || !E.lvl.solid[E.lvl.i(Math.round(p.x - 0.5), Math.round(p.z + d))]
        ),
        `${m}: na molo se nedá vstoupit`
      );
}
over(el > 10, `elektráren je jen ${el}`);

// ——— výjev jen tam, kde se mohl stát ———
for (const [k, d] of [
  ['pokladna', ['nadrazi']],
  ['host', ['hotel', 'lazne']]
] as const) {
  const v = VYJEVY.find(q => q.i === k);
  over(
    v?.d?.every(x => (d as readonly string[]).includes(x)),
    `výjev ${k} není omezený na ${d.join(', ')}`
  );
}

// ——— u věcí v cizím domě se dá něco dělat ———
const nasel = new Set<string>();
for (const kind of Object.keys(DOMY) as BK[])
  for (let s = 0; s < 6 && nasel.size < V_DOMECH.length; s++) {
    const r = rng(hash(kind + '/u' + s)),
      floors = r.int(...DOMY[kind].p),
      pl = pudorysy(kind, r, 1, floors, {}),
      T = pl.patra?.[0] || pl.tpl,
      b = {
        id: 0,
        kind,
        x: 0,
        z: 0,
        dir: 0,
        L: T[0].rows[0].length,
        D: T[0].rows.length,
        floors,
        ...pl,
        secW: 16,
        seed: r.int(1, 1e9),
        ruin: 0,
        no: 12,
        styl: 'stred',
        y0: 0
      } as unknown as Bld;
    for (let f = 0; f < Math.min(3, floors); f++) {
      let F: Floor;
      try {
        F = new Floor(b, 0, f, 700, {} as any);
      } catch {
        continue;
      }
      for (const p of F.puts) {
        if (!V_DOMECH.includes(p.k as string) || p.broken) continue;
        Object.assign(S, { nrg: 40, warm: 40 });
        const W: any = { floor: F, isHome: () => false, visRooms: new Set([p.room]), me: { px: p.x, pz: p.z }, units: [], c: G.c },
          N = uVeciTu(W).find(q => q.i === F.puts.indexOf(p));
        over(N, `${kind}: u věci ${p.k} není co dělat`);
        if (N) nasel.add(p.k as string);
        W.isHome = () => true;
        over(!uVeciTu(W).length, `${kind}: doma se nabízí dvakrát`);
      }
    }
  }
over(nasel.size === V_DOMECH.length, `nabídku nemá: ${V_DOMECH.filter(k => !nasel.has(k)).join(', ')}`);
over(!dnes('lazen'), 'nabídka koupel sama nepoužije');

// ——— na zastávce se dá počkat ———
for (const k of ['zastavka', 'mozaika_zast']) {
  S.nrg = 40;
  over((VENKU_D[k] as any)?.kdy?.({}) !== false, `${k}: unavený člověk si nesedne`);
  Object.assign(S, { nrg: 100, t: dayN() * 1440 + 17 * 60 + 40 });
  // odpočatý člověk místo sezení čeká, a to přesně do šesti
  const ceka = (VENKU_D[k] as any)?.jinak?.();
  over(ceka?.trva?.() === 20, `${k}: před šestou se nedá počkat na autobus`);
}

// ——— kdo jede s hráčem, ten je za jízdy vidět ———
for (const t of ['pesky', ...Object.keys(AUT)]) {
  const n = lidiVidet(t);
  if (n) over(n >= Math.min(12, AUT[t]?.mist ?? 1), `${t}: vejde se ${AUT[t]?.mist}, vidět je ${n}`);
}
over(lidiVidet('pesky') > 6, 'pěší parta není vidět celá');

// ——— záložky trhu ukazují peníze, kterými se tam opravdu platí ———
{
  const m = Object.keys(MESTO).find(q => (MESTO[q].pop || 1) <= 1 && q !== S.dom)!;
  S.city = m;
  G.c = S.cities[m] ||= nove(m);
  over(O.smena(m), `${m}: rubly tu berou, zkouška nic nezkouší`);
  const plati = (jm: string, ucet: boolean, f: () => unknown) => {
    Object.assign(S, { rub: 5000, inv: [], dluhy: [] });
    S.cities[m].ucet = 300;
    f();
    over(
      ucet ? S.rub === 5000 && O.uNich() !== 300 : S.rub !== 5000 && O.uNich() === 300,
      `${jm}: ${ucet ? 'nejde přes účet' : 'nejde z kapsy'} (${S.rub}, ${O.uNich()})`
    );
  };
  over(O.NA_UCET.join() === 'zbozi,vykup', 'na účet jede jiná záložka');
  plati('zboží', true, () => O.plat(20));
  plati('výkup', true, () => {
    const s = mk('konzerva' in ITEMS ? 'konzerva' : 'tusonka', 2);
    S.inv.push(s);
    O.prodat(G, s, 1, 'batoh');
  });
  plati('půjčka', false, () => O.pujc(100));
  plati('splátka', false, () => {
    S.dluhy = [{ kdo: 'koop', kolik: 50, do: dayN() + 3 } as any];
    O.splat(S.dluhy[0]);
  });
  plati('pod pultem', false, () => {
    const x = { s: mk('chleb', 1), c: 50 };
    S.cities[m].pult = { den: dayN(), L: [x] } as any;
    O.koupPult(G, x as any, 'batoh');
  });
}

// ——— stánek: každá cenovka platí pro svůj řádek a drobná změna tam a zpátky nic nenechá ———
{
  const k: any = { m: S.dom, l: 1, c: {}, d: {}, Z: [] };
  for (const i of Object.keys(ITEMS)) {
    if (!ITEMS[i].slot || !(ITEMS[i].val > 0)) continue;
    const a = { ...mk(i, 1), q: 0, jm: undefined },
      b = { ...a, q: 2 };
    k.c = {};
    k.Z = [a, b];
    const pred = K.cenaK(k, b);
    K.cenaVeci(k, a, 0.25);
    over(K.cenaK(k, b) === pred && K.kratK(k, a) === 1.25, `${i}: cenovka obyčejného kusu hýbe i lepším`);
  }
  for (const i of ['chleb', 'ocel', 'helma']) {
    const s = mk(i, 1);
    k.c = {};
    K.cenaVeci(k, s, 0.05);
    over(K.vlastniC(k, s), `${i}: vlastní cena se nepozná`);
    K.cenaVeci(k, s, -0.05);
    over(!Object.keys(k.c).length, `${i}: po vrácení ceny zůstala věc mimo regál`);
    K.cenaVeci(k, s, 0.5);
    K.sRegalem(k, s);
    over(K.kratK(k, s) === K.kratR(k, s), `${i}: cena regálu se nevrátila`);
  }
}
// zapnutý filtr je vidět, i když v něm nic nezbylo
for (const [d] of DRUHY_V)
  over(
    /class="on"/.test(
      filtrHtml(
        ['ocel'].filter(() => d !== 'surovina'),
        d,
        'data-f="'
      )
    ),
    `filtr ${d} zmizel i s poslední věcí`
  );
konec();
