// Věci ve voze a jízda: batoh se srovná i u auta nebo vlaku, věc se použije odkudkoliv stejně a co si hráč ve vlaku vzal sám, je vidět.
import { nova, over, konec, auto, pocet, kolej } from './svet';
import { srovnej, vyloz } from '../../src/game/veci';
import { pouzijZ } from '../../src/game/pouziti';
import { vejde } from '../../src/game/obchod';
import { palubaKus, zapisJidlo, SAMOVAR } from '../../src/game/paluba';
import { S, mk, kusy } from '../../src/core/state';

const vse = (L: any[]) => L.reduce((a, s) => a + s.n, 0),
  /** Všechno, co hráč má, ať to leží kdekoliv: přesunem se nic nesmí ztratit ani přibýt. */
  celkem = () => vse(S.inv) + vse(S.store) + (S.auta || []).reduce((a, x) => a + vse(x.nak || []), 0);

// ——— srovnat batoh u vozu ———
for (const t of ['ziguli', 'kamaz', 'parni'])
  for (const doma of [0, 3, 40]) {
    nova('vorkuta', 91);
    const a: any = auto(t, 'a', 'vorkuta', { nak: [kusy('tusonka', 4)], ...(t === 'parni' ? { vag: ['sluzba'] } : {}) });
    S.auta = [a];
    S.inv = [kusy('tusonka', 1), kusy('obvaz', 9), kusy('ocel', 3), mk('sekera')];
    S.store = doma ? [kusy('tusonka', doma)] : [];
    S.nosit = { tusonka: 6, obvaz: 5 };
    const pred = celkem(),
      r = srovnej('a', ['sklad', 'a']);
    over(celkem() === pred, `${t}/${doma}: srovnáním se změnil počet věcí ${pred} → ${celkem()}`);
    over(
      pocet(S.inv, 'obvaz') === 5 && pocet(a.nak, 'obvaz') === 4,
      `${t}/${doma}: obvazy ${pocet(S.inv, 'obvaz')} u sebe, ${pocet(a.nak, 'obvaz')} ve voze`
    );
    over(!pocet(S.inv, 'ocel') && pocet(a.nak, 'ocel') === 3 && !pocet(S.inv, 'sekera'), `${t}/${doma}: materiál a náhradní výbava zůstaly v batohu`);
    // napřed ze skladu, a teprve co tam chybí, z vozu
    const zVozu = Math.max(0, Math.min(4, 5 - doma));
    over(pocet(S.inv, 'tusonka') === Math.min(6, 1 + doma + 4), `${t}/${doma}: konzerv u sebe ${pocet(S.inv, 'tusonka')}`);
    over(pocet(a.nak, 'tusonka') === 4 - zVozu, `${t}/${doma}: z vozu zmizelo ${4 - pocet(a.nak, 'tusonka')} konzerv, ve skladu jich bylo ${doma}`);
    over(!r.chybi.length === 1 + doma + 4 >= 6, `${t}/${doma}: chybí ${JSON.stringify(r.chybi)}`);
    // podruhé už není co dělat
    const [i, n] = [JSON.stringify(S.inv), JSON.stringify(a.nak)],
      z = srovnej('a', ['sklad', 'a']);
    over(
      !z.dal && !z.vzal && i === JSON.stringify(S.inv) && n === JSON.stringify(a.nak),
      `${t}/${doma}: druhé srovnání zase něco přendalo ${JSON.stringify(z)}`
    );
  }
{
  // bez nastavených počtů: jídlo a léky zůstanou, uklidí se jen materiál, cennosti a výbava
  nova('vorkuta', 92);
  const a: any = auto('kamaz', 'a');
  S.auta = [a];
  S.nosit = {};
  S.inv = [kusy('chleb', 3), kusy('obvaz', 2), kusy('ocel', 4)];
  srovnej('a');
  over(pocet(S.inv, 'chleb') === 3 && pocet(S.inv, 'obvaz') === 2 && pocet(a.nak, 'ocel') === 4, `bez počtů: ${JSON.stringify(S.inv)}`);
}
{
  // plný vůz: co se nevejde, zůstane v batohu a řekne se to
  nova('vorkuta', 93);
  const a: any = auto('ziguli', 'a');
  S.auta = [a];
  a.nak = [kusy('ocel', vejde('a', 'ocel') - 2)];
  over(vejde('a', 'ocel') === 2, 'do plného vozu se vejde ' + vejde('a', 'ocel'));
  S.nosit = {};
  S.inv = [kusy('ocel', 7)];
  const pred = celkem(),
    r = srovnej('a');
  over(r.dal === 2 && r.plno === 5 && pocet(S.inv, 'ocel') === 5 && celkem() === pred, `plný vůz: ${JSON.stringify([r, S.inv])}`);
  const v = vyloz('a');
  over(!v.dal && v.plno === 5 && celkem() === pred, `vše do plného vozu: ${JSON.stringify(v)}`);
}

// ——— všechno do vozu ———
for (const z of ['sklad', 'b', 'batoh'] as any[]) {
  nova('vorkuta', 94);
  const a: any = auto('parni', 'a', 'vorkuta', { vag: ['sluzba', 'nakladni'] }),
    b: any = auto('kamaz', 'b', 'vorkuta', {});
  S.auta = [a, b];
  const L = [kusy('uhli', 8), kusy('chleb', 5), mk('kniha')];
  if (z === 'sklad') S.store = L;
  else if (z === 'b') b.nak = L;
  else S.inv = L;
  const pred = celkem(),
    r = vyloz('a', L, z);
  over(r.dal === 14 && !r.plno && vse(a.nak) === 14 && celkem() === pred, `vše do vlaku z ${z}: ${JSON.stringify([r, vse(a.nak)])}`);
  over(!vse(z === 'sklad' ? S.store : z === 'b' ? b.nak : S.inv), `vše do vlaku z ${z}: něco zůstalo ležet`);
}
{
  // sám do sebe: nic se nesmí zdvojit
  nova('vorkuta', 95);
  const a: any = auto('kamaz', 'a', 'vorkuta', { nak: [kusy('uhli', 8)] });
  S.auta = [a];
  const r = vyloz('a', a.nak, 'a');
  over(!r.dal && vse(a.nak) === 8, `z vozu do téhož vozu: ${JSON.stringify([r, a.nak])}`);
}

// ——— použít rovnou z vozu ———
for (const [i, n] of [
  ['chleb', 3],
  ['obvaz', 2],
  ['kniha', 2],
  ['vatnik', 1]
] as [string, number][])
  for (const jde of [true, false]) {
    const { G } = nova('vorkuta', 96),
      a: any = auto('kamaz', 'a', 'vorkuta', { nak: [kusy(i, n)] });
    S.auta = [a];
    S.inv = [kusy(i, 1)];
    let dostal: any = null;
    G.use = (s: any) => {
      dostal = { ...s };
      if (!jde) return false;
      if (--s.n < 1) S.inv.splice(S.inv.indexOf(s), 1);
      return true;
    };
    const slo = pouzijZ(G, a.nak[0], a.nak);
    over(slo === jde && dostal?.i === i && dostal.n === 1, `${i}, jde ${jde}: do ruky přišlo ${JSON.stringify(dostal)}`);
    over(pocet(a.nak, i) === (jde ? n - 1 : n), `${i}, jde ${jde}: ve voze zbylo ${pocet(a.nak, i)} z ${n}`);
    over(pocet(S.inv, i) === 1, `${i}, jde ${jde}: v batohu je ${pocet(S.inv, i)}`);
  }
for (const kde of ['inv', 'store'] as const) {
  // z batohu a ze skladu se použije přímo ten kus, na který hráč ukázal
  const { G } = nova('vorkuta', 97);
  S.inv = [kusy('chleb', 2)];
  S.store = [kusy('chleb', 5)];
  let s0: any = null;
  G.use = (s: any) => ((s0 = s), true);
  const cil = S[kde][0];
  pouzijZ(G, cil, S[kde]);
  over(s0 === cil, `${kde}: použil se jiný kus`);
}

// ——— ve vlaku: co si hráč vzal sám ———
{
  const { G, a } = kolej('vorkuta', ['sluzba', 'jidelni']) as any,
    vidi: string[] = [];
  G.ui.vzal = (k: string, i: string) => vidi.push(k + ':' + i);
  // ve vlaku je domácí sklad totéž co náklad
  S.store = a.nak = [kusy('chleb', 9), kusy('uhli', 20)];
  S.vlak = { ...(S.vlak || {}), a: a.id } as any;
  S.city = 'vorkuta~vlak';
  S.food = 80;
  S.water = 90;
  palubaKus(G, 1);
  over(!vidi.length && !S.vlak!.vzal?.length, 'sytému se něco podalo: ' + vidi);
  S.water = 59;
  palubaKus(G, 1);
  over(vidi.join() === 'water:' + SAMOVAR && S.vlak!.vzal![0][1] === SAMOVAR && S.water > 80, `čaj: ${vidi} ${S.water}`);
  S.food = 20;
  const Z = zapisJidlo(),
    m = pocet(S.store, 'chleb');
  palubaKus(G, 1);
  const sneden = m - pocet(S.store, 'chleb'),
    veta = Z();
  over(sneden > 0 && vidi.filter(v => v === 'food:chleb').length === sneden, `snědeno ${sneden}, ukázáno ${vidi}`);
  over(/chl/i.test(veta) && (sneden < 2 || veta.startsWith(sneden + '×')), `souhrn cesty: „${veta}“, snědeno ${sneden}`);
  over(S.vlak!.vzal!.length <= 4, 'v paměti je moc záznamů: ' + S.vlak!.vzal!.length);
  over(zapisJidlo()() === '', 'nový zápis začal s něčím starým');
}

// ——— spánek: kdo si lehne, odpočine si víc než ten, kdo jen čeká ———
for (const h of [1, 3, 5]) {
  const r = [false, true].map(lehne => {
    const { G } = nova('vorkuta', 98);
    Object.assign(S, { nrg: 20, food: 90, water: 90, hp: 100 });
    G.isHome = () => true;
    G.pockej(h, lehne);
    return S.nrg;
  });
  over(r[1] - 20 > (r[0] - 20) * 1.5 && r[0] > 20, `${h} h: vsedě ${r[0].toFixed(1)}, vleže ${r[1].toFixed(1)}`);
  over(r[1] <= 100, 'odpočinek přes sto');
}
konec();
