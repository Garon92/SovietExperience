// Než se hráč rozhodne, vidí pravdu: spánek se zraněním, večerní láhev, dveře vlaku, hrnec vedle svěřeného nákladu, čísla zvyků a co stojí v cestě
import { S, has, maxHp, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { JIDLA } from '../../src/data/kuchyne';
import { dejUc } from '../../src/game/ucinky';
import { slozky, uvar, uvarVic, zasoby } from '../../src/game/hrnec';
import { coDoplni, kolikDa } from '../../src/game/pouziti';
import { dopad, nedojede, planCesty } from '../../src/game/doprava';
import { naUseku } from '../../src/game/zastavky';
import { klicTrati, SPOJ, useky } from '../../src/game/koleje';
import { smery } from '../../src/ui/zastavka';
import { kartaT, potom, UCINEK } from '../../src/game/bonusy';
import { PERKS, type Mod } from '../../src/data/rules';
import { nabitoV } from '../../src/game/kram';
import { PROPS, propBox, stojiV, type PropDef, type PropKind } from '../../src/world/props';
import { drzi } from '../../src/game/dvory';
import { konec, nova, over, presun } from './svet';

const zak = (i: string, n: number, x: any = {}) =>
  ({ id: 'a' + i, typ: 'odvoz', i, n, z: 'vorkuta', kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z', ...x }) as any;

// ——— 1. kdo večer pije: otevřít okno Čas desetkrát nesmí nic vypít ani zapsat ———
for (const i of ['vodka', 'vino']) {
  const { G } = nova('vorkuta', 77) as any;
  S.str.push('pije');
  S.inv = [mk(i, 3)];
  S.t = 1440 * 3 + 18 * 60;
  S.dnes = {} as any;
  for (let k = 0; k < 10; k++) G.odhad(480, { bdi: true });
  over(!Object.keys(S.dnes || {}).length, `${i}: odhad si zapsal ${Object.keys(S.dnes || {})}`);
  over(has(S.inv, i) === 3, `${i}: odhad vypil ${3 - has(S.inv, i)}`);
}

// ——— 2. dveře vlaku, jízdenka i mapa: co zraněný nepřežije, tam neodjede; po ošetření ano ———
{
  let zakazu = 0;
  const { G } = nova('vorkuta', 4242) as any;
  for (const kam of ['inta', 'moskva', 'omsk', 'bratsk'])
    for (const hp of [5, 20, 60]) {
      S.uc = [];
      S.hp = Math.min(hp, maxHp());
      S.inv = [mk('chleb', 30)];
      const c = planCesty(G, kam, null);
      dejUc('krvaci', 600);
      const d = dopad(c),
        ne = nedojede(c);
      over(!!ne === d.hp >= S.hp, `${kam}, zdraví ${hp}: dveře „${ne}“, cesta vezme ${d.hp}`);
      if (ne) {
        zakazu++;
        over(!d.rany || /ošetři/.test(ne), `${kam}: neřekne, co s tím: „${ne}“`);
      }
    }
  over(zakazu > 2, `zákazů je málo: ${zakazu}`);
}

// ——— 2b. dveře na malých stanicích: oba směry, zraněný i ošetřený; zavřené tlačítko řekne proč ———
{
  const { G } = nova('vorkuta', 4242) as any,
    Z = useky()
      .flatMap(([a, b]) => naUseku(a, b))
      .filter(z => z.typ === 'z_stanice');
  S.zast = Object.fromEntries(Z.map(z => [z.id, 1])) as any;
  S.rub = 10000;
  S.trate = [...new Set(Z.map(z => klicTrati(z.a, z.b)))] as any;
  over(Z.length > 100, `stanic je málo: ${Z.length}`);
  let zavreno = 0;
  for (const z of Z)
    for (const rana of [true, false]) {
      presun(G, z.id);
      S.t = 9 * 1440 + 13 * 60 + 15;
      Object.assign(S, { hp: 38, uc: [], parta: [], inv: [], store: [], auta: [], food: 80, warm: 80 });
      if (rana) dejUc('krvaci', 180);
      const h = smery(G, z as any),
        tl = [...h.matchAll(/<button class="bt[^>]*data-jet="([^"]+)"[^>]*>/g)];
      over(tl.length === 2, `${z.id}: směrů ${tl.length}`);
      for (const [t, kam] of tl) {
        const c = planCesty(G, kam, SPOJ()),
          smi = !c.ne && dopad(c).hp < S.hp;
        over(
          !/ disabled/.test(t) === smi,
          `${z.id} → ${kam}, ${rana ? 'zraněný' : 'zdravý'}: tlačítko ${smi ? 'zavřené' : 'otevřené'}, cesta vezme ${dopad(c).hp} z ${S.hp}`
        );
        if (!c.ne && !smi) {
          zavreno++;
          over(/nepřežil/.test(h) && /ošetři/.test(h), `${z.id}: neřekne proč a co s tím`);
        }
      }
    }
  over(zavreno > 100, `zavřených směrů je málo: ${zavreno}`);
}

// ——— 3. hrnec: svěřené se nevaří ani nenabízí, vlastní stejného druhu ano, a zákazníkovi zbude všechno ———
{
  const DRUH = Object.values(ITEMS).filter(d => ['maso', 'ryba', 'koren', 'zrno'].includes(d.druh || '') && !d.slot);
  for (const d of DRUH)
    for (const svych of [0, 1, 7]) {
      const { G } = nova('vorkuta', 4242) as any;
      S.inv = [mk(d.id, 10 + svych), mk('sul', 9), mk('voda', 9), mk('varic', 1)];
      S.zak = [zak(d.id, 10, { u: [['batoh', 10]] })];
      const sv = drzi(S.inv, d.id);
      if (!sv) {
        over(false, `${d.cs}: zásilka se v téhle zkoušce nepočítá za svěřenou`);
        break;
      }
      const z = zasoby(G).find(q => q.i === d.id)!;
      over(z.n === svych && z.c === 10, `${d.cs}: do hrnce ${z?.n} a svěřeno ${z?.c}, čekal jsem ${svych} a 10`);
      const r = JIDLA.map(j => slozky(j, zasoby(G))).find(V => V?.includes(d.id));
      over(!!r === svych > 0 || !r, `${d.cs}: zápisník nabízí svěřené`);
      if (r) uvarVic(G, r, 10);
      over(has(S.inv, d.id) >= 10, `${d.cs}: ze svěřených zbylo ${has(S.inv, d.id)}`);
      over(!uvarVic(G, [d.id, d.id], 1) || has(S.inv, d.id) >= 10, `${d.cs}: ruční várka vzala svěřené`);
      if (svych > 1) continue;
      // kdo na várku svých nemá, tomu se nevaří vůbec: ani kvůli ní neubude palivo a čas
      S.store = [mk('drevo', 12), mk('uhli', 12)];
      Object.assign(G, { isHome: () => true, floor: { b: { id: G.c.base.b }, sec: G.c.base.sec, f: G.c.base.floor } });
      G.c.stations = { kamna: 2 };
      G.c.topi = 0;
      const pred = JSON.stringify([S.t, S.inv, S.store]);
      over(!uvar(G, [d.id, d.id]), `${d.cs}: uvařilo se ze svěřeného, svých ${svych}`);
      over(JSON.stringify([S.t, S.inv, S.store]) === pred, `${d.cs}: várka, která nebyla, něco stála`);
    }
}

// ——— 4. dva hrnce téhož jídla, jeden řídký a jeden vydatný: v rychlé nabídce jsou oba, stejné jen jednou ———
{
  const { G } = nova('vorkuta', 4242) as any;
  S.food = 5;
  const P = (n: number) => ({ i: 'esus', n: 1, u: ['gulas', String(n)] }) as any,
    f = (s: any) => kolikDa(G, s, 'food');
  for (const [A, B, kolik] of [
    [[P(30), P(60)], [], 2],
    [[P(30)], [P(60)], 2],
    [[P(60)], [P(30)], 2],
    [[P(40), P(40)], [P(40)], 1]
  ] as const)
    over(
      coDoplni(A as any, B as any, f, () => 0).L.length === kolik,
      `porce ${[...A, ...B].map((s: any) => s.u[1])}: voleb ${coDoplni(A as any, B as any, f, () => 0).L.length}, mají být ${kolik}`
    );
}

// ——— 5. zvyk po vybrané vlastnosti: čísla na kartě jsou přesně ta, která pak platí ———
{
  nova('vorkuta', 4242);
  for (const a of Object.keys(S.a) as (keyof typeof S.a)[])
    for (const p of PERKS.filter(p => !p.t)) {
      const puv = { ...S.a };
      S.a[a]++;
      const z = kartaT(p).map(x => x.z);
      S.perks[p.id] = (S.perks[p.id] || 0) + 1;
      const po = (Object.keys(p.m) as Mod[]).map(m => UCINEK[m].f());
      S.perks[p.id]--;
      if (!S.perks[p.id]) delete S.perks[p.id];
      S.a[a]--;
      over(JSON.stringify(puv) === JSON.stringify(S.a), 'vlastnost zůstala zvednutá');
      (Object.keys(p.m) as Mod[]).forEach((m, i) => {
        const x = m === 'quiet' ? Math.round(po[i] * 10) / 10 : Math.round(po[i]);
        over(z[i].includes(String(Math.abs(x)).replace('.', ',')), `${p.cs} po ${a}: karta „${z[i]}“, platí ${x}`);
      });
    }
  S.a.mrs = 60;
  over(/97 %, víc to nejde/.test(potom('lock', 15)), `strop zámku karta nepřizná: ${potom('lock', 15)}`);
}

// ——— 6. nabitá zbraň v batohu: kolik v ní je, to hráč uvidí ———
for (const d of Object.values(ITEMS).filter(d => d.mag && d.ammo)) {
  over(nabitoV({ i: d.id, n: 1, z: d.mag } as any) === d.mag, `${d.cs}: nabito se nepozná`);
  over(nabitoV({ i: d.id, n: 1 } as any) === 0 && nabitoV({ i: d.id, n: 1, z: 0 } as any) === 0, `${d.cs}: prázdná vypadá nabitá`);
}

// ——— 7. co stojí jen na podstavci nebo na sloupech, to překáží jen tam ———
for (const k of Object.keys(PROPS) as PropKind[]) {
  const d = PROPS[k] as PropDef;
  if (!d.jadro && !d.kraje && !d.podjezd) continue;
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const p = { k, x: 20 + (d.w % 2) / 2, z: 20 + (d.d % 2) / 2, ry },
      { x, z, w, h } = propBox(p);
    let n = 0;
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) n += +stojiV(p, i, j);
    over(n > 0 && n < w * h, `${d.cs}: překáží na ${n} z ${w * h} polí`);
    if (d.jadro) {
      over(n === d.jadro ** 2, `${d.cs}: podstavec má ${n} polí`);
      over(stojiV(p, Math.floor(p.x), Math.floor(p.z)), `${d.cs}: uprostřed se dá projít`);
      over(!stojiV(p, x, z) && !stojiV(p, x + w - 1, z + h - 1), `${d.cs}: pod konci křídel nejde projít`);
    }
  }
}
konec();
