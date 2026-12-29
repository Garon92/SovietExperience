// Jeden člověk, jeden život: co po sobě v uložené hře nechaly starší verze. Volá se při načtení, na zdravé hře nic nezmění.
import { S, Crew, City, Clovek, St, add } from '../core/state';
import { domov } from './svet';
import { poMrtvem } from './ukoly';
import { uHrace } from './lide';
import { NOSI_PARTA } from './parta';
import { srovnejPary } from './vztahy';

const domy = (): City[] => Object.values(S.cities);
/** Sklad domova, ať je hráč doma, nebo jinde. */
const skladDoma = (): St[] => (S.city === domov() || !S.cities[domov()] ? S.store : (S.cities[domov()].sklad ||= []));
/** Tentýž člověk zapsaný víckrát: zůstane ten v partě, jinak ten, co je nejvýš. Co na sobě měly kopie, jde do skladu. */
function kopie() {
  const L = [...S.parta, ...domy().flatMap(c => c.crew || [])],
    K = new Map<string, Crew>();
  for (const q of L) {
    const p = K.get(q.id);
    if (!p || (!S.parta.includes(p) && q.lvl > p.lvl)) K.set(q.id, q);
  }
  if (K.size === new Set(L).size && K.size === L.length) return;
  const byl = new Set<Crew>(),
    necht = (q: Crew) => {
      const z = K.get(q.id) === q && !byl.has(q);
      if (z) byl.add(q);
      else if (K.get(q.id) !== q) for (const s of Object.values(q.eq || {})) if (s) add(skladDoma(), s as St);
      return z;
    };
  S.parta = S.parta.filter(necht);
  for (const c of domy()) c.crew = (c.crew || []).filter(necht);
}
/** Kdo žije s hráčem, ten je naživu a hra ho zná. Kartu člověka, kterou starší verze zahodila, jde sepsat z něj samého. */
function karty() {
  for (const q of [...S.parta, ...domy().flatMap(c => c.crew || [])]) {
    const c = S.lide[q.id];
    if (c) {
      delete c.mrtvy;
      delete c.nem;
    } else if (q.rysy && q.dov)
      S.lide[q.id] = {
        id: q.id,
        name: q.name,
        f: q.f,
        por: q.por,
        vek: q.vek ?? 35,
        kraj: q.kraj || 'stred',
        rysy: q.rysy,
        zn: q.zn || [],
        prani: q.prani,
        pn: q.pn,
        taj: q.taj,
        tajz: q.tajz,
        pam: [],
        vz: 20,
        fr: q.fr,
        mesto: '',
        lvl: q.lvl,
        dov: { ...q.dov }
      } as Clovek;
  }
}
/** Hotový slib někomu, na koho už hra zapomněla: děkovat nepřijde nikdo, tak se uzavře. */
function sliby() {
  const L = S.ukoly || [];
  S.ukoly = L.filter(u => !(poMrtvem(u) && (u.hot || u.k === 'domu')));
  const V = (S.vezu || []).filter(v => S.lide[v.id] && S.ukoly!.some(u => u.kdo === v.id && u.k === 'domu'));
  if (S.vezu) S.vezu = V;
  // dřív se nepsalo, kdo už sedí ve vlaku: pozná se to podle toho, že doma nepracuje, nebo že vlak jede právě tam
  if (S.vlak) for (const v of V) if (!v.kde && !v.jede && (uHrace(v.id)?.vyp === 'cesta' || S.vlak.j?.kam === v.kam)) v.jede = 1;
  // na cestě je jen ten, koho hráč opravdu veze
  for (const c of Object.values(S.cities)) for (const q of c.crew || []) if (q.vyp === 'cesta' && !V.some(v => v.jede && v.id === q.id)) delete q.vyp;
}
/** Výstroj, na kterou parťák nedosáhne: po předání štafety mu zůstala na těle a nešla sundat. */
function vystroj() {
  const sundej = (q: Crew, L: St[]) => {
    for (const [sl, s] of Object.entries(q.eq || {}))
      if (s && !NOSI_PARTA.includes(sl)) {
        add(L, s as St);
        delete (q.eq as Record<string, unknown>)[sl];
      }
  };
  for (const q of S.parta) sundej(q, skladDoma());
  for (const c of domy()) for (const q of c.crew || []) sundej(q, c.id === S.city ? S.store : (c.sklad ||= []));
}
export function srovnejLidi() {
  S.lide ||= {};
  kopie();
  karty();
  vystroj();
  sliby();
  srovnejPary();
}
