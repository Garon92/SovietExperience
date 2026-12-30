// Postavy: soused z každého kraje, období i stupně domova se dá postavit a hýbat, každá činnost i každá nesená věc drží pohromadě,
// děti jsou malé a barevné, staří shrbení. Lidé z jednoho domova nesmějí vypadat jako kopie.
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { S, setS, newSave, City } from '../../src/core/state';
import { soused } from '../../src/game/sousede';
import { hudbaKraje } from '../../src/game/cinnost';
import { makeActor, sedne, Anim, Look } from '../../src/render/actors';
import { KONANI, NESE, Nese } from '../../src/render/konani';
import { DO_PASU, LIDI, LW, tvarKraje, tvarLidi, tvarPas } from '../../src/render/portret/lide';
import { sloz } from '../../src/render/portret/slozit';
import { podoba } from '../../src/game/podoba';
import { doPasu } from '../../src/data/postava';
import { rng } from '../../src/core/rng';
import fs from 'node:fs';

const CINNOSTI = Object.keys(KONANI) as Anim[],
  NOSI = Object.keys(NESE) as Nese[],
  chyby: string[] = [],
  zle = (t: string) => void (chyby.length < 40 && chyby.push(t)),
  t0 = Date.now();
const mesto = (kraj: string, lidi: number): City =>
  ({ id: 'moskva', seed: 77, kraj, lidi, crew: [], houses: {}, base: { b: 0, sec: 0, floor: 1, flat: 1 }, own: [], danger: 2 }) as any;
setS({ cities: {}, city: 'moskva', seed: 7, zna: [], stats: {} } as any);
setS(
  newSave(
    { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'stred', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
    7,
    'moskva',
    mesto('stred', 0)
  )
);
/** Postaví člověka, nechá ho chvíli dělat `a` a vrátí jeho obrys; bod mimo dosah nebo NaN je chyba. */
function zkus(l: Look, a: Anim, co: string) {
  let n = 0;
  try {
    const A = makeActor(l);
    A.play(a);
    for (let i = 0; i < 24; i++) A.update(0.13);
    A.root.updateMatrixWorld(true);
    A.root.traverse((o: any) => {
      const e = o.matrixWorld.elements;
      n++;
      for (let i = 0; i < 16; i++) if (!Number.isFinite(e[i])) return zle(`${co}: ${o.name || o.type} nemá polohu`);
      // hozená koule letí pár metrů před dítě
      if (Math.abs(e[12]) > 4 || Math.abs(e[13]) > 4 || Math.abs(e[14]) > (a === 'kouluje' ? 8.5 : 4))
        zle(`${co}: ${o.name || o.type} je ${e[12].toFixed(1)}, ${e[13].toFixed(1)}, ${e[14].toFixed(1)}`);
    });
    if (!(A.height > 0.7 && A.height < 3.4)) zle(`${co}: výška ${A.height}`);
    A.dispose();
  } catch (e: any) {
    zle(
      `${co}: ${String(e?.stack || e)
        .split('\n')
        .slice(0, 3)
        .join(' ')}`
    );
  }
  return n;
}
let lidi = 0;
const rysy = (l: Look) => [l.body, l.head, l.female, l.vek, l.nese, l.face, l.strih, l.vous, l.col?.body, l.col?.head].join('/');
for (const k of KRAJE)
  for (const obd of [0, 2])
    for (const pocet of [1, 12, 300]) {
      S.t = (obd * 7 + 2) * 1440 + 720;
      const c = mesto(k.id, pocet),
        L = Array.from({ length: 24 }, (_, i) => soused(c, 'z' + k.id + i, i > 17));
      const ruzne = new Set(L.map(rysy)).size;
      if (ruzne < 19) zle(`${k.id} období ${obd}, lidí ${pocet}: z 24 sousedů je jen ${ruzne} různých`);
      L.forEach((l, i) => {
        lidi++;
        if (i > 17 && !(l.vek === 'dite' && l.tall! < 0.8)) zle(`${k.id}: dítě není dítě`);
        if (obd === 2 && l.nese === 'sane') zle(`${k.id}: v létě se sáňkami`);
        if (i % 6 === 0) zkus(l, i % 12 ? 'walk' : 'idle', `${k.id} ${rysy(l)}`);
      });
      if (JSON.stringify(soused(c, 'x', false)) !== JSON.stringify(soused(c, 'x', false))) zle(`${k.id}: tentýž člověk vypadá pokaždé jinak`);
    }
const zaklad = (i: number): Look => soused(mesto('ural', 40), 'c' + i, false);
CINNOSTI.forEach((a, i) => {
  for (const [vek, tall] of [
    [undefined, 1],
    ['dite', 0.65],
    ['stary', 0.96]
  ] as const) {
    const n = zkus(
      { ...zaklad(i), nese: undefined, vek, tall, hudba: hudbaKraje('ural', i / CINNOSTI.length), pod: sedne(a) ? 'spalek' : undefined },
      a,
      `${a} ${vek || ''}`
    );
    if (n < 5) zle(`${a}: postava skoro nic nemá`);
  }
});
for (const n of NOSI) for (const a of ['idle', 'walk', 'run', 'mava'] as Anim[]) zkus({ ...zaklad(3), nese: n }, a, `${n} ${a}`);
for (const k of KRAJE) for (const q of [0, 0.5, 0.99]) if (!hudbaKraje(k.id, q)) zle(`${k.id}: nemá na co hrát`);
// tváře: každé číslo se dá složit, zápis pro malbu je celý, sudé jsou muži, a na ulici má člověk na hlavě totéž co na fotce
const tvare = new Set<string>();
for (let i = 0; i < LIDI; i++) {
  const t = tvarLidi(i),
    c = sloz(t),
    zapis = c.map + c.mat + (c.defs || '');
  for (const [a, b] of ['()', '{}', '[]']) if (zapis.split(a).length !== zapis.split(b).length) zle(`tvář ${i}: neuzavřená závorka ${a}`);
  if (/undefined|NaN|\[object/.test(zapis)) zle(`tvář ${i}: v zápisu chybí kus`);
  for (const [k, v] of Object.entries({ ...c.face, ...c.uni })) if ([v].flat().some(x => !Number.isFinite(x))) zle(`tvář ${i}: ${k} není číslo`);
  if (!!t.zena !== (i % 2 === 1)) zle(`tvář ${i}: nesedí muž a žena`);
  if (t.zena && t.vousy) zle(`tvář ${i}: žena s vousy`);
  if (!!t.navic?.length && t.navic.some(n => n !== 'sala') && t.bryle && t.navic.includes('nacele')) zle(`tvář ${i}: dvoje brýle`);
  const p = tvarPas(i);
  if (i < DO_PASU && (doPasu(p).odev === undefined || 'navic' in p)) zle(`tvář ${i}: nejde do pasu`);
  tvare.add(JSON.stringify([t.cepice, t.odev, t.vousy, t.vlasy, t.navic, t.barvy, t.miry]));
  const l = podoba('l' + i, 3);
  makeActor(l);
}
if (tvare.size < LIDI) zle(`jen ${tvare.size} různých tváří z ${LIDI}`);
for (const k of KRAJE) {
  const r = rng(5),
    L = Array.from({ length: 400 }, () => tvarKraje(k.id, r));
  if (L.some(i => i < 0 || i >= LIDI || i % 1)) zle(`${k.id}: tvář mimo atlas`);
  if (new Set(L).size < 60) zle(`${k.id}: jen ${new Set(L).size} různých tváří`);
}
// atlas s tvářemi musí mít přesně tolik políček, kolik je tváří (šířka a výška jsou v hlavičce WebP)
const atlas = fs.readFileSync('assets/lide.webp'),
  vp = atlas.indexOf('VP8 '),
  [aw, ah] = [atlas.readUInt16LE(vp + 14) & 0x3fff, atlas.readUInt16LE(vp + 16) & 0x3fff];
if (aw !== LW * 192 || ah !== Math.ceil(LIDI / LW) * 240) zle(`atlas tváří má ${aw}×${ah}, tváří je ${LIDI}`);
if (chyby.length) {
  console.log(chyby.join('\n'));
  console.error(`postavy: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(
  `postavy v pořádku: ${lidi} sousedů z ${KRAJE.length} krajů, ${CINNOSTI.length} činností, ${NOSI.length} nesených věcí, ${LIDI} tváří, ${Date.now() - t0} ms`
);
