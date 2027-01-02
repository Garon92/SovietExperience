// POZOR, PROZRAZUJE: Moskva: smaltovaný plán metra se žárovkami, trh za pětníky a cedulka, co má hráč dole v kapse a kdo tu je.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { el, ic, im } from './kit';
import { T } from './rozhovor';
import { jmenoCasti } from '../data/mista';
import { S, add, dayN, has, it, kusy, mk, stat, zaplat, zRuky } from '../core/state';
import { hash, rng } from '../core/rng';
import { SPD } from '../game/units';
import { audio } from '../audio/audio';
import { bezSverenych, sverene, zeZasilky } from '../game/obchod';
import { BEROU_M, STANICE_M, TUNELY, VZACNE_M, ZBOZI_M } from '../data/moskva-metro';
import { CTVRTI_M } from '../data/moskva';
import { DARY_M } from '../world/moskva-dary';
import { bylM, majM, mos, stalo, uzDnes } from '../game/moskva';
import { cenaJizdy, dejPet, kamNahoru, mytoM, pet, petCs, proslyT, trasaM, znamSt } from '../game/moskva-metro';

// ═════════ cedulka v rohu ═════════
/** Stanice, pětníky a jak hráči dole říkají. */
export function mericMetro(o: { pet: number; jm: string; povest: string; k: number } | null) {
  let e = document.getElementById('mdl');
  if (!o || SPD.sim) return void e?.remove();
  if (!e) {
    e = el('<div id="mdl" class="dk"></div>');
    document.getElementById('hud')?.after(e);
  }
  e.innerHTML = `<b>${PETNIK}${o.pet}</b><span ${T(o.povest, 'Takhle ti dole říkají. Kdo pracuje, prošlape tunel nebo někomu pomůže, toho znají líp.')}><u style="width:${o.k}%"></u>${o.povest}</span>`;
}
/** Mosazný pětník: pětka v kroužku, žádný znak. */
const PETNIK =
  '<svg class="pt" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#c99a3e"/><circle cx="20" cy="20" r="18" fill="none" stroke="#7a5418" stroke-width="2"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="#f3d07c" stroke-width="1.2" stroke-dasharray="1.6 1.6"/><text x="20" y="28" text-anchor="middle" font-family="Russo One" font-size="22" fill="#5a3c0e">5</text></svg>';

// ═════════ plán ═════════
/** Okruh je okruh; ostatní tratě jsou skoro rovné. */
const C: [number, number, number] = [510, 325, 190];
const naOkruhu = (t: number) => [1, 2, 3, 4].includes(t);
const p = (s: number) => STANICE_M[s].p;
function drat(t: number): string {
  const { a, b } = TUNELY[t],
    [x, y] = p(a),
    [u, v] = p(b);
  if (naOkruhu(t)) return `M${x} ${y}A${C[2]} ${C[2]} 0 0 1 ${u} ${v}`;
  // most přes řeku se obloukem vyhne okruhu
  if (TUNELY[t].k === 'most') return `M${x} ${y}C${x + 6} ${y + 90} ${u + 130} ${v - 20} ${u} ${v}`;
  return `M${x} ${y}Q${(x + u) / 2 + (v - y) * 0.08} ${(y + v) / 2 - (u - x) * 0.08} ${u} ${v}`;
}
const BARVA = (t: number) =>
  naOkruhu(t) ? '#c08b3c' : [0, 5].includes(t) ? '#b14a37' : [6, 7].includes(t) ? '#4b8a5c' : [8, 9, 10].includes(t) ? '#3f8293' : '#7a68ae';
/** Plán metra. Klik na stanici, kam vede projitá cesta, vrátí její číslo, až k ní dojede světlo. */
export function planMetra(ui: Ui, od: number): Promise<number | null> {
  return new Promise(hotovo => {
    let konec = false,
      jede = false;
    const cena = cenaJizdy(),
      e = ui.win('plan', '<div class="mpl"></div>', { cls: 'mplw' }).firstElementChild as HTMLElement,
      zavri = (v: number | null) => {
        if (konec) return;
        konec = true;
        clearInterval(hl);
        hotovo(v);
        if (e.isConnected) ui.close();
      },
      dal = (s: number) => trasaM(od, s),
      svetlo = (s: number) => (znamSt(s) ? 'zna' : STANICE_M[s].id === 'ticha' || STANICE_M[s].id === 'volokolamska' ? 'taj' : 'nez'),
      /** Kam se odtud vyjde a kolik si u schodů řeknou: ať to hráč ví, než pojede. */
      nahore = (s: number): [string, string, (1 | -1)?][] => {
        const kam = kamNahoru(s),
          myto = kam ? mytoM(kam) : 0;
        if (!kam) return [];
        return [
          ['nahoře', jmenoCasti(kam)],
          ['propustka nahoru', myto ? petCs(myto) : 'zdarma', myto && pet() < cena + myto ? -1 : undefined]
        ];
      },
      /** Co tam po hráči zůstalo. */
      stopa = (s: number): [string, string][] => DARY_M.filter(d => d.s === s && bylM(d.k)).map(d => ['od tebe', d.t]),
      stanice = STANICE_M.map((Z, s) => {
        const [x, y] = Z.p,
          [a, b, k] = Z.jm,
          zna = znamSt(s),
          L = zna && s !== od ? dal(s) : [],
          c = Z.c,
          prace = zna && Z.prace && !uzDnes('prace' + s) && (s !== 10 || bylM('volok'));
        if (svetlo(s) === 'taj' && !TUNELY.some((q, t) => (q.a === s || q.b === s) && (proslyT(t) || znamSt(q.a) || znamSt(q.b)))) return '';
        return `<g class="st ${svetlo(s)} ${s === od ? 'tu' : ''} ${L.length ? 'jde' : ''}" data-s="${s}" transform="translate(${x} ${y})" ${
          zna
            ? T(Z.cs, Z.t, [
                ...(L.length ? ([['jízda', cena ? petCs(cena) : 'zdarma'], ...nahore(s)] as [string, string, (1 | -1)?][]) : []),
                ...stopa(s)
              ])
            : T('Neznámá stanice', 'Tudy ještě nevedou tvoje kroky.')
        }><circle class="h" r="26"/><circle class="k" r="13"/><circle class="b" r="8.5"/>${s === od ? '<circle class="r" r="18"/>' : ''}${
          c != null && majM(c)
            ? `<g class="mvh" transform="translate(-26 -24)" style="--b:${CTVRTI_M[c].svetlo}"><path d="M-5 9L-2 -6L0 -13L2 -6L5 9Z"/><circle cy="-13" r="3.6"/></g>`
            : ''
        }${prace ? '<circle class="pr" cx="12" cy="-12" r="4.5"/>' : ''}<g transform="translate(${a} ${b})" text-anchor="${k}"><text class="j">${zna ? Z.cs : '· · ·'}</text>${zna ? `<text class="ru" y="16">${Z.ru}</text>` : ''}</g></g>`;
      }).join(''),
      // kolem značky se dá kliknout i vedle, ale leží to pod názvy: písmeno patří vždycky své stanici
      dosah = STANICE_M.map((Z, s) =>
        stanice.includes(`data-s="${s}"`) ? `<circle class="dos" data-s="${s}" cx="${Z.p[0]}" cy="${Z.p[1]}" r="26"/>` : ''
      ).join(''),
      trate = TUNELY.map((q, t) => {
        const videt = proslyT(t) || (bylM('vlaky') && q.a < 10 && q.b < 10),
          tus = znamSt(q.a) || znamSt(q.b);
        if (!videt && !tus) return '';
        return `<path class="${videt ? 'ok' : 'nez'}" data-t="${t}" d="${drat(t)}" stroke="${BARVA(t)}"/>`;
      }).join('');
    e.innerHTML = `<svg viewBox="0 0 960 640"><defs><radialGradient id="mpg" cx="50%" cy="-6%" r="95%"><stop offset="0" stop-color="#2c4a4e"/><stop offset=".5" stop-color="#172a2e"/><stop offset="1" stop-color="#0b1417"/></radialGradient><radialGradient id="mpz"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".95"/><stop offset=".35" stop-color="#ffab45" stop-opacity=".42"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient><filter id="mpr"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -.62"/></filter></defs><rect x="4" y="4" width="952" height="632" rx="16" fill="url(#mpg)" stroke="#d9cfae" stroke-width="5"/><rect x="15" y="15" width="930" height="610" rx="9" fill="none" stroke="#d9cfae" stroke-opacity=".35" stroke-width="1.5"/><rect x="4" y="4" width="952" height="632" rx="16" filter="url(#mpr)" opacity=".5"/>${[
      [28, 28],
      [932, 28],
      [28, 612],
      [932, 612]
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="6" fill="#8d8468"/><path d="M${x - 4} ${y - 3}L${x + 4} ${y + 3}" stroke="#3a3426" stroke-width="2"/>`
      )
      .join(
        ''
      )}<path class="rk" d="M14 470C150 440 210 520 330 505S520 560 600 610L616 634L560 634C480 590 420 556 330 540S140 552 14 516Z"/><text x="60" y="66" class="nad">МЕТРО</text><g class="tr">${trate}</g><g class="cs"></g>${dosah}${stanice}</svg><div class="mpd"><span>${PETNIK}<b>${pet()}</b></span><p>${
      cena ? `Jízda stojí ${petCs(cena)}` : bylM('vlaky') ? 'Poslední metro vozí zadarmo' : 'Tebe vozí zadarmo'
    }</p></div>`;
    const hl = setInterval(() => !e.isConnected && zavri(null), 300),
      cs = e.querySelector('.cs')!,
      ukaz = (L: number[]) => void (cs.innerHTML = L.map(t => `<path d="${drat(t)}" class="jd"/>`).join(''));
    /** Značka, název, nebo místo těsně kolem značky. */
    const stanici = (ev: Event) => {
      const q = (ev.target as Element).closest('.st,.dos') as SVGElement | null;
      return q && (e.querySelector(`.st[data-s="${q.dataset.s}"]`) as SVGElement | null);
    };
    e.addEventListener('pointerover', ev => {
      if (jede) return;
      const g = stanici(ev);
      ukaz(g?.classList.contains('jde') ? dal(+g.dataset.s!) : []);
    });
    e.addEventListener('click', ev => {
      const g = stanici(ev);
      if (!g || jede) return;
      const s = +g.dataset.s!,
        L = g.classList.contains('jde') ? dal(s) : [];
      if (!L.length) {
        if (s === od) return;
        audio.sfx('locked', { vol: 0.35 });
        return ui.toast(znamSt(s) ? 'Tudy cesta ještě nevede' : 'Tu stanici neznáš', 'map', -1);
      }
      if (pet() < cena) {
        audio.sfx('locked', { vol: 0.35 });
        return ui.toast(`Jízda stojí ${petCs(cena)}`, 'coin', -1);
      }
      jede = true;
      if (SPD.sim) return zavri(s);
      ukaz(L);
      audio.sfx('motor', { vol: 0.35, rate: 0.7 });
      // světlo jede po trati stanici po stanici
      const sv = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      sv.innerHTML = '<circle r="30" fill="url(#mpz)"/><circle r="6.5" fill="#fff2cc"/>';
      cs.append(sv);
      let i = 0,
        ted = od,
        t0 = performance.now();
      const doba = Math.max(420, 1100 - L.length * 120),
        krok = () => {
          if (konec || !e.isConnected) return;
          const k = Math.min(1, (performance.now() - t0) / doba),
            P = cs.querySelectorAll('path')[i] as SVGPathElement,
            tam = TUNELY[L[i]].a === ted,
            q = k * k * (3 - 2 * k),
            b = P.getPointAtLength(P.getTotalLength() * (tam ? q : 1 - q));
          sv.setAttribute('transform', `translate(${b.x} ${b.y})`);
          if (k < 1) return void requestAnimationFrame(krok);
          ted = tam ? TUNELY[L[i]].b : TUNELY[L[i]].a;
          audio.sfx('clank', { vol: 0.22, rate: 1.3 });
          if (++i >= L.length) return void setTimeout(() => zavri(s), 160);
          t0 = performance.now();
          requestAnimationFrame(krok);
        };
      krok();
    });
  });
}

// ═════════ trh na Kyjevské ═════════
/** Co dnes na pultě leží: šest druhů, jiných každý den, a jedna vzácnost, dokud ji hráč nekoupí. */
export function pultM(den = dayN()): { i: string; n: number; c: number; max: number }[] {
  const r = rng(hash(`kyjevska/${S.seed}/${den}`));
  return r
    .shuf([...ZBOZI_M])
    .slice(0, 6)
    .map(([i, n, c, max]) => ({ i, n, c, max }));
}
export const vzacnaM = (): { i: string; c: number } | null => {
  const v = VZACNE_M.find(([i]) => !bylM('vz_' + i));
  return v ? { i: v[0], c: v[1] } : null;
};
/** Kolik toho dnes ještě vezmou. */
export const zbyvaM = (k: string, max: number) => max - (S.mos?.dnes['n' + k] === dayN() ? S.mos.dnes['p' + k] || 0 : 0);
export function odepisM(k: string) {
  const D = mos().dnes;
  if (D['n' + k] !== dayN()) D['p' + k] = 0;
  D['n' + k] = dayN();
  D['p' + k] = (D['p' + k] || 0) + 1;
}
export function koupM(G: Hra, i: string, n: number, c: number, max: number): boolean {
  if (pet() < c || zbyvaM('k' + i, max) <= 0) return false;
  dejPet(G, -c, true);
  odepisM('k' + i);
  const s = kusy(i, n);
  add(S.inv, s);
  return true;
}
export function prodejM(G: Hra, i: string, c: number, max: number): boolean {
  if (zbyvaM('b' + i, max) <= 0 || !zRuky([S.inv], i) || !zaplat([S.inv], [[i, 1]], true)) return false;
  odepisM('b' + i);
  dejPet(G, c, true);
  stat('trhDole');
  return true;
}
/** Kolik kusů vezmou jedním klikem. Shift bere celou dnešní poptávku, svěřený náklad ale nechá být: ten se má dovézt. */
export const kolikM = (i: string, max: number, vse: boolean): number =>
  Math.max(0, Math.min(zbyvaM('b' + i, max), zRuky([S.inv], i), vse ? (sverene(i) ? bezSverenych(i) : 1e9) : 1));
export function trhMetra(ui: Ui, G: Hra): Promise<void> {
  return new Promise(hotovo => {
    const e = ui.win('trhm', '<div class="mtrh"></div>', { cls: 'mtrw' }).firstElementChild as HTMLElement,
      hl = setInterval(() => {
        if (e.isConnected) return;
        clearInterval(hl);
        hotovo();
      }, 300),
      // dlaždice leží pořád na svém místě, i když už je z ní vyprodáno: další klik by jinak prodal, co by pod myš přijelo
      dlaz = (d: string, i: string, n: number, c: number, jde: boolean, zb: number, mam?: number, vse = 0) =>
        `<button class="zb ${jde ? '' : 'ne'}" ${d} ${T(
          it(i).cs + (n > 1 ? ` ${n}×` : ''),
          zb < 1
            ? mam == null
              ? 'Dnes už není.'
              : 'Dnes už neberou.'
            : mam && !jde
              ? 'Máš to zamčené.'
              : vse > 1
                ? `Shift + klik: všech ${vse}, co dnes vezmou.`
                : '',
          [
            ['cena', petCs(c)],
            ...(mam == null ? [] : [['máš', String(mam)] as [string, string]]),
            ['dnes ještě', String(zb)],
            ...(mam && jde && zeZasilky(i, 1) ? [['ze svěřeného nákladu', '1×', -1] as [string, string, number]] : [])
          ]
        )}>${im(i)}${n > 1 ? `<i>${n}×</i>` : ''}<b>${zb < 1 ? '—' : PETNIK + c}</b></button>`,
      // vzácnost je na pultě jedna; další se objeví, až hráč přijde příště
      v = vzacnaM(),
      kresli = () => {
        const P = pultM(),
          vz = !!v && vzacnaM()?.i === v.i;
        e.innerHTML = `<div class="mth"><h2>${ic('scales')}Kyjevská</h2><span>${PETNIK}<b>${pet()}</b></span></div><div class="mts"><section><h3>Na pultě</h3><div class="mtg">${P.map(
          (q, j) => {
            const zb = zbyvaM('k' + q.i, q.max);
            return dlaz(`data-k="${j}"`, q.i, q.n, q.c, zb > 0 && pet() >= q.c, zb);
          }
        ).join(
          ''
        )}${v ? dlaz('data-v="1"', v.i, 1, v.c, vz && pet() >= v.c, +vz).replace('class="zb', 'class="mvh zb') : ''}</div></section><section><h3>Berou z povrchu</h3><div class="mtg">${BEROU_M.map(
          ([i, c, max]) => {
            const zb = zbyvaM('b' + i, max);
            return dlaz(`data-b="${i}"`, i, 1, c, zb > 0 && zRuky([S.inv], i) > 0, zb, has(S.inv, i), kolikM(i, max, true));
          }
        ).join('')}</div></section></div>`;
      };
    kresli();
    e.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('.zb') as HTMLElement | null;
      if (!b) return;
      let ok = false;
      if (b.dataset.k) {
        const q = pultM()[+b.dataset.k];
        ok = koupM(G, q.i, q.n, q.c, q.max);
      } else if (b.dataset.v) {
        if (v && vzacnaM()?.i === v.i && pet() >= v.c) {
          dejPet(G, -v.c, true);
          stalo('vz_' + v.i);
          add(S.inv, mk(v.i, 1));
          ok = true;
          audio.sfx('loot_rare');
        }
      } else if (b.dataset.b) {
        const q = BEROU_M.find(x => x[0] === b.dataset.b)!;
        // Shift bere celou dnešní poptávku, jinak jde o jeden kus
        for (let k = kolikM(q[0], q[2], ev.shiftKey); k > 0 && prodejM(G, q[0], q[1], q[2]); k--) ok = true;
      }
      audio.sfx(ok ? 'trade' : 'locked', { vol: 0.45, rate: ok ? 1.2 : 1 });
      if (ok) {
        kresli();
        ui.hud();
      }
    });
  });
}

export const MPLCSS = `
#mdl{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:5px 14px 5px 8px;z-index:9;color:var(--t1);font:15px 'PT Mono'}#mdl b{display:flex;align-items:center;gap:7px;font:21px 'Russo One';color:var(--zar)}#mdl span{position:relative;padding:3px 0 6px;white-space:nowrap}#mdl u{position:absolute;left:0;bottom:0;height:3px;background:var(--zar);border-radius:2px;min-width:3px}
svg.pt{width:1.25em;height:1.25em;flex:none;vertical-align:-.25em;filter:drop-shadow(0 1px 1px #0009)}
.mplw{background:none!important;box-shadow:none!important;padding:0!important;width:min(1040px,96vw,140vh)}.mplw>.in{padding:0}.mpl{position:relative}.mpl>svg{display:block;width:100%;height:auto;filter:drop-shadow(0 18px 40px #000c)}
.mpl .nad{font:34px 'Russo One';fill:#d9cfae;letter-spacing:.2em}.mpl .rk{fill:#2b5566;opacity:.34}.mpl .tr path{fill:none;stroke-width:11;stroke-linecap:round}.mpl .tr .nez{stroke-width:5;stroke-dasharray:3 13;opacity:.6}.mpl .tr .ok{filter:brightness(1.12)}
.mpl .jd{fill:none;stroke:#ffd98a;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 6px #ffab45)}
.mpl .st .k{fill:#0e1a1c;stroke:#d9cfae;stroke-width:3.5}.mpl .dos{fill:transparent;cursor:pointer}.mpl .st .h{pointer-events:none;fill:url(#mpz);opacity:0;transition:opacity .25s}.mpl .st .b{fill:#20302f;transition:.25s}.mpl .st.zna .b{fill:#ffcf7a}.mpl .st.zna .h{opacity:.55}.mpl .st.nez{opacity:.62}.mpl .st.taj{opacity:.38}
.mpl .st.jde{cursor:pointer}.mpl .st.jde:hover .h{opacity:1}.mpl .st.jde:hover .b{fill:#fff2cc}.mpl .st.jde:hover .j{fill:#fff}
.mpl .j{font:700 21px 'PT Sans Narrow';fill:#efe6c8}.mpl .ru{font:12px 'Russo One';fill:#a9a488;letter-spacing:.08em}.mpl .st.nez .j,.mpl .st.taj .j{fill:#8d8a74}
.mpl .r{fill:none;stroke:#ffb454;stroke-width:3;animation:mplr 1.8s infinite}@keyframes mplr{0%{r:13px;opacity:1}100%{r:30px;opacity:0}}
.mpl .mvh path{fill:#cfc6a6}.mpl .mvh circle{fill:var(--b);filter:drop-shadow(0 0 6px var(--b)) drop-shadow(0 0 12px var(--b))}.mpl .pr{fill:#ffd062;stroke:#6a4a14;stroke-width:1.5}
.mpd{position:absolute;right:4.2%;bottom:5%;display:flex;align-items:center;gap:12px;color:#d9cfae;font:17px 'PT Mono'}.mpd span{display:flex;align-items:center;gap:7px;font-size:24px}.mpd b{font:26px 'Russo One';color:var(--zar)}.mpd p{margin:0}
.mtrw{width:min(720px,calc(100vw - 36px))}.mth{display:flex;justify-content:space-between;align-items:center;margin:2px 44px 12px 4px}.mth h2{display:flex;align-items:center;gap:10px;margin:0;font:27px 'Russo One';color:var(--t0)}.mth span{display:flex;align-items:center;gap:8px;font-size:24px}.mth b{font:28px 'Russo One';color:var(--zar)}
.mts{display:grid;grid-template-columns:1fr 1fr;gap:16px}.mts h3{margin:0 0 8px;font:15px 'PT Mono';color:var(--t3)}.mtg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mtg .zb{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 7px;border:0;border-radius:5px;background:var(--p1);color:var(--t1);cursor:pointer;box-shadow:inset 0 0 0 1px var(--l2)}.mtg .zb:hover{box-shadow:inset 0 0 0 1.5px var(--zar),0 0 18px #ff9a3c22}.mtg .zb.ne{opacity:.4;cursor:default}.mtg .im{width:62px;height:62px}.mtg .zb b{display:flex;align-items:center;gap:5px;font:18px 'Russo One';color:var(--zar)}.mtg .zb i{position:absolute;right:7px;top:5px;font:14px 'PT Mono';color:var(--t2)}.mtg .mvh{background:linear-gradient(160deg,#4a3818,#221c10);box-shadow:inset 0 0 0 1.5px #a87c34}
@media(max-width:700px){.mts{grid-template-columns:1fr;gap:10px}.mtg{grid-template-columns:repeat(4,1fr)}.mtg .im{width:46px;height:46px}.mpl .j{font-size:27px}.mpl .ru{display:none}#mdl span{display:none}#mdl{padding:4px 10px}}
@media(max-width:560px){.mpd{position:static;justify-content:center;flex-wrap:wrap;margin-top:8px}}
@media(prefers-reduced-motion:reduce){.mpl .r{animation:none}}
`;
