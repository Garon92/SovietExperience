// Tatáž půlnoc doma, v jiném městě i na cestě: co mělo přijet, to je doma dřív, než se jí a topí, a nikdo nedostane nic dvakrát.
// A k tomu výpravy a podzemí: kdo se vrátil, ten je vidět, a kdo dole zbyl, ten tam po načtení pořád je.
import { over, nova, konec, znovu, bez } from './zaklad';
import { S, has, mk, dayN, kusy, type Crew } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { novyClovek } from '../../src/game/lide';
import { lezi, ulehl } from '../../src/game/parta';
import { dnyPryc, objev, prestup, zbyvaMist, zna } from '../../src/game/cestuj';
import { CITIES } from '../../src/data/cities';
import { okoli } from '../../src/data/mista';
import { clenove, denVyprav, vypravy, vysli } from '../../src/game/vyprava';
import { denDoma } from '../../src/game/domov';
import { vynosDomu } from '../../src/game/vynosy';
import { vzalCloveka } from '../../src/game/pani';
import { osada, staneSeOsadou, vynosOsady } from '../../src/game/osady';
import { DRUHY_P, mestaP, podzemiM, type DruhP } from '../../src/data/podzemi';
import { cerpej, dole, obsadPodz, opustPodz, podMestem, srdce, tikPodz, vstupPodz } from '../../src/game/podzemi';
import { Floor } from '../../src/world/interior';
import { vTme } from '../../src/game/umim';

const text = (x: unknown) => JSON.stringify(x),
  DOM = 'saratov',
  JINAM = 'penza';
let cislo = 0;
/** Domácí: sytý, věrný a bez povahy, která by do toho mluvila. */
const osoba = (G: any, x: Partial<Crew> = {}): Crew => {
  const q = G.novyCrew(novyClovek(`${DOM}/p${++cislo}`, rng(cislo * 31), 'volha'));
  return Object.assign(q, { mood: 0, ver: 60, job: 'hlida', rysy: [], zn: [], xp: 0, dov: { str: 20, tez: 20, var: 30, lec: 60, tic: 20 }, ...x });
};
type Kde = 'doma' | 'jinde' | 'cesta';
const KDE: Kde[] = ['doma', 'jinde', 'cesta'];
/** Hráč je doma, v cizím městě, nebo zrovna jede; pak přijde půlnoc. Vrátí domov a jeho sklad. */
function noc(G: any, kde: Kde, byt = false) {
  const d = S.cities[DOM];
  if (kde !== 'doma') {
    objev(JINAM);
    prestup(G, JINAM, S.t);
    if (byt) Object.assign(S.cities[JINAM].base, { b: 0, sec: 0, floor: 0, flat: 1 });
    else S.cities[JINAM].base.b = -1;
  }
  S.t = (dayN() - 1) * 1440 + 1435;
  const d0 = dayN();
  S.t += 10;
  if (kde === 'cesta') dnyPryc(G, d0);
  else G.newDay();
  return { c: d, sklad: S.city === DOM ? S.store : (d.sklad ||= []) };
}

// ═════════ 1–2. zásilka po rádiu a z osady: kdo by bez ní odešel hlady, ten zůstane ═════════
for (const odkud of ['rádio', 'osada', 'nic'])
  for (const byt of [false, true]) {
    const V: Record<string, string> = {};
    for (const kde of KDE) {
      const { G } = nova(DOM, 171995);
      S.rub = 0;
      const q = osoba(G, { ver: 6, mood: -2.3 });
      S.cities[DOM].crew = [q];
      if (odkud === 'rádio') S.dodavky = [{ kam: DOM, i: 'ryba', n: 40, do: dayN() + 1 } as any];
      if (odkud === 'osada') {
        const m = CITIES.flatMap(q => okoli(q.id)).find(m => m.typ === 'rybarna')!;
        S.cities[m.id] = { ...S.cities[DOM], id: m.id, crew: [], houses: {}, sklad: [], stations: {} } as any;
        staneSeOsadou(S.cities[m.id]);
        over(osada(m.id) && vynosOsady(m.id), 'rybárna nic nedává');
      }
      const { c, sklad } = noc(G, kde, byt),
        zbylo = c.crew.includes(q);
      V[kde] = text([zbylo, has(sklad, 'ryba') > 0]);
      over(zbylo === (odkud !== 'nic'), `${odkud}, ${kde}${byt ? ', má tam byt' : ''}: ${zbylo ? 'zůstal' : 'odešel'}`);
      if (odkud === 'rádio') over(has(sklad, 'ryba') === 39, `${odkud}, ${kde}: ryb ${has(sklad, 'ryba')}`);
      over(!S.dodavky?.length, `${odkud}, ${kde}: zásilka přijede ještě jednou`);
    }
    over(new Set(Object.values(V)).size === 1, `${odkud}${byt ? ', má tam byt' : ''}: každé místo jinak ${text(V)}`);
  }
// uhlí pro lidi z města: kdo mrzne, ten kvůli zásilce, která už leží ve skladu, neodejde
for (const prislo of [false, true]) {
  const V: Record<string, number> = {};
  for (const kde of KDE) {
    // některou noc stačí, co hřeje od včerejška: zkouší se, dokud se opravdu netopí
    for (let i = 0; i < 20; i++) {
      const { G } = nova(DOM, 171995),
        c = S.cities[DOM];
      S.t = 1440 * 9 + 600;
      c.lidi = 18;
      (c as any).lidiOd = 1;
      c.zle = { teplo: 6 };
      S.store = [kusy('tusonka', 200)];
      if (prislo) S.dodavky = [{ kam: DOM, i: 'uhli', n: 200, do: dayN() + 1 } as any];
      noc(G, kde);
      V[kde] = c.lidi!;
      if (prislo || c.zle?.teplo) break;
    }
  }
  over(prislo ? V.doma >= 18 : V.doma < 18, `uhlí ${prislo ? 'přišlo' : 'nepřišlo'}: doma ${V.doma}`);
  over(V.doma === V.jinde && V.jinde === V.cesta, `uhlí ${prislo ? 'přišlo' : 'nepřišlo'}: ${text(V)}`);
}

// ═════════ 3. koho doktor postaví na nohy, ten dnes vaří, ať je v seznamu před ním, nebo za ním ═════════
{
  const { G } = nova(DOM, 5),
    c = S.cities[DOM];
  const snedeno = (lekar: boolean, zranen: number, napred: boolean) => {
    let sum = 0;
    for (let k = 0; k < 60; k++) {
      const q = osoba(G, { job: 'vari' }),
        L = osoba(G, { job: lekar ? 'leci' : 'hlida' });
      c.crew = napred ? [L, q] : [q, L];
      for (let i = 0; i < 6; i++) c.crew.push(osoba(G));
      S.store = [kusy('tusonka', 60)];
      if (zranen) ulehl(G, q, zranen);
      denDoma(G, [], bez);
      sum += 60 - has(S.store, 'tusonka');
    }
    return sum / 60;
  };
  for (const napred of [false, true]) {
    const zdravy = snedeno(true, 0, napred),
      vyleceny = snedeno(true, 200, napred),
      lezici = snedeno(true, 6000, napred),
      sam = snedeno(false, 200, napred);
    over(Math.abs(zdravy - vyleceny) < 0.4, `kuchař ${napred ? 'za' : 'před'} doktorem: zdravý ${zdravy}, vyléčený ${vyleceny}`);
    over(
      lezici > zdravy + 0.8 && sam > zdravy + 0.8,
      `kuchař ${napred ? 'za' : 'před'} doktorem: ležící ${lezici}, bez doktora ${sam}, zdravý ${zdravy}`
    );
  }
}

// ═════════ 4. pes jí jednou denně: s hráčem, kde má byt, jinak u lidí doma ═════════
for (const pes of [false, true])
  for (const kde of ['doma', 'jinde'] as Kde[])
    for (const byt of kde === 'jinde' ? [false, true] : [false]) {
      let doma = 0,
        tady = 0;
      const N = 240;
      const { G } = nova(DOM, 77);
      const c = S.cities[DOM];
      c.crew = [osoba(G)];
      if (kde === 'jinde') {
        objev(JINAM);
        prestup(G, JINAM, S.t);
        Object.assign(S.cities[JINAM].base, byt ? { b: 0, sec: 0, floor: 0, flat: 1 } : { b: -1 });
      }
      for (let k = 0; k < N; k++) {
        c.crew[0].mood = 0;
        c.crew[0].ver = 60;
        S.zver = pes ? ['pes'] : [];
        if (S.city !== DOM) c.sklad = [kusy('tusonka', 50)];
        S.store = S.city === DOM || byt ? [kusy('tusonka', 50)] : [];
        S.t += 1440;
        G.newDay();
        const D = S.city === DOM ? S.store : c.sklad!;
        doma += 50 - has(D, 'tusonka');
        if (S.city !== DOM && byt) tady += 50 - has(S.store, 'tusonka');
      }
      doma /= N;
      tady /= N;
      const T = `pes ${pes ? 'je' : 'není'}, hráč ${kde}${byt ? ' v bytě' : ''}: doma ${doma.toFixed(2)}, u hráče ${tady.toFixed(2)}`;
      over(Math.abs(doma + tady - (pes ? 1.4 : 1)) < 0.12, T);
      if (pes) over(byt ? tady > 0.25 && doma < 1.12 : doma > 1.25 && !tady, T);
    }

// ═════════ 5–7. výpravy ═════════
for (const kde of ['doma', 'jinde'])
  for (const navrat of [false, true]) {
    const { G } = nova(DOM, 171995),
      c = S.cities[DOM],
      q = osoba(G);
    S.umi = ['velVyprava'];
    c.crew = [q];
    S.store = [kusy('tusonka', 30)];
    G.floor = { b: { id: c.base.b }, sec: c.base.sec, f: c.base.floor };
    let oblekl = 0;
    G.oblecParty = () => oblekl++;
    vysli(G, 'sber', [q]);
    over(!!q.vyp && vypravy().length === 1, 'výprava nevyrazila');
    if (kde === 'jinde') (objev(JINAM), prestup(G, JINAM, S.t));
    oblekl = 0;
    S.t = navrat ? vypravy()[0].do * 1440 - 1430 : S.t;
    const N: string[] = [];
    denVyprav(G, N);
    over(!!q.vyp === !navrat && vypravy().length === (navrat ? 0 : 1), `výprava, ${kde}: ${navrat ? 'nevrátila se' : 'vrátila se moc brzo'}`);
    over(oblekl === +(navrat && kde === 'doma'), `výprava, ${kde}, ${navrat ? 'návrat' : 'ještě venku'}: byt se překreslil ${oblekl}×`);
    // co přinesli, leží doma, ať je hráč kdekoliv
    over(!navrat || (S.city === DOM ? S.store : c.sklad || []).some(s => s.i !== 'tusonka'), `výprava, ${kde}: nepřinesla nic`);
  }
// domácí se mezitím přestěhovali: výprava pořád ví, kdo na ní je, a vrátí se do nového domova
{
  const { G } = nova(DOM, 171995),
    a = osoba(G, { f: 1 } as any),
    b = osoba(G, { f: 1 } as any),
    c = S.cities[DOM];
  S.umi = ['velVyprava'];
  c.crew = [a, b];
  S.store = [kusy('tusonka', 30)];
  vysli(G, 'lov', [a, b]);
  const v = vypravy()[0];
  over(clenove(v).length === 2, 'výprava nezná svoje lidi');
  objev(JINAM);
  prestup(G, JINAM, S.t);
  S.cities[JINAM].crew = c.crew;
  c.crew = [];
  S.dom = JINAM;
  over(clenove(v).length === 2, 'po stěhování výprava ztratila svoje lidi');
  znovu(G);
  over(clenove(vypravy()[0]).length === 2, 'po načtení výprava ztratila svoje lidi');
  S.t = vypravy()[0].do * 1440 - 1430;
  S.store = [];
  const N: string[] = [],
    stary = text(S.cities[DOM].sklad);
  denVyprav(G, N);
  over(S.cities[JINAM].crew.every(q => !q.vyp) && S.store.length > 0 && text(S.cities[DOM].sklad) === stary, `výprava po stěhování: ${text(N)}`);
  over(
    N.some(x => x.includes('se vrátily:')),
    `dvě ženy: ${text(N)}`
  );
}
// průzkum řekne, jestli je v okolí ještě co hledat, a co našel, to je opravdu nové
for (const znamo of ['nic', 'jedno zbývá', 'všechno'])
  for (let k = 0; k < 12; k++) {
    const { G } = nova(DOM, 171995 + k),
      q = osoba(G),
      O = okoli(DOM);
    S.umi = ['velVyprava'];
    S.cities[DOM].crew = [q];
    S.store = [kusy('tusonka', 30)];
    S.zna = znamo === 'nic' ? [] : O.slice(znamo === 'všechno' ? 0 : 1).map(m => m.id);
    const pred = zbyvaMist(DOM);
    over(pred === O.filter(m => !zna(m.id)).length && (znamo !== 'všechno' || !pred), `průzkum, ${znamo}: zbývá ${pred}`);
    vysli(G, 'pruzkum', [q]);
    S.t = vypravy()[0].do * 1440 - 1430;
    const N: string[] = [];
    denVyprav(G, N);
    const naslo = pred - zbyvaMist(DOM),
      T = `průzkum, ${znamo}: ${text(N)}`;
    over(N.filter(x => x.startsWith('Na mapě přibylo')).length === naslo, T);
    over(N.includes('Nové místo už v okolí není') === !pred && N.includes('Nové místo tentokrát nenašli') === (!!pred && !naslo), T);
  }

// ═════════ 8. kino zvedne náladu jen tomu, kdo v něm seděl ═════════
{
  const { G } = nova('penza', 171995),
    [q, y, z] = [osoba(G), osoba(G), osoba(G)],
    c = S.cities.penza;
  S.umi = ['velVyprava'];
  c.crew = [q, y, z];
  S.store = [kusy('tusonka', 30)];
  vzalCloveka('volha', y);
  vysli(G, 'pruzkum', [z]);
  const b = G.city.blds.find((x: any) => x.kind === 'kino'),
    zmena = () => {
      const p = [q, y, z].map(x => x.mood);
      vynosDomu(G, c, bez, [], dayN());
      return [q, y, z].map((x, i) => Math.sign(Math.round((x.mood - p[i]) * 1000)));
    };
  over(!!b, 've městě není kino');
  if (b) {
    over(text(zmena()) === '[0,0,0]', 'kino, které není moje, hraje');
    c.houses[b.id + '/0'] = { mine: true, druh: 'kino', klid: 40 } as any;
    over(text(zmena()) === '[1,0,0]', `kino: ${text(zmena())}`);
  }
}

// ═════════ podzemí: kdo zbyl, ten je po načtení pořád dole, a rozejde se, až hráč odejde ═════════
const DRUHY = Object.keys(DRUHY_P) as DruhP[];
for (const d of DRUHY)
  for (const semeno of [11, 171995]) {
    const m = mestaP().find(m => podzemiM(m) === d)!,
      { G } = nova(m, semeno),
      c = S.cities[m],
      pz: any = c.pz,
      b = G.city.blds[pz.b],
      k = `${pz.b}/${pz.sec}/-2/1`;
    let F: any;
    G.foe = (kdo: string, uid: string, p: number[], L: any[], y: number) => {
      const u = {
        id: uid,
        foe: { id: kdo, slepy: kdo === 'bledy' ? 1 : 0 },
        x: p[0],
        z: p[1],
        y,
        side: 'zly',
        st: 'bloudi',
        vis: false,
        dispose: bez
      };
      L.push(u);
      return u;
    };
    G.npc = (kdo: any, p: number[], L: any[], y: number) =>
      L.push({ id: kdo?.id || 'lid', npc: kdo, x: p[0], z: p[1], y, side: 'npc', st: 'stoji', dispose: bez });
    const patro = () => {
        F = G.floor = new Floor(b, pz.sec, -2, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz: c.pz } as any);
        G.lvl = F.lvl;
        G.units = [];
        vstupPodz(G, F);
        obsadPodz(G, F, k);
        return G.units
          .filter((u: any) => u.foe)
          .map((u: any) => u.id)
          .sort();
      },
      lide = () => G.units.filter((u: any) => u.npc).length;
    const T = `${m} (${d}), ${semeno}`,
      prvni = patro();
    over(prvni.length > 2 && !lide(), `${T}: dole čeká ${prvni.length} nepřátel a ${lide()} lidí`);
    over(podMestem(F) && !podMestem({ b, f: -1 } as any) && !podMestem({ b: G.city.blds[c.base.b], f: 0 } as any), `${T}: co je podzemí`);
    // pojistky jsou od vchodu nahoře: dole je tma jen svoje
    G.house = Hra_house(G);
    G.house(pz.b, pz.sec).tma = S.t + 500;
    over(!vTme(G) && ((G.floor = { b, f: 0, sec: pz.sec }), vTme(G)), `${T}: pojistky z domu platí i v podzemí`);
    G.floor = F;
    // kdo je mrtvý, ten se nevrátí, ani když se podzemí přestaví
    c.dead[prvni[0]] = 1;
    over(text(patro()) === text(prvni.slice(1)), `${T}: po přestavění patra jsou dole jiní`);
    // hotovo: slepí, které není vidět, se vytratí hned a zbytek zůstane
    pz.sv = 1;
    pz.vo = 1;
    patro();
    over(!!srdce(G) && !!pz.x, `${T}: srdce nejde dokončit`);
    const zbyli = G.units
      .filter((u: any) => u.foe)
      .map((u: any) => u.id)
      .sort();
    over(!zbyli.some((u: string) => u.includes(':s:') || u.endsWith(':matka')), `${T}: slepí zůstali`);
    over(text(patro()) === text(zbyli) && !lide(), `${T}: hned po přestavění zbylo ${text(G.units.map((u: any) => u.id))}`);
    G.floor = null;
    const J = znovu(G),
      p2: any = S.cities[m].pz;
    void J;
    G.units = [];
    F = G.floor = new Floor(G.city.blds[p2.b], p2.sec, -2, S.cities[m].seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz: p2 } as any);
    vstupPodz(G, F);
    obsadPodz(G, F, k);
    const po = G.units
      .filter((u: any) => u.foe)
      .map((u: any) => u.id)
      .sort();
    over(text(po) === text(zbyli) && !lide(), `${T}: po načtení ${text(po)}, bylo ${text(zbyli)}`);
    // a teprve kdo odejde a vrátí se, ten najde podzemí živé
    G.floor = null;
    opustPodz();
    over(!p2.zb && !dole(), `${T}: po odchodu si podzemí pamatuje nepřátele`);
    G.units = [];
    G.floor = F;
    vstupPodz(G, F);
    obsadPodz(G, F, k);
    over(!G.units.some((u: any) => u.foe) && lide() > 0, `${T}: po návratu nepřátel ${G.units.filter((u: any) => u.foe).length}, lidí ${lide()}`);
    opustPodz();
  }
function Hra_house(G: any) {
  const H: Record<string, any> = {};
  void G;
  return (b: number, s: number) => (H[b + '/' + s] ||= {});
}
void [mk, lezi, cerpej, tikPodz];
konec();
