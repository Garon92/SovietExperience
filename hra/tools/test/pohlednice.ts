// Pohlednice: každá má svoje místo v každém světě, dá se najít, vyfotit i pověsit, a nic na nich nestojí na Moskvě.
//   node tools/test/spust.mjs pohlednice [kolik světů]
import { S, setS, newSave, has } from '../../src/core/state';
import { KRAJ, KRAJE } from '../../src/data/kraje';
import { MESTO } from '../../src/data/cities';
import { casti, jeMale, misto } from '../../src/data/mista';
import { POHLED, POHLEDY, pohMesto } from '../../src/data/pohlednice';
import { PROPS } from '../../src/world/props';
import { rozmer, zaber } from '../../src/world/pohmista';
import { postav, seminko, zaMlada, zatemneno } from '../../src/game/svet';
import { silaM } from '../../src/game/sila';
import { velikost } from '../../src/game/mesto';
import { kmM } from '../../src/game/doprava';
import * as P from '../../src/game/pohlednice';
let ok = 0,
  bad = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) return void ok++;
  bad++;
  if (bad < 25) console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
};
const pas: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
const mesto = (id: string, seed: number, danger = 1): any => ({
  ...{ id, seed, danger, biome: KRAJ[MESTO[id.split('#')[0]].kraj].biome, gen: 2, kraj: MESTO[id.split('#')[0]].kraj, vel: 2 },
  ...{ cast: +(id.split('#')[1] || 1) - 1, base: { b: -1, sec: 0, floor: 0, flat: 0 }, own: [], houses: {}, doors: {}, boxes: {}, dead: {} },
  ...{ seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} }
});
const svet = (id: string, seed: number) => {
  setS({ cities: {}, city: id, seed, zna: [], stats: {}, moc: undefined, store: [], inv: [] } as any);
  setS(newSave(pas, seed, id, mesto(id, seed)));
};
const G: any = {
  ui: { hud() {}, toast() {}, banner() {}, float() {} },
  xp() {},
  pass() {},
  save() {},
  hrajKazetu() {},
  isHome: () => true,
  mode: 'volno'
};

// ——— 1. data ———
{
  const N: Record<string, number> = {};
  for (const p of POHLEDY) {
    N[p.kraj] = (N[p.kraj] || 0) + 1;
    const m = MESTO[p.m.split('#')[0]];
    T(`${p.id}: město existuje`, !!m, p.m);
    // Moskva leží ve středu země, ale pohlednice má vlastní
    T(`${p.id}: město leží v tom kraji`, p.kraj === 'moskva' ? m?.id === 'moskva' : m?.kraj === p.kraj, m?.kraj);
    T(`${p.id}: část města existuje`, !p.m.includes('#') || casti(m.id).includes(p.m), p.m);
    T(`${p.id}: co je na obrázku, umíme nakreslit`, p.na[0] === '#' || !!PROPS[p.na as keyof typeof PROPS], p.na);
    T(`${p.id}: text je krátký`, p.v.length > 8 && p.v.length <= 72, p.v.length);
    T(`${p.id}: rok sedí`, p.rok >= 1955 && p.rok <= 1985, p.rok);
  }
  T('je jich 49', POHLEDY.length === 49, POHLEDY.length);
  T('id se neopakují', new Set(POHLEDY.map(p => p.id)).size === POHLEDY.length);
  T('texty se neopakují', new Set(POHLEDY.map(p => p.v)).size === POHLEDY.length);
  T(
    'každá moskevská čtvrť má svou',
    casti('moskva').every(m => POHLEDY.filter(p => p.m === m).length === 1),
    casti('moskva')
  );
  for (const k of KRAJE) T(`${k.id}: počet pohlednic`, N[k.id] === (k.id === 'moskva' ? 7 : 3), N[k.id]);
}

// ——— 2. místo stojí v každém světě a v zimě tam, kde v létě ———
const SVETU = +(process.argv[3] || 5);
let schovane = 0,
  zmereno = 0;
for (let i = 0; i < SVETU; i++) {
  const seed = 11 + i * 7919;
  svet('tula', seed);
  for (const m of new Set(POHLEDY.map(p => p.m))) {
    const L = POHLEDY.filter(p => p.m === m),
      leto = zaMlada(m),
      Z = L.map(p => zaber(leto, p));
    // hráč tam přijede: město vznikne ze stejného semínka
    const c = { ...mesto(m, seminko(m), silaM(m)), kraj: misto(m)!.kraj, vel: velikost(misto(m)!) },
      zima = postav(c, false);
    L.forEach((p, j) => {
      zmereno++;
      T(`svět ${seed}, ${p.id}: místo stojí`, !!Z[j], p.na);
      if (!Z[j]) return;
      if (Z[j]!.kryto > 0.45) schovane++;
      const co = p.na.split('|'),
        tu = (x: number, z: number) => Math.hypot(x - Z[j]!.x, z - Z[j]!.z) < 0.6;
      T(
        `svět ${seed}, ${p.id}: v zimě na stejném místě`,
        zima.props.some(q => co.includes(q.k) && tu(q.x, q.z)) ||
          zima.blds.some(b => co.includes('#' + b.kind) && tu(b.x + rozmer(b).w / 2, b.z + rozmer(b).d / 2 + 1)),
        [Z[j], zima.props.filter(q => co.includes(q.k)).map(q => [q.k, q.x, q.z, q.off])]
      );
      const r = P.dosahPoh(Z[j]!);
      let dojde = false;
      for (let x = -r; x <= r && !dojde; x++)
        for (let z = -r; z <= r && !dojde; z++)
          if (Math.hypot(x, z) <= r - 1 && zima.lvl.free(Math.floor(Z[j]!.x + x), Math.floor(Z[j]!.z + z))) dojde = true;
      T(`svět ${seed}, ${p.id}: dá se k němu dojít`, dojde);
    });
    // klik na plán města: dovede tam, kde hra řekne „tady to bylo“, i když je to místo uvnitř budovy
    S.cities[m] = c;
    S.city = m;
    S.poh = Object.fromEntries(L.map(p => [p.id, { d: 1 }])) as any;
    for (const p of L) {
      const s = zima.start,
        H: any = { ...G, city: zima, c, floor: null, me: { x: s[0], z: s[1], px: s[0] + 0.5, pz: s[1] + 0.5 } },
        K = P.kdeStat(H, p.id),
        cesta = K.length ? zima.lvl.path(s, K) : null,
        [x, z] = cesta?.at(-1) || s;
      Object.assign(H.me, { x, z, px: x + 0.5, pz: z + 0.5 });
      const q = P.uPohledu(H);
      T(`svět ${seed}, ${p.id}: plán města tam dovede`, !!cesta && !!q?.tady && q.p.id === p.id, [K.length, cesta?.length, q?.p.id, q?.tady]);
    }
  }
}
T('schovaných za domy je nejvýš pár', schovane <= zmereno * 0.05, `${schovane}/${zmereno}`);

// ——— 3. jak se k nim přijde ———
for (const k of KRAJE.filter(k => k.id !== 'moskva')) {
  svet(k.start, 41);
  const prvni = P.dejPohlednici();
  const nej = Math.min(...POHLEDY.map(p => kmM(k.start, p.m.split('#')[0])));
  T(`${k.id}: první pohlednice je odněkud zblízka`, !!prvni && kmM(k.start, prvni.m.split('#')[0]) === nej, prvni?.id);
  const zKraje = P.dejPohlednici('', 'dalny');
  T(`${k.id}: od člověka z Dálného východu je z Dálného východu`, zKraje?.kraj === 'dalny', zKraje?.id);
  for (let i = P.nalezene().length; i < POHLEDY.length; i++) T(`${k.id}: další je nová`, !!P.dejPohlednici(), i);
  T(`${k.id}: víc jich není`, P.dejPohlednici() === null && P.nalezene().length === 49);
}
{
  // krabice: první do sedmé, potom zhruba po čtyřiceti
  let prvni = 0,
    dalsi = 0,
    krabic = 0;
  for (let i = 0; i < 60; i++) {
    svet('tula', 100 + i);
    let n = 0;
    while (!P.nalezene().length && n < 20) {
      P.pohVKrabici('obyvak');
      n++;
    }
    prvni = Math.max(prvni, n);
    for (let j = 0; j < 400; j++) P.pohVKrabici(j % 2 ? 'obyvak' : 'dilna');
    dalsi += P.nalezene().length - 1;
    krabic += 400;
  }
  T('první pohlednice nejpozději v sedmé krabici', prvni <= 7, prvni);
  T('další tak po třiceti až šedesáti krabicích', krabic / dalsi > 30 && krabic / dalsi < 60, (krabic / dalsi).toFixed(1));
}
{
  svet('tula', 5);
  // lidé: jen kdo má hráče rád, a jen jednou
  let ma = 0;
  for (let i = 0; i < 2000; i++) if (P.pohU({ id: 'x' + i, c: { id: 'tula/x' + i, vz: 20, kraj: 'ural' } } as any)) ma++;
  T('pohlednici má u sebe jeden člověk z dvanácti', ma > 100 && ma < 230, ma);
  T('kdo hráče nemá rád, neukáže nic', !P.pohU({ id: 'x', c: { id: 'tula/x', vz: 0, kraj: 'ural' } } as any));
  const n: any = { id: 'div', c: { id: 'tula/div', vz: 0, kraj: 'ural' } };
  T('první strážce ji má vždycky', P.pohU(n) && !!P.pohOd(n) && !P.pohU(n));
  // trh
  let trhu = 0,
    M = Object.keys(MESTO).filter(m => !jeMale(m));
  for (const m of M) {
    S.city = m;
    S.cities[m] ||= mesto(m, 7);
    const q = P.pohNaTrhu();
    if (q) trhu++;
    T('nabídka se během dne nemění', JSON.stringify(q) === JSON.stringify(P.pohNaTrhu()), m);
    if (q) T('cena je rozumná', q.cena >= 18 && q.cena <= 60, q.cena);
  }
  T('na trhu leží ve třetině měst', trhu > M.length * 0.24 && trhu < M.length * 0.44, `${trhu}/${M.length}`);
  S.city = M.find(m => ((S.city = m), !!P.pohNaTrhu()))!;
  S.rub = 0;
  S.cities[S.city].ucet = 0;
  T('bez peněz nic', !P.kupPoh());
  S.rub = 500;
  // kde se ještě jen směňuje, platí se z toho, co tam hráč prodal
  S.cities[S.city].ucet = 500;
  const pred = P.nalezene().length;
  T('koupit jde jednou', P.kupPoh() && !P.kupPoh() && P.nalezene().length === pred + 1 && S.rub + S.cities[S.city].ucet! < 1000, S.rub);
}

// ——— 4. fotka a zeď ———
{
  svet('tula', 9);
  S.city = 'perm';
  S.cities.perm = mesto('perm', 9);
  P.dejPohlednici('ural1');
  T('bez vlastní fotky není co věšet', P.poves(G, 'ural1') === '' && !P.kPovesu().length && P.mestaPoh().some(q => q.m === 'perm' && !q.znovu));
  T(
    've městě se hledá',
    P.zdejsi('perm').some(p => p.id === 'ural1')
  );
  S.poh!.ural1.t = 3;
  T('vyfocené čeká na pověšení', P.kPovesu().length === 1 && !P.mestaPoh().length && !P.zdejsi('perm').length);
  S.svit = { ...(S.svit || {}), perm: 1 } as any;
  T('když se rozsvítí, jde vyfotit znovu', P.zdejsi('perm').length === 1 && P.mestaPoh().some(q => q.m === 'perm' && q.znovu));
  T('dvojice visí a něco udělá', !!P.poves(G, 'ural1') && P.naZdi()[0]?.id === 'ural1' && P.poves(G, 'ural1') === '');
  // všechny
  const z0 = P.zabavaZdi(),
    s0 = P.slysetZdi();
  for (const p of POHLEDY) {
    if (!S.poh![p.id]) P.dejPohlednici(p.id);
    S.poh![p.id].t = 5;
    if (!S.poh![p.id].v) T(`${p.id}: pověšení něco udělá`, P.poves(G, p.id).length > 5);
  }
  T('zeď je plná a pořadí drží', P.naZdi().length === 49 && P.naZdi()[0].id === 'ural1' && new Set(Object.values(S.poh!).map(q => q.v)).size === 49);
  T('doma je veseleji', P.zabavaZdi() > z0 + 2 && P.zabavaZdi() < 6, P.zabavaZdi());
  // domů píše, až kdo doopravdy přijel: kdo na byt teprve čeká, ještě ne
  T('kdo čeká, nepíše', P.slysetZdi() === s0, P.slysetZdi());
  const ceka = POHLEDY.map(p => S.poh![p.id].l);
  for (const p of POHLEDY) delete S.poh![p.id].l;
  T('o domově se mluví dál', P.slysetZdi() > s0 + 0.4 && P.slysetZdi() < 1.2, P.slysetZdi());
  POHLEDY.forEach((p, i) => ceka[i] && (S.poh![p.id].l = ceka[i]));
  T(
    'kazety ze všech krajů',
    KRAJE.every(k => k.id === 'moskva' || S.pasky?.includes(k.id)),
    S.pasky
  );
  T(
    'každý kraj je celý',
    KRAJE.every(k => P.krajCely(k.id))
  );
  T(
    'lidé bez volného bytu počkají',
    Object.values(S.poh!).some(q => q.l)
  );
}

// ——— 5. bez Moskvy ———
{
  const m = MESTO.moskva;
  delete (MESTO as any).moskva;
  svet('tula', 13);
  let n = 0;
  while (P.dejPohlednici()) n++;
  T('bez moskevského kraje jich je 42 a nic nespadne', n === 42 && POHLEDY.filter(pohMesto).length === 42, n);
  (MESTO as any).moskva = m;
}
// ——— první večer se druhou fotkou nepřepíše ———
let tma = 0;
for (const p of POHLEDY) {
  svet('tula', 21);
  S.city = p.m;
  P.dejPohlednici(p.id);
  const Gf: any = { pass() {}, save() {}, isHome: () => true, hrajKazetu() {}, c: S.cities[S.city], city: G.city, xp: (n: number) => (xp += n) },
    den = (d: number) => (S.t = (d - 1) * 1440 + 1200);
  let xp = 0;
  den(18);
  P.zapisFotku(Gf, p.id, 'tma-' + p.id);
  const q = S.poh![p.id],
    x1 = xp;
  P.poves(Gf, p.id);
  xp = 0;
  T(p.id + ' po první fotce visí pohlednice a ona', P.vlevo(p.id) === 't' && q.p == null && x1 > 0 && P.hned(p.id, 'n') === 'tma-' + p.id);
  S.svit = { [p.m.split('#')[0]]: 1 } as any;
  // za zatemnění je venku tma: mapa ani plán druhou fotku nenabízí a kdo přesto cvakne, o ni nepřijde
  {
    const m = p.m.split('#')[0],
      c = ((S.cities as any)[m] ||= { id: m, houses: {}, own: [] });
    c.vyhl = 'tma';
    if (zatemneno(m)) {
      tma++;
      T(p.id + ' za zatemnění se znovu nefotí', !P.zdejsi(p.m).some(x => x.id === p.id) && !P.mestaPoh().some(x => x.znovu));
      P.zapisFotku(Gf, p.id, 'tma-' + p.id);
      c.vyhl = undefined;
      T(p.id + ' po odvolání jde vyfotit za světla', !q.s && P.zdejsi(p.m).some(x => x.id === p.id));
      q.t = 18;
      q.p = undefined;
      q.m = undefined;
    }
  }
  den(32);
  P.zapisFotku(Gf, p.id, 'svetlo-' + p.id);
  T(
    p.id + ' první večer zůstal vedle nového',
    P.hned(p.id, 'p') === 'tma-' + p.id && P.hned(p.id, 'n') === 'svetlo-' + p.id && q.p === 18 && q.t === 32 && P.vlevo(p.id) === 'p',
    q
  );
  T(p.id + ' odměna a místo na zdi podruhé nejsou', xp === 0 && P.naZdi().length === 1 && P.dvojice().length === 1, xp);
  delete q.m;
  T(p.id + ' jde vrátit starou pohlednici', P.vlevo(p.id) === 't');
  T(p.id + ' potřetí se nefotí', !P.zdejsi(p.m).some(x => x.id === p.id) && !P.mestaPoh().length);
}
{
  // kdo přišel až po obnově, má hotovo hned
  svet('tula', 22);
  S.city = 'perm';
  S.svit = { perm: 1 } as any;
  P.dejPohlednici('ural1');
  P.zapisFotku({ pass() {}, save() {}, xp() {} } as any, 'ural1', 'x');
  T('fotka až za světla nic neschovává', S.poh!.ural1.p == null && P.vlevo('ural1') === 't' && !P.zdejsi('perm').length);
}
T('za zatemnění se zkoušelo dost pohlednic', tma > 30, tma);
T('věci zůstaly', Object.keys(POHLED).length === 49 && !!has);
if (bad) {
  console.error(`pohlednice: ${bad} chyb, ${ok} v pořádku`);
  process.exit(1);
}
console.log(`pohlednice v pořádku: ${ok} kontrol, ${zmereno} míst, za domy schovaných ${schovane}`);
