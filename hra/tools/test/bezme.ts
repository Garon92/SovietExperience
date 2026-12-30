// Domov bez hráče: napřed se sklidí, potom se jí, a po návratu se nic nepřičte podruhé.
import { setS, S, newSave } from '../../src/core/state';
import { dozen } from '../../src/game/cestuj';
import { Game } from '../../src/game/game';
import { POV } from '../../src/data/postava';
import { postav } from '../../src/game/svet';
import { denDomova } from '../../src/game/domov';
import { cenaOpravy, stropy, opravVchod, prepocti, dniJidla, prace } from '../../src/game/obyvatele';
import { vynosDomu, zapisDruhy, VYNOS } from '../../src/game/vynosy';

let zle = 0;
const ok = (o: string, b: boolean, t = '') => {
  if (!b) zle++;
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const kolik = (L: any[], i: string) => L.reduce((a, s) => a + (s.i === i ? s.n : 0), 0);
function mesto(lidi: number, chleba: number, gastro: boolean) {
  setS(null as any);
  const seed = 171995,
    c: any = { id: 'vorkuta', seed, danger: 1, biome: 'sever', gen: 2, kraj: 'sever', vel: 2, base: { b: -1, sec: 0, floor: 0, flat: 1 } };
  for (const q of ['own', 'crew', 'trail', 'tips', 'news']) c[q] = [];
  for (const q of ['houses', 'doors', 'boxes', 'dead', 'stations', 'puts', 'met']) c[q] = {};
  const city = postav(c, true);
  c.base = city.home;
  newSave(
    {
      cls: 'hornik',
      name: 'Z',
      zena: false,
      tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
      rod: 'sever',
      str: [],
      a: { ...(POV as any).hornik.a }
    } as any,
    seed,
    c.id,
    c
  );
  const { b, sec, floor, flat } = c.base,
    key = [b, sec].join('/');
  c.own = [[b, sec, floor, flat].join('/')];
  c.houses = { [key]: { klid: 90, mine: true } };
  const G: any = {
    c,
    city,
    occZaklad: Game.prototype.occZaklad,
    power: () => 1,
    spraviSam: () => 0,
    catchUp: () => 0,
    can: () => true,
    pay() {},
    xp() {},
    lit() {},
    house: () => c.houses[key]
  };
  for (const op of ['el', 'top'] as const)
    for (const [i, n] of cenaOpravy(c, op, city.blds[b].top?.[sec] ?? city.blds[b].floors)) S.store.push({ i, n } as any);
  for (const op of ['el', 'top']) if (!opravVchod(G, b, sec, op as any)) throw new Error('Nevyšla oprava ' + op);
  c.stations = { palanda: 3, vysilacka: 1, truhlik: 3 };
  if (gastro) {
    const i = city.blds.findIndex((x: any) => x.kind === 'gastronom');
    if (i >= 0) c.houses[i + '/0'] = { klid: 90, mine: true };
  }
  prepocti(G);
  c.lidi = lidi;
  S.store = [
    { i: 'uhli', n: 100 },
    { i: 'chleb', n: chleba }
  ];
  return { c, G };
}
/** Odejde, přežije dny jinde a vrátí se. */
function pryc(c: any, G: any, dni: number, zapsat = true) {
  if (zapsat) zapisDruhy(G);
  c.left = S.t;
  c.sklad = S.store;
  const jinde: any[] = [{ i: 'nuz', n: 1 }];
  S.store = jinde;
  S.city = 'test';
  S.cities.test = { ...c, id: 'test', crew: [], houses: {}, stations: {}, base: { b: -1, sec: 0, floor: 0, flat: 1 }, sklad: undefined };
  const zp: string[] = [];
  let hlad = 0;
  for (let j = 0; j < dni; j++) {
    S.t += 1440;
    denDomova({ ...G, c: S.cities.test }, zp);
    hlad = Math.max(hlad, c.zle?.jidlo || 0);
  }
  ok(`${dni} dní: sklad v jiném městě zůstal netknutý`, S.store === jinde && jinde.length === 1 && jinde[0].n === 1);
  ok(`${dni} dní: hráč je pořád tam, kde byl`, S.city === 'test');
  S.city = c.id;
  S.store = c.sklad;
  delete c.sklad;
  const pred = kolik(S.store, 'brambory'),
    N = dozen(G);
  return { zp, N, hlad, pred, po: kolik(S.store, 'brambory') };
}
// stejná čísla jako doma: čtyři dny s truhlíkem, který pár lidí uživí
for (const dni of [1, 4, 20]) {
  const A = mesto(4, 14, true);
  for (let j = 0; j < dni; j++) {
    S.t += 1440;
    const get = (i: string, n = 1) => {
      const s = S.store.find(q => q.i === i);
      s ? (s.n += n) : S.store.push({ i, n } as any);
    };
    get('brambory', 4);
    vynosDomu(A.G, A.c, get, [], Math.floor(S.t / 1440));
    denDomova(A.G, [], get);
  }
  const doma = { lidi: A.c.lidi, jidlo: S.store.reduce((a, s) => a + (['brambory', 'chleb', 'tusonka'].includes(s.i) ? s.n : 0), 0) };
  const B = mesto(4, 14, true),
    r = pryc(B.c, B.G, dni),
    jidlo = S.store.reduce((a, s) => a + (['brambory', 'chleb', 'tusonka'].includes(s.i) ? s.n : 0), 0);
  ok(`${dni} dní: bez hráče nikdo nehladoví víc než s ním`, r.hlad === 0 || B.c.lidi >= A.c.lidi, `hlad ${r.hlad}, lidí ${A.c.lidi} / ${B.c.lidi}`);
  ok(`${dni} dní: jídla zbylo stejně`, Math.abs(jidlo - doma.jidlo) <= Math.max(4, dni), `doma ${doma.jidlo}, bez něj ${jidlo}`);
  ok(`${dni} dní: při návratu se nesklízí podruhé`, r.po === r.pred, `${r.pred} → ${r.po}`);
  ok(
    `${dni} dní: hráč se dozví, co přibylo`,
    r.N.some(x => /Doma přibylo/.test(x)),
    r.N.join(' | ')
  );
  ok(`${dni} dní: uklizeno`, B.c.bez === undefined);
}
{
  // starší uložená hra: druhy budov se nezapsaly, dopočítá se při návratu jako dřív
  const { c, G } = mesto(4, 40, true),
    r = pryc(c, G, 3, false);
  ok('starší hra: sklizeň se dopočítá při návratu', r.po > r.pred && r.po - r.pred <= 12, `${r.pred} → ${r.po}`);
}
{
  // hlídané rozdělení práce: součet je vždycky šest lidí z deseti
  const { c } = mesto(4, 40, false);
  for (const n of [1, 2, 3, 4, 5, 7, 10, 33])
    for (const h of [undefined, 'stroje', 'hlidka', 'zahrady']) {
      c.lidi = n;
      c.hlavne = h;
      const s = Object.values(prace(c)).reduce((a: number, b: any) => a + b, 0) as number;
      if (Math.abs(s - Math.floor(n * 0.6)) > 0.01) ok(`práce: ${n} lidí, ${h}`, false, String(s));
    }
  ok('práce: součet sedí a pořadí lidí nerozhoduje', true);
  c.lidi = 20;
  S.store = [{ i: 'chleb', n: 6 } as any];
  ok('odhad jídla počítá s porcemi, které sousedé nechají hráči', dniJidla(c, 0) === 0, String(dniJidla(c, 0)));
  S.store = [{ i: 'chleb', n: 200 } as any];
  ok('odhad jídla: velká zásoba', dniJidla(c, 1) > 5, String(dniJidla(c, 1)));
}
{
  // kabáty dávají teplo po zlomcích, ale stěhují se celí lidé
  const { c } = mesto(4, 18, false);
  let zl = '';
  for (let kab = 0; kab <= 6; kab++)
    for (const u of [4, 7, 10, 13, 22]) {
      (c as any).kab = kab;
      S.store = [{ i: 'uhli', n: u } as any, { i: 'chleb', n: 100 } as any];
      for (const x of stropy(c)) if (x.n !== Infinity && x.n % 1) zl = `${x.k} ${x.n}`;
    }
  ok('domov unese vždycky celé lidi', !zl, zl);
}
void VYNOS;
console.log(zle ? `Chyb: ${zle}` : 'Domov se o sebe postará');
if (zle) process.exitCode = 1;
