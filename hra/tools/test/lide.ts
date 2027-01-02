// Lidé doma: přicházejí, jedí, topí a odcházejí jen tehdy, když se to pár dní říká předem. Kdo z domova nikdy neodejde,
// tomu nikdo neuteče. K tomu osady, stěhování domova, stavba domů po dnech a uložení hry.
import '../../src/game/mesto';
import { S, setS, newSave, srovnej, dayN, mk, add, has, City } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { denDomova } from '../../src/game/domov';
import {
  denStavby,
  dniStavby,
  STAVENI,
  zacniStavbu,
  zalozCtvrt,
  rozestavene,
  bytuStavby,
  semeno,
  patraTed,
  ukolyDomova
} from '../../src/game/pristav';
import { SAMI, kolikMuze, sami, mista, oken, prace, prijdeZitra, stropy, trpi, domuLide, brzda } from '../../src/game/obyvatele';
import { domov, jeDomov, jeOsada, maDomov, domovMesto } from '../../src/game/svet';
import { denOsad, noveMisto, osady, staneSeDomovem } from '../../src/game/osady';
import { mocS, novyProblem } from '../../src/game/moc';
const zapis = process.env.VYPIS === '1',
  chyby: string[] = [];
const zle = (t: string) => void (chyby.length < 40 && chyby.push(t));
const mesto = (id: string): City =>
  ({
    id,
    seed: 77,
    danger: 2,
    biome: 'tajga',
    kraj: MESTO[id].kraj,
    vel: 2,
    base: { b: 0, sec: 0, floor: 1, flat: 1 },
    own: ['0/0/1/1'],
    houses: {},
    doors: {},
    boxes: {},
    dead: {},
    seen: '',
    stations: { kamna: 1 },
    puts: {},
    crew: [],
    day: 1,
    trail: [],
    tips: [],
    news: [],
    raid: 0,
    met: {}
  }) as any;
const G: any = {
  spraviSam: () => 0,
  lit() {},
  xp() {},
  save() {},
  can: (c: [string, number][]) => c.every(([i, n]) => has(S.store, i) >= n),
  pay(c: [string, number][]) {
    for (const [i, n] of c) {
      let z = n;
      for (const s of S.store.filter(s => s.i === i)) {
        const q = Math.min(z, s.n);
        s.n -= q;
        z -= q;
      }
      S.store = S.store.filter(s => s.n > 0);
    }
  }
};
function hra(id: string, dif = 1) {
  setS({ cities: {}, city: id, seed: 77, zna: [], stats: {}, moc: undefined } as any);
  const p: any = {
    name: 'Test',
    cls: 'hornik',
    zena: false,
    tvar: {},
    rod: MESTO[id].kraj,
    str: [],
    a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 }
  };
  setS(newSave(p, 77, id, mesto(id)));
  S.dif = dif as any;
  S.t = 600;
  G.c = S.cities[id];
  G.city = { blds: [{ id: 0 }], entries: [], w: 200, h: 150, voda: [], roads: [], ctvrti: [] };
}
/** Opravený vchod s tolika byty. */
const vchod = (c: City, k: string, byt: number) =>
  (c.houses[k] = { klid: 100, rules: [], known: true, mine: true, left: 0, el: 1, top: 1, byt } as any);
const den = (N: string[] = []) => {
  S.t += 1440;
  denStavby(N);
  denDomova(G, N, (i, n = 1) => add(S.store, mk(i, n)));
  denOsad(N);
  return N;
};
const zasob = (i: string, n: number) => has(S.store, i) < n && add(S.store, mk(i, n - has(S.store, i)));
// ——— kdo neodjede ———
for (const dif of [0, 1, 2]) {
  hra('vorkuta', dif);
  const c = S.cities.vorkuta;
  let odeslo = 0,
    max = 0;
  const R: number[] = [];
  for (let d = 1; d <= 90; d++) {
    if (d === 5) {
      vchod(c, '0/0', 14);
      domuLide(3);
    }
    const n = c.lidi || 0;
    den();
    if ((c.lidi || 0) < n) odeslo += n - c.lidi!;
    max = Math.max(max, c.lidi || 0);
    if (d % 15 === 0) R.push(c.lidi || 0);
    if ((c.lidi || 0) < 0 || !Number.isFinite(c.lidi || 0)) zle(`doma, obtížnost ${dif}: počet lidí je ${c.lidi}`);
  }
  if (odeslo) zle(`kdo z domova neodjede, od toho odešlo ${odeslo} lidí (obtížnost ${dif})`);
  if (max < 5) zle(`kdo z domova neodjede, zůstane sám (${max} lidí, obtížnost ${dif})`);
  if (max > 48) zle(`kdo z domova neodjede, má za 90 dní ${max} lidí: na cestách pak nezáleží`);
  if (zapis) console.log(`doma bez cest, obtížnost ${dif}: ${R.join(' ')}`);
}
// ——— dostatek a nouze ———
{
  hra('tula');
  const c = S.cities.tula;
  for (let i = 0; i < 6; i++) vchod(c, i + '/0', 20);
  c.stations = { kamna: 1, zbrojnice: 2, vysilacka: 2, palanda: 2 } as any;
  domuLide(3);
  const R: number[] = [];
  for (let d = 1; d <= 60; d++) {
    zasob('chleb', 900);
    zasob('uhli', 400);
    const n = c.lidi || 0,
      ceka = prijdeZitra(c);
    den();
    if ((c.lidi || 0) < n) zle(`při plném skladu odešlo ${n - c.lidi!} lidí`);
    if (c.lidi! > mista(c)) zle(`doma žije víc lidí (${c.lidi}), než je bytů (${mista(c)})`);
    if (ceka && c.lidi === n) zle('měli přijít lidé a nepřišel nikdo');
    if (d % 10 === 0) R.push(c.lidi!);
  }
  const plno = c.lidi!;
  if (plno < 120) zle(`s plným skladem je za 60 dní doma jen ${plno} lidí (drží to: ${brzda(c).k})`);
  // najednou dojde všechno
  S.store = [];
  let slova = 0,
    prvni = -1,
    n = c.lidi!;
  for (let d = 1; d <= 60; d++) {
    const N = den();
    S.store = [];
    if (prvni < 0 && c.lidi! < n) prvni = d;
    if (prvni < 0 && N.some(x => /Vydrží ještě/.test(x))) slova++;
    n = Math.min(n, c.lidi!);
    if (c.lidi! < SAMI || c.lidi! < Math.min(n, sami(c))) zle(`v nouzi zbylo jen ${c.lidi} lidí, i když se jich ${sami(c)} o sebe postará samo`);
  }
  if (prvni < 0) zle('bez jídla a uhlí nikdo neodešel');
  if (slova < trpi()) zle(`lidé odešli po ${prvni} dnech a varovalo se jen ${slova}×`);
  const dno = c.lidi!;
  for (let d = 0; d < 25; d++) {
    zasob('chleb', 900);
    zasob('uhli', 400);
    den();
  }
  if (c.lidi! <= dno) zle('když je zase co jíst, nikdo se nevrátil');
  if (zapis) console.log(`dostatek: ${R.join(' ')} | nouze: odchod po ${prvni} dnech, zbylo ${dno} | zpátky ${c.lidi}`);
  const P = prace(c);
  if (Object.values(P).some(x => x < 0)) zle('na práci zbylo záporně lidí');
}
// ——— velké město ———
{
  hra('kljuci');
  const c = S.cities.kljuci;
  c.vel = 1;
  c.stations = { kamna: 1, zbrojnice: 3, vysilacka: 3, palanda: 3, kotelna: 1 } as any;
  c.druhy = ['kotelna', 'skola', 'kino', 'gastronom', 'trznice', 'poliklinika'];
  c.pristav = ['kotelna', 'skola', 'kino', 'gastronom', 'trznice', 'poliklinika'].map((k, i) => ({
    k,
    x: 0,
    z: 0,
    d: 0,
    n: 1,
    p: 1,
    od: 0,
    do: 0,
    b: 900 + i,
    ok: 1
  })) as any;
  S.lvl = 30;
  c.yard = { m: Array.from({ length: 14 }, (_, i) => ({ k: i < 10 ? 'kulomet' : 'delo', hp: 50, x: 0, z: 0, r: 0 })), b: [] } as any;
  S.hl = {
    L: [],
    h: Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['x' + i, 1])),
    dal: [],
    pre: ['a', 'b', 'c', 'd', 'e', 'f'],
    dary: [],
    dosah: 0,
    mal: []
  } as any;
  domuLide(0);
  vchod(c, '0/0', 30);
  domuLide(3);
  let dnu = 0;
  for (; dnu < 400 && (c.lidi || 0) < 1480; dnu++) {
    if (dnu % 5 === 0) vchod(c, dnu / 5 + 1 + '/0', 18);
    c.cis = { ...(c.cis || {}), strach: 10 } as any;
    zasob('chleb', 9000);
    zasob('uhli', 3000);
    den();
  }
  if (oken(c) < 480)
    zle(
      `ani za ${dnu} dní z vesnice nevyrostlo město: ${c.lidi} lidí, drží to ${brzda(c).k} (${stropy(c)
        .map(x => x.k + ' ' + x.n)
        .join(', ')})`
    );
  if (zapis) console.log(`z vesnice město: ${c.lidi} lidí a ${oken(c)} oken za ${dnu} dní, potom drží ${brzda(c).k}`);
}
// ——— domov a osady ———
{
  hra('vorkuta');
  const a = S.cities.vorkuta;
  noveMisto(a);
  if (domov() !== 'vorkuta' || !jeDomov(a) || jeOsada(a)) zle('první byt není domov');
  a.crew.push({ id: 'x', name: 'Test Testov', mood: 50 } as any);
  a.lidi = 9;
  const b = mesto('uchta' in MESTO ? 'uchta' : 'saratov');
  S.cities[b.id] = b;
  noveMisto(b);
  if (!jeOsada(b) || jeOsada(a) || !osady().includes(b.id) || osady().includes(a.id)) zle('druhý byt má být osada a první zůstat domovem');
  S.city = b.id;
  if (domovMesto() !== a.id) zle('z osady nevede cesta domů, ale k nejbližšímu bytu');
  staneSeDomovem(b);
  if (!jeDomov(b) || !jeOsada(a) || osady().includes(b.id) || !osady().includes(a.id)) zle('po přestěhování neplatí, že je domov jen jeden');
  if (b.crew.length || a.crew.length !== 1) zle('kdo se jménem zůstal doma, má tam zůstat i po změně domova');
  if (a.lidi !== 9) zle('lidé, kteří žili ve starém domově, se ztratili');
  if (Object.values(S.cities).filter(c => jeDomov(c)).length !== 1) zle('domovů je víc než jeden');
  staneSeDomovem(a);
  if (!jeDomov(a) || !jeOsada(b)) zle('zpátky se přestěhovat nejde');
  // uložená hra bez hlavního domova si ho najde sama
  S.dom = undefined as any;
  if (!maDomov(S.cities[domov()])) zle('hra bez zapsaného domova si ho nenajde');
}
// ——— osada žije sama ———
{
  hra('vorkuta');
  noveMisto(S.cities.vorkuta);
  const b = mesto('saratov'),
    N: string[] = [];
  b.houses['0/0'] = { klid: 50, rules: [], byt: 18 } as any;
  S.cities[b.id] = b;
  noveMisto(b);
  if (b.lidi) zle('osada má lidi dřív, než si v ní správce spravil dům');
  for (let i = 0; i < 40; i++) {
    S.t += 1440;
    denOsad(N);
  }
  if (!b.houses['0/0'].el || !b.houses['0/0'].top) zle('správce si za čtyřicet dní neopravil vchod');
  if (!b.lidi || b.lidi > 12) zle(`v osadě žije ${b.lidi} lidí, má jich být pár`);
  if (N.length > 40 / 7 + 1) zle(`osada se za čtyřicet dní ozvala ${N.length}×`);
}
// ——— trable města ———
{
  hra('vorkuta');
  noveMisto(S.cities.vorkuta);
  const b = mesto('saratov');
  S.cities[b.id] = b;
  noveMisto(b);
  let jinde = 0;
  for (let i = 0; i < 1500; i++) {
    for (const id of [domov(), b.id]) {
      mocS().prob = [];
      mocS().bylo = {};
      const p = novyProblem(id);
      if (p?.id !== 'odchod') continue;
      if (id === domov()) zle('doma prý lidé odcházejí, i když jim nic nechybí');
      else jinde++;
    }
  }
  if (!jinde) zle('odchod lidí se nehlásí ani v cizím městě');
}
// ——— stavba domu ———
{
  hra('saratov');
  const c = S.cities.saratov;
  noveMisto(c);
  vchod(c, '0/0', 20);
  domuLide(3);
  const d = STAVENI.find(d => d.id === 'p5')!,
    q = { x: 40, z: 40, d: 0 as const, w: 32, h: 11, pryc: 0 };
  if (zacniStavbu(G, d, q)) zle('dům se začal stavět bez materiálu');
  for (const [i, n] of d.cena) add(S.store, mk(i, n));
  if (!zacniStavbu(G, d, q)) zle('dům se nezačal stavět, i když je z čeho');
  if (d.cena.some(([i]) => has(S.store, i))) zle('stavba nespotřebovala, co stojí');
  for (const [i, n] of d.cena) add(S.store, mk(i, n));
  if (zacniStavbu(G, d, { ...q, x: 90 })) zle('pár lidí staví dva domy najednou');
  const p = c.pristav![0],
    m0 = mista(c);
  let bylo = -1;
  for (let i = 0; i < dniStavby(c, d.dni) + 1; i++) {
    const t = patraTed(p);
    if (t < bylo) zle('rozestavěný dům přišel o patro');
    if (!p.ok && t >= p.p) zle('dům má střechu dřív, než je hotový');
    bylo = t;
    den();
  }
  if (!p.ok || rozestavene(c).length) zle('dům se nedostavěl včas');
  const byty = bytuStavby(p.k as any, p.n, p.p, semeno(c, p)).reduce((a, x) => a + x, 0);
  if (mista(c) !== m0 + byty * 3) zle(`nový dům nepřidal byty: ${m0} → ${mista(c)}, bytů ${byty}`);
  // na některých patrech je jeden velký byt místo dvou
  if (byty < 10 || byty > 20) zle(`pětipatrák má ${byty} bytů, čekalo se 10 až 20`);
  // na měsíc pryč: postaví se jednou a nic se nezdvojí
  c.lidi = 80;
  c.ctvrte = [{ od: dayN(), do: dayN() + 3 }];
  const domu = Object.keys(c.houses).length;
  for (let i = 0; i < 30; i++) den();
  if (!c.ctvrte[0].ok) zle('nová čtvrť se neotevřela');
  if (Object.keys(c.houses).length !== domu) zle('hotový dům se zapsal podruhé');
  for (const [, g] of ukolyDomova()) if (!Number.isFinite(g.have())) zle(`úkol ${g.id} neumí spočítat, kolik je hotovo`);
  G.city.w = G.city.h = 200;
  c.ctvrte = undefined;
  c.lidi = 5;
  if (zalozCtvrt(G)) zle('nová čtvrť jde založit bez lidí');
  // ——— uložení ———
  c.pristav!.push({ ...p, x: 90, ok: undefined, od: dayN(), do: dayN() + 5, b: 40 });
  c.okoli = { '1:0': [3, 4] };
  const pred = JSON.stringify(S),
    po = srovnej(JSON.parse(pred));
  if (!po) zle('hra se nenačetla');
  else {
    const x = po.cities.saratov;
    for (const k of ['lidi', 'pristav', 'ctvrte', 'okoli', 'houses', 'zle', 'lidiMax'] as const)
      if (JSON.stringify(x[k]) !== JSON.stringify((JSON.parse(pred) as any).cities.saratov[k])) zle(`uložením se ztratilo: ${k}`);
    if (po.dom !== S.dom) zle('uložením se ztratil domov');
    setS(po);
    G.c = S.cities.saratov;
    for (let i = 0; i < 10; i++) den();
    if (rozestavene(S.cities.saratov).length) zle('po načtení se stavba nedokončila');
  }
}
// ——— stará hra ———
{
  hra('tula');
  const q = JSON.parse(JSON.stringify(S));
  delete q.osy;
  delete q.uvod;
  delete q.dom;
  delete q.moc.osady;
  q.cities.tula.houses = { '0/0': { klid: 50, rules: [], known: true, mine: true, left: 3 } };
  q.cities.tula.crew = [{ name: 'Stará Parťačka', job: 'hlida', mood: 60, lvl: 2 }];
  const s = srovnej(q);
  if (!s) zle('stará hra se nenačte');
  else {
    setS(s);
    G.c = S.cities.tula;
    try {
      for (let i = 0; i < 5; i++) den();
      kolikMuze(G.c);
      if (!Number.isFinite(oken(G.c))) zle('stará hra má nesmyslný počet oken');
    } catch (e: any) {
      zle('stará hra spadla: ' + e.message);
    }
  }
}
if (chyby.length) {
  console.log(chyby.join('\n'));
  console.error(`lide: ${chyby.length} chyb`);
  process.exit(1);
}
console.log('lidé v pořádku');
