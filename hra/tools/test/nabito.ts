// Co je v zásobníku, patří hráči: při prodeji se vrátí, ze zakázky se samo nenabije. A cena platí pro kus, na kterém je napsaná.
import { S, has, it, mk, kusy } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import * as K from '../../src/game/kram';
import { Fight } from '../../src/game/combat';
import { ROZEBER_MIN, rozeber } from '../../src/game/dilna';
import * as D from '../../src/game/dilna';
import { boj, druhe, konec, nova, over } from './svet';

const ZBRANE = Object.values(ITEMS).filter(d => d.ammo && d.mag && d.slot);
over(ZBRANE.length > 6, `zbraní se zásobníkem je jen ${ZBRANE.length}`);
const novyKram = (m = S.city): any => {
  nova();
  S.kram = { m: m === 'tady' ? S.city : m, l: 2, c: {}, d: {}, dn: [0, 0], pr: {}, Z: [], pov: 50, den: 1 } as any;
  return S.kram;
};

// ═════════ prodej přes pult: náboje zůstanou, doma i když krám stojí jinde ═════════
for (const d of ZBRANE)
  for (const nabito of [0, 1, d.mag!])
    for (const jinde of [false, true]) {
      const k = novyKram('tady');
      if (jinde) {
        druhe('vorkuta');
        k.m = 'vorkuta';
      }
      const s = { ...mk(d.id, 1), z: nabito },
        sklad = () => (jinde ? S.cities.vorkuta.sklad! : S.store);
      k.Z = [s];
      const pred = has(sklad(), d.ammo!) + has(S.inv, d.ammo!);
      over(K.nabitoV(s) === nabito, `${d.id}: u pultu stojí nabito ${K.nabitoV(s)}, je tam ${nabito}`);
      over(K.prodano(k, s, 1, 500), `${d.id}: prodat nešlo`);
      over(
        has(sklad(), d.ammo!) + has(S.inv, d.ammo!) === pred + nabito,
        `${d.id} s ${nabito} náboji${jinde ? ' jinde' : ''}: vrátilo se ${has(sklad(), d.ammo!) - pred}`
      );
      over(!k.Z.length, `${d.id}: zbraň zůstala na regálu`);
    }
// stažená z regálu zůstane nabitá a náboje se nezdvojí
for (const d of ZBRANE) {
  const k = novyKram('tady'),
    s = { ...mk(d.id, 1), z: d.mag! };
  k.Z = [s];
  K.stahni(S.store, s, 1);
  over(S.store.find(x => x.i === d.id)?.z === d.mag && !has(S.store, d.ammo!), `${d.id}: stažením z regálu se změnily náboje`);
}

// ═════════ každý kus má svou cenu ═════════
for (const i of ['kalasnikov', 'helma', 'bunda', 'pacidlo'].filter(i => ITEMS[i]?.slot)) {
  const k = novyKram('tady'),
    [a, b, c] = [0, 30, 70].map(o => ({ ...mk(i, 1), o, jm: undefined }) as any);
  k.Z = [a, b, c];
  const pred = [a, b, c].map(s => K.cenaK(k, s));
  K.cenaVeci(k, b, -0.25);
  over(K.cenaK(k, b) < pred[1], `${i}: sleva se neprojevila`);
  over(K.cenaK(k, a) === pred[0] && K.cenaK(k, c) === pred[2], `${i}: sleva jednoho kusu platí i pro ostatní`);
  const po = K.cenaK(k, b);
  // prodá se první: sleva zůstane na svém kusu
  K.prodano(k, a, 1, 10);
  over(K.cenaK(k, b) === po && K.cenaK(k, c) === pred[2], `${i}: po prodeji prvního se sleva posunula`);
  K.stahni(S.store, b, 1);
  over(!S.store.some(s => s.cn != null), `${i}: cenovka odešla z krámu s věcí`);
}

// ═════════ náboje ze zakázky se samy nenabijí ═════════
for (const d of ZBRANE)
  for (const moje of [0, 3, 200]) {
    const { G, f } = boj(),
      w = { ...mk(d.id, 1), z: 0 },
      cizi = 40;
    S.eq = { zbran: w } as any;
    S.hold = 'zbran';
    S.inv = [kusy(d.ammo!, moje + cizi)];
    S.zak = [{ id: 'a', typ: 'odvoz', i: d.ammo!, n: cizi, kam: 'inta', pok: 100, do: 999 }] as any;
    G.F = f;
    const pred = has(S.inv, d.ammo!);
    (Fight.prototype as any).nabito.call(f, w);
    const vzal = pred - has(S.inv, d.ammo!);
    over(vzal <= moje, `${d.id}, vlastních ${moje}: do zásobníku šlo samo ${vzal}, z toho cizí`);
    over(has(S.inv, d.ammo!) >= cizi, `${d.id}: ze zásilky ${cizi} zbylo ${has(S.inv, d.ammo!)}`);
  }

// ═════════ rozebírání trvá tak dlouho, jak je napsané ═════════
for (const i of ['helma', 'bunda', 'kalasnikov'].filter(i => ITEMS[i]?.slot)) {
  const { G } = nova();
  G.poSmrti = () => false;
  const s = mk(i, 1);
  S.inv = [s];
  const t = S.t;
  if (!rozeber(G, s)) continue;
  over(S.t - t === ROZEBER_MIN, `${i}: rozebírání trvalo ${S.t - t} min, napsáno ${ROZEBER_MIN}`);
}

// ═════════ pojízdná dílna: co jde vyrobit na ulici, na to jde i zdokonalit ═════════
for (const st of [1, 2, 3])
  for (const dilna of [false, true])
    for (const doma of [false, true]) {
      const { G } = nova('vorkuta', 4242);
      G.poSmrti = () => false;
      S.umi = dilna ? ['mecDilna'] : [];
      G.c.stations.ponk = st;
      G.isHome = () => doma;
      G.floor = null;
      const s = mk('kalasnikov' in ITEMS ? 'kalasnikov' : 'helma', 1);
      s.q = 0;
      const cena = G.upCost(s).map(([i, n]: [string, number]) => kusy(i, n));
      S.inv = [s, ...cena];
      const jde = dilna && st > 1;
      over(G.stropDilny() > 0 === jde, `ponk ${st}, pojízdná ${dilna}, doma ${doma}: strop ${G.stropDilny()}`);
      over(!!G.upgrade(s) === jde, `ponk ${st}, pojízdná ${dilna}, doma ${doma}: zdokonalit ${jde ? 'nešlo' : 'šlo'}`);
      // mimo domov se na suroviny ze skladu nesahá
      if (!jde || doma) continue;
      const s2 = { ...mk(s.i, 1), q: 0 };
      S.inv = [s2];
      S.store = G.upCost(s2).map(([i, n]: [string, number]) => kusy(i, n));
      over(!G.upgrade(s2), `ponk ${st}: na ulici se platilo ze skladu doma`);
    }
void D;
void it;
konec();
