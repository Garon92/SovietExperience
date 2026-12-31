// POZOR, PROZRAZUJE: co komu patří a co po čem zbylo. Svěřený náklad neshoří bez dovolení, hledaný člověk se opravdu najde,
// památka vypadá a chová se jako to, co slibuje, fronta stojí, z kaluže není ryba a Volokolamská ožívá postupně.
import { konec, kolej, nova, over, pocet, umi } from './svet';
import { mk, S } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { VSECHNY } from '../../src/data/hlasy';
import { PROPS } from '../../src/world/props';
import { mistoHrobu } from '../../src/world/pridane';
import { lustryVolok } from '../../src/world/moskva-metro';
import { novyClovek, uloz } from '../../src/game/lide';
import { rng } from '../../src/core/rng';
import { cisla } from '../../src/game/moc';
import { rozestav } from '../../src/game/ulice';
import { usadVenku } from '../../src/game/cinnost';
import * as D from '../../src/game/doprava';
import * as U from '../../src/game/ukoly';
import * as H from '../../src/game/hrnec';
import * as DR from '../../src/game/drobnosti';
import * as MM from '../../src/game/moskva-metro';
import * as MP from '../../src/ui/moskva-plan';
import * as PZ from '../../src/game/podzemi';
import * as ST from '../../src/game/stanice';
import { darHlasu } from '../../src/game/hlasy';
import { delat } from '../../src/game/venku';

// ═════════ lokomotiva ═════════
{
  const { a } = kolej('vorkuta', ['sluzba', 'spaci', 'ploch', 'ploch']),
    vlastni = (i: string) => D.doPece(i);
  let horelo = 0,
    zkus = 0;
  for (const uhli of [0, 20, 44, 55, 120])
    for (const drevo of [0, 30, 165])
      for (const treba of [10, 25, 44, 90]) {
        zkus++;
        S.inv = [];
        S.store = [];
        a.nak = [mk('drevo', 1165 + drevo), ...(uhli ? [mk('uhli', uhli)] : [])] as any;
        S.zak = [{ id: 'a', typ: 'odvoz', i: 'drevo', n: 1165, kam: 'inta' }] as any;
        delete S.topSv;
        over(vlastni('drevo') === drevo, `z ${drevo} vlastních polen jich do pece smí ${vlastni('drevo')}`);
        over(D.palivo('uhli') === uhli + Math.floor(drevo / D.POLEN), `palivo ${D.palivo('uhli')} při uhlí ${uhli} a dřevu ${drevo}`);
        D.spalPalivo('uhli', treba, a);
        if (pocet(a.nak, 'drevo') < 1165) horelo++;
        // s dovolením smí, ale jen jednou
        a.nak = [mk('drevo', 1165)] as any;
        S.topSv = 1;
        over(D.palivo('uhli') > 300, 's dovolením se zásilka do paliva nepočítá');
        D.spalPalivo('uhli', treba, a);
        over(pocet(a.nak, 'drevo') < 1165, 's dovolením zásilka nehoří');
        over(!S.topSv, 'dovolení platí i na další cestu');
        a.nak = [mk('drevo', 1165)] as any;
        D.spalPalivo('uhli', treba, a);
        over(pocet(a.nak, 'drevo') === 1165, 'na další cestě shořelo svěřené dřevo bez dovolení');
      }
  over(!horelo, `svěřené dřevo shořelo v ${horelo} z ${zkus} zkoušek`);
}

// ═════════ pátrání ═════════
{
  const osudy: Record<string, number> = {};
  for (let n = 0; n < 60; n++) {
    const { G } = nova('vorkuta', 900 + n) as any,
      c = novyClovek('vorkuta/h' + n, rng(n + 5), 'sever');
    c.prani = 'najit' as any;
    uloz(c);
    const rec = U.slib(G, c),
      u = (S.ukoly || []).find(x => x.k === 'najit');
    if (!u) {
      over(/Teď ne|Nech/.test(rec), `pátrání nezačalo: ${rec}`);
      continue;
    }
    osudy[u.osud!] = (osudy[u.osud!] || 0) + 1;
    over(!!u.jm, 'hledaný nemá jméno');
    if (u.osud === 'zije') {
      const id = G.c.adr?.[u.key!];
      over(id && U.hledany(G, id) === u, 'živý hledaný na adrese nebydlí');
    } else {
      const k = Object.keys(G.c.boxes).find(b => b.startsWith('pytel|') && b.includes(u.jm!));
      over(k, `po hledaném (${u.osud}) v bytě nic nezůstalo`);
      over(!u.hot, 'splněno dřív, než se něco našlo');
      if (k) U.vUkolech.hromadka(G, k);
      over(u.hot || !S.ukoly!.includes(u), 'nález úkol nesplnil');
    }
  }
  for (const o of ['zije', 'mrtvy', 'vzkaz']) over((osudy[o] || 0) > 5, `osud ${o} padl jen ${osudy[o] || 0}×`);
}

// ═════════ památky ═════════
{
  nova('vorkuta', 31);
  // co je památka, z toho se nic nejí, nerozebírá ani nečte cizí nápis
  const CIZI = /^(Sundat|Rozebrat|Vypáčit|Nabrat|Utrhnout|Vzít si)/;
  let n = 0;
  for (const v of VSECHNY as any[]) {
    const [k, cs] = (darHlasu(v.id) as any) || [];
    if (!k) continue;
    n++;
    over((PROPS as any)[k], `památka ${v.id} nemá podobu ${k}`);
    const p = { k, x: 10, z: 10, ry: 0, w: 1, d: 1, dar: v.id, txt: cs } as any,
      q = delat(p) as any;
    // co má památka dávat, to má napsané u sebe: studna vodu, sušák ryby
    over(!q || v.dar?.[2] || !CIZI.test(q.cs), `památka ${v.id} nabízí „${q?.cs}“`);
  }
  over(n > 40, `památek je jen ${n}`);
}

// ═════════ hroby ═════════
{
  let bez = 0;
  for (const id of ['vorkuta', 'saratov', 'tbilisi', 'kazan', 'jakutsk', 'moskva', 'inta', 'pecora', 'buchara', 'vladivostok'].filter(
    x => (MESTO as any)[x]
  )) {
    const { G } = nova(id, 77) as any;
    if (!mistoHrobu(G.city)) bez++;
  }
  over(!bez, `v ${bez} městech není kam pohřbít`);
}

// ═════════ fronta na jídlo ═════════
{
  let front = 0,
    cele = 0;
  for (const id of ['saratov', 'vorkuta', 'kazan', 'omsk', 'tbilisi'])
    for (let s = 0; s < 5; s++) {
      const { G } = nova(id, 300 + s) as any;
      G.ui.hud = () => 0;
      const lide = (n: any, p: any, L: any[]) => {
        const u: any = {
          id: n.id,
          npc: n,
          side: 'npc',
          st: 'klid',
          path: [],
          x: p[0],
          z: p[1],
          px: p[0] + 0.5,
          pz: p[1] + 0.5,
          ry: 0,
          tr: 0,
          dy: 0,
          a: { setLook: () => 0, look: {} },
          at(x: number, z: number) {
            Object.assign(u, { x, z, px: x + 0.5, pz: z + 0.5 });
          },
          place: () => 0,
          klidne: () => 0,
          play: () => 0
        };
        L.push(u);
        return u;
      };
      G.npc = lide;
      G.foe = () => null;
      G.koho = (k: string) => k;
      // hráč město rozsvítil a dochází v něm jídlo
      S.moc = { ...(S.moc || {}), hot: [] } as any;
      (S.svit ||= {})[id] = 1 as any;
      const st = cisla(G.c);
      Object.assign(st, { jidlo: s % 2 ? 15 : 32, strach: 10, lide: 60 });
      const E = G.city,
        T = E.spots.find((q: any) => q.t === 'trh') || { x: E.w >> 1, z: E.h >> 1 };
      Object.assign(G.me, { x: T.x + 9, z: T.z + 9, px: T.x + 9.5, pz: T.z + 9.5 });
      S.t = Math.floor(S.t / 1440) * 1440 + 11 * 60;
      G.street = [];
      rozestav(G);
      usadVenku(G, G.street);
      const F = G.street.filter((u: any) => /^f\d+.*:\d+$/.test(u.id)).sort((a: any, b: any) => +a.id.split(':')[1] - +b.id.split(':')[1]);
      if (F.length < 3) continue;
      front++;
      const rada = F.every((u: any, i: number) => !i || Math.hypot(u.px - F[i - 1].px, u.pz - F[i - 1].pz) < 1.3),
        kouka = F.every((u: any, i: number) => {
          if (!i) return Math.hypot(u.px - T.x - 0.5, u.pz - T.z - 0.5) < 9;
          const w = Math.atan2(F[i - 1].px - u.px, F[i - 1].pz - u.pz) - u.ry;
          return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.3;
        });
      if (rada && kouka) cele++;
      else console.log(id, s, F.map((u: any) => [u.id, u.px, u.pz, u.cin, +u.ry.toFixed(1)].join(' ')).join(' | '));
    }
  over(front > 18, `front je jen ${front} z 25`);
  over(cele === front, `rozpadlých front ${front - cele} z ${front}`);
}

// ═════════ voda bez ryb ═════════
{
  const { G } = nova('vorkuta', 5) as any,
    bylo = G.city.voda,
    bylaM = G.city.mrtva,
    x = G.me.x,
    z = G.me.z,
    r = [x + 1, z - 2, x + 5, z + 2];
  for (const m of [undefined, 'kaluz', 'bazen', 'sul'] as const) {
    G.city.voda = [r];
    G.city.mrtva = m ? [[...r, m]] : undefined;
    over(DR.mrtvaVoda(G) === m, `voda ${m} se pozná jako ${DR.mrtvaVoda(G)}`);
  }
  // živá řeka blíž než kaluž: chytají se ryby
  G.city.voda = [r, [x + 3, z - 2, x + 9, z + 2]];
  G.city.mrtva = [[x + 3, z - 2, x + 9, z + 2, 'kaluz']];
  over(!DR.mrtvaVoda(G), 'u řeky se loví z kaluže');
  G.city.voda = [[...r]];
  G.city.mrtva = [[...r, 'kaluz']];
  G.ui.busy = async () => true;
  G.me.play = () => 0;
  G.pass = () => 0;
  G.mode = 'volno';
  for (let i = 0; i < 3; i++) await DR.ryby(G);
  over(!pocet(S.inv, 'ryba') && !pocet(S.inv, 'kaviar'), 'v kaluži se chytila ryba');
  G.city.voda = bylo;
  G.city.mrtva = bylaM;
}

// ═════════ hrnec a pálenka ═════════
{
  nova('saratov', 6);
  over(!H.bylaBrecka(['ryba', 'voda']), 'břečka se pamatuje dřív, než byla');
  S.brecky = ['ryba+voda'];
  over(H.bylaBrecka(['voda', 'ryba']), 'na pořadí surovin záleží');
  over(!H.bylaBrecka(['voda', 'ryba', 'ryba']), 'jiný počet je jiná břečka');
  const c = S.cities.saratov as any;
  c.stations.generator = 2;
  c.benz = 0;
  S.inv = [mk('vodka', 7)];
  S.store = [];
  over(!ST.dolej(c), 'generátor pálí pálenku bez dovednosti');
  umi('varPalenka');
  over(!ST.dolej(c) && pocet(S.inv, 'vodka') === 7, 'generátor vzal pálenku bez dovolení');
  S.lihem = 1;
  over(ST.proudRano(c) > 1, 'předpověď s pálenkou nepočítá');
  over(ST.dolej(c) && pocet(S.inv, 'vodka') === 2, `generátor si pálenku nevzal: ${pocet(S.inv, 'vodka')}`);
}

// ═════════ Moskva pod zemí ═════════
{
  nova('moskva', 8);
  const M = (S.mos ||= { byl: {}, dnes: {}, st: {}, tun: {} } as any) as any,
    d0 = Math.floor(S.t / 1440);
  over(MM.stupenVolok() === 0, 'neotevřená stanice už je zabydlená');
  S.t = d0 * 1440 + 12 * 60;
  M.byl.volok = Math.floor(S.t / 1440);
  M.byl.volokT = S.t;
  const kroky = [
    [0, 1],
    [119, 1],
    [130, 2],
    [1440, 3],
    [3 * 1440, 3],
    [6 * 1440, 4],
    [40 * 1440, 4]
  ];
  const t0 = S.t;
  for (const [min, st] of kroky) {
    S.t = t0 + min;
    over(MM.stupenVolok() === st, `Volokolamská po ${min} min: stupeň ${MM.stupenVolok()} místo ${st}`);
  }
  over(
    lustryVolok({ st: 1, sv: false }) && !lustryVolok({ st: 1, sv: true }) && lustryVolok({ st: 3, sv: true }),
    'lustry svítí, i když tam hoří jen svíčky'
  );
  // tržiště: Shift nesáhne na svěřené
  S.inv = [mk('uhli', 18)];
  S.store = [];
  S.zak = [{ id: 'a', typ: 'odvoz', i: 'uhli', n: 15, kam: 'tula' }] as any;
  void MP;
}
// ═════════ kryt: plán ukazuje výlez, domov jen tam, kde se bydlí ═════════
{
  const { G } = nova('tula', 12) as any,
    c = G.c;
  if (c.pz) {
    const doma = PZ.svetlaPlanu(G)!.split(';').length;
    over(doma === (c.base.b >= 0 && c.own.length ? 2 : 1), `na plánu svítí ${doma} světel`);
    const b = c.base.b;
    c.base.b = -1;
    over(PZ.svetlaPlanu(G)!.split(';').length === 1, 'plán ukazuje domov i tam, kde se nebydlí');
    over(!/domov/.test(PZ.srdceTx(c, 'kryt')), 'text mluví o domově, který tu není');
    c.base.b = b;
  }
}
konec();
