// POZOR, PROZRAZUJE: co hráč řekne celému Svazu, kdo mu odpoví a co to udělá. Totéž studio je v televizní věži i u vlastního vysílače doma.
// Za jednu noc jedno vysílání a nikdy z toho nejsou rovnou peníze: lidé přijdou, jen když mají kde bydlet a co jíst, kupci platí víc tři dny a pán si nechá poradit jednou za čas.
import type { Hra } from './base';
import { S, City, Clovek, HlasS, clamp, dayN, hour, kdeSviti, stat } from '../core/state';
import { R, hash, rng } from '../core/rng';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { CITIES } from '../data/cities';
import { KRAJ, KRAJE_SVAZU } from '../data/kraje';
import { misto, obecM, kMestu } from '../data/mista';
import { VYSTAVISTE } from '../data/moskva';
import { STANICE } from '../data/radio';
import { SEFOVE } from '../data/nepratele';
import { ZBOZI } from '../data/zbozi';
import type { VlnaD } from '../audio/audio';
import { domov } from './svet';
import { kmCesty } from './doprava';
import { nasobek } from './obchod';
import { cisla } from './moc';
import { prijdou, Strop, stropy, volnoJmen } from './obyvatele';
import { jmenoPana, pamet, panD, panDomova } from './pani';
import { hl, pridejHlas, sigH, slova } from './hlasy';
import { KDY, nocT } from './tma';
import { novyClovek, veta } from './lide';
import type { Dov } from '../data/postava';
import { zapis } from './denik';
import { mos, stalo } from './moskva';

export type Rec = 'lide' | 'ceny' | 'hudba' | 'tma' | 'ruce' | 'kdo' | 'smir' | 'vyzva';
/** Odkud se mluví: z televizní věže, nebo z vlastního vysílače. */
export type Odkud = 'vez' | 'doma';
/** Kolik dní nebo nocí co platí a o kolik. */
export const VYS = {
  lide: 3,
  kupci: 3,
  drazsi: 0.08,
  tma: 3,
  drzi: 20,
  ruce: 2,
  /** kolik dní počká pomocník, pro kterého zrovna není postel */ pocka: 3,
  povest: 6,
  znova: 2,
  strach: 5,
  pauza: 8,
  odklad: 2,
  vzdor: 10,
  uznani: 5,
  hlasu: 5
};

/** Kde tu stojí mikrofon. Prázdné = nikde. */
export const odkud = (): Odkud | '' =>
  S.city === VYSTAVISTE ? 'vez' : S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo && obecM(q.m) === obecM(S.city)) ? 'doma' : '';
/** Proč se zrovna teď nevysílá. Z věže je slyšet pořád, drát na střeše potřebuje noc, kdy se vlny odrážejí. */
export const tedNe = (kde: Odkud): string =>
  S.vys?.noc === nocT()
    ? 'Dnes už tě slyšeli. Další slovo až zítra.'
    : kde === 'doma' && hour() >= 5 && hour() < 18
      ? 'Ve dne doletí jen za kopec. Mluví se od šesti večer.'
      : '';

// ——— co se dá říct ———
export interface Volba {
  id: Rec;
  cs: string;
  ic: string;
  /** co to udělá */ co: string;
  /** proč to teď nejde */ ne?: string;
  /** co hráč řekne, věta po větě */ ja: string[];
  /** kazeta, která se potom pustí */ kz?: string;
}
const CHYBI: Record<Strop, string> = {
  misto: 'doma není volný byt',
  teplo: 'doma by neměli čím topit',
  jidlo: 'doma by neměli co jíst',
  bezpeci: 'doma je zatím nebezpečno',
  dosah: ''
};
/** Kolik lidí by se doma ještě uživilo, kdyby o něm všichni věděli, a co je brzdí. */
function proKolik(c: City | undefined): { n: number; ne: string } {
  if (!c) return { n: 0, ne: 'nemáš je kam pozvat' };
  const B = stropy(c)
      .filter(x => x.k !== 'dosah')
      .reduce((a, x) => (x.n < a.n ? x : a)),
    n = Math.max(0, Math.floor(B.n) - (c.lidi || 0));
  return { n, ne: n ? '' : CHYBI[B.k] };
}
/** Dvě věci, kterých je doma nejmíň: ty hráč v éteru jmenuje. */
const chybiDoma = (m: string) =>
  ZBOZI.map(z => ({ i: z.i, k: nasobek(z.i, m) }))
    .sort((a, b) => b.k - a.k)
    .slice(0, 2)
    .map(z => z.i);
const jmena = (L: string[]) => L.map(i => ITEMS[i].cs.toLowerCase()).join(' a ');
/** S čím pozvaný kupec přijede: každý veze jednu z věcí, o které si hráč v éteru řekl. Kusů je tolik, co unese jeden vůz. */
export function vezeKupec(j: number): [string, number] | null {
  const L = S.vys?.chce || [],
    i = L[j % (L.length || 1)];
  return i ? [i, clamp(Math.round(70 / ITEMS[i].val), 2, 12)] : null;
}
/** Kazety podle toho, jak dávno je Svaz slyšel. */
export const pasky = (): string[] => [...(S.pasky || [])].filter(k => STANICE[k]).sort((a, b) => (S.vys?.pasky?.[a] || 0) - (S.vys?.pasky?.[b] || 0));
const ohrana = (k: string) => dayN() - (S.vys?.pasky?.[k] ?? -99) < 12;
const poslucha = (k: string) => Math.max(0, (S.vys?.pan?.[k] ?? -99) + VYS.pauza - dayN());

/** Všechno, co se dnes dá pustit do éteru. `kz` = kterou kazetu má hráč v ruce. */
export function volby(kde: Odkud, kz = pasky()[0] || ''): Volba[] {
  const d = domov(),
    c = S.cities[d],
    M = misto(d)?.cs || misto(S.city)!.cs,
    tady = kde === 'vez' ? 'Tady Moskva.' : `Tady ${M}.`,
    P = proKolik(c),
    pan = panDomova(c),
    jm = jmenoPana(pan),
    ceka = poslucha(pan),
    panNe = !pan ? 'tvůj kraj pána nemá' : ceka ? `znovu ho to zajímá za ${mn(ceka, 'den', 'dny', 'dní')}` : undefined,
    klidny = !!pan && ((c?.klidDo || 0) > nocT() + 1 || (pamet(pan).klid ?? -1) > nocT()),
    chybi = c ? chybiDoma(d) : [],
    kp = kz && ohrana(kz) ? VYS.znova : VYS.povest;
  return [
    {
      id: 'lide',
      cs: 'Zvu lidi domů',
      ic: 'people',
      co: `do ${VYS.lide} dnů přijde až ${mn(Math.min(9, Math.max(1, P.n)), 'člověk', 'lidé', 'lidí')}`,
      ne: P.ne || undefined,
      ja: [tady, kde === 'vez' ? `${M} svítí a topí.` : 'Svítíme, topíme a máme volno.', 'Přijďte.']
    },
    {
      id: 'ceny',
      cs: 'Zvu kupce',
      ic: 'trade',
      co: `${VYS.kupci} dny platí +${Math.round(VYS.drazsi * 100)} %, vezou ${jmena(chybi)}`,
      ne: c ? undefined : 'nemáš je kam pozvat',
      ja: [tady, `${kde === 'vez' ? `V místě ${M} chybí` : 'Chybí nám'} ${jmena(chybi)}.`, 'Kdo má vůz, ať zapřahá.']
    },
    {
      id: 'hudba',
      cs: 'Pouštím kazetu',
      ic: 'music',
      co: kz ? `${KRAJ[kz]?.cs || 'Moskva'}: pověst +${kp}, doma míň strachu` : 'celý Svaz si zpívá s tebou',
      ne: kz ? undefined : 'nemáš jedinou kazetu',
      ja: [tady, 'Otevřete okna. Tohle je pro vás.'],
      kz
    },
    {
      id: 'tma',
      cs: 'Varuju před tmou',
      ic: 'bulb',
      co: `${VYS.tma} noci vydrží města o ${VYS.drzi} % líp`,
      ne: kdeSviti().length ? undefined : 'zatím nikde nesvítíš',
      ja: [tady, 'Dnes v noci nespěte.', 'Zůstaňte u lamp, dokud je vás slyšet.']
    },
    {
      id: 'ruce',
      cs: 'Hledám šikovné ruce',
      ic: 'hammer',
      co: `do ${VYS.ruce} dnů někdo zaklepe a zůstane`,
      ne: !c ? 'nemáš je kam pozvat' : S.vys?.ruce ? 'někdo už je na cestě' : volnoJmen() ? undefined : 'víc pomocníků neuživíš',
      ja: [tady, 'Hledám někoho, kdo umí vzít za kladivo.', 'Postel a polévka čekají.']
    },
    {
      id: 'kdo',
      cs: 'Je tam někdo?',
      ic: 'rozhlas',
      co: 'na stupnici se ozve nový hlas',
      ne: hl().L.length >= VYS.hlasu ? 'na stupnici už je plno' : undefined,
      ja: [tady, 'Je tam někdo?', 'Kdokoliv.']
    },
    {
      id: 'smir',
      cs: 'Nech nás být',
      ic: 'hand',
      co: `přijde o ${VYS.odklad} noci později`,
      ne: panNe || (klidny ? 'teď stejně dává pokoj' : undefined),
      ja: [`${jm}, vím, že posloucháš.`, 'Lidi tu potřebují spát.', 'Nech nás být.']
    },
    {
      id: 'vyzva',
      cs: 'Tak přijď',
      ic: 'fist',
      co: `přijde ${dnesJde(c) ? 'ještě dnes' : 'zítra'}, lidé se přestanou bát`,
      ne: panNe,
      ja: [`${jm}, vím, že posloucháš.`, 'A poslouchá celý Svaz.', 'Tak přijď.']
    }
  ];
}

// ——— kdo odpoví ———
export interface Odpoved {
  /** kdo to je */ cs: string;
  /** odkud a jak daleko */ kde: string;
  t: string;
  /** místo na stupnici */ x: number;
  d: VlnaD;
  /** odpovídá pán kraje */ pan?: string;
}
export interface Vysledek {
  od: Odpoved[];
  /** co to udělalo */ t: string;
  /** nový hlas, který se dá naladit */ h?: HlasS;
}
/** Kdo je blíž, než se dá dojít za tři dny, ten opravdu vyrazí. */
const DOJDE = 280;
/** Odpovědi těch, kdo to mají kousek. */
const ODP: Record<Exclude<Rec, 'kdo'>, string[]> = {
  lide: [
    'Balíme. Vezmem i babičku.',
    'Slyšel{|a} jsem slovo topíme. To mi stačí.',
    'Máme kozu. Může s námi?',
    'Už jdeme. Nechte svítit.',
    'Je tam škola? Nevadí. Jdeme i tak.',
    'Tři dny pěšky. To je kousek.'
  ],
  ceny: [
    'Zapisuju si to. Ráno zapřahám.',
    'Mám plný vůz. Držte mi místo.',
    'Za to se vyplatí jet i v noci.',
    'Zopakuj to. … Dobře. Jedu.',
    'Konečně někdo, kdo platí.'
  ],
  hudba: [
    'Nevypínejte to. Tancujeme v kuchyni.',
    'Tohle nám hráli na svatbě.',
    'Ještě jednu. Děti nechtějí spát.',
    'Celý barák otevřel okna.',
    'Táta se poprvé od zimy usmál.'
  ],
  tma: [
    'Sedíme u lamp. Nikdo nespí.',
    'Díky. Elektrikář už běží.',
    'Postavili jsme hlídku. Vydržíme.',
    'Slyšeli jsme. Zapalujem i svíčky.',
    'Ať si přijdou. Máme náhradní žárovky.'
  ],
  ruce: ['Vyrážím. Poznáš mě podle čepice.', 'Polévka? Už jsem na cestě.'],
  smir: ['Hezky prosíš. Dvě noci.', 'Dobrá. Stejně mi mrznou lidi.', 'Spi. Já umím čekat.'],
  vyzva: ['Zítra. Nezhasínej, ať trefím.', 'Odvážná slova. Zítra mi je řekneš do očí.', 'Dobře, že to slyší všichni.']
};
/** Daleké stanice samy nedojdou, ale vědí o někom, kdo to má blíž. Bez nich by se slovo neroznaslo. */
const DALEKO: Partial<Record<Rec, string[]>> = {
  lide: [
    'Slyšíme vás i tady. Pošlu to dál.',
    'Pro nás daleko. Řeknu to vlakům.',
    'Až sem vás slyšet je. Dojít ne.',
    'U vás mám sestru. Vzkážu jí to.',
    'Kreslím si vás do mapy. Pro ostatní.'
  ],
  ceny: [
    'Pro mě daleko. Bratranec to má kousek.',
    'Zapsáno. Předám to na tržišti.',
    'Koně by nedošli. Zpráva dojde.',
    'Vaše ceny vyvěsím na nádraží.'
  ],
  ruce: ['Moje ruce jsou daleko. Vzkaz pošlu dál.', 'Předávám to stanici blíž k vám.', 'Slyším. Kladivo máme jen jedno.']
};
/** Co o sobě řekne ten, kdo se na volání o pomoc opravdu vydá: každý umí něco jiného. */
const UMIM: Partial<Record<Dov, string>> = {
  mec: 'Umím to. Mám vlastní kladivo.',
  tez: 'Kladivo unesu. I s kovadlinou.',
  obc: 'Kladivo ne. Pokladnu jsem ved{l|la} dvanáct let.',
  var: 'Kladivem jen maso. Vařit umím.',
  lec: 'Kladivo ne. Umím ošetřit, koho praští.',
  str: 'Místo kladiva mám pušku. Stačí?',
  zam: 'Kladivo nepotřebuju. Otevřu to i bez něj.',
  tic: 'Kladivo dělá hluk. Já ne.',
  che: 'Kladivo ne. Namíchám, co bude třeba.',
  riz: 'Kladivo mám pod sedačkou. Řídím všechno.',
  rec: 'Kladivo ne. Ale domluvím ti je.',
  vel: 'Kladivo podám. A rozdělím lidem práci.'
};
/** Když už je na cestě, neslibuje zítřek. */
const DNES = ['Dnes. Nezhasínej, ať trefím.', 'Odvážná slova. Dnes v noci mi je řekneš do očí.', 'Dobře, že to slyší všichni.'];
/** Vyráží na domov ještě dnes v noci? */
const dnesJde = (c?: City) => !!c && pamet(panDomova(c)).noc === nocT();
/** Úplně první odpověď, kterou kdy hráč dostane. */
const PRVNI = 'Tady {m}. My mysleli, že jsme zbyli sami.';
/** Odkud se vysílá: z domova, a kdo ho ještě nemá, odtamtud, kde právě je. */
const odsud = () => domov() || kMestu(S.city);
/** Vzdálenost, jak se říká do rádia. */
const kousek = (id: string) => `${Math.round(kmCesty(odsud(), id) / 10) * 10} km`;
/** Města, odkud se dá k hráčovu domovu dojít za tři dny. */
const blizko = () =>
  CITIES.filter(q => q.pop > 1 && q.id !== obecM(S.city) && q.id !== obecM(odsud()) && STANICE[q.kraj] && kmCesty(odsud(), q.id) <= DOJDE);
/** Odpoví lidé odjinud, pokaždé z jiných krajů. Kdo slibuje, že přijde, ten to má kousek. */
function ozvou(id: Exclude<Rec, 'kdo'>, n: number, jde?: Clovek): Odpoved[] {
  const r = rng(hash(S.seed + '/vys/' + S.vys!.n)),
    dal = DALEKO[id],
    // napřed ten, kdo se doopravdy vydá, a pak hlasy z daleka
    B = dal && !jde ? r.shuf(blizko()).slice(0, 1) : [],
    K = r
      .shuf(KRAJE_SVAZU.map(k => k.id).filter(k => STANICE[k]))
      .slice(0, n - B.length - (jde ? 1 : 0))
      .map(k => r.pick(CITIES.filter(q => q.kraj === k && q.pop > 1 && q.id !== obecM(S.city) && !B.includes(q)))),
    T = r.shuf([...ODP[id]]),
    D = r.shuf([...(dal || [])]),
    o: Odpoved[] = [];
  if (jde)
    o.push({
      cs: jde.name,
      kde: `${misto(jde.mesto)?.cs || ''}, ${kousek(jde.mesto)}`,
      t: rekneSi(jde),
      x: clamp((STANICE[jde.kraj]?.x ?? 50) + r.f(-1.8, 1.8), 2, 98),
      d: { id: jde.id, d: 'nabidka', kraj: jde.kraj, zena: jde.f, vek: Math.min(3, Math.floor(jde.vek / 20)), nal: 0.5 }
    });
  for (const m of [...B, ...K]) {
    const zena = r.ch(0.5),
      pujde = !dal || kmCesty(domov(), m.id) <= DOJDE;
    o.push({
      cs: m.cs,
      kde: kousek(m.id),
      t: S.vys!.n === 1 && !o.length ? PRVNI.replace('{m}', m.cs) : veta((pujde ? T : D).pop() || PRVNI.replace('{m}', m.cs), zena),
      x: clamp(STANICE[m.kraj].x + r.f(-1.8, 1.8), 2, 98),
      d: { id: `odp${m.id}${S.vys!.n}`, d: 'nabidka', kraj: m.kraj, zena, vek: r.int(0, 3), nal: id === 'tma' ? 0.1 : 0.5 }
    });
  }
  return o;
}
/** Co o sobě do rádia řekl ten, kdo jde pomáhat. Řekne to, co opravdu umí nejlíp. */
export const rekneSi = (k: { dov?: Clovek['dov']; f: boolean }) => {
  const [d] = Object.entries(k.dov || {}).sort((a, b) => b[1]! - a[1]!)[0] || [];
  return veta(UMIM[d as Dov] || ODP.ruce[1], k.f);
};
/** Kdo se na volání o pomoc vydá: opravdový člověk odněkud poblízku. Než dojde, hra ho nezapomene. */
function pomocnik(): Clovek {
  const r = rng(hash(S.seed + '/ruce/' + S.vys!.n)),
    m = r.pick(blizko()) || misto(domov())!,
    k = novyClovek('vys/r' + S.vys!.n + '/' + (hash(S.seed + 'r' + S.vys!.n) % 1e6), r, m.kraj);
  k.mesto = m.id;
  // kdo jde za prací, ten ji už nehledá
  if (k.prani === 'prace') k.prani = k.pn = undefined;
  return k;
}

// ——— řekni to ———
/** Slovo je venku: co má udělat, to platí hned, i kdyby hráč odešel dřív, než někdo odpoví. */
export function vysli(G: Hra, id: Rec, kde: Odkud, kz = ''): Vysledek {
  const V = (S.vys ||= { noc: -1, n: 0 }),
    c = S.cities[domov()],
    d = dayN(),
    n = nocT(),
    prvni = !V.n;
  V.noc = n;
  V.n++;
  stat('vysilani');
  G.xp(prvni ? 150 : 25);
  // odkud to bylo, na tom záleží: z vlastního vysílače a z Ostankina jsou dvě různé věci
  if (prvni || (kde === 'vez' && !mos().byl.ostankino))
    zapis('vysilac', `Poprvé jsi ${S.zena ? 'promluvila' : 'promluvil'} k celému Svazu ${kde === 'vez' ? 'z Ostankina' : 'z vlastního vysílače'}`);
  if (kde === 'vez' && !mos().byl.ostankino) stalo('ostankino');
  const kolik = prvni ? 1 : kde === 'vez' ? 3 : 2;
  let o: Vysledek;
  const jde = id === 'ruce' ? pomocnik() : undefined;
  if (id === 'kdo') {
    // první volné místo na stupnici; když je plno, vejde se ještě jeden navíc
    const sl = ([0, 1, 2] as const).find(q => !hl().L.some(h => h.sl === q)) ?? 1,
      h = pridejHlas(sl);
    o = h
      ? {
          od: [
            {
              cs: '',
              kde: '',
              t: slova(h.id, Math.min(0.32, sigH(h))),
              x: h.x,
              d: { id: 'kdo' + h.id, d: 'nabidka', kraj: misto(h.m)?.kraj || 'stred', nal: 0 }
            }
          ],
          t: 'Na stupnici přibyl hlas.',
          h
        }
      : { od: [], t: 'Ticho. Ale teď o tobě vědí.' };
  } else if (id === 'smir' || id === 'vyzva') {
    const k = panDomova(c),
      P = pamet(k),
      D = panD(k);
    (V.pan ||= {})[k] = d;
    if (id === 'smir') P.noc = Math.max(P.noc ?? 0, n) + VYS.odklad;
    else {
      // dnešní výprava, která už jede, se neotočí; jinak přijde zítra
      if (P.noc !== n) P.noc = n + 1;
      // kdo si o to řekne, ten tím ruší i zaplacený klid
      P.klid = c!.klidDo = undefined;
      uklidni(VYS.vzdor);
      povestV(c!.kraj, VYS.uznani);
    }
    if (P.tahN !== P.noc) P.tah = P.tahN = undefined;
    o = {
      od: [
        {
          cs: jmenoPana(k),
          kde: KRAJ[k]?.cs || '',
          t: rng(hash(S.seed + '/pan/' + V.n)).pick(id === 'vyzva' && P.noc === n ? DNES : ODP[id]),
          x: STANICE[k]?.x ?? 50,
          d: { id: 'pan_' + k, d: 'nabidka', kraj: k, zena: !!D.zena },
          pan: k
        }
      ],
      t:
        id === 'smir'
          ? `${SEFOVE[k].cs} přijde o dvě noci později.`
          : P.noc === n
            ? 'Přijde ještě dnes. Ale lidé se přestali bát.'
            : 'Přijde zítra v noci. Ale lidé se přestali bát.'
    };
  } else {
    if (id === 'lide') V.lide = d + VYS.lide;
    else if (id === 'ceny') ((V.trh = d + VYS.kupci), (V.chce = c ? chybiDoma(domov()) : undefined));
    // v půl jedenácté už dnešní noc rozhodla: počítají se tři, které teprve přijdou
    else if (id === 'tma') V.tma = n + VYS.tma - (poTme() ? 0 : 1);
    else if (id === 'ruce') {
      V.ruce = d + R.int(1, VYS.ruce);
      V.jde = jde;
    } else {
      povestV(kz, ohrana(kz) ? VYS.znova : VYS.povest);
      (V.pasky ||= {})[kz] = d;
      uklidni(VYS.strach);
    }
    o = {
      od: ozvou(id, kolik, jde),
      t: {
        lide: `Do tří dnů dorazí až ${mn(Math.min(9, Math.max(1, proKolik(c).n)), 'člověk', 'lidé', 'lidí')}.`,
        ceny: 'Kupci zapřahají. Líp platí už teď, od rána stojí před domem.',
        hudba: `${KRAJ[kz]?.cs || 'Moskva'} si tě pamatuje. A doma se lidé míň bojí.`,
        tma: 'Tři noci budou lidé sedět u lamp.',
        ruce: jde ? `${jde.name} si balí. Do dvou dnů zaklepe.` : ''
      }[id]
    };
  }
  G.save();
  return o;
}
const povestV = (k: string, n: number) => k && (S.pov['k:' + k] = clamp((S.pov['k:' + k] || 0) + n, -100, 100));
/** Ve všech městech, kde hráč něco má, se lidé přestanou tolik bát. */
const uklidni = (n: number) => {
  // čtvrti jednoho města mají čísla společná: každé město jen jednou
  for (const x of new Set(Object.values(S.cities).flatMap(c => (c.cis || c.id === domov() ? [cisla(c)] : []))))
    x.strach = clamp(x.strach - n, 0, 100);
};

// ——— co z toho je další dny ———
/** Slyší o domově celý Svaz? Pozvánka platí pár dní. */
export const slysiVsichni = () => (S.vys?.lide || 0) >= dayN();
/** Čekají u domova kupci, které hráč pozval? */
export const kupciDoma = (m: string) => (S.vys?.trh || 0) >= dayN() && obecM(m) === obecM(domov());
/** O kolik líp drží města, dokud platí varování. */
export const varovano = () => ((S.vys?.tma ?? -1) >= nocT() ? VYS.drzi : 0);
/** Dnešní noc už se rozhodla. */
const poTme = () => S.t >= nocT() * 1440 + 720 + KDY;
/** Kolik nocí ještě varování pomůže. */
export const varovanoNoci = () => Math.max(0, (S.vys?.tma ?? -1) - nocT() + (poTme() ? 0 : 1));
/** Co ještě běží z minulých dnů. */
export function bezi(): { ic: string; cs: string; za: string }[] {
  const V = S.vys,
    d = dayN(),
    o: { ic: string; cs: string; za: string }[] = [],
    dny = (n: number) => mn(n, 'den', 'dny', 'dní');
  if (!V) return o;
  if ((V.lide || 0) > d) o.push({ ic: 'people', cs: 'lidé jsou na cestě', za: dny(V.lide! - d) });
  if ((V.trh || 0) >= d) o.push({ ic: 'trade', cs: 'kupci u dveří', za: dny(Math.min(VYS.kupci, V.trh! - d + 1)) });
  if (varovanoNoci()) o.push({ ic: 'bulb', cs: 'města hlídají', za: mn(varovanoNoci(), 'noc', 'noci', 'nocí') });
  if (V.ruce)
    o.push(
      V.ruce > d
        ? { ic: 'hammer', cs: `${V.jde?.name || 'někdo'} jde k tobě`, za: dny(V.ruce - d) }
        : { ic: 'hammer', cs: `${V.jde?.name || 'někdo'} čeká na místo`, za: dny(Math.max(1, V.ruce + VYS.pocka - d)) }
    );
  return o;
}
/** Ráno: koho včerejší slovo přivedlo. */
export function denVysilani(G: Hra, N: string[]) {
  const V = S.vys,
    c = S.cities[domov()],
    d = dayN();
  if (!V || !c) return;
  if ((V.lide || 0) >= d) {
    const P = proKolik(c),
      k = P.n ? prijdou(c, Math.min(P.n, R.int(1, 3)), N, 'Za tvým hlasem: ') : 0;
    if (!k && V.lide === d) N.push(`Za tvým hlasem přišli lidé a zase odešli: ${P.ne || CHYBI.misto}`);
  }
  if (V.trh === d + VYS.kupci - 1)
    N.push('Před domem čekají kupci, které jsi zval' + (S.zena ? 'a' : '') + '. Platí líp než jinde a vezou, o co sis říkal' + (S.zena ? 'a' : ''));
  if (V.ruce && V.ruce <= d) {
    // než došel, mohlo se u stolu zaplnit; pak bydlí jako každý jiný. Když není ani byt, pár dní na něj počká
    if (!volnoJmen()) {
      if (prijdou(c, 1, N, 'Za tvým hlasem: ')) V.ruce = V.jde = undefined;
      else if (d < V.ruce + VYS.pocka)
        N.push(
          `Za tvým hlasem ${V.jde ? `došel člověk, ${V.jde.name},` : 'někdo došel'} a nemá kde spát. Počká ještě ${mn(V.ruce + VYS.pocka - d, 'den', 'dny', 'dní')}`
        );
      else ((V.ruce = V.jde = undefined), N.push('Kdo přišel za tvým hlasem, šel dál. Nebylo pro něj místo'));
      return;
    }
    V.ruce = undefined;
    const k = V.jde,
      q = G.novyCrew(k || null);
    V.jde = undefined;
    c.crew.push(q);
    stat('parta');
    N.push(
      k
        ? `${q.name} je tady: „${rekneSi(k)}“ To je ten hlas z rádia. Zůstane u tebe doma`
        : `${q.name} ${q.f ? 'slyšela' : 'slyšel'} tvoje vysílání. Zůstane u tebe doma`
    );
    zapis('hammer', `${q.name}: ${q.f ? 'přišla' : 'přišel'} za tvým hlasem${k ? `, ${misto(k.mesto)?.cs || ''}` : ''}`);
  }
}
/** Otevře studio: hráč vybere, co půjde do éteru. */
export function studio(G: Hra): void {
  const k = odkud();
  if (k) (G.ui as any).studio(k);
  else G.ui.toast('Tady není do čeho mluvit', 'mute', -1);
}
