// Čím se střílí: zvuk podle zbraně a kolik zmůže hlídka na dvoře se svou vlastní.
import type { Item } from '../data/items';
import { ITEMS } from '../data/items';
import { clamp } from '../core/state';

export const zvukZbrane = (d: any): 'step_snow' | 'tlumeny' | 'shotgun' | 'pistol' | 'rifle' =>
  d.id === 'kuse'
    ? 'step_snow'
    : d.tich
      ? 'tlumeny'
      : d.id === 'brokovnice' || d.id === 'obrez'
        ? 'shotgun'
        : ['pistole', 'revolver', 'raketnice'].includes(d.id) || d.wpn === 'pistol'
          ? 'pistol'
          : 'rifle';
const rana = (d: Item) => ((d.dmg?.[0] || 0) + (d.dmg?.[1] || 0)) / 2;
/** O kolik víc zmůže hlídka s vlastní zbraní než se samopalem ze stojanu: půlku dělá síla rány, půlku rychlost. Hůř než s ním na tom není nikdo. */
export const silaHlidky = (d: Item) => {
  const s = ITEMS.samopal;
  return clamp((rana(d) / rana(s) + rana(d) / (d.ap || 4) / (rana(s) / (s.ap || 4))) / 2, 1, 1.8);
};
