// POZOR, PROZRAZUJE: co se známým lidem přihodí, když u toho hráč není. Kdy a s jakým následkem, to řídí game/osudy.ts.
// {muž|žena} a {|a} podle člověka, [muž|žena] a {o} podle hráče, {jm} jeho jméno, {jm2} druhý, {kde} město, {co} věc.
export interface Osud {
  /** do seznamu lidí v zápisníku */ cs: string;
  ic: string;
  /** co řekne, až se potkáte */ rec: string[];
  /** ranní zpráva; bez ní se to hráč dozví až od něj */ zp?: string;
}
export const OSUD: Record<string, Osud> = {
  svetlo: {
    cs: 'Přestěhoval{|a} se za světlem',
    ic: 'bulb',
    zp: '{jm} se stěhuje za světlem: {kde}',
    rec: ['Slyšel{|a} jsem, že se tu svítí. Tak jsem {přišel|přišla}.', '{Šel|Šla} jsem za tím světlem tři dny. Stojí za to.']
  },
  hlad: {
    cs: '{Odešel|Odešla} za jídlem',
    ic: 'food',
    rec: ['Doma už nebylo ani na polévku. Tak jsem tady.', 'Zabouchl{|a} jsem a klíč nechal{|a} viset. Ať se někdo ohřeje.']
  },
  prace: { cs: 'Má zase práci', ic: 'hammer', rec: ['Vzali mě! Zase dělám, co umím.', 'Vstávám v pět. A těším se. Slyšíš to?'] },
  nemoc: {
    cs: 'Leží s horečkou',
    ic: 'plus',
    zp: '{jm} leží s horečkou, {kde}. Pomůže {co}',
    rec: ['Horečka. Už několik dní. Pomohlo by {co}.', 'Nechoď blízko. Potřebuju {co}.']
  },
  uzdrav: {
    cs: 'Dostal{|a} se z toho',
    ic: 'heart',
    zp: '{jm} už zase chodí, {kde}',
    rec: ['Už chodím! Zatím pomalu.', 'Prý jsem ze spaní mluvil{|a} o zmrzlině. Tři dny.']
  },
  umrel: { cs: 'Už {nevstal|nevstala}', ic: 'hrob', zp: '{jm}, {kde}: už {nevstal|nevstala}', rec: ['…'] },
  odkaz: { cs: 'Už {nevstal|nevstala}. Na tebe myslel{|a}', ic: 'hrob', zp: '{jm}, {kde}: už {nevstal|nevstala}. Poslal{|a} ti {co}', rec: ['…'] },
  darek: {
    cs: 'Nechal{|a} ti něco na prahu',
    ic: 'gift',
    zp: 'Na prahu ležel balíček od: {jm}. +{co}',
    rec: ['[Našel|Našla] jsi to na prahu? Já nic, já jen {šel|šla} kolem.', 'Klepat jsem nechtěl{|a}. Hodilo se?']
  },
  msta: {
    cs: 'Byl{|a} v tvém skladu',
    ic: 'hand',
    zp: 'Ve skladu chybí {co}. U dveří viděli: {jm}',
    rec: ['Chutnalo mi od tebe. Díky.', 'Tak. A jsme si kvit.']
  },
  dvojice: {
    cs: 'Žije s: {jm2}',
    ic: 'heart',
    zp: '{jm} a {jm2} už nejsou sami, {kde}',
    rec: ['Vzali jsme se. Razítko nám nakreslili na ruku.', 'Už nejsem {sám|sama}. Zvykám si na druhý hrnek.']
  },
  dite: {
    cs: 'Má miminko. Jméno má po tobě',
    ic: 'baby',
    zp: '{jm} má miminko. Jméno dostalo po tobě',
    rec: ['Máme malé. Jméno má po tobě. Snad ti to nevadí.', 'Pst, spí. Poprvé za týden.']
  },
  gang: { cs: 'Dal{|a} se k lupičům', ic: 'threat', rec: ['Nekoukej tak. Něco jíst musím.', 'Víš, co je na tom nejhorší? Že mě to živí.'] },
  odgangu: { cs: '{Odešel|Odešla} od lupičů', ic: 'flee', rec: ['Už s nimi nechodím. Kvůli tobě.', 'Tehdy v té ulici… díky, žes mě nechal{o} jít.'] },
  kram: {
    cs: 'Otevřel{|a} si stánek',
    ic: 'scales',
    zp: '{jm} si otevřel{|a} stánek, {kde}',
    rec: ['Mám vlastní stůl a dvě bedny. Tak kupuj!', '{Obchodník|Obchodnice}. Kdo by to do mě řekl.']
  },
  dopis: { cs: 'Napsal{|a} ti', ic: 'dopis', rec: ['Došlo ti to psaní? Škrtal{|a} jsem ho třikrát.', 'Psal{|a} jsem ti. A ty jdeš osobně!'] },
  hleda: {
    cs: 'Ptal{|a} se po tobě',
    ic: 'ear',
    rec: ['Ptal{|a} jsem se po tobě. Říkali, že tam venku nikdo nepřežije.', 'Počítal{|a} jsem dny, co tě tu nebylo.']
  }
};
/** Co píše z jiného města: podle toho, jak to tam vypadá. */
export const PSANI: Record<'svit' | 'tma' | 'zle' | 'rok0' | 'rok1' | 'rok2' | 'rok3', string[]> = {
  svit: ['Svítí se tu do půlnoci. Přijeď se podívat.', 'Někdo tu hraje na harmoniku. Ve světle. Přijeď.'],
  tma: ['Je tu tma jako v pytli. Ale ty hvězdy bys měl{o} vidět.', 'Tma. Sedím u svíčky a píšu ti, ať mám co dělat.'],
  zle: ['Je tu zle. Kdyby tě cesta vedla kolem, nezastavuj se. Nebo právě že jo.', 'Píšu, dokud mám čím. Něco se tu pokazilo.'],
  rok0: ['Zamrzla i řeka. Dá se po ní dojít až ke mně.', 'Topím knihami. Tu tvoji oblíbenou nechám na konec.'],
  rok1: ['Pod sněhem se našla lavička. Seděl{|a} jsem na ní celé odpoledne.', 'Pod oknem kvete něco žlutého. Nevím co.'],
  rok2: ['V noci je teplo a okna jsou otevřená. Je slyšet, kdo ještě žije.', 'Koupali jsme se. Představ si to.'],
  rok3: ['Suším jablka. Schoval{|a} jsem ti pytlík.', 'Listí nikdo nezametá. Je to krásné.']
};
/** Kdo hráče zahlédne na ulici. */
export const VOLA: Record<'rad' | 'nerad' | 'nese' | 'nemoc' | 'jinde', string[]> = {
  rad: ['Hej! Tady!', 'No sláva! Jsi [celý|celá]!', 'Na slovíčko!', 'Tebe rád{|a} vidím.'],
  nerad: ['Zase ty…', 'Radši přejdu.', 'Na mě nemluv.', 'Já si tě pamatuju.'],
  nese: ['Počkej! Něco pro tebe mám.', 'Stůj! Schovával{|a} jsem ti to.'],
  nemoc: ['Kchm… kchm…', 'Drž se dál. Mám horečku.'],
  jinde: ['Ty? Tady?', 'To snad ne! Ty taky?']
};
/** Známý mezi lupiči: než padne první rána. */
export const V_GANGU = {
  rad: ['Na [něj|ni]? Ani mě nehne. Končím.', 'Počkat. [Tohohle|Tuhle] znám.'],
  nerad: ['Tebe si pamatuju!', 'Na tohle jsem se těšil{|a}.'],
  jinak: ['Nic osobního.', 'Promiň. Mám hlad.']
};
