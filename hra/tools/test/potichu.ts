// Výstřel slyší dům, ať střílí kdokoliv; kdo má být potichu, ten nestřílí. A metry v boji jsou ty, kterými se měří dostřel.
import { S, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { KOL_SPI } from '../../src/data/boj';
import { metru } from '../../src/game/units';
import { dosahZ } from '../../src/game/combat';
import { ROZKAZY, nastavRozkaz } from '../../src/game/rozkazy';
import { Fight } from '../../src/game/combat';
import { Hra } from '../../src/game/base';
import { boj, konec, over } from './svet';

const ZBRANE = Object.values(ITEMS).filter(d => d.cat === 'zbran' && d.ammo && d.dmg),
  P = Fight.prototype as any;
over(ZBRANE.length > 8, `střelných zbraní je jen ${ZBRANE.length}`);
/** Jeden tah parťáka se zbraní `i`; vrátí, čím bil a co se v domě stalo. */
async function tah(i: string, rozkaz: string, uzSeStrilelo = false) {
  const { G, f, postav, parta } = boj(),
    u = parta(3, 3),
    e = postav('vojak', 6),
    klid: number[] = [],
    bil: string[] = [],
    slysi: number[] = [];
  e.rad = 'ticho';
  e.hp = e.max = 9999;
  u.crew = { id: 'p', name: 'Jan', lvl: 3, eq: { zbran: mk(i, 1) }, dov: {} };
  nastavRozkaz(rozkaz as any);
  G.calm = (d: number) => klid.push(d);
  f.hluk = (n: number, od: any, dal: number) => slysi.push(dal);
  f.blow = async (_: any, __: any, d: any) => void bil.push(d.id);
  f.occ = () => false;
  f.hlucno = uzSeStrilelo;
  f.my = false;
  await P.mateTurn.call(f, u);
  return { klid, bil, slysi, zly: e.elite };
}
for (const d of ZBRANE) {
  const hluk = (d.noise || 0) > 6,
    po = await tah(d.id, 'sami'),
    ti = await tah(d.id, 'ticho'),
    uz = await tah(d.id, 'ticho', true);
  over(po.bil.includes(d.id), `${d.id}: parťák vůbec nevystřelil (${po.bil})`);
  over(po.klid.length === +hluk, `${d.id}, hluk ${d.noise}: klid domu se změnil ${po.klid.length}×`);
  over(po.slysi.length === +hluk, `${d.id}: okolí slyšelo ${po.slysi.length}×`);
  over(po.zly > 0 === hluk, `${d.id}: kdo chce ticho, má zlost ${po.zly}`);
  // rána party nesmí vzbudit víc než hráčova
  if (hluk) over(po.klid[0] < 0 && po.klid[0] > -d.noise! * 1.7 && po.slysi[0] < d.noise! * 0.75, `${d.id}: rána party budí víc než hráčova`);
  over(!ti.klid.length && !ti.zly, `${d.id}: s povelem Potichu dům slyšel ${ti.klid}`);
  over(!hluk || !ti.bil.includes(d.id), `${d.id}: s povelem Potichu přesto vystřelil`);
  over(hluk || ti.bil.includes(d.id), `${d.id}: tichou zbraň má používat i potichu`);
  over(uz.bil.includes(d.id) && !uz.klid.length, `${d.id}: když už se střílí, má se přidat a dům už to ví`);
}
over(
  ROZKAZY.some(r => r.id === 'ticho'),
  'povel Potichu v boji není'
);
nastavRozkaz('sami');

// ═════════ metry na kartě a dostřel ═════════
for (const d of ZBRANE)
  for (let x = 0; x <= 40; x++)
    for (const z of [0, 1, Math.round(x / 2), x]) {
      const a = { x: 0, z: 0 },
        b = { x, z },
        m = metru(a, b),
        dosah = dosahZ(d),
        dostane = Math.hypot(x, z) <= dosah;
      // co je podle karty v dostřelu, to se musí dát trefit, a blíž nikdy neleží nic, co trefit nejde
      over(m <= dosah === dostane || Math.ceil(dosah) !== dosah, `${d.id}: karta ${m} m, dostřel ${dosah}, skutečně ${Math.hypot(x, z).toFixed(2)}`);
    }

// ═════════ uspaný vynechá tolik tahů, kolik je napsáno ═════════
{
  const { f, postav } = boj(),
    u = postav('vojak', 6);
  u.fx.spi = KOL_SPI;
  let tahu = 0;
  while (u.fx.spi && tahu < 20) (P.ubyva.call(f, u), tahu++);
  over(tahu === KOL_SPI, `uspaný vynechal ${tahu} tahů, napsáno je ${KOL_SPI}`);
}

// ═════════ zdraví navíc odejde s výstrojí, ale převlékání samo nic neubere ═════════
{
  const { Game } = await import('../../src/game/game');
  const { G } = boj();
  G.dress = (Game.prototype as any).dress;
  G.look = () => ({});
  G.me.a.setLook = () => {};
  G.ui.hud = () => {};
  const helma = { ...mk('helma', 2), m: [['hp', 20]] } as any,
    jina = { ...mk('helma', 2), m: [['hp', 20]] } as any,
    { maxHp } = await import('../../src/core/state');
  S.eq = { hlava: helma } as any;
  const plno = maxHp();
  S.hp = plno;
  // výměna kus za kus: mezi tím je hlava holá, na konci zase plno
  delete (S.eq as any).hlava;
  G.dress();
  S.eq.hlava = jina;
  G.dress();
  await null;
  over(S.hp === plno, `výměna stejné helmy ubrala: ${S.hp} z ${plno}`);
  delete (S.eq as any).hlava;
  G.dress();
  await null;
  over(maxHp() < plno && S.hp === maxHp(), `bez helmy je ${S.hp} ze ${maxHp()}`);
  S.hp = 30;
  S.eq.hlava = jina;
  G.dress();
  await null;
  over(S.hp === 30, `oblečení léčí: ${S.hp}`);
}
void Hra;
konec();
