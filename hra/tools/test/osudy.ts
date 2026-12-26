// Lidé s vlastní hlavou: minulost, nálada, svědci a osudy za zády hráče. node tools/test/spust.mjs osudy
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, dayN, sviti } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import { novyClovek, pamatuj, praceRec, nocRec, nalada, pozdrav, veta, uloz } from '../../src/game/lide';
import { denLidi, slovy, volni, vedi } from '../../src/game/osudy';
import { makeNpc } from '../../src/game/people';
import { OSUD, PSANI, VOLA, V_GANGU } from '../../src/data/osudy';
import { DRIVE, DRIVE_MLADY, DRIVE_RYS, NALADY, TA_NOC, TA_NOC_MLADY, TA_NOC_RYS, TA_NOC_STARY } from '../../src/data/minulost';
import { PRACE, RYS, PAMET } from '../../src/data/lide';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { IC } from '../../src/ui/icons.gen';
import { rng, R } from '../../src/core/rng';

let zle = 0;
const T = (co: string, ok: unknown) => {
  if (ok) return;
  zle++;
  if (zle < 40) console.log('✗', co);
};
zapomen.nove = (id, seed, danger, m) =>
  ({
    ...{ id, seed, danger, biome: 'tajga', gen: 2, kraj: m.kraj, vel: velikost(m), base: { b: 0, sec: 0, floor: 0, flat: 1 }, own: [] },
    ...{
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: 1,
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {}
    }
  }) as any;
function svet(m: string, seed: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const c = nove(m);
  c.seed = seed;
  setS(
    newSave(
      { name: 'T', cls: 'hornik', zena: false, tvar: {}, rod: MESTO[m].kraj, str: [], a: { sil: 6, mrs: 6, vyd: 6, roz: 6, vyr: 6, ste: 6 } } as any,
      seed,
      m,
      c
    )
  );
}
// ——— slova ———
const cisty = (t: string) => !/[{}[\]]|undefined|NaN/.test(t),
  VSECHNO = [
    ...DRIVE.flatMap(d => [...d.o, ...(d.m || []), ...(d.z || [])]),
    ...DRIVE_MLADY,
    ...Object.values(DRIVE_RYS).flat(),
    ...TA_NOC,
    ...TA_NOC_STARY,
    ...TA_NOC_MLADY,
    ...Object.values(TA_NOC_RYS).flat(),
    ...Object.values(NALADY).flatMap(n => n.rec),
    ...Object.values(PSANI).flat(),
    ...Object.values(VOLA).flat(),
    ...Object.values(V_GANGU).flat(),
    ...Object.values(OSUD).flatMap(o => [o.cs, ...o.rec])
  ];
for (const t of VSECHNO) {
  T('dlouhé: ' + t, t.replace(/\{[^}]*\}|\[[^\]]*\]/g, 'x').split(' ').length <= 15);
  for (const f of [false, true]) T('zbylé závorky: ' + t, cisty(veta(t.replace(/\{(co|Co|jm2?|kde)\}/g, 'x'), f, 'x')));
  // nejdřív ženský, pak mužský tvar se plete: obě půlky musí být různé, jinak je to překlep
  for (const m of t.matchAll(/[{[]([^{}[\]|]+)\|([^{}[\]|]+)[}\]]/g)) T('stejné tvary: ' + t, m[1] !== m[2] || m[1] === 'Nejlepší');
}
T('povolání a minulost', DRIVE.length === PRACE.length);
for (const k of [...Object.keys(DRIVE_RYS), ...Object.keys(TA_NOC_RYS)]) T('neznámá povaha ' + k, RYS[k]);
for (const o of [...Object.values(OSUD), ...Object.values(NALADY)]) T('ikona ' + o.ic, (IC as any)[o.ic]);
for (const k of ['videl', 'videldat', 'ubranil', 'rozsvitil', 'pan', 'zabil']) T('vzpomínka ' + k, PAMET[k]?.length);

// ——— každý má svoji minulost a drží se jí ———
svet('kazan', 5);
const r = rng(77),
  D = new Map<string, number>();
let nal = 0;
for (let i = 0; i < 600; i++) {
  const c = novyClovek('kazan/s' + i, r, 'povolzi'),
    a = veta(praceRec(c), c.f),
    b = veta(nocRec(c), c.f);
  D.set(a, (D.get(a) || 0) + 1);
  T('minulost: ' + a, cisty(a) && cisty(b));
  T('minulost se mění', a === veta(praceRec(c), c.f) && b === veta(nocRec(c), c.f));
  T('poprvé jako starý známý', !/Dlouho jsme se/.test(pozdrav(c)));
  if (nalada(c)) nal++;
}
console.log(`různých odpovědí ${D.size}, nejčastější ${Math.max(...D.values())}× ze 600; nálada ${Math.round(nal / 6)} %`);
T('málo různých minulostí', D.size > 110 && Math.max(...D.values()) < 22);
T('nálada', nal > 180 && nal < 320);

// ——— dvě stě dní bez hráče ———
const N0: Record<string, number> = {};
let zpravy = 0,
  dni = 0,
  mrtvi = 0,
  lidi = 0,
  dvakrat = 0;
for (let s = 0; s < 8; s++) {
  svet(
    ['kazan', 'omsk', 'tbilisi', 'vorkuta', 'minsk', 'irkutsk', 'riga', 'taskent'][s] in MESTO
      ? ['kazan', 'omsk', 'tbilisi', 'vorkuta', 'minsk', 'irkutsk', 'riga', 'taskent'][s]
      : 'kazan',
    40 + s
  );
  S.t = 10 * 1440;
  S.dom = S.city;
  (S.svit ||= {})['kazan'] = 3;
  S.store.push({ i: 'tusonka', n: 40 } as any, { i: 'hrebiky', n: 60 } as any);
  const q = rng(900 + s);
  for (let i = 0; i < 26; i++) {
    const c = novyClovek(S.city + '/s' + i + ':0', q, MESTO[S.city].kraj);
    c.vz = q.int(-55, 60);
    pamatuj(c, q.ch(0.5) ? 'dal' : 'obchod', false);
    lidi++;
  }
  const G: any = { ui: { toast() {} } };
  for (let d = 0; d < 200; d++) {
    S.t += 1440;
    dni++;
    const N: string[] = [];
    // hráč občas někoho potká
    if (d % 3 === 0) {
      const V = volni();
      if (V.length) pamatuj(R.pick(V), 'obchod', false);
    }
    denLidi(G, N);
    if (N.length > 1) dvakrat++;
    zpravy += N.length;
    for (const t of N) T('zpráva: ' + t, cisty(t) && !/\bNaN|  /.test(t));
    for (const c of Object.values(S.lide))
      if (c.os?.[1] === dayN()) {
        N0[c.os[0]] = (N0[c.os[0]] || 0) + 1;
        const t = slovy(OSUD[c.os[0]].cs, c);
        T('osud: ' + t, cisty(t.replace('{jm2}', c.os[3])));
        T('osud pozdrav', cisty(pozdrav(c)));
        T('město ' + c.mesto, MESTO[c.mesto]);
      }
  }
  mrtvi += Object.values(S.lide).filter(c => c.mrtvy).length;
  // na místě toho, kdo odešel, stojí někdo jiný; mrtvý se nevrátí
  for (const c of Object.values(S.lide)) {
    if (!c.id.startsWith(S.city + '/s')) continue;
    const n = makeNpc(c.id.slice(c.id.indexOf('/') + 1), 5);
    T('vrátil se: ' + c.name, !n.c!.mrtvy && n.c!.mesto === S.city);
  }
  const kaz = Object.values(S.lide).filter(c => c.mesto === 'kazan' && !c.mrtvy);
  vedi('rozsvitil', c => c.mesto === 'kazan');
  T(
    'světlo si pamatují',
    kaz.every(c => c.pam.at(-1)![0] === 'rozsvitil')
  );
}
console.log(`${dni} dní, ${lidi} lidí: zpráva jednou za ${(dni / zpravy).toFixed(1)} dne, zemřelo ${mrtvi}, dvě zprávy naráz ${dvakrat}×`);
console.log(
  Object.entries(N0)
    .sort((a, b) => b[1] - a[1])
    .map(x => x.join(' '))
    .join(', ')
);
T('zprávy chodí moc nebo málo', dni / zpravy > 2 && dni / zpravy < 7);
T('umírá jich moc', mrtvi < lidi * 0.2);
for (const k of Object.keys(OSUD)) T('nikdy se nestalo: ' + k, N0[k] || k === 'odgangu');
void [ITEMS, uloz, sviti];
console.log(zle ? `osudy: ${zle} vad` : 'osudy v pořádku');
process.exitCode = zle ? 1 : 0;
