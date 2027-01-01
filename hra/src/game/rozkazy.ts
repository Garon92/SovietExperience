// Co mají parťáci v boji dělat. Přepne se jednou a platí v každém dalším boji, dokud to hráč nezmění; hra se na to nikdy neptá.
import { S } from '../core/state';
export type Rozkaz = 'sami' | 'umne' | 'kryj' | 'cil' | 'ticho';
export const ROZKAZY: { id: Rozkaz; cs: string; ic: string; t: string }[] = [
  { id: 'sami', cs: 'Po svém', ic: 'people', t: 'Každý si jde na toho nejbližšího.' },
  { id: 'umne', cs: 'Drž se u mě', ic: 'uMne', t: 'Neodejdou od tebe dál než na tři kroky. Kdo má pušku, střílí odtud.' },
  { id: 'kryj', cs: 'Kryj mě', ic: 'shield', t: 'Stoupnou si mezi tebe a soupeře a rány berou na sebe.' },
  { id: 'cil', cs: 'Na něj', ic: 'target', t: 'Jdou po tom, koho máš v boji v rámečku.' },
  { id: 'ticho', cs: 'Potichu', ic: 'quiet', t: 'Dokud nepadne hlasitá rána, střílejí jen tichými zbraněmi, jinak bijí zblízka. Dům tak spí dál.' }
];
export const rozkaz = (): Rozkaz => S.rozkaz || 'sami';
export const nastavRozkaz = (r: Rozkaz) => void (S.rozkaz = r);
export const dalsiRozkaz = () => nastavRozkaz(ROZKAZY[(ROZKAZY.findIndex(r => r.id === rozkaz()) + 1) % ROZKAZY.length].id);
