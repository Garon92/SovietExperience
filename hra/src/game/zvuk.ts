// Zvuk světa: co má hudba, počasí a ozvěna vědět o tom, kde hráč je. Hra sem jen občas nakoukne, audio si změny prolne samo.
import { krajVystavy } from './moskva-vystava';
import type { Game } from './game';
import { audio } from '../audio/audio';
import { S, cityS, clamp, dayN, dnes, hour, obdobi, pocasi, pouzij, sviti, temp, vitr } from '../core/state';
import { R } from '../core/rng';
import { tma } from './nebe';
import { obytny } from '../world/domy';
import { KRAJ } from '../data/kraje';
import { hlidejRadio } from './radio';
import { dalky, kolem } from './sluch';

/** Domy, kde se to rozléhá. */
const HALA = new Set(
    'tovarna sklad stodola hangar nadrazi elektrarna sportak trznice kino kulturak stadion depo dilny kotelna garaze cirkus bazen'.split(' ')
  ),
  CHRAM = new Set(['kostel', 'medresa', 'mesita', 'chram', 'klaster']);
/** Co je slyšet v hale, kde se peče a taví, a co u ostatních strojů. */
const HORKE = ['steam', 'clank', 'svar'] as const,
  STROJE = ['clank', 'belt', 'pila'] as const;
export type Kde = 'venku' | 'byt' | 'chodba' | 'hala' | 'sklep' | 'kostel' | 'metro';
/** Jaký prostor hráče obklopuje. */
export function prostor(G: Game): Kde {
  const F = G.floor;
  if (!F || !G.me) return 'venku';
  const B = F.b;
  if (B.kind === 'metro') return F.f < 0 ? 'metro' : 'hala';
  if (B.kind === 'bunkr' || B.kind === 'dul') return F.f < 0 ? 'sklep' : 'hala';
  if (CHRAM.has(B.kind)) return F.f < 0 ? 'sklep' : 'kostel';
  if (F.f < 0) return 'sklep';
  if (F.o.hala && F.room(G.me.x, G.me.z)?.type === 'hala') return 'hala';
  if (HALA.has(B.kind)) return 'hala';
  const r = F.room(G.me.x, G.me.z);
  if (!r || r.type === 'schody' || r.flat < 1) return obytny(B) ? 'chodba' : r && r.cells.length > 60 ? 'hala' : 'chodba';
  return r.cells.length > 60 ? 'hala' : 'byt';
}
/** Je odsud slyšet moře nebo velká voda? */
function more(G: Game) {
  // pod ledem je ticho, slyšet je jen kanál
  const V = G.city?.led ? G.city.kanal : G.city?.voda;
  if (!V?.length || !G.me) return 0;
  let d = 999;
  for (const [x0, z0, x1, z1] of V) d = Math.min(d, Math.hypot(Math.max(x0 - G.me.x, 0, G.me.x - x1), Math.max(z0 - G.me.z, 0, G.me.z - z1)));
  return clamp(1 - d / 34, 0, 1) * (cityS().kraj === 'dalny' || cityS().kraj === 'pobalti' ? 1 : 0.7);
}
/** Kolik města svítí: hotové město naplno, jinak podle vlastních oken. */
export const svitMesta = (G: Game) => (sviti() ? 1 : clamp(((G as any).windows?.() ?? 0) / 60, 0, 0.45));

let t = 0,
  kr = '',
  mi = '';
/** Volá se každý snímek; samo si hlídá, že stačí párkrát za vteřinu. */
export function zvukSveta(G: Game, dt: number) {
  if ((t -= dt) > 0) return;
  t = 0.4;
  const c = cityS();
  if (!c) return;
  hlidejRadio(G as any);
  const k = krajVystavy(G as any) || (c.kraj && KRAJ[c.kraj] ? c.kraj : 'sever');
  if (k !== kr) audio.kraj((kr = k));
  const p = prostor(G);
  if (p !== mi) audio.prostor((mi = p));
  const w = pocasi(),
    dest = w.druh === 'dest' ? w.sila : 0;
  audio.pocasi({
    dest,
    bourka: dest > 0.68 && obdobi() !== 0 && temp() > 3 ? clamp((dest - 0.55) / 0.45, 0, 1) : 0,
    vitr: vitr(),
    more: G.floor ? 0 : more(G),
    obdobi: obdobi() as 0,
    hodina: hour()
  });
  kolem(G, p);
  dalky(G, p);
  okoli(G);
}
// ——— co se ozve samo ———
const TAJGA = new Set(['sever', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny']);
let T = 20,
  zvon = '';
/** Drobné zvuky okolí: kapky ve sklepě, vrzání v cizím domě, vlci za městem, zvon o poledni a telefon, který nemá proč zvonit. */
function okoli(G: Game) {
  if (G.mode !== 'volno' || G.scena) return;
  const c = cityS(),
    p = mi as Kde,
    doma = G.isHome(),
    noc = tma() > 0.7;
  if (p === 'venku') {
    // zvon bije, dokud ho má kdo tahat
    const h = Math.floor(hour()),
      k = dayN() + ':' + h;
    if ((h === 12 || h === 18) && zvon !== k) {
      // na samostatné zvonici někdo bydlí a v poledne zvoní, i když je ve městě tma
      // zvon se tahá za provaz: stačí, že tu někdo žije
      const tahne = h === 12 || sviti() || !!c.lidi,
        Z = tahne ? G.city.props.find(q => q.k === 'zvonice' && !q.off) : undefined,
        B = Z || (sviti() || c.lidi ? G.city.blds.find(b => b.kind === 'kostel') : undefined);
      if (B) {
        zvon = k;
        audio.sfx('zvon', { vol: clamp(0.8 - Math.hypot(B.x - G.me.x, B.z - G.me.z) / 90, 0.15, 0.7) });
      }
    }
    if (h === 6 && zvon !== k && !noc) {
      const s = G.city.props.find(q => q.k === 'kurnik');
      if (s) {
        zvon = k;
        audio.sfx('kohout', { vol: clamp(0.7 - Math.hypot(s.x - G.me.x, s.z - G.me.z) / 70, 0.12, 0.6) });
      }
    }
    if (noc && !dnes('telefon') && R.ch(0.02)) {
      const s = G.city.props.find(q => q.k === 'telefon_boudy' && Math.hypot(q.x - G.me.x, q.z - G.me.z) < 15);
      if (s) {
        pouzij('telefon');
        c.met.zvoni = S.t + 25;
        for (const i of [0, 1, 2]) setTimeout(() => !G.floor && (c.met.zvoni || 0) > S.t && audio.sfx('telefon', { vol: 0.75 }), i * 2600);
        G.ui.toast('Zvoní telefon', 'telefon');
      }
    }
  }
  // v hale, která jede, je slyšet práce
  const H = G.floor?.o.hala;
  if (H && p === 'hala' && H.h.st === 'jede' && !G.ui.cur && R.ch(0.34))
    audio.sfx(R.pick(['slevarna', 'pekarna', 'konzervarna'].includes(H.h.k) ? HORKE : STROJE), {
      vol: R.f(0.07, 0.17),
      pan: R.f(-0.7, 0.7),
      rate: R.f(0.8, 1.1)
    });
  if ((T -= 0.4) > 0) return;
  T = R.f(16, 48);
  if (p === 'venku') {
    if (noc && TAJGA.has(c.kraj || '') && R.ch(0.5)) audio.sfx('vyti', { vol: R.f(0.1, 0.26), pan: R.f(-0.8, 0.8) });
  } else if (p === 'sklep' || p === 'metro') audio.sfx('kapky', { vol: R.f(0.25, 0.5), pan: R.f(-0.7, 0.7) });
  else if (doma) {
    if (S.zver?.includes('kocka') && R.ch(0.3)) audio.sfx('kocka', { vol: 0.35 });
  } else if (R.ch(0.7)) audio.sfx(p === 'hala' && R.ch(0.4) ? 'clank' : 'skrip', { vol: R.f(0.1, 0.28), pan: R.f(-0.9, 0.9) });
}
