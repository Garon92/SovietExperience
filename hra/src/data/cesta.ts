// POZOR, PROZRAZUJE: co se může stát ve vlaku, na vlastních kolejích, na moři a ve vzduchu.
// Cesty mezi městy: každý způsob cestování má vlastní příhody. Osobním vlakem se jede mezi lidmi, vlastní stroj se musí starat sám.
import type { Fx, Vol } from './events';
import type { Kon, Sit } from './situace';

const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
const C = (id: string, ic: string, t: string, o: Vol[], x: Partial<Sit>): Sit => ({ id, kde: ['cesta'], ic, t, o, ...x });
/** V osobním vlaku, v kupé. */
const kupe = (k: Kon) => k.vuz === 'spoj';
/** Na vlastním stroji po kolejích; drezína nemá motor ani komín. */
const vlastni = (k: Kon) => k.vuz !== 'spoj';
const strojem = (k: Kon) => vlastni(k) && k.vuz !== 'drezina';
const parou = (k: Kon) => k.vuz === 'parni';
/** Hráč řídí sám. V osobním vlaku a na přívozu rozhoduje strojvedoucí nebo kapitán: kvůli jednomu cestujícímu nestaví. */
export const ridi = (k: Kon) => k.vuz !== 'spoj' && !(k.cim === 'voda' && k.vuz !== 'lod');
const KOLEJ = { cim: ['koleje'] },
  VODA = { cim: ['voda'] },
  VZDUCH = { cim: ['vzduch'] };

/** Kde jezera v létě vysychají až na dno. */
const SUCHO = new Set(['asie', 'kazach']);
const ticho = (id: string, kdy: (k: Kon) => boolean, no: Fx): Sit =>
  C(
    id,
    'gear',
    'Motor zakašlal a ztichl. Tak zní doopravdy ticho.',
    [
      V('Klouzat a startovat znova', 'wrench', 66, { t: 'Napotřetí naskočil. Srdce taky.', xp: 30, dov: ['mec', 3] }, no, { m: 'oprava' }),
      V('Hned dosednout na silnici', 'dolu', 100, { t: 'Zastavilo ti auto. Řidič nic neřekl.', h: 4, nrg: -6 })
    ],
    { ...VZDUCH, kdy, nap: 2 }
  );
export const NA_CESTE: Sit[] = [
  // ——— každý kraj má u trati svoje: jednou zpoza okna kupé, podruhé z vlastní lokomotivy ———
  C(
    't_sever',
    'cold',
    'Za oknem běží druhá trať. Koleje visí ve vzduchu, pod nimi je jen tundra.',
    [
      V('Zeptat se, kam vedla', 'talk', 100, { t: '„Nikam. Stavěli ji čtyři roky. U nás se o tom mlčí.“', mapa: 1, xp: 12 }),
      V('Dívat se, dokud nezmizí', 'window', 100, { t: 'Na jednom pražci někdo nechal svíčku.', nrg: 6 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['sever'], w: 1.3 }
  ),
  C(
    'k_sever',
    'cold',
    'Vedle tvé trati vede druhá, mrtvá. Stojí na ní lokomotiva a skrz ni roste bříza.',
    [
      V('Zastavit a projít ji', 'search', 100, { t: 'V budce visí jízdní řád. Rok 1953, samé noční vlaky.', loot: 'garaz', n: 2, h: 1, xp: 15 }),
      V('Zahoukat na ni', 'rozhlas', 100, { t: 'Z větví se zvedli havrani. Lokomotiva mlčela.', nrg: 6, xp: 8 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['sever'], w: 1.3 }
  ),
  C(
    't_stred',
    'hrad',
    'Z vody kousek od trati trčí zvonice. Město je pod ní.',
    [
      V('Zeptat se souseda', 'talk', 100, { t: '„Třetí ulice od věže, druhé patro,“ řekl. „Okna na jih.“', mapa: 1, xp: 12 }),
      V('Poslouchat', 'ear', 100, { t: 'Kola zpomalila. Neozvalo se nic, ale čekal celý vagon.', nrg: 8 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['stred'], w: 1.3 }
  ),
  C(
    'k_stred',
    'hrad',
    'Trať vede po hrázi. Z vody vedle trčí zvonice, město je pod ní.',
    [
      V('Zastavit u vody', 'eye', 100, { t: 'U břehu se dají spočítat střechy. Na jedné sedí rybář.', h: 1, mapa: 1, xp: 15 }),
      V('Zahoukat', 'rozhlas', 100, { t: 'Z věže se zvedlo hejno. Ozvěna přišla zespodu.', nrg: 8, xp: 8 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['stred'], w: 1.3 }
  ),
  C(
    't_povolzi',
    'lod',
    'Dlouhý most přes Volhu. Na mělčině pod ním leží parník a svítí na něm jedno okénko.',
    [
      V('Mávnout', 'hand', 100, { t: 'Okénko dvakrát zhaslo.', nrg: 8 }),
      V('Zeptat se průvodčí', 'talk', 100, { t: '„Kapitán čeká na velkou vodu. Vozíme mu chleba.“', mapa: 1, xp: 12 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['povolzi'], w: 1.3 }
  ),
  C(
    'k_povolzi',
    'lod',
    'Most přes Volhu. Na mělčině pod ním leží parník a svítí na něm jedno okénko.',
    [
      V('Zastavit a zahoukat', 'rozhlas', 100, { t: 'Odpověděla siréna. Pak někdo po laně poslal nahoru rybu.', give: 'ryba', nrg: 4, xp: 12 }),
      V('Přejet potichu', 'mute', 100, { t: 'Pod pražci bylo dlouho jen černo.', nrg: 5 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['povolzi'], w: 1.3 }
  ),
  C(
    't_ural',
    'pick',
    'V kupé se setmělo. Vedle trati stojí hora rozkrojená až ke dnu.',
    [
      V('Hledat dno', 'window', 100, { t: 'Jel po něm náklaďák, velký jako sirka. Měl rozsvíceno.', nrg: 5, xp: 12 }),
      V('Vzít si kámen od souseda', 'hand', 100, { t: '„Z domova,“ řekl. Byl ještě teplý od kapsy.', give: 'ruda' })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['ural'], w: 1.3 }
  ),
  C(
    'k_ural',
    'pick',
    'U lomu je vážní bouda. Ručička se pod tvým vlakem sama pohnula.',
    [
      V('Přečíst si lístek', 'note', 100, { t: 'Váha sedí. Jen cestujících je tam o jednoho víc.', nrg: -8, xp: 25 }),
      V('Sebrat, co leží u násypky', 'hand', 100, { t: 'Pod sněhem i pod trávou je všechno rezavé.', loot: 'naklad', n: 2, h: 1 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['ural'], w: 1.3 }
  ),
  C(
    't_zsibir',
    'fire',
    'Nad tajgou hoří pochodně vrtů. Nikdo je nezhasl.',
    [
      V('Stáhnout okno', 'window', 100, { t: 'Hučí to jako moře, které tu nikdy nebylo.', warm: 10, nrg: 4 }),
      V('Zeptat se vrtaře naproti', 'talk', 100, { t: '„Ta třetí je moje. Hoří od sedmdesátého devátého.“', mapa: 1, xp: 12 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['zsibir'], w: 1.3 }
  ),
  C(
    'k_zsibir',
    'fire',
    'Přímo u trati hoří pochodeň vrtu. Kolem ní se v teple tísní zvěř.',
    [
      V('Ohřát se s nimi', 'fire', 100, { t: 'Vlk, dva losi a ty. Nikdo se na nikoho nepodíval.', warm: 45, nrg: 12, h: 1, xp: 15 }),
      V('Projet krokem', 'train', 100, { t: 'Uhýbali, až když se jich vlak skoro dotkl.', nrg: 5, xp: 8 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['zsibir'], w: 1.3 }
  ),
  C(
    't_vsibir',
    'water',
    'Vlak jede těsně u Bajkalu. Je vidět až na dno a na něm koleje.',
    [
      V('Sledovat, kam vedou', 'eye', 100, { t: 'Držely se vedle vás tři kilometry. Pak zahnuly do hloubky.', nrg: -4, xp: 18 }),
      V('Vzít si od sousedky omula', 'hand', 100, { t: 'Uzený nad olší. Noviny kolem něj jsou z roku 1974.', food: 22 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['vsibir'], w: 1.3 }
  ),
  C(
    'k_vsibir',
    'water',
    'Trať se drží břehu Bajkalu. Na dně je vidět druhá a stojí na ní vagon.',
    [
      V('Nabrat si vodu', 'water', 100, { t: 'Studená až do kostí. Lepší nikde není.', water: 45, nrg: 6, h: 1 }),
      V(
        'Jít po kolejích do vody',
        'search',
        58,
        { t: 'Mělčina vydala bednu. Plomba na ní byla celá.', loot: 'bedna', n: 2, h: 1, xp: 20 },
        { t: 'Kameny klouzaly. Zuby cvakaly až na další zastávku.', warm: -22, h: 1, xp: 8 }
      )
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['vsibir'], w: 1.3 }
  ),
  C(
    't_jakut',
    'snow',
    'Vlak zpomalil na krok. Pod pražci taje věčný led a koleje se vlní.',
    [
      V('Počítat vlny', 'eye', 100, { t: 'Sedmnáct. U osmnácté si průvodčí sedla a zavřela oči.', nrg: -4, xp: 16 }),
      V('Podívat se pod okno', 'window', 100, { t: 'Z rozmrzlého svahu trčí kel. Nikdo kvůli němu nestaví.', nrg: 5, xp: 12 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['jakut'], w: 1.3 }
  ),
  C(
    'k_jakut',
    'snow',
    'Svah u trati se v noci utrhl. Trčí z něj kel, delší než ty.',
    [
      V('Jít se na něj podívat', 'eye', 100, { t: 'Kolem jsou škrábance. Něco ho chtělo ven dřív.', h: 1, nrg: -4, xp: 28 }),
      V('Projet krokem', 'train', 100, { t: 'Poslední vůz přejel. Dlouho za ním to ještě dosedalo.', nrg: -3, xp: 12 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['jakut'], w: 1.3 }
  ),
  C(
    't_dalny',
    'lod',
    'Tunel skončil rovnou nad mořem. V zátoce stojí ponorka.',
    [
      V('Spočítat lidi na můstku', 'eye', 100, { t: 'Čtyři. Všichni se dívali na vlak.', nrg: -3, xp: 14 }),
      V('Dojíst se sousedem kraby', 'food', 100, { t: 'Z konzervy, prsty a beze slov.', food: 20, nrg: 4 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['dalny'], w: 1.3 }
  ),
  C(
    'k_dalny',
    'lod',
    'Trať vyjela z tunelu nad moře. V zátoce stojí ponorka a blikne na tebe světlem.',
    [
      V('Bliknout zpátky', 'bulb', 100, { t: 'Odpověděla. Dlouze, pak krátce, pak zhasla i okna.', nrg: 6, xp: 25 }),
      V('Projít pláž pod tratí', 'search', 100, { t: 'Moře sem nosí všechno, co komu uteklo.', loot: 'potopeno', n: 2, h: 1 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['dalny'], w: 1.3 }
  ),
  C(
    't_jih',
    'step',
    'Ve stepi stojí kamenné baby. Všechny jsou obličejem k trati.',
    [
      V('Zeptat se naproti', 'talk', 100, { t: '„Vždycky koukaly na východ,“ řekl a přesedl si.', nrg: -4, xp: 18 }),
      V('Zavřít oči', 'sleep', 100, { t: 'Zdálo se ti o trávě, vyšší než vlak.', nrg: 11 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['jih'], w: 1.3 }
  ),
  C(
    'k_jih',
    'step',
    'U trati stojí kamenné baby. Včera byly na druhé straně.',
    [
      V('Zastavit u nich', 'eye', 100, { t: 'V klíně mají důlky. V jednom je čerstvá sůl.', give: 'sul', h: 1, xp: 15 }),
      V('Přidat páru i plyn', 'train', 100, { t: 'V posledním okně se žádná z nich nehnula. Asi.', nrg: -3, xp: 12 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['jih'], w: 1.3 }
  ),
  C(
    't_ukraj',
    'sun',
    'Nesklizené slunečnice až k obzoru. Všechny koukají na vlak.',
    [
      V('Vzít si semínka od babičky', 'hand', 100, { t: 'Louskal celý vagon. Znělo to jako déšť.', give: 'seminka', nrg: 6 }),
      V('Koukat taky', 'window', 100, { t: 'Jedna se otočila jinam. Stál u ní člověk.', mapa: 1, xp: 14 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['ukraj'], w: 1.3 }
  ),
  C(
    'k_ukraj',
    'sun',
    'Trať vede slunečnicemi vysokými jako vagon. Uvnitř pole něco cinká.',
    [
      V(
        'Jít za tím',
        'ear',
        60,
        { t: 'Kráva se zvoncem. Za ní dům, který mapa nezná.', h: 1, mapa: 1, xp: 25 },
        { t: 'Cinkalo to pořád o řádek dál. Zpátky tě dovedl až komín.', h: 2, nrg: -12 }
      ),
      V('Nasbírat semínka', 'hand', 100, { t: 'Jedna hlava a plná kapsa.', give: 'seminka', nrg: 4 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['ukraj'], w: 1.3 }
  ),
  C(
    't_pobalti',
    'les',
    'Vlak jede lesem. Mezi kmeny stojí stovky malých křížů.',
    [
      V('Zeptat se, čí jsou', 'talk', 100, { t: '„Každý od někoho jiného. Jeden je můj.“', nrg: 4, xp: 14 }),
      V('Mlčet s ostatními', 'mute', 100, { t: 'Ztichl i ten, co chrápal.', nrg: 9 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['pobalti'], w: 1.3 }
  ),
  C(
    'k_pobalti',
    'les',
    'Les kolem trati je plný křížů. Jeden je úplně nový.',
    [
      V(
        'Zapálit svíčku',
        'svicka',
        100,
        { t: 'Nebyla tu jediná. Jen nebylo vidět, kdo ty ostatní zapálil.', nrg: 14, pov: { k: 6 }, xp: 25 },
        undefined,
        { da: [['svicka', 1]] }
      ),
      V('Projet pomalu', 'train', 100, { t: 'Cinkají ve větru jako příbory u stolu.', nrg: 5 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['pobalti'], w: 1.3 }
  ),
  C(
    't_kavkaz',
    'hory',
    'Trať se šplhá smyčkou. Z okna je vidět poslední vagon tvého vlaku.',
    [
      V('Zamávat mu', 'hand', 100, { t: 'Někdo zamával zpátky. Průvodčí říká, že je zamčený.', nrg: -4, xp: 20 }),
      V('Přiťuknout si se sousedem', 'cup', 100, { t: 'Přípitek byl delší než celá smyčka.', warm: 14, nrg: 8 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['kavkaz'], w: 1.3 }
  ),
  C(
    'k_kavkaz',
    'hory',
    'Trať se šplhá smyčkou kolem kamenné věže. Dveře má až ve druhém patře.',
    [
      V('Vylézt dovnitř', 'up', 100, { t: 'Prázdné lože, studený krb a čerstvé hrozny.', give: 'hrozny', h: 1, xp: 18 }),
      V('Nabrat vodu z vodopádu', 'water', 100, { t: 'Padá rovnou na střechu vagonu.', water: 45, nrg: 4 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['kavkaz'], w: 1.3 }
  ),
  C(
    't_kazach',
    'raketa',
    'Step je prázdná až k obzoru. Pak se nad ní něco pomalu zvedlo.',
    [
      V('Vzbudit souseda', 'talk', 100, { t: '„Nikdo už nestartuje,“ řekl a otočil se ke zdi.', nrg: -3, xp: 18 }),
      V('Něco si přát', 'star', 100, { t: 'Zhaslo to dřív, než bylo přání celé.', nrg: 11 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['kazach'], w: 1.3 }
  ),
  C(
    'k_kazach',
    'raketa',
    'Vedle trati stojí ve stepi rampa. Někdo na ní nechal rozsvíceno.',
    [
      V('Dojít k ní', 'search', 100, { t: 'V bunkru svítí pult. Odpočítávání stojí na devítce.', loot: 'garaz', n: 2, h: 1, xp: 18 }),
      V('Zhasnout jim', 'bulb', 100, { t: 'Cvaklo to a step byla zase jen step.', nrg: 9, h: 1 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['kazach'], w: 1.3 }
  ),
  C(
    't_asie',
    'mesita',
    'Vítr odkryl u trati zeď s modrou mozaikou. Včera tam byla duna.',
    [
      V('Zeptat se, co tu bývalo', 'talk', 100, { t: '„Karavanseráj. Děda v něm pil čaj a už se nevrátil.“', mapa: 1, xp: 14 }),
      V('Dívat se', 'window', 100, { t: 'Modrá, jaká se dneska už nedělá.', nrg: 8 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['asie'], w: 1.3 }
  ),
  C(
    'k_asie',
    'mesita',
    'Písek odkryl u trati zeď s modrou mozaikou. V ní jsou dveře a jsou pootevřené.',
    [
      V('Jít dovnitř', 'door', 100, { t: 'Čajník a tři misky. Ve dvou byl ještě čaj.', give: 'misa', h: 1, xp: 18 }),
      V('Vyfotit si ji', 'fotak', 100, { t: 'Do večera si ji písek vzal zpátky.', poh: 'asie', xp: 12 })
    ],
    { ...KOLEJ, kdy: vlastni, kraj: ['asie'], w: 1.3 }
  ),
  // ——— v kupé ———
  C(
    't_caj',
    'tea',
    'Průvodčí nese čaj ve stříbrném držáku. Lžička cinká do taktu.',
    [
      V('Vypít ho', 'tea', 100, { t: 'Hořký. Nejlepší na světě.', warm: 25, water: 10 }),
      V('Přidat jí cukr do zásoby', 'gift', 100, { t: 'Do konce cesty měl každý sladký.', warm: 25, nrg: 15, pov: { k: 5 }, xp: 20 }, undefined, {
        da: [['cukr', 1]],
        dar: 1
      })
    ],
    { ...KOLEJ, kdy: kupe, w: 1.2, nap: -1 }
  ),
  C(
    't_sachy',
    'sachy',
    'Soused v kupé rozložil cestovní šachy. Místo dámy má knoflík.',
    [
      V(
        'Hrát o konzervu',
        'sach',
        46,
        { t: 'Mat knoflíkem. Dlouho si ho prohlížel.', give: 'tusonka', xp: 25 },
        { t: '„Knoflíky se nesmí podceňovat.“', food: -8, xp: 10 },
        { m: 'talk' }
      ),
      V('Jen se dívat', 'eye', 100, { t: 'Vyhrál sám nad sebou. Měl radost.', nrg: 10 })
    ],
    { ...KOLEJ, kdy: kupe, nap: -1 }
  ),
  C(
    't_revizor',
    'badge',
    'Revizor. Uprostřed zimy, uprostřed ničeho, revizor.',
    [
      V('Ukázat jízdenku', 'note', 100, { t: 'Procvakl ji. Slavnostně, jako vyznamenání.', nrg: 6, xp: 10 }),
      V('Zeptat se, kde vzal kleštičky', 'talk', 100, { t: 'Po tátovi. Ví taky, co kde stojí u trati.', mapa: 1, xp: 15 })
    ],
    { ...KOLEJ, kdy: k => kupe(k) && k.mraz, nap: -1 }
  ),
  C(
    't_kufr',
    'bag',
    'V síti nad hlavou jede kufr. Nikomu z vagonu nepatří.',
    [
      V(
        'Otevřít ho',
        'lock',
        62,
        { t: 'Někdo si sbalil na celý život.', loot: 'kufr', n: 3, xp: 15 },
        { t: 'Prázdný. Jen lístek: „Už ho mám.“', nrg: -6 }
      ),
      V('Dát ho průvodčí', 'hand', 100, { t: 'Majitel čekal na příští stanici. Třetí rok.', pov: { k: 8 }, xp: 25 })
    ],
    { ...KOLEJ, kdy: kupe }
  ),
  C(
    't_pisen',
    'music',
    'Zpívá celý vagon. Druhou sloku nezná nikdo, jen ty.',
    [
      V('Zazpívat ji', 'music', 100, { t: 'Naučili se ji do další stanice.', nrg: 20, xp: 20, pov: { k: 4 } }),
      V('Nechat si ji pro sebe', 'quiet', 100, { t: 'Zpívali první sloku. Pořád dokola.', nrg: 6 })
    ],
    { ...KOLEJ, kdy: kupe, nap: -1 }
  ),
  C(
    't_okno',
    'window',
    'Holčička kreslí na zamrzlé okno dům. „Chybí mu něco?“',
    [
      V('Domalovat komín', 'fire', 100, { t: 'A z něj kouř. „Teď už je tam teplo.“', warm: 8, nrg: 12, xp: 15 }),
      V('Rozsvítit mu okna', 'bulb', 100, { t: 'Prstem, jedno po druhém. Vydržela až domů.', nrg: 18, xp: 15 })
    ],
    { ...KOLEJ, kdy: k => kupe(k) && k.mraz, nap: -1 }
  ),
  C(
    't_brzda',
    'sirena',
    'Někdo zatáhl za záchrannou brzdu. Venku jen břízy.',
    [
      V(
        'Jít se podívat',
        'boots',
        64,
        { t: 'Stařík. Odjakživa tu vystupuje. Vlaky na to zapomněly.', pov: { k: 6 }, give: 'houby', xp: 20 },
        { t: 'Nikdo. Jen otevřené dveře a stopy pryč.', warm: -14, nrg: -6 }
      ),
      V('Zůstat v teple', 'warm', 100, { t: 'Za hodinu se jelo dál. O jednoho míň.', h: 1 })
    ],
    { ...KOLEJ, kdy: kupe, nap: 1 }
  ),
  C(
    't_navest',
    'kolej',
    'Vlak stojí v polích. Návěst svítí červeně už od války.',
    [
      V(
        'Jít za strojvedoucím',
        'wrench',
        64,
        { t: 'Ulomený drátek. Přepnula, než dokouřil.', xp: 20, dov: ['mec', 2] },
        { t: 'Nešlo to. Ohřál[|a] ses aspoň u kotle.', h: 1, warm: 14 },
        { m: 'oprava' }
      ),
      V('Počkat v kupé', 'wait', 100, { t: 'Za dvě hodiny přepnula sama.', h: 2, nrg: 8 })
    ],
    { ...KOLEJ, kdy: kupe }
  ),
  C(
    't_pirozky',
    'baby',
    'Vlak stojí tři minuty. Na nástupišti prodává babka pirožky.',
    [
      V('Koupit tašku z okna', 'coin', 100, { t: 'Se zelím. A s knoflíkem.', food: 40, warm: 10 }, undefined, { rub: 6 }),
      V('Jen se dívat', 'eye', 100, { t: 'Mávala šátkem i prázdným oknům.' })
    ],
    { ...KOLEJ, kdy: kupe, pro: 'jidlo' }
  ),
  C(
    't_vyhybka',
    'bulb',
    'Vlak zastavil u výhybky. Strojvedoucí na ni svítí zápalkou.',
    [
      V('Podržet mu světlo', 'bulb', 100, { t: 'Cvaklo to. Směl[|a] jsi zahoukat.', nrg: 14, warm: -6, xp: 20 }),
      V('Zůstat u okna', 'window', 100, { t: 'Zápalek měl plnou kapsu.', nrg: 4 })
    ],
    { ...KOLEJ, kdy: kupe }
  ),
  C(
    't_halda',
    'uhli',
    'Za oknem hoří halda zevnitř. V kupé je najednou teplo.',
    [
      V('Stáhnout okno', 'fire', 100, { t: 'Dýchla dovnitř jako kamna.', warm: 30, nrg: 6 }),
      V('Zeptat se průvodčí', 'talk', 100, { t: '„Dojít se k ní dá. Tudy.“ Prstem po mapě.', mapa: 1, xp: 12 })
    ],
    { ...KOLEJ, kdy: kupe, kraj: ['ukraj', 'kazach', 'sever'], pro: 'teplo' }
  ),
  C(
    't_cisla',
    'sleep',
    'Spolucestující mluví ze spaní. Samá čísla.',
    [
      V(
        'Zapsat si je',
        'note',
        58,
        { t: 'Čtyři číslice pořád dokola. Něco otevírají.', kod: 1, xp: 20 },
        { t: 'Počítal ovce. Došel k milionu.', nrg: 8 }
      ),
      V('Přikrýt ho', 'sleep', 100, { t: 'Ztichl. Ráno ti nechal na sedadle půlku chleba.', give: 'chleb', nrg: 6 })
    ],
    { ...KOLEJ, kdy: k => kupe(k) && k.noc }
  ),
  C(
    't_rozhlas',
    'radio',
    'Nástupiště bez jména. Rozhlas hlásí vlaky, které nejezdí.',
    [
      V(
        'Vystoupit a poslouchat',
        'ear',
        60,
        { t: 'Mezi vlaky četl i polohy skladů.', mapa: 1, xp: 20 },
        { t: 'Ohlásil tvůj vlak. „Odjezd včera.“', nrg: -10, warm: -8 }
      ),
      V('Zatáhnout závěs', 'window', 100, { t: 'Hlas se vzdaloval ještě dlouho.', nrg: -4 })
    ],
    { ...KOLEJ, kdy: kupe, nap: 1 }
  ),
  // ——— na vlastních kolejích ———
  C(
    'k_los',
    'meat',
    'Na kolejích stojí los. Dívá se do světla a přemýšlí.',
    [
      V('Zahoukat', 'sirena', 66, { t: 'Odešel. Důstojně.', xp: 12 }, { t: 'Lehl si.', h: 3, nrg: -6 }, { vp: 'nebo počká' }),
      V('Zhasnout a čekat', 'moon', 100, { t: 'Ve tmě ho to přestalo bavit.', h: 1, nrg: 4 }),
      V(
        'Vystřelit',
        'gun',
        58,
        { t: 'Zásoba na celý měsíc.', skl: [['maso', 9]], xp: 25 },
        { t: 'Vedle. Utekl i s parohy.', h: 1 },
        { strel: 2, m: 'gun' }
      )
    ],
    { ...KOLEJ, kdy: k => strojem(k) && k.snih }
  ),
  C(
    'k_smrk',
    'wood',
    'Přes trať leží smrk. Ještě voní.',
    [
      V('Rozřezat ho', 'hammer', 100, { t: 'Do kamen až do jara.', skl: [['drevo', 14]], h: 2, nrg: -14, xp: 15 }, undefined, {
        ma: ['sekera', 'pila']
      }),
      V(
        'Odvalit ho',
        'fist',
        56,
        { t: 'Skutálel se ze svahu i se sněhem.', nrg: -10, xp: 15 },
        { t: 'Nehnul se. Záda ano.', h: 4, hp: -8, nrg: -18 },
        { m: 'melee' }
      )
    ],
    { ...KOLEJ, kdy: vlastni }
  ),
  C(
    'k_zizen',
    'water',
    'Kotel má žízeň a vodní jeřáb u trati je samý led.',
    [
      V('Zapálit pod ním oheň', 'fire', 100, { t: 'Rozbrečel se a pustil.', h: 1, xp: 20 }, undefined, { da: [['uhli', 3]] }),
      V('Nanosit sníh v kýblech', 'cold', 100, { t: 'Sto dvacet kýblů. Kotel si říhl.', h: 4, nrg: -22, warm: -12, xp: 15 })
    ],
    { ...KOLEJ, kdy: k => parou(k) && k.mraz }
  ),
  C(
    'k_vlecka',
    'kolej',
    'Odbočka do lesa, kterou mapa nezná. Výhybka je namazaná.',
    [
      V(
        'Zajet tam',
        'train',
        60,
        { t: 'Rampa, vrata a za nimi bedny. Nikdo je nehlídal, už ne.', loot: 'naklad', n: 6, xp: 30 },
        { t: 'Zarážedlo pod sněhem. Trochu to křuplo.', h: 5, hp: -6 }
      ),
      V('Zakreslit si ji', 'note', 100, { t: 'Křížek a otazník.', mapa: 1, xp: 15 })
    ],
    { ...KOLEJ, kdy: vlastni, w: 1.2 }
  ),
  C(
    'k_hradlo',
    'zavora',
    'V domku u trati staví hradlařka návěst. Ručně, tři roky, pro nikoho.',
    [
      V('Nechat jí jídlo', 'food', 100, { t: '„Tak přece někdo jede.“ Dala ti zelenou až do města.', pov: { k: 12 }, xp: 30, nrg: 10 }, undefined, {
        jid: 2
      }),
      V('Zamávat na pozdrav', 'hand', 100, { t: 'Zasalutovala praporkem.', xp: 12, nrg: 6 })
    ],
    { ...KOLEJ, kdy: vlastni, nap: -1 }
  ),
  C(
    'k_most',
    'wrench',
    'Most přes řeku hučí na jeden šroub.',
    [
      V(
        'Dotáhnout ho',
        'wrench',
        72,
        { t: 'Přestal hučet. Trochu si i zpívá.', h: 1, xp: 25, dov: ['mec', 3] },
        { t: 'Šroub spadl. Dlouho nic a pak žbluňk.', h: 3, nrg: -12 },
        { m: 'oprava' }
      ),
      V('Přejet krokem', 'boots', 100, { t: 'Hodinu nikdo nedýchal.', h: 1 }),
      V(
        'Naplno a nedívat se dolů',
        'volant',
        58,
        { t: 'Na druhé straně se ti ještě chvíli třásly ruce.', xp: 25 },
        { t: 'Skoro. Spravovalo se do tmy.', h: 6, hp: -10 }
      )
    ],
    { ...KOLEJ, kdy: vlastni, nap: 1 }
  ),
  C(
    'k_posta',
    'note',
    'Na odstavné koleji stojí poštovní vůz. Plný. Nedoručený.',
    [
      V('Prohledat balíky', 'search', 100, { t: 'Babičky posílaly vnukům všechno.', loot: 'krabice', n: 4, xp: 15 }),
      V('Vzít dopisy s sebou', 'hand', 100, { t: 'Přečíst se dá jediná adresa. A pohled z dovolené.', posta: 1, poh: 1, pov: { k: 8 }, xp: 25 })
    ],
    { ...KOLEJ, kdy: vlastni, jednou: 1 }
  ),
  C(
    'k_tunel',
    'moon',
    'Tunel. Světlo na jeho konci je vidět. Teď zhaslo.',
    [
      V(
        'Zavolat do tmy',
        'talk',
        55,
        { t: 'Něco zavolalo zpátky. A uhnulo to.', xp: 25 },
        { t: 'Ozvěna se vrátila pětkrát. Pokaždé blíž.', nrg: -14 }
      ),
      V('Zastavit a poslouchat', 'ear', 100, { t: 'Kapky. Pak zase světlo, jako by nic.', h: 2, nrg: -4, xp: 10 }),
      V('Jet, tma je jen tma', 'train', 100, { t: 'Venku na sněhu čerstvé stopy. Vedou do tunelu.', nrg: -8, xp: 15 })
    ],
    { ...KOLEJ, kdy: vlastni, nap: 2 }
  ),
  C(
    'k_deti',
    'people',
    'U závor stojí děti a mávají. Školní autobus už nejezdí.',
    [
      V('Svézt je do školy', 'train', 100, { t: 'Řídily všechny naráz.', h: 1, pov: { k: 12 }, nrg: 15, xp: 25 }),
      V('Zamávat jim', 'hand', 100, { t: 'Za horizont ještě mávaly.', nrg: 8, xp: 8 })
    ],
    { ...KOLEJ, kdy: k => vlastni(k) && !k.noc, nap: -1 }
  ),
  C(
    'k_zavej',
    'cold',
    'Trať končí v závěji. Za ní zase začíná.',
    [
      V(
        'Prorazit ji',
        'volant',
        58,
        { t: 'Bílo, ticho, a pak slunce. Nebo aspoň lampa.', xp: 20 },
        { t: 'Uprostřed se to zaseklo.', h: 6, warm: -18, nrg: -12 }
      ),
      V('Prokopat se', 'hammer', 100, { t: 'Dvě stě lopat. Někdo je počítal.', h: 3, nrg: -16, warm: 6, xp: 12 })
    ],
    { ...KOLEJ, kdy: k => vlastni(k) && k.snih && !k.pluh }
  ),
  // s pluhem na předku se závěj projede: kvůli tomu si ho hráč pořídil
  C(
    'k_zavej_pluh',
    'snow',
    'Trať končí v závěji. Tvůj vlak má čím ji otevřít.',
    [
      V(
        'Vzít ji pluhem',
        'snow',
        90,
        { t: 'Sníh letěl přes komín. Vlak ani nezpomalil.', xp: 20 },
        { t: 'Byla hlubší, než vypadala. Hodina se zpátečkou.', h: 1, nrg: -4 }
      ),
      V('Projet krokem', 'boots', 100, { t: 'Bílé stěny po obou stranách. Šlo to.', h: 1, xp: 12 })
    ],
    { ...KOLEJ, kdy: k => vlastni(k) && k.snih && k.pluh > 0 && k.pluh < 3 }
  ),
  C(
    'k_zavej_freza',
    'snow',
    'Trať končí v závěji. Fréza vepředu se dá sama do řeči.',
    [
      V('Pustit frézu', 'snow', 100, { t: 'Bílý oblouk letí nad lesem. Za tebou zůstala čistá trať.', xp: 24, nrg: 4 }),
      V('Zastavit a chvíli koukat', 'eye', 100, { t: 'Takové ticho je jen ve sněhu. Pak ho fréza rozsekala.', h: 1, nrg: 10, xp: 24 })
    ],
    { ...KOLEJ, kdy: k => vlastni(k) && k.snih && k.pluh > 2 }
  ),
  // ——— na vodě ———
  C(
    'w_lahev',
    'flask',
    'Láhev s dopisem. Datum je zítřejší.',
    [
      V('Přečíst ho', 'note', 100, { t: '„Zahni dřív, než uvidíš skálu.“ Byla tam.', xp: 25, mapa: 1 }),
      V('Hodit ji zpátky', 'water', 100, { t: 'Plavala vedle lodi. Ráno byla pryč.', nrg: -6, xp: 8 })
    ],
    { ...VODA, jednou: 1 }
  ),
  C(
    'w_kry',
    'cold',
    'Kry se zavírají. Mezi nimi zbývá ulička na šířku lodi.',
    [
      V('Proklouznout', 'volant', 56, { t: 'Škrábla jen barva.', xp: 25 }, { t: 'Sevřely loď. Praskala do rána.', h: 9, warm: -16, nrg: -10 }),
      V('Počkat na proud', 'wait', 100, { t: 'Rozešly se samy. Neomluvily se.', h: 5 })
    ],
    { ...VODA, kdy: k => k.T < 2 && ridi(k), nap: 1 }
  ),
  C(
    'w_tulen',
    'ryby',
    'Na palubě leží tuleň. Nastoupil v noci.',
    [
      V('Dát mu rybu', 'ryby', 100, { t: 'Tleskal. Doopravdy.', nrg: 18, xp: 15 }, undefined, { da: [['ryba', 1]] }),
      V('Nechat ho spát', 'sleep', 100, { t: 'Vystoupil u majáku. Asi tam měl schůzku.', xp: 10, nrg: 6 }),
      V('Shodit ho', 'fist', 40, { t: 'Podíval se tak, že to bylo horší než rána.', nrg: -8 }, { t: 'Shodil on tebe.', warm: -30, hp: -8 })
    ],
    { ...VODA, kdy: k => k.povrch === 'more', nap: -1 }
  ),
  C(
    'w_majak',
    'bulb',
    'Maják bliká. Krátká, dlouhá, krátká. Pořád dokola.',
    [
      V(
        'Odpovědět lodním světlem',
        'bulb',
        62,
        { t: '„Kdo tam?“ „Já.“ Řekl, co slyší ze své věže.', dosah: 40, xp: 30 },
        { t: 'Zmátlo ho to. Zhasl.', nrg: -6 }
      ),
      V('Držet se od něj dál', 'volant', 100, { t: 'Proto tam přece svítí.', xp: 8 })
    ],
    { ...VODA, kdy: k => k.noc && k.povrch === 'more' && ridi(k) }
  ),
  // na řece jsou břehy: maják ani tuleň tu nemají co dělat
  C(
    'w_vydra',
    'ryby',
    'Na lanech se suší vydra. Tváří se jako lodník.',
    [
      V('Dát jí rybu', 'ryby', 100, { t: 'Půlku ti vrátila. Hlavu.', nrg: 16, xp: 15 }, undefined, { da: [['ryba', 1]] }),
      V('Nechat ji schnout', 'sun', 100, { t: 'U ostrova skočila zpátky. Měla namířeno.', xp: 10, nrg: 6 })
    ],
    { ...VODA, kdy: k => k.povrch === 'reka' && !k.mraz, nap: -1 }
  ),
  C(
    'w_vor',
    'lod',
    'Po řece pluje vor. Je na něm stůl, lampa a nikdo.',
    [
      V(
        'Zachytit ho hákem',
        'rope',
        60,
        { t: 'Pod stolem stály bedny. Večeře byla ještě teplá.', loot: 'bedna', n: 4, food: 12, xp: 20 },
        { t: 'Hák sklouzl a ty s ním.', warm: -26, hp: -6 }
      ),
      V('Nechat ho plout', 'hand', 100, { t: 'Lampa svítila až za zákrut.', nrg: 8, xp: 10 })
    ],
    { ...VODA, kdy: k => k.povrch === 'reka' && ridi(k) }
  ),
  C(
    'w_lucerna',
    'lucerna',
    'Na břehu někdo mává lucernou.',
    [
      V(
        'Přirazit ke břehu',
        'volant',
        58,
        { t: 'Převozník. Dal ti chleba a ukázal, kudy dál.', give: 'chleb', mapa: 1, xp: 20 },
        { t: 'Lucerna visela na větvi. Mělčina byla opravdová.', h: 4, nrg: -8 }
      ),
      V('Zablikat zpátky', 'bulb', 100, { t: 'Lucerna se uklonila.', nrg: 8, xp: 10 })
    ],
    { ...VODA, kdy: k => k.noc && k.povrch === 'reka' && ridi(k) }
  ),
  C(
    'w_rez',
    'lod',
    'Rezavá loď jede vedle tvojí. Na můstku nikdo.',
    [
      V(
        'Přeskočit na ni',
        'boots',
        52,
        { t: 'Kafe v kajutě bylo ještě teplé. Náklad taky.', loot: 'naklad', n: 5, xp: 30 },
        { t: 'Zábradlí bylo jen rez.', warm: -28, hp: -10 }
      ),
      V('Popřát jí šťastnou plavbu', 'hand', 100, { t: 'Zahoukala.', nrg: -8, xp: 12 })
    ],
    { ...VODA, kdy: ridi, nap: 2 }
  ),
  // ——— na palubě, kde velí kapitán ———
  C(
    'w_bidla',
    'cold',
    'Kapitán zastavil stroje. Před přídí se zavírají kry.',
    [
      V(
        'Vzít si bidlo',
        'hand',
        66,
        { t: 'Povolily. Lodník ti půjčil rukavice, obě levé.', nrg: -6, xp: 20 },
        { t: 'Bidlo zůstalo v ledu. Ty naštěstí ne.', warm: -18, nrg: -8 }
      ),
      V('Zůstat u kamen', 'fire', 100, { t: 'Za dvě hodiny je rozvezl proud.', h: 2, warm: 12 })
    ],
    { ...VODA, kdy: k => k.T < 2 && !ridi(k), nap: 1 }
  ),
  C(
    'w_kormidlo',
    'volant',
    'Kapitán pouští děti ke kormidlu. Loď kreslí osmičky.',
    [
      V('Postavit se do řady', 'volant', 100, { t: 'Na tebe vyšly dvě zatáčky. A čepice.', nrg: 18, xp: 15 }),
      V('Držet se zábradlí', 'hand', 100, { t: 'Nikdo nespěchal. Ani loď.', nrg: 6, xp: 8 })
    ],
    { ...VODA, kdy: k => k.T >= 2 && !k.noc && !ridi(k), nap: -1 }
  ),
  // ——— ve vzduchu ———
  C(
    'a_led',
    'cold',
    'Na křídlech roste led. Letadlo ztěžklo a zticha klesá.',
    [
      V('Umýt křídla vodkou', 'vodka', 100, { t: 'Letadlo se vzneslo. Skoro zpívalo.', xp: 20 }, undefined, { da: [['vodka', 1]] }),
      V(
        'Klesnout do tepla',
        'dolu',
        62,
        { t: 'Nad řekou odpadl. Celý naráz.', h: 1, xp: 15 },
        { t: 'Vzalo to špičky borovic. Doslova.', hp: -14, h: 3 }
      )
    ],
    { ...VZDUCH, kdy: k => k.mraz, nap: 1 }
  ),
  C(
    'a_husy',
    'plane',
    'Husy letí stejným směrem. Zadní se ohlédla.',
    [
      V('Zařadit se', 'plane', 100, { t: 'V klínu se letí samo. Dvě hodiny jsi byl[|a] husa.', nrg: 18, xp: 20 }),
      V('Předletět je', 'volant', 100, { t: 'Kejhaly. Asi sprostě.', xp: 8 })
    ],
    { ...VZDUCH, kdy: k => !k.noc, nap: -1 }
  ),
  C(
    'a_zare',
    'star',
    'Nebe se rozhořelo zeleně a kompas tančí.',
    [
      V('Letět za hvězdou', 'star', 60, { t: 'Severka drží slovo.', xp: 25, nrg: 10 }, { t: 'Nebyla to Severka.', h: 5 }, { m: 'light' }),
      V('Držet se kolejí dole', 'kolej', 100, { t: 'Koleje vedou vždycky někam.', h: 1, xp: 10 })
    ],
    { ...VZDUCH, kdy: k => k.noc && k.mraz }
  ),
  C(
    'a_padak',
    'crate',
    'V korunách visí padák. Na něm bedna, pečeť celá.',
    [
      V(
        'Přistát na mýtině',
        'dolu',
        58,
        { t: 'Čekala tu na někoho. Teď na tebe.', loot: 'zasoby', n: 5, xp: 30 },
        { t: 'Mýtina byla kratší, než vypadala.', hp: -12, h: 5 }
      ),
      V('Zapsat si místo', 'note', 100, { t: 'Křížek do lesa. Bedna počká.', mapa: 1, nalez: 'shoz', xp: 12 })
    ],
    { ...VZDUCH }
  ),
  // kam letadlo bez motoru dosedne, to záleží na podnebí: zamrzlé jezero jen v pořádném mrazu
  ticho('a_ticho', k => k.T <= -8, { t: 'Dosedlo na zamrzlé jezero. Led držel.', h: 7, warm: -16, nrg: -14 }),
  ticho('a_ticho_pisek', k => k.T > -8 && SUCHO.has(k.kraj), {
    t: 'Dosedlo na vyschlé jezero. Z motoru se ještě hodinu sypal písek.',
    h: 7,
    water: -10,
    nrg: -14
  }),
  ticho('a_ticho_pole', k => k.T > -8 && !SUCHO.has(k.kraj), { t: 'Dosedlo do pole. Vrány se zvedly a zase sedly.', h: 7, warm: -6, nrg: -14 })
];

/** Nabídka bydlení na lepším místě: proč (větší město, nebo trať) a co se stane po „ano“. Přijde jednou, a kdo nechce, tomu už to nikdo nepřipomene. */
export const NABIDKA = (proc: 'dvur' | 'trat' | 'remeslo', ano: () => void): Sit => {
  const T0: Record<typeof proc, [string, string, string]> = {
    dvur: ['key', 'Domovnice odemyká prázdný vchod. Teplo do něj jde, jen lidi chybí.', '„Klíč je váš. Topit si musíte sami.“'],
    remeslo: ['gears', 'Vrátný obchází tmavé haly s baterkou. Řemeslo tu lidé mají v rukou, jen stroje chybí.', '„Postavte je. My víme, jak na ně.“'],
    trat: ['key', 'Přednosta ukazuje na tři tmavá okna nad peronem. Klíče nosí v kapse už rok.', '„Co máte ve vagonech, složíme rovnou pod okny.“']
  };
  const [ikona, t, ano1] = T0[proc];
  return {
    id: 'steh_' + proc,
    kde: ['mesto'],
    ic: ikona,
    t,
    o: [V('Bydlet tady', 'home', 100, { t: ano1, fce: ano }), V('Až jindy', 'end', 100, { t: 'Klíče nechali na hřebíku u dveří.' })]
  };
};
