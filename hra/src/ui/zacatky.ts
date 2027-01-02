// Jiné začátky na obrazovce: titulek první noci, sestup z oběžné dráhy a okno, kde se vybírá, co s sebou.
import type { Ui } from './ui';
import type { Game } from '../game/game';
import { S } from '../core/state';
import { clamp } from '../core/rng';
import { ic, itm } from './kit';
import { mk } from '../core/state';
import { audio } from '../audio/audio';
import { Orbita } from '../world/orbita';
import { ZAC, type Nalozit, type Zacatek } from '../data/zacatky';
import { letDolu, titulek, vyberOkno } from '../game/zacatky';
const cekej = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
/** Klepnutí nebo Escape zkrátí čekání na nejmenší možné. */
function preskoc(e: HTMLElement) {
  let hotovo = () => {};
  const k = (ev: Event) => {
    if (ev.type === 'keydown' && !['Escape', ' ', 'Enter'].includes((ev as KeyboardEvent).key)) return;
    ev.stopPropagation();
    ev.preventDefault();
    hotovo();
  };
  e.addEventListener('pointerdown', k);
  addEventListener('keydown', k, true);
  return {
    na: (ms: number) =>
      new Promise<void>(r => {
        const t = setTimeout(r, ms);
        hotovo = () => (clearTimeout(t), r());
      }),
    pryc: () => removeEventListener('keydown', k, true)
  };
}
// ——— titulek ———
titulek.f = async (_G, ru, cs, sub = '', ms = 3600) => {
  const e = document.createElement('div');
  e.className = 'ztit' + (/[А-я]/.test(ru) ? ' ru' : '');
  e.innerHTML = `<div><h1>${[...ru].map((c, i) => `<i style="animation-delay:${(0.15 + ((i * 5) % 9) * 0.07).toFixed(2)}s">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</h1><p>${cs}</p>${sub ? `<small>${sub}</small>` : ''}</div>`;
  document.body.append(e);
  const p = preskoc(e);
  await p.na(ms);
  p.pryc();
  e.classList.add('ven');
  await cekej(600);
  e.remove();
};
// ——— z oběžné dráhy dolů ———
letDolu.f = async (G: Game) => {
  const E = G.e as any,
    e = document.createElement('div');
  e.className = 'film zsest';
  e.innerHTML = '<div class="zpl"></div><div class="zok"></div><p class="v1"></p>';
  document.body.append(e);
  document.body.classList.add('kino');
  const p = preskoc(e),
    v = e.querySelector('p') as HTMLElement,
    rekni = (t: string) => {
      v.textContent = t;
      v.style.animation = 'none';
      void v.offsetWidth;
      v.style.animation = '';
    },
    svetlo = async (a: number, b: number, ms: number) => {
      const t0 = performance.now();
      for (;;) {
        const k = clamp((performance.now() - t0) / ms, 0, 1);
        G.e.fade.value = a + (b - a) * k;
        if (k >= 1) return;
        await cekej(16);
      }
    };
  let O: Orbita | null = null;
  try {
    O = new Orbita({ sviti: () => false, osady: [], ved: {}, kde: S.zac || S.city, zima: true, druz: null }, 12);
    E.film = O;
    requestAnimationFrame(() => e.classList.add('jo'));
    void svetlo(1, 0, 1800);
    audio.sfx('pipnuti', { vol: 0.3, rate: 0.7 });
    await p.na(1400);
    rekni('Dvě stě jedenáct dní.');
    audio.sfx('breath', { vol: 0.5 });
    await p.na(3400);
    rekni('Rádio mlčí a dole nic nesvítí.');
    audio.sfx('static', { vol: 0.35, rate: 0.7 });
    await p.na(3400);
    rekni('');
    // vstup do atmosféry
    e.classList.add('hori');
    audio.sfx('motor_nahoru', { vol: 0.7, rate: 0.5 });
    audio.sfx('wind', { vol: 0.9 });
    await p.na(2600);
    audio.sfx('dunivy_krok', { vol: 0.9 });
    await svetlo(0, 1, 500);
    e.classList.add('tma');
    await p.na(700);
    audio.sfx('explosion', { vol: 0.35, rate: 0.6 });
    await cekej(500);
  } finally {
    p.pryc();
    E.film = null;
    O?.dispose();
    G.e.fade.value = 1;
    document.body.classList.remove('kino');
    e.remove();
  }
};
// ——— co s sebou ———
const kresba: Record<string, (V: Nalozit[], n: number) => string> = {
  /** sáně na sněhu a na nich bedny */
  polar: (V, n) =>
    `<div class="zsan">${sloty(V, n)}<svg viewBox="0 0 600 70" preserveAspectRatio="none"><path d="M20 14H520q50 0 66-13" /><path d="M10 58H500q70 0 82-50"/><path class="t" d="M70 14v44M190 14v44M310 14v44M430 14v44"/></svg></div>`,
  vezeni: (V, n) => `<div class="zuzl">${sloty(V, n)}</div>`,
  /** vlak, jak vyjede: lokomotiva a za ní, co se připojí */
  vlak: (V, n) =>
    `<div class="zvla"><div class="lok">${LOK}</div>${[...Array(n)].map((_, i) => (V[i] ? `<div class="vgz jo">${VAG}<b>${ic(V[i].ic)}</b></div>` : `<div class="vgz">${VAG}</div>`)).join('')}<i></i></div>`,
  orbita: (V, n) => `<div class="zkap">${sloty(V, n)}</div>`
};
const sloty = (V: Nalozit[], n: number) => [...Array(n)].map((_, i) => `<b class="${V[i] ? 'jo' : ''}">${V[i] ? ic(V[i].ic) : ''}</b>`).join('');
const VAG = `<svg viewBox="0 0 200 84"><rect x="6" y="8" width="188" height="52" rx="3"/><path d="M0 60h200v7H0z"/><circle cx="38" cy="70" r="11"/><circle cx="66" cy="70" r="11"/><circle cx="134" cy="70" r="11"/><circle cx="162" cy="70" r="11"/></svg>`,
  LOK = `<svg viewBox="0 0 260 104"><path d="M70 30h168q12 0 12 12v28H70z"/><path d="M8 6h66v64H8z"/><path class="ok" d="M18 18h20v20H18zM44 18h20v20H44z"/><path d="M206 30V6h22v24zM150 30q0-14 16-14t16 14zM104 30V18h18v12zM0 70h260v8H0z"/><path d="M250 78l10 16h-36l8-16z"/><circle cx="32" cy="88" r="14"/><circle cx="92" cy="84" r="18"/><circle cx="136" cy="84" r="18"/><circle cx="180" cy="84" r="18"/><circle cx="222" cy="92" r="10"/><circle class="sv" cx="251" cy="46" r="7"/></svg>`;
vyberOkno.f = (G, z: Zacatek) =>
  new Promise(hotovo => {
    const ui = G.ui as unknown as Ui,
      V: Nalozit[] = [],
      w = (ui as any).win('zacatek', '<div class="zvy"></div>') as HTMLElement,
      e = (w.querySelector?.('.zvy') || document.querySelector('.zvy')) as HTMLElement;
    let konec = false,
      /** plno: tohle má jet místo něčeho, co hráč teprve ukáže */ misto: Nalozit | null = null;
    const bezLidi = () => z.id === 'vlak' && V.length >= z.n && !V.some(q => q.id === 'lide'),
      html = () =>
        `<h2>${misto ? `${misto.cs}. Co tu místo toho zůstane?` : z.vyber}</h2>${kresba[z.id](V, z.n)}<div class="zkr">${z.L.map(q => {
          const on = V.includes(q);
          return `<button class="${on ? (misto ? 'on ven' : 'on') : q === misto ? 'ce' : V.length >= z.n ? 'pl' : ''}" data-l="${q.id}"><em>${ic(q.ic)}</em><b>${q.cs}</b><small>${q.t}</small><span>${q.da.map(([i, n]) => itm(mk(i, n), '', 's')).join('')}</span>${on && misto ? `<u>${ic('exit')}Nechat tady</u>` : ''}</button>`;
        }).join('')}</div><button class="bt ${bezLidi() ? 'r' : 'g'} zok2" data-ok ${V.length < z.n || misto ? 'disabled' : ''}>${ic('check')}${
          misto ? 'Vyber, co tu zůstane' : V.length < z.n ? `Vyber ještě ${z.n - V.length}` : bezLidi() ? 'Odjet bez lidí' : HOTOVO[z.id]
        }</button>`,
      kresli = () => (e.innerHTML = html());
    kresli();
    e.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('[data-l],[data-ok]') as HTMLButtonElement;
      ev.stopPropagation();
      if (!b || b.disabled) return;
      if (b.dataset.ok != null) {
        konec = true;
        audio.sfx('zasek', { vol: 0.8 });
        ui.close();
        return hotovo(V);
      }
      const q = z.L.find(q => q.id === b.dataset.l)!,
        i = V.indexOf(q);
      // plno: hráč sám ukáže, co tu zůstane, nic nezmizí za něj
      if (misto) {
        if (i >= 0) V[i] = misto;
        misto = i >= 0 || q === misto ? null : q;
      } else if (i >= 0) V.splice(i, 1);
      else if (V.length >= z.n) misto = q;
      else V.push(q);
      audio.sfx(i >= 0 ? 'unplace' : z.id === 'vlak' ? 'zavora' : 'place', { vol: 0.7 });
      kresli();
    });
    // kdo okno zavře, může se k němu vrátit; nic se nerozhodlo
    const hlidej = setInterval(() => {
      if (konec) return clearInterval(hlidej);
      if ((ui as any).cur !== 'zacatek') {
        clearInterval(hlidej);
        hotovo(null);
      }
    }, 150);
  });
const HOTOVO: Record<string, string> = { polar: 'Uvázat a vyrazit', vezeni: 'Vzít a jít', vlak: 'Odpojit zbytek a jet', orbita: 'Vzít a jít' };
export const zacatekJe = (id: string) => !!ZAC[id];
export const ZACCSS = `
.ztit{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:#040404;color:#f4ead0;text-align:center;cursor:pointer;animation:ztin .5s}.ztit.ven{opacity:0;transition:opacity .6s}
.ztit:after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,#0000 0 2px,#0003 2px 3px),radial-gradient(circle,#0000 40%,#000b)}
.ztit h1{font:400 min(8.4vw,96px)/1 'Russo One';letter-spacing:.06em;color:var(--zar);margin:0;text-shadow:0 0 42px #ffb45466,0 0 4px #000}.ztit h1 i{font-style:normal;display:inline-block;opacity:0;animation:ztz 1.1s both steps(6)}
.ztit p{font:400 min(4vw,31px)/1.25 'PT Sans Narrow';margin:26px 0 0;opacity:0;animation:ztv 1.3s 1.1s both}.ztit small{display:block;margin-top:12px;font:17px 'PT Mono';color:#b6a67f;letter-spacing:.2em;text-transform:uppercase;opacity:0;animation:ztv 1.3s 1.8s both}
@keyframes ztin{from{opacity:0}}@keyframes ztz{0%{opacity:0}20%{opacity:.9}34%{opacity:.15}60%{opacity:1}72%{opacity:.4}to{opacity:1}}@keyframes ztv{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.zsest .v1{position:absolute;left:0;right:0;bottom:17vh;margin:0;text-align:center;font:400 min(5vw,38px)/1.2 'PT Sans Narrow';color:#f4ead0;text-shadow:0 2px 16px #000,0 0 3px #000;animation:zsv 3.3s both}@keyframes zsv{0%{opacity:0;transform:translateY(10px)}18%,80%{opacity:1;transform:none}to{opacity:0}}
.zsest .zok{position:absolute;inset:0;background:radial-gradient(ellipse 62% 78% at 50% 50%,#0000 72%,#050505f0 88%)}
.zsest .zpl{position:absolute;inset:-6%;opacity:0;background:radial-gradient(ellipse 60% 60% at 50% 108%,#fff3cf 0,#ffb347 18%,#ff5a1bdd 42%,#7a1a0888 66%,#0000 82%);mix-blend-mode:screen}
.zsest.hori .zpl{opacity:1;transition:opacity 1.9s;animation:zhor .11s infinite alternate}.zsest.hori{animation:ztr .09s infinite alternate}@keyframes zhor{from{transform:scale(1) translateY(6px)}to{transform:scale(1.06) translateY(-8px)}}@keyframes ztr{from{transform:translate(-3px,2px)}to{transform:translate(3px,-3px)}}.zsest.tma .zpl{opacity:0;transition:none}
.zvy{width:min(1010px,calc(100vw - 36px));max-height:92vh;overflow:auto;padding:24px 28px 26px;text-align:center}.zvy h2{font:27px 'Russo One';color:var(--zar);margin:0 0 14px}
.zkr{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;margin:18px 0 20px}.zkr button{display:grid;grid-template-columns:44px 1fr;grid-template-rows:auto auto 1fr;gap:1px 11px;text-align:left;padding:13px 14px;border-radius:6px;background:#0004;box-shadow:inset 0 0 0 1px var(--l2);transition:transform .16s,box-shadow .16s,opacity .16s}
.zkr em{grid-row:1/3;font-size:38px;color:var(--t3);align-self:center;line-height:0}.zkr b{font:18px 'Russo One';color:var(--t1)}.zkr small{font:16px 'PT Sans Narrow';color:var(--t2)}.zkr span{grid-column:1/3;display:flex;gap:6px;margin-top:10px;align-self:end}.zkr .it{width:58px;height:58px}
.zkr button:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1.5px var(--zar)}.zkr .on{background:#ffb4541f;box-shadow:inset 0 0 0 2px var(--zar),0 0 22px #ffb45433}.zkr .on em{color:var(--zar)}.zkr .pl{opacity:.62}.zkr .ce{box-shadow:inset 0 0 0 2px #e8dcc0,0 0 18px #e8dcc022}.zkr .ven{position:relative}.zkr u{position:absolute;right:9px;top:9px;font:15px 'PT Sans Narrow';text-decoration:none;color:#ffb0a0;background:#5a1c14;border-radius:3px;padding:2px 7px;display:flex;gap:5px;align-items:center}.zkr .ven:hover{box-shadow:inset 0 0 0 2px #d8604a}
.zok2{display:flex;min-width:300px;width:max-content;margin:0 auto;justify-content:center}.zok2:disabled{opacity:.5}
.zsan,.zuzl,.zkap{display:flex;gap:16px;justify-content:center;position:relative;padding:4px 0 0}.zsan{padding-bottom:44px}.zsan>svg{position:absolute;left:50%;bottom:0;width:600px;max-width:96%;height:52px;transform:translateX(-50%);fill:none;stroke:#8a6a44;stroke-width:7;stroke-linecap:round}.zsan>svg .t{stroke-width:5;stroke:#6b5236}
.zsan>b,.zuzl>b,.zkap>b{width:122px;height:78px;display:grid;place-items:center;font-size:44px;color:var(--t3);border-radius:5px;box-shadow:inset 0 0 0 2px var(--l2);border-style:dashed;border-width:0}
.zsan>b.jo{background:linear-gradient(#7d5c39,#4d3822);box-shadow:inset 0 0 0 3px #3a2a19,inset 0 0 0 5px #96744a,0 6px 14px #0008;color:#ffe2b0;animation:zpad .26s}
.zuzl>b{border-radius:46% 46% 40% 40%/58% 58% 40% 40%;height:92px}.zuzl>b.jo{background:radial-gradient(circle at 42% 30%,#8c7c5e,#4b412f 72%);color:#ffe2b0;box-shadow:0 7px 16px #0009;animation:zpad .26s}
.zkap>b{border-radius:50%;width:92px;height:92px}.zkap>b.jo{background:radial-gradient(circle at 38% 30%,#cfd3c8,#6e7268 70%);color:#20252a;box-shadow:0 0 0 5px #3d4038,0 6px 16px #0009;animation:zpad .26s}@keyframes zpad{from{transform:translateY(-22px);opacity:.2}}
.zvla{display:flex;align-items:flex-end;justify-content:center;gap:4px;position:relative;padding-bottom:7px}.zvla>i{position:absolute;left:4%;right:4%;bottom:0;height:5px;background:linear-gradient(90deg,#0000,#8a8272 12%,#8a8272 88%,#0000)}.zvla svg{display:block;width:100%;fill:#26231c;stroke:#6f6752;stroke-width:2.5}
.zvla .lok{width:252px;order:9}.zvla .lok .ok{fill:#ffb454}.zvla .lok .sv{fill:#ffe9b8;filter:drop-shadow(0 0 12px #ffdc8a)}.zvla .vgz{width:194px;position:relative;opacity:.28}.zvla .vgz.jo{opacity:1;animation:zvj .4s cubic-bezier(.2,.8,.3,1)}.zvla .vgz.jo svg{fill:#4a2f22;stroke:#a88458}.zvla .vgz.jo b svg{fill:currentColor;stroke:none;width:1em;margin:0 auto}.zvla .vgz b{position:absolute;left:0;right:0;top:12px;font-size:37px;color:#ffe2b0;line-height:0}@keyframes zvj{from{transform:translateX(-90px);opacity:0}}
@media(max-width:900px){.zvy{padding:12px}.zvy h2{font-size:20px;margin-bottom:6px}.zkr{grid-template-columns:repeat(2,1fr);gap:7px;margin:9px 0}.zkr button{padding:7px 9px}.zkr em{font-size:28px}.zkr .it{width:40px;height:40px}.zkr span{margin-top:4px}.zsan>b,.zuzl>b,.zkap>b{height:52px;width:74px;font-size:28px}.zkap>b{width:52px}.zvla .lok{width:150px}.zvla .vgz{width:114px}.zvla .vgz b{font-size:22px;top:7px}}
@media(prefers-reduced-motion:reduce){.zsest.hori,.zsest.hori .zpl{animation:none}}
`;
