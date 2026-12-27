// Cesta z prvního kraje: po pánovi se otevře trať k sousedům, domov si řekne o věc odjinud a nic z toho není povinné.
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, dayN, has } from '../../src/core/state';
import { smena } from '../../src/game/obchod';
import { koupitJen } from '../../src/game/jentady';
import { POV } from '../../src/data/postava';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { MESTO } from '../../src/data/cities';
import { HLAVNI } from '../../src/data/moc';
import { KRAJOVA } from '../../src/data/krajove';
import { mocS } from '../../src/game/moc';
import { denTrati, dorovnejMapu, otevriTrat, prinesl, soused, svitiNaMape, tratVzkaz, vezu, ukolyCesty } from '../../src/game/dalsikraj';
import { cim, jeSpoj, planCesty } from '../../src/game/doprava';
import { poKolejich } from '../../src/game/koleje';
import { hl, vecerHlasu, vel, vyberHlas } from '../../src/game/hlasy';
import { kamUkol } from '../../src/ui/kam';
import { zacatekKraje } from '../../src/game/krajove';

let zle = 0;
const ok = (o: string, b: boolean, t: any = '') => {
  if (!b) zle++;
  if (!b || t) console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const misto = (id: string) =>
  ({
    ...{ id, seed: 1, danger: 1, biome: 'tajga', gen: 2, kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), base: { b: 0, sec: 0, floor: 0, flat: 1 } },
    ...{
      own: ['0/0/0/1'],
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: 1,
      trail: [],
      tips: [],
      news: []
    },
    ...{ raid: 0, met: {}, lidi: 4 }
  }) as any;
zapomen.nove = misto;
function hra(kraj: string, den: number) {
  const k = KRAJE_SVAZU.find(q => q.id === kraj)!;
  setS(null as any);
  newSave(
    {
      ...{ cls: 'hornik', name: 'Z', zena: false, tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' }, rod: kraj, str: [] },
      a: { ...(POV as any).hornik.a }
    } as any,
    5,
    k.start,
    misto(k.start)
  );
  zacatekKraje(S.cities[k.start]);
  S.t = den * 1440 + 600;
  S.rub = 4000;
  return k;
}
const ukol = (id: string) => ukolyCesty().find(q => q[1].id === id)![1];
for (const { id: kraj } of KRAJE_SVAZU) {
  hra(kraj, 9);
  // ——— domov si řekne o věc odjinud ———
  ok(`${kraj}: rodný kraj na mapě svítí od začátku`, svitiNaMape()[0] === kraj && svitiNaMape().length === 1, '');
  const s = soused()!;
  ok(`${kraj}: ví se, kam pro ni`, !!s && MESTO[s.m].kraj !== kraj);
  const brzy = !ukol('soused').mimo;
  S.t = 25 * 1440;
  ok(`${kraj}: nejpozději 24. den si o ni domov řekne`, !ukol('soused').mimo, `${brzy ? 'už 9. den' : 'až později'} · ${ukol('soused').h}`);
  // drží ji cestou, ale domů ji ještě nedonesl
  const domu = S.city,
    vec = KRAJOVA[s.kraj].vec;
  S.cities[s.m] = misto(s.m);
  S.cities[domu].sklad = S.store;
  S.store = [];
  S.city = s.m;
  S.cities[s.m].own = [];
  S.cities[s.m].base = { b: -1, sec: 0, floor: 0, flat: 0 };
  const pred = S.rub;
  // kde neberou rubly, tam hráč napřed něco prodá
  if (smena()) S.cities[s.m].ucet = 400;
  ok(
    `${kraj}: tam se dá koupit`,
    koupitJen({ ui: { hud() {} } } as any, 1, 'batoh') === 1 && has(S.inv, vec) === 1,
    smena() ? 'věc za věc' : `za ${Math.round(pred - S.rub)} ₽`
  );
  ok(`${kraj}: na cestě se ještě nepočítá`, !prinesl().length && ukol('soused').have() === 0);
  // kdo věc veze, toho úkol vede domů, ne dál
  let kam = '';
  kamUkol({ G: { c: S.cities[s.m], chybiNa: () => [] }, map: (_: string, m: string) => (kam = m) } as any, 'soused')?.f();
  ok(`${kraj}: s věcí v batohu vede úkol domů`, kam === domu && !!vezu() && /domů/.test(ukol('soused').h || ''), kam === domu ? '' : kam);
  S.city = domu;
  S.store = S.cities[domu].sklad!;
  ok(`${kraj}: doma se rozsvítí`, prinesl().join() === s.kraj && ukol('soused').have() === 1);
  ok(`${kraj}: mapa čeká v komoře jen jednou`, dorovnejMapu(S.cities[domu]) === 1 && dorovnejMapu(S.cities[domu]) === 0);
  // ——— trať po pánovi ———
  hra(kraj, 12);
  hl();
  const T0 = (S.trate || []).length;
  mocS().sef[kraj] = dayN();
  const N: string[] = [];
  denTrati(N);
  const t = S.moc!.trat![kraj],
    z = HLAVNI[kraj];
  ok(`${kraj}: trať se otevře i tomu, kdo pána porazil dřív`, !!t && N.length === 1, N[0]);
  denTrati(N);
  ok(`${kraj}: a jen jednou`, N.length === 1 && otevriTrat(kraj) === null);
  ok(`${kraj}: vede jinam`, t.k !== kraj && MESTO[t.m].kraj === t.k && (S.trate || []).length > T0);
  S.city = z;
  S.cities[z] = misto(z);
  const p = poKolejich(z, t.po);
  ok(`${kraj}: dojede se po ní`, !!p && !p.roz, `${p?.km} km${t.po === t.m ? '' : ', kus zbývá'}`);
  const v = cim(t.po).find(a => a && jeSpoj(a)),
    c = v && planCesty({ c: S.cities[z] } as any, t.po, v);
  ok(`${kraj}: jezdí tam osobní vlak`, !!c && !c.ne, c && `${c.den.toFixed(1)} dne za ${c.jizdne} ₽`);
  ok(`${kraj}: věta je krátká`, tratVzkaz(t, kraj).length <= 100, tratVzkaz(t, kraj).length > 100 ? tratVzkaz(t, kraj) : '');
  ok(`${kraj}: je z toho úkol`, !ukol('zatrat').mimo && ukol('zatrat').have() === 0);
  // příští večer se odtamtud někdo ozve
  hl().L = [];
  const h = vel(vyberHlas(1) || '');
  ok(`${kraj}: ozve se někdo odtamtud`, !!h && h.kraj === t.k && !hl().zve);
  void vecerHlasu;
}
if (zle) process.exitCode = 1;
console.log(zle ? `Chyb: ${zle}` : 'Z každého kraje vede cesta dál');
