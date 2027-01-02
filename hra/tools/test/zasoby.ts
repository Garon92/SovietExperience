// Co je po ruce, to se počítá jednou a doopravdy: zásoby na cestu, čas, sliby, norma, topení, jídlo, léky a rány v boji.
// Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Fight } from '../../src/game/combat';
import { SPD } from '../../src/game/units';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { FOES } from '../../src/data/rules';
import { ITEMS } from '../../src/data/items';
import { semeno } from '../../src/data/mista';
import { Level } from '../../src/world/level';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { audio } from '../../src/audio/audio';
import { probral } from '../../src/game/zacatky';
import { naCeste, ucin, vyber } from '../../src/game/rezie';
import { odlozNaCestu, planCesty, vratZCesty, zaplatCestu } from '../../src/game/doprava';
import { cestuj } from '../../src/game/cestuj';
import { minutCesty } from '../../src/game/doprava';
import { naraz } from '../../src/core/pokouskach';
import { behDvora, denNormy, normaPryc, prikraslit } from '../../src/game/norma';
import { denLidi, jidloLidi, sami, topivoLidi } from '../../src/game/obyvatele';
import { precka, priprava, zuri } from '../../src/game/vanice';
import { braniOprave, cenaOpravy, oprav, rozeber, uloz as doSkladu, vyrob } from '../../src/game/dilna';
import { RECEPTY } from '../../src/data/kraft';
import { uvar } from '../../src/game/hrnec';
import { srovnej } from '../../src/game/veci';
import { vejde } from '../../src/game/obchod';
import { pouzijVec } from '../../src/game/pouziti';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, add, has, it, maxHp, zamkni, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
(globalThis as any).innerHeight = 800;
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
  S.t = 1440 * 8 + 720;
  S.jasno = S.t + 28000;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], vyz: [], rub: 10000, dluhy: [], auta: [], zver: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{
        c,
        city,
        yard: new Yard(c, city),
        units: [],
        street: [],
        druzi: [],
        vzkazy: [],
        morning: [],
        rozbiteLampy: [],
        sacks: [],
        floor: null,
        mode: 'volno',
        lock: false
      },
      ...{
        me: { x: 1, z: 1, px: 1.5, pz: 1.5, path: [], play: bez, face: bez, place: bez, at: bez, head: null },
        hrozi: () => null,
        fireNear: () => true
      },
      ...{
        isHome: () => true,
        naDvore: () => false,
        power: () => 1,
        windows: () => 0,
        spraviSam: () => 0,
        smenaUlice: bez,
        prekresli: bez,
        catchUp: () => '',
        spust: bez
      },
      ...{
        yspeed: Game.prototype.yspeed,
        occZaklad: (Game.prototype as any).occZaklad,
        night: Game.prototype.night,
        view: { rechunk: bez, prestav: bez }
      },
      ...{ bezDvora: (f: any) => f(), outLamps: bez, solids: bez, basePpm: () => 1, xpBody: 0, fade: (f: any) => f(), lit: bez, save: bez },
      ...{ enterFloor: bez, e: { scene: { add: bez }, shake: 0 } },
      load() {
        G.c = S.cities[S.city];
        G.city = postav(G.c);
        G.yard = new Yard(G.c, G.city);
      },
      xp: (x: number) => (G.xpBody += x),
      pass: (m: number) => (S.t += m),
      ui: {
        toast: (t: string) => zpravy.push(t),
        float: bez,
        hud: bez,
        banner: bez,
        close: bez,
        news: bez,
        vyklid: bez,
        odsun: bez,
        zapisnik: bez,
        cur: ''
      }
    };
  for (const k of ['look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'oblecParty', 'pustDruha', 'bags']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, c, city, zpravy };
}
/** Hra zavřená a znovu otevřená. */
function znovu(G: any) {
  uloz();
  setS(zTextu(JSON.stringify(loadRaw())) as any);
  G.nacita = true;
  probral();
  G.nacita = false;
  G.c = S.cities[S.city];
  G.city = postav(G.c, true);
  G.yard = new Yard(G.c, G.city);
  Object.assign(G, { lock: false, mode: 'volno', floor: null, zacCeka: false });
  G.ui.cur = '';
}
const obsah = (L: St[]) =>
  L.map(s => s.i + s.n)
    .sort()
    .join(' ');
const vuz = (G: any, inv: St[], nak: St[] = []) => {
  const a: any = { id: 'a', t: 'uaz', kde: S.city, st: 100, up: [], nak, nad: 1.2 };
  S.auta = [a];
  S.inv = inv;
  const c = planCesty(G, 'balakovo', a);
  over(!c.ne, 'cesta nejde: ' + c.ne);
  return { a, c };
};

async function vse() {
  // ——— cesta: zásoby stranou při výjezdu, zpátky, když se nejede ———
  for (const jak of ['dojede', 'zavře hru', 'nevyjede', 'nic neodloží'] as const) {
    const { G } = nova();
    const { a, c } = vuz(G, [mk('kanystr', 3), mk('chleb', 4)]);
    S.store = [mk('tusonka', 2)];
    const pred = obsah(S.inv) + '|' + obsah(S.store),
      nad = a.nad;
    if (jak !== 'nic neodloží') odlozNaCestu(c);
    const po = obsah(S.inv) + '|' + obsah(S.store);
    if (jak === 'zavře hru') {
      znovu(G);
      vratZCesty();
      over(obsah(S.inv) + '|' + obsah(S.store) === pred && (S.auta as any)[0].nad === nad && !S.nacestu, `${jak}: zásoby se nevrátily`);
      vratZCesty();
      over(obsah(S.inv) + '|' + obsah(S.store) === pred, `${jak}: zásoby se vrátily dvakrát`);
    } else if (jak === 'nevyjede') {
      over(cestuj(G, { ...c, ne: 'nejde' }) === 'nejde' && obsah(S.inv) + '|' + obsah(S.store) === pred, `${jak}: zásoby zůstaly pryč`);
    } else {
      zaplatCestu(G, c);
      const konec = obsah(S.inv) + '|' + obsah(S.store);
      over(
        !S.nacestu && konec !== pred && (jak === 'nic neodloží' || konec === po),
        `${jak}: zásoby se počítaly dvakrát: ${pred} → ${po} → ${konec}`
      );
      vzorCesty ??= konec;
      over(vzorCesty === konec, `${jak}: jednou odložené a jednou placené na konci nejsou stejné`);
    }
  }
  // ——— čas neteče zpátky a zkratka ubere jen to, co zbývá ———
  for (const [h, zbyva] of [
    [-4, 300],
    [-4, 60],
    [-40, 300],
    [2, 300],
    [-4, 0]
  ] as const) {
    const { G } = nova(),
      { c } = vuz(G, [mk('kanystr', 3), mk('chleb', 4)]),
      t = S.t,
      cele = minutCesty(c);
    let usetreno = 0;
    naCeste(zbyva ? c : null, min => ((usetreno = Math.min(min, zbyva)), (c.zk = (c.zk || 0) + usetreno), usetreno));
    const r = ucin(G, { h } as any, {}, zbyva ? 'cesta' : 'ulice');
    over(S.t >= t, `zkratka ${h} h posunula hodiny zpátky o ${t - S.t}`);
    if (h > 0) over(S.t === t + h * 60 && minutCesty(c) === cele, 'zdržení nesedí');
    else {
      over(S.t === t && usetreno <= zbyva && minutCesty(c) === Math.max(10, cele - usetreno), `zkratka ${h} h při ${zbyva}: ušetřila ${usetreno}`);
      over(zbyva ? r.f.h! < 0 : !r.f.h, `zkratka ${h} při ${zbyva}: hlásí ${r.f.h}`);
    }
    naCeste(null);
  }
  // ——— rána nikoho nezabije ani nevyléčí ———
  for (const [pred, hp, ma] of [
    [1, -10, 1],
    [8, -10, 5],
    [60, -10, 50],
    [1, 10, 11]
  ]) {
    const { G } = nova();
    S.hp = pred;
    const r = ucin(G, { hp } as any, {}, 'ulice');
    over(S.hp === ma && r.f.hp === ma - pred, `${pred} životů a ${hp}: je ${S.hp}, hlásí ${r.f.hp}`);
  }
  // ——— kdo má přijít, ten přijde, a na koho není místo, o tom se řekne ———
  for (const [crew, volno] of [
    [1, 9],
    [3, 9],
    [6, 2],
    [3, 0]
  ] as const) {
    const { G, c } = nova();
    c.vag = 1;
    c.lidi = 0;
    // volno se dorovná lidmi, kteří už tu bydlí
    ucin(G, { crew: 40 } as any, {}, 'ulice');
    const strop = c.lidi!;
    c.lidi = Math.max(0, strop - volno);
    const pred = c.lidi!,
      parta = S.parta.length + c.crew.length,
      r = ucin(G, { crew } as any, {}, 'ulice'),
      prislo = c.lidi! - pred + S.parta.length + c.crew.length - parta;
    over(prislo === Math.min(crew, strop - pred) || prislo === crew, `mělo přijít ${crew} (volno ${strop - pred}), přišlo ${prislo}`);
    over(prislo === crew || r.pozn.some(t => /není volný byt/.test(t)), `na ${crew - prislo} není místo a hra mlčí`);
  }
  // ——— slíbené pokračování se počítá, až když proběhne ———
  {
    const { G } = nova();
    S.navaz = [{ id: 'd_syn2', den: 5 }] as any;
    const v = vyber(G, 'ulice');
    over(v?.s.id === 'd_syn2' && S.navaz!.length === 1 && !S.vid.d_syn2, 'pokračování zmizelo dřív, než ho hráč viděl');
    znovu(G);
    const w = vyber(G, 'ulice');
    over(w?.s.id === 'd_syn2', 'po načtení se pokračování nenabídne');
    w?.probehla?.();
    over(!S.navaz!.length && !!S.vid.d_syn2, 'proběhlé pokračování zůstalo ve frontě');
    w?.probehla?.();
    over(!S.navaz!.length, 'dvojí potvrzení');
  }
  // ——— norma ———
  for (const [hotovo, kde] of [
    [true, 'doma'],
    [false, 'doma'],
    [true, 'jinde'],
    [false, 'jinde']
  ] as const) {
    const { G, c } = nova(),
      y = c.yard as any,
      N: string[] = [];
    S.t = 1440 * 9 + 5;
    y.norma = { od: 8, do: 9, c: [['prkna', 5, 0]] };
    y.made = { prkna: hotovo ? 5 : 4 };
    const rub = S.rub;
    if (kde === 'doma') denNormy(G, N);
    else normaPryc(G, c, N);
    over(
      hotovo ? S.rub > rub && y.serie === 1 : S.rub === rub && !y.serie,
      `norma ${hotovo ? 'hotová' : 'nehotová'} ${kde}: ${S.rub - rub} ₽, prapor ${y.serie}`
    );
    const kolik = S.rub;
    normaPryc(G, c, N);
    if (kde === 'jinde') over(S.rub === kolik, 'norma zaplacená dvakrát');
  }
  for (const vcas of [true, false]) {
    // hotové až po půlnoci se nepočítá, hotové před půlnocí ano, i když se spalo v kuse
    const { G, c } = nova(),
      y = c.yard as any;
    S.t = 1440 * 9 + 240;
    y.norma = { od: 8, do: 9, c: [['prkna', 5, 0]] };
    y.made = { prkna: 0 };
    let beh = 0;
    G.yard.runPo = function* () {
      beh++;
      if (vcas || beh === 2) y.made.prkna = 5;
    };
    naraz(behDvora(G, 480));
    over(beh === 2 && y.norma.pul === (vcas ? 1 : 0), `spánek přes půlnoc: ${beh} běhů, hotovo ${y.norma.pul}`);
    const rub = S.rub;
    denNormy(G, []);
    over(vcas ? S.rub > rub : S.rub === rub, 'spánek přes půlnoc: prémie nesedí');
  }
  {
    const { G, c } = nova(),
      y = c.yard as any,
      rub = S.rub;
    y.norma = { od: 8, do: 12, c: [['prkna', 5, 0]] };
    y.made = { prkna: 5 };
    over(prikraslit(G) && S.rub > rub, 'hotová norma se při přikrášlení nevyplatila');
  }
  // ——— topení: stejná zásoba v odhadu i v odběru, vorkutské hoří dvakrát, zamčené zůstane ———
  for (const [co, dni] of [
    [[['uhli', 9]], 5],
    [[['drevo', 19]], 5],
    [
      [
        ['uhli', 4],
        ['drevo', 15]
      ],
      3
    ],
    [[['vorkut', 3]], 6],
    [
      [
        ['uhli', 6],
        ['vorkut', 1]
      ],
      4
    ],
    [[['uhli', 4]], 0]
  ] as [any, number][]) {
    const { G, c } = nova('vorkuta', 171995);
    c.lidi = sami(c) + 12;
    c.stations = { kamna: 1 } as any;
    S.store = [...co.map(([i, n]: any) => mk(i, n)), mk('chleb', 90)];
    const jmeno = co.map((x: any) => x.join(' ')).join(' + ');
    over(topivoLidi(S.store) === dni, `${jmeno}: na topení ${topivoLidi(S.store)}, má být ${dni}`);
    let horelo = 0;
    for (let i = 0; i < 14; i++) {
      const pred = topivoLidi(S.store) + (c.zle?.zar || 0);
      denLidi(G, c, [], bez, true);
      horelo += pred - topivoLidi(S.store) - (c.zle?.zar || 0);
    }
    over(horelo === dni, `${jmeno}: shořelo ${horelo}, má ${dni}`);
    over((c.zle?.teplo || 0) > 0 || c.lidi! < sami(c) + 12, `${jmeno}: došlo topivo a nikomu není zima`);
  }
  // ——— vánice: co je v batohu, z toho sousedé nejedí ———
  for (const kde of ['sklad', 'batoh'] as const) {
    const { G, c } = nova('vorkuta', 171995);
    c.lidi = sami(c) + 12;
    c.stations = { kamna: 1 } as any;
    const L = [mk('chleb', 40), mk('uhli', 40)];
    S.inv = kde === 'batoh' ? L : [];
    S.store = kde === 'sklad' ? L : [];
    S.van = { od: S.t - 60, do: S.t + 2000, kr: c.kraj, dal: S.t + 300, b: [] } as any;
    over(zuri(c.kraj), 'nezuří');
    const P = priprava();
    over(
      P.every(q => q.vse >= 40),
      `${kde}: celkem ${P.map(q => q.vse)}`
    );
    over(
      P.every(q => (kde === 'sklad' ? q.ma >= q.treba && !q.batoh : q.ma < q.treba && q.batoh)),
      `${kde}: ${JSON.stringify(P)}`
    );
    const N: string[] = [];
    denLidi(G, c, N, bez, true);
    over(N.some(t => /hladoví|zima/.test(t)) === (kde === 'batoh'), `${kde}: ${N.join(', ')}`);
    over(jidloLidi(S.store) <= Math.max(0, has(S.store, 'chleb')), 'jídlo pro lidi');
  }
  // ——— ešus bez receptu je polévka, pojmenovaný ešus se nejí ———
  {
    const { G } = nova();
    over(it(mk('esus')).food! > 0 && it({ i: 'esus', n: 1 }).food! > 0, 'ešus nikoho nezasytí');
    S.inv = [mk('esus', 2)];
    S.food = 20;
    over(pouzijVec(G, S.inv[0]) && S.food > 40 && has(S.inv, 'esus') === 1, 'ešus nejde sníst');
    S.inv = [{ i: 'esus', n: 1, jm: 'nevadi' } as any];
    over(!pouzijVec(G, S.inv[0]) && S.inv.length === 1, 'vzácný ešus se snědl');
  }
  // ——— léky ———
  for (const [i, stav, ano] of [
    ['jod', { rad: 0, hp: 30 }, false],
    ['jod', { rad: 50, hp: 999 }, true],
    ['obvaz', { rad: 50, hp: 999 }, false],
    ['obvaz', { hp: 30 }, true],
    ['prasky', { hp: 999, nrg: 10 }, true],
    ['prasky', { hp: 999, nrg: 100 }, false],
    ['penicilin', { hp: 999, uc: 'nakaza' }, true],
    ['jod', { hp: 30, uc: 'nakaza' }, false]
  ] as [string, any, boolean][]) {
    const { G } = nova();
    S.rad = stav.rad || 0;
    S.nrg = stav.nrg ?? 100;
    if (stav.uc) S.uc = [{ id: stav.uc, do: S.t + 9999 }] as any;
    S.hp = Math.min(maxHp(), stav.hp);
    S.inv = [mk(i, 2)];
    const t = S.t,
      ok = pouzijVec(G, S.inv[0]);
    over(!!ok === ano && has(S.inv, i) === (ano ? 1 : 2) && (ano || S.t === t), `${i} při ${JSON.stringify(stav)}: ${ok}, zbylo ${has(S.inv, i)}`);
  }
  // ——— plný vlak: nic se nenacpe, srovnání stačí jednou ———
  {
    const { G, zpravy } = nova(),
      { a } = vuz(G, [mk('kanystr', 1)]);
    S.store = a.nak;
    S.vlak = { a: a.id } as any;
    add(S.store, mk('drevo', vejde('sklad', 'drevo')));
    const m = vejde('sklad', 'srot');
    doSkladu(G, mk('srot', m + 5));
    over(
      has(S.store, 'srot') === m && has(S.inv, 'srot') === 5 && zpravy.some(t => /plný/.test(t)),
      `do plného vlaku: ${has(S.store, 'srot')} a ${has(S.inv, 'srot')}`
    );
    S.vlak = undefined;
    doSkladu(G, mk('srot', 5));
    over(has(S.store, 'srot') === m + 5, 'domů se to nevešlo');
    S.vlak = { a: a.id } as any;
    S.store.length = 0;
    S.inv = [mk('ocel', 4)];
    add(S.store, mk('drevo', vejde('sklad', 'drevo') - 1));
    add(S.store, mk('obvaz', 1));
    srovnej();
    const po = obsah(S.inv) + '|' + obsah(S.store);
    srovnej();
    over(po === obsah(S.inv) + '|' + obsah(S.store), 'druhé srovnání ještě něco změnilo');
  }
  // ——— koho práce složí, ten už nepokračuje ———
  for (const zivy of [true, false]) {
    const { G, c } = nova();
    c.stations = { kamna: 1, ponk: 3 } as any;
    const r = RECEPTY.find(q => q.id === 'papir' || q.out === 'papir')!;
    S.store = (r.need as [string, number][]).map(([i, n]) => mk(i, n * 4));
    add(S.store, mk('maso', 6));
    const sekera = { i: 'sekera', n: 1, q: 0, o: 95 } as any;
    S.inv = [sekera, mk('naradi')];
    add(S.store, mk('uhli', 5));
    for (const i of ['ocel', 'srot', 'drevo', 'hadr', 'kuze', 'srot']) if (ITEMS[i]) add(S.store, mk(i, 20));
    for (const [i, n] of cenaOpravy(sekera)) add(S.store, mk(i, n * 3));
    S.hp = zivy ? 50 : 0;
    const pred = obsah(S.store);
    const brani = braniOprave(G, sekera);
    const u = [uvar(G, ['maso', 'maso']), oprav(G, sekera), rozeber(G, sekera), vyrob(G, r)];
    if (zivy) over(u[0] && u[1], 'živý nic neudělal: ' + u.map(x => !!x) + ' ' + brani);
    else over(u.every(x => !x) && obsah(S.store) === pred && S.inv.length === 2, 'po smrti se pracuje dál: ' + u.map(x => !!x));
  }
  // ——— boj ———
  const boj = (id: string, x = 6) => {
    const N = nova(),
      { G } = N,
      f: any = Object.assign(Object.create(Fight.prototype), {
        ...{ G, ap: 20, over: false, busy: false, my: true, mates: [], foes: [], down: [], round: 1, part: 'telo', cd: 0, sipky: 0 },
        ...{ zuri: new Set(), used: new Set(), radKolo: {}, reach: new Map(), rany: 0 },
        ...{ calc: bez, blood: bez, done: bez, mine: bez, rana: bez, occ: () => false, plno: () => false },
        ef: { vKouri: () => false, vOhni: () => false, zrusPlan: () => zruseno++, plan: bez, kolo: bez, ohen: bez, vyznac: bez }
      });
    let zruseno = 0;
    const d = FOES[id],
      dist = function (this: any, v: any) {
        return Math.max(Math.abs(this.x - v.x), Math.abs(this.z - v.z));
      },
      u: any = {
        ...{ x, z: 3, px: x + 0.5, pz: 3.5, side: 'zly', st: 'zly', hp: d.hp, max: d.hp, mor: 75, fx: {}, id: 'e:0', a: { look: d.look[0] } },
        ...{ foe: d, D: 1, uhnul: 0, elite: 0, slow: 0, vis: true, spd: 3, path: [], play: bez, face: bez, anim: bez, goto: bez, dist, head: null }
      };
    G.lvl = new Level('patro', 0, 0, 20, 7);
    Object.assign(G.me, { x: 2, z: 3, side: 'ja', fx: {}, st: 'klid', dist, anim: bez, goto: bez, a: { look: { kind: 'clovek' } } });
    G.F = f;
    G.night = () => 0;
    G.sees = () => true;
    f.foes.push(u);
    G.units = [u];
    const rany: any[] = [];
    f.blow = async (_: any, __: any, q: any, ok: boolean) => void rany.push([q?.id || 'ruce', ok]);
    f.strel = async function (this: any, kdo: any) {
      rany.push(['vystrel', true]);
      if (kdo.ran !== undefined || d.id === 'vojak') kdo.ran = Math.max(0, (kdo.ran ?? 5) - 1);
    };
    return { ...N, f, u, rany, zruseno: () => zruseno };
  };
  // přebíjení: po pěti ranách se nabíjí, a to stojí jeden výstřel
  {
    const { f, u, rany } = boj('vojak'),
      po: number[] = [];
    for (let i = 1; i <= 6; i++) {
      f.round = i;
      const n0 = rany.length;
      await f.foeTurn(u);
      po.push(rany.length - n0);
    }
    const vKole = Math.floor(FOES.vojak.ap / 4),
      vse = vKole * 6;
    let ran = 5,
      ma = 0;
    for (let i = 0; i < vse; i++) ran ? (ran--, ma++) : (ran = 5);
    over(po.reduce((a, b) => a + b, 0) === ma, `výstřely ${po.join(' ')}, mělo jich být ${ma}`);
  }
  // odstřelovač bez pušky nemíří a co namířil, to nevystřelí
  for (const bezPusky of [false, true])
    for (const plan of [false, true]) {
      const { f, u, rany } = boj('snajpr', 8);
      u.bez = bezPusky;
      if (plan) u.plan = { t: 'mir', x: 2, z: 3 };
      f.cestaK = () => null;
      f.koho = () => f.G.me;
      await f.foeTurn(u);
      if (bezPusky) over(!rany.length && u.plan?.t !== 'mir', `bez pušky${plan ? ', už mířil' : ''}: ${rany.length} ran, plán ${u.plan?.t}`);
      else over(plan ? rany.length : u.plan?.t === 'mir', `s puškou${plan ? ', už mířil' : ''}: ${rany.length} ran, plán ${u.plan?.t}`);
    }
  // zvedá se nejbližší, na koho je vidět
  {
    const { f, G } = boj('vojak');
    const lez = (name: string, x: number) => ({ name, x, z: 3, dist: G.me.dist, hp: 5, max: 30, crew: { id: name } });
    f.down = [lez('dál', 4), lez('blíž', 3)];
    over(f.lezici(2).name === 'blíž', 'zvedá se vzdálenější');
    G.lvl.los = (_: any, b: number[]) => b[0] !== 3;
    over(f.lezici(2).name === 'dál' && !f.lezici(1), 'zvedá se přes zeď');
    G.lvl.los = () => false;
    over(!f.lezici(2), 'zvedá se přes zeď');
  }
  console.log('dojelo');
}
let vzorCesty: string | undefined;

await_();
async function await_() {
  await vse();
  console.log(`${n} situací, ${zle} vad`);
  if (zle) process.exit(1);
}
