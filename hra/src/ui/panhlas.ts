// Hlas pána kraje: tvář, jméno a jedna věta z rádia nebo z pouličního tlampače. Nic nezastaví, sama zmizí.
import { audio } from '../audio/audio';
import { SPD } from '../game/units';
import { panD, jmenoPana, domluvil } from '../game/pani';
import { text } from '../game/rezie';
import { el, ic } from './kit';
import { promluv } from './hlas';
import { tvarPana } from './panfoto';

export const PHCSS = `
#ph{position:absolute;left:18px;top:27%;width:min(372px,80vw);display:grid;grid-template-columns:74px 1fr;gap:13px;align-items:center;padding:11px 16px 11px 11px;border-radius:9px;background:linear-gradient(100deg,#0b0d10f2 60%,#0b0d1000);z-index:6;cursor:pointer;animation:phin .5s cubic-bezier(.2,.8,.3,1) both}
#ph .pf{width:74px;height:74px;font-size:40px}#ph b{display:flex;gap:7px;align-items:center;font:13px 'PT Mono';color:var(--pb);letter-spacing:.03em}#ph b svg{font-size:15px}#ph p{margin:3px 0 0;font:19px/1.2 'PT Sans Narrow';color:var(--t0)}
#ph.pryc{animation:phout .45s ease-in both}#ph .vl{display:flex;gap:2px;height:13px;align-items:center;margin-left:auto}#ph .vl i{width:3px;background:var(--pb);border-radius:2px;height:20%;animation:phvl .42s ease-in-out infinite alternate}
#ph .vl i:nth-child(2){animation-delay:.11s}#ph .vl i:nth-child(3){animation-delay:.23s}#ph .vl i:nth-child(4){animation-delay:.05s}#ph.dorekl .vl i{animation:none}
@keyframes phvl{to{height:100%}}@keyframes phin{from{opacity:0;transform:translateX(-46px)}}@keyframes phout{to{opacity:0;transform:translateX(-46px)}}
@media(max-width:700px){#ph{top:19%;left:8px}}
`;
let karta: HTMLElement | null = null,
  T: ReturnType<typeof setTimeout>[] = [];
function pryc() {
  T.forEach(clearTimeout);
  T = [];
  const k = karta;
  karta = null;
  if (!k) return;
  k.classList.add('pryc');
  setTimeout(() => k.remove(), 460);
}
/** Pán kraje něco řekne. `odkud` = rádio doma, nebo tlampač venku; pro hráče rozdíl jen v ikoně a zvuku. */
export function panHlas(G: { floor: unknown; ui: any }, k: string, veta: string, nalada: 'zle' | 'vesele' | 'klid' = 'klid') {
  if (!k || !veta) return;
  domluvil(k);
  if (SPD.sim) return;
  pryc();
  const D = panD(k),
    t = text(veta, {}),
    ms = 2400 + t.length * 62;
  audio.sfx(G.floor ? 'eter_klik' : 'tlampac', { vol: 0.5 });
  karta = el(
    `<div id="ph" style="--pb:${D.b}">${tvarPana(k)}<div><b>${ic(G.floor ? 'radio' : 'rozhlas')}${jmenoPana(k)}<span class="vl"><i></i><i></i><i></i><i></i></span></b><p>${t}</p></div></div>`
  );
  karta.onclick = e => {
    e.stopPropagation();
    pryc();
  };
  (G.ui.root as HTMLElement).append(karta);
  const ja = karta;
  T = [
    setTimeout(() => promluv({ id: 'pan_' + k, f: !!D.zena, vek: D.vek }, t, nalada === 'zle' ? -0.8 : nalada === 'vesele' ? 0.6 : 0, 0.6), 260),
    setTimeout(() => ja.classList.add('dorekl'), 400 + t.length * 45),
    setTimeout(() => karta === ja && pryc(), ms)
  ];
}
/** Mluví zrovna někdo? */
export const panMluvi = () => !!karta;
