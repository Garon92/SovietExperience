// POZOR, PROZRAZUJE: co se v městech najde jen v jednom ročním období a co hra řekne, když se období láme.
export type Obd = 0 | 1 | 2 | 3;
type Zmena = Partial<Pick<Nalez, 'cs' | 't' | 'po' | 'txt' | 'txtPo' | 'min' | 'dela'>>;
export interface Nalez {
  /** co tam stojí */ k: string;
  cs: string;
  ic: string;
  t: string;
  min: number;
  dela: string;
  /** co z toho je: věc, od, do */ dej: [string, number, number][];
  /** jedna z těchhle navíc, jen občas */ vz?: string[];
  po: string;
  /** jen v těchhle krajích */ kr?: string[];
  /** kde to dává smysl: opřené o dům, kousek od domu, nebo na břehu řeky či jezera; kde nic takového není, najde se něco jiného */ u?:
    'dum' | 'obydli' | 'voda';
  /** hoří to */ on?: boolean;
  /** podoba věci jen pro tenhle nález */ txt?: string;
  /** bez sněhu to nedává smysl */ snih?: 1;
  /** jak to je tam, kde nikdy nesněží */ sucho?: Zmena;
  /** jak to je tam, kde ještě mrzne; null = zatím nic */ mraz?: Zmena | null;
  /** podoba věci, když si z ní hráč vzal svoje */ txtPo?: string;
  /** rozebralo se to nebo odneslo; všechno ostatní zůstane stát */ pryc?: boolean;
  food?: number;
  water?: number;
  warm?: number;
  nrg?: number;
}
const N = (k: string, cs: string, ic: string, t: string, dej: [string, number, number][], po: string, o: Partial<Nalez> = {}): Nalez => ({
  k,
  cs,
  ic,
  t,
  min: 12,
  dela: cs,
  dej,
  po,
  ...o
});
const SEVER = ['sever', 'jakut', 'vsibir', 'zsibir', 'ural', 'dalny'],
  JIH = ['jih', 'kavkaz', 'asie', 'kazach', 'ukraj', 'povolzi'];
/** Zima: k těmhle vedou ve sněhu stopy. Jaro: tohle celou zimu leželo pod sněhem. */
export const NALEZY: Record<Obd, Nalez[]> = {
  0: [
    N(
      'kufr',
      'Otevřít kufr',
      'crate',
      'Stopy vedou sem. Zpátky žádné.',
      [
        ['satek', 1, 1],
        ['suchary', 1, 3]
      ],
      'Uvnitř je jízdenka. Jen jedna.',
      { vz: ['hodinky', 'harmonika', 'fotak'] }
    ),
    N(
      'sobi_sane',
      'Prohledat sáně',
      'wood',
      'Postroj je přeříznutý.',
      [
        ['kozesina', 1, 3],
        ['maso', 2, 4]
      ],
      'Sobi odešli sami.',
      { kr: SEVER, vz: ['kozich', 'puska'] }
    ),
    N(
      'snehulak',
      'Prohlédnout sněhuláka',
      'snow',
      'Někdo ho postavil dnes ráno.',
      [['cokolada', 1, 2]],
      'V kapse měl čokoládu. A lístek: „Pro tebe.“',
      { snih: 1, min: 4, vz: ['papacha', 'usanka'] }
    ),
    N(
      'stan_pokoj',
      'Nahlédnout do stanu',
      'home',
      'Zevnitř je na plátně jinovatka.',
      [
        ['tusonka', 1, 2],
        ['zapalky', 1, 2]
      ],
      'Spacák je ještě teplý.',
      { vz: ['spacak', 'varic', 'dalekohled'] }
    ),
    N(
      'sanky',
      'Vzít náklad ze sáněk',
      'wood',
      'Někdo je táhl a najednou přestal.',
      [
        ['uhli', 3, 6],
        ['drevo', 3, 6]
      ],
      'Provaz je pevně omotaný kolem ničeho.',
      { snih: 1, min: 8 }
    ),
    N(
      'ohniste',
      'Prohrabat popel',
      'fire',
      'Kolem jsou stopy čtyř lidí. Odešli tři.',
      [
        ['uhlicko', 1, 3],
        ['esus', 1, 1]
      ],
      'Popel je vlažný.',
      { warm: 15, vz: ['petrolejka', 'mapa'] }
    )
  ],
  1: [
    N(
      'kufr',
      'Otevřít mokrý kufr',
      'crate',
      'Celou zimu byl pod závějí.',
      [
        ['latka', 2, 4],
        ['mydlo', 1, 1]
      ],
      'Šaty pro dítě. Nikdy nenošené.',
      {
        vz: ['fotak', 'hodinky', 'vonavka'],
        sucho: { cs: 'Otevřít kufr', t: 'Vítr kolem něj navál písek.' },
        mraz: { cs: 'Otevřít zmrzlý kufr', t: 'Ze závěje čouhá jen držadlo.' }
      }
    ),
    N(
      'zavazadla',
      'Přebrat zavazadla',
      'crate',
      'Jmenovky se vypily do vody.',
      [
        ['kompot', 1, 3],
        ['svicka', 1, 3]
      ],
      'Kompoty vydržely. Lidé ne.',
      { min: 18, vz: ['harmonika', 'samovar', 'ikona'], sucho: { t: 'Slunce vybělilo jmenovky.' }, mraz: { t: 'Popruhy ztuhly mrazem.' } }
    ),
    N(
      'sanky',
      'Zvednout sáňky',
      'wood',
      'Ležely pod sněhem i s nákladem.',
      [
        ['prkna', 2, 4],
        ['lano', 1, 2]
      ],
      'Na spodku je vyryté jméno.',
      { min: 6, snih: 1, mraz: { cs: 'Vyprostit sáňky', t: 'Ze sněhu čouhá skluznice.' } }
    ),
    N(
      'kolo',
      'Rozebrat kolo',
      'gears',
      'Řetěz zrezl, ložiska ne.',
      [
        ['lozisko', 1, 2],
        ['guma', 1, 2],
        ['srot', 1, 3]
      ],
      'Zvonek ještě zvoní.',
      { vz: ['spoj'], pryc: true }
    ),
    N(
      'snehulak',
      'Prohlédnout, co zbylo',
      'snow',
      'Ze sněhuláka je kaluž a hromádka věcí.',
      [
        ['cibule', 1, 1],
        ['uhli', 1, 3]
      ],
      'Pod ním je krabička. Čekala, až roztaje.',
      {
        min: 4,
        snih: 1,
        vz: ['zlato', 'medaile', 'hodinky'],
        txt: 'roztaty',
        mraz: { cs: 'Prohlédnout sněhuláka', t: 'Spodní koule praskla.', po: 'V prasklině vězí krabička. Někdo ji tam zalil vodou.', txt: undefined }
      }
    ),
    N(
      'bedna_munice',
      'Vytáhnout bednu z bláta',
      'ammo',
      'Vykoukla, když slezl sníh.',
      [
        ['naboje9', 6, 14],
        ['naboje762', 4, 10]
      ],
      'Zapsaná jako ztracená. Už není.',
      { min: 16, snih: 1, vz: ['pistole', 'granat'], mraz: { cs: 'Vysekat bednu z ledu', t: 'Z krusty čouhá roh a držadlo.', min: 24 } }
    ),
    N(
      'barka',
      'Prohledat bárku',
      'lod',
      'Led ji pustil.',
      [
        ['lano', 1, 2],
        ['ryba', 2, 4]
      ],
      'Vesla jsou na místě. Rybář ne.',
      { vz: ['udice', 'kompas'], u: 'voda', snih: 1, mraz: null }
    )
  ],
  2: [
    N('stanek_melouny', 'Vzít meloun', 'food', 'Prodavač odešel na minutku.', [['cukr', 1, 1]], 'Na váze leží drobné. Tak ti je nechal.', {
      min: 5,
      food: 18,
      water: 30,
      kr: JIH
    }),
    N('stoh', 'Lehnout si do sena', 'moon', 'Voní jako prázdniny.', [], 'Na chvíli bylo úplně ticho.', { min: 45, nrg: 30 }),
    N('barka', 'Vytáhnout síť', 'lod', 'Je těžká.', [['ryba', 4, 8]], 'Ryby. A jedna bota.', { min: 25, vz: ['kompas', 'kaviar'], u: 'voda' }),
    N(
      'stul_hostina',
      'Posadit se ke stolu',
      'food',
      'Prostřeno pro osm. Nikdo nepřišel.',
      [
        ['chleb', 1, 3],
        ['salo', 1, 2]
      ],
      'Připil sis s prázdnými židlemi.',
      { min: 20, food: 25, vz: ['vino', 'samovar'] }
    ),
    N(
      'kolo',
      'Projet se kolem bloku',
      'gears',
      'Stačí dofouknout. Pak ho zase opřeš, kde bylo.',
      [
        ['guma', 1, 1],
        ['soucastky', 1, 2]
      ],
      'Jedno kolečko, jen tak. V brašně zbylo nářadí.',
      { min: 15, nrg: 8 }
    ),
    N('drevnik', 'Nabrat suché dřevo', 'wood', 'Vyschlo na troud.', [['drevo', 8, 14]], 'Tolik suchého dřeva v zimě nenajdeš.', {
      min: 14,
      u: 'obydli'
    }),
    N('vrani_hnizdo', 'Podívat se do hnízda', 'eye', 'Něco se tam blýská.', [['klice', 1, 1]], 'Vrána sbírá totéž co ty.', {
      min: 6,
      vz: ['zlato', 'hodinky', 'odznak']
    })
  ],
  3: [
    N('hromada_brambor', 'Nabrat brambory', 'food', 'Vykopali je. Odvézt už nestihli.', [['brambory', 6, 12]], 'Na zimu se hodí každá.', {
      min: 14,
      vz: ['repa'],
      pryc: true
    }),
    N(
      'pytle_obili',
      'Odsypat obilí',
      'klas',
      'Kolchoz splnil plán. Komu, to nikdo neví.',
      [
        ['obili', 5, 10],
        ['mouka', 1, 2]
      ],
      'Na pytli je razítko a otisk ruky.',
      { min: 14 }
    ),
    N('parez', 'Nasbírat houby', 'food', 'Kolem pařezu jich je plno.', [['houby', 3, 7]], 'Jednu jsi radši nechal být.', {
      min: 16,
      txt: 'houby',
      txtPo: 'houba',
      sucho: {
        cs: 'Vzít sušené houby',
        t: 'Na sekeře visí papírový sáček.',
        po: 'Zůstal po nich jen provázek.',
        txt: 'sacek',
        txtPo: 'provazek',
        min: 4
      },
      mraz: {
        cs: 'Vzít sušené houby',
        t: 'Na sekeře visí papírový sáček.',
        po: 'Zůstal po nich jen provázek.',
        txt: 'sacek',
        txtPo: 'provazek',
        min: 4
      }
    }),
    N('ohniste', 'Vybrat brambory z popela', 'fire', 'Pečou se. Kdo je tam dal?', [['brambory', 1, 3]], 'Pálily do prstů. Byly výborné.', {
      min: 12,
      food: 22,
      warm: 20,
      on: true
    }),
    N(
      'police_kompoty',
      'Vzít zavařeniny',
      'food',
      'Vystavené na zápraží, ať vystydnou.',
      [
        ['kompot', 2, 4],
        ['okurky', 1, 2]
      ],
      'Na víčku je napsáno: „Pro toho, kdo bude mít hlad.“',
      { min: 5, u: 'dum' }
    ),
    N('drevnik', 'Naložit dřevo', 'wood', 'Naštípané na celou zimu. Na čí?', [['drevo', 8, 14]], 'Sekera je zaseknutá v posledním poleni.', {
      min: 14,
      vz: ['sekera'],
      u: 'obydli'
    }),
    N(
      'stoh',
      'Prohrabat stoh',
      'eye',
      'Někdo v něm přespával.',
      [
        ['bylinky', 1, 3],
        ['noviny', 1, 2]
      ],
      'Důlek po něm je ještě vidět.',
      { min: 14, vz: ['fotak', 'mapa', 'revolver'] }
    )
  ]
};
/** Co se řekne, když se období láme: titulek, řádek pod ním a řádek pro kraj, kde nikdy nesněží. */
export const PRELOM: Record<Obd, { cs: string; t: string; bez: string; nal: string; /** co se řekne u nálezu tam, kde sníh není */ sucho: string }> =
  {
    0: {
      cs: 'První sníh',
      t: 'Řeky zamrznou. Nejdřív ale město ztichne.',
      bez: 'Přišel chlad. Noci jsou dlouhé.',
      nal: 'V čerstvém sněhu jsou stopy.',
      sucho: 'Někdo tu byl. Není to dlouho.'
    },
    1: {
      cs: 'Ledy se hnuly',
      t: 'Cesty jsou bahno. Všude kape.',
      bez: 'Přes noc všechno rozkvetlo.',
      nal: 'Sníh pustil, co celou zimu držel.',
      sucho: 'Vítr odkryl, co tu zůstalo.'
    },
    2: {
      cs: 'Léto',
      t: 'Suché cesty a krátké noci. Pozor na bouřky.',
      bez: 'Slunce pálí. Vody dvakrát tolik.',
      nal: 'Někdo to tu opustil ve spěchu.',
      sucho: 'Někdo to tu opustil ve spěchu.'
    },
    3: {
      cs: 'Listí padá',
      t: 'Všechno zraje. Za týden je tu zima.',
      bez: 'Horko povolilo. Všechno zraje.',
      nal: 'Úroda zůstala ležet.',
      sucho: 'Úroda zůstala ležet.'
    }
  };
/** Na severu začne jaro světlem, led povolí až později. */
export const JESTE_MRZNE = { cs: 'Světlo se vrací', t: 'Mráz ještě drží. Dny se ale natahují.', nal: 'Ze sněhu něco čouhá.' };
/** A když led konečně povolí: v létě, místo ohlášení léta. */
export const AZ_TED = { cs: 'Ledy se hnuly', t: 'Až teď. Léto tu bude krátké.' };
/** Dva dny předem: ve vzduchu už to je. */
export const PREDZVEST: Record<Obd, string> = {
  0: 'Kaluže se ráno potáhly ledem. Za dva dny je tu zima',
  1: 'Vítr se otočil a voní vodou. Za dva dny přijde jaro',
  2: 'V noci už se nedá spát pod dekou. Za dva dny přijde léto',
  3: 'Ptáci se slétají na drátech. Za dva dny přijde podzim'
};
/** Totéž tam, kde kaluže v zimě nezamrzají, a tam, kde jaro led ještě nepustí. */
export const PREDZVEST_SUCHO = 'Večer se zvedl studený vítr. Za dva dny je tu zima',
  PREDZVEST_MRAZ = 'Slunce se drží o něco déle. Za dva dny přijde jaro, mráz zůstane';
