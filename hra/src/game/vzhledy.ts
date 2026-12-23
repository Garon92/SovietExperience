// Vzhledy soupeřů z krajů a jejich šéfů: modely jsou v render/actors2, data o nich nevědí.
import { FOES } from '../data/rules';
import { LOOKS, Look } from '../render/actors';
import { zapisSpravce } from '../data/spravci';
const KR = [
  'havir',
  'metrar',
  'prevoznik',
  'ostraha',
  'vrtar',
  'lovec',
  'omrzlik',
  'paserak',
  'kozak',
  'stalker',
  'partyzan',
  'horal',
  'jezdec',
  'basmac',
  'medved'
];
/** Aby dva vedle sebe nevypadali jako dvojčata: jiné semínko a tvář, zbraně z původního seznamu. */
for (const k of KR) {
  const l = LOOKS[k],
    f = FOES[k];
  if (!l || !f) continue;
  const p = f.look;
  f.look = [0, 1, 2, 3].map(i => {
    const h = p[i % p.length] as Look;
    return {
      ...l,
      seed: (l.seed || 7) + i * 41,
      hand: i && h.hand ? h.hand : l.hand,
      face: i === 2 && l.face === 'vousy' ? 'oblicej' : i === 3 && l.face === 'oblicej' ? 'vousy' : l.face
    } as Look;
  });
}
export const vzhledSefa = (kraj: string): Look => ({ ...(LOOKS['sef_' + kraj] || LOOKS.velitel) });
zapisSpravce(vzhledSefa);
