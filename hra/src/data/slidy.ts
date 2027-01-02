// POZOR, PROZRAZUJE: čí stopy jsou ve sněhu a kam vedou.
import type { Fx, Vol } from './events';
import type { Kon } from './situace';

const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x }),
  JIT = (t = 'Necháváš to být.'): Vol => V('Jít pryč', 'walk', 100, { t }, undefined, { hned: 1 } as Partial<Vol>);
/** Jak otisky vypadají. */
export type Krok = 'boty' | 'dva' | 'sane' | 'vlece' | 'kulha' | 'deti' | 'zajic' | 'smecka' | 'los' | 'kolo' | 'hul' | 'bose' | 'lyze' | 'moje';
/** Co leží cestou v otiscích: drobnosti, podle kterých se dá poznat, kdo šel. */
export type Drob = 'krev' | 'uhli' | 'spacky' | 'peri' | 'papir' | 'nabojnice' | 'jehlici' | 'srst' | 'obaly' | 'bavlna';
export interface Konec {
  /** co tam stojí */ k?: string;
  /** kolik dní to tam po hráči zůstane; bez čísla ZBUDE */ dni?: number;
  ic: string;
  t: string;
  /** co se řekne tam, kde hráč nebydlí nebo má domov z dohledu */ tj?: string;
  o: Vol[];
  kdy?: (k: Kon) => boolean;
  /** jen na sněhu */ snih?: 1;
}
/** Kolik dní vydrží věc na konci stopy, když příběh neříká nic jiného. A co tam zůstane napořád. */
export const ZBUDE = 6;
export const NAVZDY = new Set(['hrob', 'parez', 'kmen', 'lavicka']);
export interface Slida {
  id: string;
  w: number;
  krok: Krok;
  drob?: Drob;
  /** jde to i bez sněhu, podle toho, co komu cestou vypadlo; 'jen' = na sněhu ne */ sucho?: 1 | 'jen';
  /** co z otisků hráč vyčte */ cs: string;
  /** co pozná jen ten, kdo umí číst (rozum 5+) */ um?: string;
  /** věc, kterou cestou najde: ikona, popis, co z ní je */ cestou?: [string, string, Fx];
  kon: Konec[];
  kdy?: (k: Kon) => boolean;
  kraj?: string[];
}
let LIDI: (n: number) => string = () => '';
/** Napojí hra: přivést lidi domů. */
export const SL = {
  set lidi(f: (n: number) => string) {
    LIDI = f;
  }
};
export const SLIDY: Slida[] = [
  {
    id: 'sane',
    w: 10,
    krok: 'sane',
    cs: 'Někdo táhl těžké saně. Každých pár metrů odpočíval.',
    um: 'Zpátky šel lehký. Náklad někde zůstal.',
    cestou: ['crate', 'Spadlo ze saní', { t: 'Spadlo to ze saní.', loot: 'zasoby', n: 1 }],
    kon: [
      {
        k: 'sane',
        ic: 'crate',
        t: 'Saně pod plachtou. Na provaze visí lístek: „Pro Annu, vrátím se.“',
        o: [
          V('Vzít všechno', 'crate', 100, { t: 'Lístek jsi nechal[|a] viset.', loot: 'zasoby', n: 4, uc: ['svedomi', 1] }),
          V('Vzít půlku', 'hand', 100, { t: 'Aby se bylo pro co vracet.', loot: 'zasoby', n: 2, xp: 20 }),
          V(
            'Počkat na něj',
            'clock',
            62,
            { t: 'Přišel k ránu. Annu nenašel. Jde s tebou.', h: 3, warm: -15, fce: () => LIDI(1), xp: 40 },
            { t: 'Nikdo nepřišel.', h: 3, warm: -20 }
          )
        ]
      },
      {
        k: 'sane',
        ic: 'bandita',
        t: 'Saně jsou prázdné. A za nimi někdo natahuje závěr.',
        o: [
          V(
            'Skočit do závěje',
            'run',
            60,
            { t: 'První rána šla vedle.', boj: ['lupic', 2], xp: 20 },
            { t: 'Zásah do ramene.', hp: -14, boj: ['lupic', 2] },
            { m: 'dodge' }
          ),
          V('Ruce nahoru', 'hand', 100, { t: 'Vzali si, co chtěli. Boty ti nechali.', rub: -35 })
        ]
      }
    ]
  },
  {
    id: 'ranen',
    sucho: 1,
    w: 9,
    krok: 'kulha',
    drob: 'krev',
    cs: 'Jedna noha drží, druhá se vleče. A krev.',
    um: 'Kapky jsou čím dál blíž u sebe. Už nemůže.',
    cestou: ['bandage', 'Zakrvácený obvaz', { t: 'Ještě je teplý.', warm: -1 }],
    kon: [
      {
        k: 'parez',
        ic: 'blood',
        t: 'Opírá se o pařez a drží si nohu. Zvedne prázdnou pistoli.',
        o: [
          V(
            'Obvázat',
            'bandage',
            100,
            { t: 'Jmenuje se podle babičky a umí svářet. Půjde s tebou.', fce: () => LIDI(1), xp: 45, pov: { m: 5 } },
            undefined,
            { da: [['obvaz', 1]] }
          ),
          V(
            'Podepřít a dovést k ohni',
            'fire',
            74,
            { t: 'Došli jste. Zbytek zvládne sám[|a].', nrg: -16, xp: 30, pov: { m: 6 } },
            { t: 'V půlce cesty už nedýchal.', nrg: -22, nal: -1 }
          ),
          V('Vzít si pistoli', 'gun', 100, { t: 'Nebránil se.', give: 'pistole', uc: ['svedomi', 2] })
        ]
      },
      {
        snih: 1,
        ic: 'tlapa',
        t: 'Krev končí v udusaném kruhu. Kolem jsou tlapy. A jeden batoh.',
        o: [
          V(
            'Vzít batoh rychle',
            'bag',
            58,
            { t: 'Zavřené oči, nic neslyšíš, jdeš.', loot: 'kufr', n: 3 },
            { t: 'Neodešli daleko.', loot: 'kufr', n: 2, boj: ['vlk', 3] },
            { m: 'quiet' }
          ),
          V('Přikrýt ho sněhem', 'zavej', 100, { t: 'V kapse měl fotku. Dal[|a] jsi mu ji do ruky.', xp: 30, nal: 1 })
        ]
      }
    ]
  },
  {
    id: 'deti',
    sucho: 1,
    w: 6,
    krok: 'deti',
    drob: 'obaly',
    cs: 'Malé boty, velikost třicet. Běžely.',
    um: 'Běžely za něčím, ne před něčím.',
    cestou: ['boot', 'Dětská bota', { t: 'Tkanička je zavázaná. Druhá chybí.', nal: 0 }],
    kon: [
      {
        k: 'snehulak',
        snih: 1,
        dni: 12,
        ic: 'snow',
        t: 'Tři děti staví sněhuláka. Chybí mu nos, oči i klobouk.',
        o: [
          V(
            'Dát mu svoji čepici',
            'gift',
            100,
            { t: 'Smály se tak, že se otevřelo okno.', nrg: 14, xp: 25, pov: { m: 8 }, konec: 'cepice' },
            undefined,
            { cepice: 1 }
          ),
          V('Najít starý hrnec', 'search', 100, {
            t: 'Sedí mu. Oči má z uhlí a na nos se našla mrkev.',
            nrg: 6,
            xp: 15,
            pov: { m: 4 },
            h: 0.3,
            konec: 'hrnec'
          }),
          V('Dát jim sladké', 'gift', 100, { t: 'Řekly ti, kde táta schovává klíče.', xp: 20, pov: { m: 7 }, tip: true }, undefined, {
            da: [['cukr', 1]]
          }),
          V('Poslat je domů', 'home', 100, { t: 'Stmívá se. Šly.', pov: { m: 3 }, xp: 10 })
        ]
      },
      {
        k: 'psi_bouda',
        dni: 60,
        ic: 'dog',
        t: 'Holčička sedí u prázdné boudy. Utekl jim pes.',
        o: [
          V(
            'Zapískat',
            'note',
            55,
            { t: 'Přiběhl. A za ním celý dvůr.', nrg: 18, xp: 35, pov: { m: 9 }, konec: 'doma' },
            { t: 'Nic. Zítra to zkusíte znovu.', xp: 10, pov: { m: 3 } }
          ),
          V('Nabídnout maso', 'meat', 100, { t: 'Do minuty byl zpátky.', xp: 30, pov: { m: 9 }, nrg: 10, konec: 'doma' }, undefined, {
            da: [['maso', 1]]
          }),
          JIT('Ještě dlouho volala jeho jméno.')
        ]
      }
    ],
    kdy: k => !k.noc
  },
  {
    id: 'zajic',
    w: 8,
    krok: 'zajic',
    cs: 'Zajíc. Skákal klidně, nikdo ho nehonil.',
    kon: [
      {
        ic: 'meat',
        t: 'Krčí se u země a hýbe jen nosem.',
        o: [
          V('Vystřelit', 'gun', 78, { t: 'Čistě.', loot: 'zverina', n: 2, xp: 18 }, { t: 'Kličkoval. Kulka ne.' }, { strel: 1 } as Partial<Vol>),
          V(
            'Připlížit se',
            'pliz',
            46,
            { t: 'Měl[|a] jsi ho dřív, než věděl.', loot: 'zverina', n: 2, xp: 26 },
            { t: 'Zbyl po něm obláček sněhu.' },
            { m: 'quiet' }
          ),
          V('Nechat ho sedět', 'eye', 100, { t: 'Chvíli jste seděli oba.', nrg: 8 })
        ]
      }
    ]
  },
  {
    id: 'los',
    w: 4,
    krok: 'los',
    drob: 'jehlici',
    cs: 'Kopyta hluboká jako hrnek. Los.',
    um: 'Jde pomalu a okusuje kůru. Není daleko.',
    kon: [
      {
        k: 'kmen',
        ic: 'les',
        t: 'Stojí mezi stromy, z nozder mu jde pára. Je větší než auto.',
        o: [
          V(
            'Vystřelit',
            'gun',
            52,
            { t: 'Padl na kolena. Maso na dva týdny.', loot: 'zverina', n: 7, xp: 60 },
            { t: 'Zasáhl[|a] jsi ho. A on tebe.', hp: -26 },
            { strel: 1 } as Partial<Vol>
          ),
          V('Jen se dívat', 'eye', 100, { t: 'Podíval se na tebe a odešel mezi paneláky.', nrg: 20, uc: ['odvaha', 1], xp: 20 })
        ]
      }
    ],
    kraj: ['sever', 'zsibir', 'ural', 'jakut', 'dalny', 'pobalti', 'stred', 'moskva', 'povolzi']
  },
  {
    id: 'vlci',
    w: 7,
    krok: 'smecka',
    drob: 'srst',
    cs: 'Tlapy. Šli za sebou, jeden ve stopách druhého.',
    um: 'Vypadá to na jednoho. Je jich víc.',
    kon: [
      {
        k: 'kostra',
        ic: 'tlapa',
        t: 'Doupě pod kořeny. Kolem kosti, boty a jedna aktovka.',
        o: [
          V(
            'Prohrabat to',
            'search',
            48,
            { t: 'Aktovka patřila účetnímu. Nosil výplaty.', loot: 'kufr', n: 3, rub: 45 },
            { t: 'Vrátili se.', boj: ['vlk', 3], loot: 'kufr', n: 2 },
            { m: 'loot' }
          ),
          V('Počkat na ně nahoře', 'gun', 100, { t: 'Přišli po větru.', boj: ['vlk', 3], loot: 'kozesiny', n: 3, xp: 30 }),
          JIT('Jdeš pozadu a díváš se pod kořeny.')
        ]
      }
    ]
  },
  {
    id: 'dva',
    w: 8,
    krok: 'dva',
    drob: 'spacky',
    cs: 'Dva lidi. Jeden kouřil jednu za druhou.',
    um: 'Nemluvili spolu. Šli daleko od sebe.',
    kon: [
      {
        k: 'bedna_munice',
        dni: 2,
        ic: 'crate',
        t: 'Stojí nad bednou a čekají na třetího. Třetí nejde.',
        o: [
          V(
            'Dělat třetího',
            'talk',
            52,
            { t: 'Podali ti bednu a zmizeli.', loot: 'vojsko', n: 3, xp: 40, konec: 'pryc' },
            { t: 'Třetí měl mít zlatý zub.', boj: ['paserak', 2] },
            { m: 'talk' }
          ),
          V('Koupit ji', 'coin', 100, { t: 'Ani se neptali na jméno.', loot: 'vojsko', n: 3, konec: 'pryc' }, undefined, { rub: 60 }),
          V(
            'Poslouchat zpoza zdi',
            'ear',
            72,
            { t: 'Řekli, kde mají zbytek.', xp: 30, tip: true },
            { t: 'Praskla ti pod botou větev.', boj: ['paserak', 2] },
            { m: 'quiet' }
          )
        ]
      },
      {
        k: 'ohniste',
        ic: 'fire',
        t: 'Ohniště ještě doutná. Rozdělili se tu a každý šel jinam.',
        o: [
          V('Prohledat popel', 'search', 100, { t: 'Spálený dopis a půlka mapy, která neshořela.', xp: 20, tip: true }),
          V('Ohřát se', 'fire', 100, { t: 'Oheň nezajímá, kdo ho zapálil.', warm: 35, h: 1 })
        ]
      }
    ]
  },
  {
    id: 'vlece',
    w: 7,
    krok: 'vlece',
    cs: 'Něco těžkého vlekli po zemi. Široká brázda a dvoje boty.',
    um: 'Hrany jsou ostré. Nebylo to tělo.',
    cestou: ['pick', 'Zlomené páčidlo', { t: 'Otvírali to cestou. Nešlo to.', give: 'soucastky' }],
    kon: [
      {
        k: 'trezor',
        dni: 14,
        ic: 'safe',
        t: 'Trezor v závěji. Unavilo je to dřív než jeho.',
        o: [
          V(
            'Vypáčit',
            'hammer',
            55,
            { t: 'Povolil. Uvnitř bylo všechno na hromádkách.', loot: 'trezor', n: 3, xp: 40, nrg: -10, konec: 'prazdny' },
            { t: 'Nepovolil. Páčidlo ano.', nrg: -14 },
            { a: ['sil', 5] } as Partial<Vol>
          ),
          V(
            'Zkusit kombinaci',
            'dice',
            34,
            { t: 'Rok výstavby. Vždycky je to rok výstavby.', loot: 'trezor', n: 4, xp: 55, konec: 'prazdny' },
            { t: 'Cvak. Cvak. Nic.' },
            { a: ['roz', 6] } as Partial<Vol>
          ),
          V('Prodat, kde leží', 'coin', 100, { t: 'Někdo si pro něj přijde se saněmi.', rub: 40, konec: 'prodany' })
        ]
      },
      {
        k: 'hrob',
        ic: 'svicka',
        t: 'Čerstvý hrob. Kámen vlekli odsud až z náměstí.',
        o: [
          V('Zapálit svíčku', 'svicka', 100, { t: 'Vydržela hořet i ve větru.', nal: 2, xp: 30, uc: ['odvaha', 1], svicka: 1 }, undefined, {
            da: [['svicka', 1]]
          }),
          V('Chvíli stát', 'eye', 100, { t: 'Jméno je vyryté hřebíkem. Datum chybí.', nrg: 6, xp: 12 })
        ]
      }
    ]
  },
  {
    id: 'kolo',
    sucho: 1,
    w: 6,
    krok: 'kolo',
    drob: 'papir',
    cs: 'Jízdní kolo a dopisy. Vedl ho a občas spadl.',
    um: 'Listonoš. Nikdo jiný by na kole nejel.',
    cestou: ['dopis', 'Dopis', { t: '„Dorazili jsme všichni.“ Adresu smyla voda.', xp: 6 }],
    kon: [
      {
        k: 'kolo',
        dni: 10,
        ic: 'dopis',
        t: 'Kolo je opřené o zeď. Vedle plná brašna, pošťák nikde.',
        o: [
          V('Roznést to za něj', 'dopis', 100, { t: 'Čtrnáct dveří. U jedněch tě objali.', h: 2, nrg: -14, pov: { m: 12 }, xp: 55, rub: 15 }),
          V('Otevřít balíky', 'crate', 100, { t: 'Dopisy, noviny, cizí drobnosti. Cizí Vánoce.', loot: 'schranky', n: 5, uc: ['svedomi', 1] }),
          V(
            'Hledat pošťáka',
            'search',
            60,
            { t: 'Seděl za rohem se zlomenou pumpičkou. Smál se.', xp: 30, pov: { m: 7 }, tip: true },
            { t: 'Stopy končí u řeky.', nrg: -10, nal: -1 }
          )
        ]
      }
    ]
  },
  {
    id: 'hul',
    w: 6,
    krok: 'hul',
    cs: 'Dvě nohy a hůl. Krátké kroky, časté zastávky.',
    kon: [
      {
        k: 'drevnik',
        ic: 'les',
        t: 'Stařena táhne domů kládu, která je delší než ona.',
        o: [
          V('Odnést ji za ni', 'hand', 100, {
            t: 'Do pátého patra. Dostal[|a] jsi polévku a jedno tajemství.',
            nrg: -12,
            food: 30,
            warm: 25,
            pov: { m: 8 },
            xp: 25,
            tip: true
          }),
          V(
            'Nabídnout jí byt u sebe',
            'home',
            80,
            { t: '„Mám kočku.“ Kočka jde taky.', fce: () => LIDI(1), xp: 25 },
            { t: '„Čtyřicet let tu bydlím. Umřu taky tady.“', pov: { m: 4 } }
          ),
          JIT('Ta kláda škrábala o sníh ještě dlouho.')
        ]
      }
    ],
    kdy: k => !k.noc
  },
  {
    id: 'bose',
    w: 4,
    krok: 'bose',
    cs: 'Bosé nohy. V tomhle mrazu.',
    um: 'Začínají uprostřed. Nikdo sem nepřišel.',
    kon: [
      {
        ic: 'eye',
        t: 'Poslední otisk je tady. Kolem je čistý sníh a žádná cesta dál.',
        o: [
          V('Podívat se nahoru', 'up', 100, { t: 'Na drátech visí noční košile. Kýve se proti větru.', nrg: -8, xp: 40 }),
          V('Šlápnout do něj', 'boots', 100, { t: 'Sedí ti přesně.', xp: 40, nrg: -12 }),
          V(
            'Rozhrabat sníh',
            'search',
            60,
            { t: 'Plechová krabice. Někdo ji zakopal v létě.', loot: 'uspory', n: 3, xp: 30 },
            { t: 'Jen led. Pod ním tma.', warm: -10 }
          )
        ]
      }
    ],
    kdy: k => k.noc || k.mraz
  },
  {
    id: 'moje',
    w: 4,
    krok: 'moje',
    cs: 'Tyhle podrážky znáš. Jsou tvoje. Tudy jsi ale [nešel|nešla].',
    kon: [
      {
        k: 'lavicka',
        ic: 'eye',
        t: 'Vedou k lavičce. Někdo na ní seděl a díval se na tvoje okna.',
        tj: 'Vedou k lavičce. Někdo na ní seděl a díval se na okna. Vypadají přesně jako ta tvoje.',
        o: [
          V('Sednout si na jeho místo', 'eye', 100, {
            t: 'Pod lavičkou je přilepená obálka. Je na ní tvoje jméno.',
            loot: 'uspory',
            n: 2,
            uc: ['stopa'],
            xp: 35
          }),
          V(
            'Počkat, až se vrátí',
            'clock',
            45,
            { t: 'Přišel. Má stejné boty z téhož skladu. A stejně blbou náladu.', h: 2, warm: -14, xp: 30, pov: { m: 5 } },
            { t: 'Nikdo. Jen vedle tebe přibyl otisk.', h: 2, warm: -18, uc: ['stopa'], xp: 40 }
          )
        ]
      }
    ]
  },
  {
    id: 'uhli',
    sucho: 1,
    w: 8,
    krok: 'boty',
    drob: 'uhli',
    cs: 'Děravý pytel. Uhlí se sypalo celou cestu.',
    cestou: ['uhli', 'Hromádka uhlí', { t: 'Uhlí leží na cestě jako vrány.', give: 'uhli' }],
    kon: [
      {
        k: 'hromada_uhli',
        ic: 'uhli',
        t: 'Celá hora uhlí složená stranou. Zloděj šel zrovna pro další.',
        o: [
          V(
            'Nabrat',
            'hand',
            74,
            { t: 'Zloděj okradený. Pořádek je.', skl: [['uhli', 14]], nrg: -10, konec: 'pryc' },
            { t: 'Vrátil se.', skl: [['uhli', 5]], boj: ['lupic', 1] }
          ),
          V('Říct to domu', 'talk', 100, {
            t: 'Našli ho do hodiny. Tobě zbyl pytel a dobré jméno.',
            skl: [['uhli', 6]],
            pov: { m: 10 },
            xp: 25,
            konec: 'pryc'
          })
        ]
      }
    ]
  },
  {
    id: 'hlidka',
    sucho: 1,
    w: 7,
    krok: 'boty',
    drob: 'spacky',
    cs: 'Někdo tudy chodí každý den. Vždycky si cestou zakouří.',
    um: 'Vždycky se vrací jinudy. Dává si pozor.',
    kon: [
      {
        k: 'stan',
        dni: 1,
        ic: 'spy',
        t: 'Stan pod plachtou, dalekohled a sešit. V sešitě jsou časy, kdy chodíš domů.',
        o: [
          V('Počkat si na něj', 'gun', 100, { t: 'Vrátil se s chlebem a s nožem.', boj: ['lupic', 1], loot: 'kufr', n: 3, xp: 25 }),
          V('Vzít sešit a dalekohled', 'note', 100, { t: 'Poslední zápis: „Dnes jde sem.“', give: 'dalekohled', uc: ['stopa'], xp: 25, najezd: 1 }),
          V(
            'Dopsat mu tam vzkaz',
            'note',
            66,
            { t: 'Druhý den byl stan pryč. A nikdo už nepsal.', xp: 40, najezd: 3 },
            { t: 'Odepsal. Hezkým písmem a na tvoje dveře.', uc: ['stopa'] },
            { m: 'talk' }
          )
        ]
      }
    ]
  },
  {
    id: 'padak',
    sucho: 1,
    w: 5,
    krok: 'vlece',
    drob: 'nabojnice',
    cs: 'Vítr něco vlekl celý kus města. Kolem jsou nábojnice.',
    um: 'Střílelo se odspodu nahoru.',
    kon: [
      {
        k: 'padak',
        dni: 12,
        ic: 'raketa',
        t: 'Padák zachycený o zem a pod ním bedna. Nejsi tu první[|].',
        o: [
          V(
            'Otevřít ji hned',
            'crate',
            56,
            { t: 'Stihl[|a] jsi to.', loot: 'vojsko', n: 4, xp: 35 },
            { t: 'Druhá skupina přišla taky.', loot: 'vojsko', n: 3, boj: ['maroder', 3] },
            { m: 'loot' }
          ),
          V('Uříznout hedvábí', 'latka', 100, { t: 'Pět metrů. Doma z toho budou košile i záclony.', skl: [['latka', 7]], xp: 15 })
        ]
      }
    ]
  },
  {
    id: 'peri',
    sucho: 1,
    w: 7,
    krok: 'boty',
    drob: 'peri',
    cs: 'Peří. Někdo nesl slepici pod kabátem.',
    um: 'Krev tu není. Ještě žije.',
    kon: [
      {
        ic: 'people',
        t: 'Kluk dřepí u země a slepici drží za křídla. „Máma stůně.“',
        o: [
          V(
            'Dát mu k ní mouku',
            'gift',
            100,
            { t: 'Zabalil ji do čepice. Slepice se nebránila ani teď.', xp: 30, pov: { m: 7 }, nal: 1 },
            undefined,
            { da: [['mouka', 1]] }
          ),
          V('Vrátit slepici sousedce', 'hand', 100, { t: 'Přepočítala je. Potom mu jednu přinesla sama.', xp: 20, pov: { m: 5 } }),
          JIT('Díval se za tebou, dokud jsi [nezašel|nezašla] za roh.')
        ]
      },
      {
        ic: 'dog',
        t: 'Liška spí stočená do klubíčka. Slepice sedí vedle ní a kouká.',
        o: [
          V('Nechat je být', 'eye', 100, { t: 'Nikdo ti to neuvěří.', nrg: 12, xp: 15 }),
          V(
            'Vzít slepici',
            'hand',
            64,
            { t: 'Liška otevřela jedno oko a zase ho zavřela.', give: 'maso', xp: 15 },
            { t: 'Utekly obě. Na opačné strany.' },
            { m: 'quiet' }
          )
        ]
      }
    ]
  },
  {
    id: 'bavlna',
    sucho: 'jen',
    w: 26,
    krok: 'boty',
    drob: 'bavlna',
    cs: 'Bílé chomáčky v prachu. Někdo nesl děravý pytel.',
    um: 'Vedle jsou drobné skoky. Šli dva, ale ne spolu.',
    kraj: ['asie'],
    kon: [
      {
        ic: 'water',
        t: 'V prachu stojí smaltovaná miska s vodou. Pije z ní zajíc.',
        o: [
          V('Dolít misku', 'water', 100, { t: 'Neutekl. Jen chvíli počkal, až odejdeš.', nrg: 14, xp: 30 }),
          V(
            'Vystřelit',
            'gun',
            78,
            { t: 'Čistě. Miska se převrhla.', loot: 'zverina', n: 2, xp: 10 },
            { t: 'Zůstala jen miska. A v ní díra.' },
            { strel: 1 }
          ),
          JIT('Ohlédl[|a] ses. Pil dál.')
        ]
      },
      {
        ic: 'cup',
        t: 'Stará skladnice cpe bavlnu do polštáře. „Pro tebe tu mám boty. Od osmdesátého šestého.“',
        o: [
          V('Převzít je', 'boot', 100, { t: 'Sedí. Na lístku je tvoje jméno a tvoje číslo.', give: 'bagancata', xp: 25 }),
          V('Zůstat na čaj', 'cup', 100, { t: 'Vyprávěla o lidech, kteří si pro svoje nepřišli.', water: 25, nrg: 16, h: 1, xp: 30 }),
          V('Donést jí druhý pytel', 'bag', 100, { t: 'Polštářů už má na celou ulici. Ještě chybí ulice.', nrg: -10, pov: { m: 8 }, xp: 35 })
        ]
      }
    ]
  },
  {
    id: 'lyze',
    w: 6,
    krok: 'lyze',
    cs: 'Lyže. Dlouhý, klidný krok. Ten to umí.',
    um: 'Vojenské vázání.',
    kon: [
      {
        k: 'stan',
        dni: 1,
        ic: 'cup',
        t: 'Vaří si čaj v ešusu a dívá se, jak přicházíš. Druhý hrnek už stojí.',
        o: [
          V('Sednout si', 'cup', 100, { t: 'Obešel celý kraj. Ukázal ti, co viděl.', warm: 30, water: 25, xp: 25, tip: true, h: 1 }),
          V('Obchodovat', 'coin', 100, { t: 'Zaplatil[|a] jsi poctivě a on taky.', loot: 'kozesiny', n: 3, xp: 10 }, undefined, { rub: 30 }),
          V('Vzít mu lyže', 'swords', 100, { t: 'Čaj vylil na sníh. Vstal.', boj: ['lovec', 1], give: 'lyze' })
        ]
      }
    ]
  },
  {
    id: 'sobi',
    w: 9,
    krok: 'los',
    drob: 'srst',
    cs: 'Stádo sobů a jedny saně. Šli po větru.',
    kraj: ['sever', 'jakut'],
    kon: [
      {
        k: 'sobi_sane',
        dni: 1,
        ic: 'tlapa',
        t: 'Saně s kožešinami. Pastýř kouří a sobi se dívají na výtahovou šachtu.',
        o: [
          V('Vyměnit čaj za kožešiny', 'cup', 100, { t: 'Podal ti ještě sušené maso. Na cestu.', loot: 'kozesiny', n: 4, xp: 20 }, undefined, {
            da: [['caj', 1]],
            dar: 1
          }),
          V('Zeptat se na cestu', 'talk', 100, { t: 'Zná jména, která na mapě nejsou.', tip: true, xp: 20 }),
          V('Pohladit soba', 'hand', 80, { t: 'Je teplý jako kamna.', warm: 20, nrg: 12 }, { t: 'Neměl náladu.', hp: -6 })
        ]
      }
    ]
  }
];
/** Kdo jde po hráčových stopách. */
export interface Stin {
  id: string;
  w: number;
  krok: Krok;
  /** co hráč uslyší nebo uvidí jako první */ t: string;
  /** totéž, když neleží sníh */ leto?: string;
  ic: string;
  zvuk: string;
  /** kdo to je; bez něj je to někdo, kdo se bojí promluvit */ foe?: [string, number];
  /** co po něm zůstane u dveří, když se hráč schová */ po: string;
}
export const STINY: Stin[] = [
  {
    id: 'lupic',
    w: 10,
    krok: 'boty',
    t: 'Sníh za tebou křupe. Vždycky o krok později',
    leto: 'Někdo jde za tebou. Vždycky o krok později',
    ic: 'boots',
    zvuk: 'step_snow',
    foe: ['lupic', 1],
    po: 'U vchodu někdo dlouho stál. Zbyly po něm špačky'
  },
  {
    id: 'marod',
    w: 7,
    krok: 'dva',
    t: 'Dva lidi jdou po tvých stopách',
    ic: 'bandita',
    zvuk: 'zpozorni',
    foe: ['maroder', 2],
    po: 'U vchodu stáli dva. Pak to vzdali'
  },
  {
    id: 'vlk',
    w: 8,
    krok: 'smecka',
    t: 'Něco čichá k tvým stopám',
    ic: 'tlapa',
    zvuk: 'vyti',
    foe: ['vlk', 2],
    po: 'Kolem vchodu jsou tlapy. Obešly ho dvakrát'
  },
  {
    id: 'plachy',
    w: 8,
    krok: 'deti',
    t: 'Někdo jde za tebou. Když se otočíš, stojí',
    ic: 'eye',
    zvuk: 'step_snow',
    po: 'U vchodu někdo čekal. Nechal na schodu chleba'
  }
];
export const PLACHY: { ic: string; t: string; o: Vol[] }[] = [
  {
    ic: 'eye',
    t: 'Drží se tvých stop. „Jiné tu nejsou. A tvoje někam vedou.“',
    o: [
      V('Vzít ho domů', 'home', 100, { t: 'Šel přesně ve tvých stopách až ke dveřím.', fce: () => LIDI(1), xp: 30, ver: 3 }),
      V('Dát mu jídlo', 'food', 100, { t: 'Schoval si to pod kabát a otočil se.', pov: { m: 5 }, xp: 15 }, undefined, { da: [['chleb', 1]] }),
      V('Zahnat ho', 'fist', 100, { t: 'Stál tam, dokud jsi [nezašel|nezašla] za roh.', uc: ['svedomi', 1] })
    ]
  },
  {
    ic: 'dopis',
    t: 'Zadýchaná. Nese obálku a dívá se na tvoje boty. „Hledám je tři dny.“',
    o: [
      V('Vzít obálku', 'dopis', 100, { t: 'Je v ní klíč, adresa a podpis, který neznáš.', loot: 'uspory', n: 2, xp: 25, tip: true }),
      V('Nejsem to já', 'talk', 100, { t: 'Podívala se ještě jednou na boty. Odešla.', nrg: -4 })
    ]
  }
];
