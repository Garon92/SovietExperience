// Vyvážení: každá volba postavy něco dělá, říká to číslem a žádná není jen horší kopie jiné.
import { over, konec, nova, boj, umi, pocet } from './svet';
import { S, mk, mod } from '../../src/core/state';
import { hod, pokusu, sance, stesti, zbyva } from '../../src/core/stesti';
import { ATTR, Attr, MOD, Mod, PERKS } from '../../src/data/rules';
import { POVOLANI, PRAHY, SCHOP, STRANKY, CESTY, DOVN, dvojice } from '../../src/data/postava';
import { SPOLU, SCH } from '../../src/data/postava';
import { kolikVyprav } from '../../src/game/vyprava';
import { kolikParty } from '../../src/game/parta';
import { zajmi } from '../../src/game/umeni';
import { dayN, spolu } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { UMI_ZBRAN } from '../../src/data/boj';
import { bod } from '../../src/game/bonusy';
import { dejUc, NEMOCI } from '../../src/game/ucinky';
import { ranoChemika, denUmeni } from '../../src/game/umeni';
import { najezdV } from '../../src/game/vliv';
import { porci } from '../../src/game/hrnec';
import { UCINKY } from '../../src/data/ucinky';

type M = Partial<Record<Mod, number>>;
/** U hladu a nafty je míň líp. */
const kDobru = (m: M) => Object.fromEntries(Object.entries(m).map(([k, n]) => [k, k === 'eat' || k === 'nafta' ? -n! : n!]));
/** Je první ve všem aspoň tak dobré jako druhé, a v něčem lepší? */
const prebije = (a: Record<string, number>, b: Record<string, number>) => {
  const K = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return K.every(k => (a[k] || 0) >= (b[k] || 0)) && K.some(k => (a[k] || 0) > (b[k] || 0));
};

// ——— 1. texty: krátké, celé a s účinkem ———
for (const s of SCHOP) {
  over(s.t.length <= 78 && /[.!]$/.test(s.t), `${s.id}: text má ${s.t.length} znaků`);
  for (const [m, n] of Object.entries(s.m || {})) over(MOD[m as Mod] && n, `${s.id}: bonus ${m} ${n}`);
}
for (const d of DOVN) for (const p of PRAHY) over(dvojice(d, p).length === 2, `${d} ${p}: na výběr je ${dvojice(d, p).length}`);
for (const s of STRANKY) over(s.t.length <= 56, `${s.id}: text má ${s.t.length} znaků`);
// ——— 2. nic není jen slabší kopie: dvojice, stránky, zvyky stejné ceny ———
for (const d of DOVN)
  for (const p of PRAHY) {
    const [a, b] = dvojice(d, p),
      samo = (x: typeof a) => /^(Přidá|O )/.test(x.t);
    over(!(samo(a) && prebije(kDobru(b.m || {}), kDobru(a.m || {}))), `${a.id} je jen horší ${b.id}`);
    over(!(samo(b) && prebije(kDobru(a.m || {}), kDobru(b.m || {}))), `${b.id} je jen horší ${a.id}`);
  }
for (const a of PERKS)
  for (const b of PERKS) if (a !== b && b.q <= a.q && !a.t) over(!prebije(kDobru(b.m), kDobru(a.m)), `zvyk ${a.id} je jen horší ${b.id}`);
for (const p of [...POVOLANI, ...CESTY])
  over(
    Object.values(kDobru(p.m)).some(n => n > 0),
    `${p.id}: bez výhody`
  );
// ——— 3. zbraně: dražší druh není ve všem horší než jiný ———
{
  const Z = Object.entries(ITEMS)
    // kytara je hlavně na hraní
    .filter(([, d]) => d.dmg && d.slot === 'zbran' && d.cat !== 'cennost')
    .map(([i, d]) => {
      const u: any = UMI_ZBRAN[i] || {},
        r = (d.dmg![0] + d.dmg![1]) / 2,
        // kolik ran vyjde na kolo, když má postava 6 až 10 akcí
        ran = [6, 7, 8, 9, 10].reduce((a, ap) => a + Math.floor(ap / d.ap!), 0) / 5;
      return {
        i,
        q: d.q || 0,
        nab: d.ammo || '',
        v: {
          kolo: r * ran,
          rana: r,
          hit: d.hit || 0,
          crit: d.crit || 0,
          rng: d.rng || 1,
          ticho: -(d.noise || 0),
          ...(u.fx ? { [u.fx[0]]: u.fx[1] } : {}),
          mag: d.mag || 0,
          pr: u.pr || 0,
          sir: u.siroka || 0,
          tlak: u.tlak || 0,
          nohy: u.nohy || 0
        }
      };
    });
  over(Z.length > 15, `zbraní je jen ${Z.length}`);
  for (const a of Z) for (const b of Z) if (a !== b && b.q <= a.q && a.nab === b.nab) over(!prebije(b.v, a.v), `${a.i} je ve všem horší než ${b.i}`);
}
// ——— 4. vlastnosti: každý bod je znát aspoň na dvou věcech ———
{
  nova();
  for (const a of Object.keys(ATTR) as Attr[]) {
    const L = bod(a).filter(x => x[1].includes('→'));
    over(L.length >= 2, `${a}: další bod změní jen ${L.map(x => x[0]).join()}`);
  }
}
// ——— 5. druhý pokus: ohlásí se vždycky, spotřebuje se, jen když pomůže, a za den ne víckrát, než slibuje ———
for (const [ste, kostky, ma, jiste] of [
  [3, 0, 0, 0],
  [3, 1, 1, 0],
  [6, 0, 1, 0],
  [8, 0, 2, 0],
  [8, 1, 3, 0],
  [10, 1, 3, 1]
]) {
  nova();
  S.a.ste = ste;
  S.str = kostky ? ['kostky'] : [];
  let hlas = 0;
  stesti.rekni = () => void hlas++;
  over(pokusu() === ma, `štěstí ${ste}, kostky ${kostky}: pokusů ${pokusu()}`);
  let zachr = 0,
    zle = 0;
  for (let i = 0; i < 400; i++) {
    const pred = zbyva(),
      v = hod(40);
    if (v.znovu) zachr++;
    else over(zbyva() === pred, 'neúspěšný druhý pokus se odečetl');
    if (!v.ok) zle++;
    over(!v.znovu || v.ok, 'druhý pokus bez úspěchu');
  }
  over(zachr === ma + jiste, `štěstí ${ste}, kostky ${kostky}: zachránilo ${zachr}, mělo ${ma + jiste}`);
  over(hlas === zachr, `ohlášeno ${hlas} z ${zachr}`);
  over(zle > 100, 'po vyčerpání má zase vládnout náhoda');
  S.t += 1440;
  over(zbyva() === ma, 'ráno se pokusy nevrátily');
  stesti.rekni = () => {};
}
// ——— 6. chemik: každé ráno jedna, nejvýš tři; záření ráno pryč ———
{
  const { G } = nova();
  umi('cheKoure');
  S.inv = [];
  const get = (i: string, n = 1) => void S.inv.push(mk(i, n));
  for (let d = 1; d < 9; d++) {
    ranoChemika(get, d);
    over(pocet(S.inv, 'kourovka') === Math.min(3, d), `${d}. ráno: kouřovek ${pocet(S.inv, 'kourovka')}`);
  }
  umi('cheZareni');
  S.rad = 80;
  denUmeni(G, [], get);
  over(S.rad === 0, `po ránu zbývá ${S.rad} záření`);
}
// ——— 7. karanténa: nemoci neberou odnikud, ostatní účinky ano ———
{
  nova();
  for (const n of NEMOCI) over(UCINKY[n] && dejUc(n, 60) && S.uc.some(u => u.id === n), `${n} se nechytí ani bez karantény`);
  nova();
  umi('lecNakaza');
  for (const n of NEMOCI) over(!dejUc(n, 60) && !S.uc.some(u => u.id === n), `${n} přes karanténu`);
  over(dejUc('opily', 60), 'karanténa ruší i to, co nemá');
}
// ——— 8. čísla v textech ———
{
  nova();
  const n0 = najezdV('omsk');
  umi('velMesto');
  over(Math.abs(najezdV('omsk') / n0 - 0.4) < 0.001, `nájezdy ×${najezdV('omsk') / n0}, slíbeno o 60 % míň`);
  nova();
  umi('varTri');
  over(porci(1) >= 4, `z hrnce je ${porci(1)} porcí`);
  for (const [id, m, n] of [
    ['zamDrat', 'lock', 15],
    ['mecDalka', 'def', 20],
    ['lecMesto', 'heal', 30],
    ['obcPenize', 'trade', 5]
  ] as [string, Mod, number][]) {
    nova();
    const a = mod(m);
    umi(id);
    // učení samo zvedne dovednost, a ta bonus taky dává
    over(mod(m) - a >= n, `${id}: ${m} přibylo ${mod(m) - a}`);
  }
}
// ——— 9. schopnost k cestě, která dává totéž, přidá něco navíc ———
{
  for (const [id, [c, t]] of Object.entries(SPOLU)) {
    over(SCH[id] && CESTY.some(q => q.id === c) && (SCH[id].t + ' ' + t).length <= 110, `${id}: ${t}`);
    nova();
    umi(id);
    over(!spolu(id), `${id}: sečetlo se bez cesty`);
    S.cesty = [c];
    over(spolu(id), `${id}: s cestou se nesečte`);
  }
  const vyprav = (u: string[], c: string[]) => (nova(), u.forEach(umi), (S.cesty = c), kolikVyprav());
  over([vyprav([], []), vyprav(['velVyprava'], []), vyprav([], ['nacelnik']), vyprav(['velVyprava'], ['nacelnik'])].join() === '0,1,1,2', 'výpravy');
  // každá naučená schopnost Velení něco přidá, ať už má hráč z ostatních cokoliv: žádná se neschová za jinou
  const V = ['velVyprava', 'velOddily', 'velDruhy', 'velCeta'],
    moznosti = (L: string[]) => Array.from({ length: 1 << L.length }, (_, i) => L.filter((_, j) => i & (1 << j)));
  for (const c of [[], ['nacelnik']])
    for (const u of moznosti(V))
      for (const id of V.filter(x => !u.includes(x))) {
        const kolik = (L: string[]) => (nova(), L.forEach(umi), (S.cesty = c), [kolikVyprav(), kolikParty()]),
          a = kolik(u),
          b = kolik([...u, id]);
        over(b[0] + b[1] > a[0] + a[1] && b[0] >= a[0] && b[1] >= a[1], `${id} k [${u}] ${c}: ${a} → ${b}`);
      }
  const dni = (c: string[]) => {
    const { G } = nova();
    umi('velZajatci');
    S.cesty = c;
    zajmi(G.c);
    return G.c.zaj![0] - dayN();
  };
  over(dni([]) === 5 && dni(['nacelnik']) === 8, `zajatec pracuje ${dni([])} a ${dni(['nacelnik'])} dní`);
  const uplatek = (c: string[]) => {
    const { f, postav } = boj();
    umi('obcUplatek');
    S.cesty = c;
    const u = postav('maroder', 6);
    u.foe = { ...u.foe, xp: 200 };
    // cesta sama přidá i lepší ceny: srovnává se se stejnou cestou bez schopnosti
    const s = f.cenaUplatku(u);
    S.umi = [];
    return s / f.cenaUplatku(u);
  };
  over(uplatek([]) === 1 && Math.abs(uplatek(['kupec']) - 0.67) < 0.03, `všimné ×${uplatek(['kupec'])}`);
}
// ——— 10. jistota: dvakrát za boj, nemine a je kritická ———
{
  const { f, postav } = boj();
  umi('strJiste');
  S.eq.zbran = Object.assign(mk('puska'), { z: 5 });
  const u = postav('maroder', 8);
  Object.assign(f, { my: true, busy: false, over: false, ap: 20, dark: false });
  f.terc = () => u;
  let ran = 0;
  for (let i = 0; i < 4; i++) {
    const t = f.umi().find((x: any) => x.id === 'jiste');
    if (!t?.ok) break;
    void f.udelej('jiste');
    ran++;
    over(f.chance(u) === 100, `po Jistotě je šance ${f.chance(u)}`);
    over(f.used.has('+jiste'), 'rána není chystaná');
    over(!f.umi().find((x: any) => x.id === 'jiste')?.ok, 'jde vyplýtvat druhou dřív, než první padne');
    f.used.delete('+jiste');
  }
  over(ran === 2, `Jistota šla ${ran}×`);
}
// ——— šance, kterou hráč vidí před volbou, je ta, kterou pak kostka drží ———
for (const ste of [1, 6, 8, 10])
  for (const p of [0, 2, 20, 33, 60, 97, 100])
    for (const smula of [0, 3])
      for (const dnes of [0, 1, 2]) {
        nova();
        S.a.ste = ste;
        const priprav = () => {
          S.smula = smula ? { zk: smula } : {};
          S.dnes = { d: dayN(), jiste: dnes ? 1 : 0, znovu: dnes === 2 ? 2 : 0 } as any;
        };
        priprav();
        const s = sance(p, 'zk'),
          N = 2500;
        let ok = 0;
        for (let i = 0; i < N; i++) {
          priprav();
          if (hod(p, 'zk').ok) ok++;
        }
        const vyslo = (ok / N) * 100;
        over(
          Math.abs(vyslo - s.p) < 4.5,
          `Štěstí ${ste}, základ ${p}, smůla ${smula}, dnes ${dnes}: ukazuje ${s.p} %, vychází ${vyslo.toFixed(1)} %`
        );
        over(s.p !== 100 || ok === N, `Štěstí ${ste}, základ ${p}: slíbená jistota nevyšla`);
      }
konec();
