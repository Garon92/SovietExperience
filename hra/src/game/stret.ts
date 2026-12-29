// Střet, který příhoda ohlásila. Kdo hru zavře dřív, než na něj dojde, nebo v jeho půlce, ten ho po načtení dobojuje.
import type { Hra } from './base';
import type { Unit } from './units';
import { S } from '../core/state';

/** Střet, který se právě bojuje. Cizí rvačka, která se mezitím připlete, ho nevyřídí. */
let bezi: typeof S.stret;
/** Zapíše se dřív než následky volby: s uloženou odměnou se uloží i to, co za ni čeká. */
export function ohlasStret([kdo, n]: [string, number], u?: Unit) {
  S.stret = { kdo, n, m: S.city, ...(u ? { u: u.id } : {}) };
}
/** Okno se zavřelo a jde se na věc. */
export function zacniStret(G: Hra, u?: Unit) {
  const s = (bezi = S.stret);
  if (!s) return;
  const nic = () => {
    if (S.stret === s && G.mode !== 'boj') delete S.stret;
  };
  if (u) {
    G.naNoze(u);
    // člověk vytáhne nůž až za okamžik
    setTimeout(nic, 900);
  } else {
    G.jump(s.kdo, s.n);
    nic();
  }
}
/** Kdo z nich už padl, ten po načtení znovu nevstane. */
export function ubyloStret(zbyva: number) {
  if (bezi && S.stret === bezi) bezi.n = Math.min(bezi.n, zbyva);
}
/** Dobojováno, ať to dopadlo jakkoliv. */
export function konecStretu() {
  if (bezi && S.stret === bezi) delete S.stret;
  bezi = undefined;
}
/** Po načtení: počká, až hráč zavře okna, a začne to, co před zavřením hry nezačalo nebo neskončilo. */
export function dohrajStret(G: Hra, hlas = 'Tohle ještě neskončilo') {
  const s = S.stret,
    hra = S;
  if (!s) return;
  const pust = () => {
    if (S !== hra || S.stret !== s) return;
    if (S.city !== s.m) return void delete S.stret;
    if (G.mode === 'konec') return;
    if (G.mode !== 'volno' || G.lock || G.ui.cur || G.ui.st.on || G.ui.zar?.on) return void setTimeout(pust, 400);
    if (hlas) G.ui.toast(hlas, 'swords', -1);
    zacniStret(
      G,
      G.units.find(q => q.id === s.u && q.npc && q.st !== 'mrtvy')
    );
  };
  setTimeout(pust, 900);
}
