// Mezi rozhodnutím a výplatou se může stát cokoliv: hra se zavře, zabouchnou se dveře, přijde půlnoc nebo se hráč ocitne ve vlaku.
// Každé pravidlo se zkouší i z druhé strany: co fungovalo, musí fungovat dál.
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
import { casti, misto, semeno } from '../../src/data/mista';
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
import { smi } from '../../src/game/rezie';
import * as M from '../../src/game/moc';
import { ST5 } from '../../src/data/moc';
import { nastup } from '../../src/game/jizda-vlaku';
import { denTmy, okraj, zhasniMesto } from '../../src/game/tma';
import { stojiVTme } from '../../src/game/vliv';
import { trafVeCtvrti } from '../../src/game/svet';
import { korist } from '../../src/game/combat';
import { koupRegal, regal } from '../../src/game/obchod';
import { cenaMisky, doUctu, novyDen, ulozRance, zClovek } from '../../src/game/people';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, kusy, dayN, prizen, uber, zamkni } from '../../src/core/state';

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
      ...{ floor: null, mode: 'volno', lock: false, xpBody: 0, e: { scene: { add: bez }, shake: 0 }, view: { rechunk: bez }, yv: {} },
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

const nacti = () => (uloz(false), setS(zTextu(JSON.stringify(loadRaw())) as any));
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

const cekej = () => new Promise(r => pravy(r, 0));
/** Za kolik rublů jde jedna hromádka sama. */
const cena1 = (n: any, s: any, moje: boolean) => cenaMisky(n, [[s, s.n]], moje);

// ═════════ obchod mezi lidmi: tam a zpátky se nevydělá, vlastní zboží z cesty se vyplatí dál ═════════
{
  const { G } = nova('vorkuta', 171995);
  void G;
  // stejná jakost: porovnává se cena, ne štěstí na kvalitu
  const ks1 = (i: string, n: number) => ({ ...kusy(i, n), q: 1, n }) as any;
  const clovek = (trait: string, rysy: string[]): any => ({
    ...{ id: 'x', c: { id: 'cx', rysy, vz: 0, lvl: 3 }, trait, thr: 0, rub: 5000, goods: [], hot: {}, mood: 0, gave: 0, name: 'Oleg' }
  });
  let drazsi = 0;
  for (const trait of ['lakomy', 'poctivy', 'zoufaly', 'lhar', 'blazen', 'drsny', 'hodny'])
    for (const rysy of [[], ['opilec'], ['sberatel'], ['pobozny'], ['zimomrivy']])
      for (const i of ['vodka', 'chleb', 'ikona', 'zlato', 'kozich', 'ocel'])
        for (const thr of [-0.2, 0, 0.15]) {
          const n = clovek(trait, rysy),
            j = `${trait} ${rysy} ${i} ${thr}: `;
          n.thr = thr;
          let zisk = 0;
          // od něj, zpátky k němu a zase dokola, i po víc kusech
          for (const ks of [1, 3, 2]) {
            const s = ks1(i, ks);
            zisk -= cena1(n, s, false);
            doUctu(n, s, false);
            zisk += cena1(n, s, true);
            doUctu(n, s, true);
          }
          over(zisk < 0.01, j + `koupit a vrátit vynese ${zisk.toFixed(1)}`);
          // opačně: prodat mu své a vykoupit to levněji
          const m = clovek(trait, rysy),
            s = ks1(i, 2),
            cisty = clovek(trait, rysy);
          m.thr = cisty.thr = thr;
          over(Math.abs(cena1(m, s, true) - cena1(cisty, s, true)) < 1e-6, j + 'vlastní zboží ztratilo cenu');
          zisk = cena1(m, s, true);
          doUctu(m, s, true);
          zisk -= cena1(m, s, false);
          over(zisk < 0.01, j + `prodat a vykoupit vynese ${zisk.toFixed(1)}`);
          // kus navíc, který od něj není, se platí normálně
          const k = clovek(trait, rysy);
          k.thr = thr;
          doUctu(k, ks1(i, 1), false);
          const dva = cena1(k, ks1(i, 2), true),
            jeden = cena1(cisty, ks1(i, 1), true);
          over(dva >= jeden - 1e-6 && dva <= 2 * jeden + 1e-6, j + `dva kusy za ${dva}, jeden vlastní za ${jeden}`);
          if (cena1(cisty, ks1(i, 1), true) > cena1(cisty, ks1(i, 1), false)) drazsi++;
        }
  over(drazsi > 5, 'nikdo nekupuje dráž, než prodává: zkouška nic nehlídá');
}
// ——— co se dnes usmlouvalo, to dnes platí i po načtení a zítra se začíná znovu ———
for (const thr of [-0.1, 0.08]) {
  nova('vorkuta', 171995);
  const c: any = novyClovek('zz', rng(5), 'sever');
  S.lide = { zz: c } as any;
  const n = zClovek('u1', c, 77);
  Object.assign(n, { thr });
  n.hot.sml = 1;
  n.goods = [kusy('zlato', 1)];
  doUctu(n, kusy('zlato', 1), true);
  const cena = cena1(n, kusy('zlato', 1), false);
  ulozRance();
  const c2 = JSON.parse(JSON.stringify(c));
  S.lide = { zz: c2 } as any;
  const m = zClovek('u1', c2, 77);
  over(m.thr === thr && m.hot.sml === 1, `po načtení sleva ${m.thr} místo ${thr}, pokusů ${m.hot.sml}`);
  over(Math.abs(cena1(m, kusy('zlato', 1), false) - cena) < 0.01, 'po načtení je jiná cena');
  S.t += 1440;
  novyDen(m);
  over(!m.thr && !m.hot.sml && !m.ucet, `druhý den zůstalo ${m.thr}, ${m.hot.sml}`);
}
// ——— regál pro známé: každá frakce svůj díl, vyprodané se nevrátí ———
{
  nova('vorkuta', 171995);
  S.rub = 1e6;
  const pr = (a: number, k: number) => (S.pov = { 'f:armada': [0, 15, 36, 61][a], 'f:koop': [0, 15, 36, 61][k] }),
    klic = () => regal().L.map(x => x.f + ':' + x.s.i);
  pr(2, 3);
  if (prizen('koop') !== 3 || prizen('armada') !== 2) over(0, 'přízeň se v zkoušce nenastavila');
  const koop = klic();
  over(koop.length && koop.every(x => x.startsWith('koop')), 'kooperativa prodává ' + koop);
  pr(3, 3);
  const oba = klic();
  over(koop.every(x => oba.includes(x)) && oba.some(x => x.startsWith('armada')), 's armádou navíc je tam ' + oba);
  const x = regal().L.find(y => y.f === 'armada')!;
  pr(2, 3);
  over(koupRegal(null as any, x, { L: S.inv, max: Infinity } as any) === 'penize' && S.rub === 1e6, 'bez přízně armády šlo koupit její zboží');
  over(String(klic()) === String(koop), 'díl kooperativy se změnil');
  pr(3, 2);
  over(
    regal().L.every(y => y.f === 'armada'),
    'po ztrátě přízně kooperativa prodává dál'
  );
  // regál ze starší verze: díly se poznají podle věcí
  S.cities.vorkuta.regal = {
    den: dayN(),
    L: [
      { s: kusy('kozich', 1), c: 200 },
      { s: kusy('puska', 1), c: 300 }
    ]
  };
  over(String(klic()) === 'armada:puska', 'starý regál ukazuje ' + klic());
  S.cities.vorkuta.regal.L = [];
  pr(3, 3);
  over(!klic().length, 'vyprodaný regál se doplnil dřív než za tři dny');
  S.t += 3 * 1440;
  over(klic().length > 5, 'po třech dnech se regál nedoplnil');
}

// ═════════ směnka: platí, dokud není po všem ═════════
for (const kdo of ['dluznik', 'cizi']) {
  const { G } = nova('vorkuta', 171995);
  Object.assign(S, { smenky: [{ id: 's1', kdo: 'Igor', kolik: 160, za: 45, mesto: 'vorkuta', do: 90, key: '4/0/0/2' }], rub: 0 });
  const u: any = {
      id: 'n1',
      x: 3,
      z: 3,
      y: 0,
      a: { look: { kind: 'clovek' } },
      ry: 0,
      npc: { id: 'n1', name: 'Igor X', dluzi: kdo === 'dluznik' ? 'vorkuta/s1' : undefined }
    },
    f: any = { id: 'n1', a: { dispose: bez }, foe: FOES.lupic, crew: null, fx: {}, elite: 0 };
  G.units = [u];
  G.foe = () => f;
  G.fight = bez;
  G.c.met = {};
  G.naNoze(u);
  nacti();
  over(S.smenky?.length === 1, kdo + ': směnka zmizela dřív, než se začalo');
  over(!S.cities.vorkuta.met.n1 === (kdo === 'dluznik'), kdo + ': odešel hned, i když se ještě nebojovalo');
  if (kdo === 'dluznik') {
    f.hp = 0;
    korist(G, f);
    over(S.rub === 160 && !S.smenky?.length, `po výhře ${S.rub} ₽ a ${S.smenky?.length} směnek`);
    nacti();
    over(S.rub === 160 && !S.smenky?.length, 'po načtení se dluh vrátil');
  }
}

// ═════════ zámek platí na všechno, co se dává cizím ═════════
for (const cs of ['Dát chleba', 'Nalít vodku', 'Opravit pumpu'])
  for (const zam of [false, true]) {
    const { G } = nova();
    S.inv = [kusy('chleb', 3)];
    if (zam) zamkni(S.inv[0]);
    const o = smi({ cs, da: [['chleb', 1]] } as any, G, 'mesto' as any),
      cizi = cs !== 'Opravit pumpu';
    over(o.ok === !(zam && cizi), `${cs}, zámek ${zam}: ${o.ok}`);
  }
for (const zam of [false, true]) {
  const { G } = nova();
  S.inv = [kusy('chleb', 3)];
  if (zam) zamkni(S.inv[0]);
  over(smi({ cs: 'Pohostit', jid: 2 } as any, G, 'mesto' as any).ok === !zam, 'zamčené jídlo se rozdá');
}

// ═════════ ztráta nikdy nepřidá ═════════
for (const k of ['warm', 'nrg'] as const)
  for (const v of [0, 5, 18, 20, 50, 100])
    for (const [m, dno] of [
      [8, 20],
      [12, 18],
      [30, 5]
    ]) {
      nova();
      S[k] = v;
      uber(k, m, dno);
      over(S[k] <= v && S[k] >= Math.min(v, dno), `${k}: z ${v} po ztrátě ${m} je ${S[k]}`);
    }

// ═════════ proud, tma a města: stejně z ulice, z vlaku i z jiného kraje ═════════
const pridej = (m: string, kW = 0, svit = true) => {
  for (const id of casti(m)) {
    const c = zapomen.nove!(id, 322, 1, misto(id)!);
    c.trafo = (1 << trafVeCtvrti(id)) - 1;
    c.kwp = id === m ? kW : 0;
    S.cities[id] = c;
  }
  if (svit) S.svit[m] = 1;
  return S.cities[m];
};
const svet = () => {
  const o = nova('vorkuta', 171995);
  Object.assign(S, { svit: {}, pov: {}, t: 15 * 1440 + 600 });
  Object.assign(o.G, { checkGoals: bez, fotoZnovu: bez });
  return o;
};
// zaplacené vedení odjinud se po dostavbě krajské elektrárny neztratí
{
  const { G } = svet();
  pridej('tula', 240);
  presun(G, 'sumy');
  Object.assign(S.cities.sumy, { trafo: (1 << trafVeCtvrti('sumy')) - 1, kwp: 0 });
  for (const id of ['kyjev', 'charkov', 'pripjat']) pridej(id);
  S.moc.sef.ukraj = 1;
  S.moc.st.push({ id: 'elektrarna', m: 'charkov', f: 3, dano: {}, do: dayN() + 1 } as any);
  const v0 = M.rozsv(G, 'sumy');
  S.inv = v0.ved!.co.map(([i, m]: any) => kusy(i, m));
  over(!v0.jde && M.postavVedeni(G, 'sumy'), 'vedení nejde postavit');
  const v1 = M.rozsv(G, 'sumy');
  S.t += 1440;
  M.denMoci(G, []);
  const v2 = M.rozsv(G, 'sumy');
  over(v2.ved?.hotovo && v2.kw.ma > v1.kw.ma && v2.jde, `s vedením ${v1.kw.ma} kW, s elektrárnou navíc ${v2.kw.ma} z ${v2.kw.chce}`);
}
// stavba začatá z nástupiště stojí ve městě, i když hráč sedí ve vlaku; starý vlak ji městu vrátí
for (const zVlaku of [false, true, 'stary'] as const) {
  const { G } = svet(),
    a: any = { id: 'a', t: 'parni', kde: 'vorkuta', st: 100, up: [], nak: [], vag: ['sluzba'] },
    baz = S.cities.vorkuta;
  S.auta = [a];
  Object.assign(G, {
    pridejVec: (Game.prototype as any).pridejVec,
    bezDvora: (Game.prototype as any).bezDvora,
    me: { x: 22, z: 23, px: 22, pz: 23 }
  });
  if (zVlaku === true) over(nastup(G, a), 'nenastoupil');
  const v: any = M.zacniStavbu(G, ST5.vysilac);
  if (zVlaku === 'stary') {
    a.ves = { nove: baz.nove };
    delete baz.nove;
    M.srovnejStavby();
    M.srovnejStavby();
    over(!a.ves.nove && baz.nove?.length === 1, 'staveniště ze starého vlaku se nevrátilo');
  }
  for (let i = 0; i < 4 && !v.hotovo; i++) {
    S.inv = M.cenaFaze(ST5.vysilac, v.f).map(([id, m]) => kusy(id, m));
    over(M.navez(G, v), 'nešlo dovézt materiál');
    while (v.do && dayN() < v.do) ((S.t += 1440), M.denMoci(G, []));
  }
  over(v.hotovo && !a.ves?.nove?.length, `${zVlaku}: ve vlaku stojí ${a.ves?.nove}`);
  over(postav(baz).props.filter((x: any) => x.k === 'antena_talir' && x.on).length === 1, `${zVlaku}: vysílač ve městě nestojí`);
}
// pověst za světlo patří kraji, kterému patří město
{
  const { G } = svet();
  S.moc.sef.ukraj = 1;
  for (const m of ['kyjev', 'sumy', 'pripjat']) pridej(m);
  zhasniMesto('sumy', okraj('sumy'));
  // s chladnými pojistkami hlavní vypínač nepomůže
  over(!M.rozsv(G, 'sumy').jde, 'zhaslé město jde rozsvítit vypínačem bez opravy');
  pridej('charkov');
  // svítit začne po půlnoci, která následuje po poslední noci tmy
  S.t = (S.tma.m.sumy.zp! + 1) * 1440 + 1;
  denTmy([]);
  M.denMoci(G, []);
  over(S.pov['k:ukraj'] > 0 && !S.pov['k:sever'], 'pověst dostal ' + JSON.stringify(S.pov));
}
// zatemnění: dvůr v noci stojí doma i na dálku, a to stejně dlouho
{
  svet();
  S.cities.vorkuta.vyhl = 'tma';
  for (let h = 0; h < 24; h++) over(stojiVTme('vorkuta', h) === (h >= 21 || h < 5), `v ${h} hodin stojí ${stojiVTme('vorkuta', h)}`);
  delete S.cities.vorkuta.vyhl;
  over(!stojiVTme('vorkuta', 23), 'bez zatemnění dvůr v noci stojí');
}

// ═════════ boj: přes zeď a zavřené dveře nic nedoletí ═════════
const zed = (G: any, x: number) => {
  for (let z = 0; z < G.lvl.h; z++) G.lvl.setEdge(x, z, 'W', E_WALL);
};
for (const d of Object.values(ITEMS).filter(x => x.hod))
  for (const kryt of [false, true]) {
    const { G, f, postav: p } = boj(),
      u = p('vojak', 5);
    if (kryt) zed(G, 5);
    G.floor = { b: { id: 0 }, sec: 0, f: 0, y: 0, lvl: G.lvl };
    const byl = JSON.stringify([u.hp, u.fx, u.foe.arm]);
    await f.dopad(4, 3, d, { my: true, od: G.me });
    const je = JSON.stringify([u.hp, u.fx, u.foe.arm]) !== byl;
    if (kryt) over(!je, `${d.cs}: za zdí ho to zasáhlo`);
  }
for (const id of ['laborant', 'paserak', 'chemik'].filter(i => FOES[i]))
  for (const zavri of [false, true]) {
    const { G, f, postav: p, zapis } = boj(),
      u = p(id, 8);
    let dopadlo = 0;
    f.dopad = async () => void dopadlo++;
    f.blow = async () => {};
    Object.assign(u, { plan: { t: 'hod', x: 2, z: 3, i: Object.values(ITEMS).find(x => x.hod)!.id } });
    if (zavri) zed(G, 3);
    await f.foeTurn(u);
    await cekej();
    over(zavri ? !dopadlo : dopadlo === 1, `${id}, zavřeno ${zavri}: dopadlo ${dopadlo} (${zapis})`);
  }
// schopnost pojmenované zbraně má jen ta zbraň, kterou se udeřilo
for (const jm of ['plamen', 'domaci', 'dlouhanoc', 'uralka'])
  for (const z of [0, 5]) {
    const { G, f, postav: p } = boj(),
      u = p('vojak', 3),
      s = jmenovana(jm);
    if (!s || !ITEMS[s.i].ammo) continue;
    S.eq.zbran = { ...s, z };
    S.inv = [];
    void [G, u];
    over(f.jmZbrane(f.d()) === (z ? jm : ''), `${jm} s ${z} náboji: v ruce ${f.d().cs}, schopnost ${f.jmZbrane(f.d())}`);
  }
{
  const { f, postav: p } = boj(),
    u = p('vojak', 5);
  S.eq.zbran = { ...jmenovana('uralka')!, z: 5 };
  const pistole = ITEMS.pistole;
  over(
    f.pancir(u, f.d()) === 0 && f.pancir(u, pistole, false) === f.pancir(u, { ...pistole }) && f.pancir(u, pistole, false) > 5,
    'hráčova uralka prorazí pancíř i parťákovi'
  );
}
// kotva drží do konce boje; ten, koho nezasáhla, utéct smí
for (const m of [38, 0])
  for (const cim of ['kotva', 'krumpac']) {
    const { G, f, postav: p } = boj(),
      u = p('medved', 3);
    p('vlk', 12, 6).fx.omracen = 9;
    G.zmizi = bez;
    S.eq.zbran = cim === 'kotva' ? jmenovana('kotva')! : mk('krumpac');
    Object.assign(u, { mor: m, hp: 200, max: 200 });
    f.blow = async () => {};
    f.sanceNa = () => 100;
    await f.zasah(u, f.d(), { hrac: true });
    for (let i = 0; i < 6; i++) {
      u.slow = Math.max(0, u.slow - 1);
      u.mor = -50;
      f.zlomi?.(u);
    }
    over(!!u.uteka === (cim !== 'kotva'), `${cim}, odvaha ${m}: utíká ${!!u.uteka}`);
  }
// lékař přes zavřené dveře nedosáhne, u otevřených pomůže
for (const zavri of [false, true]) {
  const { G, f, postav: p, parta } = boj();
  p('vojak', 9, 6).fx.omracen = 9;
  const q = parta(3, 3);
  q.goto = ([c]: any) => c && ([q.x, q.z] = c);
  Object.assign(q.crew, { job: 'leci', rysy: [], ver: 60, dov: {}, fx: {} });
  G.druzi = [q];
  S.parta = [q.crew];
  S.hp = 20;
  if (zavri) zed(G, 3);
  f.blow = async () => {};
  await f.mateTurn(q);
  over(S.hp > 20 === !zavri, `dveře zavřené ${zavri}: život ${S.hp}`);
}
// oheň pálí parťáka stejně jako hráče a stát v něm nezůstane
for (const hori of [false, true]) {
  const { G, f, postav: p, parta } = boj();
  p('vojak', 12, 6).fx.omracen = 9;
  const q = parta(4, 3);
  Object.assign(q.crew, { job: 'hlida', rysy: [], ver: 60, dov: {} });
  G.druzi = [q];
  S.parta = [q.crew];
  q.goto = ([c]: any) => c && ([q.x, q.z] = c);
  f.blow = async () => {};
  f.ef.vOhni = (x: number, z: number) => hori && x === 4 && z === 3;
  if (hori) q.fx.hori = 2;
  await f.mateTurn(q);
  over(q.hp < 80 === hori, `hoří ${hori}: parťák má ${q.hp}`);
  if (hori) over(q.x !== 4 || q.z !== 3, 'parťák zůstal stát v ohni');
}

void [Efekty, TRIK, DOSAH_HODU, KRAJOVE, naUseku, SIT, Floor, obrys, cestuj, odlozNaCestu, planCesty, vratZCesty];
console.log(`${n} situací, ${zle} vad`);
console.log(zle ? 'NEPROŠLO' : 'mezi rozhodnutím a výplatou: v pořádku');
process.exit(zle ? 1 : 0);
