// Co hráč má, to mu zůstane: stroj naložený při nájezdu, baterka z helmy, místo v partě, život po půlnoci i předpověď počasí.
// Každé pravidlo na všem, čeho se týká, i s druhou stranou a po načtení hry.
import { bez, konec, nova, over, zpatky, znovu } from './zaklad';
import { STAVBY } from '../../src/data/vyroba';
import { ITEMS } from '../../src/data/items';
import { UPR, hodiSe } from '../../src/data/dilna';
import { KRAJE } from '../../src/data/kraje';
import { UCINKY } from '../../src/data/ucinky';
import { Game } from '../../src/game/game';
import { Dvur } from '../../src/game/dvur';
import * as D from '../../src/game/dilna';
import { ZABRANY, type Yard } from '../../src/game/yard';
import { kamNovy, kolikParty, vem } from '../../src/game/parta';
import { kolikJmen } from '../../src/game/obyvatele';
import { novyClovek } from '../../src/game/lide';
import { ucin } from '../../src/game/rezie';
import { odtahli, prijdou } from '../../src/game/prespolni';
import { davky, ohen } from '../../src/game/hrnec';
import { topeni, zatop } from '../../src/game/stanice';
import { rng } from '../../src/core/rng';
import { S, add, boureCeka, dayN, has, mk, storm, type Mach, type St } from '../../src/core/state';

const text = (x: unknown) => JSON.stringify(x),
  DOM = 'saratov';
/** Všechno, co hráč má v zásobách a u sebe, sečtené. */
const zasoby = () => {
  const o: Record<string, number> = {};
  for (const s of [...S.store, ...S.inv]) o[s.i] = (o[s.i] || 0) + (s.n || 1);
  return text(Object.entries(o).sort());
};

// ═════════ nájezd přerušený zavřením hry: stroj z korby i věci z jejich rukou jsou zpátky, a to jednou ═════════
{
  const { G } = nova(DOM, 171995);
  G.solids = bez;
  let strojů = 0;
  for (const k of Object.keys(STAVBY) as any[]) {
    if (ZABRANY.has(k)) continue;
    const Y: Yard = G.yard,
      [w, d] = Y.size(k, 0);
    let p: [number, number] | null = null;
    for (let x = 1; x < G.city.w - w - 1 && !p; x++) for (let z = 1; z < G.city.h - d - 1 && !p; z++) if (!Y.why(k, x, z, 0)) p = [x, z];
    const m: Mach | null = p && Y.put(k, ...p);
    if (!m) continue;
    strojů++;
    Object.assign(m, { mz: 1, up: 1, out: 2, in: { uhli: 3 } });
    const vzor = text(m),
      pred = Y.y.m.length,
      stav = text(S);
    for (const jak of ['volno', 'zastavěno', 'nic']) {
      zpatky(G, stav);
      S.store = [mk('chleb', 7)];
      const n = G.yard.y.m.find((q: Mach) => q.id === m.id);
      if (jak !== 'nic') {
        S.cities[DOM].korba = { m: n, L: [mk('uhli', 9), mk('ocel', 2)] };
        Dvur.prototype.pryc.call(G, n);
        over(G.yard.y.m.length === pred - 1, `${k}: naložený ze dvora nezmizel`);
        if (jak === 'zastavěno') G.yard.put('plot', ...p!);
      }
      const stalo = G.yard.y.m.length;
      znovu(G);
      G.solids = bez;
      Dvur.prototype.vratKorbu.call(G);
      const v = G.yard.y.m.find((q: Mach) => q.id === m.id);
      if (jak === 'zastavěno')
        over(!v && G.yard.y.m.length === stalo && S.store.length > 3, `${k}: na zabraném místě: ${text(S.store.map((s: St) => s.i))}`);
      else over(text(v) === vzor && G.yard.y.m.length === pred, `${k} (${jak}): vrátil se jiný: ${text(v)} místo ${vzor}`);
      if (jak !== 'nic') over(has(S.store, 'uhli') >= 9 && has(S.store, 'ocel') >= 2, `${k}: co měli v rukou, chybí`);
      over(!S.cities[DOM].korba && has(S.store, 'chleb') >= 7, `${k} (${jak}): korba zůstala plná`);
      // podruhé se nevrátí nic
      const po = text([S.store, G.yard.y.m]);
      znovu(G);
      Dvur.prototype.vratKorbu.call(G);
      over(text([S.store, G.yard.y.m]) === po, `${k} (${jak}): druhé načtení přidalo`);
    }
    zpatky(G, stav);
    G.yard.y.m = G.yard.y.m.filter((q: Mach) => q.id !== m.id);
    G.yard.index();
  }
  over(strojů > 40, `Zkusilo se jen ${strojů} strojů`);
}

// ═════════ dílna: co se na úpravu dalo jako určitý kus, to se sundáním i rozebráním vrátí do puntíku ═════════
{
  const { G } = nova(DOM);
  let parů = 0;
  const U = Object.values(UPR).filter(u => u.need.some(([i]) => ITEMS[i].slot));
  over(U.length > 0, 'Žádná úprava nebere výbavu');
  for (const u of U) {
    const dil = u.need.find(([i]) => ITEMS[i].slot)![0];
    for (const d of Object.values(ITEMS)) {
      if (!d.slot || !hodiSe(d).includes(u)) continue;
      parů++;
      for (const q of [0, 1, 4, 5])
        for (const o of [0, 37]) {
          S.umi = ['mecDilna'];
          S.plany = ['up:' + u.id];
          for (const k of Object.keys(S.dov)) (S.dov as any)[k] = 100;
          S.eq = {};
          const s: St = { ...mk(d.id), n: 1, q: 4 },
            kus: St = { ...mk(dil), n: 1, ...(q ? { q } : {}), ...(o ? { o } : {}) };
          delete s.up;
          S.inv = [s, kus];
          S.store = [];
          for (const [i, n] of u.need) if (i !== dil) add(S.inv, mk(i, n));
          if (D.braniUprave(G, s, u.id)) {
            // na zbraň téhož druhu, jako je díl, se smí sáhnout jen na ten horší kus
            over(d.id === dil, `${u.id} na ${d.id}: ${D.braniUprave(G, s, u.id)}`);
            continue;
          }
          const pred = text(kus);
          if (!D.uprav(G, s, u.id)) {
            over(false, `${u.id} na ${d.id}: nešlo namontovat`);
            continue;
          }
          const nosic = S.inv.find((x: St) => x.up?.includes(u.id))!;
          if (d.id !== dil) over(!has(S.inv, dil), `${u.id} na ${d.id}: ${ITEMS[dil].cs} zůstala v batohu i na výbavě`);
          const stav = text(S);
          for (const jak of ['sundat', 'rozebrat'] as const) {
            zpatky(G, stav);
            const n = S.inv.find((x: St) => x.up?.includes(u.id))!;
            if (!n) continue;
            if (jak === 'sundat') D.sundej(G, n, u.id);
            else if (!D.rozeber(G, n)) continue;
            const zp = [...S.inv, ...S.store].filter((x: St) => x.i === dil && x !== n);
            over(
              zp.some((x: St) => text({ ...x, n: 1 }) === pred) || (d.id === dil && zp.length > 0),
              `${jak} ${u.id} z ${d.id}: vrátila se ${text(zp)} místo ${pred}`
            );
            if (jak === 'sundat') over(!n.dil && !n.up, `${u.id} z ${d.id}: zůstala stopa ${text(n)}`);
          }
          over(!!nosic, `${u.id} na ${d.id}: ztratil se nosič`);
        }
    }
  }
  over(parů > 3, `Úprav s výbavou se zkusilo jen ${parů}`);
}

// ═════════ nábor: přes strop se nedostane nikdo, ať se přidá kterýmkoliv způsobem a kolikrát chce ═════════
for (const umi of [[], ['velDruhy'], ['velDruhy', 'velCeta']])
  for (const jak of ['rozhovor', 'příhoda', 'příhoda venku'] as const) {
    const { G } = nova(DOM, 171995);
    G.druzi = [];
    S.umi = [...umi];
    S.cities[DOM].crew = [];
    const strop = kolikJmen(),
      vsichni = () => S.parta.length + Object.values(S.cities).reduce((a: number, c: any) => a + c.crew.length, 0);
    let pridal = 0;
    for (let i = 0; i < 24; i++) {
      const c = novyClovek(`${DOM}/z${i}`, rng(900 + i * 7), 'volha'),
        pred = vsichni(),
        volno = !!kamNovy();
      // hráč s ním zrovna mluví: stojí u něj, takže se nemusí stavět nová postava
      G.units = [{ npc: { c } }];
      if (jak === 'rozhovor') G.recruit({ c } as any);
      else ucin(G, { crew: 1 } as any, { c } as any, jak === 'příhoda' ? 'dum' : ('cesta' as any));
      const po = vsichni();
      pridal += po - pred;
      over(po <= strop && S.parta.length <= kolikParty(), `${jak} ${umi}: ${po} lidí se jménem, strop ${strop}, v partě ${S.parta.length}`);
      over(
        volno ? po === pred + 1 : po === pred,
        `${jak} ${umi}: ${volno ? 'místo bylo a nepřidal se' : 'místo nebylo a přidal se'} (${pred} → ${po})`
      );
      // poslední jde domů, aby se v partě udělalo místo
      if (S.parta.length) vem(S.parta.at(-1)!);
      over(new Set([...S.parta, ...S.cities[DOM].crew].map(q => q.id)).size === vsichni(), `${jak}: někdo je dvakrát`);
    }
    over(pridal === strop, `${jak} ${umi}: přidalo se ${pridal} z ${strop}`);
    const pred = vsichni();
    znovu(G);
    over(vsichni() === pred, `${jak} ${umi}: po načtení ${vsichni()} místo ${pred}`);
  }

// ═════════ přespolní: po termínu jsou pryč, v termínu a před očima ne, a za vyhranou bitku se dá vybrat odměna ═════════
for (const seed of [171995, 4242, 77]) {
  const { G } = nova(DOM, seed);
  G.hrozi = () => null;
  const c = G.c,
    j = prijdou(G, 4);
  if (!j) {
    over(seed !== 171995, 'Přespolní nepřišli ani jednou');
    continue;
  }
  const stav = text(S),
    vchod = j.key!.split('/').slice(0, 2).join('/') + '/';
  for (const den of [0, 3, 9, 10, 14, 40])
    for (const kde of ['', vchod, 'jiny/9/'])
      for (const padlo of [0, 1, j.n]) {
        zpatky(G, stav);
        const k = S.cities[DOM].board!.find((x: any) => x.id === j.id)!;
        for (let i = 0; i < padlo; i++) S.cities[DOM].dead[k.key + ':p' + i] = 1;
        S.t += den * 1440;
        const z = odtahli(S.cities[DOM], kde),
          je = !!S.cities[DOM].board!.some((x: any) => x.id === j.id),
          ma = dayN() <= j.do! || padlo === j.n || kde === vchod;
        over(je === ma && !!z === !ma, `přespolní den ${den} od ${kde || 'nikde'} padlo ${padlo}: ${je ? 'jsou tu' : 'pryč'}, ${z || 'bez zprávy'}`);
      }
  void c;
}

// ═════════ vaření: kolik dávek a minut hra slíbí, tolik jich vyjde i se studenými kamny a posledním polenem ═════════
{
  const { G } = nova(DOM),
    c = G.c;
  G.isHome = () => true;
  G.floor = { b: { id: c.base.b }, sec: c.base.sec, f: c.base.floor };
  c.stan = { kamna: c.own[0] };
  c.puts[c.own[0]] = [{ k: 'kamna', x: 1, z: 1 } as any];
  let vařilo = 0;
  for (const st of [0, 1, 2, 3])
    for (const [den, hod] of [
      [17, 8],
      [2, 23],
      [45, 12]
    ])
      for (const pal of [{}, { drevo: 1 }, { drevo: 3 }, { uhli: 1 }, { uhli: 2, drevo: 1 }] as Record<string, number>[])
        for (const varic of [false, true])
          for (const hori of [0, 13, 70])
            for (const max of [1, 5, 14]) {
              S.t = den * 1440 + hod * 60;
              c.stations = st ? { kamna: st } : {};
              c.topi = hori ? S.t + hori : 0;
              S.store = Object.entries(pal).map(([i, n]) => mk(i, n));
              S.inv = varic ? [mk('varic')] : [];
              const R = davky(G, max),
                od = S.t;
              // a teď doopravdy, dávku po dávce
              let n = 0;
              for (; n < max; n++) {
                const na = ohen(G);
                if (!na || (na === 'kamna' && !zatop(G))) break;
                const min = na === 'kamna' ? 20 : 30;
                S.t += min;
                topeni(G, min);
              }
              vařilo += n;
              over(
                R.n === n && R.min === S.t - od,
                `kamna ${st}, den ${den} ${hod} h, ${text(pal)}, vařič ${varic}, hoří ${hori}, chce ${max}: slib ${R.n}× za ${R.min}, vyšlo ${n}× za ${S.t - od}`
              );
            }
  over(vařilo > 500, `Uvařilo se jen ${vařilo}`);
}

// ═════════ tělo: stejná doba dopadne stejně vcelku i po částech, i když v ní skončí nějaký účinek ═════════
{
  const { G } = nova(DOM);
  for (const k of ['okoliDvora', 'warn', 'ranoTed', 'newDay', 'moodNow', 'smenaUlice']) G[k] = bez;
  G.rad = () => 0;
  G.passPo = (Game.prototype as any).passPo;
  let padl = 0,
    přežil = 0;
  G.hurt = (n: number) => {
    S.hp -= n;
    if (S.hp <= 0) S.hp = 0;
  };
  const doba = (casti: number[], rest: boolean) => {
    for (const m of casti) {
      if (S.hp <= 0) break;
      Game.prototype.pass.call(G, m, { rest });
    }
    return S.hp;
  };
  for (const rest of [true, false])
    for (const hp of [3, 7, 12, 40])
      for (const krv of [30, 90, 240])
        // účinek, který sám zdraví nemění: jen jednou během té doby skončí
        for (const uc of ['', ...Object.keys(UCINKY).filter(k => !UCINKY[k].hp && !UCINKY[k].m?.hp)])
          for (const konci of uc ? [15, 40] : [0]) {
            const V: number[] = [];
            for (const casti of [[60], [30, 30], [15, 15, 15, 15]]) {
              S.t = 1440 * 17 + 600;
              Object.assign(S, { hp, food: 90, water: 90, warm: 90, nrg: 90, rad: 0, inv: [], eq: {}, umi: [] });
              S.uc = [{ id: 'krvaci', do: S.t + krv }, ...(uc ? [{ id: uc, do: S.t + konci }] : [])] as any;
              V.push(doba(casti, rest));
            }
            V[0] > 0 ? přežil++ : padl++;
            over(
              Math.max(...V) - Math.min(...V) < 0.6 && V.every(v => v > 0 === V[0] > 0),
              `${rest ? 'spánek' : 'čekání'} ${hp} HP, krvácí ${krv} min, ${uc ? uc + ' končí za ' + konci : 'bez účinku'}: ${V.map(v => v.toFixed(2)).join(' / ')}`
            );
          }
  over(přežil > 20 && padl > 20, `Přežil ${přežil}, padl ${padl}`);
}

// ═════════ předpověď: kdy hra řekne, že začne foukat, tehdy začne, a kde slíbí klid, tam klid je ═════════
{
  nova(DOM);
  let bouří = 0;
  for (const K of KRAJE)
    for (const seed of [77, 4242]) {
      S.cities[DOM].kraj = K.id;
      S.cities[DOM].seed = S.seed = seed;
      for (let d = 2; d < 58; d++)
        for (const klid of [0, 3, 9, 20, 30]) {
          S.jasno = klid ? (d - 1) * 1440 + klid * 60 : 0;
          const slib = boureCeka(d);
          let prvni = -1;
          for (let m = 0; m < 1440 && prvni < 0; m += 6) {
            S.t = (d - 1) * 1440 + m;
            if (storm() > 0) prvni = m / 60;
          }
          bouří += +(prvni >= 0);
          over(
            slib < 0 ? prvni < 0 : prvni >= 0 && Math.abs(prvni - slib) <= 0.25,
            `${K.id} ${seed} den ${d}, jasno do ${klid}: slib ${slib < 0 ? 'klid' : slib.toFixed(1)}, foukalo od ${prvni < 0 ? 'nikdy' : prvni.toFixed(1)}`
          );
        }
    }
  over(bouří > 200, `Vánic se zkusilo jen ${bouří}`);
}
konec();
