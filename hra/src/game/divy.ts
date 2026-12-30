// POZOR, PROZRAZUJE: co ve kterém městě ještě svítí. Kdo za tím dojde, tomu to město zůstane v hlavě i v zápisníku.
import type { Hra } from './base';
import { S, City, dayN } from '../core/state';
import { hash } from '../core/rng';
import { CITIES } from '../data/cities';
import { misto, jeMale, kMestu } from '../data/mista';
import { divPodle, divMesta } from '../world/divy';
import { audio } from '../audio/audio';
import { zapis } from './denik';
import { veta } from './lide';
import { objednany } from './people';
import { objevU } from './cestuj';
import { domuLide } from './obyvatele';
import { vedle } from './uhlasu';

const PORADI: Record<string, number> = {};
const pocty: Record<string, number> = {};
for (const c of CITIES) PORADI[c.id] = pocty[c.kraj] = (pocty[c.kraj] ?? -1) + 1;
/** Co má v tomhle městě svítit. Jen v jeho středu: předměstí a místa mimo mají vlastní tvář. */
export function divM(id: string, n: number, svet = S?.seed ?? 0): string | undefined {
  const m = misto(id);
  if (!m || jeMale(id) || kMestu(id) !== id || id === 'moskva') return;
  return divMesta(svet, { kraj: m.kraj, tags: m.tags || [], id, n, poradi: PORADI[id] ?? 0 });
}
/** Jak se jmenuje to, co hráč ve městě našel; dokud tam nebyl, neví se. */
export function nalezeny(c: City | undefined): { cs: string; ic: string } | null {
  const D = divPodle(c?.div);
  return D ? { cs: D.cs, ic: D.ic } : null;
}
/** Co řekne ten, kdo se o světlo stará, když tě vidí poprvé. */
const REC: Record<string, string> = {
  cekarna: 'Jede v šest. Vždycky jel v šest.',
  knihovna: 'Půjč si. Jen to vrať, než nasněží.',
  televize: 'Koukám, jestli už něco dávají.',
  piano: 'Hrát neumím. Jen hlídám, aby nezmrzlo.',
  lod: 'Až přijde voda, budu {připravený|připravená}.',
  letoun: 'Všichni živí. Odešli a nechali rozsvíceno.',
  kolo: 'Točím ho každý večer. Kvůli dětem, co se vrátí.',
  kino: 'Mám jediný film. Konec ti nepovím.',
  zvon: 'Zvoním v poledne. Kdo to slyší, ten žije.',
  sklenik: 'Rajče. Teď. Chápeš to?',
  sachy: 'Tah je na tobě. Už třetí rok.',
  tramvaj: 'Linka pět. Konečná jsem já.',
  antenky: 'Ššš. Zrovna někdo mluví.',
  hodiny: 'Natahuju je ručně. Někdo musí vědět, kolik je.',
  zed: 'Hledáš někoho? Napiš ho sem.',
  bazen: 'Dovolenou mám do čtvrtka.',
  vrtulnik: 'Palivo má. Pilot ne.',
  ohne: 'Sedni si. Tady se nikdo neptá.',
  automaty: 'Bez sirupu za kopejku. Se sirupem už nebude.',
  telefony: 'Nezvedej to. Volá pořád ten samý.',
  jeviste: 'Začínáme v osm. Sedni si, kam chceš.',
  sochy: 'Nikdo je nechtěl. Tak jsem je {schoval|schovala}.',
  herna: 'Hraješ? O nic. O cigáro.',
  busy: 'Došla nafta, tak bydlíme tady.',
  velryba: 'Moře ji vrátilo. Ostatní ne.',
  vetrniky: 'Když se točí, svítí. Když ne, bojíme se.',
  kolotoc: 'Houpačka se hýbe sama. Já u toho nebyl{|a}.',
  jurta: 'Dveře nemají zámek. Nikdy neměly.',
  svatba: 'Hosté se zdrželi. Počkáme.',
  snehy: 'Ta vlevo je moje sestra.',
  kluziste: 'Zametám každé ráno. Kdyby někdo přišel.',
  kotel: 'Je to řepa. Zítra bude taky řepa.',
  pokoj: 'Dům spadl. Lampa ne.',
  archa: 'Na jaře ji spustím. Moře už si najdu.',
  skola: 'Posaď se dozadu. Píšeme diktát.',
  krmitka: 'Dokud lítají ptáci, nelítá nic horšího.',
  padak: 'Je na tom moje číslo bytu. Bojím se to otevřít.',
  strom: 'Nový rok přijde. Ten přijde vždycky.',
  zidle: 'Kdo si tam sedne, musí mluvit pravdu.',
  posta: 'Pro tebe zatím nic. Stav se zítra.',
  radio: 'Hraje samo. Já jen měním baterky.',
  studna: 'Nezamrzla ani jednou. Nevím proč.'
};
/** Každé světlo někdo hlídá. */
export function usadStrazce(G: Hra) {
  const q = G.city.div,
    c = G.c,
    id = 'div';
  if (!q || G.floor || c.met[id] || c.dead[id] || G.street.some(u => u.id === id)) return;
  const p = vedle(G, q.x, q.z + 2, 1, 7);
  if (!p) return;
  const n = objednany(id, hash(c.seed + q.k)),
    u = G.npc(n, p, G.street, 0),
    s = G.city.start || [q.x, q.z + 9];
  if (!n.known) n.line = veta(REC[q.k] || n.line, n.f);
  u.ry = u.tr = Math.atan2(s[0] - p[0], s[1] - p[1]);
}
/** Kdo si na zdi hledaných přečetl, kde se u hráče svítí, ten za pár dní dorazí. Z každé zdi jednou. */
export function denZdi(N: string[]) {
  for (const c of Object.values(S.cities)) {
    if (!c.zed || c.zed < 0 || c.zed > dayN()) continue;
    // kdo nemá kde bydlet, počká a zkusí to zase další den
    if (domuLide(1, N, `${misto(c.id)!.cs}, zeď hledaných: `)) c.zed = -1;
  }
}
/** Hráč došel ke světlu. Od něj je vidět další. */
export function hlidejDiv(G: Hra) {
  const q = G.city.div;
  if (!q || G.floor || G.mode !== 'volno' || G.c.div || Math.hypot(G.me.x - q.x, G.me.z - q.z) > 8) return;
  const D = divPodle(q.k)!;
  G.c.div = q.k;
  audio.sfx('zvon', { vol: 0.25, rate: 0.7 });
  const dal = objevU(S.city)[0];
  G.ui.ctvrt(D.cs, dal ? `V dálce svítí ještě ${dal.cs}` : 'Tady se ještě svítí');
  zapis(D.ic, `${misto(S.city)!.cs}: ${D.cs}`);
  G.xp(Math.round(15 * (1 + S.lvl * 0.2)));
  G.save();
}
