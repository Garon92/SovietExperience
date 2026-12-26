// POZOR, PROZRAZUJE: setkání s pánem kraje: nejdřív slovo, pak se hráč rozhodne. Kdo to je a co říká, je v data/spravci (prozrazuje).
import type { Hra } from './base';
import { S, City, pan } from '../core/state';
import { SEFOVE } from '../data/nepratele';
import { SLOVO } from '../data/spravci';
import type { Vol } from '../data/events';
import type { Bld } from '../world/panelak';
import { cenaSefa, povestKraje, sefDohoda } from './moc';
import { cilPatro } from './obsazeni';
import { slabina } from './hlas-moc';
import { audio } from '../audio/audio';
/** Sídlí v tomhle vchodu pán kraje? Dokud nepadl nebo se nedohodl. */
export const jeSidlo = (c: City, b: Bld, sec: number) => !!c.sef && c.sef === b.id + '/' + sec && !!c.kraj && !pan(c.kraj);
const parta = (G: Hra) => G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy' && /:(d|s\d)/.test(u.id));
/** Hráč vešel na patro s pánem kraje: jeho lidé se sejdou kolem něj a čekají, až ho uvidí. */
export function sefCeka(G: Hra) {
  const F = G.floor,
    c = G.c;
  if (!F || !jeSidlo(c, F.b, F.sec) || F.f !== cilPatro(F.b, F.sec)) return;
  const L = parta(G),
    d = L.find(u => u.foe?.id === 'sef_' + c.kraj);
  if (!d) return;
  for (const u of L) {
    u.st = 'klid';
    u.rec = true;
    if (u === d) continue;
    const m = [];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) m.push([d.x + a, d.z + b] as [number, number]);
    const p = m
      .filter(([x, z]) => G.lvl.free(x, z) && !G.occu(x, z) && G.lvl.los([d.x, d.z], [x, z]) && Math.hypot(x - d.x, z - d.z) > 1.3)
      .sort((x, y) => Math.abs(Math.hypot(x[0] - d.x, x[1] - d.z) - 2) - Math.abs(Math.hypot(y[0] - d.x, y[1] - d.z) - 2))[0];
    if (p) u.at(p[0], p[1], u.y);
  }
}
/** Pán kraje uviděl hráče: jednou za návštěvu se promluví. */
export async function sefUvod(G: Hra) {
  const F = G.floor,
    c = G.c;
  if (!F || !c.kraj) return;
  const k = c.kraj,
    D = SEFOVE[k],
    W = SLOVO[k],
    oni = () => parta(G);
  if (!oni().some(u => u.foe?.id === 'sef_' + k)) return;
  // dokud se mluví, nikdo nezačne
  G.me.path = [];
  G.goalAct = null;
  G.lock = G.uvod = true;
  for (const u of oni()) {
    u.rec = false;
    u.pritel = true;
    u.st = 'klid';
    u.face(G.me.x, G.me.z);
  }
  let jak = 'odejit';
  const cena = cenaSefa(k),
    rvat = () => void (jak = 'boj'),
    doma = () => {
      jak = 'dohoda';
      sefDohoda(G, k);
    },
    o: Vol[] = [
      { cs: 'Vyzvat na souboj', ic: 'swords', p: 100, ok: { t: `„${W[2]}“`, fce: rvat } } as Vol,
      { cs: `Koupit mu penzi`, ic: 'coin', p: 100, rub: cena, ok: { t: `„${W[1]}“`, fce: doma } } as Vol,
      {
        cs: 'Přesvědčit, ať odejde',
        ic: 'talk',
        p: Math.round(6 + Math.max(0, povestKraje(k)) * 0.35 + (slabina(k) === 'dopis' ? 42 : 0)),
        m: 'talk',
        ok: { t: `„${W[1]}“`, dov: ['rec', 8], fce: doma },
        no: { t: `„${W[2]}“`, fce: rvat }
      } as Vol,
      { cs: 'Couvnout ke dveřím', ic: 'exit', p: 100, ok: { t: 'Nikdo tě nedrží. Zatím.' } } as Vol
    ];
  await new Promise(r => setTimeout(r, 450));
  audio.sfx('horn', { vol: 0.35 });
  G.ui.banner(D.cs, 'vládne tomuhle kraji');
  await new Promise(r => setTimeout(r, 1700));
  G.lock = G.uvod = false;
  if (G.floor !== F || G.mode !== 'volno') return;
  await G.ui.situace({ s: { id: 'sef', kde: ['dum'], ic: 'crown', t: `„${W[0]}“`, o } as any, k: {} }, 'dum');
  if (G.floor !== F) return;
  if (jak === 'boj') {
    for (const u of oni()) {
      u.st = 'zly';
      u.pritel = false;
      u.angry = true;
    }
    G.look2();
    setTimeout(() => G.floor === F && G.fight(true), 350);
  } else if (jak === 'dohoda') {
    for (const u of oni()) {
      c.dead[u.id] = 1;
      u.dispose();
    }
    G.units = G.units.filter(u => u.side !== 'zly' || !/:(d|s\d)/.test(u.id));
    setTimeout(() => G.capture(F.b.id, F.sec), 700);
  }
  G.save();
  void S;
}
