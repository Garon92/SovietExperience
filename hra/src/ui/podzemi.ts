// Podzemí velkých měst: pruh s tím, co je hotové, plán chodeb, okénka u strojů a značky u poklopů.
import type { Mk, Ui } from './ui';
import type { Hra } from '../game/base';
import { dnes, it } from '../core/state';
import { DRUHY_P } from '../data/podzemi';
import { misto } from '../data/mista';
import { domov } from '../game/svet';
import * as P from '../game/podzemi';
import { audio } from '../audio/audio';
import type { P2 } from '../world/level';
import { dlazdiceVeci } from '../world/interior';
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
      ? `<span class="hot" ${darT(D.dar)}>${ic(D.dar.ic)}${D.dar.cs}</span>`
      : `<span class="kr">${KROKY.map(
          ([k, i, cs, tx], n) =>
            `<i class="${pz[k] ? 'h' : ted === n + 1 ? 't' : ''}" ${T(cs, pz[k] ? 'Hotovo' : k === 'vo' && D.obch ? `${tx}. Jde to i bez proudu: najdi ${D.obch.co}` : tx)}>${ic(pz[k] ? 'check' : i)}</i>`
        ).join(
          ''
        )}</span><span class="co">${q.cerpa > 0 ? (q.obch ? 'Voda odtéká' : 'Čerpadlo běží') : ted === 2 && D.obch ? `Pusť čerpadlo, nebo najdi ${D.obch.co}` : KROKY[ted - 1][3]}</span>`
  }<button ${T('Plán chodeb', 'Kreslí se podle toho, kde už jsi byl. Klikem na něm dojdeš, kam chceš.', [['klávesa', 'M']])}>${ic('map')}</button>`;
}

/** Dar podzemí: co dělá, a u dodávek kolik čeho a kam. */
const darT = (d: { cs: string; tx: string; den?: [string, number] }) =>
  T(
    d.cs,
    d.tx,
    d.den
      ? [
          ['denně', `${d.den[1]}× ${it(d.den[0]).cs}`],
          ['do skladu', misto(domov())?.cs || 'doma']
        ]
      : []
  );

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
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const R of F.rooms)
    if (!['skala', 'p_zem'].includes(R.type))
      for (const [x, z] of R.cells) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z + 1);
      }
  const VODA: string = 'p_voda',
    /** zaplavená místnost: dokud neběželo čerpadlo, dovnitř se nedá */ voda = (t?: string) => t === VODA && !pz.vo,
    cekaVoda = () =>
      (pz.sv ? 'Je tam voda. Nejdřív spusť čerpadlo' : 'Je tam voda. Nahoď agregát a spusť čerpadlo') +
      (DRUHY_P[P.dole()!.d].obch ? `, nebo najdi ${DRUHY_P[P.dole()!.d].obch!.co}` : '');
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
    kZnaku: number[][] = [],
    /** `k` je věc, ke které se dá klikem dojít, `pak` co se u ní stane */
    znak = (x: number, z: number, i: string, t: string, c = '', k = '', pak = '') => {
      if (k) kZnaku.push([x, z]);
      zn.push(
        `<span class="${c}" ${k ? `data-k="${k}"` : ''} style="left:${(((x - x0 + 2) / W) * 100).toFixed(2)}%;top:${(((z - z0 + 2) / H) * 100).toFixed(2)}%" ${T(t, '', [], k ? `Klik: dojdeš tam${pak}.` : '')}>${ic(i)}</span>`
      );
    };
  if (F.up) znak(F.up.at[0] + 0.5, F.up.at[1] + 0.5, 'stairs', 'Schody do sklepa', '', 'nahoru', ' a vyjdeš nahoru');
  for (let i = 0; i < 3; i++) {
    const b = videno('z' + i),
      ot = pz.o.includes(i);
    if (b && pz.p[i]) znak(b[0], b[1], 'up', P.kamPoklop(G, i), ot ? 'h' : '', 'z' + i, ot ? ' a vylezeš na ulici' : ' a vypáčíš poklop');
  }
  const s = videno('stroj'),
    c = videno('cerp'),
    h = videno('srdce');
  if (s) znak(s[0], s[1], 'bulb', pz.sv ? 'Agregát běží' : 'Agregát', pz.sv ? 'h' : 't', 'stroj');
  if (c) znak(c[0], c[1], 'water', pz.vo ? 'Odčerpáno' : 'Čerpadlo', pz.vo ? 'h' : pz.sv ? 't' : '', 'cerp');
  const ob = DRUHY_P[P.dole()!.d].obch;
  if (ob && !pz.vo)
    for (const k of P.obchvaty(F)) {
      const b = videno(k);
      if (b) znak(b[0], b[1], 'water', ob.cs, 't', k);
    }
  if (h) znak(h[0], h[1], pz.sr ? D.dar.ic : 'star', D.jm[2], pz.sr ? 'h' : 't', 'srdce');
  // u schodů a u strojů leží vlastní značka přes jejich: popisek i klik pak patří jim
  znak(G.me.px, G.me.pz, 'walk', 'Tady jsi', kZnaku.some(q => Math.hypot(q[0] - G.me.px, q[1] - G.me.pz) < 2) ? 'ja skrz' : 'ja');
  const e = ui.win(
    'podzemi',
    `<div class="pdk"><header><h2>${D.cs.toUpperCase()}</h2><span>${zname.length > 2 ? `prozkoumáno ${Math.round((100 * zname.length) / F.rooms.filter(R => !['skala', 'p_zem'].includes(R.type)).length)} %` : ''}</span><div class="tabs">${[
      ['zeme', 'map', 'Svaz'],
      ['mesto', 'tower', 'Město'],
      ['', 'podzemi', 'Podzemí']
    ]
      .map(([k, i, t]) => `<button class="tb ${k ? '' : 'on'}" data-m="${k}">${ic(i)}${t}</button>`)
      .join('')}</div></header>
<div class="pdm" style="aspect-ratio:${W}/${H};--la:${lampa}"><svg viewBox="${x0 - 2} ${z0 - 2} ${W} ${H}"><g class="ob">${zname.map(R => `<path d="${cesta(R.cells)}"/>`).join('')}</g>${zname
      .map(
        R =>
          `<path class="mi" d="${cesta(R.cells)}" fill="${barva(R.type)}" ${voda(R.type) ? T('Zatopená komora', cekaVoda(), [], c ? 'Klik: ukáže čerpadlo.' : '') : T(P.jmenoMistnosti(R.type), '', [], 'Klik: dojdeš tam.')}/>`
      )
      .join('')}<polyline class="pdc"/><circle class="cil" r=".62"/></svg>${zn.join('')}</div>
<footer>${KROKY.map(([k, i, cs]) => `<span class="${pz[k] ? 'h' : ''}">${ic(pz[k] ? 'check' : i)}${cs}</span>`).join('')}<span class="d ${pz.x ? 'h' : ''}" ${darT(D.dar)}>${ic(D.dar.ic)}${D.dar.cs}</span></footer></div>`
  );
  // ——— kam se klikne, tam postava dojde ———
  const plan = e.querySelector<HTMLElement>('.pdm')!,
    cara = plan.querySelector<SVGPolylineElement>('.pdc')!,
    cil = plan.querySelector<SVGCircleElement>('.cil')!,
    znama = zname.flatMap(R => R.cells.map(([x, z]) => ({ R, x, z }))),
    /** Známé místo pod myší; prstem se trefuje i kousek vedle. */
    pod = (ev: MouseEvent): P2 | null => {
      const r = plan.getBoundingClientRect(),
        x = x0 - 2 + ((ev.clientX - r.left) / r.width) * W,
        z = z0 - 2 + ((ev.clientY - r.top) / r.height) * H,
        dal = (q: { x: number; z: number }) => Math.hypot(x - q.x - 0.5, z - q.z - 0.5),
        nej = <Q extends { x: number; z: number }>(L: Q[]) => L.reduce<Q | null>((a, q) => (a && dal(a) <= dal(q) ? a : q), null),
        m = nej(znama);
      if (!m || dal(m) > 1.6) return null;
      // na regálu ani na kameni se nestojí: vedle, ale ve stejné místnosti
      const v = nej(znama.filter(q => q.R === m.R && L.free(q.x, q.z)));
      return v ? [v.x, v.z] : [m.x, m.z];
    },
    /** Kam vede značka a co se tam udělá: totéž, co po kliknutí na ni v chodbě. */
    veci = (k?: string): { p: P2; f: () => void } | null => {
      if (!k) return null;
      if (k === 'nahoru') return { p: F.up!.at, f: () => G.stairs(true) };
      const p = P.mistoU(F, k);
      return p && { p, f: cinDole(ui, k)?.f || (() => {}) };
    },
    /** Značka pod myší. „Tady jsi“ leží nahoře, ale co je pod ní, to se dá zmáčknout pořád. */
    znacka = (ev: MouseEvent) =>
      (ev.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k ||
      document
        .elementsFromPoint(ev.clientX, ev.clientY)
        .map(q => q.closest<HTMLElement>('.pdm>[data-k]'))
        .find(Boolean)?.dataset.k,
    kam = (ev: MouseEvent): { p: P2; f: () => void } | null => {
      const z = veci(znacka(ev)),
        p = z ? null : pod(ev);
      return z || (p && { p, f: () => {} });
    },
    ukaz = (p: P2 | null) => {
      const c = p && L.mine(() => L.path([G.me.x, G.me.z], p, { shut: true }));
      cara.setAttribute('points', c?.length ? [[G.me.x, G.me.z], ...c].map(([x, z]) => `${x + 0.5},${z + 0.5}`).join(' ') : '');
      cil.style.display = c?.length ? '' : 'none';
      if (p) (cil.setAttribute('cx', String(p[0] + 0.5)), cil.setAttribute('cy', String(p[1] + 0.5)));
    },
    jdi = (ev: MouseEvent, beh: boolean) => {
      ev.preventDefault();
      ev.stopPropagation();
      const m = kam(ev);
      if (!m) return;
      // přes vodu se nejde: plán zůstane otevřený a ukáže, co s ní
      if (voda(F.room(...m.p)?.type)) {
        audio.sfx('locked', { vol: 0.5 });
        ui.toast(cekaVoda(), 'water', -1);
        const z = e.querySelector<HTMLElement>('[data-k="cerp"]');
        z?.classList.remove('mrk');
        void z?.offsetWidth;
        z?.classList.add('mrk');
        return;
      }
      audio.sfx('click');
      ui.close();
      G.act(m.p, false, m.f, beh);
    };
  let byl = '';
  ukaz(null);
  plan.addEventListener('pointermove', ev => {
    const m = kam(ev),
      k = m ? m.p.join() : '';
    if (k === byl) return;
    byl = k;
    plan.classList.toggle('na', !!m);
    ukaz(m?.p || null);
  });
  plan.addEventListener('pointerleave', () => ((byl = ''), ukaz(null)));
  // v hotovém podzemí nikdo neposlouchá, tam se rovnou běží
  plan.addEventListener('click', ev => jdi(ev, ev.shiftKey || !!pz.x));
  plan.addEventListener('contextmenu', ev => jdi(ev, true));
  e.querySelector('.tabs')!.addEventListener('click', ev => {
    const m = (ev.target as HTMLElement).closest<HTMLElement>('[data-m]')?.dataset.m;
    ev.stopPropagation();
    if (!m) return;
    audio.sfx('paper');
    ui.map(m as 'mesto' | 'zeme');
  });
  return true;
}
/** Co se dá u které věci dole udělat. Ptá se značka v chodbě i plán, ať obojí dělá totéž. */
function cinDole(ui: Ui, k: string): { ic: string; l: string; c: string; y?: number; f: () => void } | null {
  const G = G0(ui),
    q = P.dole()!,
    pz = q.pz;
  if (k[0] === 'z') {
    const i = +k[1],
      ot = pz.o.includes(i);
    return pz.p[i] ? { ic: 'up', l: ot ? P.kamPoklop(G, i) : 'Vypáčit poklop', c: ot ? 'l' : 'p l', y: 2.2, f: () => P.vylez(G, i) } : null;
  }
  if (k === 'stroj')
    return pz.sv
      ? null
      : {
          ic: 'bulb',
          l: 'Agregát',
          c: 'p l',
          f: () =>
            okenko(ui, 'stroj', `<h3>${ic('bulb')}Agregát</h3>`, [
              ['hand', 'Klikou', '50 min, potichu', () => void P.nahod(G, true)],
              ['ear', 'Startérem', 'hned, ale uslyší to', () => void P.nahod(G, false)]
            ])
        };
  if (k === 'cerp')
    return pz.vo || q.cerpa
      ? null
      : {
          ic: 'water',
          l: 'Čerpadlo',
          c: pz.sv ? 'p l' : 'e',
          f: () =>
            pz.sv
              ? okenko(
                  ui,
                  'cerp',
                  `<h3>${ic('water')}Čerpadlo</h3><div class="pp"><p>Poběží samo. Slyšet ho bude všude, tak u něj nestůj.</p></div>`,
                  [['check', 'Pustit', 'odčerpá zatopenou komoru', () => P.cerpej(G)]]
                )
              : ui.toast('Nejde proud. Nejdřív agregát', 'bolt', -1)
        };
  if (/^o\d/.test(k)) {
    const o = DRUHY_P[q.d].obch;
    return !o || pz.vo || q.cerpa
      ? null
      : {
          ic: 'water',
          l: o.cs,
          c: 'p l',
          f: () => okenko(ui, k, `<h3>${ic('water')}${o.cs}</h3>`, [['check', 'Pustit vodu pryč', o.tx, () => void P.obejdi(G, k)]])
        };
  }
  if (k !== 'srdce') return null;
  if (pz.vo && !pz.sr && !pz.sv)
    return { ic: 'star', l: DRUHY_P[q.d].jm[2], c: 'e', y: 2.4, f: () => ui.toast('Je tu tma. Nejdřív nahoď agregát', 'bulb', -1) };
  if (pz.vo && !pz.sr) return { ic: 'star', l: DRUHY_P[q.d].jm[2], c: 'p l', y: 2.4, f: () => nalez(ui) };
  return null;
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
      `<h3>${ic('star')}${D.srdce.cs}</h3><div class="pp pdn"><p>${P.srdceTx(G.c, q.d)}</p><div class="m">${got.map(s => `<span ${T(it(s).cs, '')}>${im(s.i)}${s.n > 1 ? s.n + '×' : ''}</span>`).join('')}</div></div>`,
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
    dej = (k: string) => {
      const m = cinDole(ui, k),
        b = m && vid(k),
        kde = b && P.mistoU(F, k);
      if (m && b && kde) L.push({ k: 'pz' + k, p: [b[0], F.y + (m.y || 1.8), b[1]], ic: m.ic, c: m.c, l: m.l, f: r => G.act([kde], false, m.f, r) });
    };
  for (const k of ['z0', 'z1', 'z2', 'stroj', 'cerp', ...P.obchvaty(F), 'srdce']) dej(k);
  if (!dnes('lazen'))
    for (const p of P.bazeny(F, pz)) {
      const r = F.rooms[p.room];
      if ((G.visRooms.has(r.id) || r.seen) && Math.hypot(p.x - me.px, p.z - me.pz) < 16)
        L.push({
          k: 'baz' + p.x + ',' + p.z,
          p: [p.x, F.y + (p.k === 'p_bazenek' ? 1.3 : 2), p.z],
          ic: 'bubliny',
          c: 'p l',
          l: 'Vykoupat se',
          f: r => G.act(dlazdiceVeci(p), true, () => P.koupel(G), r)
        });
    }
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
.pdk{width:min(980px,calc(var(--vw)*92))}.pdk header{display:flex;align-items:center;gap:14px;margin:0 34px 12px 0}.pdk header .tabs{margin:0 0 0 auto}.pdk h2{margin:0}.pdk header span{font:15px 'PT Mono';color:var(--t2)}
.pdm{position:relative;max-height:62vh;margin:0 auto;border-radius:4px;background:radial-gradient(ellipse at 50% 45%,#1d1a14,#0b0a08 78%);box-shadow:inset 0 0 0 1px #0009,inset 0 0 90px #000c;overflow:hidden}.pdm svg{position:absolute;inset:0;width:100%;height:100%}.pdm .ob path{stroke:var(--la);stroke-width:.55;stroke-linejoin:round;fill:var(--la);opacity:.34}
.pdm .mi{transition:filter .15s}.pdm.na{cursor:pointer}.pdm.na .mi:hover{filter:brightness(1.32)}.pdm .pdc,.pdm .cil{pointer-events:none;fill:none;stroke:var(--zar2);stroke-width:.34;stroke-linecap:round;stroke-linejoin:round}.pdm .pdc{stroke-dasharray:.02 .92;stroke-width:.4}
.pdm>span svg{position:static;width:1em;height:1em}.pdm>.skrz{pointer-events:none}.pdm>span[data-k]{cursor:pointer;transition:transform .12s}.pdm>span[data-k]:hover{transform:translate(-50%,-50%) scale(1.18);z-index:3}
.pdm>span{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#14120dee;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #fff2;color:#b8ad90;font-size:16px}.pdm>span.t{background:var(--zar);color:#1a140a}.pdm>span.mrk{z-index:4;animation:pdmrk .45s 4 alternate}@keyframes pdmrk{to{transform:translate(-50%,-50%) scale(1.45);box-shadow:0 0 0 5px #ffb34766,0 0 26px #ffb347}}.pdm>span.h{color:var(--dobre)}.pdm>span.ja{background:#e9e2cd;color:#1b1710;box-shadow:0 0 0 3px #e9e2cd44,0 0 18px #e9e2cd66;z-index:2}
.pdk footer{display:flex;flex-wrap:wrap;gap:8px 20px;margin:12px 0 0;font:15px 'PT Mono';color:var(--t2)}.pdk footer span{display:flex;gap:7px;align-items:center}.pdk footer .h{color:var(--dobre)}.pdk footer .d{margin-left:auto}
.pdb{display:grid;gap:7px;padding:4px 12px 12px;min-width:230px}.pdb .bt{display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-items:center;text-align:left;height:auto;padding:9px 13px}.pdb .bt .i{grid-row:span 2;font-size:20px}.pdb .bt b{font:400 16px 'Russo One'}.pdb .bt small{font:13px 'PT Mono';opacity:.8}.pdb .bt b:last-child{grid-row:span 2}
.pdn{max-width:320px}.pdn .m{display:flex;gap:10px;margin-top:8px}.pdn .m img,.pdn .m .im{width:44px;height:44px}
@media(max-width:1000px){#podp{top:calc(70px + var(--st));gap:7px;padding:5px 6px 5px 10px;font-size:13px}#podp b{font-size:14px}#podp .co{display:none}}
`;
