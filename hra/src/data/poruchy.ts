// POZOR, PROZRAZUJE: poruchy na dvoře: každá je malá situace se třemi východy. Obsah hráč číst nemá, ať na něj narazí až ve hře.
import type { Fx, Vol } from './events';
import type { Okoli } from '../game/yard';
export interface Porucha {
  id: string;
  /** krátce do okénka stroje */ cs: string;
  ic: string;
  /** kterým strojům se to stává */ na: string[];
  w: number;
  kdy?: (o: PorKon) => boolean;
  t: string;
  /** volby: 'H' = opraveno, 'D' = samo se spraví do rána, 'R' = stroj se rozbije, 'P' = poškodí se */ o: (PorVol | null)[];
}
export interface PorKon {
  env: Okoli;
  /** pod kolik stupňů to zamrzá */ mraz: number;
  izolace: boolean;
  lidi: number;
  nal: number;
  okna: number;
  kraj: string;
  den: number;
}
type Konec = 'H' | 'D' | 'R' | 'P' | '';
export interface PorVol extends Omit<Vol, 'ok' | 'no'> {
  ok: Fx;
  no?: Fx;
  /** co to udělá se strojem, když to vyjde a když ne */ z: [Konec, Konec];
}
const V = (cs: string, ic: string, p: number, ok: Fx, no: Fx | undefined, z: string, x: Partial<Vol> = {}): PorVol => ({
  cs,
  ic,
  p,
  ok,
  no,
  z: [(z[0] || 'H') as Konec, (z[1] || '') as Konec],
  ...x
});
const TOCI = [
    'rypadlo',
    'katr',
    'dilna',
    'slevarna',
    'mlyn',
    'kabelovna',
    'tkalcovna',
    'betonarka',
    'vetrnik',
    'vodni',
    'montaz',
    'municka',
    'hlubina',
    'kombajn',
    'prekladiste'
  ],
  TRUBKY = ['tavic', 'vrt', 'rafinerie', 'betonarka', 'konzervarna', 'palirna', 'sklenik', 'agregat', 'delo', 'teplarna'],
  OHEN = ['pec', 'kotel', 'slevarna', 'pekarna', 'palirna', 'rafinerie', 'koksovna', 'teplarna'],
  DRATY = ['elektro', 'kabelovna', 'montaz', 'reflektor', 'sirena', 'akumulator', 'agregat', 'dilna', 'elektrolyza', 'stozar', 'prekladiste'];
export const PORUCHY: Porucha[] = [
  {
    id: 'lozisko',
    cs: 'Zadřené ložisko',
    ic: 'gears',
    na: TOCI,
    w: 9,
    t: 'Zavylo to. Potom ticho. Něco se zadřelo.',
    o: [
      V('Nové ložisko', 'oprava', 100, { t: 'Točí se jako za mlada.', xp: 8 }, undefined, 'H', { da: [['lozisko', 1]] }),
      V('Rozhýbat násilím', 'hammer', 56, { t: 'Třetí rána pomohla.', dov: ['mec', 3], nrg: -8 }, { t: 'Třetí rána byla moc.', nrg: -8 }, 'HP', {
        m: 'oprava'
      }),
      V('Nechat vychladnout', 'clock', 100, { t: 'Do rána to povolí.' }, undefined, 'D')
    ]
  },
  {
    id: 'zamrzle',
    cs: 'Zamrzlé potrubí',
    ic: 'zmrzle',
    na: TRUBKY,
    w: 22,
    kdy: k => k.env.T < k.mraz && !k.izolace,
    t: 'Z trubky roste rampouch dlouhý jako ruka.',
    o: [
      V('Zatopit pod ní', 'fire', 100, { t: 'Odkapalo to. Teče.', h: 1 }, undefined, 'H', { da: [['drevo', 3]] }),
      V('Nalít dovnitř vodku', 'cup', 100, { t: 'Trubka se má líp než ty.', xp: 10 }, undefined, 'H', { da: [['vodka', 1]] }),
      V('Mlátit do ní', 'hammer', 48, { t: 'Led praskl. Trubka ne.', nrg: -8, dov: ['mec', 3] }, { t: 'Praskla trubka. Led ne.', nrg: -8 }, 'HR', {
        m: 'oprava'
      })
    ]
  },
  {
    id: 'ucpane',
    cs: 'Ucpaný komín',
    ic: 'dym',
    na: OHEN,
    w: 9,
    t: 'Komín kouří dovnitř. Je to vidět, je to cítit.',
    o: [
      V('Vymést ho', 'up', 100, { t: 'Vypadlo hnízdo a dvě botky.', h: 1, nrg: -14 }, undefined, 'H'),
      V('Pořádně zatopit', 'fire', 58, { t: 'Vyletěla koule sazí a bylo.', dov: ['mec', 3] }, { t: 'Chytl celý komín.', hp: -14 }, 'HP', {
        da: [['uhli', 4]],
        m: 'oprava'
      }),
      V('Nechat to čmoudit', 'end', 100, { t: 'Do rána to snad vyfoukne.' }, undefined, 'D')
    ]
  },
  {
    id: 'zkrat',
    cs: 'Zkrat',
    ic: 'zkrat',
    na: DRATY,
    w: 9,
    t: 'Jiskra. Smrad. Tma.',
    o: [
      V('Nový kabel', 'wire', 100, { t: 'Svítí to. Dokonce správně.', xp: 8 }, undefined, 'H', { da: [['drat', 3]] }),
      V(
        'Spojit pod proudem',
        'bolt',
        55,
        { t: 'Držel[|a] jsi dech i dráty.', dov: ['mec', 4] },
        { t: 'Vlasy ti stojí. Stroj taky.', hp: -20 },
        'HP',
        { m: 'oprava' }
      ),
      V('Olepit izolepou', 'hand', 100, { t: 'Modrá drží všechno.' }, undefined, 'H', { da: [['izolepa', 1]] })
    ]
  },
  {
    id: 'krysy',
    cs: 'Krysy',
    ic: 'krysa',
    na: ['sklad', 'mlyn', 'pekarna', 'konzervarna', 'pole'],
    w: 9,
    t: 'Něco tu žere. A je toho hodně.',
    o: [
      V('Pustit na ně kočku', 'cat', 100, { t: 'Trvalo to deset minut. Teď spí.', xp: 10 }, undefined, 'H', { ma: ['#kocka'] }),
      V('Nalíčit past', 'trap', 100, { t: 'Klapalo to celou noc.' }, undefined, 'H', { da: [['past', 1]] }),
      V('Obětovat špek', 'meat', 72, { t: 'Šly za ním až k sousedům.', pov: { m: -2 } }, { t: 'Špek snědly. Zůstaly.', ztr: 0.1 }, 'H', {
        dar: 1,
        da: [['salo', 1]],
        m: 'quiet'
      }),
      V('Vyhnat je holí', 'hammer', 46, { t: 'Utekly. Prozatím.', nrg: -8 }, { t: 'Jedna se bránila.', hp: -10, ztr: 0.08 }, 'H')
    ]
  },
  {
    id: 'stavka',
    cs: 'Stávka',
    ic: 'hlasna',
    na: ['pec', 'dilna', 'montaz', 'slevarna', 'tkalcovna', 'kotel'],
    w: 14,
    kdy: k => k.lidi > 2 && k.nal < 0.6,
    t: 'Lidi sedí u stroje a mlčí. Mají ceduli.',
    o: [
      V('Navařit jim', 'pot', 100, { t: 'S plnou pusou se nestávkuje.', nal: 2 }, undefined, 'H', { dar: 1, da: [['tusonka', 3]] }),
      V('Mluvit s nimi', 'talk', 52, { t: 'Chtěli jen, aby se někdo zeptal.', nal: 1, dov: ['rec', 4] }, { t: 'Ceduli jen zvedli výš.' }, 'H', {
        m: 'talk'
      }),
      V('Dát volno', 'moon', 100, { t: 'Zítra přijdou. A budou zpívat.', nal: 1 }, undefined, 'D'),
      V('Zavelet', 'flag', 44, { t: 'Vstali. Pomalu, ale vstali.', nal: -1, dov: ['vel', 4] }, { t: 'Smáli se. Nahlas.', nal: -1 }, 'H', {
        m: 'veleni'
      })
    ]
  },
  {
    id: 'deti',
    cs: 'Děti na pásu',
    ic: 'baby',
    na: ['rypadlo', 'dilna', 'katr', 'vyhybka', 'sklad'],
    w: 6,
    kdy: k => k.okna > 4,
    t: 'Děti jezdí na pásu. Fronta je až za roh.',
    o: [
      V('Postavit jim houpačku', 'hammer', 100, { t: 'Od teď je tu slyšet smích.', nal: 2, pov: { m: 5 } }, undefined, 'H', { da: [['prkna', 4]] }),
      V('Nechat je řídit', 'gears', 58, { t: 'Vedou to líp než dospělí.', xp: 25, pov: { m: 2 } }, { t: 'Šrot je teď všude.', nrg: -10 }, 'HP'),
      V('Vyhnat je', 'run', 100, { t: 'Druhý den přišly s babičkou.', pov: { m: -3 } }, undefined, 'H')
    ]
  },
  {
    id: 'medved',
    cs: 'Medvěd ve skladu',
    ic: 'medved',
    na: ['sklad', 'konzervarna', 'pekarna'],
    w: 7,
    kdy: k => k.env.obd !== 2 && ['vsibir', 'jakut', 'ural', 'dalny', 'sever', 'zsibir'].includes(k.kraj),
    t: 'Ve skladu spí medvěd. Pod hlavou má pytel.',
    o: [
      V('Vylákat ho medem', 'food', 100, { t: 'Odešel. I se sklenicí.', xp: 20 }, undefined, 'H', { dar: 1, da: [['med', 1]] }),
      V('Probudit ho', 'medved', 100, { t: 'Není ranní ptáče.', boj: ['medved', 1] }, undefined, 'H'),
      V('Počkat, až se vyspí', 'sleep', 100, { t: 'Snědl část zásob a poděkoval ocasem.', ztr: 0.2 }, undefined, 'D')
    ]
  },
  {
    id: 'kontrola',
    cs: 'Zaplombováno',
    ic: 'zavora',
    na: ['pec', 'kotel', 'palirna', 'rafinerie', 'montaz', 'municka', 'agregat', 'koksovna', 'elektrolyza', 'teplarna'],
    w: 6,
    kdy: k => k.den > 4,
    t: 'Přišla kontrola. Úřad nezná, že byla válka.',
    o: [
      V('Ukázat razítko', 'razitko', 100, { t: 'Zasalutoval. Pak omluvil celý stát.', xp: 25, pov: { m: 3 } }, undefined, 'H', { ma: ['razitko'] }),
      V('Nalít mu', 'cup', 100, { t: 'Plombu si nechal na památku.' }, undefined, 'H', { da: [['vodka', 1]] }),
      V('Vyplnit formulář', 'note', 100, { t: 'Čtrnáct stran. Ve třech kopiích.', h: 3, nrg: -8 }, undefined, 'H'),
      V('Strhnout plombu', 'hand', 62, { t: 'Zapsal si to. Nemá komu to dát.' }, { t: 'Měl s sebou dva kolegy.', boj: ['domovnik', 1] }, 'HH')
    ]
  },
  {
    id: 'mina',
    cs: 'Něco pod lžící',
    ic: 'mina',
    na: ['rypadlo', 'pole', 'vrt'],
    w: 5,
    kdy: k => k.den > 5,
    t: 'Pod lžící něco cinklo. Má to křidýlka.',
    o: [
      V('Vyndat to po špičkách', 'quiet', 64, { t: 'Neseš to jako dort.', give: 'mina', xp: 30 }, { t: 'Neslo se to špatně.', hp: -34 }, 'HR', {
        m: 'quiet'
      }),
      V('Kopat vedle', 'lopata', 100, { t: 'Dva metry vedle je taky země.', h: 2, nrg: -10 }, undefined, 'H'),
      V('Zavolat vojáky', 'armada', 100, { t: 'Vzali si to. A trochu uhlí.', pov: { 'f:armada': 4 }, h: 1 }, undefined, 'H', {
        dar: 1,
        da: [['uhli', 6]]
      })
    ]
  },
  {
    id: 'zaplava',
    cs: 'Zatopený základ',
    ic: 'water',
    na: ['pec', 'dilna', 'elektro', 'slevarna', 'kotel', 'sklad', 'montaz'],
    w: 14,
    kdy: k => k.env.obd === 1 && k.env.snih,
    t: 'Sníh taje. Pod strojem je rybník.',
    o: [
      V('Vykopat strouhu', 'lopata', 100, { t: 'Odtéká to k sousedům.', nrg: -16, h: 1 }, undefined, 'H'),
      V('Vylévat to s partou', 'people', 100, { t: 'Šlo to jako po másle. Mokrém.', nal: 1 }, undefined, 'H', { lidi: 1 }),
      V('Počkat na slunce', 'sun', 100, { t: 'Kachny odletěly. Trochu líto.' }, undefined, 'D')
    ]
  },
  {
    id: 'pisek',
    cs: 'Písek v ozubí',
    ic: 'gears',
    na: ['dilna', 'slevarna', 'mlyn', 'montaz', 'kabelovna'],
    w: 0,
    t: 'V ozubení je písek. Tam sám nespadl.',
    o: [
      V(
        'Najít, kdo to byl',
        'person',
        54,
        { t: 'Přiznal se. Prý ho nutili.', ver: 0, nal: 1, dov: ['rec', 5], xp: 25 },
        { t: 'Všichni se dívají do země.', nal: -1 },
        'H',
        { m: 'talk' }
      ),
      V('Vyčistit to', 'water', 100, { t: 'Dvě hodiny s kartáčkem na zuby.', h: 2, nrg: -8 }, undefined, 'H'),
      V('Nechat hlídat', 'gun', 100, { t: 'Už se to nestalo. Zatím.', nal: -1 }, undefined, 'H', { lidi: 1 })
    ]
  }
];
export const POR: Record<string, Porucha> = Object.fromEntries(PORUCHY.map(p => [p.id, p]));
