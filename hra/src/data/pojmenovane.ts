// POZOR, PROZRAZUJE: pojmenované věci. Každá mění jedno pravidlo; vyrobit nejdou, jen najít, vyměnit nebo ukrást. Pravidlo se ve hře ptá přes maJm('id').
import type { Item } from './items';
export interface Jmeno {
  id: string;
  /** z čeho je */ i: string;
  cs: string;
  /** co mění, nejvýš osm slov */ t: string;
  /** kraje, kde se povídá, že je */ kr: string[];
  /** stačí ji mít v batohu */ kapsa?: 1;
  /** má ji jen pán kraje, jinde se nenajde */ sef?: 1;
  f?(o: Item): void;
  /** co na ní musí platit vždycky, ať je z čehokoliv a s jakoukoliv úpravou */ g?(o: Item): void;
}
const J = (id: string, i: string, cs: string, t: string, kr: string, o: Partial<Jmeno> = {}): Jmeno => ({ id, i, cs, t, kr: kr.split(' '), ...o });
/** Od kolika stupňů Ledovka bije dvojnásob. */
export const LEDOVKA_OD = -13;
export const JMENA: Jmeno[] = [
  J('tichatana', 'puska', 'Tichá Taťána', 'výstřel nikdo neslyší', 'jakut vsibir', {
    f(o) {
      o.crit! += 6;
    },
    g(o) {
      o.noise = 1;
    }
  }),
  J('ledovka', 'sekera', 'Ledovka', `od ${LEDOVKA_OD} °C bije dvojnásob`.replace('-', '−'), 'sever jakut'),
  J('dedova', 'savle', 'Dědova šaška', 'každý padlý vrátí 4 akce', 'jih kavkaz'),
  J('posledni', 'revolver', 'Poslední slovo', 'poslední náboj vždycky sedne', 'jih ukraj'),
  J('hladove', 'pacidlo', 'Hladové páčidlo', 'otevře každé dveře napoprvé', 'ural stred', { kapsa: 1 }),
  J('argument', 'kladivo', 'Pádný argument', 'pohrůžka vždycky zabere, na domovníky často', 'ural kazach'),
  J('bilatma', 'kozich', 'Bílá tma', 'v noci venku tě nikdo neuvidí', 'jakut sever', {
    f(o) {
      o.heat! += 3;
    }
  }),
  J('jurij', 'helma', 'Jurij', 'záření skrz ni neprojde', 'stred kazach', {
    f(o) {
      o.ochr = 100;
      o.heat = 4;
    },
    g(o) {
      o.ochr = Math.max(100, o.ochr || 0);
    }
  }),
  J('domovoj', 'valenky', 'Domovojovy valenky', 'v domech tě neuslyší nikdo', 'pobalti stred', {
    f(o) {
      o.quiet = 60;
    }
  }),
  J('bezedny', 'batoh', 'Bezedný batoh', 'jídlo v něm nic neváží', 'zsibir povolzi', {
    f(o) {
      o.cap! += 8;
    }
  }),
  J('kapsar', 'rukavice', 'Kapsářovy rukavice', 'krádež vyjde o třetinu častěji', 'jih ukraj'),
  J('sirena', 'harmonika', 'Siréna', 'jednou denně uspí celé patro, venku celé město', 'dalny povolzi', { kapsa: 1 }),
  J('vecna', 'baterka', 'Věčná baterka', 'nikdy jí nedojde proud', 'zsibir ural'),
  J('sever', 'kompas', 'Severka', 'každá cesta o čtvrtinu kratší', 'sever dalny', { kapsa: 1 }),
  J('hvezda', 'medaile', 'Zlatá hvězda', 'vojáci tě nechají projít', 'stred ukraj', { kapsa: 1 }),
  J('placici', 'ikona', 'Plačící ikona', 'jednou denně tě vrátí z hrobu', 'povolzi stred', { kapsa: 1 }),
  J('dlouhanoc', 'samopal', 'Dlouhá noc', 'dávka zasáhne i sousedy', 'kavkaz asie'),
  J('domaci', 'brokovnice', 'Pan domácí', 'zásah srazí na zem', 'pobalti ukraj'),
  J('septanda', 'kuse', 'Šeptanda', 'šipky se vrací', 'pobalti vsibir'),
  J('chirurg', 'nuz', 'Chirurg', 'kritická rána tě uzdraví', 'stred dalny', {
    f(o) {
      o.crit! += 10;
    }
  }),
  J('smrtka', 'kosa', 'Smrtka', 'zasáhne všechny kolem', 'povolzi jih'),
  J('carsky', 'samovar', 'Carský samovar', 'doma nikomu neklesne nálada', 'stred povolzi', { kapsa: 1 }),
  J('hrda', 'papacha', 'Hrdá papacha', 'soupeři začínají vystrašení', 'kavkaz jih', {
    f(o) {
      o.heat! += 2;
    }
  }),
  J('kosile', 'vesta', 'Košile štěstí', 'první rána v boji mine', 'kavkaz kazach'),
  J('oko', 'svd', 'Oko', 'dálka ani kryt mu nevadí', 'jakut kavkaz'),
  J('nevadi', 'esus', 'Ešus Nevadí', 'z hrnce je vždycky o porci víc', 'kazach zsibir', { kapsa: 1 }),
  // co nosí páni krajů: po jednom kuse na celý Svaz
  J('lampa', 'petrolejka', 'Štajgrova lampa', 'posvítí na to nejlepší', 'sever', {
    sef: 1,
    f(o) {
      o.mm = [...(o.mm || []), ['rare', 22], ['light', 3]];
    }
  }),
  J('zlatyklic', 'klice', 'Zlatý klíč', 'trezory se otevřou samy', 'stred', { sef: 1, kapsa: 1 }),
  J('kotva', 'kladivo', 'Omutova kotva', 'koho zasáhne, ten neodejde', 'povolzi', { sef: 1 }),
  J('uralka', 'krumpac', 'Uralka', 'pancíř jako by nebyl', 'ural', { sef: 1 }),
  J('plamen', 'obrez', 'Plamen', 'koho trefí, ten hoří', 'zsibir', { sef: 1 }),
  J('kozichmatky', 'kozich', 'Kožich Tajga Matky', 'šelmy tě nechají projít', 'vsibir', {
    sef: 1,
    f(o) {
      o.heat! += 4;
    }
  }),
  J('srdceledu', 'sklo', 'Srdce ledu', 'mráz ti neublíží', 'jakut', { sef: 1, kapsa: 1 }),
  J('perla', 'vonavka', 'Perla přístavu', 'tržiště si nestrhnou nic', 'dalny', { sef: 1, kapsa: 1 }),
  J('atamanka', 'savle', 'Atamanka', 'první rána v boji je kritická', 'jih', { sef: 1 }),
  J('olovo', 'pancir', 'Olovo', 'kulka ubere nejvýš patnáct', 'ukraj', {
    sef: 1,
    f(o) {
      o.ochr = Math.max(o.ochr || 0, 60);
    }
  }),
  J('jantar', 'odznak', 'Jantarová brož', 'kdo tě uhodí, dostane ránu', 'pobalti', { sef: 1, kapsa: 1 }),
  J('dyka', 'nuz', 'Irakliho dýka', 'zezadu stačí jedna rána', 'kavkaz', { sef: 1 }),
  J('skafandr', 'oblek', 'Rampův skafandr', 'hlad i žízeň o polovinu pomalejší', 'kazach', {
    sef: 1,
    f(o) {
      o.ochr = 90;
      o.heat = 6;
    }
  }),
  J('turban', 'tubetejka', 'Chánův turban', 'všude ti dají lepší cenu', 'asie', {
    sef: 1,
    f(o) {
      o.mm = [...(o.mm || []), ['trade', 8], ['talk', 14]];
    }
  })
];
/** Co z toho umí i parťák, když to má v ruce nebo na sobě. Ostatní platí jen u hráče a na kartě party to stojí. */
export const JM_DRUH = new Set('plamen kotva domaci smrtka dlouhanoc atamanka ledovka dedova chirurg uralka dyka oko kosile olovo hrda'.split(' '));
export const JM: Record<string, Jmeno> = Object.fromEntries(JMENA.map(j => [j.id, j]));
