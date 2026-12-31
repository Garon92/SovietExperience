// POZOR, PROZRAZUJE: Moskva: okna hlavolamů ve věžích, ukazatel výstupu a obzor sedmi věží.
import type { Ui } from './ui';
import { el, ic } from './kit';
import { T } from './rozhovor';
import { S } from '../core/state';
import { hash, rng, clamp } from '../core/rng';
import { SPD } from '../game/units';
import { audio } from '../audio/audio';
import { CTVRTI_M, PATRO } from '../data/moskva';
import { oknaVeze, obrysVeze } from '../world/moskva-vez';

const barvaM = (c: number) => CTVRTI_M[c].svetlo;

// ═════════ ukazatel výstupu ═════════
export interface MericO {
  c: number;
  f: number;
  vys: number;
  hot: boolean[];
  cil: string;
  mer: [string, number] | null;
  maj: boolean;
}
/** Úzký sloupek patro po patře: kde hráč je, co má za sebou a kam až došel. */
export function mericVeze(o: MericO | null | false) {
  let e = document.getElementById('mvez');
  if (!o || SPD.sim) return void e?.remove();
  if (!e) {
    e = el('<div id="mvez"></div>');
    document.getElementById('hud')?.after(e);
  }
  const p = CTVRTI_M[o.c].p;
  e.style.setProperty('--b', barvaM(o.c));
  e.innerHTML = `<div class="mvs">${p
    .map((k, i) => {
      const zna = i <= o.vys;
      return `<i class="${i === o.f ? 'tu' : ''} ${o.hot[i] ? 'ok' : ''} ${zna ? '' : 'ne'}" ${T(i ? `${i}. ${zna ? PATRO[k].cs : 'patro'}` : 'Hala', zna ? PATRO[k].t : 'Tam jsi ještě nebyl.')}>${i === 9 ? ic('majak') : i === o.f ? ic(PATRO[k].ic) : ''}</i>`;
    })
    .reverse()
    .join(
      ''
    )}</div>${o.cil || o.mer ? `<div class="ci dk">${o.cil ? `<span>${o.cil}</span>` : ''}${o.mer ? `<b title=""><u style="width:${clamp(o.mer[1], 0, 100)}%"></u></b><small>${o.mer[0]}</small>` : ''}</div>` : ''}`;
}

/** Totéž na ulici: jen měřidlo toho, co tu škodí. */
export function mericUlice(o: { ic: string; mer: [string, number] } | null) {
  let e = document.getElementById('mul');
  if (!o || SPD.sim) return void e?.remove();
  if (!e) {
    e = el('<div id="mul"></div>');
    document.getElementById('hud')?.after(e);
  }
  const p = Math.round(clamp(o.mer[1], 0, 100));
  if (e.dataset.p === String(p)) return;
  e.dataset.p = String(p);
  e.className = 'dk' + (p > 70 ? ' zle' : '');
  e.innerHTML = `${ic(o.ic)}<b><u style="width:${p}%"></u></b><small>${o.mer[0]}</small>`;
}

// ═════════ hodiny zevnitř ═════════
/** Hodiny z rubu: ručičky i číslice jsou obráceně. Vrátí true, když zvenku ukazují správně. */
export function hodinyOkno(
  ui: Ui,
  ted: number,
  /** hned, jak je čas správně: na doběhnutí stroje už nic nezávisí */ hned?: () => void
): Promise<boolean> {
  return new Promise(hotovo => {
    const cas = (m: number) =>
      `${Math.floor((((m % 720) + 720) % 720) / 60) || 12}:${String(Math.floor((((m % 60) + 60) % 60) / 5) * 5).padStart(2, '0')}`;
    let m = (hash('vezni' + S.seed) % 144) * 5,
      pokus = 0,
      konec = false;
    if (Math.abs(m - (ted % 720)) < 40) m = (m + 200) % 720;
    const cis = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'],
      e = ui.win(
        'hodiny',
        `<div class="mhod"><svg viewBox="-170 -170 340 340"><defs><radialGradient id="mhg"><stop offset="0" stop-color="#ffe9bd"/><stop offset=".62" stop-color="#f0c987"/><stop offset="1" stop-color="#8a5f2a"/></radialGradient></defs>
        <circle r="166" fill="#17130c"/><circle r="156" fill="url(#mhg)"/>
        <g transform="scale(-1 1)" fill="#2a1e10" font-family="Georgia,serif" font-weight="700" font-size="25" text-anchor="middle">${cis
          .map((c, i) => {
            const a = (i / 12) * Math.PI * 2;
            return `<text x="${Math.sin(a) * 124}" y="${-Math.cos(a) * 124 + 9}">${c}</text>`;
          })
          .join(
            ''
          )}${Array.from({ length: 60 }, (_, i) => `<rect x="-1.4" y="-152" width="${i % 5 ? 1.6 : 3.4}" height="${i % 5 ? 6 : 11}" transform="rotate(${i * 6})"/>`).join('')}
        <g class="rh"><path d="M-6 16L-4 -78L0 -90L4 -78L6 16Z"/></g><g class="rm"><path d="M-4 24L-2.6 -122L0 -134L2.6 -122L4 24Z"/></g></g>
        <g class="zub" fill="none" stroke="#3a2a14" stroke-width="7"><circle r="21" stroke-dasharray="7 6.2"/></g><circle r="8" fill="#17130c"/></svg>
        <div class="mhp"><div class="dk mht">${ic('clock')}<b>${cas(ted)}</b></div><div class="mhb"><button class="bt s" data-h="-60">−1 h</button><button class="bt s" data-h="60">+1 h</button><button class="bt s" data-h="-5">−5 min</button><button class="bt s" data-h="5">+5 min</button></div><p></p><button class="bt g" data-h="0">Pustit stroj</button></div></div>`
      ),
      h = e.querySelector('.rh') as SVGGElement,
      r = e.querySelector('.rm') as SVGGElement,
      zub = e.querySelector('.zub') as SVGGElement,
      p = e.querySelector('p') as HTMLElement,
      svg = e.querySelector('svg') as SVGSVGElement,
      kresli = () => {
        h.setAttribute('transform', `rotate(${(m / 720) * 360})`);
        r.setAttribute('transform', `rotate(${((m % 60) / 60) * 360})`);
        zub.setAttribute('transform', `rotate(${-m * 2})`);
      },
      posun = (d: number) => {
        // stroj už se rozběhl: ručičky drží on
        if (konec) return;
        m = (((m + d) % 720) + 720) % 720;
        kresli();
        audio.sfx('clank', { vol: 0.12, rate: 1.7 });
      },
      zavri = (v: boolean) => {
        if (konec) return;
        konec = true;
        clearInterval(hl);
        hotovo(v);
      },
      hl = setInterval(() => !e.isConnected && zavri(false), 300);
    kresli();
    // ručička se dá i táhnout; hodinová jde s ní jako na opravdových hodinách
    let tah = -1;
    const uhel = (ev: PointerEvent) => {
      const q = svg.getBoundingClientRect();
      return ((Math.atan2(-(ev.clientX - q.x - q.width / 2), -(ev.clientY - q.y - q.height / 2)) / (Math.PI * 2)) * 60 + 60) % 60;
    };
    svg.addEventListener('pointerdown', ev => {
      tah = uhel(ev);
      svg.setPointerCapture(ev.pointerId);
    });
    svg.addEventListener('pointermove', ev => {
      if (tah < 0) return;
      const u = uhel(ev);
      let d = u - tah;
      if (d > 30) d -= 60;
      if (d < -30) d += 60;
      if (Math.abs(d) < 5) return;
      posun(Math.sign(d) * Math.floor(Math.abs(d) / 5) * 5);
      tah = u;
    });
    svg.addEventListener('pointerup', () => (tah = -1));
    e.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('[data-h]') as HTMLElement;
      if (!b || konec) return;
      const d = +b.dataset.h!;
      if (d) return posun(d);
      const rozdil = Math.abs(((((m - ted) % 720) + 1080) % 720) - 360);
      if (rozdil <= 10) {
        audio.sfx('zvon', { vol: 0.7 });
        zub.classList.add('jede');
        p.textContent = 'Zvenku je to přesně.';
        konec = true;
        clearInterval(hl);
        hned?.();
        setTimeout(() => {
          hotovo(true);
          if (e.isConnected) ui.close();
        }, 900);
        return;
      }
      pokus++;
      audio.sfx('locked');
      // číslice jsou zrcadlově: kdo na to nepřišel, tomu to po druhém pokusu stroj ukáže
      p.textContent = pokus > 1 ? `Zvenku je to obráceně: teď ukazují ${cas(m)}.` : `Zvenku teď ukazují ${cas(m)}.`;
    });
  });
}

// ═════════ čtyři váhy ═════════
/** Kolikrát víc ukazuje ta, která lže: na malém závaží to skoro není poznat, na všech dohromady dělá půl kila. */
const NAVIC = 1.07;
const VKDE = ['u dveří', 'u sloupu', 'uprostřed', 'u okna'];
export const kdeVaha = (i: number) => VKDE[i];
/** Tři vážení a jedna lživá váha. Vrátí, co s ní hráč udělal. */
export function vahyOkno(ui: Ui, lze: number, vi: number): Promise<'nic' | 'vzit' | 'nechat'> {
  return new Promise(hotovo => {
    const r = rng(hash('vazeni' + S.seed)),
      zav = [1, 2, 5],
      na = new Set<number>([0]);
    let zbyva = 3,
      ma = false,
      konec = false,
      hl = 0;
    const cte: (number | null)[] = [null, null, null, null],
      e = ui.win('vahy', '<div class="mvah"></div>').firstElementChild as HTMLElement,
      kg = () => [...na].reduce((a, i) => a + zav[i], 0),
      cis = (v: number) => v.toFixed(1).replace('.', ','),
      zavri = (v: 'nic' | 'vzit' | 'nechat') => {
        if (konec) return;
        konec = true;
        clearInterval(hl);
        hotovo(v);
        if (e.isConnected) ui.close();
      },
      kresli = (msg = '') => {
        e.innerHTML = ma
          ? `<h2>${ic('vaha')}Tahle lže</h2><div class="mvv">${ciferník(lze)}</div><p>Na osm kilo závaží ukazuje o půl kila víc. Prodavač zbledl.</p><div class="op"><button class="o" data-v="vzit">${ic('note')}Schovat vážní lístek<small>důkaz proti Roze</small></button><button class="o" data-v="nechat">${ic('coin')}Nechat ji tu<small>400 ₽, lístek spálí</small></button></div>`
          : `<h2>${ic('vaha')}Jedna z nich lže</h2><div class="mvv">${[0, 1, 2, 3].map(ciferník).join('')}</div><div class="mvz">${zav
              .map(
                (k, i) =>
                  `<button class="zvm ${na.has(i) ? 'on' : ''}" data-z="${i}" style="--k:${0.72 + k * 0.07}"><b>${k}</b><small>kg</small></button>`
              )
              .join(
                ''
              )}<div class="dk pip">${[0, 1, 2].map(i => `<i class="${i < zbyva ? 'on' : ''}"></i>`).join('')}<span>${zbyva ? 'vážení' : 'dovážil[|a] jsi'.replace('[|a]', S.zena ? 'a' : '')}</span></div></div><p>${msg || (vi >= 0 ? `Ta ${VKDE[vi]}, říkala Káťa.` : 'Polož závaží a klepni na váhu.')}</p>`;
      },
      ciferník = (i: number) => {
        const v = cte[i],
          a = v == null ? -130 : -130 + (v / 10) * 260;
        return `<div class="va" data-i="${i}"><svg viewBox="-60 -60 120 128"><rect x="-34" y="40" width="68" height="18" rx="3" fill="#3a4a4e"/><rect x="-46" y="54" width="92" height="9" rx="3" fill="#24302f"/><circle r="55" fill="#51686a"/><circle r="49" fill="#efe6cc"/>${Array.from(
          { length: 11 },
          (_, k) => {
            const u = ((-130 + k * 26) * Math.PI) / 180;
            return `<text x="${Math.sin(u) * 37}" y="${-Math.cos(u) * 37 + 4}" text-anchor="middle" font-family="PT Mono" font-size="11" fill="#3a3020">${k}</text>`;
          }
        ).join(
          ''
        )}<path class="ru" d="M-2 10L0 -43L2 10Z" fill="#b8402a" style="transform:rotate(${a}deg)"/><circle r="4" fill="#2a2018"/></svg><b>${v == null ? '—' : cis(v) + ' kg'}</b>${ma ? '' : `<small>${VKDE[i]}</small><button class="bt s" data-l="${i}">Lže</button>`}</div>`;
      };
    kresli();
    hl = setInterval(() => !e.isConnected && zavri('nic'), 300) as unknown as number;
    e.addEventListener('click', ev => {
      const t = ev.target as HTMLElement,
        z = t.closest('[data-z]') as HTMLElement,
        l = t.closest('[data-l]') as HTMLElement,
        v = t.closest('[data-v]') as HTMLElement,
        i = t.closest('[data-i]') as HTMLElement;
      if (v) return zavri(v.dataset.v as 'vzit');
      if (z) {
        const k = +z.dataset.z!;
        if (na.has(k)) na.delete(k);
        else na.add(k);
        audio.sfx('clank', { vol: 0.35, rate: 1.2 - zav[k] * 0.09 });
        return kresli();
      }
      if (l) {
        if (+l.dataset.l! === lze) {
          ma = true;
          // prodavač na ni musí dát všechna závaží: teprve pod osmi kily je to vidět
          cte[lze] = Math.round(zav.reduce((a, k) => a + k, 0) * NAVIC * 10) / 10;
          audio.sfx('razitko');
          return kresli();
        }
        // špatně ukázaná váha: prodavač se urazí a všechno znovu, stojí to jen čas
        audio.sfx('locked');
        ui.G.pass(40);
        zbyva = 3;
        cte.fill(null);
        return kresli('Ta je poctivá. Prodavač si vyžádal omluvu a čaj.');
      }
      if (!i || ma) return;
      if (!zbyva) return kresli('Víc jich zvážit nedají. Ukaž na tu, která lže.');
      if (!na.size) return kresli('Prázdná váha nelže. Skoro nikdy.');
      zbyva--;
      const k = +i.dataset.i!,
        w = kg();
      cte[k] = Math.round((w * (k === lze ? NAVIC : 1) + (r() - 0.5) * 0.18) * 10) / 10;
      audio.sfx('clank', { vol: 0.5, rate: 0.8 });
      const cil = cte[k];
      cte[k] = null;
      kresli();
      requestAnimationFrame(() => {
        cte[k] = cil;
        const ru = e.querySelector(`[data-i="${k}"] .ru`) as SVGElement | null;
        if (ru) ru.style.transform = `rotate(${-130 + (cil! / 10) * 260}deg)`;
        const b = e.querySelector(`[data-i="${k}"] b`);
        if (b) b.textContent = cis(cil!) + ' kg';
      });
    });
  });
}

// ═════════ obzor sedmi věží ═════════
/** Věže zleva doprava tak, jak stojí při pohledu od severu. */
const ZLEVA = [5, 4, 3, 6, 2, 1, 0];
/** Noční obzor města: co svítí, to svítí. `nova` = která se právě rozsvěcí. */
export function obzorSvg(maj: Record<number, number>, o: { nova?: number; vysila?: boolean; jmena?: boolean } = {}): string {
  const r = rng(hash('obzor' + S.seed)),
    W = 1000,
    H = 600,
    zem = 506;
  let jmena = '',
    veze = '',
    paprsky = '',
    voda = '';
  ZLEVA.forEach((c, i) => {
    const X = 84 + i * 139 + (i % 2 ? 8 : -6),
      k = (i % 2 ? 2.35 : 2.62) - (c === 3 || c === 2 ? 0.12 : 0),
      sviti = !!maj[c],
      nova = o.nova === c,
      b = barvaM(c),
      telo = obrysVeze(c)
        .map(
          ([, w, , y0, y1]) =>
            `<rect x="${(X - (w * k) / 2).toFixed(1)}" y="${(zem - y1 * k).toFixed(1)}" width="${(w * k).toFixed(1)}" height="${((y1 - y0) * k + 1).toFixed(1)}"/>`
        )
        .join('');
    veze += `<g class="v${sviti ? ' sv' : ''}${nova ? ' nova' : ''}" style="--b:${b}"><g fill="${sviti ? '#1b1a18' : '#0c0f13'}">${telo}</g>`;
    if (sviti) {
      const L = oknaVeze(c, S.seed).filter(q => !q[5]),
        okna = L.filter((_, i) => L.length < 340 || (i * 7919) % L.length < 340)
          .map(
            ([x, y, , w, h]) =>
              `M${(X + (x - 13) * k).toFixed(1)} ${(zem - (y + h) * k).toFixed(1)}h${Math.max(1.6, w * k * 0.8).toFixed(1)}v${Math.max(2, h * k * 0.8).toFixed(1)}h-${Math.max(1.6, w * k * 0.8).toFixed(1)}z`
          )
          .join('');
      veze += `<path class="ok" d="${okna}" fill="#ffcf82"/>`;
      paprsky += `<g class="pa${nova ? ' nova' : ''}" style="--b:${b};--d:${(r() * -14).toFixed(1)}s;transform-origin:${X}px ${zem - 91 * k}px"><path d="M${X} ${zem - 91 * k}l-560 -62v110zM${X} ${zem - 91 * k}l560 -44v96z" fill="url(#mo${c})"/></g><circle class="za${nova ? ' nova' : ''}" cx="${X}" cy="${zem - 91 * k}" r="24" fill="url(#mz${c})"/>`;
      voda += `<path class="vo${nova ? ' nova' : ''}" d="M${X - 8} ${zem + 6}h16l7 78h-30z" fill="url(#mv${c})"/>`;
    }
    if (o.jmena !== false)
      jmena += `<text class="${sviti ? 'sv' : ''}" style="--b:${b}" x="${X}" y="${zem + 27}" text-anchor="middle">${CTVRTI_M[c].cs}</text>`;
    veze += '</g>';
  });
  // střechy domů pod věžemi
  let dom = '';
  for (let x = -10; x < W + 20;) {
    const w = r.f(18, 46),
      h = r.f(18, 52);
    dom += `M${x} ${zem + 4}v-${h.toFixed(0)}h${w.toFixed(0)}v${h.toFixed(0)}z`;
    x += w + r.f(-2, 5);
  }
  const hv = Array.from(
    { length: 130 },
    () =>
      `<circle cx="${r.f(0, W).toFixed(0)}" cy="${r.f(0, 380).toFixed(0)}" r="${r.f(0.4, 1.3).toFixed(1)}" opacity="${r.f(0.15, 0.75).toFixed(2)}"/>`
  ).join('');
  return `<svg class="mobz" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="mobn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d"/><stop offset=".68" stop-color="#121a26"/><stop offset=".84" stop-color="#27262a"/><stop offset="1" stop-color="#0a0b0d"/></linearGradient>${ZLEVA.map(
    c =>
      `<radialGradient id="mz${c}"><stop offset="0" stop-color="#fff7e0"/><stop offset=".25" stop-color="${barvaM(c)}" stop-opacity=".8"/><stop offset="1" stop-color="${barvaM(c)}" stop-opacity="0"/></radialGradient><radialGradient id="mo${c}" gradientUnits="userSpaceOnUse" cx="${84 + ZLEVA.indexOf(c) * 139}" cy="280" r="540"><stop offset="0" stop-color="${barvaM(c)}" stop-opacity=".5"/><stop offset="1" stop-color="${barvaM(c)}" stop-opacity="0"/></radialGradient><linearGradient id="mv${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${barvaM(c)}" stop-opacity=".42"/><stop offset="1" stop-color="${barvaM(c)}" stop-opacity="0"/></linearGradient>`
  ).join('')}</defs><rect width="${W}" height="${H}" fill="url(#mobn)"/><g fill="#dfe8f4">${hv}</g>
  <path d="M612 ${zem}l4 -150l3 -66h2l3 66l4 150z" fill="#0d1117"/>${o.vysila ? `<circle class="bl" cx="620" cy="${zem - 214}" r="3.4" fill="#ff6a4a"/><circle class="bl" cx="620" cy="${zem - 150}" r="2.4" fill="#ff6a4a"/>` : ''}
  ${paprsky}${veze}<path d="${dom}" fill="#090b0e"/><rect y="${zem + 4}" width="${W}" height="${H - zem}" fill="#0a0d12"/>${voda}<rect y="${zem + 4}" width="${W}" height="${H - zem}" fill="url(#mobn)" opacity=".3"/>${jmena}</svg>`;
}
/** Obzor přes celou obrazovku a jedna věta. Klepnutí nebo klávesa jde dál. */
export function panorama(ui: Ui, o: { nova?: number; t: string }): Promise<void> {
  if (SPD.sim) return Promise.resolve();
  return new Promise(hotovo => {
    const G = ui.G,
      mode = G.mode,
      e = el(
        `<div id="mpan">${obzorSvg(S.mos?.maj || {}, { nova: o.nova, vysila: !!S.mos?.byl.ostankino })}<p>${o.t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (S.zena ? b : a))}</p></div>`
      ),
      t0 = performance.now();
    let zavreno = false;
    if (G.mode === 'volno') G.mode = 'okno';
    document.getElementById('ui')!.append(e);
    requestAnimationFrame(() => e.classList.add('on'));
    if (o.nova != null) setTimeout(() => audio.sfx('zvon', { vol: 0.35 }), 1500);
    const pryc = (ev?: Event) => {
      // časovač se ozve i po ručním zavření: to už může být otevřené jiné okno
      if (zavreno || performance.now() - t0 < 1500) return;
      zavreno = true;
      ev?.stopPropagation();
      removeEventListener('keydown', pryc, true);
      e.classList.remove('on');
      if (G.mode === 'okno' && mode === 'volno') G.mode = 'volno';
      setTimeout(() => {
        e.remove();
        hotovo();
      }, 600);
    };
    e.addEventListener('click', pryc);
    addEventListener('keydown', pryc, true);
    setTimeout(pryc, 11000);
  });
}

export const MOSCSS = `
#mvez{position:absolute;right:12px;top:calc(262px + var(--st));display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;z-index:9}
#mvez .mvs{display:flex;flex-direction:column;gap:3px;padding:5px;background:#0b0b08b0;border-radius:4px;pointer-events:auto}
#mvez .mvs i{display:grid;place-items:center;width:22px;height:13px;border-radius:2px;background:#3a3425;font-size:11px;color:var(--t1);transition:.3s}
#mvez .mvs i.ne{background:#1d1b14}#mvez .mvs i.ok{background:#6d5a30}#mvez .mvs i.tu{height:22px;background:var(--zar);color:#1a1408;box-shadow:0 0 12px #ffb45488;font-size:15px}
#mvez .mvs i:first-child{height:18px;font-size:13px}#mvez .mvs i:first-child.ok{background:var(--b);color:#12100a;box-shadow:0 0 14px var(--b)}
#mvez .ci{max-width:190px;padding:6px 9px;font:14px 'PT Mono';line-height:1.15;color:var(--t1);text-align:right}#mvez .ci b{display:block;height:6px;margin-top:5px;background:#0009;border-radius:3px;overflow:hidden}#mvez .ci u{display:block;height:100%;background:linear-gradient(90deg,var(--zar),var(--zle));transition:width .25s}#mvez .ci small{color:var(--t3);font-size:12px}
@media(max-height:560px){#mvez{top:auto;bottom:calc(96px + var(--sb))}#mvez .mvs i{height:7px}#mvez .mvs i.tu{height:16px;font-size:11px}}
#mul{position:absolute;left:50%;top:calc(64px + var(--st));transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:6px 12px;pointer-events:none;z-index:9;font-size:18px;color:var(--t1)}#mul b{display:block;width:150px;height:8px;background:#0009;border-radius:4px;overflow:hidden}#mul u{display:block;height:100%;background:var(--zar);transition:width .2s}#mul.zle u{background:var(--zle)}#mul small{font:14px 'PT Mono';color:var(--t2)}
.mhod{display:flex;gap:26px;align-items:center;padding:8px 6px}.mhod>svg{width:min(400px,62vh);touch-action:none;cursor:grab;filter:drop-shadow(0 0 34px #ffb45455)}.mhp{display:flex;flex-direction:column;gap:14px;width:210px}.mht{display:flex;align-items:center;gap:10px;padding:10px 14px;font-size:22px;color:var(--zar)}.mht b{font:26px 'PT Mono'}.mhb{display:grid;grid-template-columns:1fr 1fr;gap:7px}.mhp p{min-height:42px;font:17px 'PT Sans Narrow';color:var(--t1);margin:0}.mhod .zub.jede{animation:mzub 1s linear infinite}@keyframes mzub{to{transform:rotate(360deg)}}
@media(max-width:700px){.mhod{flex-direction:column;gap:12px}.mhod>svg{width:min(300px,46vh)}.mhp{width:100%}}
.mvah h2{display:flex;align-items:center;gap:10px;font:24px 'Russo One';color:var(--t0);margin:2px 0 14px}.mvv{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}.va{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 10px 11px;width:152px;background:var(--kar);border-radius:5px;cursor:pointer;transition:.2s}.va:hover{background:#ffe0a022}.va svg{width:126px}.va .ru{transition:transform .8s cubic-bezier(.3,1.6,.5,1)}.va b{font:19px 'PT Mono';color:var(--t0)}.va small{color:var(--t3);font-size:13px}
.mvz{display:flex;gap:16px;align-items:flex-end;justify-content:center;margin:18px 0 8px}.zvm{transform:scale(var(--k));transform-origin:50% 100%;width:58px;height:62px;border:0;border-radius:8px 8px 5px 5px;background:linear-gradient(90deg,#4a4334,#8d7f5f 45%,#3d3628);color:#14110a;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 5px 9px #000a}.zvm b{font:23px 'Russo One'}.zvm.on{background:linear-gradient(90deg,#a8742a,#ffce80 45%,#8a5a1c);box-shadow:0 0 18px #ffb45477}
.pip{display:flex;align-items:center;gap:5px;padding:8px 12px;font:14px 'PT Mono';color:var(--t2)}.pip i{width:10px;height:10px;border-radius:50%;background:#2d2819}.pip i.on{background:var(--zar)}.mvah p{text-align:center;font:18px 'PT Sans Narrow';color:var(--t1);min-height:24px;margin:8px 0 4px}
@media(max-width:700px){.va{width:44%;padding:6px}.va svg{width:92px}.mvv{gap:8px}}
#mpan{position:absolute;inset:0;z-index:80;background:linear-gradient(#030408,#070a11 60%,#0a0d12);opacity:0;transition:opacity .6s;cursor:pointer}#mpan.on{opacity:1}#mpan .mobz{position:absolute;inset:0;width:100%;height:100%}#mpan p{position:absolute;left:0;right:0;bottom:calc(5vh + var(--sb));text-align:center;font:clamp(20px,2.6vw,34px) 'Russo One';color:var(--t0);text-shadow:0 2px 14px #000;margin:0;padding:0 20px}
.mobz text{font:700 17px 'PT Sans Narrow';letter-spacing:.04em;fill:#6b6a62}.mobz text.sv{fill:var(--b)}.mobz .ok{opacity:.92}.mobz .nova .ok{animation:mokn 2.6s 1.1s both}.mobz .za.nova,.mobz .pa.nova,.mobz .vo.nova{animation:mroz 1.4s 1.5s both}.mobz .pa{animation:mkuz 14s var(--d) ease-in-out infinite alternate;mix-blend-mode:screen}.mobz .pa.nova{animation:mroz 1.4s 1.5s both,mkuz 14s ease-in-out infinite alternate}.mobz .bl{animation:mbl 2.4s infinite}
@keyframes mokn{from{opacity:0;clip-path:inset(100% 0 0 0)}to{opacity:.92;clip-path:inset(0 0 0 0)}}@keyframes mroz{from{opacity:0}40%{opacity:1}to{opacity:.95}}@keyframes mkuz{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}@keyframes mbl{0%,60%{opacity:1}80%{opacity:.15}}
@media(prefers-reduced-motion:reduce){.mobz *,.mhod .zub.jede{animation:none!important}}
`;
