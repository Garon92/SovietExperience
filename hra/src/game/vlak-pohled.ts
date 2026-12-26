// Pohled na vlastní vlak zvenku: souprava letí krajinou, kamera po ní přejede od posledního vagonu k lokomotivě. Vlak zatím jede dál.
import type { Game } from './game';
import { S, clamp } from '../core/state';
import { audio } from '../audio/audio';
import { AUT } from '../data/auta';
import { upV } from '../data/tuning';
import { zahoukej } from './houkani';
import { kamera } from './vlak-obraz';
import { VAG_L } from '../data/vagony';
import { rozmeryVlaku } from '../world/vlak-celek';
import { jizda } from '../world/pohled-jizda';
import { jeviste } from '../world/jeviste';
import { DEF_AUTA } from '../world/auta3d';
import { vezeCo } from './doprava';
import { jedeVlak, vlakJa } from './souprava';

/** Jak dlouho pohled trvá, než se kamera sama vrátí dovnitř. */
const DLOUHO = 19;
let skonci: (() => void) | null = null;
/** Dívá se hráč zrovna na vlak zvenku? */
export const venku = () => !!skonci;
/** Vrátí se dovnitř: někdo klikl, vlak brzdí, nebo už bylo všechno vidět. */
export const zpatkyDovnitr = () => skonci?.();
export function zvenku(G: Game, dlouho = DLOUHO): boolean {
  const j = jedeVlak(),
    a = vlakJa();
  if (!j || !a || skonci || G.lock || G.mode !== 'volno' || G.e.reziser || G.scena) return false;
  const e = G.e,
    kryt = document.createElement('div');
  kryt.className = 'vpo';
  kryt.innerHTML = '<span>klik: zpátky dovnitř</span>';
  let svet: ReturnType<typeof jeviste> | null = null,
    hotovo = false;
  const konec = () => {
      if (hotovo) return;
      hotovo = true;
      removeEventListener('keydown', klavesa, true);
      kryt.style.pointerEvents = 'none';
      const zpet = () => {
        e.reziser = null;
        svet?.vrat();
        svet = null;
        skonci = null;
        kryt.remove();
        document.body.classList.remove('scena');
        G.look2();
      };
      if (svet) G.fade(zpet);
      else zpet();
    },
    klavesa = (ev: KeyboardEvent) => {
      ev.stopPropagation();
      ev.preventDefault();
      konec();
    };
  skonci = konec;
  kryt.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    ev.preventDefault();
    konec();
  });
  addEventListener('keydown', klavesa, true);
  document.body.append(kryt);
  document.body.classList.add('scena');
  G.fade(() => {
    if (hotovo) return;
    let J: ReturnType<typeof jizda> = null;
    try {
      J = jizda(G, {
        auto: a.t,
        up: upV(a),
        st: a.st,
        nak: clamp(vezeCo(a) / (AUT[a.t].bedny || 1), 0, 1),
        vag: a.vag,
        od: j.od,
        kam: j.kam,
        den: 0,
        s: dlouho + 3
      });
    } catch (x) {
      console.warn('pohled na vlak', x);
    }
    if (!J) return konec();
    const Z = J.z,
      [zad, pred] = rozmeryVlaku(a.t, a.vag || [], upV(a)),
      delka = zad + pred;
    svet = jeviste(G, Z);
    svet.prehod();
    let t = 0;
    e.reziser = dt => {
      if (!svet) return;
      t += dt;
      svet.drz();
      const k = clamp(t / dlouho, 0, 1),
        q = Z.tik(t, k, Math.min(dt, 0.05));
      J!.kde.k = k;
      e.nalada(Z.nalada);
      // od posledního vagonu k lokomotivě, na konci kousek před ni
      const u = clamp((t - 1.2) / (dlouho - 3.5), 0, 1),
        h = u * u * (3 - 2 * u),
        dal = 1.32 + 0.3 * Math.sin(Math.min(1, t / dlouho) * Math.PI),
        dx = pred - DEF_AUTA[a.t].w / 2 - (delka - 16) * (1 - h) - 3 + 5 * h;
      kamera.celo = h;
      q.p = [q.p[0] + dx, q.p[1] + 0.9 * dal, q.p[2] * dal];
      q.l = [q.l[0] + dx - 4 * (1 - h) + 1.5, q.l[1] + 3.1, q.l[2]];
      q.niz = 0;
      q.f = 28;
      svet.divej(q);
      if (t > dlouho) konec();
    };
  });
  zahoukej({ ...a, up: upV(a) }, 0.35);
  return true;
}
/** Nová souprava se při prvním odjezdu ukáže celá. */
export function ukazSoupravu(G: Game) {
  const a = vlakJa();
  if (!a) return;
  const k = a.t + (a.vag || []).join() + upV(a).join();
  if (a.ukaz === k) return;
  a.ukaz = k;
  setTimeout(() => jedeVlak() && S && zvenku(G, 13), 2600);
}
