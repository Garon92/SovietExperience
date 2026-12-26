// Podzemí velkých měst: pruh s tím, co je hotové, plán chodeb, okénka u strojů a značky u poklopů.
import type { Mk, Ui } from './ui';
import type { Hra } from '../game/base';
import { dnes, it } from '../core/state';
import { DRUHY_P } from '../data/podzemi';
import * as P from '../game/podzemi';
import { audio } from '../audio/audio';
import { el, ic, im } from './kit';
import { T } from './rozhovor';

const G0 = (ui: Ui) => ui.G as unknown as Hra;
const KROKY = [
  ['sv', 'bulb', 'Světlo', 'Najdi strojovnu a nahoď agregát'],
  ['vo', 'water', 'Voda', 'Odčerpej zatopenou komoru'],
  ['sr', 'star', 'Srdce', 'Projdi komorou až na konec']
] as const;

// ——— pruh nahoře ———
let N: HTMLElement | null = null,
  klic = '';
export function pruhPodz(ui: Ui) {
  const G = G0(ui),
    q = P.dole();
  if (!q || G.mode === 'konec' || ui.st.on) {
    if (N) (N.remove(), (N = null), (klic = ''));
    return;
  }
  const pz = q.pz,
    ted = P.chybiPodz(pz),
    kl = [q.d, pz.sv, pz.vo, pz.sr, q.cerpa > 0, G.plizi].join();
  if (kl === klic && N?.isConnected) return;
  klic = kl;
  if (!N?.isConnected) {
    N = el('<div id="podp" class="pl"></div>');
    document.getElementById('hud')?.after(N);
    N.addEventListener('click', ev => {
      ev.stopPropagation();
      if (G.lock || G.mode !== 'volno') return;
      ui.cur === 'podzemi' ? ui.close() : planPodz(ui);
    });
  }
  const D = DRUHY_P[q.d];
  N.innerHTML = `${ic(D.ic)}<b>${D.cs}</b>${
    pz.x
      ? `<span class="hot" ${T(D.dar.cs, D.dar.tx)}>${ic(D.dar.ic)}${D.dar.cs}</span>`
      : `<span class="kr">${KROKY.map(
          ([k, i, cs, tx], n) => `<i class="${pz[k] ? 'h' : ted === n + 1 ? 't' : ''}" ${T(cs, pz[k] ? 'Hotovo' : tx)}>${ic(pz[k] ? 'check' : i)}</i>`
        ).join('')}</span><span class="co">${q.cerpa > 0 ? 'Čerpadlo běží' : KROKY[ted - 1][3]}</span>`
  }<button ${T('Plán chodeb', 'Kreslí se podle toho, kde už jsi byl.', [['klávesa', 'M']])}>${ic('map')}</button>`;
}

// ——— plán chodeb ———
/** Obrys všech prozkoumaných místností jako jedna cesta na místnost. */
export function planPodz(ui: Ui): boolean {
  const q = P.dole();
  if (!q) return false;
  const G = G0(ui),
    F = q.F,
    L = F.lvl,
    D = DRUHY_P[q.d],
    pz = q.pz;
  audio.sfx('paper');
  const zname = F.rooms.filter(R => R.seen && !['skala', 'p_zem'].includes(R.type)),
    lampa = '#' + D.lampa.toString(16).padStart(6, '0');
  let x0 = 99,
    x1 = 0,
    z0 = 99,
    z1 = 0;
  for (const R of F.rooms)
    if (!['skala', 'p_zem'].includes(R.type))
      for (const [x, z] of R.cells) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z + 1);
      }
  const cesta = (c: number[][]) => {
      // řádkové pruhy: místo stovek čtverečků pár obdélníků
      const o: string[] = [],
        R: Record<number, number[]> = {};
      for (const [x, z] of c) (R[z] ||= []).push(x);
      for (const z in R) {
        const X = R[z].sort((a, b) => a - b);
        for (let i = 0; i < X.length;) {
          let j = i;
          while (X[j + 1] === X[j] + 1) j++;
          o.push(`M${X[i]} ${z}h${X[j] - X[i] + 1}v1h-${X[j] - X[i] + 1}z`);
          i = j + 1;
        }
      }
      return o.join('');
    },
    barva = (t: string) =>
      t === 'schody'
        ? '#8a826c'
        : t === 'p_voda'
          ? pz.vo
            ? '#6b6450'
            : '#2f5f74'
          : t.endsWith('3')
            ? '#b08a48'
            : /2$|stroj|cerp|sachta/.test(t)
              ? '#7d745a'
              : '#5c5543',
    W = x1 - x0 + 4,
    H = z1 - z0 + 4,
    videno = (id: string) => {
      const b = F.body?.[id];
      return b && F.room(Math.floor(b[0]), Math.floor(b[1]))?.seen ? b : null;
    },
    zn: string[] = [],
    znak = (x: number, z: number, i: string, t: string, c = '') =>
      zn.push(
        `<span class="${c}" style="left:${(((x - x0 + 2) / W) * 100).toFixed(2)}%;top:${(((z - z0 + 2) / H) * 100).toFixed(2)}%" ${T(t, '')}>${ic(i)}</span>`
      );
  if (F.up) znak(F.up.at[0] + 0.5, F.up.at[1] + 0.5, 'stairs', 'Schody do sklepa');
  for (let i = 0; i < 3; i++) {
    const b = videno('z' + i);
    if (b && pz.p[i]) znak(b[0], b[1], 'up', P.kamPoklop(G, i), pz.o.includes(i) ? 'o' : '');
  }
  const s = videno('stroj'),
    c = videno('cerp'),
    h = videno('srdce');
  if (s) znak(s[0], s[1], 'bulb', pz.sv ? 'Agregát běží' : 'Agregát', pz.sv ? 'h' : 't');
  if (c) znak(c[0], c[1], 'water', pz.vo ? 'Odčerpáno' : 'Čerpadlo', pz.vo ? 'h' : pz.sv ? 't' : '');
  if (h) znak(h[0], h[1], pz.sr ? D.dar.ic : 'star', D.jm[2], pz.sr ? 'h' : 't');
  znak(G.me.px, G.me.pz, 'walk', 'Tady jsi', 'ja');
  const e = ui.win(
    'podzemi',
    `<div class="pdk"><header><h2>${D.cs.toUpperCase()}</h2><span>${zname.length > 2 ? `prozkoumáno ${Math.round((100 * zname.length) / F.rooms.filter(R => !['skala', 'p_zem'].includes(R.type)).length)} %` : ''}</span></header>
<div class="pdm" style="aspect-ratio:${W}/${H};--la:${lampa}"><svg viewBox="${x0 - 2} ${z0 - 2} ${W} ${H}"><g class="ob">${zname.map(R => `<path d="${cesta(R.cells)}"/>`).join('')}</g>${zname
      .map(R => `<path d="${cesta(R.cells)}" fill="${barva(R.type)}"/>`)
      .join('')}</svg>${zn.join('')}</div>
<footer>${KROKY.map(([k, i, cs]) => `<span class="${pz[k] ? 'h' : ''}">${ic(pz[k] ? 'check' : i)}${cs}</span>`).join('')}<span class="d ${pz.x ? 'h' : ''}" ${T(D.dar.cs, D.dar.tx)}>${ic(D.dar.ic)}${D.dar.cs}</span></footer></div>`
  );
  void e;
  return true;
}

// ——— okénka ———
function okenko(ui: Ui, k: string, h: string, L: [string, string, string, () => void][]) {
  const q = P.dole()!,
    b = q.F.body![k],
    e = ui.popAt(
      [b[0], q.F.y + 2, b[1]],
      `${h}<div class="pdb">${L.map(([i, t, s], n) => `<button class="bt ${n ? '' : 'g'}" data-n="${n}">${ic(i)}<b>${t}</b><small>${s}</small></button>`).join('')}</div>`,
      'podz'
    );
  e.querySelectorAll<HTMLElement>('[data-n]').forEach(x =>
    x.addEventListener('click', ev => {
      ev.stopPropagation();
      ui.close();
      L[+x.dataset.n!][3]();
    })
  );
}
function nalez(ui: Ui) {
  const G = G0(ui),
    q = P.dole()!,
    D = DRUHY_P[q.d],
    b = q.F.body!.srdce,
    got = P.srdce(G);
  if (!got) return;
  setTimeout(() => {
    if (ui.cur || G.mode !== 'volno') return;
    ui.popAt(
      [b[0], q.F.y + 2.3, b[1]],
      `<h3>${ic('star')}${D.srdce.cs}</h3><div class="pp pdn"><p>${D.srdce.tx}</p><div class="m">${got.map(s => `<span ${T(it(s).cs, '')}>${im(s.i)}${s.n > 1 ? s.n + '×' : ''}</span>`).join('')}</div></div>`,
      'podz'
    );
  }, 3600);
}

// ——— značky ———
/** Dole: žebříky, stroje a srdce. Na ulici: poklopy. */
export function znackyPodz(ui: Ui, L: Mk[]): Mk[] {
  const G = G0(ui),
    pz = P.pzTady();
  if (!pz || G.mode !== 'volno') return L;
  const me = G.me,
    q = P.dole();
  if (!q) {
    if (G.floor) return L;
    pz.p.forEach((m, i) => {
      if (Math.hypot(m[0] - me.px, m[1] - me.pz) > 15) return;
      const ot = pz.o.includes(i),
        jdi = (f: () => void) => (r?: boolean) =>
          G.act(
            [-2, -1, 0, 1]
              .flatMap(a => [-1, 1].map(b => [Math.floor(m[0]) + a, Math.floor(m[1]) + b] as [number, number]))
              .filter(p => G.lvl.free(...p)),
            false,
            f,
            !!r
          );
      L.push({
        k: 'pkl' + i,
        p: [m[0], 1.2, m[1]],
        ic: ot ? 'podzemi' : 'lock',
        c: ot ? (pz.byl ? 'l' : 'p l') : 'e',
        l: ot ? (pz.x ? 'Podzemí' : 'Sejít do podzemí') : 'Zrezlý poklop',
        f: jdi(() => (!ot ? ui.toast('Shora nepovolí. Zespoda by šel vypáčit', 'lock', -1) : pz.x && pz.o.length > 1 ? kam(ui, i) : P.sejdi(G, i)))
      });
    });
    return L;
  }
  const F = q.F,
    B = F.body || {},
    vid = (k: string) => {
      const b = B[k];
      if (!b) return null;
      const r = F.room(Math.floor(b[0]), Math.floor(b[1]));
      return r && (G.visRooms.has(r.id) || r.seen) && Math.hypot(b[0] - me.px, b[1] - me.pz) < 16 ? b : null;
    },
    dej = (k: string, i: string, l: string, c: string, f: () => void, y = 1.8) => {
      const b = vid(k),
        kde = b && P.mistoU(F, k);
      if (b && kde) L.push({ k: 'pz' + k, p: [b[0], F.y + y, b[1]], ic: i, c, l, f: r => G.act([kde], false, f, r) });
    };
  for (let i = 0; i < 3; i++)
    if (pz.p[i])
      dej('z' + i, 'up', pz.o.includes(i) ? P.kamPoklop(G, i) : 'Vypáčit poklop', pz.o.includes(i) ? 'l' : 'p l', () => P.vylez(G, i), 2.2);
  if (!pz.sv)
    dej('stroj', 'bulb', 'Agregát', 'p l', () =>
      okenko(ui, 'stroj', `<h3>${ic('bulb')}Agregát</h3>`, [
        ['hand', 'Klikou', '50 min, potichu', () => void P.nahod(G, true)],
        ['ear', 'Startérem', 'hned, ale uslyší to', () => void P.nahod(G, false)]
      ])
    );
  if (!pz.vo && !q.cerpa)
    dej('cerp', 'water', 'Čerpadlo', pz.sv ? 'p l' : 'e', () =>
      pz.sv
        ? okenko(ui, 'cerp', `<h3>${ic('water')}Čerpadlo</h3><div class="pp"><p>Poběží samo. Slyšet ho bude všude, tak u něj nestůj.</p></div>`, [
            ['check', 'Pustit', 'odčerpá zatopenou komoru', () => P.cerpej(G)]
          ])
        : ui.toast('Nejde proud. Nejdřív agregát', 'bolt', -1)
    );
  if (pz.vo && !pz.sr) dej('srdce', 'star', DRUHY_P[q.d].jm[2], 'p l', () => nalez(ui), 2.4);
  if (pz.sr && q.d === 'lazne' && !dnes('lazen')) dej('srdce', 'bubliny', 'Vykoupat se', 'p l', () => P.koupel(G), 2);
  return L;
}
/** Hotovým podzemím se dá projít rovnou k jinému poklopu. */
function kam(ui: Ui, i: number) {
  const G = G0(ui),
    pz = P.pzTady()!,
    m = pz.p[i],
    e = ui.popAt(
      [m[0], 1.4, m[1]],
      `<h3>${ic('podzemi')}Podzemí</h3><div class="pdb"><button class="bt" data-d>${ic('dolu')}<b>Sejít dolů</b></button>${pz.o
        .filter(j => j !== i && pz.p[j])
        .map(j => `<button class="bt g" data-j="${j}">${ic('walk')}<b>${P.kamPoklop(G, j)}</b><small>projít podzemím</small></button>`)
        .join('')}</div>`,
      'podz'
    );
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    ev.stopPropagation();
    ui.close();
    b.dataset.j ? P.projdi(G, +b.dataset.j) : P.sejdi(G, i);
  });
}
export const PODZCSS = `
#podp{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:11px;padding:7px 8px 7px 14px;border-radius:4px;font:15px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto;cursor:pointer}
#podp>.i{font-size:20px;color:var(--zar)}#podp b{font:400 17px 'Russo One'}#podp .kr{display:flex;gap:5px}#podp .kr i{display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:#0008;color:#8b836f;font-size:15px;box-shadow:inset 0 0 0 1px #fff1}#podp .kr i.t{color:#1a140a;background:var(--zar)}#podp .kr i.h{color:var(--dobre)}
#podp .co{color:var(--t2)}#podp .hot{display:flex;gap:7px;align-items:center;color:var(--dobre)}#podp button{display:grid;place-items:center;width:34px;height:32px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:17px;cursor:pointer}#podp button:hover{filter:brightness(1.3)}
.boj #podp,.kino #podp,.scena #podp{display:none}
.pdk{width:min(980px,calc(var(--vw)*92))}.pdk header{display:flex;align-items:baseline;gap:14px;margin:0 0 12px}.pdk h2{margin:0}.pdk header span{font:15px 'PT Mono';color:var(--t2)}
.pdm{position:relative;max-height:62vh;margin:0 auto;border-radius:4px;background:radial-gradient(ellipse at 50% 45%,#1d1a14,#0b0a08 78%);box-shadow:inset 0 0 0 1px #0009,inset 0 0 90px #000c;overflow:hidden}.pdm svg{position:absolute;inset:0;width:100%;height:100%}.pdm .ob path{stroke:var(--la);stroke-width:.55;stroke-linejoin:round;fill:var(--la);opacity:.34}
.pdm>span{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#14120dee;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #fff2;color:#b8ad90;font-size:16px}.pdm>span.t{background:var(--zar);color:#1a140a}.pdm>span.h,.pdm>span.o{color:var(--dobre)}.pdm>span.ja{background:#e9e2cd;color:#1b1710;box-shadow:0 0 0 3px #e9e2cd44,0 0 18px #e9e2cd66;z-index:2}
.pdk footer{display:flex;flex-wrap:wrap;gap:8px 20px;margin:12px 0 0;font:15px 'PT Mono';color:var(--t2)}.pdk footer span{display:flex;gap:7px;align-items:center}.pdk footer .h{color:var(--dobre)}.pdk footer .d{margin-left:auto}
.pdb{display:grid;gap:7px;padding:4px 12px 12px;min-width:230px}.pdb .bt{display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-items:center;text-align:left;height:auto;padding:9px 13px}.pdb .bt .i{grid-row:span 2;font-size:20px}.pdb .bt b{font:400 16px 'Russo One'}.pdb .bt small{font:13px 'PT Mono';opacity:.8}.pdb .bt b:last-child{grid-row:span 2}
.pdn{max-width:320px}.pdn .m{display:flex;gap:10px;margin-top:8px}.pdn .m img,.pdn .m .im{width:44px;height:44px}
@media(max-width:1000px){#podp{top:calc(70px + var(--st));gap:7px;padding:5px 6px 5px 10px;font-size:13px}#podp b{font-size:14px}#podp .co{display:none}}
`;
