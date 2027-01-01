// Co hra slíbí slovem, to udělá i světu: „uslyší to celý dům“ přiláká, kdo je poblíž, úprava z dílny platí u každého zasaženého,
// rampa zná dovoz dřív, než dorazí, a město poradí každý dům, který by lidem pomohl.
import { S, it, kusy, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { UPRAVY } from '../../src/data/dilna';
import { ZBOZI, ZB } from '../../src/data/zbozi';
import { CITIES } from '../../src/data/cities';
import { UMI_ZBRAN } from '../../src/data/boj';
import { Game } from '../../src/game/game';
import { Fight } from '../../src/game/combat';
import { Floor } from '../../src/world/interior';
import * as umim from '../../src/game/umim';
import { RANA } from '../../src/game/plizeni';
import { cile, rady } from '../../src/game/moc';
import { dovazi, denTras, trasy, zalozTrasu } from '../../src/game/trasy';
import { skladV } from '../../src/game/dvory';
import { auto, bez, boj, druhe, konec, nova, over } from './svet';

const P = Game.prototype as any;
globalThis.setTimeout = ((f: () => void) => (queueMicrotask(f), 0)) as any;

// ═════════ hlučná práce: kdo je poblíž, jde se podívat; tichá nikoho nezvedne ═════════
/** Patro se zazděnými dveřmi a dva cizí: jeden kousek od zdroje, druhý na druhém konci patra. */
function dum(brick: boolean) {
  const { G, zpravy } = nova('vorkuta', 4242);
  Object.setPrototypeOf(G, P);
  for (const b of G.city.blds)
    for (let sec = 0; sec < b.tpl.length; sec++)
      for (let f = 1; f < Math.min(6, b.floors || 0); f++) {
        let F: any;
        try {
          F = new Floor(b, sec, f, G.c.seed, { own: new Set(), fixed: {}, kraj: G.c.kraj } as any);
        } catch {
          continue;
        }
        const d = F.lvl.doors.find((q: any) => (brick ? q.brick : !q.brick && q.lock === 1) && q.flat != null && F.flat(q.flat));
        if (!d) continue;
        const volne: [number, number][] = [];
        for (const r of F.rooms) for (const c of r.cells) if (F.lvl.free(c[0], c[1])) volne.push(c);
        const dal = (c: [number, number]) => Math.hypot(c[0] - d.x, c[1] - d.z);
        volne.sort((p, q) => dal(p) - dal(q));
        const blizko = volne.find(c => dal(c) >= 2)!,
          daleko = volne.at(-1)!;
        if (dal(daleko) < 9) continue;
        const clovek = (c: [number, number]): any => ({
          ...{ x: c[0], z: c[1], px: c[0] + 0.5, pz: c[1] + 0.5, side: 'zly', st: 'klid', foe: { id: 'lupic' }, a: { look: {} }, path: [], fx: {} },
          ...{ id: 'u' + c, slys: 0, pozor: 0, honi: 0, vis: false, head: null, play: bez, place: bez, face: bez, dist: () => 9 }
        });
        G.units = [clovek(blizko), clovek(daleko)];
        Object.defineProperty(G, 'lvl', { get: () => F.lvl, configurable: true });
        Object.assign(G, { floor: F, e: { shake: 0, flash: 0, scene: { add: bez } }, hurt: bez, skryte: [], pastiM: [], die: bez });
        Object.assign(G, {
          people: bez,
          look2: bez,
          sense: bez,
          save: bez,
          calm: bez,
          svedek: bez,
          vstoupil: bez,
          odemkl: bez,
          bags: bez,
          alarm: bez
        });
        Object.assign(G, { isHome: () => false, isStore: () => false, rule: () => false, setDoor: bez, poSmrti: () => false, zranU: bez });
        // po přestavbě patra začínají všichni znovu: rána musí zaznít až potom
        G.rebuild = () => G.units.forEach((u: any) => (u.lure = undefined));
        G.ui = { ...G.ui, busy: async () => true, float: bez, loot: bez, hud: bez, close: bez, toast: (t: string) => zpravy.push(t) };
        Object.assign(G.me, { x: d.x, z: d.z, px: d.x + 0.5, pz: d.z + 0.5, ry: 0, moving: false });
        S.a.sil = 10;
        S.inv = [mk('dynamit', 2), mk('krumpac'), mk('vrtak', 2), mk('drat', 3), mk('pacidlo'), mk('kyselina', 2), mk('svarecka'), mk('kladivo')];
        G.crowChance = G.lockChance = G.sanceTrezor = () => 100;
        return { G, F, d, zpravy, dal };
      }
  return null;
}
type Akce = [string, boolean, number, (q: NonNullable<ReturnType<typeof dum>>) => any];
const bedna = (q: any, x: any = {}) => ({ id: 't', kind: 'skrin', cs: 'Skříň', x: q.d.x, z: q.d.z, w: 1, d: 1, room: 0, ...x }),
  dvere = (how: string) => (q: any) => q.G.doorDo(q.d, how),
  trezor = (how: string) => (q: any) => q.G.trezorDo(bedna(q), how),
  AKCE: Akce[] = [
    ['prorazit zeď', true, RANA.dum, dvere('zed')],
    ['dynamit', true, RANA.dum, dvere('dynamit')],
    ['rozebrat zeď', true, 0, dvere('kopat')],
    ['páčidlo', false, RANA.dvere, dvere('pacidlo')],
    ['drát', false, 0, dvere('drat')],
    ['kyselina', false, 0, dvere('kyselina')],
    ['svářečka', false, 0, dvere('svarecka')],
    ['vyrvat panty', false, RANA.dum, trezor('silou')],
    ['provrtat trezor', false, RANA.dvere, trezor('vrtat')],
    ['šperhák na trezor', false, 0, trezor('drat')],
    ['odsunout víko', false, RANA.dum, q => umim.viko(q.G)],
    ['probourat stěnu', false, RANA.dum, q => umim.probourej(q.G, { x: q.d.x, z: q.d.z, side: 'N', k: 'zed|x' })],
    ['rozebrat cizí skříň', false, RANA.naradi, q => q.G.takeApart(bedna(q))],
    ['mina', false, RANA.dum, q => umim.sklapla(q.G, 'mina', q.d.x, q.d.z, null)],
    ['natažený drát', false, RANA.dvere, q => umim.sklapla(q.G, 'drat', q.d.x, q.d.z, null)]
  ];
for (const [cs, brick, r, f] of AKCE) {
  const q = dum(brick);
  over(q, `${cs}: ve městě není kde to zkusit`);
  if (!q) continue;
  q.G.act = (_: any, __: any, g: any) => g();
  await f(q);
  await new Promise<void>(k => queueMicrotask(() => queueMicrotask(k)));
  const [blizko, daleko] = q.G.units,
    slysel = (u: any) => !!u.lure && Math.hypot(u.lure[0] - q.d.x, u.lure[1] - q.d.z) < 2,
    m = Math.hypot(daleko.x - q.d.x, daleko.z - q.d.z);
  over(slysel(blizko) === r > 0, `${cs}: soused za zdí ${blizko.lure ? 'šel na ' + blizko.lure : 'nic neslyšel'}`);
  over(blizko.slys > 0 === r > 0, `${cs}: soused ${blizko.slys > 0 ? 'zpozorněl' : 'nezpozorněl'}`);
  if (m > r) over(!daleko.lure, `${cs}: na ${m.toFixed(0)} m to nemá být slyšet`);
  if (m < r * 0.74) over(slysel(daleko), `${cs}: na druhém konci patra (${m.toFixed(0)} m) to nikdo neslyšel`);
  over(
    q.zpravy.some(t => /^Rána je slyšet/.test(t)) === r > 0,
    `${cs}: hráč se ${r ? 'nedozvěděl, že ho slyšeli' : 'dozvěděl o ráně, která nebyla'}`
  );
}
// co se u dveří a u trezoru nabízí, to říká totéž, co se pak stane
for (const brick of [true, false]) {
  const q = dum(brick)!,
    jak: Record<string, string> = {
      zed: 'prorazit zeď',
      kopat: 'rozebrat zeď',
      pacidlo: 'páčidlo',
      drat: 'drát',
      kyselina: 'kyselina',
      silou: 'vyrvat panty'
    };
  for (const v of [...umim.dvere(q.G, q.d), ...umim.trezor(q.G)]) {
    const a = AKCE.find(a => a[0] === jak[v.id]);
    if (!a) continue;
    const hlasite = /uslyší to celý|s ránou|je to slyšet/i.test(v.t || '');
    over(hlasite === a[2] > 0, `${v.cs}: píše se „${v.t}“, slyšet je to na ${a[2]} m`);
  }
}

// ═════════ úprava z dílny a účinek zbraně: každý zasažený zvlášť, každý právě jednou ═════════
const F = Fight.prototype as any,
  BLIZKO = Object.values(ITEMS).filter(d => d.cat === 'zbran' && !d.ammo && d.dmg),
  EF = UPRAVY.filter(u => /pancíř|krvác|omráč/.test(u.slo || ''));
over(BLIZKO.length > 8 && EF.length > 2, `zbraní ${BLIZKO.length}, úprav ${EF.length}`);
let zkouseno = 0;
for (const d0 of BLIZKO)
  for (const u of [undefined, ...EF]) {
    if (u && (!u.na.includes('blizko' as any) || (u.jen && !u.jen.includes(d0.id)))) continue;
    for (const jak of ['rozmach', 'rána', 'parťák'] as const) {
      const { G, f, postav, parta } = boj(),
        a = postav('vojak', 3),
        b = postav('vojak', 2, 2),
        w = mk(d0.id, 1),
        pocty = new Map<any, string[]>();
      if (u) w.up = [u.id];
      const d = it(w);
      a.hp = a.max = b.hp = b.max = 9999;
      S.cls = 'hornik';
      S.umi = ['tezRozmach'];
      S.eq = { zbran: w } as any;
      f.ap = 9;
      f.my = true;
      for (const k of ['zbranTrefi', 'upravyTrefi', 'jmTrefi']) f[k] = (x: any) => pocty.set(x, [...(pocty.get(x) || []), k]);
      const raneni = new Set<any>();
      f.harm = async (x: any) => void raneni.add(x);
      f.terc = () => a;
      f.rozbij = bez;
      if (jak === 'rozmach') await F.skill.call(f);
      else if (jak === 'rána') await F.zasah.call(f, a, d, UMI_ZBRAN[d.id] || {}, 'telo');
      else {
        const p = parta(4, 3);
        p.crew.eq = { zbran: { ...w, jm: 'smrtka' } };
        p.crew.dov = {};
        f.blow = async () => {};
        f.slysetPartu = bez;
        f.occ = () => false;
        f.my = false;
        f.podriznout = () => false;
        await F.mateTurn.call(f, p);
      }
      const co = `${d0.id}${u ? ' + ' + u.cs : ''}, ${jak}`;
      if (jak !== 'parťák') over(raneni.size === 2, `${co}: zasažených ${raneni.size}`);
      for (const x of raneni) {
        const L = pocty.get(x) || [],
          ran = jak === 'parťák' ? L.length / 3 : 1;
        over(L.length >= 3 && Number.isInteger(ran) && L.filter(k => k === 'upravyTrefi').length === ran, `${co}: účinky u jednoho zasaženého: ${L}`);
        zkouseno++;
      }
      void G;
    }
  }
over(zkouseno > 100, `zkoušeno jen ${zkouseno} zásahů`);

// ═════════ rampa zná dovoz dřív, než dorazí: stejný seznam, ať hráč klikal v jakémkoliv pořadí ═════════
{
  const VECI = Object.values(ITEMS).filter(d => !d.slot && !ZBOZI.some(z => z.i === d.id) && d.cat !== 'zbran');
  over(VECI.length > 40, `vlastních věcí k vožení jen ${VECI.length}`);
  for (const d of VECI.filter((_, i) => i % 3 === 0))
    for (const tam of [true, false])
      for (const K of [{}, { tdo: true, zdo: true }]) {
        const { G } = nova('vorkuta', 4242);
        druhe('inta');
        for (const m of ['vorkuta', 'inta']) skladV(m)?.push(kusy(d.id, 60));
        const a = auto('uaz', 'u', 'vorkuta', { st: 100 });
        S.auta = [a];
        const z = 'i:' + d.id,
          r = zalozTrasu(G, a, 'vorkuta', 'inta', tam ? z : '', tam ? '' : z, 0, K as any),
          kam = tam ? 'inta' : 'vorkuta',
          odkud = tam ? 'vorkuta' : 'inta';
        over(r === 'ok', `${d.id}: trasa nejde založit, ${r}`);
        over(dovazi(kam).includes(d.id), `${d.id} ${tam ? 'tam' : 'zpátky'}, volby ${JSON.stringify(K)}: rampa v ${kam} o dovozu neví`);
        over(!dovazi(odkud).includes(d.id), `${d.id}: rampa v ${odkud} čeká, co se odtud vozí pryč`);
      }
  // co jde na trh, to na rampu nepřijde; co do skladu, to ano
  for (const z of ZBOZI)
    for (const doSkladu of [true, false]) {
      const { G } = nova('vorkuta', 4242);
      druhe('inta');
      S.auta = [auto('uaz', 'u', 'vorkuta', { st: 100 })];
      zalozTrasu(G, S.auta[0] as any, 'vorkuta', 'inta', z.id, '', 0, { tdo: doSkladu } as any);
      over(dovazi('inta').includes(ZB[z.id].i) === (doSkladu && !it(ZB[z.id].i).slot), `${z.id}: do skladu ${doSkladu}, v seznamu ${dovazi('inta')}`);
      // a během cesty se na tom nic nemění
      denTras(G, []);
      over(dovazi('inta').includes(ZB[z.id].i) === (doSkladu && !it(ZB[z.id].i).slot), `${z.id}: po prvním dni jinak`);
      over(trasy().length === 1, 'trasa zmizela');
    }
}

// ═════════ Moc poradí každý dům, který by lidem opravdu pomohl ═════════
{
  const DOMY = ['gastronom', 'kotelna', 'kasarna', 'veznice', 'hotel'],
    videno: Record<string, number> = {};
  for (const c of CITIES.filter(c => c.id !== 'moskva')) {
    const jsou = (b: any) => DOMY.includes(b.kind);
    const { G } = nova(c.id, 4242),
      E = G.city;
    if (!E.blds.some((b: any) => jsou(b) && b.kind !== 'hotel' && b.kind !== 'gastronom') && c.id.length % 5) continue;
    S.svit = { [c.id]: 1 };
    S.pov = { ['m:' + c.id]: 60 };
    G.view = { mask: new Uint8Array(E.lvl.w * E.lvl.h * 4).fill(255) };
    for (const b of E.blds) S.cities[c.id].houses[b.id + '/0'] ??= { known: 1 } as any;
    const ted = cile(c.id),
      L = rady(G, c.id);
    for (const d of new Set<string>(E.blds.filter(jsou).map((b: any) => b.kind))) {
      const po = cile(c.id, { druh: d }),
        co = { gastronom: 'jidlo', kotelna: 'teplo', kasarna: 'strach', veznice: 'strach', hotel: 'lide' }[d] as 'strach',
        lip = Math.abs(po[co].v - ted[co].v),
        r = L.find(q => q.dum !== undefined && E.blds.find((b: any) => b.id === q.dum).kind === d);
      if (lip < 2) continue;
      // v seznamu je nejvýš sedm rad a dvě na jedno číslo: vypadnout smí jen pro lepší
      const plno = L.length >= 7 || L.filter(q => q.co === co).length >= 2;
      over(r || plno, `${c.id}: ${d} by ${co} zlepšil o ${lip}, ale rada chybí (${L.map(q => q.t)})`);
      if (!r) continue;
      videno[d] = (videno[d] || 0) + 1;
      if (r.co === co) over(r.o === lip && r.cil[1] === po[co].v, `${c.id}: ${d} slibuje ${r.o}, zlepší ${lip}`);
    }
  }
  for (const d of ['kasarna', 'kotelna', 'hotel']) over(videno[d] > 2, `${d}: rada se ukázala jen ${videno[d] || 0}×`);
}
konec();
