// POZOR, PROZRAZUJE: páni krajů v noci. Jakou mají barvu a hlas, čím na hráče chodí a co mu řeknou do rádia, když se něco stane.
import type { Tah } from './najezdy';
/** Příležitosti, při kterých se pán ozve. */
export type Kdy =
  | 'prvni' /* poprvé o hráči ví */
  | 'odrazen' /* odešel s prázdnou */
  | 'uspel' /* odnesl si, co chtěl */
  | 'plat' /* hráč zaplatil */
  | 'svetlo' /* hráč mu rozsvítil město v kraji */
  | 'mesto' /* bere si město na okraji světla */
  | 'ucta'; /* několikrát pohořel a radši by mluvil */
export interface PanD {
  /** barva, která za ním svítí */ b: string;
  /** barva látky, podle které se poznají jeho lidé */ l: string;
  zena?: 1;
  /** hlas: čím starší, tím hlubší a chraplavější */ vek: number;
  /** tahy; první je jeho podpis */ t: Tah[];
  /** jeho lidé v cizích sestavách */ s: string[];
  /** co řekne, když se něco stane; pred = večer, než přijde, podle toho, co chystá */ v: Record<Kdy, string[]> & {
    pred: Partial<Record<Tah, string>>;
  };
}
export const PANI: Record<string, PanD> = {
  sever: {
    b: '#ffb24a',
    l: '#2b2a30',
    vek: 71,
    t: ['zespoda', 'dav', 'zhasinaci', 'zvedove', 'nikdo'],
    s: ['havir'],
    v: {
      prvni: ['Slyším tě chodit. Strop je tenký.', 'Máš tam nahoře světlo. Škoda ho.'],
      pred: {
        zespoda: 'Kopeme. Už jsme skoro u tebe.',
        dav: 'Nahoře je prý teplo. Posílám ti celou kolonii.',
        zhasinaci: 'Dnes nezhasínej. Udělám to za tebe.',
        zvedove: 'Pošlu ti pár očí. Zvyklých na tmu.',
        nikdo: 'Dnes v noci neposlouchej podlahu.'
      },
      odrazen: ['Zával. To se stává. Kopeme jinudy.', 'Pár chlapů nevyfáralo. Zapsal jsem si to.'],
      uspel: ['Děkujeme za příděl.', 'Dole máme zase teplo. Od tebe.'],
      plat: ['Poctivá mzda. Týden nefáráme.'],
      svetlo: ['Zase světlo. Bolí mě z něj oči.'],
      mesto: ['Tam nahoře se dnes přestane svítit.'],
      ucta: ['Umíš držet strop. Přijď dolů, promluvíme si.']
    }
  },
  stred: {
    b: '#f2785c',
    l: '#5c2430',
    zena: 1,
    vek: 66,
    t: ['zhasinaci', 'posel', 'tisi', 'zvedove', 'vypinaci'],
    s: ['strazny', 'rvac'],
    v: {
      prvni: ['Vidím tě i bez dalekohledu, zlatíčko.', 'Hezké světýlko. Zatím.'],
      pred: {
        zhasinaci: 'Lampy ti dnes sfouknu. Na tři sta kroků.',
        posel: 'Posílám synovce s ubrouskem. Dej mu, co unese.',
        tisi: 'Moji chodí v ponožkách. Spi klidně.',
        zvedove: 'Jen se podíváme, jak bydlíš. Neuklízej.',
        vypinaci: 'Šetři proudem, nebo ho ušetřím já.'
      },
      odrazen: ['Vedle. To se mi stalo naposledy zamlada.', 'No vida, umíš mířit. Příště pošlu pořádné kluky.'],
      uspel: ['Děkuju za návštěvu, zlato. Vzali jsme jen trochu.', 'Samovar je plný. Sklad taky. Můj.'],
      plat: ['Hodné dítě. Týden nenabíjím.'],
      svetlo: ['Zase někomu svítíš do očí. Nemám to ráda.'],
      mesto: ['To město už má jít spát. Zhasnu mu.'],
      ucta: ['Rozumíš kohoutkům. Přijď na čaj.']
    }
  },
  povolzi: {
    b: '#5fb0d8',
    l: '#27405a',
    vek: 54,
    t: ['mlha', 'posel', 'nakladak', 'zvedove', 'tisi'],
    s: ['prevoznik'],
    v: {
      prvni: ['Voda si pamatuje každé světlo na břehu.', 'Tvoje okno je dobrý maják. Díky.'],
      pred: {
        mlha: 'V mlze se kotví nejlíp. Dnes bude mlha.',
        posel: 'Posílám ti lodníka s kloboukem. Nech ho plný.',
        nakladak: 'Potřebuju nový motor. U tebe jeden běží.',
        zvedove: 'Dvě bárky jen proplují. Nemávej na ně.',
        tisi: 'Voda se dostane všude. I do skladu.'
      },
      odrazen: ['Najeli jsme na mělčinu. Jednou.', 'Potopit loď umí každý. Mě ještě nikdo.'],
      uspel: ['Podpalubí plné. Šťastnou plavbu.', 'Co voda vezme, to nevrací.'],
      plat: ['Přístavné zaplaceno. Kotvíme jinde.'],
      svetlo: ['Další maják. Voda začíná být přecpaná.'],
      mesto: ['Dnes jedno město spustíme ke dnu.'],
      ucta: ['Kdo přežije tolik bouřek, tomu naliju.']
    }
  },
  ural: {
    b: '#ff7a3a',
    l: '#5a4634',
    vek: 62,
    t: ['nakladak', 'obrneni', 'vypinaci', 'zvedove', 'posel'],
    s: ['ostraha'],
    v: {
      prvni: ['Na dvoře ti stojí železo. Já ho cítím.', 'Dobré železo. Škoda, že patří tobě.'],
      pred: {
        nakladak: 'Vyber ten nejtěžší stroj. Jedeme pro něj.',
        obrneni: 'Dnes v noci přijde ocel. Pěšky.',
        vypinaci: 'Bereš proud, který chybí mojí peci.',
        zvedove: 'Posílám odhadce. Jen si poklepe.',
        posel: 'Posílám výkupčího. Váhu má vlastní.'
      },
      odrazen: ['Křehký materiál. Příště přidám uhlík.', 'Zmetková směna. Pošlu lepší.'],
      uspel: ['Už se to taví.', 'Tvůj stroj zpíval, když šel do pece.'],
      plat: ['Přijato na váhu. Pec týden vydrží.'],
      svetlo: ['Bereš mi proud z pece.'],
      mesto: ['To město vychladne jako struska.'],
      ucta: ['Tebe jen tak nepřekovám. Přijď, uvidíme.']
    }
  },
  zsibir: {
    b: '#ff5a1e',
    l: '#3a2620',
    vek: 40,
    t: ['zhari', 'nikdo', 'nakladak', 'zvedove', 'dav'],
    s: ['vrtar', 'metac'],
    v: {
      prvni: ['Tobě je tam zima. Já to cítím.', 'Máš hodně dřeva. To je dobře.'],
      pred: {
        zhari: 'Sirky mám. Ty máš všechno ostatní.',
        nikdo: 'Dnes v noci ucítíš kouř. Nehledej ho.',
        nakladak: 'Moje vrty mají žízeň. Beru si stroj.',
        zvedove: 'Dva se přijdou ohřát očima.',
        dav: 'Řekl jsem jim, že u tebe se topí.'
      },
      odrazen: ['Uhasl[|a] jsi mě. To ještě nikdo.', 'Mokré dřevo. Vrátím se, až vyschne.'],
      uspel: ['Krásně to hořelo. Viděl[|a] jsi?', 'Teď je ti teplo.'],
      plat: ['Dobře. Týden budu jen doutnat.'],
      svetlo: ['Elektrické světlo nehřeje. Podvod.'],
      mesto: ['Dnes tam zhasne všechno. A pak škrtnu.'],
      ucta: ['Nehoříš. Chci vědět proč. Přijď.']
    }
  },
  vsibir: {
    b: '#8fbf6a',
    l: '#4c3f2c',
    zena: 1,
    vek: 66,
    t: ['smecka', 'host', 'tisi', 'zvedove', 'nikdo'],
    s: ['lovec'],
    v: {
      prvni: ['Les o tobě ví. Od prvního kroku.', 'Svítíš jako paseka.'],
      pred: {
        smecka: 'Děti mají hlad. Pustila jsem je z řetězu.',
        host: 'Posílám ti otce. Je starý. Buď na něj hodn[ý|á].',
        tisi: 'Lovec jde proti větru. Nic neucítíš.',
        zvedove: 'Dnes se les přijde podívat na tebe.',
        nikdo: 'Dnes v noci nechoď za plot. Jen dnes.'
      },
      odrazen: ['Umíš se ohnat. Medvěd taky, a mám ho doma.', 'Moje děti kulhají. To si zapamatuju.'],
      uspel: ['Najedli se. Teď budou spát.', 'Les si vzal jen svůj díl.'],
      plat: ['Dobré maso. Týden budou hodní.'],
      svetlo: ['Další paseka. Ptáci nemají kde spát.'],
      mesto: ['To město dnes zaroste.'],
      ucta: ['Les si tě oblíbil. Přijď beze zbraně. Nebo s ní.']
    }
  },
  jakut: {
    b: '#a8dcff',
    l: '#5f8198',
    vek: 80,
    t: ['mraz', 'nikdo', 'smecka', 'zvedove', 'dav'],
    s: ['omrzlik'],
    v: {
      prvni: ['Dýcháš moc teple. Je to vidět.', 'Zavři. Táhne od tebe teplo.'],
      pred: {
        mraz: 'Dnes v noci přijdu sám. Nezamykej, prasklo by to.',
        nikdo: 'Poslouchej řeku. Až ztichne, stojím u dveří.',
        smecka: 'Vlci zmrzli a jdou dál. Jdou k tobě.',
        zvedove: 'Moji se přijdou podívat, kolik tepla ještě máš.',
        dav: 'Posílám ti všechny, kterým jsem vzal kamna.'
      },
      odrazen: ['Ještě hoříš. Počkám. Mám čas.', 'Teplo dojde. Vždycky dojde.'],
      uspel: ['Je u tebe konečně ticho.', 'Vidíš? Zima nebolí dlouho.'],
      plat: ['Uhlí? Dobře. Chvíli budu tát.'],
      svetlo: ['Další kapka. Taju. Nelíbí se mi to.'],
      mesto: ['To město dnes zavřu pod led.'],
      ucta: ['Už tě znám po dechu. Přijď blíž.']
    }
  },
  dalny: {
    b: '#e0566a',
    l: '#4a1c26',
    zena: 1,
    vek: 45,
    t: ['posel', 'tisi', 'unosci', 'zvedove', 'mlha'],
    s: ['paserak'],
    v: {
      prvni: ['Nové světlo na pobřeží. Komu patříš?', 'Hezké okno. Kolik stojí?'],
      pred: {
        posel: 'Posílám ti účet. Doručí ho v noci.',
        tisi: 'Neber si to osobně. Jen si to vezmeme.',
        unosci: 'Chybí mi jeden námořník. Vyberu si u tebe.',
        zvedove: 'Dva zákazníci si přijdou prohlédnout zboží.',
        mlha: 'Dnes přijede něco lodí. Uslyšíš to pozdě.'
      },
      odrazen: ['Reklamace přijata. Vyřídím ji osobně.', 'Tři chlapi na odpis. Připíšu ti je.'],
      uspel: ['Zboží v pořádku. Těšilo mě.', 'Máš dobrý vkus. Nosí se to.'],
      plat: ['S tebou je radost obchodovat.'],
      svetlo: ['Osvětlený přístav se hůř okrádá.'],
      mesto: ['To město jsem dnes prodala.'],
      ucta: ['Stojíš mě víc, než vyneseš. Přijď na skleničku.']
    }
  },
  jih: {
    b: '#ff9a3c',
    l: '#6a2320',
    vek: 49,
    t: ['posel', 'zhari', 'obrneni', 'zvedove', 'nakladak'],
    s: ['kozak'],
    v: {
      prvni: ['Svítíš v mojí stepi. To se platí.', 'Za výhled na tvoje okno si účtuju já.'],
      pred: {
        posel: 'Mýto se vybírá v noci. Ve dne je horko.',
        zhari: 'Kdo neplatí, tomu svítím na cestu já.',
        obrneni: 'Závoru nech nahoře. Jinak ji vezmeme s sebou.',
        zvedove: 'Dva jezdci ti spočítají okna. Kvůli sazbě.',
        nakladak: 'Dluh beru i v železe.'
      },
      odrazen: ['Dlužíš mi teď i za koně.', 'Prorazil[|a] jsi závoru. Hezky. Ale draze.'],
      uspel: ['Zaplaceno. Stvrzenku mám v botě.', 'Tak vidíš, že to šlo.'],
      plat: ['Projíždíš. Týden.'],
      svetlo: ['Za každou lampu desetník. Počítám.'],
      mesto: ['To město neplatilo. Zavírám.'],
      ucta: ['Kozák pozná kozáka. Přijeď, zahrajem si o to.']
    }
  },
  ukraj: {
    b: '#c8e04a',
    l: '#6a5a24',
    vek: 52,
    t: ['unosci', 'smecka', 'vypinaci', 'zvedove', 'nikdo'],
    s: ['stalker', 'ozarpes'],
    v: {
      prvni: ['Naměřil jsem u tebe život. Zvláštní.', 'Nehýbej se. Měřím.'],
      pred: {
        unosci: 'Potřebuju jednoho zdravého. Vyberte ho sami.',
        smecka: 'Psi z kotce devět dostali volno.',
        vypinaci: 'Tvůj proud mi ruší měření. Vypnu ho.',
        zvedove: 'Dnes v noci jen měříme. Nehýbej se.',
        nikdo: 'Jestli dnes něco uslyšíš, není to ode mě.'
      },
      odrazen: ['Vzorek kouše. Zajímavé.', 'Zapsal jsem si tě mezi odolné.'],
      uspel: ['Vzorek je v pořádku. Trochu pláče.', 'Děkuju za spolupráci.'],
      plat: ['Stačí. Týden nebudu měřit.'],
      svetlo: ['Moc světla. Ruší mi přístroje.'],
      mesto: ['To město dnes uzavírám. Kvůli hodnotám.'],
      ucta: ['Takový nález by neměl zůstat venku. Přijď.']
    }
  },
  pobalti: {
    b: '#a8c4a0',
    l: '#465040',
    zena: 1,
    vek: 38,
    t: ['tisi', 'zhasinaci', 'zespoda', 'zvedove', 'host'],
    s: ['partyzan'],
    v: {
      prvni: ['Neotáčej se.', 'Mluvíš ze spaní.'],
      pred: {
        tisi: 'Dnes nic neuslyšíš.',
        zhasinaci: 'Moc vidíš. To spravíme.',
        zespoda: 'Kořeny vedou i pod tvůj dům.',
        zvedove: 'Stojíme tam už od včerejška.',
        host: 'Někdo zaklepe. Buď potichu a otevři.'
      },
      odrazen: ['Šustíme. Naučíme se nešustit.', 'Dobré ucho.'],
      uspel: ['Podívej se do skladu.', 'Byli jsme tam hodinu.'],
      plat: ['Pst. Dobře.'],
      svetlo: ['Hlasité světlo.'],
      mesto: ['Dnes tam bude ticho.'],
      ucta: ['Posloucháš líp než já. Přijď. Potichu.']
    }
  },
  kavkaz: {
    b: '#e8c890',
    l: '#4a3c2c',
    vek: 84,
    t: ['host', 'unosci', 'obrneni', 'zvedove', 'posel'],
    s: ['horal'],
    v: {
      prvni: ['Kdo to svítí v mých horách? Pozdrav aspoň.', 'Soused, a nepřijde na víno.'],
      pred: {
        host: 'Dnes v noci mám cestu kolem. Prostři.',
        unosci: 'Synovcům chybí pasák. Půjčíme si ho u tebe.',
        obrneni: 'Synovci si koupili traktor. Uslyšíš ho.',
        zvedove: 'Dva synovci se půjdou podívat, jak bydlíš.',
        posel: 'Posílám bratra. Má rád zlato a slušnost.'
      },
      odrazen: ['Synovce mi bolí hlava. A mě srdce.', 'Dobře se bráníš. Škoda, že špatně zdravíš.'],
      uspel: ['Hostina byla skromná. Příště víc soli.', 'Děkujeme za pohoštění.'],
      plat: ['To je dar! Týden na tebe připíjíme.'],
      svetlo: ['Svítíš mi do vína.'],
      mesto: ['To město zapomnělo zdravit.'],
      ucta: ['Takového nepřítele si člověk váží. Pojď ke stolu.']
    }
  },
  kazach: {
    b: '#ff9c4a',
    l: '#8a4218',
    vek: 47,
    t: ['vypinaci', 'obrneni', 'zvedove', 'nikdo', 'tisi'],
    s: ['jezdec'],
    v: {
      prvni: ['Neznámý objekt svítí. Hlas se.', 'Vidím tě z rampy. I bez dalekohledu.'],
      pred: {
        vypinaci: 'Všechny zdroje vypnout. To není prosba.',
        obrneni: 'Startujeme v noci. Drž si čepici.',
        zvedove: 'Průzkum vyslán. Chovej se přirozeně.',
        nikdo: 'Odpočet běží. V noci je nula.',
        tisi: 'Dnes platí klid na pásmu. I na tvém dvoře.'
      },
      odrazen: ['Start přerušen. Opakovat.', 'Hlášení: objekt klade odpor.'],
      uspel: ['Úkol splněn. Ticho na pásmu.', 'Potvrzuji ztrátu světla.'],
      plat: ['Palivo přijato. Odklad o týden.'],
      svetlo: ['Další neznámý objekt. Zapisuji.'],
      mesto: ['To město dnes přestane vysílat.'],
      ucta: ['Udržel[|a] jsi dráhu. Hlas se na velení.']
    }
  },
  asie: {
    b: '#d08ae0',
    l: '#4a2458',
    vek: 60,
    t: ['dav', 'posel', 'tisi', 'zvedove', 'zhari'],
    s: ['basmac'],
    v: {
      prvni: ['Nová lampa na trhu! Za kolik?', 'Vítej v obchodě. Už v něm jsi.'],
      pred: {
        dav: 'Dnes v noci přijdou zákazníci. Hodně.',
        posel: 'Posílám pokladníka. Usmívej se na něj.',
        tisi: 'Dnes nakupuji bez placení.',
        zvedove: 'Dva se přijdou jen podívat. Jako na trhu.',
        zhari: 'Kdo neprodá, tomu shoří krám. Staré přísloví.'
      },
      odrazen: ['Špatný obchod. Vracím. S úrokem.', 'Au. Tohle si připočtu k ceně.'],
      uspel: ['Prodáno! Děkuji, přijďte zas. Přijdem my.', 'Pod cenou! Skoro mi tě bylo líto.'],
      plat: ['Zákazník! Týden nikoho nepošlu. Přísahám.'],
      svetlo: ['Zdražuješ mi tmu.'],
      mesto: ['To město mi někdo dluží. Beru si ho.'],
      ucta: ['Ty smlouváš líp než já. Přijď, nabídnu tě sám.']
    }
  },
  // dobrovolné město: jeho pán chodí jen na toho, kdo bydlí přímo v něm
  moskva: {
    b: '#e0503c',
    l: '#22335c',
    vek: 58,
    t: ['zespoda', 'vypinaci', 'tisi', 'zvedove', 'posel'],
    s: ['metrar', 'strazny'],
    v: {
      prvni: ['Evidujeme tě. Pod číslem.', 'Tvoje lampa není v grafikonu.'],
      pred: {
        zespoda: 'Pod tebou vede jedna trať. Dnes na ní staví.',
        vypinaci: 'Dnes v noci tě odpojíme. Podle předpisu.',
        tisi: 'Proběhne inventura. Nebuď se kvůli ní.',
        zvedove: 'Přijde kontrola. Jen opíše, co máš.',
        posel: 'Posílám písaře. Podepiš a bude klid.'
      },
      odrazen: ['Spoj nedojel. Příští pojede načas.', 'Výluka. Jen dočasná.'],
      uspel: ['Zásilka došla. Kvitance není.', 'Sepsáno, orazítkováno, odvezeno.'],
      plat: ['Úhrada přijata. Na týden.'],
      svetlo: ['Neohlášený odběr proudu. Další.'],
      mesto: ['To město vyřazuji z evidence.'],
      ucta: ['Držíš jízdní řád. Zastav se v kanceláři.']
    }
  }
};
/** Pán, o kterém tahle tabulka neví, ať je za ním aspoň světlo. */
export const PAN0: PanD = {
  b: '#c8a070',
  l: '#3a332a',
  vek: 55,
  t: ['zvedove', 'tisi', 'posel', 'nakladak', 'nikdo'],
  s: ['maroder'],
  v: {
    prvni: ['Svítíš. Vidím tě.'],
    // i tahy, které pán sám nemá: na malý domov občas přijde něco, co se tu dlouho nestalo
    pred: {
      zvedove: 'Dnes v noci přijdeme.',
      nikdo: 'Dnes nikoho neposílám. Poslouchej.',
      host: 'Dnes ti někdo zaklepe. Slušně.',
      posel: 'Dnes ti přijde účet. Měj drobné.'
    },
    odrazen: ['Dobře. Příště jinak.'],
    uspel: ['Tak vidíš.'],
    plat: ['Týden klid.'],
    svetlo: ['Další lampa. Nelíbí se mi to.'],
    mesto: ['To město dnes zhasne.'],
    ucta: ['Pojď si promluvit.']
  }
};
/** Proč jde pán tentokrát jinak: co se o hráčově obraně naučil. Řekne to každý po svém hlasem, slova jsou stejná. */
export const UCI: Record<'kulomety' | 'zdi' | 'svetla' | 'sirena', string[]> = {
  kulomety: ['Kulomety. Tak přijdeme potichu.', 'Tvoje kulomety znám. Moje lidi neuslyšíš.'],
  zdi: ['Vysoká zeď. Tu neobejdeme. Podlezeme.'],
  svetla: ['Moc lamp. Začneme od nich.'],
  sirena: ['Houkáš hezky. Tentokrát nebude proč.']
};
