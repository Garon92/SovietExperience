// Co hráč přesune, prodá, pošle s řidičem nebo postaví, to se nesmí ztratit ani zdvojit, a co jednou dopadlo, to se nerozhoduje podruhé.
// Schopnosti a pojmenované kusy dělají přesně to, co o sobě říkají. Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import * as THREE from 'three';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Dvur } from '../../src/game/dvur';
import { Yard, vRozebranem } from '../../src/game/yard';
import { Ui } from '../../src/ui/ui';
import { Panels } from '../../src/ui/panels';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { STAVBY } from '../../src/data/vyroba';
import { ZBOZI, objem } from '../../src/data/zbozi';
import { ST5 } from '../../src/data/moc';
import { semeno } from '../../src/data/mista';
import { R, rng } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Fight } from '../../src/game/combat';
import { cenaStroje } from '../../src/game/vliv';
import * as tov from '../../src/game/tovarna';
import * as D from '../../src/game/dilna';
import * as O from '../../src/game/obchod';
import * as M from '../../src/game/moc';
import { kPrevozu, proRidice, volnoV } from '../../src/game/dvory';
import { denTras, odhad, trasy, zalozTrasu, zrusTrasu } from '../../src/game/trasy';
import { jidloZ, uvar } from '../../src/game/hrnec';
import { jmenovana } from '../../src/game/nalezy';
import { novyClovek, uloz, ochota } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { diky, nasedli, slib, ukolOd, vUkolech } from '../../src/game/ukoly';
import { ztrata } from '../../src/game/parta';
import { dalekKrok, slysiKrok } from '../../src/game/plizeni';
import { zapomenLidi } from '../../src/game/people';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, kusy, has, kg, vahaKs, vyndej, it, dayN, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {},
  blizko = (a: number, b: number, e = 0.02) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b)),
  J = JSON.stringify;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function mesto(id: string, seed: number) {
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } } as any;
  return { c, city };
}
function nova(id = 'saratov', seed = 123457) {
  setS(null as any);
  semeno(seed);
  zapomenLidi();
  const { c, city } = mesto(id, seed),
    tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 12 * 1440 + 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], hrnec: [], rub: 5000, dluhy: [], auta: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], floor: null, mode: 'volno', lock: false },
      ...{ me: { x: 1, z: 1, path: [], play: bez, head: null }, lvl: { y: 0 }, e: { shake: 0, scene: new THREE.Scene() } },
      ...{ isHome: () => true, hrozi: () => null, spust: bez, save: bez, morning: [], fireNear: () => true },
      ui: { toast: (t: string) => zpravy.push(t), float: bez }
    };
  for (const k of ['xp', 'look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'prekresli', 'drop', 'solids', 'pridejVec', 'outLamps'])
    V[k] = bez;
  for (const k of ['hud', 'banner', 'close', 'news']) V.ui[k] = bez;
  V.pass = (m: number) => void (S.t += m);
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, c, zpravy };
}
const auto = (t = 'uaz', id = 'a'): any => ({ id, t, kde: S.city, st: 100, up: [], nak: [] }),
  vsude = (i: string) =>
    [S.inv, S.store, ...S.auta!.map(a => a.nak as St[]), Object.values(S.eq).filter(Boolean) as St[]].reduce((a, L) => a + has(L, i), 0),
  equip = (Object.getOwnPropertyDescriptor(Panels.prototype, 'equip') || Object.getOwnPropertyDescriptor(Ui.prototype, 'equip'))!.value;

// ——— 1. věc, která odešla jinam, už nejde nasadit; ta, co tu je, jde, a ze štosu ubude jeden ———
for (const i of ['helma', 'pistole', 'valenky', 'vatnik', 'sekera'].filter(q => ITEMS[q]?.slot))
  for (const jm of [false, true])
    for (const kus of [1, 3])
      for (const plno of [false, true]) {
        if (kus > 1 && jm) continue;
        const { G } = nova(),
          a = auto(),
          s: St = { ...mk(i, 1, 80), n: kus, ...(jm && { jm: 'zkouska' }) } as any;
        S.auta = [a];
        if (plno) S.eq[ITEMS[i].slot!] = mk(i, 1, 40);
        S.inv = [s];
        const kolik = () => vsude(i),
          bylo = kolik(),
          kdo = `${i} ${jm ? 'pojmenovaná' : ''} ${kus}×${plno ? ', ruka plná' : ''}`;
        equip.call({ G }, s, S.inv);
        over(kolik() === bylo, `${kdo}: po nasazení ${kolik()} místo ${bylo}`);
        over(
          Object.values(S.eq).some(q => q && q.i === i && !!q.jm === jm && q.n === 1),
          `${kdo}: nenasadila se`
        );
        // teď je to jinde a stará volba ukazuje do prázdna
        const jina: St = { ...mk(i, 1, 90), ...(jm && { jm: 'jina' }) } as any;
        S.inv = [];
        a.nak = [jina];
        const pred = J(S.eq),
          b2 = kolik();
        for (let k = 0; k < 3; k++) equip.call({ G }, jina, S.inv);
        over(kolik() === b2 && J(S.eq) === pred, `${kdo}: z auta se zkopírovala do ruky`);
      }

// ——— 2. účet u místních: platí se z něj první, ať už rubly berou, nebo ne, a nikdy se nezdvojí ———
for (const svet of ['směna', 'rubly'])
  for (const ucet of [0, 223, 50.5])
    for (const rub of [0, 100, 5000])
      for (const cena of [0.3, 40, 223, 260, 6000]) {
        nova(svet === 'směna' ? 'kronstadt' : 'saratov');
        if ((svet === 'směna') !== O.smena()) {
          over(svet === 'rubly' || !MESTO.kronstadt, 'Kronštadt už směnu nemá');
          continue;
        }
        const c = S.cities[S.city] as any;
        Object.assign(S, { rub });
        c.ucet = ucet;
        const ma = svet === 'směna' ? ucet : rub + ucet,
          kdo = `${svet}, účet ${ucet}, hotovost ${rub}, cena ${cena}`;
        over(blizko(O.naUctu(), ma, 1e-6), `${kdo}: k dispozici ${O.naUctu()}, má být ${ma}`);
        const ok = O.plat(cena);
        over(!!ok === ma >= cena, `${kdo}: zaplaceno ${ok}`);
        const zbylo = (svet === 'směna' ? 0 : S.rub) + (c.ucet || 0);
        over(blizko(zbylo, ok ? ma - cena : ma, 1e-3), `${kdo}: zbylo ${zbylo}`);
        over(S.rub >= 0 && (c.ucet || 0) >= 0, `${kdo}: pod nulou`);
        if (ok && ucet >= cena) over(S.rub === rub, `${kdo}: sáhlo se do kapsy, i když stačil účet`);
        if (svet === 'směna') over(S.rub === rub, `${kdo}: ubyly rubly, které tu neberou`);
      }

// ——— 3. cena velkého obchodu je součet cen jednotlivých kusů: rozdělit ho nic nepřinese ———
{
  nova();
  const sv: any = O.svaz();
  for (let k = 0; k < ZBOZI.length; k++)
    for (const zasoba of [0.31, 0.6, 1, 4, 20, 90, 169]) {
      const i = 3,
        q = i * ZBOZI.length + k,
        u = sv.u[q];
      sv.s[q] = u * zasoba;
      const s0 = sv.s[q];
      for (const kolik of [1, 0.4 * u, 5 * u, 60 * u])
        for (const smer of [1, -1]) {
          const m = Math.min(kolik, smer > 0 ? s0 - u * 0.3 : u * 170 - s0);
          if (m < 0.01) continue;
          const naraz = sv.prumer(i, k, m * smer) * m;
          let po = 0;
          for (let j = 0; j < 7; j++) {
            po += (sv.prumer(i, k, (m / 7) * smer) * m) / 7;
            sv.s[q] -= (m / 7) * smer;
          }
          over(blizko(po, naraz, 1e-3), `${ZBOZI[k].id} při ${zasoba}: naráz ${naraz}, po částech ${po}`);
          // zpátky za stejné ceny vyjde přesně stejně, nikdy víc
          const zpet = sv.prumer(i, k, -m * smer) * m;
          over(blizko(zpet, naraz, 1e-3), `${ZBOZI[k].id} při ${zasoba}: tam ${naraz}, zpátky ${zpet}`);
          sv.s[q] = s0;
          // a je to pořád cena mezi začátkem a koncem
          const [c0, c1] = [sv.prumer(i, k, 0), ((sv.s[q] = s0 - m * smer), sv.prumer(i, k, 0))];
          sv.s[q] = s0;
          over(naraz / m >= Math.min(c0, c1) * 0.999 && naraz / m <= Math.max(c0, c1) * 1.001, `${ZBOZI[k].id} při ${zasoba}: průměr mimo ceny`);
        }
    }
}

// ——— 4. stálé trasy: doveze se to, co se naložilo, ani o kus víc, a vaření dorazí uvařené ———
function cesta(kam = 'inta', vuz = 'uaz', aut = 1) {
  const z = nova('vorkuta', 171995),
    b = (S.cities[kam] = mesto(kam, 182974).c) as any;
  S.t = 360;
  b.sklad = [];
  z.G.isHome = () => false;
  S.auta = Array.from({ length: aut }, (_, j) => auto(vuz, 'a' + j));
  O.zapisCeny(kam);
  O.zapisCeny();
  const den = () => {
      S.t += 1440;
      const ch = R.ch;
      R.ch = (() => false) as any;
      denTras(z.G, []);
      R.ch = ch;
    },
    trasa = (co: string, a = S.auta![0]) => {
      const r = zalozTrasu(z.G, a as any, S.city, kam, co, '', 0);
      over(r === 'ok', `trasa ${co} do ${kam}: ${r}`);
      return trasy().at(-1)!;
    },
    naCeste = (i: string) => trasy().reduce((q, t) => q + (t.nak || []).reduce((w, x) => w + Math.round(x[1] / objem(i)), 0), 0);
  return { ...z, b, den, trasa, naCeste };
}
for (const [i, obyc, jm] of [
  ['kompas', 5, 'sever'],
  ['kompas', 5, ''],
  ['kompas', 0, 'sever'],
  ['prkna', 60, ''],
  ['konzerva', 40, '']
] as [string, number, string][]) {
  if (!ITEMS[i]) continue;
  const { b, den, trasa, naCeste } = cesta();
  S.store = [...(obyc ? [kusy(i, obyc)] : []), ...(jm ? [jmenovana(jm)!] : [])];
  over(proRidice(S.city, i) === obyc, `${i}: řidič smí vzít ${proRidice(S.city, i)}, má ${obyc}`);
  trasa('i:' + i);
  for (let d = 0; d < 13; d++) {
    den();
    const celkem = has(S.store, i) + has(b.sklad, i) + naCeste(i);
    over(celkem === obyc + (jm ? 1 : 0), `${i}${jm ? ' s pojmenovaným' : ''} den ${d}: dohromady ${celkem}, bylo ${obyc + (jm ? 1 : 0)}`);
  }
  if (jm)
    over(
      S.store.some(s => s.jm === jm),
      `${i}: pojmenovaný odjel s řidičem`
    );
  if (obyc) over(has(b.sklad, i) > 0, `${i}: nedovezlo se nic`);
}
for (const jak of ['doručení', 'zrušení', 'stará hra']) {
  const { G, b, den, trasa } = cesta('pecora');
  for (let k = 0; k < 3; k++) {
    const L = ['repa', 'maso', 'brambory'];
    S.inv.push(...L.map(q => kusy(q, 1)));
    over(uvar(G, L), 'boršč se nepovedl');
  }
  S.store = S.inv;
  S.inv = [];
  const popis = (L: St[]) => J(L.filter(s => s.i === 'esus').map(s => [s.n, jidloZ(s).cs, jidloZ(s).e])),
    pred = popis(S.store),
    t = trasa('i:esus');
  for (let d = 0; d < 7 && !b.sklad.length; d++) {
    den();
    if (t.jede && t.nak?.length && jak === 'zrušení') {
      zrusTrasu(t);
      break;
    }
    // náklad ze starší verze o sobě ví jen počet
    if (t.nak?.length && jak === 'stará hra') t.nak.forEach(q => q.splice(3));
  }
  const ted = jak === 'zrušení' ? (S.auta![0].nak as St[]) : b.sklad;
  over(has(ted, 'esus') === 6, `ešusy, ${jak}: dorazilo ${has(ted, 'esus')} ze 6`);
  if (jak !== 'stará hra') over(popis(ted) === pred, `ešusy, ${jak}: ${popis(ted)} místo ${pred}`);
}
// zásoba, kterou si hráč nechává, se do odhadu nepočítá; bez ní odhad i cesta vezou
for (const nech of [0, 10, 30, 80]) {
  const { G, c, b, den, trasa } = cesta();
  S.store = [kusy('prkna', 30)];
  if (nech) (c as any).min = { prkna: nech };
  const o = odhad(G, S.auta![0] as any, S.city, 'inta', 'i:prkna', '', 0);
  trasa('i:prkna');
  for (let d = 0; d < 14; d++) den();
  over(o.kusu > 0 === nech < 30, `prkna, nechat ${nech}: odhad ${o.kusu}`);
  over(has(b.sklad, 'prkna') === Math.max(0, 30 - nech), `prkna, nechat ${nech}: dovezeno ${has(b.sklad, 'prkna')}`);
  over(kPrevozu(S.city, 'prkna') === 0, `prkna, nechat ${nech}: na odvoz by zbylo ${kPrevozu(S.city, 'prkna')}`);
}
// místo v cíli je jen jedno, ať tam jede aut, kolik chce
for (const aut of [1, 2, 3])
  for (const bylo of [0, 60, 80]) {
    const { b, den, trasa } = cesta('pecora', 'uaz', aut);
    S.store = [kusy('prkna', 900)];
    b.sklad = bylo ? [kusy('prkna', bylo)] : [];
    const misto = volnoV('pecora', 'prkna');
    for (const a of S.auta!) trasa('i:prkna', a);
    let nejvic = 0;
    for (let d = 0; d < 12; d++) (den(), (nejvic = Math.max(nejvic, has(b.sklad, 'prkna'))));
    over(nejvic <= bylo + misto, `${aut} aut, v cíli ${bylo}: ${nejvic} prken, vejde se ${bylo + misto}`);
    over(nejvic > bylo || misto < 1, `${aut} aut, v cíli ${bylo}: nedovezlo se nic`);
  }

// ——— 5. ze skladu se vydávají kusy i s tím, jaké jsou, a na vlastní nikdo nesáhne ———
{
  nova();
  const L: St[] = [{ ...mk('sekera', 1, 90), jm: 'x' } as any, mk('sekera', 1, 20), mk('sekera', 1, 70), kusy('prkna', 9)],
    V = vyndej(L, 'sekera', 2);
  over(V.length === 2 && V.every(s => !s.jm) && L.some(s => s.jm === 'x'), 'vydala se pojmenovaná sekera');
  over(vyndej(L, 'sekera', 5).length === 0, 'víc seker, než jich je');
  over(has(vyndej(L, 'prkna', 4), 'prkna') === 4 && has(L, 'prkna') === 5, 'prkna se nerozdělila');
}

// ——— 6. dílna najde kus, ať leží kdekoli po ruce, a po opravě zůstane, kde byl ———
for (const kde of ['batoh', 'sklad', 'auto', 'hromádka', 'pryč']) {
  const { c } = nova(),
    a = auto(),
    s = mk('sekera', 1, 40);
  S.auta = [a];
  c.boxes = { zem: [] } as any;
  const L = { batoh: S.inv, sklad: S.store, auto: a.nak, hromádka: (c.boxes as any).zem, pryč: [] as St[] }[kde]!;
  L.push(s);
  over(D.misto(s) === (kde === 'pryč' ? null : L), `dílna, ${kde}: kus se nenašel tam, kde leží`);
}

// ——— 7. letadlo bez vzdušného mostu uveze čtyři bedny všude stejně; ostatních aut se to netýká ———
for (const t of ['an2', 'uaz', 'zil'].filter(q => q !== 'zil' || true))
  for (const umi of [false, true]) {
    nova('vorkuta');
    const a = auto(t);
    S.auta = [a];
    if (umi) S.umi = ['rizLet'] as any;
    const k = O.kapacita(a);
    if (t === 'an2') over(umi ? k > 4 : k === 4, `An-2 ${umi ? 's mostem' : 'bez mostu'} uveze ${k}`);
    else over(!O.lehkeLetadlo(a) && k !== 4, `${t}: omezení letadla platí i pro něj (${k})`);
    over(!!O.lehkeLetadlo(a) === (t === 'an2' && !umi), `${t} ${umi}: vysvětlení nesedí`);
    over(O.vejde('a', 'ocel') === Math.floor(k / objem('ocel') + 1e-6), `${t} ${umi}: na pultu se vejde ${O.vejde('a', 'ocel')}`);
  }

// ——— 8. bezedný batoh: jídlo neváží nic ani při nákupu; všechno ostatní ano ———
for (const bezedny of [false, true])
  for (const i of ['chleb', 'konzerva', 'mouka', 'prkna', 'ocel'].filter(q => ITEMS[q])) {
    nova();
    if (bezedny) S.eq.zada = jmenovana('bezedny')!;
    const pred = kg();
    S.inv = [kusy(i, 10)];
    over(blizko(kg() - pred, vahaKs(i) * 10, 1e-3), `${i}: v batohu ${kg() - pred} kg, u pultu ${vahaKs(i) * 10}`);
    over((vahaKs(i) === 0) === (bezedny && !!ITEMS[i].food), `${i}, bezedný ${bezedny}: váží ${vahaKs(i)}`);
    S.inv = [kusy('ocel', 4000)];
    over(O.vejde('batoh', i) > 0 === (vahaKs(i) === 0), `${i}, bezedný ${bezedny}, plný batoh: vejde se ${O.vejde('batoh', i)}`);
  }

// ——— 9. slib mrtvému: dodržet jde, poděkovat už nemá kdo a v zápisníku nic nevisí navždy ———
for (const kdy of ['žije', 'jinde', 'před', 'po'])
  for (const druh of ['pomsta', 'domu', 'svetlo']) {
    const { G, zpravy } = nova(),
      c = novyClovek('v', rng(27), 'povolzi');
    c.prani = druh as any;
    c.pn = druh === 'pomsta' ? '2' : druh === 'domu' ? 'tula' : '900';
    uloz(c);
    slib(G, c);
    const q = novyCrew(c);
    S.parta = [q];
    const splnit = () => {
        if (druh === 'pomsta') (vUkolech.zabit(G, 'lupic', 'lupic'), vUkolech.zabit(G, 'lupic', 'lupic'));
        else if (druh === 'domu') (nasedli('tula', null, S.city), vUkolech.mesto(G, 'tula'));
        else {
          ukolOd(c.id) && (ukolOd(c.id)!.n = 0);
          vUkolech.den(G);
        }
      },
      kdo = `slib ${druh}, ${kdy === 'žije' ? 'zadavatel jde s hráčem' : kdy === 'jinde' ? 'zadavatel žije jinde' : 'smrt ' + kdy + ' splněním'}`;
    if (kdy === 'jinde') S.parta = [];
    if (kdy === 'před') ztrata(G, q, 'boj');
    if (kdy === 'před' && druh !== 'domu') over(ukolOd(c.id), `${kdo}: slib zmizel, i když ho jde dodržet`);
    splnit();
    if (kdy === 'žije' || kdy === 'jinde') {
      over(ukolOd(c.id)?.hot, `${kdo}: nesplnilo se`);
      S.parta = [];
      over(diky()?.c === c, `${kdo}: nepřijde poděkovat`);
      over(
        zpravy.some(t => t.includes(kdy === 'žije' ? 'Díky čekají na kartě Lidé' : 'Přijdou ti poděkovat')),
        `${kdo}: neřeklo se, že přijde`
      );
      over(ukolOd(c.id) && zTextu(J(S))!.ukoly!.length === 1, `${kdo}: po načtení slib zmizel`);
      continue;
    }
    if (kdy === 'po') ztrata(G, q, 'boj');
    over(!ukolOd(c.id) && !diky(), `${kdo}: v zápisníku pořád visí`);
    if (kdy === 'před') over(!zpravy.some(t => t.includes('Přijdou ti')), `${kdo}: mrtvý má přijít poděkovat`);
    // hra uložená dřív, než se tohle hlídalo
    S.ukoly = [{ id: 'u1', k: druh, kdo: c.id, cs: 'x', ic: 'x', n: 1, h: 1, mesto: S.city, od: 0, hot: 1 }];
    over(!zTextu(J(S))!.ukoly!.length, `${kdo}: stará hra na poděkování čeká dál`);
  }

// ——— 10. potíž ve městě dopadne jednou: buď se vyřešila, nebo propadla, i když oprava skončí po půlnoci ———
for (const hod of [10, 22, 22.75, 23.5])
  for (const posledni of [false, true])
    for (const vyjde of [true, false])
      for (const jak of ['oprava', 'boj']) {
        const { G } = nova();
        Object.assign(G, { cekaDni: 0, sacks: [], view: { mask: [], rechunk: bez, prestav: bez }, cekaRano: [] });
        const p = M.novyProblem(S.city, { w: () => 'fronta' } as any)!;
        S.t = 1440 * (p.do - 1 - (posledni ? 0 : 1)) + 60 * hod;
        // den města se počítá přesně o půlnoci, stejně jako ve hře
        const N: string[] = [];
        G.pass = (m: number) => {
          const d = dayN();
          S.t += m;
          if (dayN() > d) M.denMoci(G, N);
        };
        S.pov = {} as any;
        S.stats.problemu = 0;
        let ok = vyjde;
        if (jak === 'oprava') {
          S.store = M.reseni(p).tech!.zbo.map(([k, m]: [string, number]) => mk(k, m));
          const ch = R.ch;
          R.ch = (() => vyjde) as any;
          const f = R.f;
          ok = M.opravProblem(G, p) as any;
          R.ch = ch;
          R.f = f;
        } else {
          M.pustilSe(p, 180);
          G.pass(90);
          if (vyjde) M.vyreseno(G, p, 'sila');
          else M.denMoci(G, N);
        }
        G.pass(60);
        const uznano = S.stats.problemu || 0,
          propadl = !S.moc!.prob.includes(p),
          kdo = `${jak} v ${hod}, ${posledni ? 'poslední den' : 'den předem'}, ${ok ? 'vyšla' : 'nevyšla'}`;
        over(uznano === (ok ? 1 : 0), `${kdo}: uznáno ${uznano}×`);
        over(!(ok && propadl) && !N.some(t => ok && t.includes('Nikdo nepomohl')), `${kdo}: odměna i trest`);
        if (!ok && jak === 'oprava') over(propadl === (posledni && hod >= 22), `${kdo}: propadl ${propadl}`);
        // podruhé už se nestane nic
        const po = J([S.pov, S.stats.problemu]);
        if (ok || propadl) (M.vyreseno(G, p, 'sila'), over(J([S.pov, S.stats.problemu]) === po, `${kdo}: šlo vyřešit podruhé`));
      }

// ——— 11. pověst za velkou stavbu dostane kraj, kde stojí ———
for (const kde of ['saratov', 'tula']) {
  const { G } = nova();
  Object.assign(G, { load: bez, enterFloor: bez, stavbaVeMeste: bez });
  const s = ST5.vysilac,
    x = M.zacniStavbu(G, s)!;
  for (let f = 0; f < s.f.length; f++) {
    S.store = s.f[f][1].map(([k, m]: [string, number]) => mk(k, m));
    M.navez(G, x);
    if (f === s.f.length - 1 && kde !== 'saratov') {
      S.cities[kde] = mesto(kde, 5).c;
      S.city = kde;
      Object.defineProperty(G, 'c', { value: S.cities[kde], configurable: true });
    }
    S.pov = {} as any;
    S.t = 1440 * (x.do! - 1) + 600;
    M.denMoci(G, []);
  }
  over(x.hotovo, `vysílač, hráč v ${kde}: nedostavěl se`);
  over(
    (S.pov['k:povolzi'] || 0) >= 12 && !(S.pov['k:stred'] > 0),
    `vysílač, hráč v ${kde}: Povolží ${S.pov['k:povolzi']}, Střed ${S.pov['k:stred']}`
  );
}

// ——— 12. za rozebraný stroj se vrátí, co stál, ať mezitím Odbory slevu daly, nebo vzaly ———
for (const k of Object.keys(STAVBY).filter(q => STAVBY[q as 'pec']!.cost.length)) {
  const plna = STAVBY[k as 'pec']!.cost;
  for (const pri of [0, 1] as const) {
    nova();
    const c = cenaStroje(k as any, pri);
    over(!pri || c.every(([, m], j) => m <= plna[j][1] && m >= 1), `${k}: sleva zdražila`);
    if (['pas', 'pas2', 'pas3', 'podchod', 'potrubi'].includes(k)) {
      over(J(c) === J(plna), `${k}: díl po jednom má slevu, kterou rozebrání nezná`);
      continue;
    }
    const m: any = { id: 1, k, x: 0, z: 0, r: 0, hp: 9, rec: 0, in: {}, out: 0, p: 0, sl: pri };
    for (const pak of [0, 40, 90]) {
      S.pov['f:odbory'] = pak;
      over(J(vRozebranem(m)) === J(c.filter(q => q[1] > 0)), `${k}, sleva ${pri}, pak přízeň ${pak}: vrátí se ${J(vRozebranem(m))} místo ${J(c)}`);
    }
  }
}
for (const pri of [0, 90])
  for (const pak of [0, 90])
    for (const jak of ['krok zpět', 'šablona']) {
      const { G } = nova(),
        P = Dvur.prototype as any,
        Y: Yard = G.yard;
      Object.assign(G, { count: P.count, can: P.can, pay: P.pay });
      G.uklidCena = () => ({ ne: '' });
      let xz: [number, number] | null = null;
      for (let z = 6; z < Y.E.h - 6 && !xz; z++) for (let x = 6; x < Y.E.w - 14 && !xz; x++) if (!Y.why('pec', x, z, 0)) xz = [x, z];
      const [x, z] = xz!,
        zas = () => J(['cihly', 'srot'].map(i => has(S.store, i)));
      S.pov['f:odbory'] = pri;
      S.store = [kusy('cihly', 500), kusy('srot', 500)];
      const zac = zas(),
        sab = (o: any) => ({ cs: '', w: 0, d: 0, m: [{ k: 'pec', x: 0, z: 0, r: 0, rec: 0, ...o }], b: [] }) as any;
      over(tov.postavSablonu(G, sab({}), x, z), 'pec se nepostavila');
      const m = Y.at.get(z * 1000 + x) as any,
        stala = zas();
      over(m.sl === (cenaStroje('pec')[0][1] < STAVBY.pec!.cost[0][1] ? 1 : 0), `pec při přízni ${pri}: sleva ${m.sl}`);
      S.pov['f:odbory'] = pak;
      const o = { ...tov.opis(G, m), x: 0, z: 0, ...(jak === 'krok zpět' && { hp: m.hp, sl: m.sl }) };
      Y.take(x, z);
      over(zas() === zac, `pec, přízeň ${pri} → ${pak}: po rozebrání ${zas()} místo ${zac}`);
      if (jak === 'šablona') {
        over((o as any).sl == null, 'šablona si pamatuje slevu');
        continue;
      }
      over(tov.postavSablonu(G, sab(o), x, z, true), 'krok zpět pec nepostavil');
      over(zas() === stala, `pec, přízeň ${pri} → ${pak}, krok zpět: ${zas()} místo ${stala}`);
    }

// ——— 13. otevřít Zakázky nic nemění: co je k mání, platí celý den stejně ———
{
  const { G } = nova();
  let ano = 0;
  for (let d = 0; d < 60; d++) {
    S.t = 1440 * (13 + d) + 600;
    const stav = () => J(ZBOZI.map(z => O.naSklade(z.i) > 0)),
      pred = stav();
    O.nabidky();
    over(stav() === pred, `den ${dayN()}: Zakázky změnily, co je na trhu`);
    for (const z of ZBOZI)
      if (O.samiShani(z.i)) {
        ano++;
        over(O.naSklade(z.i) === 0, `den ${dayN()}: ${z.id} město shání a prodává zároveň`);
      }
  }
  over(ano > 0, 'za šedesát dní město nic nesháněl');
  void G;
}

// ——— 14. co si hráč nechává doma, to neprodá žádný pult ———
for (const nech of [0, 2, 5, 9]) {
  const { c } = nova();
  S.store = [kusy('cip', 5)];
  if (!ITEMS.cip) break;
  if (nech) (c as any).min = { cip: nech };
  over(O.naProdej('sklad', 'cip') === Math.max(0, 5 - nech), `čipy, nechat ${nech}: na prodej ${O.naProdej('sklad', 'cip')}`);
}

// ——— 15. boj a plížení: schopnosti a pojmenované kusy dělají, co slibují ———
for (const [t, L, cil, ma] of [
  ['jeden nabitý na dostřel', [[5, 10]], [5], true],
  ['prázdný', [[5, 0]], [5], false],
  ['nikdo na dostřel', [[5, 10]], [], false],
  [
    'dva, bližší nedosáhne',
    [
      [3, 10],
      [9, 10]
    ],
    [9],
    true
  ],
  ['dva, dosáhnou oba', [[3, 10], [9, 10]], [3, 9], true] // prettier-ignore
] as [string, number[][], number[], boolean][]) {
  const { G } = nova();
  G.yard.y.m = L.map(([x, am], j) => ({ id: j, k: 'kulomet', x, z: 1, r: 0, hp: 9, am, rec: 0, in: {}, out: 0, p: 0 }));
  G.aimAt = (m: any, F: any[]) => (cil.includes(m.x) && F.length ? [F[0], 1] : null);
  const f: any = Object.assign(Object.create(Fight.prototype), { G, foes: [{}] }),
    m = f.dalka();
  over(!!m === ma, `na dálku, ${t}: ${m ? 'střelí' : 'nestřelí'}`);
  if (ma) over(m.x === Math.min(...cil), `na dálku, ${t}: střílí ten na ${m.x}`);
}
for (const boty of [true, false])
  for (const mek of [false, true])
    for (const co of ['valenky', 'domovoj'])
      for (const uvnitr of [true, false]) {
        const { G } = nova();
        S.boots = boty;
        if (mek) S.umi = ['ticBoty'] as any;
        S.eq.nohy = co === 'domovoj' ? jmenovana('domovoj')! : mk('valenky', 1, 60);
        Object.assign(G, { floor: uvnitr ? { b: { kind: 'panelak' }, puts: [], room: () => null } : null });
        Object.assign(G.me, { px: 2, pz: 3, run: false, pliz: false });
        const r = dalekKrok(G),
          kdo = `${co}, ${boty ? 'obuto' : 'v ponožkách'}, ${mek ? 'měkká podrážka' : ''}, ${uvnitr ? 'v domě' : 'venku'}`;
        over((r === 0) === (co === 'domovoj' && uvnitr), `${kdo}: krok je slyšet na ${r}`);
        if (boty && r) {
          S.boots = false;
          const bos = dalekKrok(G);
          // tiché boty jsou s měkkou podrážkou tišší než ponožky, protože v ponožkách žádné na nohou nejsou
          if (mek) over(r <= bos + 1e-6, `${kdo}: v botách ${r}, v ponožkách ${bos}`);
          else over(r > bos, `${kdo}: v ponožkách to není tišší`);
        }
        if (!r) {
          const u: any = { side: 'zly', st: 'zly', slys: 0, vis: true, px: 3, pz: 3, x: 3, z: 3, dist: () => 1, foe: FOES.lupic };
          G.units = [u];
          for (let j = 0; j < 60; j++) slysiKrok(G);
          over(!u.slys, `${kdo}: někdo ho slyšel`);
        }
      }
for (const drzi of [true, false]) {
  const { G } = nova();
  void G;
  const s = jmenovana('argument')!;
  S.eq[it(s).slot === 'zbran' ? 'zbran' : it(s).slot!] = drzi ? s : undefined;
  S.hold = 'zbran';
  let sto = 0,
    L = 0;
  for (let j = 0; j < 60; j++) {
    const c = novyClovek('a' + j, rng(j), 'povolzi'),
      p = ochota({ c, name: c.name } as any, 'hrozba' as any).p;
    L++;
    if (p === 100) sto++;
    over(p === 100 || p <= 96, `pohrůžka: ${p} %`);
  }
  over(sto === (drzi ? L : 0), `Pádný argument ${drzi ? 'v ruce' : 'doma'}: jisté u ${sto} z ${L}`);
}

console.log(`${n} situací, chyb ${zle}`);
if (zle) process.exit(1);
