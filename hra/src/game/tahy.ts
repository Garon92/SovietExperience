// POZOR, PROZRAZUJE: co se stane, když v noci přijdou, a čím se to dá otočit. Každý tah má vlastní větu, vlastní protitah a vlastní konec.
// Na každý nájezd jsou nejvýš čtyři odpovědi: protitah, jít ven, spolehnout se na dvůr, zaplatit. Přesná šance je vždycky vidět předem.
import { hlidkuji } from './domov';
import { S, City, cityS, clamp, cesta, has, it, mk, add, obdobi, pocasi, spend, zRuky } from '../core/state';
import { sezona } from '../world/sezona';
import { R } from '../core/rng';
import type { Fx, Vol } from '../data/events';
import { TAHY, Tah } from '../data/najezdy';
import { audio } from '../audio/audio';
import { ic } from '../ui/kit';
import { mn } from '../core/rod';
import { pripravTvar, tvarPana } from '../ui/panfoto';
import { panHlas } from '../ui/panhlas';
import type { Hra } from './base';
import { bezHrace, drzi, drziVse, kdyPrijde, klidPana, Konec, pamet, tahNoci, veta, vrat, vyberTah } from './pani';
import { domov } from './svet';
import { bohatstvi, cenaKlidu, jeMaly } from './obrana';
import { kresliPasti } from './umim';
import { doma } from './daleko';
import { nocT } from './tma';
import { naHlidce, oken } from './obyvatele';
import { proud } from './stanice';

// ——— jak to dopadlo, když to hráč nechal na dvoře ———
const DVUR: Partial<Record<Tah, [string, string]>> = {
  zvedove: ['Pes jednou štěkl. Za plotem někdo upadl a zmizel.', 'Ráno je kolem dvora vyšlapaná pěšina.'],
  zhasinaci: ['Sklo praskalo, ale k vratům se nikdo neodvážil.', 'Lampy zhasly jedna po druhé. Pak šli do skladu.'],
  tisi: ['Někdo šlápl na poklici. Celý dům byl vzhůru.', 'Neslyšel jsi nic. Právě to je na tom to nejhorší.'],
  smecka: ['Vyli u plotu do dvou. Pak hlad šel jinam.', 'Plot měl díru. Smečka ji našla.'],
  zhari: ['Pochodně zasyčely ve sněhu jedna po druhé.', 'Nad dvorem je světlo. Ale špatné.'],
  vypinaci: ['Deset minut uplynulo. A svítí se dál.', 'Přesně po deseti minutách bylo ticho a tma.'],
  nakladak: ['Motor kašlal u vrat. Pak vycouval.', 'Naložili to beze slova, jako stěhováci.'],
  unosci: ['Dveře zůstaly zavřené. Všechny.', 'Jedna postel je prázdná a ještě teplá.'],
  zespoda: ['Dole to zadunělo a klepání přestalo.', 'Uprostřed dvora je díra a kolem ní stopy.'],
  mlha: ['Mlha se opřela o plot a zase odtekla.', 'Když mlha spadla, spadl s ní i zámek.'],
  obrneni: ['Železo zastavilo železo. Ještě to hřeje.', 'Přejeli to a ani nezpomalili.']
};

export interface Kontext {
  G: Hra;
  k: string;
  t: Tah;
  /** na kolik procent se dvůr ubrání sám */ p: number;
  /** siréna má proud a dá se pustit; odpojená nepomůže */ houka: boolean;
  cena: number;
  /** kolik čeho je po ruce tam, kde se zrovna rozhoduje */ ma(i: string): number;
  /** rozhodnuto: zapíše se to do dvora i do paměti pána */ konec(jak: Konec): void;
  /** nechat to na dvoře; padlo-li, tak s následky */ dvur(drzi: boolean): string;
}
const V = (cs: string, icona: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic: icona, p, ok, no, ...x });
/** Je doma čím rozsvítit: síť města, generátor, opravené pojistky ve vlastním vchodě, nebo reflektor na dvoře? */
const maSvetlo = (G: Hra) =>
  !!G.city.sviti || proud(G.c) > 1 || Object.values(G.c.houses).some(h => h.mine && h.el) || G.dvorek().bezi('reflektor') > 0;
/** Protitah: to jediné, co platí právě na ně. */
const PROTITAH: Partial<Record<Tah, (q: Kontext) => Vol>> = {
  zvedove: q =>
    maSvetlo(q.G)
      ? V('Rozsvítit úplně všechno', 'bulb', 100, { t: 'Na okamžik stojí jako zajíci. Pak už tam nejsou.', xp: 15, fce: () => q.konec('otocen') })
      : V('Zapálit před domem oheň', 'fire', 100, { t: 'Světlo jim nejde pod nos. Odcházejí.', xp: 15, fce: () => q.konec('otocen') }, undefined, {
          da: [['drevo', 3]]
        }),
  zhasinaci: q =>
    V(
      'Zhasnout sám a čekat potmě',
      'moon',
      Math.min(95, q.p + 35),
      { t: 'Není po čem střílet. A tuhle tmu znáš líp než oni.', stuj: 7, xp: 30, fce: () => q.dvur(true) },
      { t: 'Potmě jste se minuli. Oni sklad ne.', stuj: 7, fce: () => q.dvur(false) }
    ),
  tisi: q =>
    V(
      'Bouchat na všechno, co zvoní',
      'bell',
      55 + (naHlidce(q.G.c) || hlidkuji(q.G.c).length ? 18 : 0) + (q.houka ? 20 : 0),
      { t: 'Hrnce, poklice, roura. Někdo venku upustil tvůj zámek a utíká.', xp: 25, fce: () => q.konec('otocen') },
      { t: 'Rámus byl. Sklad už byl taky.', fce: () => q.dvur(false) }
    ),
  smecka: q => {
    // zamčené maso si hráč nechává, i když ho má dost
    const maso = zRuky([S.store, S.inv], 'maso') >= 3;
    return V(
      maso ? 'Hodit maso daleko za plot' : 'Hodit jídlo daleko za plot',
      'meat',
      100,
      { t: 'Oči se otočily za vůní. A pak už tam žádné nejsou.', xp: 20, fce: () => q.konec('otocen') },
      undefined,
      maso ? { da: [['maso', 3]], dar: 1 } : { jid: 4 }
    );
  },
  zhari: q => {
    // sníh se dá hrnout jen tam, kde leží, ať je v kalendáři cokoliv
    const snih = sezona(cityS()?.kraj || 'stred', obdobi()).snih > 0.2 || pocasi().druh === 'snih';
    return V(
      snih ? 'Nahrnout sníh kolem strojů' : 'Polít dvůr vodou',
      'water',
      Math.min(95, q.p + 40),
      { t: 'Láhve praskají a zhasínají. Dole někdo sprostě nadává.', nrg: -10, xp: 30, fce: () => q.dvur(true) },
      { t: 'Zhaslo všechno kromě jedné.', nrg: -10, fce: () => q.dvur(false) },
      snih ? {} : { da: [['voda', 5]] }
    );
  },
  vypinaci: q =>
    V('Vypnout proud dřív než oni', 'dark', 100, {
      t: 'Stojí u sloupů a nemají co vypínat. Zapisují si to.',
      stuj: 8,
      warm: -8,
      xp: 20,
      fce: () => q.konec('otocen')
    }),
  nakladak: q => {
    const pr = has(S.store, 'prkna') + has(S.inv, 'prkna') >= 4;
    return V(
      'Zatarasit cestu ke dvoru',
      'truck',
      Math.min(95, q.p + 38),
      { t: 'Auto najelo na klády a dál to nejde. Couvají beze světel.', nrg: -8, xp: 30, fce: () => q.konec('otocen') },
      { t: 'Klády odtlačili. Dali si s tím práci, tak si vybrali pečlivě.', nrg: -8, fce: () => q.dvur(false) },
      { da: [[pr ? 'prkna' : 'drevo', pr ? 4 : 5]] }
    );
  },
  unosci: q =>
    V('Schovat všechny do sklepa', 'dolu', 100, {
      t: 'Chodí po bytech a počítají prázdné postele. Vzali aspoň, co bylo po ruce.',
      nal: -1,
      xp: 20,
      fce: () => {
        const s = S.store.filter(s => !it(s).slot && !s.jm && s.n > 2)[0];
        q.konec('otocen');
        if (!s) return;
        const n = Math.min(4, Math.ceil(s.n * 0.15)),
          cs = it(s).cs;
        spend([S.store], s.i, n);
        return `−${n} ${cs}`;
      }
    }),
  zespoda: q => {
    const ci = has(S.store, 'cihly') + has(S.inv, 'cihly') >= 4;
    return V(
      'Zavalit šachtu',
      'pick',
      78,
      { t: 'Klepání zesláblo. Pak už klepe jen srdce.', nrg: -14, xp: 30, fce: () => q.konec('otocen') },
      { t: 'Kopou i do stran.', nrg: -14, fce: () => q.dvur(false) },
      { m: 'melee', da: [[ci ? 'cihly' : 'prkna', 4]] }
    );
  },
  mlha: q =>
    V(
      q.houka ? 'Pustit sirénu' : 'Bít do zvonu, dokud to jde',
      'bell',
      q.houka ? 95 : 64,
      { t: 'Mlha před tím zvukem couvá. Metr po metru.', nrg: -8, xp: 25, fce: () => q.konec('otocen') },
      { t: 'Odpověděl ti jiný zvon. Z druhé strany.', nrg: -8, fce: () => q.dvur(false) }
    ),
  obrneni: q =>
    V('Nechat jim před vraty železo', 'srot', 100, { t: 'Naložili ho a země se přestala třást.', xp: 10, fce: () => q.konec('plat') }, undefined, {
      da: [['srot', 12]],
      dar: 1
    })
};

// ——— noci, kdy nejde o rvačku ———
const otazka: Partial<Record<Tah, (q: Kontext) => Vol[]>> = {
  posel: q => {
    const pul = Math.round(q.cena / 20) * 10;
    return [
      V('Dát podíl', 'coin', 100, { t: '„S tebou je radost.“ Přepočítal to dvakrát.', fce: () => q.konec('plat') }, undefined, { rub: q.cena }),
      V(
        'Smlouvat',
        'talk',
        48,
        {
          t: '„Dobře. Dneska mi není do hádek.“',
          rub: -pul,
          dov: ['rec', 5],
          fce: () => {
            q.konec('plat');
            klidPana(q.k, 3);
          }
        },
        { t: '„Vyřídím to.“ Hadr na tyči sundal a složil.', fce: () => brzy(q, 2) },
        { m: 'talk', az: pul, vp: pul + ' ₽' }
      ),
      V(
        'Posadit ho k čaji',
        'tea',
        100,
        {
          t: 'Hřeje si ruce a mluví. Víc, než měl.',
          fce: () => {
            brzy(q, 3);
            const c = S.cities[q.G.c.id] as City,
              P = pamet(q.k),
              n = P.noc!;
            P.tah = vyberTah(q.k, c, n);
            P.tahN = n;
            return `Za ${mn(n - nocT(), 'noc', 'noci', 'nocí')}: ${TAHY[P.tah as Tah].cs.toLowerCase()}. Pomůže: ${TAHY[P.tah as Tah].rada}`;
          }
        },
        undefined,
        { da: [['caj', 1]] }
      ),
      V('Vyhodit ho', 'exit', 100, { t: '„Jak myslíš.“ Usmál se. Zuby měl zlaté všechny.', nal: 1, fce: () => brzy(q, 2) })
    ];
  },
  dav: q => {
    const n = clamp(4 + Math.round(oken(q.G.c) / 2), 4, 12),
      d = q.ma('uhli') >= 6 ? 'uhli' : 'drevo';
    return [
      V(
        'Nakrmit je',
        'food',
        100,
        {
          t: 'Jedí potichu a každý řekne svoje jméno. Ráno tu jeden z nich zametá.',
          pov: { m: 8 },
          nal: 1,
          jde: 1,
          xp: 30,
          fce: () => q.konec('otocen')
        },
        undefined,
        { jid: n }
      ),
      V(
        'Rozdělat jim venku oheň',
        'fire',
        100,
        { t: 'Zpívají, dokud hoří. Pak jdou dál a nic nechybí.', pov: { m: 5 }, xp: 20, fce: () => q.konec('otocen') },
        undefined,
        { da: [[d, 6]] }
      ),
      V(
        'Mluvit s nimi',
        'talk',
        46,
        { t: 'Řekl jsi jim, kde se svítí a mají místo. Šli.', pov: { m: 3 }, dov: ['rec', 5], xp: 25, fce: () => q.konec('otocen') },
        { t: '„Tady se svítí taky.“ A měli pravdu.', ztr: 0.16, fce: () => q.konec('uspel') },
        { m: 'talk' }
      ),
      V('Zamknout a zhasnout', 'zamek', 100, {
        t: 'Šli kolem dlouho. Něco vzali, a nikdo se neohlédl.',
        pov: { m: -4 },
        ztr: 0.1,
        fce: () => q.konec('uspel')
      })
    ];
  },
  nikdo: q => {
    const ticho = () => q.konec('nic');
    return [
      V('Otevřít', 'door', 100, { t: 'Prázdná chodba. Jen světlo na konci právě zhaslo.', xp: 12, fce: ticho }),
      V('Zeptat se, kdo je tam', 'talk', 100, { t: 'Odpovědělo ti to. Tvým hlasem.', xp: 12, fce: ticho }),
      V('Nedýchat', 'quiet', 100, { t: 'Ještě chvíli tam někdo stál. Pak přestal.', xp: 12, fce: ticho })
    ];
  },
  mraz: q => {
    const u = q.ma('uhli') >= 8;
    return [
      V(
        'Přikládat celou noc',
        'fire',
        100,
        { t: 'Kamna rudnou a zeď za nimi zpívá. Vydržela.', nrg: -10, warm: 15, xp: 25, fce: () => q.konec('odrazen') },
        undefined,
        { da: [[u ? 'uhli' : 'drevo', u ? 8 : 10]] }
      ),
      V(
        'Všichni do jedné místnosti',
        'people',
        76,
        { t: 'Dýcháte jeden na druhého. K ránu někdo začal vyprávět.', nal: 1, warm: -6, xp: 25, fce: () => q.konec('odrazen') },
        { t: 'Hřáli jste se, ale ne dost.', warm: -26, nal: -1, fce: () => q.konec('uspel') },
        { m: 'heat' }
      ),
      V('Zabalit se a přečkat to', 'bed', 100, { t: 'Do rána praskla trubka a hrnek u postele.', warm: -30, rozbij: 1, fce: () => q.konec('uspel') })
    ];
  },
  host: q => [
    V(
      'Pustit ho k teplu',
      'door',
      100,
      {
        t: 'Jedl pomalu a díval se na tvoje ruce. Pak poděkoval jménem.',
        xp: 25,
        fce: () => {
          q.konec('plat');
          const dar = R.pick(['medaile', 'hodinky', 'kaviar', 'harmonika', 'esus']);
          add(S.inv, mk(dar, 1, 40));
          return `Na stole nechal: ${it(dar).cs}`;
        }
      },
      undefined,
      { jid: 1 }
    ),
    V(
      'Mluvit přes dveře',
      'talk',
      58,
      { t: '„Rozumný člověk,“ řekl. A bylo slyšet, jak si to pamatuje.', dov: ['rec', 4], xp: 20, fce: () => q.konec('otocen') },
      { t: 'Ptal se jen na jedno. Kolik vás tam je.', fce: () => q.konec('nic') },
      { m: 'talk' }
    ),
    V('Nechat zavřeno', 'zamek', 100, {
      t: 'Stál tam do půlnoci. Pak hůl zaťukala na schodech.',
      fce: () => {
        q.konec('nic');
        if (q.k) pamet(q.k).noc = nocT() + 3;
      }
    })
  ]
};
/** Odešel s nepořízenou: ti další přijdou dřív. */
function brzy(q: Kontext, noci: number) {
  q.konec('nic');
  if (q.k) pamet(q.k).noc = nocT() + noci;
}

// ——— okno ———
/** Tři čísla, podle kterých se hráč rozhodne: kolik, co chtějí a na kolik se dvůr ubrání. */
export function cisla(t: Tah, n: number, p: number): string {
  const Q = TAHY[t],
    b = (i: string, m: string, v: string, c = '') => `<span class="${c}">${ic(i)}<span><small>${m}</small>${v}</span></span>`;
  if (Q.jak === 'nic') return '';
  return (
    b(Q.ic, 'kolik jich je', n ? (n === 1 ? 'jeden' : 'asi ' + n) : '?') +
    b('target', 'co chtějí', Q.chce) +
    b('armor', 'dvůr se ubrání', p + ' %', p >= 65 ? 'dob' : p < 35 ? 'zle' : '')
  );
}
/** Všechny odpovědi na tah, v pořadí: protitah, ven, dvůr, zaplatit. */
export function odpovedi(q: Kontext, ven: (() => void) | null, kde: 'doma' | 'venku' | 'daleko' = 'doma'): Vol[] {
  const { t, k, p, cena } = q,
    Q = TAHY[t];
  if (Q.jak === 'nic') return otazka[t]!(q);
  const [ok, no] = DVUR[t]!,
    o: Vol[] = [];
  if (kde !== 'daleko') o.push(PROTITAH[t]!(q));
  if (ven)
    o.push(
      V(kde === 'venku' ? 'Počkat si na ně tady' : kde === 'daleko' ? 'Běžet domů' : 'Jít ven', 'swords', 100, { t: '', fce: ven }, undefined, {
        hned: 1
      })
    );
  o.push(
    V(
      jeMaly(q.G.c) && kde !== 'daleko' ? 'Zamknout a držet dveře' : 'Nechat to na dvoře',
      jeMaly(q.G.c) ? 'zamek' : 'home',
      p,
      { t: ok, fce: () => q.dvur(true) },
      { t: no, fce: () => q.dvur(false) },
      { dvora: 1 }
    )
  );
  if (k && t !== 'smecka' && t !== 'zvedove' && t !== 'obrneni')
    o.push(
      V('Zaplatit za klid', 'coin', 100, { t: 'Přepočítali to a odešli. Ani nepozdravili.', fce: () => q.konec('plat') }, undefined, { rub: cena })
    );
  return o;
}
export function kontext(G: Hra, k: string, t: Tah): Kontext {
  const o = G.odds(undefined, t);
  return {
    G,
    k,
    t,
    p: G.ubrani(o),
    houka: G.dvorek().bezi('sirena') > 0,
    cena: cenaKlidu(S.store, oken(G.c)),
    ma: i => has(S.store, i) + has(S.inv, i),
    konec: jak => G.konec(k, t, jak),
    dvur: drzi => {
      const N = bezHrace(G.dvorek(), k, t, o.n, drzi);
      G.navic = [0, -1];
      G.yard.index();
      G.solids();
      kresliPasti(G as any);
      if (drzi) G.xp(20 + o.n * 5);
      return N.slice(1).join('. ').replace(/\.\./g, '.');
    }
  };
}
/** Přišli a hráč je doma nebo na dvoře. Ukáže je a nechá ho rozhodnout. */
export async function prijeli(G: Hra, pozde: boolean): Promise<void> {
  const c = G.c,
    { k, t } = tahNoci(c, G.nid()),
    Q = TAHY[t],
    e = G.gate(),
    venku = !G.floor && !!e && Math.hypot(G.me.x - e[0], G.me.z - e[1]) < 48;
  if (pozde) return void (G.auto(), G.dospi());
  if (!G.isHome() && !venku) return doma(G, k, t);
  const q = kontext(G, k, t),
    n = G.size(t);
  let zive = false,
    hotovo = false;
  const zav = q.konec,
    dv = q.dvur;
  q.konec = jak => ((hotovo = true), zav(jak));
  q.dvur = d => ((hotovo = true), dv(d));
  audio.sfx(Q.jak === 'nic' ? 'klepani' : Q.zvuk);
  // nejdřív je slyšet, kdo jde, a teprve pak siréna; kdo je odbyl hned, tomu už houkat nebude
  if (Q.jak !== 'nic' && t !== 'tisi') setTimeout(() => hotovo || audio.sfx('horn', { vol: 0.5 }), 1300);
  await G.ui.situace(
    {
      s: {
        id: 'noc_' + t,
        kde: ['dvur'],
        ic: Q.ic,
        t: Q.zn,
        obr: k && Q.jak !== 'nic' ? tvarPana(k) : undefined,
        pas: cisla(t, n, q.p),
        o: odpovedi(q, () => (zive = true), venku ? 'venku' : 'doma')
      },
      k: {}
    } as any,
    'dvur'
  );
  if (zive) {
    G.nap = 0;
    if (!G.floor) return G.live();
    G.exit();
    // na pomalém počítači trvají dveře déle; dokud hráč není opravdu venku, nájezd nezačne a neztratí se
    let i = 0;
    const venku = () => {
      if ((G.floor || G.lock) && ++i < 90) return void setTimeout(venku, 100);
      if (G.floor) G.auto();
      else if (G.mode === 'volno') G.live();
    };
    setTimeout(venku, 500);
    return;
  }
  if (!hotovo) G.auto();
  poNoci(G, k);
  G.checkGoals();
  G.save();
  G.ui.hud();
  G.dospi();
}

// ——— co se řekne předem a potom ———
/** Večer před nájezdem: pán se ozve a napoví. Bez pána to řekne ulice. Kdo na to má cestu, smí zasáhnout dřív. */
export function predNoci(G: Hra, t: Tah) {
  const { k } = tahNoci(G.c, G.nid()),
    Q = TAHY[t];
  pripravTvar(k);
  if (k) panHlas(G, k, veta(k, 'pred', t), 'zle');
  else if (Q.jak !== 'nic') G.ui.toast('V noci někdo přijde', 'sirena', -1);
  if (Q.jak === 'nic' || jeMaly(G.c) || !(cesta('stin') || cesta('kupec'))) return;
  const zver = t === 'smecka',
    c = G.c,
    n = G.nid(),
    at = kdyPrijde(c, n),
    klid = (noci: number) => () => {
      G.konec(k, t, 'otocen');
      // za cizí partu nikdo další neručí: platí to jen na dnešek
      if (k) klidPana(k, noci);
      return k && noci > 1 ? `Klid na ${mn(noci, 'noc', 'noci', 'nocí')}` : 'Dnes v noci klid';
    },
    o: Vol[] = [];
  if (cesta('stin'))
    o.push(
      V(
        zver ? 'Odlákat je' : 'Poškodit jim výstroj',
        'moon',
        42,
        { t: zver ? 'Vyjí o tři kopce dál.' : 'Do rána budou hledat boty.', xp: 40, h: 2, nrg: -14, dov: ['tic', 6], fce: klid(3) },
        { t: 'Praskla větvička. Samozřejmě.', h: 1, nrg: -8, boj: [zver ? 'vlk' : 'lupic', 2] },
        { m: 'quiet' }
      )
    );
  if (cesta('kupec'))
    o.push(
      zver
        ? V('Nechat jim maso', 'meat', 100, { t: 'Olizují se. Dnes už nikam nejdou.', fce: klid(3) }, undefined, { da: [['maso', 4]], dar: 1 })
        : V('Poslat jim peníze', 'coin', 100, { t: 'Vzkázali, že tě mají rádi.', dov: ['obc', 6], fce: klid(4) }, undefined, {
            rub: Math.max(60, Math.round(cenaKlidu(S.store, oken(G.c)) * 0.09) * 10)
          })
    );
  o.push(V('Počkat doma', 'home', 100, { t: 'Ať přijdou.' }));
  G.spust(
    {
      s: {
        id: 'predem',
        kde: ['dvur'],
        // než se okno otevře, mohli už přijít a odejít: pak není komu platit
        plati: () => G.nid() === n && S.t < at && kdyPrijde(c, n) === at && tahNoci(c, n).t === t,
        ic: Q.ic,
        t: zver ? 'Víš, kde se smečka schází. Je to kousek.' : 'Víš, kde dnes táboří. Je to hodina cesty.',
        o
      },
      k: {}
    },
    'dvur',
    5200
  );
}
/** Po rozhodnuté noci se pán ozve: posměch, vztek, uznání. Ne pokaždé. */
export function poNoci(G: Hra, k: string) {
  if (!k) return;
  const P = pamet(k),
    kdy = P.posl;
  if (!kdy || kdy === 'nic' || !R.ch(P.n < 2 ? 1 : 0.6)) return;
  const uci = kdy === 'odrazen' && P.odr > 1 && R.ch(0.5);
  setTimeout(
    () =>
      G.mode === 'volno' &&
      !G.ui.cur &&
      panHlas(G, k, veta(k, kdy === 'uspel' ? 'uspel' : kdy === 'plat' ? 'plat' : uci ? 'uci' : 'odrazen'), kdy === 'uspel' ? 'vesele' : 'zle'),
    2600
  );
}

// ——— co mají u sebe ———
/** Výkupné za člověka nebo stroj, který si pán odvezl. */
export const vykupne = (typ: 'clovek' | 'stroj') =>
  Math.round((typ === 'clovek' ? 90 : 60) + S.lvl * (typ === 'clovek' ? 14 : 9) + Math.min(240, bohatstvi(S.store) * 0.02));
/** Okno o tom, co nebo koho mají. Pokaždé stejné volby: zaplatit, dojít si pro něj, nebo počkat, až se vrátí sám. */
export function zpetOkno(G: Hra, k: string, id?: string, sama = false): boolean {
  const x = drzi(k).find(m => !id || m.id === id);
  if (!x) return false;
  const lidi = G.c.crew.filter(q => !q.vyp && (q.zran || 0) <= S.t).length + S.parta.length,
    dni = Math.max(1, x.do - nocT()),
    vratit = () => vrat(k, x, G),
    cl = x.typ === 'clovek';
  x.rek = 1;
  G.spust(
    {
      s: {
        // každý zajatec má svoje okno: druhé se nesmí ztratit jen proto, že se to první teprve zavírá
        id: 'zpet:' + x.id,
        plati: () => drzi(k).includes(x),
        kde: ['dvur'],
        ic: cl ? 'person' : 'truck',
        obr: tvarPana(k),
        t: cl ? `„${x.cs} se má dobře. Zatím.“` : `„${x.cs}. Pěkný kousek. Ptá se po tobě.“`,
        o: [
          V(
            'Zaplatit výkupné',
            'coin',
            100,
            {
              t: cl
                ? 'Ráno stojí u dveří. Dvě hodiny je ticho.'
                : S.city === domov()
                  ? 'Složili to u vrat. I s účtenkou.'
                  : 'Odvezou to k tobě domů. I s účtenkou.',
              nal: cl ? 1 : 0,
              fce: vratit
            },
            undefined,
            { rub: vykupne(x.typ) }
          ),
          V(
            'Dojít si tam v noci',
            'swords',
            40 + Math.min(24, S.lvl * 2) + Math.min(16, lidi * 4),
            { t: 'Hlídač spal. Klíč měl na krku.', h: 3, nrg: -20, xp: 60, dov: ['tic', 5], fce: vratit },
            { t: 'Čekali na to. Utéct se podařilo jen tak tak.', h: 3, nrg: -24, hp: -18 },
            { m: 'quiet' }
          ),
          V('Počkat', 'clock', 100, { t: `Déle než ${mn(dni, 'den', 'dny', 'dní')} si nikoho nenechávají. Říká se.` })
        ]
      } as any,
      k: {}
    },
    'dvur',
    300,
    !sama
  );
  return true;
}
/** Ráno po únosu se pán ozve sám, jednou. Dál už je to na hráči. */
export function ranniVykupne(G: Hra) {
  if (G.mode !== 'volno' || G.ui.cur || G.rd || !G.isHome()) return;
  const q = drziVse().find(([, x]) => !x.rek);
  if (q) zpetOkno(G, q[0], q[1].id, true);
}
