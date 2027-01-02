// Bonusy: co slibuje karta, to se ve hře opravdu stane. Ke každému číslu se spočítá skutečný účinek před ním a po něm.
import { over, konec, nova, boj, pocet, umi } from './svet';
import { S, mk, mod, kdyby, odkud, maxHp, maxAp, maxKg, propusti, ztiseni, hojeniV, clamp } from '../../src/core/state';
import { MOD, Mod, MYRULES, PERKS, ATTR, Attr } from '../../src/data/rules';
import { stropVl } from '../../src/game/vyvoj';
import { bod, bodNadpis, bonusT, celkem, hodnota, kartaT, potom, PREHLED, UCINEK, zdroje } from '../../src/game/bonusy';
import { cenaKoupe, cenaProdeje, prirazka } from '../../src/game/obchod';
import { obranaM } from '../../src/game/obyvatele';
import { dalekKrok, slysiRanu } from '../../src/game/plizeni';
import { cenaOpravy } from '../../src/game/dilna';
import { pouzijVec } from '../../src/game/pouziti';
import { ochota } from '../../src/game/lide';
import { Game } from '../../src/game/game';
import { Fight } from '../../src/game/combat';
import { ITEMS } from '../../src/data/items';
import { domov } from '../../src/game/svet';
import { naftaV } from '../../src/game/doprava';

/** Karta zvyku bez pevných mezer: ty jsou jen kvůli zalomení. */
const karta = (p: Parameters<typeof kartaT>[0]) => kartaT(p).map(q => ({ t: q.t.replace(/\u00a0/g, ' '), z: q.z.replace(/\u00a0/g, ' ') }));
const M = Object.keys(MOD) as Mod[],
  blizko = (a: number, b: number, e = 0.011) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));

// ——— 1. slovník: každý bonus má větu, číslo i místo v přehledu ———
{
  nova();
  const V = PREHLED.flatMap(x => x[2]);
  for (const m of M) {
    over(UCINEK[m]?.t && UCINEK[m].t.length < 75, `${m}: chybí krátká věta`);
    over(V.filter(x => x === m).length === 1, `${m}: v přehledu je ${V.filter(x => x === m).length}×`);
    over(Number.isFinite(UCINEK[m].f()), `${m}: číslo ${UCINEK[m].f()}`);
    over(!/NaN|undefined/.test(potom(m, 10) + celkem(m).join() + bonusT(m, 10)), `${m}: ${potom(m, 10)}`);
  }
  over(hodnota('trade', 5) === '+5 %' && hodnota('kg', -3) === '−3 kg' && hodnota('heat', 5) === '+5°', 'znaménko nebo jednotka');
}
// ——— 2. karta slíbí proměnu a ta se po výběru stane ———
for (const p of PERKS) {
  nova();
  for (let n = 1; n <= (p.max || 1); n++) {
    const K = karta(p);
    over(K.length, `${p.id}: prázdná karta`);
    const slib = K.filter(k => k.z).map(k => k.z);
    for (const z of slib) over(z.includes('→'), `${p.id} ${n}: karta nic nezmění: ${z}`);
    S.perks[p.id] = n;
    const je = Object.keys(p.m).map(m => celkem(m as Mod)[1]);
    je.forEach((x, i) => over(slib[i].endsWith(x), `${p.id} ${n}: slíbeno „${slib[i]}“, je „${x}“`));
  }
}
// ——— 3. rozpis zdrojů dá dohromady celý bonus, i u postavy se vším možným ———
{
  nova();
  for (const p of PERKS) S.perks[p.id] = 1;
  for (const k in S.dov) (S.dov as any)[k] = 60;
  S.eq = { telo: mk('kabat'), hlava: mk('kulich'), nohy: mk('valenky'), zbran: mk('sekera') } as any;
  S.boots = true;
  S.hp = 40;
  for (const m of M) {
    const s = odkud(m).reduce((a, x) => a + x[1], 0),
      z = zdroje(m);
    over(Math.abs(s - mod(m)) < 0.4, `${m}: zdroje dají ${s}, bonus je ${mod(m)}`);
    over(z.length <= 6 && Math.abs(z.reduce((a, x) => a + x[1], 0) - s) < 0.01, `${m}: vysvětlivka ztratila část`);
    over(kdyby(m, 7, () => mod(m)) === mod(m) + 7 || Math.abs(kdyby(m, 7, () => mod(m)) - mod(m) - 7) < 1e-9, `${m}: zkouška nanečisto`);
  }
  const pred = JSON.stringify(S.a);
  for (const a of Object.keys(ATTR) as Attr[]) {
    const L = bod(a);
    over(JSON.stringify(S.a) === pred, `${a}: dívání změnilo vlastnost`);
    over(
      L.some(x => x[1].includes('→')),
      `${a}: další bod nic neudělá`
    );
  }
  // ——— slibuje se jen to, na co se dá dostat: strop je 15, dokud na něm nejsou všechny vlastnosti ———
  const V = Object.keys(ATTR) as Attr[];
  for (const ostatni of [5, 14, 15])
    for (const a of V)
      for (let v = 1; v <= 16; v++) {
        for (const q of V) S.a[q] = ostatni;
        S.a[a] = v;
        const L = bod(a),
          j = `${a} ${v}, ostatní ${ostatni}: `;
        over(S.a[a] === v, j + 'dívání změnilo vlastnost');
        const jde = S.a[a] < stropVl();
        over(bodNadpis(a).startsWith(jde ? 'S dalším' : 'Víc zatím'), j + 'nadpis lže: ' + bodNadpis(a));
        L.forEach(([n, t], i) => {
          const m = /^(?:za (\d) bod[yů] )?(.+) → (.+)$/.exec(t);
          if (!m) return over(jde || !/beze změny/.test(t), `${j}${n} ${t}`);
          // doopravdy se ten bod za bodem koupí a číslo musí vyjít stejně
          let n1 = 0;
          for (; n1 < Number(m[1] || 1) && S.a[a] < stropVl(); n1++) S.a[a]++;
          const pak = bod(a)[i][1].replace(/^za \d bod[yů] /, '');
          over(n1 === Number(m[1] || 1), `${j}${n} „${t}“ je až za stropem`);
          const ma = (s: string) => s.replace(/[^\d+−,].*$/, '').replace(/,$/, '');
          over(ma(pak) === ma(m[3]), `${j}${n} slibuje ${m[3]}, bude ${pak}`);
          S.a[a] = v;
        });
      }
  Object.assign(S.a, JSON.parse(pred));
}
// ——— 4. ceny: +5 je pět bodů, a koupit a hned prodat se nikdy nevyplatí ———
{
  nova();
  const zb = Object.keys(ITEMS).filter(i => ITEMS[i].val > 0 && i !== 'zlato'),
    c = (i: string) => [cenaKoupe(i, 1), cenaProdeje(mk(i, 1), 1)];
  over(blizko(kdyby('trade', 5, prirazka), prirazka() - 0.05, 0.0001), `přirážka ${prirazka()} → ${kdyby('trade', 5, prirazka)}`);
  let kus = 0;
  for (const t of [0, 5, 10, 20, 40, 80, 200])
    kdyby('trade', t, () => {
      for (const i of zb) {
        if (!ITEMS[i].zb && ITEMS[i].slot) continue;
        const [k, p] = c(i);
        kus++;
        over(p <= k + 0.001, `${i} při +${t}: koupíš za ${k}, prodáš za ${p}`);
      }
    });
  over(kus > 300, `zkoušeno jen ${kus} cen`);
  for (const i of ['hreb', 'obvaz', 'drat'].filter(i => ITEMS[i])) {
    const [k, p] = c(i),
      [k2, p2] = kdyby('trade', 5, () => c(i));
    over(k2 < k * 0.97 && p2 > p * 1.04, `${i}: +5 % je málo znát: nákup ${k} → ${k2}, prodej ${p} → ${p2}`);
  }
  const zbr = mk('sekera');
  over(kdyby('trade', 200, () => cenaProdeje(zbr)) <= cenaKoupe('sekera', 1) * 1.6, 'výbava jde prodat za moc');
}
// ——— 5. léky a hojení ———
{
  const leci = (h: number) => {
    const { G } = nova();
    S.hp = 20;
    S.inv = [mk('obvaz', 3)];
    if (h) S.perks.felcar = h;
    pouzijVec(G, S.inv[0]);
    return S.hp - 20;
  };
  const [a, b] = [leci(0), leci(1)];
  over(a > 0 && Math.abs(b - ITEMS.obvaz.hp! * hojeniZ(40)) < 1.01, `obvaz ${a} → ${b}`);
  over(b > a * 1.2, `Polní lazaret u obvazu není znát: ${a} → ${b}`);
}
function hojeniZ(n: number) {
  nova();
  return kdyby('heal', n, hojeniV);
}
// ——— 6. šperhák: dveře i trezor o stejné body ———
{
  const { G } = nova();
  const D = Game.prototype as any,
    d: any = { lock: 2 };
  G.lockRozpis = D.lockRozpis;
  G.trezorRozpis = D.trezorRozpis;
  const s = () => [D.lockChance.call(G, d), D.sanceTrezor.call(G)],
    [x, y] = s(),
    [x2, y2] = kdyby('lock', 20, s);
  over(x2 - x === 20 && Math.abs(y2 - y - 20) < 1, `šperhák: dveře ${x} → ${x2}, trezor ${y} → ${y2}`);
}
// ——— 7. tichý krok ———
{
  const { G } = nova();
  G.lvl = { floorAt: () => 0 };
  const z = ztiseni();
  over(z <= 1 && kdyby('quiet', 100, ztiseni) < z * 0.6, `tichý krok ${z}`);
  over(kdyby('quiet', 1000, ztiseni) > 0, 'neslyšitelný');
  void dalekKrok;
}
// ——— 8. obrana domova platí i na dálku, výbava a úroveň ne ———
{
  const { G } = nova(),
    c = S.cities[domov()];
  over(c, 'zkouška nemá domov');
  if (c) {
    const a = obranaM(c),
      b = kdyby('def', 15, () => obranaM(c));
    over(b - a >= 10 && b - a <= 16, `obrana ${a} → ${b}`);
    const k = Object.keys(c.houses)[0],
      r = MYRULES.find(r => r.m.def)!;
    c.houses[k].my = r.id as any;
    const doma = obranaM(c);
    over(doma > a, 'pravidlo domu k obraně nepřidá');
    const jinam = Object.keys(S.cities).find(i => i !== S.city);
    if (jinam) {
      S.city = jinam;
      over(Math.abs(obranaM(c) - doma) <= 1, 'pravidlo přestalo platit, když je hráč pryč');
    }
  }
  void G;
}
// ——— 9. zručnost: opravy, šrot ———
{
  const { G } = nova();
  const s = Object.assign(mk('sekera'), { o: 95 }),
    n = () => cenaOpravy(s).reduce((a, x) => a + x[1], 0);
  over(kdyby('oprava', 60, n) < n(), `oprava stojí ${n()} → ${kdyby('oprava', 60, n)}`);
  over(kdyby('oprava', 900, n) >= 1, 'oprava zadarmo');
  void G;
}
// ——— 10. přemlouvání: bod za bod ———
{
  const { G } = nova();
  const c: any = { rysy: [], vz: 0, pam: [], lvl: 1, zn: [], jm: 'X' },
    u: any = { mood: 0, c, trait: '', hot: {} };
  for (const co of ['nabor', 'tajemstvi', 'ukecat'] as const) {
    const z = (k: number) => kdyby('talk', k, () => ochota(u, co).z.find(x => /řeč/.test(x[0]))?.[1] || 0);
    over(z(12) - z(0) === 12, `${co}: +12 udělá ${z(12) - z(0)}`);
  }
  void G;
}
// ——— 11. boj: síla party, hod, lazaret po výhře ———
{
  const F: any = Fight.prototype;
  nova();
  over(blizko(kdyby('chem', 50, () => F.silaHodu.call({}, true)) - F.silaHodu.call({}, true), 0.5), 'síla hodu');
  over(blizko(kdyby('nafta', -15, naftaV), naftaV() - 0.15), 'spotřeba');
  over(
    kdyby('hp', 10, maxHp) === maxHp() + 10 && kdyby('ap', 1, maxAp) === maxAp() + 1 && kdyby('kg', 15, maxKg) === maxKg() + 15,
    'zdraví, akce, nosnost'
  );
  over(kdyby('arm', 5, () => propusti(mod('arm'))) < propusti(mod('arm')), 'ochrana');
  for (const [u, vyhra] of [
    [0, true],
    [1, true],
    [2, true],
    [1, false]
  ] as [number, boolean][]) {
    const { G, f } = boj();
    S.perks = u ? { felcar: u } : {};
    S.hp = 20;
    G.poBoji = G.poVyhre = undefined;
    G.e.reziser = null;
    try {
      f.end('', vyhra);
    } catch (e) {
      // zbytek konce boje kreslí; zdraví už je v tu chvíli spočítané
      void e;
    }
    const slib = vyhra ? maxHp() * 0.15 * u : 0;
    over(Math.abs(S.hp - 20 - slib) < 0.6, `lazaret ${u}, výhra ${vyhra}: přibylo ${S.hp - 20}, slíbeno ${slib}`);
  }
}
// ——— 12. rána do dveří přiláká jen toho, kdo ji slyší a o hráči neví ———
{
  const u = (x: number, y: any = {}) =>
      ({ side: 'zly', st: 'bloudi', x, z: 0, path: [], foe: { see: 6 }, a: { look: {} }, dist: () => 9, face() {}, goto() {}, ...y }) as any,
    zkus = (L: any[]) => {
      const { G } = nova();
      G.units = L;
      G.lvl = { los: () => true, path: () => [[0, 0]], mine: (f: any) => f() };
      G.floor = null;
      G.sees = () => false;
      return slysiRanu(G, 0, 0, 14);
    };
  over(zkus([u(5)]) === 1, 'blízký neslyší');
  over(zkus([u(30)]) === 0, 'slyší přes půl města');
  over(zkus([u(5, { st: 'mrtvy' })]) === 0, 'mrtvý slyší');
  over(zkus([u(5, { spi: 1e9 })]) === 0, 'uspaný slyší');
}
(void clamp, pocet, umi);
konec();
