// Jména lidí podle kraje. Příjmení po dvojicích: mužský a ženský tvar.
import type { Rng } from '../core/rng';
interface Sada {
  m: string;
  z: string;
  p: string;
}
const RUS: Sada = {
    m: 'Viktor Sergej Nikolaj Ivan Alexej Boris Grigorij Pavel Oleg Igor Anatolij Vasilij Michail Dmitrij Fjodor Stěpan Timofej Valerij Gennadij Jegor Roman Kirill Arkadij Semjon Matvej Prochor',
    z: 'Anna Olga Taťána Naděžda Ljudmila Galina Nina Jelena Zinaida Věra Larisa Tamara Raisa Irina Světlana Valentina Marina Zoja Lidija Klavdija Antonina Darja Polina Glafira Ksenija',
    p: 'Sokolov Morozov Volkov Lebeděv Orlov Zajcev Belov Gusev Kiselev Makarov Nikitin Zacharov Kozlov Stěpanov Frolov Melnikov Ščerbakov Baranov Komarov Gavrilov Žukov Bykov Krylov Sorokin Panin Rybin Lukin Golubev Kalinin Maslov Sidorov Trofimov Jermakov Rogov Sučkov Avdějev Kuročkin Lapin Zimin Bobrov'
  },
  UKR: Sada = {
    m: 'Mykola Petro Ostap Taras Andrij Oleksij Ivan Bohdan Danylo Hryhorij Jurij Vasyl Roman Stepan Maksym Pavlo Semen Orest',
    z: 'Oksana Halyna Ljuba Olena Marija Natalka Hanna Sofija Kateryna Iryna Nadija Lesja Paraska Uljana Stefa Zorjana',
    p: 'Bondarenko Kovalenko Tkačenko Ševčuk Kravčuk Marčenko Lysenko Rudenko Melnyk Polišuk Savčenko Hončar Koval Tymčuk Petrenko Moroz Šostak Zinčenko Bojko Hnatjuk'
  },
  BAL: Sada = {
    m: 'Janis Andris Juris Peteris Jonas Vytas Algis Kazys Tõnu Jaan Rein Aleś Jazep Kastus Uladzimir Ion Vasile Stefan',
    z: 'Ilze Anna Dace Ruta Laima Birutė Ona Aldona Liina Tiina Maie Alesja Hanna Nasta Zosja Ileana Doina Marija',
    p: 'Bērziņš/Bērziņa Kalniņš/Kalniņa Ozols/Ozola Liepiņš/Liepiņa Kazlauskas/Kazlauskienė Petrauskas/Petrauskienė Jonaitis/Jonaitienė Tamm Saar Kask Kovalčyk Žuk/Žuk Vasilevič Karatkevič Hryškevič Rusu Ciobanu Moraru'
  },
  KAV: Sada = {
    m: 'Giorgi Nodar Zurab Vachtang Levan Tengiz Aram Hajk Gurgen Garegin Tigran Ašot Rašid Eldar Farhad Rustam Magomed Aslan',
    z: 'Natela Ketevan Tamar Manana Lali Eteri Anahit Siranuš Gajane Karine Lusine Lejla Zejnab Gjulnara Aida Patimat Madina',
    p: 'Beridze Kapanadze Lomidze Gelašvili Maisuradze Giorgadze Abašidze Sarkisjan Petrosjan Grigorjan Hakobjan Karapetjan Mamedov Alijev Gusejnov Kerimov Magomedov Dzagojev'
  },
  KAZ: Sada = {
    m: 'Nurlan Jerlan Serik Kajrat Bolat Aslan Marat Daulet Žomart Talgat Askar Sajat Jeržan Baurdžan Viktor Andrej',
    z: 'Ajgul Saule Gulnar Alija Ajman Dinara Žanar Rauchan Kamila Madina Asel Bibigul Olga Galina',
    p: 'Achmetov Iskakov Omarov Ibrajev Sadykov Kasymov Žumabajev Tulegenov Abdrachmanov Bekov Dosmagambetov Muchamedžanov Nurpeisov Volkov Šmidt/Šmidt Braun/Braun'
  },
  ASI: Sada = {
    m: 'Rustam Timur Bachodir Ulugbek Šuchrat Farchod Džamšed Murod Aziz Batyr Merdan Čary Almaz Kubat Emil Sardor Anvar',
    z: 'Zuchra Gulnora Dilbar Mochira Nargiza Zebo Nodira Lola Ogulgerek Maral Ajnura Čolpon Gulzat Farida Širin Munira',
    p: 'Karimov Rachimov Jusupov Alimov Tursunov Chodžajev Saidov Nazarov Mirzojev Ergašev Chakimov Annajev Berdyjev Džumabajev Kadyrov Usmanov'
  },
  JAK: Sada = {
    m: 'Ajal Dugujdan Erchan Nurgun Ajsen Mičil Tolman Bajbal Vasilij Semjon Prokopij Innokentij Gavril',
    z: 'Ajta Sardana Tujaara Kjunnej Sajyna Narijana Dajaana Ajyna Marfa Jevdokija Varvara',
    p: 'Ivanov Petrov Vasiljev Nikiforov Sleptsov Sivcev Černogradskij/Černogradská Jakovlev Okoněšnikov Kolesov Danilov Potapov Vinokurov'
  };
const SADY = [RUS, UKR, BAL, KAV, KAZ, ASI, JAK],
  ZENY = new Set(SADY.flatMap(s => s.z.split(' '))),
  MUZI = new Set(SADY.flatMap(s => s.m.split(' ')));
/** Patří jméno ženě? Tamar na -a nekončí a Mykola je chlap. */
export const jeZena = (jm: string) => {
  const k = jm.split(' ')[0];
  return ZENY.has(k) || (!MUZI.has(k) && /a$/.test(jm));
};
/** Kdo v kraji žije: [sada, váha]. */
const KDE: Record<string, [Sada, number][]> = {
  ukraj: [
    [UKR, 7],
    [RUS, 3]
  ],
  pobalti: [
    [BAL, 7],
    [RUS, 3]
  ],
  kavkaz: [
    [KAV, 8],
    [RUS, 2]
  ],
  jih: [
    [RUS, 6],
    [KAV, 3],
    [UKR, 1]
  ],
  kazach: [
    [KAZ, 6],
    [RUS, 4]
  ],
  asie: [
    [ASI, 8],
    [RUS, 2]
  ],
  jakut: [
    [JAK, 6],
    [RUS, 4]
  ],
  povolzi: [
    [RUS, 8],
    [ASI, 2]
  ],
  dalny: [
    [RUS, 8],
    [UKR, 2]
  ]
};
/** Příjmení na zvonek podle kraje. `u` je jedno losování 0–1, ať se zbytek domu nezmění. */
export function zvonek(kraj: string, u: number): string {
  const L = KDE[kraj] || [[RUS, 1]];
  let k = u * L.reduce((a, x) => a + x[1], 0);
  for (const [s, v] of L) {
    if (k < v) {
      const P = s.p.split(' ');
      return P[Math.floor((k / v) * P.length)].split('/')[0];
    }
    k -= v;
  }
  return RUS.p.split(' ')[0];
}
const zensky = (p: string) => (/(ov|ev|in|ěv|yn|jev)$/.test(p) ? p + 'a' : p);
export function jmeno(kraj: string, zena: boolean, r: Rng): string {
  const L = KDE[kraj] || [[RUS, 1]];
  let k = r() * L.reduce((a, x) => a + x[1], 0),
    s = L[0][0];
  for (const [x, v] of L) {
    k -= v;
    if (k <= 0) {
      s = x;
      break;
    }
  }
  const [m, z] = r.pick(s.p.split(' ')).split('/');
  return r.pick((zena ? s.z : s.m).split(' ')) + ' ' + (zena ? z || zensky(m) : m);
}
