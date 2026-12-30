// Obnovený svět žije: v postaveném domě někdo je, promítačka míří na plátno, do patra jede výtah, každý vchod má svůj sklep a světlo za pomoc je vidět z ulice.
import { nova, konec, over } from './svet';
import { add, kusy, S } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { okoli } from '../../src/data/mista';
import { PROVOZ } from '../../src/data/provoz';
import { UZEL } from '../../src/data/vyroba';
import { nove } from '../../src/game/cestuj';
import { zapisDobro } from '../../src/game/oziveni';
import { podobaDoma } from '../../src/game/podoba';
import { rozpis } from '../../src/game/provoz';
import { postav } from '../../src/game/svet';
import { barvy, cesta, maVyz, slepeBarvy } from '../../src/game/vyzkum';
import { naLetisti, ucelDomu, maVytah, obytny, patro, pudorysy, DOMY } from '../../src/world/domy';
import { skorapka } from '../../src/world/domy3d';
import { Floor } from '../../src/world/interior';
import type { BK, Bld } from '../../src/world/panelak';
import { kVode } from '../../src/world/pohmista';
import { hlavniVec } from '../../src/world/vyjevy';
import { hash, rng } from '../../src/core/rng';

const { G } = nova('tula', 4242),
  kraje = KRAJE_SVAZU.map(k => k.id).filter(k => k !== 'moskva');
const dum = (kind: BK, s: number): Bld => {
  const r = rng(hash(kind + '/n' + s)),
    floors = r.int(...DOMY[kind].p),
    pl = pudorysy(kind, r, 1, floors, {}),
    T = pl.patra?.[0] || pl.tpl;
  return {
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
    styl: kraje[s % kraje.length],
    y0: 0
  } as unknown as Bld;
};
/** Všechna patra domu, do kterých se dá po schodech dojít. */
const patra = (b: Bld, o: any) => {
  const L = [new Floor(b, 0, 0, 900, o)];
  for (let f = 1; f < b.floors && L[f - 1].up; f++) L.push(new Floor(b, 0, f, 900, o));
  return L;
};

// ——— kdo má v domě pracovat, ten v něm má svoje místo; diváci sedí v řadách a koukají na plátno ———
S.cities.tula.lidi = 90;
for (const kind of Object.keys(PROVOZ) as BK[]) {
  // postavili ho hráčovi lidé, takže je v něm živo
  S.cities.tula.pristav = [{ b: 0, k: kind, ok: 1 }] as any;
  for (let s = 0; s < 8; s++) {
    const b = dum(kind, s),
      F = patra(b, { kraj: b.styl, zije: true, gone: {} });
    for (const r of PROVOZ[kind]!.filter(r => r.prac)) {
      const h = r.h[0] + 0.5,
        L = F.flatMap(f => rozpis(G as any, f, h).filter(q => q.r === r));
      over(L.length > 0, `${kind} ${s}: ${r.id} nemá kde stát`);
    }
    over(
      F.every(f => !f.puts.some(p => p.broken)),
      `${kind} ${s}: v novém domě je něco rozbité`
    );
    if (kind === 'kino') {
      const platno = F.flatMap(f => f.puts).find(p => p.k === ('platno' as any)),
        stroj = F.flatMap(f => f.puts).find(p => p.k === 'promitacka');
      over(platno && stroj, `kino ${s}: chybí ${platno ? 'promítačka' : 'plátno'}`);
      const sal = F.find(f => f.puts.some(p => p.k === ('platno' as any)))!,
        mist = sal.puts.filter(p => p.k === 'sedadla').length * 3;
      over(sal.seats.length > mist * 0.7, `kino ${s}: sednout se dá na ${sal.seats.length} míst z ${mist}`);
      const lide = rozpis(G as any, sal, 20).filter(q => q.r.id === 'divak');
      over(lide.length > 2 && lide.every(q => q.m.sedi), `kino ${s}: večer sedí ${lide.filter(q => q.m.sedi).length} z ${lide.length}`);
      over(new Set(lide.map(q => `${q.m.x.toFixed(1)};${q.m.z.toFixed(1)}`)).size === lide.length, `kino ${s}: dva sedí na jednom místě`);
    }
    for (const f of F) f.dispose();
  }
  delete S.cities.tula.pristav;
}

// ——— vzpomínky v opuštěných domech: co výjev slibuje, to v místnosti stojí ———
let vzpominek = 0;
for (const kind of ['skola', 'poliklinika', 'urad', 'hotel', 'kulturak'] as BK[])
  for (let s = 0; s < 14; s++) {
    const b = dum(kind, s);
    b.ruin = 0.4;
    for (const f of patra(b, { kraj: b.styl })) {
      const v = (f as any).vyjev;
      if (v) {
        vzpominek++;
        const tu = f.puts.filter(p => p.room === v.room).map(p => p.k as string);
        over(
          hlavniVec(v.v).every((k: string) => tu.includes(k)),
          `${kind} ${s}, patro ${f.f}: vzpomínka ${v.v.i} je bez ${hlavniVec(v.v)}`
        );
      }
      f.dispose();
    }
  }
over(vzpominek > 30, `vzpomínek je málo: ${vzpominek}`);

// ——— domy ve městech: výtah na každém patře, sklep pod svým vchodem, letiště není nádraží, přehrada stojí u vody ———
{
  const M = Object.keys(MESTO).filter(i => !i.includes('~') && !i.startsWith('moskva'));
  let vytahu = 0,
    sklepu = 0,
    letist = 0;
  for (const m of M.filter((_, i) => i % 11 === 3)) {
    const c = (S.cities[m] ||= nove(m)),
      E = postav(c, false);
    for (const p of E.props)
      if (p.k === 'hraz' && !p.off) over(kVode(E, p.x, p.z) < 14, `${m}: přehrada stojí ${kVode(E, p.x, p.z).toFixed(0)} dlaždic od vody`);
    for (const b of E.blds.filter(b => obytny(b))) {
      if (b.podV) {
        over(b.podV.length === b.tpl.length, `${m}: dům ${b.id} má ${b.podV.length} sklepů na ${b.tpl.length} vchodů`);
        for (let s = 0; s < b.tpl.length && sklepu < 60; s++) {
          sklepu++;
          over(patro(b, s, -1)?.rows.length, `${m}: ze vchodu ${s} domu ${b.id} není kam dolů`);
          const F = new Floor(b, s, -1, c.seed, { gone: {}, kraj: c.kraj } as any),
            N = new Floor(b, s, 0, c.seed, { gone: {}, kraj: c.kraj } as any);
          // schody dolů vedou přímo pod vchod, ne o dva vchody vedle
          const a = F.up?.at,
            n = N.down?.at || N.up?.at;
          over(a && n && Math.hypot(a[0] - n[0], a[1] - n[1]) < 9, `${m}: sklep vchodu ${s} domu ${b.id} je jinde než vchod`);
          F.dispose();
          N.dispose();
        }
      }
      if (maVytah(b) && vytahu < 60)
        for (const f of [0, 1, Math.floor(b.floors / 2), b.floors - 1]) {
          const F = new Floor(b, 0, f, c.seed, { gone: {}, kraj: c.kraj, vytah: true } as any);
          over(
            F.puts.some(p => p.k === ('vytah' as any)),
            `${m}: v ${f}. patře domu ${b.id} nejsou dveře výtahu`
          );
          vytahu++;
          F.dispose();
        }
    }
    for (const { id } of okoli(m).slice(0, 4)) {
      const Z = postav((S.cities[id] ||= nove(id)), false);
      for (const b of Z.blds.filter(naLetisti)) (letist++, over(ucelDomu(b) === 'letiste', `${id}: letiště se tváří jako ${ucelDomu(b)}`));
    }
  }
  over(vytahu > 20 && sklepu > 10, `domů na zkoušku je málo: výtahů ${vytahu}, sklepů ${sklepu}`);
  over(letist > 0, 'žádné letiště se neukázalo');
}

// ——— světlo za pomoc se rozsvítí v okně, které je z ulice vidět ———
for (const [m, seed] of [
  ['tula', 4242],
  ['saratov', 77],
  ['riga', 9001],
  ['kyjev', 188]
] as [string, number][]) {
  const { G } = nova(m, seed),
    okna = new Set(G.city.blds.flatMap(b => skorapka(b, false).wins.map((w: any) => [b.id, w.sec, w.floor, w.flat].join('/'))));
  (G as any).view = { ...(G as any).view, okna: () => okna };
  let svetel = 0;
  for (let i = 0; i < 40; i++) {
    G.c.dobro = [];
    const e = G.city.entries[(i * 7) % G.city.entries.length];
    (G as any).me = { ...G.me, x: e.out[0], z: e.out[1] };
    zapisDobro(G as any, { id: 'zk' + i, k: 'najdi', i: 'voda' } as any);
    for (const [k] of G.c.dobro) (svetel++, over(okna.has(k), `${m}: ${k} svítí do zdi`));
  }
  over(svetel > 20, `${m}: za čtyřicet pomocí se rozsvítilo jen ${svetel} oken`);
}

// ——— doma se odkládá maska i zbraň, jen hlídač je v plné výstroji ———
{
  const maska = Object.values(ITEMS).find(d => d.slot === 'oblicej' && d.look)!.id,
    q = { id: 'zk', por: 'l5', job: 'hlida', eq: { oblicej: { i: maska, n: 1 }, zbran: { i: 'samopal', n: 1 } } } as any,
    h = podobaDoma(q),
    d = podobaDoma({ ...q, job: undefined });
  over(h.hand !== d.hand && !!h.zb, 'hlídač doma nemá v ruce zbraň');
  over(h.face !== d.face, 'maska zůstala na obličeji i tomu, kdo nehlídá');
}

// ——— výzkum: každý jde naplánovat celý, nic v něm není dvakrát a barvy umí Kreslírna dřív, než jsou potřeba ———
{
  add(S.store, kusy('v_cerv', 2));
  for (const id of Object.keys(UZEL)) {
    const L = cesta(id);
    if (!L.length) continue;
    over(new Set(L).size === L.length, `${id}: v plánu je něco dvakrát`);
    over(L.at(-1) === id, `${id}: plán končí na ${L.at(-1)}`);
    L.forEach((x, i) => {
      for (const p of UZEL[x].po) over(maVyz(p) || L.indexOf(p) < i, `${id}: ${x} je na řadě dřív než ${p}`);
    });
    S.vyzT = undefined;
    S.vyzF = [...L];
    for (const i of L.flatMap(x => barvy(UZEL[x]))) over(typeof i === 'string', `${id}: neznámá barva`);
  }
  S.vyzF = [];
  over(Array.isArray(slepeBarvy()), 'barvy, které nikdo neumí, nejdou zjistit');
}
konec();
