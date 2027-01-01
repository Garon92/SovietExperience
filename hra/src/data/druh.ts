// POZOR, PROZRAZUJE: co říkají vlastní lidé, když se s nimi hráč dá do řeči.
/** Co člověka zrovna nejvíc tíží, od nejhoršího. */
export type JakMu = 'rana' | 'hlad' | 'rano' | 'odejit' | 'nesnese' | 'stesk' | 'spatne' | 'zizen' | 'dobre' | 'ujde';
/** První věta i odpověď na „Jak ti je?“. {co} = jméno toho druhého. */
export const JAK_JE: Record<JakMu, string[]> = {
  rana: ['Nerozesmívej mě. Bolí to.', 'Stehy drží. Já taky.', 'Ležet je horší než chodit.'],
  hlad: ['Máš něco k jídlu? Cokoliv.', 'Dneska jsem vařil{|a} vodu. Jen vodu.', 'V noci mi kručelo tak, že nás to mohlo prozradit.'],
  rano: [
    'Dneska dobré. Ale na ráno už tam nic není.',
    'Přepočítal{|a} jsem zásoby. Na snídani to nevyjde.',
    'Večer ještě jo. Ráno už nebude co krájet.'
  ],
  odejit: ['Musím ti něco říct. Já už tu dlouho nevydržím.', 'Mám sbaleno. Jen abys věděl{o}.', 'Proč tu vlastně ještě jsem?'],
  nesnese: ['{co} mi leze na nervy.', 'Buď já, nebo {co}.', '{co} všechno ví nejlíp. Pořád.'],
  stesk: ['Doma na mě čeká {co}. Pořád na to myslím.', 'Kdy pojedeme domů?', 'Píšu dopisy. {co} je dostane, až se vrátíme.'],
  spatne: ['Nic mi není. Jen se mi nechce mluvit.', 'Zase se mi zdálo o té noci.', 'Dneska bych radši {mlčel|mlčela}.'],
  zizen: ['Ruce se mi třesou. Víš proč.', 'Nemáš něco na zahřátí? Do sklenice.', 'Bez skleničky neusnu.'],
  dobre: [
    'Dneska ráno jsem se smál{|a}. Jen tak, nahlas.',
    'S tebou je tu skoro jako dřív.',
    'Kam půjdeš, tam jdu taky.',
    'Je mi dobře. Skoro se za to stydím.'
  ],
  ujde: ['No? Co potřebuješ?', 'Poslouchám.', 'Zatím to jde. Co ty?', 'Děje se něco?']
};
/** Co s tím, drobně pod větou. {kam} a {odkud} doplní hra podle toho, kde ten člověk jí. */
export const CO_POMUZE: Record<JakMu, string> = {
  rana: 'Pomůže ošetření a klid na lůžku.',
  hlad: 'Ráno nebude co jíst. Přidej jídlo {kam}.',
  rano: 'Ráno nebude co jíst. Přidej jídlo {kam}.',
  odejit: 'Pomůže jídlo, dárek nebo splněné přání.',
  nesnese: 'Vedle sebe jim klesá věrnost. Vezmi s sebou jen jednoho.',
  stesk: 'Pomůže, když budou zase spolu.',
  spatne: 'Pomůže posedět, dostat dárek a mít co jíst.',
  zizen: 'Vodku si vezme {sám|sama} {odkud}.',
  dobre: 'Nic nepotřebuje.',
  ujde: 'Nic nepotřebuje.'
};
/** Co si myslí o tom druhém. {co} = jméno, <muž|žena> = rod toho, o kom je řeč. */
export const NAZOR: Record<string, string[]> = {
  manzele: ['{co}? To nejlepší, co mě po té zimě potkalo.', 'Beze mě by <zapomněl|zapomněla> jíst. A já bez <něj|ní> dýchat.'],
  par: ['{co}? …Neptej se tak nahlas.', 'Usínám líp, když je poblíž.'],
  pratele: ['{co}? Za <něj|ni> dám ruku do ohně.', 'S <ním|ní> bych {šel|šla} i do tunelu.', '{co} mi jednou <nechal|nechala> poslední sirku.'],
  sympatie: ['{co} je v pořádku.', '{co}? Umí mlčet. To mám rád{|a}.', 'Můžeš se na <něj|ni> spolehnout.'],
  znami: ['{co}? Skoro <ho|ji> neznám.', 'S <ním|ní> jsem toho moc nenamluvil{|a}.', '{co} chrápe. Jinak nevím.'],
  nelibost: ['{co} si nikdy neumyje hrnek.', 'Něco mi na <něm|ní> nesedí.'],
  spor: ['S <ním|ní> bych do sklepa {nešel|nešla}.', '{co} mi dluží omluvu.', 'Radši půjdu spát, než <ho|ji> poslouchat.'],
  nepratele: ['Nenech nás spolu o samotě.', 'Radši hlad než večeře s <ním|ní>.', '{co}? O <něm|ní> nemluvím.']
};
/** Dostali dárek nebo jídlo. */
export const DAREK: Record<'jidlo' | 'dar' | 'treti' | 'dost' | 'nepije', string[]> = {
  jidlo: ['Pro mě? Rozdělíme se.', 'Opravdové jídlo. Zavřu oči a jsem doma.', 'Dneska budu spát s plným břichem.'],
  dar: ['Ty sis vzpomněl{o}.', 'Dlouho mi nikdo nic nedal.', 'Schovám si to.'],
  treti: ['Zase? Zkazíš mě.', 'Děkuju. Ale další už si nech.'],
  dost: ['Dneska už ne. Nech si taky něco.', 'Mám dost. Vážně.'],
  nepije: ['Díky, nepiju. Ale vyměním to za něco, uvidíš.']
};
/** Posezení: čaj, vodka, šachy, hudba. */
export const POSEZENI: Record<string, string[]> = {
  caj: ['Cukr není. Ale i tak.', 'Takhle u čaje to vypadá, že se nic nestalo.', 'Ještě hrnek. Venku nic neuteče.'],
  vodka: ['Na ty, co tu nejsou.', 'Hřeje to až v botách.', 'Aby bylo zítra.'],
  sachy: ['Šach. Mat. Ještě jednu?', 'Hraješ jako můj bratr. Špatně.', 'Přemýšlej. Času máme dost.'],
  hudba: ['Hraj. Ještě. Prosím.', 'Tu znám. Máma ji zpívala u nádobí.', 'Kdo tohle slyší, ten se vrátí.']
};
/** Když už nemají co dodat, slyšeli novinu, nebo je hráč bere s sebou či posílá domů. */
export const DALSI: Record<'vic' | 'novina' | 'jdu' | 'doma' | 'osetren', string[]> = {
  vic: ['Víc už toho na mě není.', 'Zbytek ti řeknu, až bude tepleji.'],
  novina: ['Ne! Vážně? A co bylo dál?', 'To musím říct ostatním.', 'Aspoň něco nového.'],
  jdu: ['Boty mám. Jdeme.', 'Konečně ven.', 'Vezmu si jen čepici.'],
  doma: ['Dobře. Postavím na čaj.', 'Budu hlídat světlo.', 'Vrať se cel{ý}.'],
  osetren: ['Máš lehkou ruku.', 'Štípe to. To je dobře?', 'Dík. Už to skoro necítím.']
};
/** Koho zrovna nejde zdržovat: voják na dvoře, hlídka za nájezdu a ten, koho táhnou pryč. */
export const NEMA_CAS: Record<'vojak' | 'najezd' | 'unos', string[]> = {
  vojak: ['Rozkaz je hlídat, ne mluvit.', 'Tady je klid. Zatím.', 'Zajděte si dovnitř.'],
  najezd: ['Teď ne! Jdou sem!', 'Potom! Kryj se!'],
  unos: ['Pomoz mi!']
};
