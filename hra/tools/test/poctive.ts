// Slib platí tak, jak byl dán: přání se nepřepisují, úkoly počítají každý způsob, cesta nic nesmaže a noc doma nic nezapomene.
import { auto, bez, boj, druhe, kolej, konec, nacti, nova, osoba, over, pocet, presun, text } from './svet';
import { uhliDen, denLidi } from '../../src/game/obyvatele';
import { denDoma, denDomova, dozrajeDoRana, novyCrew, snidaniDen } from '../../src/game/domov';
import { doRana, moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { priprava } from '../../src/game/vanice';
import { denZdravi, lezi, pridejZdravi, stavZdravi } from '../../src/game/parta';
import { minutCesty, odlozNaCestu, planCesty, rozjeto, zaplatCestu } from '../../src/game/doprava';
import { nastup, vystup } from '../../src/game/jizda-vlaku';
import { porucha, prepadeni } from '../../src/game/prepad';
import { naCeste, smi, ucin } from '../../src/game/rezie';
import { doCasti, casti } from '../../src/game/cestuj';
import { najemniku, novyListek } from '../../src/game/nastenka';
import { mestoMa } from '../../src/game/lide';
import { objem, volnoNa } from '../../src/game/obchod';
import { slib, slibChce, slibNe, ukolOd } from '../../src/game/ukoly';
import { hlidky, hlidkyKdo } from '../../src/game/obsazeni';
import { strelDoOkna } from '../../src/game/umim';
import { mapaKraje } from '../../src/game/drobnosti';
import { snimSam } from '../../src/game/pouziti';
import { Fight } from '../../src/game/combat';
import { bytyPatra, obytny } from '../../src/world/domy';
import { S, add, dayN, has, jeZam, kg, kusy, maxKg, mk, vahaKs, zamkni } from '../../src/core/state';

const N: string[] = [],
  /** člověk v partě s přáním */
  spratel = (G: any, p: string, pn = '', x: any = {}) => {
    const q = osoba(G, 45, { ver: 60, mood: 0, job: 'hlida', ...x });
    Object.assign(S.lide[q.id], { prani: p, pn, vz: 55, taj: undefined, rysy: ['drsny'], zn: [] });
    S.parta.push(q);
    return { q, k: S.lide[q.id] };
  };
// ═════════ 1. přání toho, kdo žije s hráčem, se nikdy nepřepíše; kde ho splnit nejde, tam jen počká ═════════
for (const p of ['najit', 'vzkaz', 'svetlo', 'klid'])
  for (const kde of ['doma', 'vlak', 'jede', 'osada']) {
    const { G, a } = kolej('vorkuta'),
      { q, k } = spratel(G, p, p === 'svetlo' ? '5' : ''),
      pop = `${p} ${kde}`;
    S.rub = 4300;
    if (kde === 'vlak' || kde === 'jede') over(nastup(G, a), `${pop}: nenastoupí`);
    if (kde === 'jede') S.vlak!.j = { kam: 'inta' } as any;
    if (kde === 'osada') presun(G, 'vorkuta~1');
    // hra si při příchodu zapíše, co kolem je: v osadě nejsou byty
    mestoMa.byty = kde !== 'osada';
    G.lock = false;
    const v = moznostiDruh(G, q).find(x => x.id === 'slib'),
      proc = slibNe(k),
      o = odpovezDruh(G, q, 'slib');
    over(k.prani === p && (k.pn || '') === (p === 'svetlo' ? '5' : ''), `${pop}: z přání je ${k.prani} ${k.pn}`);
    over(!!v && !!v.off === !!proc, `${pop}: tlačítko ${v?.off} a důvod „${proc}“`);
    over(o.ok === !proc && !!ukolOd(k.id) === !proc, `${pop}: slib ${o.ok}, úkol ${!!ukolOd(k.id)}, důvod „${proc}“`);
    // ani rovnou, mimo tlačítko
    if (proc) (slib(G, k), over(k.prani === p && !ukolOd(k.id), `${pop}: přímý slib přání přepsal na ${k.prani}`));
    over((kde === 'doma') === !proc || (kde === 'vlak' && (p === 'svetlo' || p === 'klid')), `${pop}: důvod „${proc}“`);
    if (kde === 'vlak') {
      vystup(G);
      G.lock = false;
      over(!slibNe(k) && (odpovezDruh(G, q, 'slib'), ukolOd(k.id)?.mesto === 'vorkuta'), `${pop}: po vystoupení to pořád nejde: ${slibNe(k)}`);
    }
  }
mestoMa.byty = true;
{
  const { G } = nova(),
    { k } = spratel(G, 'pomsta', '2');
  over(slibChce(k).startsWith('vyřídit 2 '), 'pomsta: ' + slibChce(k));
  k.prani = 'najit';
  over(slibChce(k).startsWith('podívat se do jednoho bytu'), 'hledání: ' + slibChce(k));
}
// ═════════ 2. úkol počítá boj, ticho i výstřel do okna, vyhnání jen lístek ═════════
for (const jak of ['boj', 'okno', 'utek']) {
  const { G, f, postav } = boj();
  // opravdové počítání místo náhradního
  delete G.killed;
  delete G.zahnan;
  const { q, k } = spratel(G, 'pomsta', '2');
  G.c.board = [{ id: 'z', k: 'zabij', i: 'lupic', n: 3, h: 0, r: [], on: true }];
  odpovezDruh(G, q, 'slib');
  const u = ukolOd(k.id)!;
  over(!!u, `${jak}: slib pomsty nevznikl`);
  if (jak === 'okno') {
    let kl = '';
    for (const b of G.city.blds.filter(obytny))
      for (let s = 0; s < b.tpl.length && !kl; s++)
        for (let p = 0; p < 4 && !kl; p++)
          for (const n of [1, 2]) if (!kl && hlidkyKdo(G, b.id, s, p, n).some(x => x[1] === 'lupic')) kl = [b.id, s, p, n].join('/');
    over(!!kl, 'žádná hlídka v okně');
    const [b, s, p, n] = kl.split('/').map(Number),
      L = hlidkyKdo(G, b, s, p, n);
    over(text(L.map(x => x[0])) === text(hlidky(G, b, s, p, n)), 'seznam hlídek se liší');
    S.eq.zbran = { i: 'sks', n: 1, z: 5 } as any;
    Object.assign(G, { sense: bez, lit: bez, svetloBytu: () => undefined });
    strelDoOkna(G, kl);
    over(!hlidkyKdo(G, b, s, p, n).some(x => x[0] === L[0][0]), 'zásah nikoho nesundal');
  } else {
    const e = postav('lupic', 4);
    if (jak === 'boj') G.killed('lupic');
    else {
      Object.assign(f, { odejde: Fight.prototype.odejde, foes: [e, postav('lupic', 6)] });
      f.odejde(e);
    }
  }
  over(G.c.board[0].h === 1, `${jak}: na lístku ${G.c.board[0].h}`);
  over((u.h || 0) === (jak === 'utek' ? 0 : 1), `${jak}: v úkolu ${u.h}`);
}
// ═════════ 3. a 6. co už je hotové, to platí i na lístku vzatém potom; nájemníci jen tam, kde žijí ═════════
for (const drive of [true, false]) {
  const { G } = nova(),
    j: any = { id: 'b', k: 'byt', i: 'album', n: 1, h: 0, r: [], key: '3/0/1/1', on: false };
  G.c.board = [j];
  if (drive) G.jobTake(j);
  G.c.houses['3/0'] = { klid: 90, mine: true };
  if (!drive) {
    G.jobTake(j);
    over(j.h === 1, 'lístek vzatý po koupi čeká na další den');
  }
  G.srovnejUkoly();
  over(j.h === 1, `byt v mém vchodě, lístek ${drive ? 'před' : 'po'}: ${j.h}`);
  const d: any = { id: 'd', k: 'byt', i: 'dopis', n: 1, h: 0, r: [], key: '3/0/1/2', on: false };
  G.jobTake(d);
  over(!d.h, 'dopis se doručil sám');
}
{
  const { G } = nova('inta');
  over(najemniku(G), 've městě nežije žádný nájemník');
  const listky = () => {
    const L: any[] = [];
    for (let i = 1; i < 500; i++) L.push(novyListek(G, []));
    return L.filter(j => j?.k === 'zabij' && j.i === 'najemnik');
  };
  over(listky().length > 0, 'lístek na nájemníky nechodí ani tam, kde jsou');
  const vzaty: any = { id: 'v', k: 'zabij', i: 'najemnik', n: 3, h: 0, r: [], on: true },
    volny: any = { id: 'w', k: 'zabij', i: 'najemnik', n: 3, h: 0, r: [], on: false };
  G.c.board = [vzaty, volny];
  G.srovnejUkoly();
  over(!vzaty.h && G.c.board.length === 2, 'lístek se splnil, i když nájemníci jsou');
  for (const b of G.city.blds.filter(obytny)) for (let s = 0; s < b.tpl.length; s++) G.c.houses[b.id + '/' + s] = { klid: 90, mine: true };
  over(!najemniku(G) && !listky().length, 'všechno je moje a lístek chodí dál');
  G.srovnejUkoly();
  over(vzaty.h === 3 && G.c.board.length === 1, `lístek bez nájemníků: ${vzaty.h}, na nástěnce ${G.c.board.length}`);
  // mrtvý nájemník se nepočítá
  G.c.houses = {};
  let kolik = 0;
  for (const b of G.city.blds.filter(obytny))
    for (let s = 0; s < b.tpl.length; s++)
      for (let f = 0; f < (b.top?.[s] ?? b.floors); f++)
        for (const x of bytyPatra(b, s, f)) for (const i of [0, 1]) (kolik++, (G.c.dead[[b.id, s, f, x].join('/') + ':' + i] = 1));
  over(kolik > 20 && !najemniku(G), 'mrtví nájemníci pořád žijí');
}
// ═════════ 7. mapa přečtená ve vlaku odkryje město, u kterého vlak stojí ═════════
{
  const { G, a } = kolej('vorkuta');
  let odkryto = 0;
  Object.assign(G, { view: { reveal: () => odkryto++, rechunk: bez, prestav: bez }, packSeen: bez });
  over(nastup(G, a), 'mapa: nenastoupí');
  mapaKraje(G);
  over(S.cities.vorkuta.mapa === 1 && !odkryto, `mapa ve vlaku: ${S.cities.vorkuta.mapa}, odkryto ${odkryto}`);
}
// ═════════ 9. co motá hlavu, to si k jídlu nikdo nevezme ═════════
{
  const { G } = nova();
  const esus = (u: any) => ({ i: 'esus', n: 1, u }) as any;
  over(snimSam(G, kusy('chleb', 1)), 'chleba se sám nesní');
  over(!snimSam(G, kusy('vodka', 1)), 'vodka se vypije sama');
  over(!snimSam(G, esus(['svarak', '12'])), 'svařák se vypije sám');
}
// ═════════ 13. a 14. náklad z cesty jede s hráčem, a co se nevejde, to zůstane ═════════
for (const jak of ['auto', 'plne', 'pesky']) {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  const a = jak === 'pesky' ? null : auto('uaz', 'a', 'vorkuta', { nak: [kusy('kanystr', 10)] });
  S.auta = a ? [a] : [];
  const c = planCesty(G, 'inta', a);
  naCeste(c as any);
  odlozNaCestu(c);
  // plno je, až když je odložené i palivo na cestu
  if (jak === 'plne') a!.nak.push(kusy('srot', Math.floor(volnoNa(a!, 'srot') / objem('srot'))));
  // pěšky s plným batohem: vejdou se ještě tak tři polena
  if (jak === 'pesky') S.inv.push(kusy('srot', Math.floor((maxKg() - kg() - 3.2 * vahaKs('drevo')) / vahaKs('srot'))));
  const u = ucin(G, { skl: [['drevo', 14]] } as any, {}, 'cesta'),
    [vuz, zada, doma] = [pocet(a?.nak, 'drevo'), pocet(S.inv, 'drevo'), pocet(S.store, 'drevo')],
    dano = u.got.reduce((s, x) => s + x.n, 0);
  naCeste(null);
  over(!doma, `${jak}: doma přibylo ${doma} dřev`);
  over(vuz + zada === dano, `${jak}: hlásí ${dano}, má ${vuz} + ${zada}`);
  over(jak === 'auto' ? vuz === 14 : jak === 'pesky' ? zada > 0 && zada < 14 : vuz < 14, `${jak}: ve voze ${vuz}, na zádech ${zada}`);
  over(dano === 14 || u.pozn.length > 0, `${jak}: zbytek zmizel beze slova`);
  over(kg() <= maxKg() + 0.01, `${jak}: hráč je přetížený ${kg()} z ${maxKg()}`);
}
// ═════════ 15. zamčené se z ruky na cestě nedá ═════════
{
  const nasel = new Set<string>();
  for (let i = 1; i < 260; i++) {
    // na severu jezdí kamiony, na východě chodí zvěř
    const [odkud, kam] = i % 2 ? ['vorkuta', 'inta'] : ['irkutsk', 'bratsk'],
      { G } = nova(odkud, 171995);
    druhe(kam);
    const a = auto('uaz', 'a', odkud, { st: 31, nak: [kusy('kanystr', 20)] });
    S.auta = [a];
    S.inv = [kusy('vodka', 9), kusy('maso', 9), kusy('caj', 9), kusy('srot', 30)];
    const c = planCesty(G, kam, a);
    naCeste(c as any);
    for (const v of [porucha(G, c), prepadeni(G, c)])
      for (const o of v.s.o) {
        if (!o.dar || !o.da) continue;
        S.inv = o.da.map(([k, n]: any) => kusy(k, n));
        const pred = smi(o, G, 'cesta').ok;
        S.inv.forEach(s => jeZam(s) || zamkni(s));
        over(pred && !smi(o, G, 'cesta').ok, `„${o.cs}“: volné ${pred}, zamčené ${smi(o, G, 'cesta').ok}`);
        nasel.add(o.cs);
      }
    naCeste(null);
  }
  over(nasel.size > 1, `darů na cestě se našlo jen ${nasel.size}`);
}
// ═════════ 16. co příhoda udělá s tělem, to je znát i po příjezdu, a jen jednou ═════════
for (const k of ['warm', 'nrg', 'food'] as const)
  for (const kolik of [-30, -12, 20]) {
    const jed = (f: any) => {
      const { G } = nova('vorkuta', 171995);
      druhe('inta');
      Object.assign(S, { t: 600, hp: 90, food: 60, water: 60, warm: 60, nrg: 60 });
      const a = auto('uaz', 'a', 'vorkuta', { nak: [kusy('kanystr', 20), kusy('tusonka', 12)] });
      S.auta = [a];
      const c = planCesty(G, 'inta', a);
      naCeste(c as any);
      odlozNaCestu(c);
      rozjeto(c);
      if (f) ucin(G, f, {}, 'cesta');
      naCeste(null);
      zaplatCestu(G, c);
      return S[k];
    };
    const bezni = jed(null),
      s = jed({ [k]: kolik });
    over(Math.abs(s - Math.min(100, Math.max(k === 'food' ? 0 : 4, bezni + kolik))) < 1.6, `${k} ${kolik}: bez příhody ${bezni}, s ní ${s}`);
  }
// ═════════ 18. vysílení cestou do jiné čtvrti: první návštěva až po svých ═════════
const ctvrt = async (hp: number) => {
  const { G } = nova('moskva');
  S.rub = 100;
  Object.assign(S, { hp, food: 0, water: 0, t: 720 });
  if (S.mos) S.mos.pet = 30;
  Object.assign(G, { ctvrt: bez, poSmrti: () => S.hp <= 0 });
  const pass = G.pass;
  G.pass = (m: number) => (pass(m), hp < 5 && (S.hp = 0));
  const kam = casti('moskva')[1];
  await doCasti(G, kam, 'pesky');
  const prvni = [S.city === kam, S.stats.casti || 0, G.xpBody, G.lock];
  // podruhé už po svých
  G.pass = pass;
  S.hp = 60;
  G.lock = false;
  await doCasti(G, 'moskva', 'pesky');
  G.lock = false;
  await doCasti(G, kam, 'pesky');
  const pak = [S.stats.casti || 0, G.xpBody, !!G.c.donesen];
  await doCasti(G, 'moskva', 'pesky');
  await doCasti(G, kam, 'pesky');
  return { prvni, pak, potom: [S.stats.casti || 0, G.xpBody] };
};
(async () => {
  const z = await ctvrt(80),
    m = await ctvrt(1);
  over(text(z.prvni) === '[true,1,45,false]' && text(z.pak) === '[1,45,false]', `zdravý: ${text(z)}`);
  over(text(m.prvni) === '[true,0,0,false]', `kdo padl, má první návštěvu: ${text(m.prvni)}`);
  over(text(m.pak) === '[1,45,false]' && text(m.potom) === '[1,45]', `po návratu: ${text(m)}`);

  // ═════════ 19. a 20. rada před vánicí počítá, co se opravdu spotřebuje ═════════
  for (const zar of [0, 0.4, 1]) {
    const { G } = nova('vorkuta', 171995);
    S.t = 9 * 1440 + 20 * 60;
    G.c.lidi = 17;
    Object.values(G.c.houses as any).forEach((h: any) => (h.druh = 'panelak'));
    if (zar) G.c.zle = { zar };
    S.store = [kusy('chleb', 60), kusy('uhli', 20)];
    S.van = { ut: true, od: S.t - 60, do: S.t + 540, kr: 'sever', dal: S.t + 310, b: [] } as any;
    const den = uhliDen(G.c),
      r = priprava().find(x => x.k === 'teplo')!,
      pred = has(S.store, 'uhli');
    over(!!r && Number.isInteger(r.treba), `vánice, žár ${zar}: potřeba ${r?.treba}`);
    S.t += 240;
    denLidi(G, G.c, N, bez, true);
    const spalili = pred - has(S.store, 'uhli');
    over(r.treba >= spalili && r.treba <= Math.ceil(den * 1.2) + 1, `vánice, žár ${zar}: rada ${r.treba}, spálili ${spalili}, den ${den}`);
    if (zar === 1) over(!spalili === !r.treba && (r.treba || r.dni === 99), `vánice: žhne na celou noc, a rada chce ${r.treba}`);
  }
  for (const parta of [0, 2]) {
    const { G } = nova('vorkuta', 171995);
    G.c.crew = [osoba(G, 60, { job: 'hlida' })];
    druhe('inta');
    const doma = S.cities.vorkuta;
    S.parta = [];
    for (let i = 0; i < parta; i++) S.parta.push(osoba(G, 70 + i));
    const uDomu = snidaniDen(doma);
    presun(G, 'inta');
    const zInty = snidaniDen(doma);
    over(uDomu > zInty === parta > 0, `snídaně doma s partou ${parta}: u domu ${uDomu}, z ciziny ${zInty}`);
    S.parta = [];
    over(snidaniDen(doma) === zInty, 'parta v cizině jí doma');
    presun(G, 'vorkuta');
    over(uDomu >= snidaniDen(doma), 'bez party se doma jí víc');
  }
  // ═════════ 21. kdo vstal, ten si nechá, co se mu stalo potom ═════════
  {
    const { G } = nova('vorkuta', 171995),
      q = osoba(G, 60, { job: 'hlida', zran: S.t - 1 }),
      r = osoba(G, 61, { job: 'hlida', zran: S.t + 300, hp: 5 }),
      l = osoba(G, 62, { job: 'hlida', zran: S.t + 90000 });
    G.c.crew = [q, r, l];
    G.c.stations.lekar = 1;
    pridejZdravi(G, q, -500);
    const pred = stavZdravi(G, q)[0],
      V = denZdravi(G, G.c),
      po = stavZdravi(G, q);
    over(pred === 1 && po[0] > 1 && po[0] < po[1], `nová rána po ležení: ${pred} → ${po}`);
    over(!lezi(r) && r.hp === undefined && V.includes(r) && V.includes(q), 'z ošetřovny nevstal zdravý');
    over(lezi(l) && !V.includes(l), 'těžce raněný vstal');
  }
  {
    const { G } = nova('vorkuta', 171995);
    S.t = 9 * 1440;
    const q = osoba(G, 60, { job: 'hlida', zran: S.t + 120 }),
      r = osoba(G, 61, { job: 'leci' });
    Object.assign(S.lide[r.id], { dov: { lec: 60 } });
    r.dov = { lec: 60 } as any;
    G.c.crew = [q, r];
    S.store = [kusy('chleb', 20)];
    N.length = 0;
    denDoma(G, N, bez);
    over(!q.zran && N.some(t => t.includes('zase na nohou')), `lékař ho zvedl, a zůstalo ${q.zran}: ${text(N)}`);
  }
  // ═════════ 22. odejde ten, na koho nezbylo ═════════
  for (const chleba of [1, 2, 3]) {
    let odesel = 0,
      zustal = 0;
    for (let i = 1; i < 60; i++) {
      const { G } = nova('vorkuta', 171995);
      S.t = 9 * 1440;
      const q = osoba(G, 60, { job: 'hlida', ver: 4, mood: -3, rysy: ['liny'] }),
        d = [61, 62].map(n => osoba(G, n, { job: 'hlida', ver: 50, mood: 0, rysy: [] }));
      G.c.crew = [q, ...d];
      S.store = [kusy('chleb', chleba)];
      const v0 = q.ver;
      N.length = 0;
      denDoma(G, N, bez);
      const pryc = !G.c.crew.includes(q);
      // věrnost klesne jen hladovému: podle ní se pozná, na koho nezbylo
      over(!pryc || q.ver! < v0, `najedl se (${v0} → ${q.ver}) a odešel hlady, chleba ${chleba}`);
      if (pryc) odesel++;
      else zustal++;
    }
    over(chleba < 3 ? zustal > 0 : !odesel, `chleba ${chleba}: odešlo ${odesel}, zůstalo ${zustal}`);
  }
  // ═════════ 23. snídá se i z toho, co do rána dozraje ═════════
  for (const kde of ['doma', 'jinde'])
    for (const st of [0, 1, 2, 3]) {
      const { G } = nova('vorkuta', 171995),
        q = osoba(G, 60, { job: 'hlida', ver: 30, mood: 0 }),
        doma = S.cities.vorkuta;
      druhe('inta');
      doma.crew = [q];
      if (st) doma.stations.truhlik = st;
      if (kde === 'jinde') presun(G, 'inta');
      const slib = dozrajeDoRana(G, doma),
        odhad = doRana(G, q),
        v0 = q.ver!;
      over(slib > 0 === st > 0, `truhlík ${st} ${kde}: dozraje ${slib}`);
      S.t = (Math.floor(S.t / 1440) + 1) * 1440;
      N.length = 0;
      if (kde === 'jinde') denDomova(G, N, bez);
      else {
        // úrodu nepřidává zkouška: sklidí ji hra sama, jinak by se nepoznalo, že výhled slibuje něco jiného
        Object.assign(G, { srovnejUkoly: bez, opravLampy: bez, foe: bez, kde: () => '', nid: () => dayN(), fotoZnovu: bez, dluh: bez, domaci: bez });
        Object.assign(G, { schovani: [], dvorek: () => ({ bezi: () => 0 }), isHome: () => true });
        G.ui.rano = bez;
        S.stats.vanice = dayN();
        G.newDay();
        over(pocet(S.store, 'brambory') === Math.max(0, slib - 1), `truhlík ${st}: slíbeno ${slib}, po snídani zbylo ${pocet(S.store, 'brambory')}`);
      }
      over(odhad.v > 0 === q.ver! > v0 && odhad.v < 0 === q.ver! < v0, `truhlík ${st} ${kde}: slíbeno ${odhad.t}, věrnost ${v0} → ${q.ver}`);
    }
  void [minutCesty, dayN, nacti, novyCrew];
  konec();
})();
