// Co hra řekne předem, to pak platí: mířená rána, úpravy zbraně u parťáka, plyn, kapacita domu, kamna v každém bytě, cesta v Zápisníku,
// poloha za sto osmdesátým poledníkem, dehet v plánovači, sazenice na založení a stožár pro hlasy.
import { boj, konec, nacti, nova, over } from './svet';
import { S, add, has, kusy, mk } from '../../src/core/state';
import { CITIES, MESTO, dLon } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { KRAJ } from '../../src/data/kraje';
import { okoli } from '../../src/data/mista';
import { FOES } from '../../src/data/rules';
import { PORADI, STAVBY } from '../../src/data/vyroba';
import { nove, objevPobliz } from '../../src/game/cestuj';
import { neustoupi } from '../../src/game/combat';
import { kmCesty, planCesty, poSouse, poloha } from '../../src/game/doprava';
import { sig, zdroje } from '../../src/game/hlasy';
import { zasobaJen } from '../../src/game/jentady';
import { slouziDruhu } from '../../src/game/parta';
import { cimSeDela, spocitej, vyrobky } from '../../src/game/planovac';
import { STAVENI, bytuStavby, lidiDruhu, lidiTady, obytne, poStavbe, semeno } from '../../src/game/pristav';
import { NA_BYT } from '../../src/game/obyvatele';
import { postav } from '../../src/game/svet';
import { mestoSVeci } from '../../src/ui/kam';
import { hash, rng } from '../../src/core/rng';
import { bytyPatra, maVytah, obytny } from '../../src/world/domy';
import { Floor, OHNE, obrys } from '../../src/world/interior';
import { NASTENNE } from '../../src/world/najemnici';
import { parcely, pristav } from '../../src/world/pristavba';
import { PROPS } from '../../src/world/props';

// ═════════ 1. mířená rána: co je na kartě, do toho se vejde každý zásah ═════════
for (const id of Object.keys(FOES).filter(i => FOES[i].ai === 'odstrel')) {
  const { G, f, postav: dej } = boj(),
    u = dej(id, 12, 3);
  f.blow = f.look = async () => {};
  over(!f.mirenaRana(u), `${id}: kdo nemíří, o mířené ráně nemluví`);
  u.plan = { t: 'mir', x: G.me.x, z: G.me.z, na: G.me };
  const q = f.mirenaRana(u)!,
    ran: number[] = [];
  over(q && q.na === G.me && q.r[0] > u.foe.dmg[0] * u.k, `${id}: mířená rána na kartě chybí`);
  G.hurt = (n: number) => void ran.push(n);
  S.eq = {} as any;
  for (let n = 0; n < 150; n++) {
    S.hp = 100;
    u.plan = undefined;
    await f.strel(u, G.me, 200, 1.9);
  }
  const bezKrit = ran.filter(n => n <= q.r[1] + 1);
  over(ran.length > 60, `${id}: rány se nepočítají (${ran.length})`);
  over(bezKrit.length > ran.length * 0.6, `${id}: karta říká ${q.r}, zásahy ${Math.min(...ran)}–${Math.max(...ran)}`);
  over(Math.min(...ran) >= q.r[0] - 1, `${id}: karta říká nejmíň ${q.r[0]}, přišlo ${Math.min(...ran)}`);
  // … a ten, kdo ví, že na ně nepůjde útěkem
  over(neustoupi({ foe: FOES.domovnik } as any) && !neustoupi({ foe: FOES.lupic } as any), 'kdo neustoupí');
}

// ═════════ 2. úprava zbraně slouží i parťákovi, nebo se to řekne ═════════
{
  const utok = async (i: string, up: string[], kol = 60) => {
    const { G, f, postav: dej, parta } = boj(),
      u = parta(6, 3),
      A = dej('lupic', 7, 3),
      vysl = { krvaci: 0, omracen: 0, lept: 0, ran: 0 };
    Object.assign(A, { hp: 1e6, max: 1e6, foe: { ...A.foe, dodge: 0, arm: 0 } });
    G.me.x = 14;
    u.crew.eq.zbran = { ...mk(i), up };
    Object.assign(u.crew, { rysy: [], ver: 60, dov: {}, lvl: 3 });
    S.parta = [u.crew];
    f.blow = async () => {};
    f.komu = () => A;
    const harm = f.harm.bind(f);
    f.harm = async (...a: any[]) => (vysl.ran++, harm(...a));
    for (let n = 0; n < kol; n++) {
      A.fx = {};
      A.lept = 0;
      await f.mateTurn(u);
      for (const k of ['krvaci', 'omracen'] as const) if (A.fx[k]) vysl[k]++;
      if (A.lept) vysl.lept++;
    }
    return vysl;
  };
  const zbran = (e: string) => {
    // úprava, která ten účinek dává, a zbraň, na kterou patří
    for (const i of ['pacidlo', 'hokejka', 'trubka', 'nuz', 'palka'].filter(i => ITEMS[i]))
      for (const up of Object.keys((MOZNE as any)(i))) if ((MOZNE as any)(i)[up] === e) return [i, up];
    return null;
  };
  const { UPRAVY } = (await import('../../src/data/dilna')) as any,
    { it } = await import('../../src/core/state');
  const MOZNE = (i: string) => {
    const o: Record<string, string> = {},
      a = it(mk(i)) as any;
    for (const q of (Array.isArray(UPRAVY) ? UPRAVY : Object.values(UPRAVY || {})) as any[]) {
      const b = it({ ...mk(i), up: [q.id] } as any) as any;
      for (const e of ['krvaci', 'omracen', 'lept']) if ((b.ef?.[e] || 0) > (a.ef?.[e] || 0)) o[q.id] = e;
    }
    return o;
  };
  let n = 0;
  for (const e of ['krvaci', 'omracen', 'lept'] as const) {
    const q = zbran(e);
    if (!q) continue;
    n++;
    const s = { ...mk(q[0]), up: [q[1]] } as any,
      S0 = await utok(q[0], []),
      S1 = await utok(q[0], [q[1]]);
    over(slouziDruhu(s, q[1]), `${q[1]} na ${q[0]}: karta tvrdí, že parťákovi neslouží`);
    over(S1[e] > S0[e] + 5, `${q[1]} na ${q[0]} u parťáka: ${e} ${S0[e]} → ${S1[e]} z ${S1.ran} ran`);
  }
  over(n >= 2, `úprav s účinkem se našlo jen ${n}`);
}

// ═════════ 3. kdo spí po plynu, toho parťák nebudí; na výslovný povel ano ═════════
{
  const { f, postav: dej, parta } = boj(),
    u = parta(6, 3),
    A = dej('lupic', 7, 3),
    B = dej('lupic', 10, 3);
  Object.assign(u.crew, { rysy: [], ver: 60, dov: {}, lvl: 3 });
  A.fx = { spi: 3 };
  S.rozkaz = undefined as any;
  over(f.komu(u, 1.5) === B, 'parťák jde po spícím, i když je vedle vzhůru druhý');
  B.st = 'mrtvy';
  over(!f.komu(u, 1.5), 'parťák budí posledního, kdo spí');
}

// ═════════ 4. nový dům: kolik lidí se řekne, tolik se jich vejde; kamna v každém bytě dřeváku ═════════
{
  let domu = 0,
    drev = 0;
  for (const m of Object.values(KRAJ).map((k: any) => k.start as string)) {
    if (!MESTO[m]) continue;
    const { G } = nova(m, 4242),
      c = G.c;
    for (const d of STAVENI.filter(obytne)) {
      const [od, az] = lidiDruhu(d),
        P = parcely(G.city, d.k, d.n, { od: G.city.entries[0].out, max: 3 });
      for (const p of P) {
        const B = bytuStavby(d.k, d.n, d.p, semeno(c, p)).reduce((a, x) => a + x, 0) * NA_BYT,
          slib = lidiTady(c, d, p),
          E = postav(c, false),
          pred = E.blds.length;
        pristav(E, [{ k: d.k, x: p.x, z: p.z, d: p.d, n: d.n, p: d.p, ted: d.p, seed: semeno(c, p) } as any]);
        const b = E.blds[pred];
        if (!b?.tpl.length) continue;
        domu++;
        const doopravdy =
          b.tpl.reduce((a, _, s) => a + Array.from({ length: d.p }, (_, f) => bytyPatra(b, s, f).length).reduce((x, y) => x + y, 0), 0) * NA_BYT;
        over(slib === B && (d.n * d.p < 2 || slib === doopravdy), `${m}: ${d.id} má být pro ${slib}, vejde se ${doopravdy}`);
        over(slib >= od && slib <= az, `${m}: ${d.id} pro ${slib} lidí je mimo ${od}–${az}`);
        if (d.k !== 'drevak' || drev > 40) continue;
        for (let s = 0; s < b.tpl.length; s++)
          for (let f = 0; f < b.floors; f++)
            for (const zije of [true, false]) {
              const F = new Floor(b, s, f, c.seed, { gone: {}, kraj: c.kraj, novy: () => !zije, bydli: () => zije, zima: true } as any);
              for (const q of F.flats.filter(q => !q.brick)) {
                drev++;
                const K = F.puts.filter(p => OHNE.has(p.k) && F.rooms[p.room]?.flat === q.n);
                over(K.length === 1, `${m}: v dřevěném domě ${s}/${f}/${q.n} je ${K.length} kamen`);
                over(
                  K.every(p => !!p.on === zije),
                  `${m}: kamna v bytě ${s}/${f}/${q.n} ${zije ? 'studená, i když tu bydlí lidé' : 'hoří v prázdném bytě'}`
                );
              }
              F.dispose();
            }
      }
    }
  }
  over(domu > 40 && drev > 20, `domů na zkoušku je málo: ${domu}, bytů s kamny ${drev}`);
  for (const d of STAVENI)
    for (const s of poStavbe(d.k, d.n))
      over(s.n >= 1 && d.cena.some(([i, n]) => i === s.i && s.n <= Math.max(1, n * 0.1)), `po stavbě ${d.id} zbylo ${s.n}× ${s.i}`);
}

// ═════════ 5. dveře výtahu nic nezakrývá ═════════
{
  let pater = 0;
  for (const m of CITIES.filter((c, i) => i % 23 === 5 && c.pop > 1).map(c => c.id)) {
    nova(m, 4242);
    const c = (S.cities[m] ||= nove(m)),
      E = postav(c, false);
    for (const b of E.blds.filter(b => obytny(b) && maVytah(b)).slice(0, 6))
      for (let s = 0; s < b.tpl.length; s++)
        for (const f of [0, 1, b.floors - 1]) {
          const F = new Floor(b, s, f, c.seed, { gone: {}, kraj: c.kraj, vytah: true } as any),
            v = F.puts.find(p => p.k === ('vytah' as any));
          pater++;
          over(v, `${m}: ${b.id}/${s}/${f} je bez výtahu`);
          for (const p of v ? F.puts : []) {
            const o = obrys(p);
            if (p === v || Math.cos(p.ry - v!.ry) < 0.9 || !(NASTENNE.has(p.k) || !PROPS[p.k].solid)) continue;
            over(!(v!.x > o.x && v!.x < o.x + o.w && v!.z > o.z && v!.z < o.z + o.d), `${m}: ${b.id}/${s}/${f} má přes výtah ${p.k}`);
          }
          F.dispose();
        }
  }
  over(pater > 60, `pater s výtahem je málo: ${pater}`);
}

// ═════════ 6. poledník: půl cesty mezi dvěma městy na Čukotce je na Čukotce ═════════
{
  const { G } = nova('anadyr', 4242),
    dal = (a: [number, number], id: string) => {
      const b = MESTO[id];
      return Math.hypot(dLon(a[0], b.lon) * Math.cos((b.lat * Math.PI) / 180), b.lat - a[1]) * 111;
    },
    V = CITIES.filter(c => c.lon > 165 || c.lon < 0).map(c => c.id);
  let par = 0;
  for (const a of V)
    for (const b of V) {
      if (a === b) continue;
      par++;
      const km = dal([MESTO[a].lon, MESTO[a].lat], b);
      for (const k of [0.25, 0.5, 0.75]) {
        const p = poloha({ kam: b } as any, a, k);
        over(dal(p, a) < km + 5 && dal(p, b) < km + 5, `${a} → ${b} v ${k}: ${p.map(x => x.toFixed(1))} je ${Math.round(dal(p, a))} km od ${a}`);
        const L = objevPobliz(p, 1, true);
        over(L[0] && dal([L[0].lon, L[0].lat], a) < km + 900, `${a} → ${b}: u cesty se našlo ${L[0]?.id}`);
      }
    }
  over(par > 20, `dvojic přes poledník je málo: ${par}`);
  for (const od of ['alma-ata', 'taskent', 'dusanbe', 'karaganda'].filter(i => MESTO[i]))
    for (const k of ['egvekinot', 'uelen', 'providenija', 'mys-smidta']) over(!poSouse(od, k).L, `${od} → ${k} vede přes ${poSouse(od, k).L}`);
  over(poSouse('baku', 'krasnovodsk').L && poSouse('machackala', 'sevcenko').L, 'přes Kaspik se jezdí po hladině');
  void G;
}

// ═════════ 7. Zápisník: kilometry jsou tytéž, které ukáže mapa, a blíž to nikdo nemá ═════════
{
  let vse = 0;
  for (const m of ['bilibino', 'vorkuta', 'machackala', 'tula', 'jakutsk', 'saratov']) {
    const { G } = nova(m, 4242);
    for (const i in ITEMS) {
      const K = ITEMS[i].jen ? [ITEMS[i].jen!] : ITEMS[i].kr || [];
      if (!K.length || K.includes(MESTO[m].kraj)) continue;
      const q = mestoSVeci(i, m)!;
      vse++;
      over(q.km === kmCesty(m, q.id), `${m}: ${i} měří ${q.km}, cesta má ${kmCesty(m, q.id)}`);
      if (vse % 5 === 0)
        over(Math.abs(planCesty(G, q.id, null).km - q.km) < 2, `${m}: ${i} v ${q.id} je ${q.km} km, mapa ukáže ${planCesty(G, q.id, null).km}`);
      if (ITEMS[i].jen) {
        const bliz = CITIES.filter(c => K.includes(c.kraj)).every(c => kmCesty(m, c.id) >= q.km - 1);
        over(bliz, `${m}: ${i} má někdo blíž než ${q.id}`);
        S.cities[q.id] ||= nove(q.id);
        over(zasobaJen(q.id) > 0, `${m}: v ${q.id} ${i} vůbec nemají`);
      }
    }
  }
  over(vse > 100, `rad je málo: ${vse}`);
}

// ═════════ 8. plánovač: co vzniká vedle, to se nedováží, a co se sází, to řekne ═════════
{
  const { G } = nova('vorkuta', 4242),
    Y = G.yard;
  S.vyz = Object.values(STAVBY)
    .map(d => d!.v)
    .concat(PORADI.flatMap(k => (STAVBY[k]!.recs || []).map(r => r.v)))
    .filter(Boolean) as any;
  const V = vyrobky(Y),
    vedlejsi = [...new Set(PORADI.flatMap(k => (STAVBY[k]!.recs || []).filter(r => r.b && (!r.kr || r.kr.includes(Y.c.kraj!))).map(r => r.b![0])))];
  let zkus = 0,
    sad = 0;
  for (const i of vedlejsi) if (cimSeDela(Y, i, true)) over(V.includes(i), `${i} vzniká jen navíc a v plánovači si ho vybrat nejde`);
  for (const cil of V)
    for (const n of [1, 10]) {
      const P = spocitej(Y, cil, n),
        d = (i: string) => P.L.find(q => q.i === i);
      for (const q of P.L) {
        if (!q.k && !q.vedle)
          over(!cimSeDela(Y, q.i, true) || P.L.some(x => x.k && x.r?.out === cimSeDela(Y, q.i, true)!.r.out), `${cil}: ${q.i} se prý dováží`);
        if (!q.vedle) continue;
        zkus++;
        const z = d(q.vedle.out)!;
        over(z?.k === q.vedle.k && z.r?.b?.[0] === q.i, `${cil}: ${q.i} má vznikat vedle ${q.vedle.out}, a to v plánu není`);
        const nav = P.L.filter(x => x.r?.b?.[0] === q.i).reduce((a, x) => a + (x.n / x.r!.n) * x.r!.b![1], 0);
        over(nav >= q.n * 0.7, `${cil}: ${q.i} chce ${q.n.toFixed(1)} a vznikne ${nav.toFixed(1)}`);
      }
      for (const [i, k, st, s] of P.sadba) {
        sad++;
        const q = P.L.find(q => q.k === st && q.r?.z?.some(z => z[0] === i))!;
        over(
          q && k === s * q.r!.z!.find(z => z[0] === i)![1] && s === Math.max(1, Math.ceil(q.s - 0.02)) - q.mam,
          `${cil}: na založení ${s}× ${st} se počítá ${k}× ${i}`
        );
      }
      over(
        P.vedl.every(([, n]) => n > 0),
        `${cil}: záporný přebytek`
      );
    }
  over(zkus > 0 && sad > 0, `plánů s vedlejším výrobkem ${zkus}, se sazenicí ${sad}`);
  void [add, has, kusy, nacti];
}

// ═════════ 9. stožár přidá stanicím i hlasům ═════════
{
  const { G } = nova('tula', 4242),
    dal = CITIES.filter(c => kmCesty('tula', c.id) > 850 && kmCesty('tula', c.id) < 1500).map(c => c.id),
    bez = dal.map(m => sig(m, zdroje(0, 0)));
  G.c.krs = { s: 1 };
  const s = dal.map(m => sig(m, zdroje(0, 0)));
  over(
    dal.length > 10 && s.filter((x, i) => x > bez[i] + 0.2).length > dal.length * 0.8,
    `stožár pomohl jen ${s.filter((x, i) => x > bez[i]).length} hlasům z ${dal.length}`
  );
  void [okoli, rng, hash];
}
konec();
