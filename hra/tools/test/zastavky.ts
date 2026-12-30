// Zastávky na trati: stojí na svém místě i po opravě, dá se k nim dojít, oprava něco dá a Velká cesta jde dokončit. node tools/test/spust.mjs zastavky
import '../../src/game/mesto';
import { S, setS, newSave } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { ZASTAVKY, jeZast, naUseku, zastM } from '../../src/data/zastavky';
import type { Zast } from '../../src/data/zastavky';
import { kMestu, misto } from '../../src/data/mista';
import * as Z from '../../src/game/zastavky';
import { klicTrati, poKolejich, prujezdno, useky, usek } from '../../src/game/koleje';
import { kmM, planCesty } from '../../src/game/doprava';
import { svaz } from '../../src/game/obchod';
import { makeMesto } from '../../src/world/mesto2';
import type { P2 } from '../../src/world/level';

const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, c: { crew: [] } };
const mesto = (id: string, seed: number): any => ({
  ...{ id, seed, danger: 2, biome: 'tajga', kraj: MESTO[id].kraj, base: { b: 0, sec: 0, floor: 0, flat: 0 }, own: ['b0'], houses: {}, doors: {} },
  ...{ boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 20, trail: [], tips: [], news: [], raid: 0, met: {} }
});
function svet(m: string, seed: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
  setS(newSave(p, seed, m, mesto(m, seed)));
  S.t = 1440 * 20 + 600;
  S.lvl = 40;
  svaz();
}
let zle = 0;
const ok = (o: string, b: boolean, t = '') => {
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
  if (!b) zle = process.exitCode = 1;
};
const den = (n: number) => 1440 * n + 600;

// ——— kde stojí ———
{
  svet('gorkij', 5);
  // zastávku ze staré hry pozná hra i dřív, než kdo otevře mapu
  const u = useky().find(q => q[2] > 250)!,
    [a, b] = klicTrati(u[0], u[1]).split('|'),
    id = `${a}~z.${b}.0`,
    id2 = `${b}~z.${a}.0`,
    z = zastM(id) || zastM(id2);
  ok('zastávka se pozná podle jména v uložené hře', !!z && jeZast(z.id) && misto(z.id) === z);
  const V = useky().flatMap(q => naUseku(q[0], q[1]));
  ok(
    'jména míst se neopakují na jednom úseku',
    useky().every(q => new Set(naUseku(q[0], q[1]).map(z => z.cs)).size === naUseku(q[0], q[1]).length)
  );
  ok(
    'každý druh je v zemi aspoň dvacetkrát',
    ZASTAVKY.every(d => V.filter(z => z.typ === d.id).length >= 20),
    `celkem ${V.length}`
  );
  ok(
    'leží mezi svými městy',
    V.every(z => Math.abs(usek(z.a, z.id)[2] + usek(z.id, z.b)[2] - usek(z.a, z.b)[2]) < 2 && z.p > 0.07 && z.p < 0.93)
  );
  ok(
    'patří k jednomu z obou měst',
    V.every(z => [z.a, z.b].includes(kMestu(z.id)))
  );
}
// ——— jak vypadá ———
{
  const N: string[] = [];
  for (const d of ZASTAVKY)
    for (let s = 1; s < 5; s++)
      for (const kraj of ['sever', 'stred', 'asie', 'jakut']) {
        const o: any = { kraj, vel: 1, typ: d.id, obd: s % 4, neb: 2, jm: 'X' },
          a = makeMesto(s * 7919, { ...o }),
          b = makeMesto(s * 7919, { ...o, po: true }),
          c = makeMesto(s * 7919, { ...o, zatar: s % 2 ? 'pan' : 'zavej' }),
          k = (p: any) => [p.k, p.x, p.z, p.ry, p.seed].join(),
          stoji = (E: typeof a) => {
            const B = new Set(E.props.map(k));
            return a.props.every(p => p.pred || B.has(k(p)));
          },
          dojde = (E: typeof a, x: number, z: number) => {
            const D = E.lvl.dosah(...(E.start as P2));
            for (let i = -3; i <= 3; i++)
              for (let j = -3; j <= 3; j++)
                if (E.lvl.in(Math.floor(x) + i, Math.floor(z) + j) && D[E.lvl.i(Math.floor(x) + i, Math.floor(z) + j)]) return true;
            return false;
          },
          jm = d.id + s + kraj;
        if (!stoji(b)) N.push(jm + ' po opravě vypadá jinak');
        if (!stoji(c)) N.push(jm + ' se zátarasem vypadá jinak');
        if (![a, b, c].every(E => dojde(E, E.oprava![0], E.oprava![2]))) N.push(jm + ' k opravě se nedá dojít');
        if (!dojde(c, c.zatar![0], c.zatar![1])) N.push(jm + ' k zátarasu se nedá dojít');
        if (a.lamps.length >= b.lamps.length) N.push(jm + ' po opravě víc nesvítí');
        if (a.entries.length < 1) N.push(jm + ' nemá kam jít');
      }
  ok('místo po opravě stojí, jak stálo, a svítí', !N.length, N.slice(0, 5).join(' · '));
}
// ——— co oprava dá ———
{
  svet('gorkij', 9);
  const V = useky().flatMap(q => naUseku(q[0], q[1]));
  S.trate = useky().map(q => klicTrati(q[0], q[1]));
  const dej = (z: Zast) => {
      for (const [i, n] of Z.chybiZ(z)) S.inv.push({ i, n } as any);
      const r = Z.opravZ(G, z);
      return r;
    },
    prvni = (t: string) => V.find(z => z.typ === t)!;
  for (const d of ZASTAVKY) {
    const z = prvni(d.id);
    ok(d.cs + ': bez materiálu to nejde, s ním ano', Z.chybiZ(z).length > 0 && (dej(z), Z.opravenaZ(z.id)), Z.darZ(z));
  }
  ok('vagon z vraku čeká na připojení', S.vagNaz?.length === 1);
  const r0 = S.rub;
  let zbozi = 0;
  S.cities.gorkij.yard = undefined as any;
  for (let i = 0; i < 10; i++) {
    S.t += 1440;
    const p = S.store.reduce((a, s) => a + (s.n || 1), 0);
    Z.denZast([]);
    zbozi += S.store.reduce((a, s) => a + (s.n || 1), 0) - p;
  }
  ok('stanice a přejezd vydělávají, ale nezaplatí všechno', S.rub - r0 > 100 && S.rub - r0 < 1500, `${S.rub - r0} ₽ za deset dní`);
  ok('vlečka vozí zboží domů', zbozi > 10, `${zbozi} kusů za deset dní`);
}
// ——— zátarasy ———
{
  svet('gorkij', 11);
  S.trate = useky()
    .slice(0, 60)
    .map(q => klicTrati(q[0], q[1]));
  const V = S.trate.flatMap(k => naUseku(...(k.split('|') as [string, string])));
  S.zast = Object.fromEntries(V.filter(z => z.typ === 'z_domek').map(z => [z.id, 1]));
  let nej = 0,
    bylo = 0,
    hl = 0;
  const D = new Set<string>();
  for (let d = 20; d < 380; d++) {
    S.t = den(d);
    Z.denZatarasu([]);
    const L = S.zatar || [];
    nej = Math.max(nej, L.length);
    for (const q of L) {
      if (!D.has(q.k + q.od)) bylo++;
      D.add(q.k + q.od);
      const [a, b] = q.k.split('|');
      if (prujezdno(a, b)) hl = 1;
      if (naUseku(a, b).some(z => z.typ === 'z_domek' && S.zast![z.id])) hl = 2;
    }
  }
  ok('trať se občas přeruší, ale ne pořád', bylo > 4 && bylo < 60 && nej <= 4, `${bylo}× za rok, nejvýš ${nej} naráz`);
  ok('přehrazený úsek nejezdí a hlídaný nikdo nepřehradí', !hl, String(hl));
  const q = (S.zatar ||= [])[0] || (S.zatar.push({ k: S.trate[5], z: V[0].id, t: 'pan', kr: 'stred', od: 1, do: 999 }), S.zatar[0]);
  ok('zátaras jde uklidit', Z.uklidZatar(q.z) && !S.zatar!.includes(q));
}
// ——— Velká cesta ———
{
  svet('gorkij', 13);
  const c0 = Z.velka()!;
  ok(
    'cesta vede od západu k oceánu a Moskvě se vyhne',
    c0.L.length > 15 && c0.km > 7000 && !c0.L.includes('moskva') && c0.p === 0,
    `${c0.L.length} měst, ${c0.km} km`
  );
  const slavnost: string[] = [];
  let kroku = 0;
  for (; kroku < 200; kroku++) {
    const c = Z.velka()!;
    if (c.p >= 1) break;
    if (c.chybi.length) (S.trate ||= []).push(klicTrati(c.chybi[0][0], c.chybi[0][1]));
    else (S.zast ||= {})[c.mosty[0].id] = 1;
    const p = Z.pokrok();
    if (p) slavnost.push(p.cs);
  }
  for (let i = 0; i < 4; i++) {
    const p = Z.pokrok();
    if (p) slavnost.push(p.cs);
  }
  ok(
    'jde dokončit a každý milník přijde jednou',
    Z.velka()!.p >= 1 && slavnost.length === 4 && new Set(slavnost).size === 4,
    `${kroku} kroků: ${slavnost.join(', ')}`
  );
  const r = S.rub;
  S.t += 1440;
  Z.denZast([]);
  ok('expres jezdí a vydělává', !!S.expres && S.rub - r >= Z.VYDELEK_EXPRESU, `${S.rub - r} ₽`);
  const L = Z.velka()!.L;
  S.zatar = [{ k: klicTrati(L[3], L[4]), z: naUseku(L[3], L[4])[0]?.id || 'x', t: 'pan', kr: 'stred', od: 1, do: 999 }];
  const r2 = S.rub;
  S.t += 1440;
  Z.denZast([]);
  ok('na přehrazené trati expres stojí', !!Z.stojiExpres() && S.rub - r2 < Z.VYDELEK_EXPRESU);
}
// ——— jak se tam jede ———
{
  svet('gorkij', 17);
  S.trate = useky().map(q => klicTrati(q[0], q[1]));
  const a: any = { id: 'v', t: 'vlak', kde: 'gorkij', st: 95, nak: [{ i: 'ropa', n: 900 }, { i: 'uhli', n: 900 }, { i: 'tusonka', n: 90 }], up: [], vag: ['sluzba', 'spaci'] }; // prettier-ignore
  S.auta = [a];
  for (let i = 0; i < 3; i++) S.parta.push({ id: 'p' + i, name: 'P', hp: 50, sk: {} } as any);
  const V = useky().flatMap(q => naUseku(q[0], q[1])),
    N: string[] = [];
  let vyd = 0;
  for (const z of V.filter((_, i) => i % 9 === 0)) {
    a.kde = S.city = z.a;
    S.cities[z.a] ||= mesto(z.a, 3);
    const c = planCesty(G, z.id, a, z.a, false),
      d = planCesty(G, z.b, a, z.a, false);
    if (c.ne || d.ne) N.push(`${z.id}: ${c.ne || d.ne}`);
    if (c.km > d.km + 1) N.push(`${z.id}: k zastávce je dál než do města za ní`);
    if (d.cest?.rub) vyd = Math.max(vyd, d.cest.rub / d.km);
    if (Math.abs(kmM(z.a, z.id)) < 1) N.push(z.id + ': nulová vzdálenost');
    // ze zastávky zpátky a dál
    a.kde = S.city = z.id;
    S.cities[z.id] ||= { ...mesto(z.a, 3), id: z.id, base: { b: -1, sec: 0, floor: 0, flat: 0 }, own: [] };
    const e = planCesty(G, z.b, a, z.id, false);
    if (e.ne) N.push(`ze ${z.id}: ${e.ne}`);
    if (!poKolejich(z.id, z.b, true)) N.push(z.id + ': není po kolejích');
  }
  ok('na zastávku i z ní se dá dojet', !N.length, N.slice(0, 4).join(' · '));
  ok('cestující platí rozumně', vyd > 0 && vyd < 1.2, `nejvýš ${vyd.toFixed(2)} ₽/km`);
}
console.log(zle ? 'ZASTÁVKY: CHYBA' : 'ZASTÁVKY V POŘÁDKU');
