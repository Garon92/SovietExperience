// POZOR, PROZRAZUJE: plané poplachy. V noci vypadají jako všechno ostatní, ráno mají obyčejné vysvětlení. Díky nim strach nikdy není jistota.
import type { Pohyb } from '../world/svetylka';
import type { Sfx } from '../audio/audio';
export interface Plany {
  id: string;
  /** světla v mlze: barva, kolik, jak se hýbou */ sv?: [string, number, Pohyb];
  zvuk?: Sfx;
  /** jen když mrzne nebo naopak nemrzne */ zima?: boolean;
  /** jen s rozsvícenými lampami */ lampy?: 1;
  /** co se ráno ukáže */ rano: string;
}
export const PLANE: Plany[] = [
  { id: 'liska', sv: ['#ffe08a', 1, 'oci'], zvuk: 'vyti', rano: 'Za plotem jsou stopy lišky. A husí, jen jedním směrem' },
  { id: 'soused', sv: ['#ffe2b0', 1, 'baterky'], zvuk: 'kroky_snih', rano: 'Soused hledal v noci psa. Pes hledal souseda' },
  { id: 'plech', zvuk: 'clank', rano: 'Na střeše plandá plech. Bušil celou noc' },
  { id: 'rampouch', zima: true, zvuk: 'glass', rano: 'Pod okapem leží rampouch velký jako člověk' },
  { id: 'opilec', sv: ['#ffd0a0', 1, 'pluje'], zvuk: 'kroky_snih', rano: 'U vrat ležel klobouk a prázdná láhev' },
  { id: 'zarovka', lampy: 1, zvuk: 'pojistky', rano: 'Lampa na rohu má prasklou žárovku. Nic víc' },
  { id: 'snehulak', zima: true, sv: ['#dfeaff', 2, 'baterky'], rano: 'Děti postavily za plotem sněhuláka. Je velký přesně jako ty' },
  { id: 'jezek', zima: false, zvuk: 'search', rano: 'V listí u plotu bydlí ježek. Dupe jako chlap' },
  { id: 'listonos', sv: ['#ffd9a0', 1, 'baterky'], zvuk: 'squeak', rano: 'U vrat leží noviny. Listonoš chodí v noci, ve dne se bojí' },
  { id: 'para', sv: ['#a8c4d8', 2, 'pluje'], zvuk: 'steam', rano: 'Z kanálu stoupá pára. Ve dne už nevypadá jako nikdo' },
  { id: 'kun', zvuk: 'kroky_snih', rano: 'Ulicí v noci chodil kůň. Ráno nechal vizitku' },
  { id: 'kocky', sv: ['#cfe88a', 4, 'oci'], zvuk: 'kocka', rano: 'Na plotě seděly čtyři kočky. Jen se dívaly' },
  { id: 'lyzar', zima: true, sv: ['#ffe9c0', 1, 'baterky'], zvuk: 'step_snow', rano: 'Kolem domu vede stopa lyží. Někdo se jen vracel pozdě' },
  { id: 'rozhlas', zvuk: 'static', rano: 'Tlampač na sloupu má vlhký drát. Proto dýchal' }
];
