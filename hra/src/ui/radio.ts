// Rádio a kazety: ladicí stupnice se čtrnácti stanicemi, magické oko a polička na nálezy.
import type { Ui } from './ui';
import { S, clamp } from '../core/state';
import { ic } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { STANICE } from '../data/radio';
import { KRAJ } from '../data/kraje';
import { ladim, prehravac, prijimac, signal, zachyt, zpravy, zpravyDnes } from '../game/radio';

export const RADCSS = `
.rdi{width:min(1060px,calc(100vw - 60px));display:grid;gap:14px}.rdi>h2{font-size:24px;color:#f3e4b0;display:flex;gap:10px;align-items:center}.rdi>h2 small{font:15px 'PT Mono';color:#a99a72;margin-left:auto;letter-spacing:0;padding-right:44px}
.rdi .rbd{position:relative;height:276px;border-radius:12px;background:repeating-linear-gradient(90.6deg,rgba(20,8,2,.16) 0 2px,transparent 2px 6px,rgba(255,190,120,.035) 6px 9px),linear-gradient(#6a3f24,#4a2a17 55%,#33190c);box-shadow:inset 0 2px 0 rgba(255,214,160,.28),inset 0 -12px 26px rgba(0,0,0,.5),0 16px 34px rgba(0,0,0,.5)}
.rdi .rbd:before{content:'';position:absolute;inset:12px;border-radius:7px;border:2px solid #b89a5c;opacity:.75;pointer-events:none}
.rdi .rrp{position:absolute;left:28px;top:28px;bottom:28px;width:172px;border-radius:5px;background:repeating-linear-gradient(45deg,#b59c6c 0 2px,#8d774c 2px 4px),#a08859;box-shadow:inset 0 0 22px rgba(30,14,0,.75),0 0 0 2px #2a1509}.rdi .rrp b{position:absolute;left:12px;bottom:12px;font:19px 'Russo One';color:#e8d49a;background:#5b1712;padding:2px 9px;border-radius:2px;box-shadow:0 1px 3px #000}
.rdi .rst{position:absolute;left:222px;right:166px;top:28px;height:150px;border-radius:5px;background:linear-gradient(#17130c,#241c10);box-shadow:inset 0 0 26px #000,0 0 0 2px #2a1509,0 0 0 4px #b89a5c;overflow:hidden;cursor:ew-resize;touch-action:none}
.rdi .rza .rst{background:radial-gradient(ellipse at 50% 120%,#ffd98a 0,#e8a63e 34%,#a8641c 74%,#6e3c10);box-shadow:inset 0 0 30px rgba(60,24,0,.8),0 0 0 2px #2a1509,0 0 0 4px #b89a5c,0 0 34px rgba(255,170,60,.3)}
.rdi .rst:after{content:'';position:absolute;inset:0;background:linear-gradient(172deg,rgba(255,255,255,.2),transparent 34%);pointer-events:none}
.rdi .rsn{position:absolute;top:0;bottom:0;width:0;border:0;background:none;padding:0}.rdi .rsn i{position:absolute;left:-1px;width:2px;top:62px;height:26px;background:#5a4a2c}.rdi .rsn b{position:absolute;left:0;transform:translateX(-50%);top:40px;font:12.4px 'Russo One';letter-spacing:0;color:#6d5c3a;white-space:nowrap}.rdi .rsn:nth-child(even) b{top:94px}
.rdi .rza .rsn i{background:#4a2206}.rdi .rza .rsn b{color:rgba(74,34,6,.5)}.rdi .rza .rsn.rzn b{color:#3d1a04}.rdi .rza .rsn.rte b{color:#8c1408}.rdi .rza .rsn.rte i{background:#8c1408}
.rdi .rsn em{position:absolute;left:-26px;width:52px;top:26px;bottom:26px}
.rdi .rpr{position:absolute;left:14px;right:14px;top:75px;height:1px;background:rgba(60,28,4,.6)}
.rdi .rje{position:absolute;top:8px;bottom:8px;width:3px;margin-left:-1.5px;background:linear-gradient(90deg,#d8301a,#ff6a4a);box-shadow:0 0 9px rgba(255,70,30,.8);border-radius:2px;pointer-events:none;z-index:2}.rdi .rvy .rje{background:#6a2418;box-shadow:none}
.rdi .rpd{position:absolute;left:222px;right:166px;bottom:28px;height:46px;display:flex;align-items:center;gap:12px;color:#f0dca6;font:17px 'PT Sans Narrow'}.rdi .rpd .kh{font:17px 'PT Mono';color:#ffcf74;min-width:82px}.rdi .rpd .kd{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rdi .rpd .bt{min-height:38px;padding:4px 13px}
.rdi .rok{position:absolute;right:52px;top:30px;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle,#0b0f0a 0 24%,transparent 25%),conic-gradient(from calc(180deg - var(--z)*1deg),#0b2a14 0 calc(var(--z)*2deg),#5dff9a 0);box-shadow:0 0 0 4px #1c1108,0 0 0 6px #b89a5c,0 0 18px rgba(80,255,150,.35);transition:none}.rdi .rvy .rok{background:radial-gradient(circle,#0b0f0a 0 24%,#0f1c12 25%);box-shadow:0 0 0 4px #1c1108,0 0 0 6px #b89a5c}
.rdi .rkn{position:absolute;right:44px;bottom:30px;width:82px;height:82px;border-radius:50%;border:0;cursor:pointer;background:repeating-conic-gradient(#201610 0 6deg,#3a2a1c 6deg 12deg);box-shadow:0 5px 12px rgba(0,0,0,.65)}.rdi .rkn:before{content:'';position:absolute;inset:10px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#f0dfb4,#a98d58 46%,#5f4a26)}.rdi .rkn:after{content:'';position:absolute;left:50%;top:13px;width:4px;height:17px;margin-left:-2px;border-radius:2px;background:#5b1712;transform-origin:50% 28px;transform:rotate(var(--r,-120deg));transition:transform .25s}
.rdi .rpo{display:grid;grid-template-columns:repeat(7,1fr);gap:9px;padding:12px 12px 15px;border-radius:6px;background:linear-gradient(#2c1c10,#3d2716);box-shadow:inset 0 6px 16px rgba(0,0,0,.6),inset 0 -5px 0 #59371d}
.rdi .rkz{position:relative;aspect-ratio:1.58;border:0;border-radius:5px;background:linear-gradient(#34322f,#1d1c1a);box-shadow:inset 0 0 0 1px #55514a,0 3px 7px rgba(0,0,0,.6);cursor:pointer;padding:0;overflow:hidden}.rdi .rkz .rna{position:absolute;left:7%;right:7%;top:8%;height:66%;border-radius:3px;background:linear-gradient(#f0e6c8 0 64%,var(--b) 64%);color:#2a2116;font:14px/1.05 'PT Sans Narrow';text-align:left;padding:5px 7px}.rdi .rkz .rna small{display:block;font-size:12px;opacity:.72;margin-top:1px}
.rdi .rkz .rkc{position:absolute;left:27%;right:27%;top:47%;height:20%;border-radius:20px;background:#171513;display:flex;justify-content:space-between;align-items:center;padding:0 5%}.rdi .rkz .rkc i{width:0;padding:0 0 0;height:70%;aspect-ratio:1;border-radius:50%;background:conic-gradient(#e9e2cc 0 20deg,#2b2925 20deg 120deg,#e9e2cc 120deg 140deg,#2b2925 140deg 240deg,#e9e2cc 240deg 260deg,#2b2925 260deg);width:auto}.rdi .rkz.rhj .ok i{animation:rdt 2.4s linear infinite}.rdi .rkz.rhj{box-shadow:0 0 0 2px #ffcf5e,0 0 20px rgba(255,200,90,.45)}.rdi .rkz:hover .rna{filter:brightness(1.08)}
.rdi .rkz.rch{cursor:default;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1px rgba(255,220,170,.1)}.rdi .rkz.rch:after{content:'?';position:absolute;inset:0;display:grid;place-items:center;font:26px 'Russo One';color:rgba(255,226,170,.2)}
@keyframes rdt{to{transform:rotate(360deg)}}
@media(max-width:760px){.rdi .rrp{display:none}.rdi .rst,.rdi .rpd{left:26px}.rdi .rpo{grid-template-columns:repeat(4,1fr)}.rdi .rsn b{font-size:11px}}
`;
const PORADI = Object.keys(STANICE).sort((a, b) => STANICE[a].x - STANICE[b].x);
let poloha = 50;
export function radioOkno(ui: Ui) {
  const G = ui.G,
    ho = ui.win('radio', '<div class="rdi"></div>').firstElementChild as HTMLElement;
  let hlaska = '';
  const mam = () => prijimac(G),
    pas = () => prehravac(G),
    /** nejbližší stanice a jak přesně je naladěná */
    na = (x: number): [string, number] => {
      const k = PORADI.reduce((a, b) => (Math.abs(STANICE[b].x - x) < Math.abs(STANICE[a].x - x) ? b : a));
      return [k, clamp(1.25 - Math.abs(STANICE[k].x - x) / 2.1, 0, 1)];
    },
    hraje = () => audio.hraje;
  const h0 = hraje();
  if (h0?.co === 'stanice') poloha = STANICE[h0.id].x;
  const kresli = () => {
    const on = hraje()?.co === 'stanice',
      [k, p] = na(poloha),
      s = signal(G, k),
      sila = on ? s.s * p : 0,
      Z = S.stanice || [],
      P = S.pasky || [],
      kz = hraje()?.co === 'kazeta' ? hraje()!.id : '';
    ho.innerHTML = `<h2>${ic('radio')} RÁDIO A KAZETY<small>${Z.length}/14 stanic · ${P.length}/14 kazet</small></h2>
    <div class="rbd ${on ? 'rza' : 'rvy'}"><div class="rrp"><b>МАЯК</b></div>
      <div class="rst"><div class="rpr"></div>${PORADI.map(
        q =>
          `<button class="rsn ${Z.includes(q) ? 'rzn' : ''} ${on && q === k && sila > 0.12 ? 'rte' : ''}" style="left:${3 + STANICE[q].x * 0.94}%" data-st="${q}"><i></i><b>${STANICE[q].ru}</b><em ${T(
            STANICE[q].cs,
            `${KRAJ[q].cs} · ${STANICE[q].khz} kHz`,
            [['signál', Math.round(signal(G, q).s * 100) + ' %', signal(G, q).s > 0.45 ? 1 : -1], ...signal(G, q).rad],
            zpravyDnes(q) ? 'dnešní zprávy už znáš' : 'čistý signál přinese dnešní ceny'
          )}></em></button>`
      ).join('')}<div class="rje" style="left:${3 + poloha * 0.94}%"></div></div>
      <div class="rpd">${podlozka(on, k, p, sila)}</div>
      <div class="rok" style="--z:${Math.round(150 - sila * 146)}" ${T('Magické oko', 'Čím užší tmavá výseč, tím čistší signál.', [['signál', Math.round(sila * 100) + ' %']])}></div>
      <button class="rkn" data-kn="1" style="--r:${on ? 40 : -130}deg" ${T(on ? 'Vypnout' : 'Zapnout', 'Hraje dál, i když okno zavřeš.')}></button></div>
    <div class="rpo">${PORADI.map(q => {
      const x = STANICE[q],
        ma = P.includes(q);
      return ma
        ? `<button class="rkz ${kz === q ? 'rhj' : ''}" style="--b:${x.b}" data-kz="${q}" ${T(x.kazeta, x.kdo, [['kraj', KRAJ[q].cs]], pas() ? (kz === q ? 'vypnout' : 'pustit') : 'chce to magneťák')}><div class="rna">${x.kazeta}<small>${x.kdo}</small></div><div class="rkc"><i></i><i></i></div></button>`
        : `<div class="rkz rch" ${T('Chybějící kazeta', 'Najdeš ji v bytech a u lidí.', [['kraj', KRAJ[q].cs]])}></div>`;
    }).join('')}</div>`;
  };
  const podlozka = (on: boolean, k: string, p: number, sila: number) => {
    if (!mam()) return `<span class="kd">${ic('radio')} Bez rádia nic neslyšíš. Leží v bytech, nebo ho sestav na ponku.</span>`;
    if (!on) return `<span class="kd">Otoč knoflíkem</span>`;
    const khz = Math.round(interp(poloha));
    if (sila < 0.12) return `<span class="kh">${khz} kHz</span><span class="kd">${p > 0.3 ? 'Moc daleko. Zkus to v noci.' : 'Jen šum'}</span>`;
    return `<span class="kh">${khz} kHz</span><span class="kd">${hlaska || STANICE[k].cs + (sila < 0.45 ? ' · špatně slyšet' : '')}</span>${
      sila >= 0.45 && !zpravyDnes(k)
        ? `<button class="bt s" data-zp="${k}" ${T('Zprávy a hudba', 'Dnešní ceny ve třech městech a co se tam stalo.', [['čas', '15 min']])}>${ic('sound')}Zprávy</button>`
        : ''
    }`;
  };
  const interp = (x: number) => {
    const i = Math.max(
        1,
        PORADI.findIndex(q => STANICE[q].x >= x)
      ),
      a = STANICE[PORADI[i - 1]],
      b = STANICE[PORADI[Math.min(13, i)]];
    return b === a ? a.khz : a.khz + (b.khz - a.khz) * clamp((x - a.x) / (b.x - a.x), 0, 1);
  };
  /** Pošle do reproduktoru, co je na stupnici. */
  const pust = () => {
    const [k, p] = na(poloha),
      s = signal(G, k).s * p;
    ladim(k, p);
    audio.stanice(k, s);
    if (s >= 0.45 && zachyt(G, k)) hlaska = STANICE[k].cs + ' · nová stanice';
  };
  const zapni = () => {
    if (!mam()) return void audio.sfx('locked', { vol: 0.4 });
    pust();
  };
  kresli();
  // ladění: tažení po stupnici, kolečko, klepnutí na město dotáhne přesně
  const naLadit = (ev: PointerEvent) => {
    const r = ho.querySelector('.rst')!.getBoundingClientRect(),
      x = clamp((((ev.clientX - r.left) / r.width) * 100 - 3) / 0.94, 0, 100),
      [k, p] = na(x);
    poloha = p > 0.98 ? STANICE[k].x : x;
    hlaska = '';
    if (hraje()?.co === 'stanice') pust();
    else if (mam()) zapni();
    kresli();
  };
  let tah = false;
  ho.addEventListener('pointerdown', ev => {
    if (!(ev.target as HTMLElement).closest('.rst')) return;
    ev.stopPropagation();
    if (!mam()) return void audio.sfx('locked', { vol: 0.4 });
    tah = true;
    naLadit(ev);
  });
  const pohyb = (ev: PointerEvent) => {
      if (!ho.isConnected) return konec();
      if (tah) naLadit(ev);
    },
    pust2 = () => (tah = false),
    konec = () => {
      removeEventListener('pointermove', pohyb);
      removeEventListener('pointerup', pust2);
    };
  addEventListener('pointermove', pohyb);
  addEventListener('pointerup', pust2);
  ho.addEventListener(
    'wheel',
    ev => {
      if (!(ev.target as HTMLElement).closest('.rbd') || !mam()) return;
      ev.preventDefault();
      poloha = clamp(poloha + Math.sign(ev.deltaY) * 0.7, 0, 100);
      hlaska = '';
      if (hraje()?.co === 'stanice') pust();
      kresli();
    },
    { passive: false }
  );
  ho.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement;
    let x: HTMLElement;
    if (q('[data-kn]')) {
      audio.sfx('click');
      hlaska = '';
      if (hraje()?.co === 'stanice') audio.stanice(null);
      else zapni();
      return kresli();
    }
    if ((x = q('[data-zp]'))) {
      hlaska = zpravy(G, x.dataset.zp!);
      audio.sfx('paper', { vol: 0.4 });
      return kresli();
    }
    if ((x = q('[data-kz]'))) {
      const k = x.dataset.kz!;
      if (!pas()) {
        audio.sfx('locked', { vol: 0.4 });
        return void ui.toast('Chce to magneťák', 'music', -1);
      }
      audio.sfx('click');
      if (hraje()?.co === 'kazeta' && hraje()!.id === k) audio.kazeta(null);
      else audio.kazeta(k, () => ho.isConnected && kresli());
      return kresli();
    }
  });
  ui.po = konec;
}
