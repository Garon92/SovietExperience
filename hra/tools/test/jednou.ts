// Všechno se stane právě jednou: rána i odveta, noc doma, denní příjem, platba za trať a stěhování vlastních věcí.
// Zkouší se obě strany každé hranice: poledne, 45. den cesty, dveře vlastního bytu, zavřené dveře v boji.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { Fight } from '../../src/game/combat';
import { Efekty } from '../../src/game/efekty';
import { SPD } from '../../src/game/units';
import { POV, SCH } from '../../src/data/postava';
import { DOSAH_HODU, TRIK } from '../../src/data/boj';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { KRAJOVE } from '../../src/data/krajove';
import { semeno } from '../../src/data/mista';
import { naUseku } from '../../src/data/zastavky';
import * as SIT from '../../src/data/situace';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { audio } from '../../src/audio/audio';
import { E_WALL, Level } from '../../src/world/level';
import { Floor, obrys } from '../../src/world/interior';
import { uc, vezmi } from '../../src/game/vyvoj';
import { jmenovana } from '../../src/game/nalezy';
import { cestuj, objev, prestup } from '../../src/game/cestuj';
import { odlozNaCestu, planCesty, vratZCesty } from '../../src/game/doprava';
import { cenaUseku, klicTrati, naPraci, opravUsek, opraveno, poKolejich, rozbiteNa, useky } from '../../src/game/koleje';
import { drzi, kdyPrijde, nastavTah, pamet, panDomova, tahNoci, vzalStroj } from '../../src/game/pani';
import { nocT } from '../../src/game/tma';
import { zaNoci } from '../../src/game/noc';
import { rublu } from '../../src/game/zastavky';
import { odpovedi } from '../../src/game/tahy';
import { sanceV, smi } from '../../src/game/rezie';
import { NADRZ, dolej, proud, topeni, zatop } from '../../src/game/stanice';
import { planSteh, prestehuj } from '../../src/game/stehovani';
import { odjinud, prinesl } from '../../src/game/dalsikraj';
import { kOdneseni, pridaUtulna } from '../../src/game/zarid';
import { vratSkryte } from '../../src/game/pamet';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, kusy, add, has, dayN, maxAp, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 40 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = audio.svit = audio.slavnost = audio.hlas = bez as any;
SPD.sim = true;
(globalThis as any).innerHeight = 800;
// obrazovka, která všechno přijme a nic neukáže
const nikdo: any = new Proxy(function () {}, {
  get: (_, k) =>
    k === Symbol.toPrimitive
      ? () => ''
      : k === Symbol.iterator
        ? () => [][Symbol.iterator]()
        : k === 'length'
          ? 0
          : k === 'isConnected'
            ? false
            : k === 'then'
              ? undefined
              : nikdo,
  set: () => true,
  apply: () => nikdo
});
(globalThis as any).document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => nikdo,
  body: nikdo
};
const sklad = new Map<string, string>();
(globalThis as any).localStorage = {
  setItem: (k: string, v: string) => sklad.set(k, v),
  getItem: (k: string) => sklad.get(k) ?? null,
  removeItem: (k: string) => sklad.delete(k)
};
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function nova(id = 'saratov', seed = 123457) {
  setS(null as any);
  semeno(seed);
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } } as any;
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 1440 * 17 + 477;
  delete (S as any).uvod;
  Object.assign(S, {
    inv: [],
    store: [],
    eq: {},
    parta: [],
    zamky: [],
    umi: [],
    uc: [],
    vyz: [],
    rub: 10000,
    dluhy: [],
    auta: [],
    zver: [],
    volby: []
  });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], morning: [], rozbiteLampy: [], sacks: [] },
      ...{ floor: null, mode: 'volno', lock: false, xpBody: 0, e: { scene: { add: bez }, shake: 0 }, view: { rechunk: bez, prestav: bez }, yv: {} },
      me: { x: 1, z: 1, px: 1.5, pz: 1.5, path: [], play: bez, face: bez, place: bez, at: bez, goto: bez, head: null },
      ...{ hrozi: () => null, fireNear: () => false, isHome: () => false, naDvore: () => false, power: () => 1, windows: () => 0 },
      ...{ spraviSam: () => 0, catchUp: () => '', tok: () => [0, 0, 0], basePpm: () => 1, get: bez, spust: bez, dim: async () => {} },
      ...{ yspeed: Game.prototype.yspeed, occZaklad: (Game.prototype as any).occZaklad, night: Game.prototype.night },
      ...{ count: Dvur.prototype.count, can: Dvur.prototype.can, pay: Dvur.prototype.pay },
      act: (_: any, __: any, f: any) => f(),
      fade: (f: any) => f(),
      load() {
        G.c = S.cities[S.city];
        G.city = postav(G.c, true);
        G.yard = new Yard(G.c, G.city);
      },
      xp: (x: number) => (G.xpBody += x),
      pass: (m: number) => (S.t += m),
      ui: { toast: (t: string) => zpravy.push(t), cur: '' }
    };
  V.ui.win = () => nikdo;
  for (const k of ['float', 'hud', 'banner', 'close', 'news', 'vyklid', 'odsun', 'zapisnik', 'ctvrt']) V.ui[k] = bez;
  for (const k of ['look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'oblecParty', 'pustDruha', 'bags', 'save', 'packSeen'])
    V[k] = bez;
  for (const k of ['smenaUlice', 'prekresli', 'outLamps', 'solids', 'lit', 'naUlici', 'okoliDvora', 'enterFloor', 'jump']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, zpravy };
}

const presun = (G: any, id: string) => {
  objev(id);
  prestup(G, id, S.t);
};
const pravy = globalThis.setTimeout,
  tik = globalThis.setInterval;
(globalThis as any).setInterval = (f: () => void) => tik(f, 1);
(globalThis as any).setTimeout = (f: () => void) => pravy(f, 0);

// ═════════ boj: na rovné ploše 20 × 7, s dveřmi mezi sloupci 2 a 3 ═════════
function boj() {
  const { G } = nova('vorkuta', 171995),
    zapis: string[] = [];
  Object.assign(S, { t: 720, hold: 'zbran', stats: {}, hp: 100 });
  Object.assign(G, { floor: null, sees: () => true, night: () => 0, calm: bez, hurt: (Game.prototype as any).hurt, skryte: [], mode: 'boj' });
  Object.assign(G, { drop: bez, music: bez, killed: bez, zahnan: bez, opened: () => true });
  G.ui.dead = G.ui.flash = G.ui.combat = G.ui.odsun = bez;
  G.ui.float = (_: any, t: string) => zapis.push(t);
  G.ui.banner = (t: string) => zapis.push(t);
  G.c.pasti = [];
  G.lvl = new Level('patro', 0, 0, 20, 7);
  const dist = function (this: any, v: any) {
      return Math.max(Math.abs(this.x - v.x), Math.abs(this.z - v.z));
    },
    telo = { side: 'ja', st: 'klid', fx: {}, path: [], play: bez, face: bez, anim: async () => {}, dist, y: 0 };
  Object.assign(G.me, telo, { x: 2, z: 3, fx: {}, a: { look: { kind: 'clovek' } }, goto: bez });
  const plocha = { count: 0, setMatrixAt: bez, instanceMatrix: {}, removeFromParent: bez, traverse: bez, dispose: bez },
    ef: any = { vKouri: () => false, vOhni: () => false };
  for (const k of ['zrusPlan', 'plan', 'kolo', 'ohen', 'zar', 'kour', 'vybuch', 'konec']) ef[k] = bez;
  const f: any = Object.assign(Object.create(Fight.prototype), {
    ...{ G, ef, tiles: plocha, kruhy: plocha, tring: plocha, my: false, ap: 9, mates: [], foes: [], down: [], round: 1, zuri: new Set() },
    ...{ used: new Set(), calc: bez, radKolo: {}, reach: new Map(), part: 'telo', sipky: 0, cd: 0, far: 0, stejne: 0, marne: 0, stav0: '', klid: 0 },
    ...{ blood: bez, hluk: bez }
  });
  G.F = f;
  f.occ = (x: number, z: number) => G.units.some((u: any) => u.st !== 'mrtvy' && u.x === x && u.z === z);
  f.partak = (x: number, z: number) => f.mates.find((u: any) => u.st !== 'mrtvy' && u.x === x && u.z === z);
  f.plno = (x: number, z: number) => f.occ(x, z) && !f.partak(x, z);
  const postav1 = (id: string, x: number, z = 3): any => {
      const d = FOES[id],
        u: any = { ...telo, x, z, px: x, pz: z, side: 'zly', st: 'zly', fx: {}, path: [], k: 1, mor: 75, hp: d.hp, max: d.hp, foe: d, D: 1 };
      Object.assign(u, {
        id: 'e' + G.units.length,
        a: { look: d.look[0] },
        uhnul: 0,
        elite: 0,
        slow: 0,
        vis: true,
        spd: 3,
        goto: ([p]: any) => ([u.x, u.z] = p)
      });
      G.units.push(u);
      f.foes.push(u);
      return u;
    },
    parta = (x: number, z: number): any => {
      const u: any = {
        ...telo,
        x,
        z,
        px: x,
        pz: z,
        side: 'parta',
        fx: {},
        path: [],
        hp: 80,
        max: 80,
        crew: { id: 'p', name: 'Jan', lvl: 3, eq: {} },
        a: { look: {} }
      };
      f.mates.push(u);
      return u;
    };
  return { G, f, zapis, postav: postav1, parta };
}
const umi = (id: string) => (uc(SCH[id].d as any, SCH[id].at - S.dov[SCH[id].d]), vezmi(id));

// ——— odveta: napřed rána, potom odveta, konec boje jednou a uloží se to, co opravdu je ———
const silaci = ['medved', 'vlk', 'gopnik', 'rvac', 'maroder'].filter(id => FOES[id]);
for (const id of silaci)
  for (const druhy of [true, false])
    for (const hp of [1, 90]) {
      const { G, f, postav: p, zapis } = boj(),
        u = p(id, 3),
        rany: string[] = [],
        ulozeno: number[] = [];
      if (druhy) p(id, 9, 6);
      S.inv.push(jmenovana('jantar')!);
      Object.assign(S, { hp, dif: 1 });
      u.hp = 1;
      f.blow = async (a: any) => rany.push(a.st);
      f.sanceNa = () => 100;
      G.save = () => ulozeno.push(S.hp);
      await f.foeTurn(u);
      for (let i = 0; i < 20; i++) await new Promise(r => pravy(r, 0));
      const j = `${id}, ${druhy ? 'dva' : 'jeden'}, život ${hp}: `;
      over(!rany.includes('mrtvy'), j + 'mrtvý se ještě rozmáchl');
      // kdo se radši dal na útěk, ten se nerozmáchl a odveta nemá za co přijít
      if (!rany.length) {
        over(u.st !== 'mrtvy' && S.hp === hp, j + 'nerozmáchl se, a přesto někdo krvácí');
        continue;
      }
      if (hp === 1) over(!(S.stats.vyhry || 0), j + 'vyhrál, kdo tu ránu nepřežil');
      else {
        over(u.st === 'mrtvy' && rany.length === 1, j + `po odvetě ${u.st}, ran ${rany.length}`);
        over((S.stats.vyhry || 0) === (druhy ? 0 : 1), j + `výher ${S.stats.vyhry || 0}`);
        over(
          ulozeno.every(x => x === S.hp),
          j + `uloženo ${ulozeno}, doopravdy ${S.hp}`
        );
      }
    }

// ——— hody: komu ublíží, jak daleko a jak dlouho, z obou stran ———
const HODY = Object.values(ITEMS).filter(d => d.hod);
over(HODY.every(d => DOSAH_HODU[d.hod!] > 0) && HODY.length >= 6, 'některá lahev nemá dosah');
for (const d of HODY)
  for (const moje of [true, false])
    for (const schopnost of [false, true]) {
      const r = d.hod === 'plyn' && moje && schopnost ? 4.5 : DOSAH_HODU[d.hod!];
      for (const kde of [0, 1, 2, 3, 4, 5]) {
        const { G, f, postav: p, parta } = boj();
        if (schopnost) umi('chePlyn');
        Object.assign(S, { hp: 100 });
        S.eq.telo = mk('vatnik');
        const hazi = moje ? G.me : p('laborant', 19, 6),
          zly = p('gopnik', 10, 3),
          // hráč i parťák jsou od místa dopadu stejně daleko, každý z jiné strany
          pratel = parta(10 - kde, 3);
        Object.assign(G.me, { x: 10 + kde, z: 3 });
        zly.x = 10;
        zly.z = 3 + Math.min(3, kde);
        const dz = zly.z - 3,
          b = { hp: S.hp, o: S.eq.telo.o || 0, z: zly.hp, p: pratel.hp };
        f.harm = async (u: any, k: number) => void (u.hp -= Math.max(1, Math.round(k)));
        f.check = bez;
        await f.dopad(d, 10, 3, hazi);
        const j = `${d.cs} ${moje ? 'vlastní' : 'cizí'}, ${kde} m${schopnost ? ', s Plynem' : ''}: `,
          hrac = S.hp < b.hp || !!Object.keys(G.me.fx).length,
          nepritel = zly.hp < b.z || !!Object.keys(zly.fx).length,
          kamarad = pratel.hp < b.p || !!Object.keys(pratel.fx).length;
        if (d.hod === 'kour') over(!hrac && !nepritel, j + 'kouř zranil');
        else if (d.hod === 'kyselina') {
          over(hrac === (!moje && kde <= r), j + `hráč ${hrac}`);
          over(nepritel === (moje && dz <= r), j + `soupeř ${nepritel}`);
          over(kamarad === (!moje && kde <= r), j + `parťák ${kamarad}`);
          over(S.eq.telo.o! > b.o === (!moje && kde <= r), j + 'opotřebení výstroje nesedí');
        } else {
          over(hrac === kde <= r, j + `hráč ${hrac}, dosah ${r}`);
          over(nepritel === dz <= r, j + `soupeř ${nepritel}, dosah ${r}`);
          if (!moje) over(kamarad === kde <= r, j + `parťák ${kamarad}, dosah ${r}`);
        }
        if (d.hod === 'zar' && kde <= r) {
          // cizí světlice musí zkazit celý příští tah, vlastní zbytek toho svého
          f.ubyva(G.me);
          over(!!G.me.fx.oslepen === !moje, j + 'na začátku tahu ' + (G.me.fx.oslepen ? 'slepý' : 'vidí'));
          f.ubyva(G.me);
          over(!G.me.fx.oslepen, j + 'slepota nepřešla');
        }
      }
    }
// kruh na zemi ukazuje opravdový dosah
for (const id in FOES) {
  if (!FOES[id].hod) continue;
  const { G, postav: p } = boj(),
    u = p(id, 11);
  umi('chePlyn');
  let R0 = 0;
  G.e.scene.add = (o: any) => void (R0 = o.geometry.parameters.innerRadius);
  u.plan = { t: 'hod', x: 5, z: 3 };
  new Efekty(G).plan(u);
  over(Math.abs(R0 - DOSAH_HODU[ITEMS[FOES[id].hod!].hod!]) < 1e-6, `${id}: kruh ${R0}, dosah ${DOSAH_HODU[ITEMS[FOES[id].hod!].hod!]}`);
}
// ——— skok: přes zavřené dveře ani zeď nekousne, otevřenými ano ———
for (const id of Object.keys(TRIK).filter(k => TRIK[k] === 'skok' && FOES[k]))
  for (const otevrene of [true, false]) {
    const { G, f, postav: p } = boj(),
      L = G.lvl,
      d: any = { x: 3, z: 3, id: 'd', side: 'W', kind: 'vnitrni', flat: 1, open: true, lock: 0 };
    for (let z = 0; z < L.h; z++) L.setEdge(3, z, 'W', E_WALL);
    L.doors.push(d);
    const F: any = { lvl: L, setDoor: Floor.prototype.setDoor };
    F.setDoor(d, otevrene);
    const u = p(id, 6);
    let ran = 0;
    f.udri = async () => void ran++;
    const dal = await f.skoc(u, { x: 2, z: 3 });
    over(ran === (otevrene ? 1 : 0) && dal === otevrene, `${id}, dveře ${otevrene ? 'otevřené' : 'zavřené'}: ran ${ran}, bojuje dál ${dal}`);
  }

// ═════════ cesty: každý den, každá noc a každá platba jednou ═════════
function vorkuta() {
  const o = nova('vorkuta', 171995),
    { G } = o;
  Object.assign(S, { t: 8 * 1440 + 1200, lvl: 6, dif: 1 });
  S.stats.vanice = dayN();
  G.power = () => 1;
  G.opravLampy = G.fotoZnovu = bez;
  S.inv = [kusy('chleb', 20), kusy('voda', 10)] as any;
  S.store = [kusy('chleb', 90), kusy('uhli', 90)] as any;
  return o;
}
// ——— noční návštěva se započítá jednou, ať se dorazí kdykoliv ———
{
  const { G } = vorkuta(),
    P = planCesty(G, 'inta', null),
    min = Math.round(P.den * 1440);
  for (const prijezd of [30, 360, 719, 720, 721, 1200, 1439]) {
    const { G } = vorkuta(),
      c = G.c,
      k = panDomova(c)!;
    // dorazí 13. den v tuhle minutu; návštěva je noc předtím
    S.t = 12 * 1440 + prijezd - min;
    const noc = prijezd < 720 ? nocT(12 * 1440 + prijezd) : 11;
    nastavTah(c, 'tisi', noc);
    const at = kdyPrijde(c, noc),
      bylo = c.raid || 0;
    over(cestuj(G, planCesty(G, 'inta', null), bez) === 'ok', 'cesta do Inty');
    const ceka = at > S.t;
    over((c.raid || 0) - bylo === (ceka ? 0 : 1), `příjezd v ${prijezd}. minutě: návštěv ${(c.raid || 0) - bylo}, měla přijít v ${at - 12 * 1440}`);
    over(pamet(k).n === (ceka ? 0 : 1), `příjezd v ${prijezd}. minutě: pán si pamatuje ${pamet(k).n}`);
    // podruhé se ta samá noc nepočítá
    const t = S.t;
    if (!ceka) (zaNoci([]), over((c.raid || 0) - bylo === 1 && S.t === t, `příjezd v ${prijezd}. minutě: táž noc podruhé`));
  }
}
// krátká cesta přes poledne, bez půlnoci; a to, u čeho hráč ještě byl, se zpětně nedopisuje
for (const odchod of [30, 400]) {
  const { G } = vorkuta(),
    c = G.c;
  S.t = 12 * 1440 + odchod;
  nastavTah(c, 'tisi', nocT());
  const at = kdyPrijde(c, nocT());
  presun(G, 'inta');
  S.t = 12 * 1440 + 800;
  zaNoci([], true);
  const ma = at > 12 * 1440 + odchod ? 1 : 0;
  over((c.raid || 0) === ma, `odchod v ${odchod}. minutě, návštěva v ${at - 12 * 1440}: započítaných ${c.raid || 0}`);
}
// ——— do vánice nikdo nejde, ať je hráč doma, nebo ne, a ani když už mezitím přešla ———
for (const [od, delka, ma] of [
  [-600, 1500, 0],
  [-3000, 1200, 1],
  [300, 1500, 1]
])
  for (const skoncila of [false, true]) {
    const { G } = vorkuta(),
      c = G.c;
    nastavTah(c, 'dav', 14);
    const at = kdyPrijde(c, 14);
    presun(G, 'inta');
    const v = { od: at + od, do: at + od + delka, kr: 'sever' };
    if (skoncila) S.povan = { od: v.od, d: v.do, kr: 'sever' } as any;
    else S.van = { ...v, dal: 0, b: [] } as any;
    S.t = at + 1;
    over(!!kdyPrijde(c, 14) === !!ma, `vánice ${od} až ${od + delka} min kolem návštěvy: přijde ${!!kdyPrijde(c, 14)}`);
    zaNoci([]);
    over((c.raid || 0) === ma, `vánice ${od} min${skoncila ? ', už po ní' : ''}: návštěv ${c.raid || 0}`);
  }
// ——— denní příjem za každý den, ať je cesta jakkoliv dlouhá ———
{
  const z = useky()
      .flatMap(([a, b]) => naUseku(a, b))
      .find(q => q.typ === 'z_prejezd')!,
    cil = [44, 45, 46, 77];
  for (const dni of cil) {
    const kolik = (myto: boolean, casti: number) => {
      const { G } = vorkuta(),
        c = G.c;
      if (myto) S.zast = { [z.id]: 1 };
      S.rub = 0;
      S.t = 8 * 1440 + 600;
      const kam = ['inta', 'pecora'];
      for (let i = 0; i < casti; i++) {
        const m = kam[i % 2];
        objev(m);
        const P = planCesty(G, m, null);
        // stejná cesta, jen tak dlouhá, jak je potřeba
        P.den = dni / casti;
        P.jidlo = P.zima = 0;
        P.zk = 0;
        S.hp = 100;
        over(cestuj(G, P, bez) === 'ok', `cesta na ${dni} dní`);
      }
      return { rub: S.rub, bez: c.bez?.dni || 0 };
    };
    const a = kolik(false, 1),
      b = kolik(true, 1);
    over(b.rub - a.rub === dni * rublu(z), `${dni} dní: mýto ${b.rub - a.rub} ₽ místo ${dni * rublu(z)}`);
    over(b.bez === dni, `${dni} dní: doma prožitých ${b.bez}`);
    if (dni === 46) over(kolik(true, 2).rub - kolik(false, 2).rub === dni * rublu(z), 'rozdělená cesta vydělá jinak než celá');
  }
}
// ——— koleje: co zaplatila četa, to se cestou neplatí znovu, z obou konců a přes víc úseků ———
for (const [kam, obracene] of [
  ['inta', false],
  ['inta', true],
  ['pecora', false],
  ['pecora', true]
] as [string, boolean][])
  for (const cety of [0, 1, 2]) {
    const { G } = vorkuta();
    S.trate = [];
    const cesta = poKolejich('vorkuta', kam, false)!.L,
      U = rozbiteNa(cesta).slice(0, cety),
      od = obracene ? kam : 'vorkuta',
      cil = obracene ? 'vorkuta' : kam;
    if (obracene) presun(G, kam);
    S.auta = [{ id: 'a', t: 'drezina', kde: od, st: 100, up: [], nak: [] }] as any;
    S.parta = [{ id: 'c', name: 'Jana', lvl: 2, job: 'hlida', mood: 1, eq: {}, dov: {} }] as any;
    for (const i of ['ocel', 'prkna', 'hrebiky', 'kolej', 'kanystr', 'drevo', 'chleb']) add(S.store, kusy(i, 900));
    const ma = () => ['ocel', 'prkna', 'hrebiky'].map(i => has(S.cities[od].sklad || S.store, i) + has(S.inv, i)),
      vse = rozbiteNa(cesta);
    let zaplaceno = 0;
    for (const [a, b] of U) if (opravUsek(a, b) === 'ok') zaplaceno++;
    const prace = U.filter(([a, b]) => naPraci(a, b)),
      P = planCesty(G, cil, S.auta[0] as any);
    over(!P.oprava?.U.some(([a, b]) => naPraci(a, b)), `${od} → ${cil}: v plánu je i úsek, na kterém dělá četa`);
    over(
      (P.oprava?.U.length || 0) === vse.length - prace.length,
      `${od} → ${cil}, čet ${zaplaceno}: v plánu ${P.oprava?.U.length || 0} úseků z ${vse.length}`
    );
    over(!P.chybi || !naPraci(...P.chybi) || prace.length === vse.length, `${od} → ${cil}: mapa nabízí úsek, který už se spravuje`);
    const pred = ma(),
      klic = ['ocel', 'prkna', 'hrebiky'],
      cena = klic.map(i => (P.oprava?.U || []).reduce((q, [a, b]) => q + (cenaUseku(a, b).co.find(x => x[0] === i)?.[1] || 0), 0));
    over(!P.ne && cestuj(G, P, bez) === 'ok', `${od} → ${cil}: ${P.ne || 'nejede'}`);
    const po = ma();
    // ocel se smí dát i kolejnicemi, prkna a hřebíky jen kus za kus
    for (const i of [1, 2])
      over(Math.abs(pred[i] - po[i] - cena[i]) <= 3, `${od} → ${cil}, čet ${zaplaceno}: ${klic[i]} ubylo ${pred[i] - po[i]} místo ${cena[i]}`);
    over(
      (P.oprava?.U || []).every(([a, b]) => opraveno(a, b)),
      `${od} → ${cil}: spravený úsek nejezdí`
    );
  }

// ——— výstroj z domova jde s sebou a zpátky ji hráč má ———
for (const kde of ['nikde', 'batoh', 'sklad', 'auto'] as const) {
  const { G } = vorkuta(),
    vec = ['lyze', 'spacak', 'zapalky', 'varic', 'udice', 'kompas'],
    A: any = { id: 'u', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] };
  S.auta = [A];
  S.t = 8 * 1440 + 600;
  const L = kde === 'batoh' ? S.inv : kde === 'sklad' ? S.store : A.nak;
  if (kde !== 'nikde') for (const i of vec) L.push(mk(i));
  const soucet = () => vec.map(i => has(S.inv, i) + has(S.cities.vorkuta.sklad || S.store, i) + has(A.nak, i)).join(),
    pred = soucet(),
    P = planCesty(G, 'inta', null);
  over(P.vyst.length > 3 === (kde !== 'nikde'), `výstroj ${kde}: počítá se s ${P.vyst}`);
  // cesta, ze které nakonec sešlo, nic nezdvojí ani neztratí
  odlozNaCestu(P);
  vratZCesty();
  over(soucet() === pred, `výstroj ${kde}: po zrušené cestě ${soucet()}`);
  over(cestuj(G, P, bez) === 'ok' && soucet() === pred, `výstroj ${kde}: po cestě ${soucet()} místo ${pred}`);
  over(
    P.vyst.every(i => has(S.inv, i) === 1),
    `výstroj ${kde}: v batohu chybí`
  );
  const Z = planCesty(G, 'vorkuta', null);
  over(Math.abs(Z.den - P.den) < 0.02 * P.den, `výstroj ${kde}: tam ${P.den.toFixed(2)} dne, zpátky ${Z.den.toFixed(2)}`);
}

// ═════════ odvezený stroj: od termínu se vrací sám a výkupné nikdo nechce ═════════
for (const obsazeno of [false, true])
  for (const [t, zpet] of [
    [7, false],
    [8, true],
    [11, true]
  ] as [number, boolean][]) {
    const { G } = vorkuta(),
      c = G.c,
      k = panDomova(c)!,
      Y = G.yard;
    G.zpet = Dvur.prototype.zpet;
    G.solids = bez;
    let m: any;
    for (let z = 8; z < Y.E.h - 4 && !m; z++) for (let x = 8; x < Y.E.w - 4 && !m; x++) if (!Y.why('pec', x, z)) m = Y.put('pec', x, z);
    const peci = () => c.yard!.m.filter((q: any) => q.k === 'pec').length;
    c.yard!.m = c.yard!.m.filter((q: any) => q !== m);
    Y.index();
    vzalStroj(k, m, 'Pec');
    const noc = nocT();
    presun(G, 'inta');
    if (obsazeno) c.yard!.m.push({ ...m, id: 9999, k: 'sklad' });
    S.t = (noc + t) * 1440 + 800;
    over(!!drzi(k).length === !zpet, `noc ${t}: výkupné ${drzi(k).length ? 'chce' : 'nechce'}`);
    presun(G, 'vorkuta');
    over((pamet(k).ma || []).length === (zpet ? 0 : 1), `noc ${t}, místo ${obsazeno ? 'zabrané' : 'volné'}: po návratu ${pamet(k).ma?.length}`);
    if (!obsazeno) over(peci() === (zpet ? 1 : 0), `noc ${t}: pecí ${peci()}`);
  }

// ═════════ šance dvora je v hlavičce i na tlačítku stejná a bez peněz se nesmlouvá ═════════
{
  const { G } = vorkuta();
  for (const ste of [1, 4, 9])
    for (const kde of ['doma', 'venku', 'daleko'] as const)
      for (const p of [12, 38, 77]) {
        S.a.ste = ste;
        const o = odpovedi({ G, k: panDomova(G.c), t: 'tisi', p, cena: 40, konec: bez, dvur: () => '' } as any, null, kde).find(v => v.dvora);
        over(o && sanceV(o).p === p, `štěstí ${ste}, ${kde}: hlavička ${p} %, tlačítko ${o && sanceV(o).p} %`);
      }
  const [, s] = odpovedi({ G, k: panDomova(G.c), t: 'posel', p: 50, cena: 40, konec: bez } as any, null);
  for (const [rub, ok] of [
    [0, false],
    [19, false],
    [20, true]
  ] as [number, boolean][]) {
    S.rub = rub;
    over(smi(s, G, 'dvur' as any).ok === ok, `smlouvání o 20 ₽ s ${rub} ₽ v kapse`);
  }
}
// kdo za úspěch něco zaplatí a něco za to dostane, ten to musí mít; loupež je něco jiného
{
  const vid = new Set<any>();
  let V = 0;
  const projdi = (x: any, kudy: string) => {
    if (!x || typeof x !== 'object' || vid.has(x)) return;
    vid.add(x);
    if (typeof x.cs === 'string' && typeof x.p === 'number' && x.ok) {
      V++;
      const f = x.ok;
      if (f.rub < 0 && (f.give || f.fce || f.loot || f.kod || f.vz > 0))
        over((x.rub || x.az || 0) >= -f.rub, `${kudy} „${x.cs}“: ${f.rub} ₽ jde i bez peněz`);
    }
    for (const k in x) projdi(x[k], kudy.length > 60 ? kudy : kudy + '.' + k);
  };
  projdi(SIT, 'situace');
  over(V > 500, `prošlo jen ${V} voleb`);
}

// ═════════ kamna: jedna dávka hoří stejně, ať přiloží kdokoliv ═════════
for (const [van, ut] of [
  [false, false],
  [true, false],
  [true, true]
])
  for (const i of ['uhli', 'drevo', 'vorkut']) {
    const dave = (rucne: boolean) => {
      const { G } = vorkuta();
      G.c.stations.kamna = 1;
      const { b, sec, floor } = G.c.base;
      Object.assign(G, { floor: { b: { id: b }, sec, f: floor }, isHome: () => true });
      S.inv = [];
      S.store = [kusy(i, 1)] as any;
      S.t = 10 * 1440;
      G.c.topi = 0;
      if (van) S.van = { od: S.t - 60, do: S.t + 3000, kr: 'sever', dal: 0, b: [], ut } as any;
      const t = S.t;
      if (rucne) zatop(G);
      else ((S.t += 1), topeni(G, 1));
      return Math.round((G.c.topi || 0) - t);
    };
    over(
      Math.abs(dave(true) - dave(false)) <= 1 && dave(true) > 60,
      `${i}${van ? ', vánice' : ''}${ut ? ', utěsněno' : ''}: ručně ${dave(true)}, samo ${dave(false)}`
    );
  }
// ═════════ agregát: co je v nádrži, jede s ním ═════════
for (const vCili of [0, 1])
  for (const [a, b] of [
    [4, 0],
    [3, 3],
    [4, 4],
    [0.5, 2],
    [0, 0]
  ]) {
    if (!vCili && b) continue;
    const { G } = vorkuta();
    S.trate = [klicTrati('vorkuta', 'inta')];
    S.auta = [{ id: 'v', t: 'parni', kde: 'vorkuta', st: 100, up: [], nak: [], vag: [{ t: 'zavazadlovy', id: 'z' }] }] as any;
    S.parta = [{ id: 'c', name: 'Jana', lvl: 2, job: 'hlida', mood: 1, eq: {}, dov: {} }] as any;
    S.store = [kusy('uhli', 200), kusy('chleb', 80)] as any;
    presun(G, 'inta');
    const I = S.cities.inta,
      E = postav(I, true);
    I.base = E.home!;
    I.own = [[I.base.b, I.base.sec, I.base.floor, I.base.flat].join('/')];
    I.houses = { [I.base.b + '/' + I.base.sec]: { mine: true, klid: 90 } } as any;
    (S.moc as any).osady.inta = { kdo: 'Jan', den: 1 };
    if (vCili) ((I.stations.generator = 1), (I.benz = b));
    presun(G, 'vorkuta');
    G.placeStation = () => true;
    G.c.stations.generator = 2;
    G.c.benz = a;
    const P = planSteh(G, 'inta', { bez: ['sklad'] as any }),
      kan = () => has(S.store, 'kanystr') + has(S.inv, 'kanystr') + has(S.cities.vorkuta.sklad || [], 'kanystr'),
      pred = kan(),
      v = P.ne ? null : prestehuj(G, P);
    over(v, `stěhování s agregátem: ${P.ne || 'neproběhlo'}`);
    if (!v) continue;
    const c = S.cities.inta,
      dni = (c.benz || 0) + (kan() - pred) * NADRZ;
    // benzínu je v cíli přesně tolik, kolik ho bylo v obou nádržích; půlka dne je jen značka, že dnešek ještě doběhne
    const cel = (x: number) => (x < 1 ? 0 : x);
    over(
      c.stations.generator === 2 && Math.abs(cel(c.benz || 0) + (kan() - pred) * NADRZ - cel(a) - cel(b)) < 1e-6,
      `agregát ${a} + ${b} dne: v cíli ${dni}`
    );
    over((c.benz || 0) <= NADRZ && !S.cities.vorkuta.benz, `agregát ${a} + ${b}: v nádrži ${c.benz}, ve starém domově ${S.cities.vorkuta.benz}`);
    over(proud(c) > 1 === a + b > 0, `agregát ${a} + ${b}: ${proud(c) > 1 ? 'běží' : 'stojí'}`);
    if (a + b >= 1) over(dolej(c), `agregát ${a} + ${b}: druhý den stojí`);
  }

// ═════════ světelná mapa: všechno, co přijelo najednou, se rozsvítí najednou ═════════
{
  const { G } = vorkuta(),
    A: any = { id: 'u', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] },
    K = KRAJOVE.filter(k => k.kraj !== 'sever').slice(0, 5);
  void G;
  S.auta = [A];
  K.forEach((k, i) => (i < 3 ? A.nak : i < 4 ? S.inv : S.store).push(kusy(k.vec, 1)));
  const nove = prinesl();
  over(nove.length === 5 && odjinud() === 5, `z pěti krajů se zapsalo ${odjinud()}, ohlásilo ${nove.length}`);
  over(!prinesl().length && odjinud() === 5, 'podruhé se rozsvítilo něco navíc');
}

// ═════════ odnést domů: na výběr je všechno, co je na dosah, a útulno platí pro byt, kam to opravdu jde ═════════
for (const [doma, cekam] of [
  [[], [2, 1, 1]],
  [['televize'], [0, 1, 1]],
  [
    ['televize', 'kober_zed', 'kreslo'],
    [0, 0, 0]
  ]
] as [string[], number[]][])
  for (const poradi of [0, 1, 2]) {
    const { G } = vorkuta(),
      c = G.c,
      [b, sec, fl, flat] = c.own[0].split('/').map(Number),
      // koberec je hráči nejblíž, televize je za ním
      K = ['kober_zed', 'televize', 'kreslo'].map((k, i) => ({ k, x: 9 + [0, 1, 0.5][i], z: 5.5, ry: 0, seed: i + 1, room: 1 })) as any[],
      P = K.slice(poradi).concat(K.slice(0, poradi));
    c.puts = { [c.own[0]]: doma.map((k, i) => ({ k, x: 2 + i, z: 2, ry: 0, seed: 1, room: 0 })) as any };
    // druhý domov, kde nestojí nic: na jeho útulnu tady nezáleží
    S.dom = 'inta';
    (S.cities.inta as any) = { ...structuredClone(c), id: 'inta', puts: {}, komora: [] };
    G.floor = {
      ...{
        b: { id: b },
        sec,
        f: fl,
        puts: P,
        flats: [{ n: flat }, { n: flat + 1 }],
        rooms: [
          { id: 0, flat },
          { id: 1, flat: flat + 1 }
        ]
      },
      nabytek: () => P.map(q => ({ id: q.k, kind: q.k, room: q.room, cs: q.k, tbl: '', ...obrys(q) }))
    };
    G.lvl = { boxes: [], id: c.own[0].slice(0, c.own[0].lastIndexOf('/')) };
    G.visRooms = new Set([0, 1]);
    G.isHome = () => false;
    G.me = { ...G.me, moving: false, px: 9, pz: 6 };
    const L = kOdneseni(G),
      B = L.map(b => pridaUtulna(c, b.kind as string));
    over(L.length === 3, `na dosah jsou 3 kusy, nabízí se ${L.map(b => b.kind)}`);
    over([...B].sort().join() === [...cekam].sort().join(), `doma ${doma}: útulno ${B}, má být ${cekam}`);
    over(
      B.every((n, i) => !i || B[i - 1] >= n),
      `první není ten nejlepší: ${B}`
    );
  }
// ═════════ vlastní zbraň na zdi: ze schodů se „domů“ neodnáší a co už se ztratilo, to se vrátí ═════════
for (const k of ['zbran_zed', 'trofej', 'mapa_svaz', 'koutek'] as const) {
  const { G } = vorkuta(),
    c = G.c,
    byt = c.own[0],
    patro = byt.slice(0, byt.lastIndexOf('/')),
    [b, sec, fl, flat] = byt.split('/').map(Number),
    puska: St = { ...mk('sks'), q: 3, z: 11 },
    p: any = { k, x: 5.5, z: 5.5, ry: 0, seed: 3, room: 0, txt: 'sks|3', ...(k === 'zbran_zed' ? { vec: puska } : {}) },
    cizi: any = { k: 'pohovka', x: 9, z: 5.5, ry: 0, seed: 2, room: 1 },
    o = obrys(p);
  c.puts = { [byt]: [p] };
  G.floor = {
    ...{
      b: { id: b },
      sec,
      f: fl,
      puts: [p, cizi],
      flats: [{ n: flat }, { n: flat + 1 }],
      rooms: [
        { id: 0, flat },
        { id: 1, flat: flat + 1 }
      ]
    },
    nabytek: () => [p, cizi].map(q => ({ id: q.k, kind: q.k, room: q.room, cs: q.k, tbl: '', ...obrys(q) }))
  };
  G.lvl = { boxes: [], id: patro };
  G.visRooms = new Set([0, 1]);
  G.isHome = () => false;
  G.me = { ...G.me, moving: false, px: 5.5, pz: 6 };
  over(!kOdneseni(G).length, `${k}: ze schodů se nabízí odnést vlastní kus`);
  G.me = { ...G.me, px: 9, pz: 6 };
  over(kOdneseni(G)[0]?.kind === 'pohovka', `${k}: cizí gauč se už odnést nedá`);
  // tak to po sobě nechávala starší verze
  (c.gone ||= {})[`${patro}:${k}${o.x},${o.z}`] = 1;
  c.komora = [{ k, seed: 1 }];
  uloz(false);
  setS(zTextu(JSON.stringify(loadRaw())) as any);
  for (let i = 0; i < 2; i++) {
    vratSkryte();
    const d = S.cities.vorkuta;
    over(!Object.keys(d.gone || {}).length && !d.komora?.length, `${k}: ztracený kus se nevrátil na zeď`);
    if (k === 'zbran_zed') over(d.puts[byt][0].vec?.z === 11 && d.puts[byt][0].vec?.q === 3, 'zbraň přišla o náboje nebo kvalitu');
  }
}
void tahNoci;
console.log(`${n} situací, ${zle} vad`);
console.log(zle ? 'NEPROŠLO' : 'všechno jednou: v pořádku');
process.exit(zle ? 1 : 0);
