// Bonusy: co slibuje karta, to se ve hře opravdu stane. Ke každému číslu se spočítá skutečný účinek před ním a po něm.
import { over, konec, nova, boj, pocet, umi } from './svet';
import { S, mk, it, mod, kdyby, odkud, maxHp, maxAp, maxKg, propusti, ztiseni, hojeniV, clamp } from '../../src/core/state';
import { MOD, Mod, MYRULES, PERKS, ATTR, Attr } from '../../src/data/rules';
import { stropVl } from '../../src/game/vyvoj';
import {
  bod,
  bodNadpis,
  bonusT,
  celkem,
  celkemL,
  cisla,
  hodnota,
  kartaT,
  potom,
  PREHLED,
  pravidloT,
  UCINEK,
  uzitecny,
  zdroje
} from '../../src/game/bonusy';
import { cenaKoupe, cenaNab, cenaProdeje, mojeZak, nabidky, prirazka, procZak, vezmiZak, zakV } from '../../src/game/obchod';
import { R } from '../../src/core/rng';
import { obranaM } from '../../src/game/obyvatele';
import { dalekKrok, slysiRanu } from '../../src/game/plizeni';
import { cenaOpravy } from '../../src/game/dilna';
import { pouzijVec } from '../../src/game/pouziti';
import { ochota } from '../../src/game/lide';
import { Game } from '../../src/game/game';
import { Fight } from '../../src/game/combat';
import { akciNaRanu } from '../../src/game/vystroj';
import { tahZbrani, zaTah } from '../../src/ui/kit';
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
          const ma = (s: string) => s.replace(/[^\d+−,].*$/, '').replace(/,$/, ''),
            // na stropu ukáže další bod jiné číslo téhož bonusu: pak se to slíbené přečte přímo
            u = (Object.keys(MOD) as Mod[]).flatMap(m => cisla(m).map(u => celkem(m, u))).find(x => x[0] === n);
          over(ma(bod(a)[i][0] === n ? pak : u?.[1] || '') === ma(m[3]), `${j}${n} slibuje ${m[3]}, bude ${pak}`);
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
// ——— 4b. obchod má smysl zlepšovat pořád: cena má dno, zakázky strop nemají a platí se to, co bylo vidět ———
{
  for (const m of ['trade', 'lock'] as Mod[]) {
    const { G } = nova('jakutsk', 88) as any;
    void G;
    S.pov['m:jakutsk'] = 100;
    // se vším, co jde nasbírat, karta pořád něco přidá
    for (const t of [0, 5, 10, 20, 30, 45]) {
      const z = kdyby(m, t, () => potom(m, 0)),
        K = PERKS.find(p => Object.keys(p.m).join() === m)!;
      S.perks = {};
      S.uc = [];
      S.dov.obc = 0;
      S.a.vyr = S.a.mrs = 3 + Math.round(t / 4);
      over(uzitecny(K) && /→/.test(potom(m, K.m[m]!)), `${K.cs} při ${m} +${t} nic nedá: ${potom(m, K.m[m]!)} (${z})`);
    }
  }
  let bylo = 0;
  for (let t = 0; t <= 200; t += 5) {
    nova();
    const z = kdyby('trade', t, zakV),
      c = kdyby('trade', t, () => [prirazka(), -zakV()]);
    over(z > bylo && z < 2, `zakázky při +${t}: ×${z}`);
    over(c[0] >= 0.02, `přirážka při +${t}: ${c[0]}`);
    bylo = z;
  }
  let vzato = 0;
  for (let h = 0; h < 12; h++) {
    const { G } = nova(['jakutsk', 'vorkuta', 'omsk', 'kazan'][h % 4], 300 + h) as any;
    S.inv = [];
    S.str = [...new Set([...S.str, 'penize'])] as any;
    S.perks.kupec = h % 3;
    for (const z of [...nabidky()]) {
      if (procZak(z, 'sklad')) continue;
      const slib = cenaNab(z),
        zaklad = z.cena;
      over(slib >= zaklad, `${z.typ}: lepší ceny zakázku zlevnily z ${zaklad} na ${slib}`);
      if (vezmiZak(G, z, 'sklad')) continue;
      vzato++;
      over(z.cena === slib, `${z.typ}: nabízeno ${slib}, domluveno ${z.cena}`);
      // domluvené platí, i když hráč mezitím svlékne kabát od trhovce
      S.perks.kupec = 0;
      over(mojeZak().find(q => q.id === z.id)?.cena === slib, 'domluvená cena se změnila');
      S.perks.kupec = h % 3;
    }
  }
  over(vzato > 15, `vzato jen ${vzato} zakázek`);
}
// ——— 4c. na nové úrovni leží na stole jen karty, které něco dají, a dokud je z čeho brát, jsou tři různé ———
{
  const offer = (uz?: string[]): string[] => (Game.prototype as any).offer.call({}, uz),
    karta1 = (id: string) => PERKS.find(p => p.id === id)!;
  let videl = 0;
  const pocty: number[] = [];
  for (let h = 0; h < 40; h++) {
    nova(h % 2 ? 'jakutsk' : 'moskva', 9000 + h);
    S.pov['m:' + S.city] = h % 3 ? 100 : 0;
    let l = 1;
    for (; l < 90; l++) {
      S.lvl = l;
      S.dov.obc = Math.min(100, l * 2);
      const V = (Object.keys(ATTR) as Attr[]).filter(a => S.a[a] < stropVl());
      S.a[R.pick(V)]++;
      const o = offer();
      if (!o.length) break;
      const zbyva = PERKS.filter(p => (S.perks[p.id] || 0) < (p.max || 1) && uzitecny(p)).length;
      over(new Set(o).size === o.length && o.length === Math.min(3, zbyva), `úroveň ${l}: ${o.join()} z ${zbyva}`);
      for (const id of o) {
        videl++;
        const p = karta1(id);
        over(p.t || karta(p).some(k => k.z.includes('→')), `úroveň ${l}: ${p.cs} nic nedá: ${karta(p).map(k => k.z)}`);
        over(!karta(p).some(k => /už /.test(k.z)), `${p.cs}: ${karta(p).map(k => k.z)}`);
      }
      // co už na stole leží, to se neprohazuje; karta bez účinku se vymění
      over(offer(o).join() === o.join(), `karty se pod rukou vyměnily: ${o} → ${offer(o)}`);
      const plna = PERKS.find(p => (S.perks[p.id] || 0) >= (p.max || 1));
      if (plna) {
        const n = offer([plna.id, ...o.slice(0, 2)]);
        over(!n.includes(plna.id) && o.slice(0, 2).every(id => n.includes(id)), `${plna.cs} je plná a zůstala na stole`);
      }
      const k = R.pick(o);
      S.perks[k] = (S.perks[k] || 0) + 1;
    }
    pocty.push(l);
  }
  over(videl > 4000, `prohlédnuto jen ${videl} karet`);
  over(Math.min(...pocty) > 55, `karty dojdou už na úrovni ${Math.min(...pocty)}`);
}
// ——— 4c2. nejdřív vlastnost, pak karta: bod z vlastnosti může kartu vyčerpat, a taková se musí vyměnit ———
{
  const G: any = Object.create(Game.prototype),
    karta1 = (id: string) => PERKS.find(p => p.id === id)!;
  let vymen = 0,
    her = 0;
  for (let h = 0; h < 60; h++) {
    nova(h % 2 ? 'vorkuta' : 'moskva', 9500 + h);
    for (let l = 2; l < 50; l += 3) {
      S.lvl = l;
      S.pts = 1;
      for (const a of Object.keys(ATTR) as Attr[]) S.a[a] = Math.min(14, R.int(3, 6 + Math.floor(l / 4)));
      for (const d of Object.keys(S.dov)) (S.dov as any)[d] = R.int(0, 100);
      S.perks = {};
      for (const p of PERKS) if (R.ch(0.4)) S.perks[p.id] = R.int(1, p.max || 1);
      const stul = G.offer(),
        pred = JSON.stringify([S.a, S.perks, stul]);
      her++;
      for (const a of (Object.keys(ATTR) as Attr[]).filter(q => S.a[q] < stropVl())) {
        const K: string[] = G.offerK(a, stul);
        over(JSON.stringify([S.a, S.perks, stul]) === pred, 'pohled na karty něco změnil');
        over(G.offerK(a, stul).join() === K.join(), `${a}: podruhé leží jiné karty`);
        S.a[a]++;
        for (const id of K) over(uzitecny(karta1(id)), `úroveň ${l}, ${ATTR[a][0]} ${S.a[a]}: ${karta1(id).cs} už nic nepřidá`);
        const zbyva = PERKS.filter(p => (S.perks[p.id] || 0) < (p.max || 1) && uzitecny(p)).length;
        over(new Set(K).size === K.length && K.length === Math.min(3, zbyva), `${a}: ${K} z ${zbyva}`);
        // co má co dát, to zůstane, a na svém místě
        stul.forEach((id: string, i: number) =>
          over(!uzitecny(karta1(id)) || K.length < 3 || K[i] === id, `${a}: ${id} se přestěhovala, ${stul} → ${K}`)
        );
        if (K.join() !== stul.join()) vymen++;
        S.a[a]--;
      }
    }
  }
  over(vymen > 0, `za ${her} postupů se karta nevyměnila ani jednou`);
  // a naschvál: každá vlastnost a každá karta tam, kde ji právě ten jeden bod vyčerpá
  nova('vorkuta', 4242);
  S.inv = [];
  const dosla = new Set<string>();
  for (const a of Object.keys(ATTR) as Attr[])
    for (let v = 1; v < 15; v++)
      for (let d = 0; d <= 100; d += 4) {
        for (const k of Object.keys(S.dov)) (S.dov as any)[k] = d;
        for (const p of PERKS)
          for (let st = 0; st < (p.max || 1); st++) {
            S.perks = { [p.id]: st };
            S.a[a] = v;
            if (!uzitecny(p)) continue;
            S.a[a] = v + 1;
            const po = uzitecny(p);
            S.a[a] = v;
            if (po) continue;
            const ostatni = PERKS.filter(q => q !== p && uzitecny(q))
                .slice(0, 2)
                .map(q => q.id),
              stul = [ostatni[0], p.id, ostatni[1]],
              K: string[] = G.offerK(a, stul);
            dosla.add(a + ' ' + p.id);
            over(!K.includes(p.id) && K.length === 3, `${ATTR[a][0]} ${v}, dovednosti ${d}: ${p.cs} ${st + 1} zůstala na stole: ${K}`);
          }
      }
  console.log('bod vyčerpá kartu:', [...dosla].join(', '));
  over(dosla.size > 0, 'bod žádnou kartu nevyčerpal');
}
// ——— 4d. přehled postavy a pravidlo domu: na stropu se ukáže to číslo, které se ještě hýbe ———
{
  nova();
  over(
    celkemL('trade').length === 2 && celkemL('kg').length === 1 && celkemL('lock').length === 1,
    `řádků v přehledu: ${celkemL('trade').length}, ${celkemL('kg').length}, ${celkemL('lock').length}`
  );
  S.pov['m:' + S.city] = 100;
  S.perks.kupec = 2;
  S.a.vyr = 15;
  const h: any = Object.values(S.cities[S.city].houses)[0];
  over(h, 'zkouška nemá dům');
  const t = pravidloT(
    h,
    MYRULES.find(r => r.id === 'nekrast')!
  );
  over(/zakázky zaplatí .+\s→\s/.test(t[0]) && /→/.test(t[1]), `pravidlo domu: ${t.join(' | ')}`);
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
  // karta ukazuje přesně to, s čím se pak počítá u dveří i u trezoru
  for (const pak of [0, 1])
    for (let k = -40; k <= 160; k += 10) {
      S.inv = pak ? [mk('paklice')] : [];
      const ma = kdyby('lock', k, () => cisla('lock').map(u => u.f())),
        je = kdyby('lock', k, () => [1, 2, 3].map(l => D.lockChance.call(G, { lock: l })).concat(D.sanceTrezor.call(G)));
      over(ma.join() === je.join(), `zámky při ${k}: karta ${ma}, hra ${je}`);
    }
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
// ——— 13. karta s akcí navíc píše rány za tah přesně tak, jak se pak v boji vejdou ———
{
  const Z = Object.keys(ITEMS).filter(i => ITEMS[i].slot === 'zbran' && ITEMS[i].dmg);
  let zmen = 0,
    obou = 0;
  for (const a of Z)
    for (const b of [undefined, ...Z.filter((_, i) => i % 4 === 0)])
      for (const v of [1, 2]) {
        nova();
        S.eq = { zbran: mk(a) } as any;
        if (b) S.eq.zbran2 = mk(b);
        S.hold = 'zbran';
        const L = [S.eq.zbran!, S.eq.zbran2].filter(Boolean) as any[],
          pred = L.map(s => zaTah(s)),
          po = kdyby('ap', v, () => L.map(s => zaTah(s))),
          r = tahZbrani(v);
        over(r.length <= 1, `${a}/${b}: víc řádků`);
        if (pred.some((x, i) => x !== po[i])) {
          zmen++;
          const z = (r[0]?.z || '').replace(/\u00a0/g, ' ');
          L.forEach((s, i) =>
            over((pred[i] !== po[i]) === z.includes(`${it(s).cs} ${pred[i]} → ${po[i]}`), `${a}/${b} +${v}: „${z}“, má být ${pred[i]} → ${po[i]}`)
          );
        } else if (r.length) {
          obou++;
          const oba = L.reduce((n, s) => n + akciNaRanu(it(s)), 0);
          over(oba > maxAp() && oba <= kdyby('ap', v, maxAp), `${a}/${b} +${v}: rána z obou se nevejde`);
        }
        over(S.hold === 'zbran' && S.eq.zbran!.i === a, `${a}: počítání přehodilo zbraň`);
      }
  over(zmen > 20 && obou > 0, `karta nic neukázala: ${zmen}, ${obou}`);
  nova();
  S.eq = {} as any;
  over(!tahZbrani(1).length && !tahZbrani(0).length, 'bez zbraně karta mluví o ranách');
}
(void clamp, pocet, umi);
konec();
