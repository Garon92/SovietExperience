// Co hra řekne předem, to ráno platí: výhled počítá stejné zásoby jako noc, kdo odejde, nic nevezme, a dvojklik nic nezdvojí.
import { bez, boj, druhe, kolej, konec, nova, osoba, over, pocet, presun, text } from './svet';
import { denDomova, dozrajeDoRana } from '../../src/game/domov';
import { doRana, moznostiDruh, nechaVystroj, odejdeOd } from '../../src/game/druh';
import { proudRano } from '../../src/game/stanice';
import { priprava } from '../../src/game/vanice';
import { lezi, ulehl } from '../../src/game/parta';
import { odpovedi } from '../../src/game/tahy';
import { smi, ucin, zaplat } from '../../src/game/rezie';
import { mestoMa } from '../../src/game/lide';
import { slibNe } from '../../src/game/ukoly';
import { splnZadost, stavZadosti } from '../../src/game/moc';
import { naZak, nespaleno, odevzdej, poRuce, procChybi, vejde } from '../../src/game/obchod';
import { naloz, nalozit, naucila, planCesty, porciNavic, porciVeVlaku } from '../../src/game/doprava';
import { dojel, nastup, rozjed, zabrzdi } from '../../src/game/jizda-vlaku';
import { sniSe, variVlak } from '../../src/game/naklad';
import { snimSam } from '../../src/game/pouziti';
import { hlidkyKdo } from '../../src/game/obsazeni';
import { strelDoOkna } from '../../src/game/umim';
import { Fight } from '../../src/game/combat';
import { Hra } from '../../src/game/base';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { Ui } from '../../src/ui/ui';
import * as MM from '../../src/game/moskva-metro';
import * as MV from '../../src/game/moskva-vez';
import { obytny } from '../../src/world/domy';
import { STANICE_M as STANICE } from '../../src/data/moskva-metro';
import { mos } from '../../src/game/moskva';
import { S, add, dayN, has, kusy, mk, zamkni, type Crew } from '../../src/core/state';

const N: string[] = [],
  /** Půlnoc se vším všudy, jak ji zažije hráč doma. */
  noc = (G: any) => {
    Object.assign(G, { srovnejUkoly: bez, opravLampy: bez, prichod: bez, jdi: bez, foe: bez, kde: () => '', nid: () => dayN() });
    Object.assign(G, { fotoZnovu: bez, dluh: bez, domaci: bez, schovani: [], isHome: () => true, dvorek: () => ({ bezi: () => 0 }) });
    G.ui.rano = bez;
    G.power = Hra.prototype.power;
    S.stats.vanice = dayN();
    S.t = (Math.floor(S.t / 1440) + 1) * 1440;
    G.newDay();
  },
  /** vůz bez kamen a s kamny */ KAMNA = ['dilna', 'sluzba'],
  clen = (G: any, n: number, x: Partial<Crew> = {}): Crew => osoba(G, n, { job: 'hlida', ver: 6, mood: 0, rysy: [], xp: 0, ...x });
(async () => {
  // ═════════ 1. a 2. ranní výhled počítá totéž co půlnoc: zámek, poslední palivo i kanystr ve skladu ═════════
  let uroda = 0,
    odesli = 0;
  for (const zamek of [false, true])
    for (const [gen, benz, kanystr] of [
      [0, 0, 0],
      [3, 0.5, 0],
      [3, 1, 0],
      [3, 1, 1],
      [3, 2, 0],
      [3, 0, 1],
      [3, 0, 0]
    ])
      for (const lidi of [1, 2]) {
        const { G } = nova('vorkuta', 171995),
          kdo = `zámek ${zamek}, generátor ${gen}, nádrž ${benz}, kanystr ${kanystr}, lidí ${lidi}`,
          L = Array.from({ length: lidi }, (_, i) => clen(G, 60 + i));
        G.c.stations = { truhlik: 1, ...(gen ? { generator: gen } : {}) };
        G.c.benz = benz;
        G.c.crew = [...L];
        G.power = Hra.prototype.power;
        if (kanystr) S.store = [kusy('kanystr', 1)];
        S.inv = [kusy('brambory', 1)];
        if (zamek) zamkni(S.inv[0]);
        else S.inv = [];
        const pred = text([S.store, S.inv, G.c.benz, S.rub]),
          slib = dozrajeDoRana(G, G.c),
          vyhled = L.map(x => doRana(G, x)),
          ver = L.map(x => x.ver!);
        // podívat se na kartu nic nestojí
        for (let i = 0; i < 5; i++) (doRana(G, L[0]), dozrajeDoRana(G, G.c), proudRano(G.c));
        over(text([S.store, S.inv, G.c.benz, S.rub]) === pred, `${kdo}: výhled něco spotřeboval`);
        const b0 = pocet(S.store, 'brambory') + pocet(S.inv, 'brambory');
        noc(G);
        const zbylo = pocet(S.store, 'brambory') + pocet(S.inv, 'brambory'),
          najedeno = L.filter((x, i) => G.c.crew.includes(x) && x.ver! > ver[i]).length,
          sklidilo = zbylo + najedeno - b0;
        over(zamek ? !slib : slib === sklidilo, `${kdo}: výhled slíbil ${slib}, urodilo se ${sklidilo}`);
        L.forEach((x, i) => {
          const je = G.c.crew.includes(x),
            v = vyhled[i].v;
          over(
            v > 0 ? je && x.ver! > ver[i] : v < 0 ? !je || x.ver! < ver[i] || /možná/.test(vyhled[i].t) : true,
            `${kdo}: ${i}. „${vyhled[i].t}“, ráno ${je} ${x.ver}`
          );
          if (!je) odesli++;
        });
        uroda += slib;
      }
  over(uroda > 8 && odesli > 5, `výhled: slíbilo se jen ${uroda}, odešlo ${odesli}`);

  // ═════════ 3. rozsvítit všechna okna jde, jen když je z čeho; oheň před domem jde vždycky ═════════
  for (const [co, uprav] of [
    ['nic', bez],
    ['generátor bez benzínu', (c: any) => Object.assign(c, { stations: { generator: 1 }, benz: 0 })],
    ['generátor', (c: any) => Object.assign(c, { stations: { generator: 1 }, benz: 3 })],
    ['pojistky', (c: any) => ((Object.values(c.houses)[0] as any).el = 1)],
    ['cizí pojistky', (c: any) => (c.houses['9/0'] = { klid: 9, el: 1 })],
    ['město', (_: any, G: any) => (G.city.sviti = true)],
    ['reflektor', (_: any, G: any) => (G.dvorek = () => ({ bezi: (k: string) => +(k === 'reflektor') }))]
  ] as [string, (c: any, G: any) => void][]) {
    const { G } = nova('vorkuta', 171995);
    G.c.stations = {};
    G.city.sviti = false;
    (Object.values(G.c.houses)[0] as any).el = 0;
    G.dvorek = () => ({ bezi: () => 0 });
    G.power = Hra.prototype.power;
    uprav(G.c, G);
    const o = odpovedi({ G, t: 'zvedove', p: 20, k: '', houka: false, cena: 10, konec: bez } as any, null)[0],
      ma = ['generátor', 'pojistky', 'město', 'reflektor'].includes(co);
    over(/Rozsvítit/.test(o.cs) === ma, `zvědové, ${co}: „${o.cs}“`);
    over(ma || !!o.da?.length, `zvědové, ${co}: náhrada nic nestojí`);
  }
  // ═════════ 4. smečce se hodí jen to, co hráč nezamkl ═════════
  for (const zm of [false, true])
    for (const zc of [false, true])
      for (const maso of [0, 2, 3, 5]) {
        const { G } = nova('vorkuta', 171995);
        S.store = [kusy('chleb', 4), ...(maso ? [kusy('maso', maso)] : [])];
        if (zc) zamkni(S.store[0]);
        if (zm && maso) zamkni(S.store[1]);
        const o = odpovedi({ G, t: 'smecka', p: 5, k: '', houka: false, cena: 10, konec: bez } as any, bez)[0],
          jde = smi(o, G, 'dvur').ok,
          kdo = `smečka: maso ${maso}${zm ? ' zamčené' : ''}, chleba${zc ? ' zamčený' : ''}`,
          volne = (zc ? 0 : 4) + (zm ? 0 : maso);
        over(jde === volne >= 4 || (!zm && maso >= 3 && jde), `${kdo}: jde ${jde}, volných ${volne}`);
        over(/maso/.test(o.cs) === (!zm && maso >= 3), `${kdo}: „${o.cs}“`);
        if (jde) zaplat(o, 'dvur', G);
        over(!zm || has(S.store, 'maso') === maso, `${kdo}: zbylo ${has(S.store, 'maso')} masa`);
        over(!zc || has(S.store, 'chleb') === 4, `${kdo}: zbylo ${has(S.store, 'chleb')} chleba`);
      }
  // ═════════ 5. doktor léčí jen toho, kdo je doma ═════════
  for (const kde of ['doma', 'na cestě', 'u pána'])
    for (const odkud of ['doma', 'jinde']) {
      const { G } = nova('vorkuta', 171995),
        doma = S.cities.vorkuta,
        [q, r] = [clen(G, 60, { ver: 60 }), clen(G, 61, { ver: 60, job: 'leci', dov: { lec: 90 } as any })];
      druhe('inta');
      doma.crew = [q, r];
      doma.stations.lekar = 3;
      ulehl(G, q, 2 * 1440);
      if (kde !== 'doma') q.vyp = kde === 'na cestě' ? 'cesta' : 'pan';
      const konecL = q.zran!;
      if (odkud === 'jinde') {
        doma.sklad = [kusy('chleb', 9)];
        presun(G, 'inta');
      } else S.store = [kusy('chleb', 9)];
      S.t = (Math.floor(S.t / 1440) + 1) * 1440;
      if (odkud === 'jinde') denDomova(G, N, bez);
      else noc((S.t--, G));
      over((q.zran || 0) < konecL === (kde === 'doma'), `doktor doma, zraněný ${kde}, hráč ${odkud}: léčení ${konecL} → ${q.zran}, leží ${lezi(q)}`);
    }

  // ═════════ 6. a 20. kdo odejde, nechá všechno, co mu hráč dal, a přesně ty kusy ═════════
  const zbran = () => Object.assign(mk('samopal', 1), { z: 15, up: ['tlumic'], q: 2 });
  for (const jak of ['v noci', 'v noci z ciziny', 'příhoda', 'cesta'])
    for (const plno of [false, true]) {
      const { G } = nova('vorkuta', 171995),
        doma = S.cities.vorkuta,
        q = clen(G, 60);
      druhe('inta');
      doma.crew = [q];
      q.eq = { zbran: zbran(), telo: mk('vatnik', 1) } as any;
      if (plno) add(S.store, kusy('srot', vejde('sklad', 'srot')));
      const pred = plno ? pocet(S.store, 'srot') : 0;
      let zprava = '';
      if (jak === 'v noci') (noc(G), (zprava = text(G.c.news)));
      else if (jak === 'v noci z ciziny') {
        presun(G, 'inta');
        S.t = (Math.floor(S.t / 1440) + 1) * 1440;
        N.length = 0;
        denDomova(G, N, bez);
        zprava = text(doma.bez?.N);
      } else if (jak === 'příhoda') zprava = odejdeOd(G, q, 0).nechali;
      else zprava = text(ucin(G, { odejde: 1 } as any, { q } as any, 'dvur').pozn);
      const kusu = [...S.store, ...S.inv, ...(doma.sklad || [])].filter(s => s.i === 'samopal'),
        kdo = `odchod ${jak}${plno ? ', plný sklad' : ''}`;
      over(!doma.crew.includes(q), `${kdo}: neodešel`);
      over(kusu.length === 1 && kusu[0].z === 15 && kusu[0].up?.[0] === 'tlumic' && kusu[0].q === 2, `${kdo}: zbylo ${text(kusu)}`);
      over(!q.eq || !Object.keys(q.eq).length, `${kdo}: zbraň je na dvou místech`);
      over(/kalašnikov, vatník/.test(zprava), `${kdo}: hráč se nedozví, co zbylo (${zprava.slice(0, 120)})`);
      if (plno && S.city === 'vorkuta') over(pocet(S.store, 'srot') === pred, `${kdo}: ze skladu ubylo`);
    }
  over(nechaVystroj({ eq: {} } as any, []) === '' && nechaVystroj({} as any, []) === '', 'kdo nic nemá, nic nenechá');

  // ═════════ 7. rada před vánicí ví, že v kamnech ještě hoří ═════════
  for (const topi of [0, 60, 150, 5000])
    for (const uhli of [0, 1, 40]) {
      const { G } = nova('vorkuta', 171995);
      S.t = 9 * 1440 + 20 * 60;
      G.c.lidi = 6;
      Object.values(G.c.houses as any).forEach((h: any) => (h.druh = 'panelak'));
      G.c.stations.kamna = 1;
      G.c.topi = topi ? S.t + topi : 0;
      S.store = uhli ? [kusy('uhli', uhli)] : [];
      S.van = { ut: true, od: S.t - 60, do: S.t + 120, kr: 'sever', dal: S.t + 60, b: [] } as any;
      const r = priprava().find(x => x.k === 'teplo'),
        kdo = `vánice, kamna ještě ${topi} min, uhlí ${uhli}`;
      over(!!r, `${kdo}: rada chybí`);
      if (!r) continue;
      over(topi < 120 || !r.treba, `${kdo}: chce ${r.treba}, a přitom dohoří samo`);
      over(topi || r.treba > 0, `${kdo}: studená kamna, a nechce nic`);
      over(topi < 120 || r.dni === 99, `${kdo}: vydrží prý ${r.dni} dne`);
    }

  // ═════════ 8. dvojklik na práci, která trvá, ji neudělá dvakrát ═════════
  {
    SPD.sim = false;
    const kroky: (() => void)[] = [],
      ram = (globalThis as any).requestAnimationFrame;
    let cas = 0;
    const ted = performance.now;
    (globalThis as any).requestAnimationFrame = (f: () => void) => kroky.push(f);
    performance.now = () => cas;
    const prvek: any = { style: {}, textContent: '' },
      ui: any = Object.assign(Object.create(Ui.prototype), {
        rg: { style: {}, querySelectorAll: () => [prvek, prvek], querySelector: () => prvek },
        G: { me: { px: 0, y: 0, pz: 0 }, mode: 'volno' },
        kde: () => ({ x: 0, y: 0 }),
        toast: bez,
        prace: null
      }),
      dobehni = async (ms = 1e5) => {
        for (let i = 0; i < 12; i++) {
          cas += ms / 12;
          kroky.splice(0).forEach(f => f());
          for (let k = 0; k < 6; k++) await Promise.resolve();
        }
      };
    for (const [popis, A, cekam] of [
      ['jeden klik', ['Kope'], 1],
      ['dvojklik', ['Kope', 'Kope'], 1],
      ['pětkrát', ['Kope', 'Kope', 'Kope', 'Kope', 'Kope'], 1],
      ['jiná práce', ['Kope', 'Hledá'], 1]
    ] as [string, string[], number][]) {
      const hotovo: string[] = [],
        nedokonceno: string[] = [];
      for (const cs of A) void ui.busy(2000, cs).then((x: boolean) => (x ? hotovo : nedokonceno).push(cs));
      await dobehni();
      over(hotovo.length === cekam && hotovo[0] === A[A.length - 1], `${popis}: hotovo ${text(hotovo)}`);
      over(nedokonceno.length === +(popis === 'jiná práce'), `${popis}: přerušeno ${text(nedokonceno)}`);
      // a po dodělání jde totéž začít znovu
      let znovu = 0;
      void ui.busy(2000, A[0]).then((x: boolean) => (znovu += +x));
      await dobehni();
      over(znovu === 1, `${popis}: podruhé už to nejde`);
    }
    // přerušené se dá začít znovu taky
    let vysl: boolean[] = [];
    void ui.busy(2000, 'Kope').then((x: boolean) => vysl.push(x));
    ui.cancel = true;
    await dobehni();
    void ui.busy(2000, 'Kope').then((x: boolean) => vysl.push(x));
    await dobehni();
    over(text(vysl) === '[false,true]', 'přerušená práce: ' + text(vysl));
    (globalThis as any).requestAnimationFrame = ram;
    performance.now = ted;
    SPD.sim = true;
  }
  // ═════════ 9. směna v metru jednou za den, maják jednou navždy ═════════
  for (const kliku of [1, 2, 4]) {
    const { G } = nova('moskva', 4242);
    G.ui.busy = async () => true;
    G.ui.situace = async () => null;
    Object.assign(G, { save: bez, isHome: () => true, poSmrti: () => false, city: G.city });
    S.nrg = 100;
    const q: any = { G, s: 0, d: {}, F: {}, lidi: [] };
    const st = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find(s => {
      try {
        q.s = s;
        return !!(MM as any).nanecisto(q).prace && !!STANICE[s]?.prace;
      } catch {
        return false;
      }
    });
    over(st != null, 'v metru není práce');
    q.s = st;
    const { prace } = MM.nanecisto(q) as any;
    void (await Promise.race([Promise.all(Array.from({ length: kliku }, () => prace(q))), new Promise(r => setTimeout(r, 20))]));
    const P = STANICE[st!].prace!;
    over(S.stats.praceMetro === 1, `metro, ${kliku} kliků: směn ${S.stats.praceMetro}`);
    over(MM.pet() === P.pet, `metro, ${kliku} kliků: mzda ${MM.pet()} místo ${P.pet}`);
    MM.nanecisto(null);
    const v: any = { G, c: 2, f: 9, k: 'majak', d: {}, F: { body: {} }, g: { add: bez } };
    MV.nanecisto(v);
    G.xpBody = 0;
    for (let i = 0; i < kliku; i++) await MV.sviceniMajaku(G, v);
    over(S.stats.majaku === 1 && G.xpBody === 620, `maják, ${kliku} kliků: ${S.stats.majaku}×, zkušenosti ${G.xpBody}`);
    MV.nanecisto(null);
  }
  // ═════════ 10. ve vlaku se počítá jen jídlo, které si tam člověk vezme sám ═════════
  const jizda = (vag = ['sluzba'], nak = [kusy('uhli', 200)]) => {
    const q = kolej('vorkuta', vag);
    q.a.nak = nak;
    Object.assign(S, { inv: [], store: [], food: 60, water: 90, warm: 90, nrg: 90, hp: 90 });
    return q;
  };
  const esus = (co: string, n = 1): any => ({ i: 'esus', n, u: [co, '6'] });
  for (const kamna of [false, true])
    for (const [co, vec, sni] of [
      ['chleb', kusy('chleb', 2), 1],
      ['svařák', esus('svarak', 2), 0],
      ['břečka', esus('brecka', 2), 0],
      ['syrové brambory', kusy('brambory', 2), 2],
      ['syrové maso', kusy('maso', 2), 2],
      ['vodka', kusy('vodka', 2), 0]
    ] as [string, any, number][]) {
      const { G, a } = jizda([KAMNA[+kamna]]),
        ma = sni === 1 || (sni === 2 && kamna),
        kdo = `${co} ve vlaku ${kamna ? 's kamny' : 'bez kamen'}`;
      over(variVlak(a) === kamna, `${kdo}: vaří ${variVlak(a)}`);
      S.inv = [structuredClone(vec)];
      over(sniSe(a, S.inv[0]) === !!ma, `${kdo}: sní se ${sniSe(a, S.inv[0])}`);
      S.store = [kusy('tusonka', 40)];
      const c = planCesty(G, 'pecora', a, 'vorkuta'),
        vol = nalozit(a, c),
        konz = vol.L.find(x => x[0] === 'tusonka')?.[1] || 0;
      over(porciVeVlaku(a, []) === (ma ? 2 : 0), `${kdo}: porcí ${porciVeVlaku(a, [])}`);
      over(konz >= c.jidlo - (ma ? 2 : 0), `${kdo}: potřeba ${c.jidlo}, naloží se jen ${konz} konzerv`);
      over(co === 'břečka' || ma || porciNavic(a) > 0 || co === 'vodka', `${kdo}: hráč neví, že to nikdo nesní`);
      naloz(a, vol.L);
      over(porciVeVlaku(a, []) >= c.jidlo, `${kdo}: po naložení ${porciVeVlaku(a, [])} porcí z ${c.jidlo}`);
      over(nastup(G, a), `${kdo}: nenastoupí`);
      // stejně to vidí i ten, kdo už uvnitř sedí
      const [b, sec, f] = S.cities[S.city].own[0].split('/').map(Number);
      Object.assign(G, { isHome: () => true, floor: { b: { id: b }, sec, f } });
      over(snimSam(G, S.inv[0] || structuredClone(vec)) === !!ma, `${kdo}: uvnitř se rozhodne jinak`);
    }
  // mezi ešusy se naloží jen ty k jídlu, ať leží v jakémkoliv pořadí
  for (const L of [
    ['brecka', 'gulas'],
    ['gulas', 'brecka'],
    ['svarak', 'gulas']
  ]) {
    const { a } = jizda();
    S.store = L.map(x => esus(x, 2));
    naloz(a, [['esus', 2]]);
    over(text(a.nak.filter((s: any) => s.i === 'esus').map((s: any) => [s.u[0], s.n])) === '[["gulas",2]]', `ešusy ${L}: naložilo se ${text(a.nak)}`);
  }
  // ═════════ 11. co se nevejde do skladu ve vlaku, to se nevejde ani pod jeho vlastním jménem ═════════
  for (const [plno, jede] of [
    [false, false],
    [true, false],
    [false, true],
    [true, true]
  ]) {
    const { G, a } = jizda(['sluzba'], [kusy('uhli', 120), kusy('chleb', 20)]);
    if (plno) add(a.nak, kusy('srot', Math.max(0, vejde(a.id, 'srot') - 1)));
    over(nastup(G, a), 'nenastoupí');
    over(S.store === a.nak, 've vlaku není skladem náklad');
    if (jede) {
      over(rozjed(G, planCesty(G, 'pecora', a, a.kde)) === 'ok', 'neodjede');
      // uhlí, které ještě neshořelo, si svoje místo drží
      over(nespaleno('drevo') > 0, 'za jízdy není nic stranou');
    }
    for (const i of ['drevo', 'uhli', 'ocel', 'chleb'])
      over(
        vejde('sklad', i) === vejde(a.id, i),
        `${plno ? 'plný' : 'volný'} vlak${jede ? ' za jízdy' : ''}, ${i}: sklad ${vejde('sklad', i)}, vůz ${vejde(a.id, i)}`
      );
  }
  // ═════════ 12. Břečka není jídlo pro druhé, ať leží kdekoliv ═════════
  for (const L of [['brecka'], ['brecka', 'gulas'], ['gulas', 'brecka'], ['gulas']]) {
    const { G } = nova('vorkuta', 171995);
    S.inv = L.map(x => esus(x, 1));
    const dobre = +L.includes('gulas'),
      o: any = { cs: 'Dát najíst', ic: 'food', p: 100, jid: 1, ok: { t: '' } },
      r = smi(o, G, 'dvur');
    over(r.ok === !!dobre, `ešusy ${L}: jde ${r.ok}`);
    over(dobre || /Břečka/.test(r.proc || ''), `ešusy ${L}: důvod „${r.proc}“`);
    if (!r.ok) continue;
    zaplat(o, 'dvur', G);
    over(
      !S.inv.some((s: any) => s.u?.[0] === 'gulas') && S.inv.filter((s: any) => s.u?.[0] === 'brecka').length === L.length - 1,
      `ešusy ${L}: zbylo ${text(S.inv)}`
    );
  }
  // ═════════ 13. hodiny strávené příhodou ve vlaku jsou hodiny ve vlaku: jí se, pije a spravuje ═════════
  for (const kde of ['cesta', 'dvur'] as const) {
    const { G, a } = jizda([KAMNA[1], 'dilna'], [kusy('uhli', 200), kusy('tusonka', 30), kusy('voda', 30)]);
    over(nastup(G, a), 'nenastoupí');
    Object.assign(S, { food: 30, water: 30 });
    a.st = 50;
    G.useky = Hra.prototype.useky;
    const pred = pocet(a.nak, 'tusonka');
    ucin(G, { h: 6 } as any, {}, kde);
    over(
      pocet(a.nak, 'tusonka') < pred && S.food > 30,
      `příhoda ve vlaku (${kde}): hladoví vedle zásob, jídlo ${S.food}, konzerv ${pred} → ${pocet(a.nak, 'tusonka')}`
    );
    over(S.water > 30, `příhoda ve vlaku (${kde}): voda ${S.water}`);
  }
  // ═════════ 14. řízení: jedna cesta naučí totéž, ať se na ní staví kolikrát chce ═════════
  for (const v of [0, 24.8, 49.7, 74.9, 99.95])
    for (const km of [40, 250, 438, 1500]) {
      const { G } = nova('vorkuta', 171995);
      void G;
      const cele = naucila(v, 0, km);
      over(cele >= 0 && v + cele <= 100 + 1e-9, `řízení z ${v} po ${km} km: +${cele}`);
      over(naucila(v, 0, km + 400) >= cele - 1e-9, `řízení z ${v}: delší cesta naučí míň`);
      over(naucila(v, 2, km) <= cele + 1e-9, `řízení z ${v}: po dvou lekcích naučí víc`);
    }
  for (const zac of [24.75, 49.7, 74.8])
    for (const [kolik, dnes] of [
      [1, 0],
      [2, 0],
      [3, 0],
      [1, 3]
    ]) {
      const vys: any[] = [];
      for (const n of [0, kolik]) {
        const { G, a } = kolej('vorkuta', ['sluzba', 'spaci']);
        Object.assign(S, { inv: [kusy('chleb', 20)], food: 90, water: 90 });
        S.dov.riz = zac;
        S.volby = [];
        over(nastup(G, a), 'nenastoupí');
        for (let k = 0; k <= n && a.kde !== 'pecora'; k++) {
          const r = rozjed(G, planCesty(G, 'pecora', a, a.kde));
          if (r !== 'ok') throw Error('odjezd ' + r);
          const j = S.vlak!.j!;
          if (k < n) {
            S.t = j.t0 + (j.t1 - j.t0) * 0.1;
            zabrzdi(G);
          }
          S.t = j.t1;
          // těsně předtím už řídil něco jiného: i to se počítá stejně
          if (!k && dnes) S.cv['cesta' + dayN()] = [S.t - 5, dnes];
          dojel(G, a, j);
        }
        over(a.kde === 'pecora', `řízení: ${n} zastávek, skončil v ${a.kde}`);
        vys.push([S.dov.riz, S.volby.filter((x: any) => x[0] === 'riz').length]);
      }
      over(
        Math.abs(vys[0][0] - vys[1][0]) <= 0.0015 && vys[0][1] === vys[1][1],
        `řízení z ${zac}, ${kolik} zastávek, předtím ${dnes} lekcí: ${text(vys[1])} místo ${text(vys[0])}`
      );
    }
  // ═════════ 15. frakce i trh počítají a berou jen to, co hráč dát chce ═════════
  for (const [kde, zam, nech, jde] of [
    ['sklad', false, 0, true],
    ['sklad', true, 0, false],
    ['sklad', false, 5, false],
    ['batoh', false, 0, true],
    ['batoh', true, 0, false],
    ['batoh', false, 5, true]
  ] as [string, boolean, number, boolean][]) {
    const { G } = nova('vorkuta', 171995),
      i = 'lekarnicka',
      kdo = `frakce, ${kde}${zam ? ', zamčené' : ''}${nech ? ', nechat si ' + nech : ''}`;
    S.moc.zad.armada = { i, n: 3, do: dayN() + 5 } as any;
    const L = (kde === 'sklad' ? S.store : S.inv) as any[];
    L.push(kusy(i, 4));
    if (zam) zamkni(L[0]);
    if (nech) G.c.min = { [i]: nech };
    const z = stavZadosti('armada')!;
    over(poRuce(i) === 4, `${kdo}: po ruce ${poRuce(i)}`);
    over(z.jde === jde && z.ma >= 3 === jde && !procChybi(i, 3) === jde, `${kdo}: ${text(z)}, „${procChybi(i, 3)}“`);
    over(jde || (zam ? /zamčené/ : /Necháváš/).test(procChybi(i, 3)), `${kdo}: důvod „${procChybi(i, 3)}“`);
    const r = splnZadost(G, 'armada');
    over(!!r === jde && has(L, i) === (jde ? 1 : 4), `${kdo}: splněno ${!!r}, zbylo ${has(L, i)}`);
  }
  {
    nova('vorkuta', 171995);
    over(/Chybí 3×/.test(procChybi('lekarnicka', 3)), 'nic nemá: ' + procChybi('lekarnicka', 3));
    S.inv = [kusy('lekarnicka', 2)];
    S.store = [kusy('lekarnicka', 2)];
    odevzdej('lekarnicka', 3);
    over(pocet(S.inv, 'lekarnicka') + pocet(S.store, 'lekarnicka') === 1 && naZak('lekarnicka') === 1, 'odevzdalo se jinak, než mělo');
  }
  // ═════════ 16. padlý se počítá jednou, ať padl jakkoliv; kdo se vzdal, je zahnaný, ne mrtvý ═════════
  for (const jak of ['boj', 'okno', 'dvůr', 'kapitulace', 'útěk']) {
    const { G, f, postav } = boj();
    delete G.killed;
    delete G.zahnan;
    G.c.board = [{ id: 'z', k: 'zabij', i: 'lupic', n: 3, h: 0, r: [], on: true }];
    Object.assign(G, { sense: bez, lit: bez, svetloBytu: () => undefined, slain: Dvur.prototype.slain, floatMe: bez });
    Object.assign(f, { odejde: Fight.prototype.odejde, yield: (Fight.prototype as any).yield });
    const e = postav('lupic', 4);
    postav('lupic', 6);
    e.name = 'A';
    if (jak === 'boj') f.kill(e);
    else if (jak === 'dvůr') G.slain(e);
    else if (jak === 'kapitulace') f.yield(e);
    else if (jak === 'útěk') f.odejde(e);
    else {
      let kl = '';
      for (const b of G.city.blds.filter(obytny))
        for (let s = 0; s < b.tpl.length && !kl; s++)
          for (let p = 0; p < 4 && !kl; p++)
            for (const n of [1, 2]) if (!kl && hlidkyKdo(G, b.id, s, p, n).some(x => x[1] === 'lupic')) kl = [b.id, s, p, n].join('/');
      S.eq.zbran = { i: 'sks', n: 1, z: 5 } as any;
      strelDoOkna(G, kl);
    }
    const mrtvych = +!['kapitulace', 'útěk'].includes(jak);
    over(
      (S.stats.zabito || 0) === mrtvych && (S.stats['z:lupic'] || 0) === mrtvych,
      `${jak}: padlých ${S.stats.zabito || 0}, lupičů ${S.stats['z:lupic'] || 0}`
    );
    over(G.c.board[0].h === 1, `${jak}: na lístku ${G.c.board[0].h}`);
  }
  // ═════════ 17. a 18. co po hráči chtějí, to se tu dá splnit: byt od první chvíle, cizí byt jen tam, kde nějaký zbyl ═════════
  for (const p of ['svetlo', 'vzkaz', 'najit'])
    for (const bydli of [true, false])
      for (const volno of [true, false])
        for (const druh of [true, false]) {
          const { G } = nova('vorkuta', 171995),
            q = clen(G, 60, { ver: 60 }),
            k = S.lide[q.id];
          if (druh) S.parta = [q];
          k.prani = q.prani = p;
          if (!bydli) G.c.base.b = -1;
          mestoMa.byty = true;
          if (!volno) for (const b of G.city.blds.filter(obytny)) for (let v = 0; v < b.tpl.length; v++) G.house(b.id, v).mine = true;
          over(G.jeVolnyByt() === !!G.volnyByt(), `volný byt: ${G.jeVolnyByt()}, a losem ${G.volnyByt()}`);
          over(G.jeVolnyByt() === volno, `volný byt: ${G.jeVolnyByt()} místo ${volno}`);
          const ne = slibNe(k, G),
            kdo = `přání ${p}, bydlí ${bydli}, volno ${volno}, ${druh ? 'parťák' : 'cizí'}`;
          if (p === 'svetlo') over(!druh || !ne === bydli, `${kdo}: „${ne}“`);
          else over(!ne === volno, `${kdo}: „${ne}“`);
          const o = druh && moznostiDruh(G, q).find(x => x.id === 'slib');
          if (o) over(!o.off === !ne, `${kdo}: v nabídce „${o.off}“`);
        }
  // ═════════ 19. výtah jede i na proud z majáku a padlý pán zůstane padlý, i když patro bylo hotové dřív ═════════
  for (const co of ['nic', 'motor', 'maják'])
    for (const c of [2, 5]) {
      const { G } = nova('moskva', 4242),
        q: any = { G, c, f: 4, k: 'vytah', ok: false, d: {}, F: { body: { spinac: [3, 3] }, y: 0, lvl: { free: () => true } } };
      mos();
      if (co === 'motor') S.mos!.vez[c + '/v'] = 3;
      if (co === 'maják') S.mos!.maj[c] = 3;
      const { MOD } = MV.nanecisto(q) as any;
      MOD.vytah.vejdi(q);
      const L = MOD.vytah.zn(q);
      over(q.ok === (co !== 'nic') && !L.length === (co !== 'nic'), `výtah ${c}, ${co}: hotovo ${q.ok}, značek ${L.length}`);
      MV.nanecisto(null);
    }
  for (const spojenec of [false, true])
    for (const zije of [false, true]) {
      const { G } = nova('moskva', 4242);
      mos();
      // patro zůstalo hotové z doby, kdy pán držel s hráčem
      S.mos!.pan[4] = { s: 1 } as any;
      const q: any = {
        G,
        c: 4,
        f: 8,
        k: 'pan',
        ok: spojenec,
        d: { sal: 1 },
        F: { body: {}, up: undefined, b: {}, y: 0 },
        g: { add: bez, remove: bez }
      };
      G.floor = q.F;
      G.units = zije ? [{ id: 'm:4/8:pan', side: 'zly', st: 'klid', hp: 50, foe: { id: 'pan_4' } }] : [];
      G.music = G.sfx = bez;
      const { MOD } = MV.nanecisto(q) as any;
      for (let i = 0; i < 5; i++) MOD.pan.tik(q, 0.1);
      over((S.mos!.pan[4].s === 3) === !zije, `pán ${zije ? 'žije' : 'padl'}, patro hotové ${spojenec}: zapsáno ${S.mos!.pan[4].s}`);
      MV.nanecisto(null);
    }
  konec();
})();
