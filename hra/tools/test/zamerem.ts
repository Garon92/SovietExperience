// Automat, který ví, co hráč chce: balení na cestu nesmí zavřít cestu, kterou by hráč přežil, a kdo jde pro jednu věc, ten si odnese ji.
import { MESTO } from '../../src/data/cities';
import { POV } from '../../src/data/postava';
import { KOPANI } from '../../src/data/vyroba';
import { S, has, it, kg, maxHp, maxKg, mk, mod, hladK } from '../../src/core/state';
import { dopad, planCesty, type Cesta } from '../../src/game/doprava';
import { porciZaDen } from '../../src/game/naklad';
import { nejblizVenku } from '../../src/game/venku';
import { dnuJidla } from '../../src/ui/vlak-lista';
import { konec, nova, over } from './svet';

const VYST = ['spacak', 'lyze', 'varic', 'zapalky', 'kompas', 'udice'],
  trap = (c: Cesta) => (dopad(c).hp >= S.hp ? 1e4 : 0) + dopad(c).hp + c.den * 3 + c.zima * 0.15 + c.jidlo * 0.3;

/** Totéž, co zápisník slibuje, spočítané nezávisle na něm: nejmíň, co výkop dá, a kolik se z toho vejde. */
const ksPrimo = (k: string, i: string, doma: boolean): [number, number] => {
  const n = Math.min(...KOPANI[k].map(v => v.find(q => q[0] === i)![1]));
  return [n, doma ? n : Math.max(0, Math.min(n, Math.floor((maxKg() * 1.25 - kg()) / it(i).kg + 1e-6)))];
};

// ——— balení ———
{
  const { G } = nova('vorkuta', 4242);
  S.parta = [];
  const mesta = ['inta', 'amderma', 'pecora', 'narjan', 'nadym', 'salechard', 'uchta', 'syktyvkar', 'archangelsk', 'norilsk'].filter(m => MESTO[m]),
    dalsi = Object.keys(MESTO).filter((m, i) => m !== S.city && i % 23 === 0);
  let hur = 0,
    zavre = 0,
    pretiz = 0,
    rukou = 0,
    n = 0;
  over(mesta.length >= 5, `známá města na severu: ${mesta.length}`);
  for (const den of [0, 7, 14, 21])
    for (const hp of [80, maxHp()])
      for (const plno of [0.6, 1.02, 1.1, 1.155, 1.17, 1.19, 1.22, 1.245]) {
        S.t = den * 1440 + 720;
        S.hp = hp;
        const naloz = (L: string[], ruka: string[] = []) => {
          S.inv = [mk('obvaz', 1)];
          const v = it('kanystr').kg,
            o = it('obvaz').kg;
          S.inv = [mk('kanystr', Math.floor((maxKg() * plno) / v))];
          const zb = Math.floor((maxKg() * plno - kg()) / o);
          if (zb > 0) S.inv.push(mk('obvaz', zb));
          S.store = [mk('chleb', 22), ...L.filter(i => !ruka.includes(i)).map(i => mk(i, 1))];
          for (const i of ruka) S.inv.push(mk(i, 1));
        };
        for (const m of [...mesta, ...dalsi]) {
          n++;
          naloz(VYST);
          const c = planCesty(G, m, null),
            u = trap(c),
            v = c.vyst.filter(i => !has(S.inv, i)).reduce((a, i) => a + it(i).kg, 0);
          if (kg() + v > maxKg() * 1.25 + 1e-6) pretiz++;
          // co se ukazuje jako „nevejde se“, to se opravdu nevejde
          for (const i of c.necha) if (kg() + v + it(i).kg <= maxKg() * 1.25) pretiz++;
          // stejná cesta s jednou věcí doma míň: nikdy nesmí vyjít líp
          for (const bez of VYST) {
            naloz(VYST.filter(i => i !== bez));
            const q = planCesty(G, m, null);
            if (trap(q) < u - 0.01) hur++;
            if (dopad(c).hp >= S.hp && dopad(q).hp < S.hp) zavre++;
          }
          // kdo si jednu věc dá do batohu sám, nedojde tím dál než automat
          for (const i of VYST) {
            naloz(VYST, [i]);
            if (kg() > maxKg() * 1.25) continue;
            if (dopad(c).hp >= S.hp && dopad(planCesty(G, m, null)).hp < S.hp) rukou++;
          }
        }
      }
  over(!hur, `věc doma navíc cestu nezhorší (${hur}× z ${n})`);
  over(!zavre, `věc doma navíc cestu nezavře (${zavre}×)`);
  over(!rukou, `ručně se nedá sbalit líp, aby se cesta otevřela (${rukou}×)`);
  over(!pretiz, `batoh se nepřetíží a „nevejde se“ je pravda (${pretiz}×)`);
}

// ——— sběr: kdo jde pro jednu věc, odnese si ji, a kolik mu zápisník slíbí, tolik dostane ———
{
  const { G } = nova('jakutsk', 777),
    g = G as any;
  const hlasky: string[] = [];
  g.act = (_T: unknown, _n: unknown, f: () => void) => (f(), true);
  g.ui.busy = async () => true;
  g.ui.toast = (m: string) => void hlasky.push(m);
  g.xp = g.checkGoals = g.save = () => {};
  g.odrusit = () => {};
  const pocet = (L: { i: string; n: number }[], i: string) => L.reduce((a, s) => a + (s.i === i ? s.n : 0), 0);
  let n = 0,
    jinak = 0,
    zbytecne = 0,
    nedala = 0,
    poradi = 0,
    doma = 0;
  const kopni = async (h: any, pro?: string) => {
    const t = S.t,
      nrg = S.nrg;
    hlasky.length = 0;
    g.dig(h, pro);
    for (let j = 0; j < 6; j++) await Promise.resolve();
    return [S.t - t, nrg - S.nrg];
  };
  for (const k of Object.keys(KOPANI)) {
    const jiste = KOPANI[k][0].map(q => q[0]).filter(i => KOPANI[k].every(v => v.some(q => q[0] === i)));
    for (const i of jiste)
      for (const volna of [0, 0.3, 0.8, 1.6, 2.6, 4.2, 7, 14, 40])
        for (const naDvore of [false, true]) {
          n++;
          G.naUlici(G.city.entries[0].out, 0);
          S.nrg = 90;
          S.food = S.water = 90;
          S.store = [];
          S.inv = [mk('hrebiky', 1)];
          const plno = maxKg() * 1.25 - kg() - volna;
          if (plno > 0) S.inv.push(mk('hrebiky', Math.floor(plno / it('hrebiky').kg)));
          const h = { k, x: 40, z: 40, n: 5 } as any;
          g.yard.inZone = () => naDvore;
          const h0 = g.yard.heaps;
          Object.defineProperty(g.yard, 'heaps', { value: [h], configurable: true, writable: true });
          const r = nejblizVenku(G, i),
            [slib, vejde] = (r as any)?.ks || ksPrimo(k, i, naDvore);
          const kam = naDvore ? S.store : S.inv,
            a = pocet(kam, i),
            [cas, sila] = await kopni(h, i),
            b = pocet(naDvore ? S.store : S.inv, i) - a;
          Object.defineProperty(g.yard, 'heaps', { value: h0, configurable: true, writable: true });
          if (b < vejde) jinak++;
          if (vejde && !b) nedala++;
          if (!vejde && (cas || sila || !hlasky.length)) zbytecne++;
          if (naDvore && b < slib) doma++;
          if (kg() > maxKg() * 1.25 + 1e-6) poradi++;
        }
  }
  over(n > 100, `zkoušených výkopů: ${n}`);
  over(!nedala, `kdo jde pro věc a unese ji, ten ji má (${nedala}×)`);
  over(!jinak, `zápisník neslíbí víc, než výkop dá (${jinak}×)`);
  over(!zbytecne, `když neunese ani kus, nestojí ho to čas ani sílu a hra to řekne (${zbytecne}×)`);
  over(!doma, `na vlastním dvoře jde všechno do skladu (${doma}×)`);
  over(!poradi, `výkop batoh nepřetíží (${poradi}×)`);
}

// ——— lišta jízdy: bochník není nic ———
over(dnuJidla(0) === 'nic' && dnuJidla(0.04) === 'nic', 'prázdná spíž se jmenuje nic');
over(dnuJidla(0.06) === '< 1 d' && dnuJidla(0.49) === '< 1 d' && dnuJidla(0.99) === '< 1 d', `kousek jídla není nic: ${dnuJidla(0.3)}`);
over(dnuJidla(1) === '1 d' && dnuJidla(2.9) === '2 d', `neslibuje víc dní, než je: ${dnuJidla(2.9)}`);

// ——— co jídlo zasytí, to platí i na cestě, a kdo šetří, nesmí dostat horší číslo ———
{
  nova('jakutsk', 777);
  S.parta = [];
  const umi = Object.keys(POV).find(k => (POV[k].m.jidlo || 0) > 0)!,
    jiny = Object.keys(POV).find(k => !POV[k].m.jidlo && !POV[k].m.eat)!;
  S.cls = jiny;
  const b0 = mod('jidlo'),
    a = porciZaDen() / hladK();
  S.cls = umi;
  const b = porciZaDen() / hladK();
  over(mod('jidlo') > b0, `zkouška opravdu přidala sytost: ${b0} → ${mod('jidlo')}`);
  over(b < a - 0.01, `sytější jídlo ubere i porce na cestu: ${a.toFixed(2)} → ${b.toFixed(2)}`);
}
konec();
