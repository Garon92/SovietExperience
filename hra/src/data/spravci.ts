// POZOR, PROZRAZUJE: kdo velí ve které budově, jeho domovní řád, a šéfové krajů. Zapíše je mezi soupeře v rules.ts.
import { FOES, Foe } from './rules';
import { SEFOVE } from './nepratele';
import type { Look } from '../render/actors';
/** jméno, podle koho je udělaný, násobek zdraví, dvojice pravidel boje (jedno se vylosuje), čím se liší vzhled */
type Spr = [string, string, number, [string, string], Partial<Look>?];
export const SPRAVCI: Record<string, Spr> = {
  gastronom: ['Vedoucí prodejny', 'rvac', 1.5, ['fronta', 'poradek']],
  trznice: ['Šéf tržnice', 'rvac', 1.7, ['fronta', 'papir']],
  skola: ['Školník', 'najemnik', 2.3, ['ticho', 'poradek'], { body: 'plast', head: 'cepice', hand: 'klice' }],
  poliklinika: ['Vrchní sestra', 'najemnice', 2.3, ['fronta', 'zout'], { body: 'plast', col: { body: '#d8dcd6' } }],
  nemocnice: ['Primář', 'chemik', 2.6, ['ticho', 'papir'], { col: { body: '#d8dcd6' } }],
  kotelna: ['Topič', 'havir', 1.7, ['dvere', 'zhasni']],
  kino: ['Promítač', 'najemnik', 2.3, ['zhasni', 'ticho'], { body: 'plast', head: 'brigadyrka' }],
  urad: ['Vedoucí odboru', 'najemnik', 2.6, ['papir', 'fronta'], { body: 'plast', head: 'nic', fat: 0.8, col: { body: '#3a4048' } }],
  hotel: ['Noční recepční', 'najemnice', 2.6, ['pozdrav', 'dvere'], { body: 'plast', col: { body: '#6a2430' } }],
  lazne: ['Lázeňský', 'omrzlik', 2.2, ['zout', 'dvere']],
  kulturak: ['Dirigent', 'najemnik', 2.5, ['ticho', 'zpravy'], { body: 'plast', col: { body: '#1a1c22' } }],
  tovarna: ['Mistr směny', 'metac', 2.7, ['poradek', 'zpravy']],
  sklad: ['Skladník', 'rvac', 1.8, ['papir', 'poradek']],
  stodola: ['Předseda kolchozu', 'rvac', 1.5, ['pozdrav', 'dvere']],
  hangar: ['Hlavní mechanik', 'rvac', 2, ['poradek', 'zhasni']],
  letiste: ['Řídící letového provozu', 'strazny', 2.5, ['ticho', 'zpravy']],
  nadrazi: ['Výpravčí', 'strazny', 2.5, ['fronta', 'zpravy']],
  kasarna: ['Major', 'velitel', 1.6, ['poradek', 'pozdrav']],
  kostel: ['Zvoník', 'najemnik', 2.4, ['ticho', 'zhasni'], { body: 'plast', head: 'kapuce', tall: 1.1 }],
  medresa: ['Strážce knih', 'basmac', 1.8, ['zout', 'ticho']],
  metro: ['Přednosta stanice', 'metrar', 2.7, ['zpravy', 'fronta']],
  bunkr: ['Poslední služba', 'velitel', 2, ['papir', 'zpravy']],
  dul: ['Štajgr', 'havir', 2.7, ['zhasni', 'poradek']],
  lod: ['Bocman', 'paserak', 2.4, ['poradek', 'pozdrav']],
  elektrarna: ['Dispečer', 'ostraha', 2.2, ['zhasni', 'zpravy']],
  laborator: ['Vedoucí pokusu', 'laborant', 2.7, ['papir', 'zout']],
  veznice: ['Vrchní dozorce', 'ostraha', 2.4, ['ticho', 'fronta']],
  benzinka: ['Pumpař', 'rvac', 1.4, ['zhasni', 'pozdrav']]
};
/** Domovní řád silných soupeřů podle jejich id. */
export const RAD_KDO: Record<string, string[]> = {};
/** Zapíše správce i šéfy mezi soupeře. Volá se jednou při startu, až jsou hotové vzhledy. */
export function zapisSpravce(vzhled: (kraj: string) => Look) {
  for (const [k, [cs, z, m, rad, vz]] of Object.entries(SPRAVCI)) {
    const f = FOES[z];
    if (!f) continue;
    const id = 'spr_' + k;
    RAD_KDO[id] = rad;
    FOES[id] = {
      ...f,
      id,
      cs,
      look: f.look.map(l => ({ ...l, ...vz })),
      hp: Math.round(Math.max(f.hp, 44) * m),
      dmg: [Math.round(f.dmg[0] * 1.15), Math.round(f.dmg[1] * 1.2)],
      arm: f.arm + 2,
      ap: Math.max(7, f.ap),
      xp: Math.round(f.xp * 2.4 + 40),
      boss: 1,
      vel: Math.max(1.08, f.vel || 1),
      loot: [...f.loot, ['klice', 6], ['talony', 7, 18], ['lekarnicka', 2]]
    } as Foe;
  }
  for (const [k, s] of Object.entries(SEFOVE)) {
    const f = FOES[s.foe];
    if (!f) continue;
    const id = 'sef_' + k;
    RAD_KDO[id] = s.rad;
    FOES[id] = {
      ...f,
      id,
      cs: s.cs,
      look: [vzhled(k)],
      hp: Math.round(f.hp * s.k),
      dmg: [Math.round(f.dmg[0] * s.d), Math.round(f.dmg[1] * s.d)],
      arm: f.arm + 3,
      ap: Math.max(9, f.ap + 1),
      xp: Math.round(f.xp * 5 + 200),
      boss: 1,
      vel: Math.max(1.16, f.vel || 1),
      loot: [...f.loot, ['zlato', 5, 2], ['dolary', 6, 4], ['adrenalin', 4]]
    } as Foe;
  }
}
/** Pán kraje při prvním setkání: pozdrav, co řekne po dohodě, a když dohoda nebude. */
export const SLOVO: Record<string, [string, string, string]> = {
  sever: ['Světlo? Dole jsme ho neviděli čtyřicet let. Nechybí nám.', 'Jen mi nech baterku. Ze zvyku.', 'Zhasni. Tady se mluví potmě.'],
  stred: ['Kohoutek mám na čaj i na tebe. Který chceš?', 'Dobře. Budu dělat už jenom samovary.', 'Tak na tebe. Stůj rovně.'],
  povolzi: ['Volha je moje. I ta pod ledem.', 'Koupím si rybník. Ten aspoň neuteče.', 'Do vody s tebou. Nejdřív díru.'],
  ural: ['Člověk rezaví. Já jsem si vybral líp.', 'Dobře. Roztavím se až v penzi.', 'Měkký materiál. Překovat.'],
  zsibir: ['Zima? Neznám. Já hořím.', 'Tak já dohořím u moře.', 'Tobě je zima? To spravím.'],
  vsibir: ['Les tě pustil dovnitř. Ven pouštím já.', 'Půjdu za medvědy. Ti aspoň mlčí.', 'Moc šustíš. Les to nemá rád.'],
  jakut: ['Dveře! Táhne sem teplo.', 'Odejdu dál na sever. Tady už taje.', 'Zůstaň. Vydržíš čerstvý[|á] dlouho.'],
  dalny: ['Každá loď platí. A ty jsi sem taky nějak připlul[|a].', 'Ostrov bych brala. S palmou.', 'Tvoje papíry jsou falešné. Já je tiskla.'],
  jih: ['Vstupné. Výstupné. A za dýchání.', 'Prodávám závoru. I s razítkem.', 'Dlužíš i za tuhle větu.'],
  ukraj: ['Na nic nesahej. Na mě taky ne.', 'Stejně už svítím dost.', 'Zůstaň do tmy. Uvidíš, jak zářím.'],
  pobalti: ['Pst. Les poslouchá.', 'Dobře. Ale potichu.', 'Mluvíš moc.'],
  kavkaz: ['Sedni. Jez. Pak tě zabiju.', 'Host, který platí! Na tebe přípitek!', 'Nedojedl[|a] jsi. To se neodpouští.'],
  kazach: ['Odpočet začal. Deset. Devět. Nespěchej.', 'Start odložen. Natrvalo.', 'Tři. Dva.'],
  asie: ['Všechno je na prodej. I ty.', 'To je cena! Plakal bych, kdybych uměl.', 'Málo. Pod cenou. Urážíš mě.'],
  moskva: ['Příští stanice: tvůj konec. Výstup vpravo.', 'Převezmi grafikon. Zpoždění nestrpím.', 'Jízdenku! Nemáš? Tak pokutu.']
};
