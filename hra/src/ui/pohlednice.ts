// Pohlednice na obrazovce: nález, album, detail s posuvníkem tehdy a teď, hledání místa a vlastní fotka.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { SPD, wait } from '../game/units';
import { oddech } from '../game/oddech';
import { uvodTicho } from '../game/uvod';
import { S } from '../core/state';
import { mn } from '../core/rod';
import { casti, jeMale, jmenoCasti, kMestu } from '../data/mista';
import { prehravac } from '../game/radio';
import { hash } from '../core/rng';
import { KRAJ, KRAJE } from '../data/kraje';
import { KRAJOVA } from '../data/krajove';
import { POHLED, POHLEDY, pohMesto, type Pohled } from '../data/pohlednice';
import { POMER } from '../world/pohmista';
import { PohZed } from '../world/pohzed';
import { domov } from '../game/svet';
import { fk } from '../game/klice';
import { audio } from '../audio/audio';
import * as P from '../game/pohlednice';
import { fotky } from './foto';
import { el, ic, im } from './kit';
import { T } from './rozhovor';
export const POHCSS = `
.pvo{position:relative;display:block;aspect-ratio:3/2;background:#17150f;overflow:hidden}.pvo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.pvp{background:#efe6cf;box-shadow:0 1px 0 #fff8 inset,0 10px 34px #000c,0 2px 6px #0009;border-radius:2px}
#ui .pvw{background:none;border:0;box-shadow:none;max-width:none;overflow:visible;padding:0}
.pvn{display:grid;justify-items:center;gap:18px;perspective:1700px}
.pvq{position:relative;width:min(690px,calc(var(--vw)*92),calc((var(--vh)*100 - 170px)*1.5));aspect-ratio:3/2;transform-style:preserve-3d;transition:transform .85s cubic-bezier(.3,.7,.25,1);cursor:pointer;animation:pvq .75s cubic-bezier(.2,.8,.3,1) both}.pvq.ot{transform:rotateY(180deg)}
@keyframes pvq{from{transform:translateY(74vh) rotate(-19deg) scale(.5)}}
.pvq>div{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.pvq>.pvf{transform:rotateY(180deg);padding:14px}.pvf .pvo{width:100%;height:100%}
.pvb{display:grid;grid-template-columns:1.06fr 1fr;color:#33415e;padding:26px 26px 22px}.pvb>p{margin:0;padding:8px 24px 0 6px;border-right:1px solid #9b8f7499;font:italic 27px/1.36 'Bradley Hand','Segoe Print','Ink Free','PT Sans Narrow',cursive;transform:rotate(-1.4deg);transform-origin:0 0}
.pvb>div{position:relative;padding-left:22px;display:flex;flex-direction:column;justify-content:flex-end;gap:23px}.pvb>div>i{display:block;border-bottom:1px solid #9b8f74;font:italic 23px/1 'Bradley Hand','Segoe Print','Ink Free','PT Sans Narrow',cursive;padding-left:4px}.pvb>div>i:last-of-type{width:62%}
.pvz{position:absolute;right:0;top:0;width:86px;height:104px;border:4px dotted #efe6cf;background:var(--c);display:grid;place-items:center;align-content:space-evenly;box-shadow:inset 0 0 0 5px #f6efdc}.pvz .im,.pvz img{width:44px;height:44px;filter:sepia(.35) contrast(1.05)}.pvz svg{font-size:38px;color:#f6efdc}.pvz small{font:9px 'Russo One';letter-spacing:.09em;color:#f6efdc}
.pvu{position:absolute;right:50px;top:40px;width:94px;height:94px;border-radius:50%;border:2px solid #3b3350;outline:1px solid #3b3350;outline-offset:-9px;display:grid;place-items:center;align-content:center;color:#3b3350;opacity:.62;transform:rotate(-17deg);font:10px/1.35 'Russo One';text-align:center;letter-spacing:.05em}.pvu b{font-size:16px;font-weight:400}
.pvr{display:flex;gap:10px;align-items:center;opacity:0;transition:opacity .4s}.pvr.on{opacity:1}.pvr b{font:400 19px 'Russo One';color:var(--t0);text-shadow:0 2px 8px #000;margin-right:8px;letter-spacing:.03em}.pvr b small{color:var(--t3);font:15px 'PT Mono';margin-left:9px}
.pva{width:min(1080px,calc(var(--vw)*94));max-height:calc(var(--vh)*88);overflow:auto;padding:2px 6px 8px}.pva .hl{display:flex;align-items:center;gap:12px;margin-bottom:12px}.pva .hl h2{display:flex;align-items:center;gap:10px;font-size:21px}.pva .hl span{color:var(--t3);font:16px 'PT Mono'}
.pvag{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 20px}.pvak{min-width:0}.pvak.pmo{grid-column:1/-1}.pvak h3{font:400 14px 'Russo One';color:var(--t3);letter-spacing:.06em;display:flex;align-items:center;gap:8px;margin:0 0 6px}.pvak h3:after{content:'';flex:1;height:1px;background:var(--l1)}.pvak.on h3{color:var(--t1)}.pvak.cel h3{color:var(--zar2)}.pvak.cel h3:after{background:linear-gradient(90deg,var(--zar),#0000)}
.pvar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.pmo .pvar{grid-template-columns:repeat(9,minmax(0,1fr))}
.pvm{position:relative;display:block;width:100%;padding:4px;border-radius:2px;transition:transform .14s,filter .14s}.pvm.nic{background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l1)}.pvm.nic .pvo{background:none}.pvm.ma{background:#e8dfc6;box-shadow:0 3px 10px #000a}.pvm.ma:hover{transform:translateY(-3px) rotate(-1deg);filter:brightness(1.08);z-index:1}.pvm.ma:not(.par2) .pvo{filter:brightness(.72)}
.pvm .te{clip-path:polygon(59% 0,100% 0,100% 100%,41% 100%)}.pvm>svg{position:absolute;right:8px;bottom:8px;font-size:19px;color:var(--zar);filter:drop-shadow(0 1px 3px #000)}
.pvm.nova{box-shadow:0 0 0 2px var(--zar),0 0 22px color-mix(in srgb,var(--zar) 60%,transparent)}.pvm.nova .pvo{filter:none!important}.pvm>em{position:absolute;left:-5px;top:-8px;padding:2px 8px;border-radius:3px;background:var(--zar);color:#1c140a;font:400 12px 'Russo One';letter-spacing:.04em;transform:rotate(-6deg)}
.pvlet{position:fixed;z-index:60;padding:14px;pointer-events:none}.pvlet .pvo{width:100%;height:100%}
.pvd{display:grid;justify-items:center;gap:14px}.pvd .pvv{width:min(900px,calc(var(--vw)*88),calc((var(--vh)*88 - 190px)*1.5));padding:13px}.pvd .pvo{width:100%;touch-action:none}.pvd .par2 .pvo{cursor:ew-resize}.pvd .pvo .ta{clip-path:inset(0 calc(100% - var(--k)*1%) 0 0)}
.pvd .pvo>u{position:absolute;top:0;bottom:0;left:calc(var(--k)*1%);width:2px;margin-left:-1px;background:#fff6dcd9;box-shadow:0 0 10px #000}.pvd .pvo>u:after{content:'';position:absolute;left:-15px;top:calc(50% - 16px);width:32px;height:32px;border-radius:50%;background:#efe6cf url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M12 9l-7 7 7 7M20 9l7 7-7 7' fill='none' stroke='%23241b10' stroke-width='3'/%3E%3C/svg%3E");box-shadow:0 2px 9px #000a}
.pvd .pvk{display:flex;gap:8px;margin:-2px 0 -4px}.pvd:has(.pvk) .pvv{width:min(900px,calc(var(--vw)*88),calc((var(--vh)*88 - 246px)*1.5))}
.pvd .pvt{display:flex;align-items:center;gap:14px;width:min(900px,calc(var(--vw)*88));min-height:46px}.pvd .pvt p{margin:0;flex:1;font:italic 20px/1.3 'Bradley Hand','Segoe Print','Ink Free','PT Sans Narrow',cursive;color:var(--t2)}.pvd h2{font-size:21px;padding:0 54px}.pvd h2 small{color:var(--t3);font:16px 'PT Mono';margin-left:12px}.pvd .pvt .ef{display:flex;align-items:center;gap:8px;color:var(--dobre);font-size:17px}.pvd .pvt .cek{color:var(--zar2)}.pvd .pvt .ef svg{font-size:20px}
.pvh{position:absolute;left:12px;bottom:calc(118px + var(--sb));width:138px;padding:5px;z-index:8;transform:rotate(-3deg);transform-origin:0 100%;transition:width .35s,opacity .4s,transform .35s,box-shadow .3s;opacity:calc(.62 + .38*var(--k));background:#efe6cf;border-radius:2px;box-shadow:0 0 0 2px color-mix(in srgb,var(--zar) calc(var(--k)*100%),#3c4a58),0 0 calc(var(--k)*26px) color-mix(in srgb,var(--zar) calc(var(--k)*80%),#0000),0 6px 18px #000b}.pvh.tady{width:206px;transform:none;opacity:1}
.pvh>em{position:absolute;left:0;right:0;bottom:100%;margin-bottom:9px;display:none;font:400 15px 'Russo One';color:var(--zar2);text-shadow:0 1px 5px #000;align-items:center;justify-content:center;gap:8px;white-space:nowrap}.pvh.tady>em{display:flex;animation:pve 1.1s infinite alternate}.pvh>em svg{font-size:21px}@keyframes pve{to{transform:translateY(-4px)}}#ui.stavba .pvh,.uvtma .pvh{display:none}
.pvs{position:fixed;inset:0;z-index:40;display:grid;place-items:center;cursor:pointer}.pvx{position:relative;transition:transform 1s cubic-bezier(.3,.7,.25,1),opacity .6s}.pvx>i{position:absolute;inset:0;box-shadow:0 0 0 13px #efe6cf,0 16px 60px 14px #000c;border-radius:1px;transition:box-shadow .5s}.pvx>img{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s}.pvx>img.on{opacity:1}.pvx>img.mizi{transition:opacity 1.7s ease-in}
.pvx.te{position:absolute}.pvs>b{position:absolute;bottom:calc(var(--vh)*14);font:400 27px 'Russo One';color:var(--t0);text-shadow:0 2px 14px #000,0 0 4px #000;letter-spacing:.05em;max-width:92vw;text-align:center;text-wrap:balance;opacity:0;transition:opacity .6s}.pvs.po>b{opacity:1}.pvs.po .ta{transform:translate(-27%,-4%) rotate(-4deg) scale(.55)}.pvs.po .te{transform:translate(27%,2%) rotate(3deg) scale(.55)}@media(max-width:620px){.pvs>b{font-size:20px}.pvs.po .ta{transform:translate(-23%,-5%) rotate(-4deg) scale(.5)}.pvs.po .te{transform:translate(23%,3%) rotate(3deg) scale(.5)}}.pvs.pryc>*{transition:transform .5s ease-in,opacity .45s;opacity:0}.pvs.pryc .pvx{transform:translate(-60%,90%) rotate(-24deg) scale(.14)}
@media(max-width:760px){.pva .hl{flex-wrap:wrap;gap:8px}.pva .hl h2{width:calc(100% - 50px)}.pvag{grid-template-columns:1fr}.pmo .pvar{grid-template-columns:repeat(4,1fr)}.pvb{padding:14px 14px 12px}.pvb>p{font-size:17px;padding-right:12px}.pvz{width:58px;height:70px}.pvz small{display:none}.pvu{transform:scale(.68) rotate(-17deg);right:22px;top:16px}.pvb>div{gap:13px;padding-left:12px}.pvr{flex-wrap:wrap;justify-content:center}.pvh{width:96px;bottom:calc(150px + var(--sb))}.pvh.tady{width:150px}}
`;
const BARVY = ['#8c3b2e', '#35607a', '#4d6b3a', '#7a5a2a', '#6a4470', '#2f6b66'],
  /** Krajové jméno do vysvětlivek a nadpisů. */ kraj = (k: string) => KRAJ[k]?.cs || 'Moskva';
/** Z které čtvrti to je, stojí na adrese: samotná Moskva by nikoho nikam nedovedla. Místo samo si hráč najde podle obrázku. */
const ctvrt = (p: Pohled) => (casti(p.m).length > 1 ? jmenoCasti(p.m) : '');
/** Na mapě: do jiného města po Svazu, do jiné čtvrti téhož města po plánu. */
function kMistu(ui: Ui, p: Pohled) {
  if (kMestu(S.city) !== kMestu(p.m) || jeMale(S.city) || casti(p.m).length < 2) return ui.map('zeme', kMestu(p.m));
  ui.map('mesto');
  if (p.m !== S.city) ui.wn.querySelector<HTMLElement>(`.cvr [data-c="${p.m}"]`)?.click();
}
const znamka = (p: Pohled) =>
  `<div class="pvz" style="--c:${BARVY[hash(p.kraj) % BARVY.length]}">${KRAJOVA[p.kraj] ? im(KRAJOVA[p.kraj].vec) : ic('radio')}<small>ПОЧТА 4 К</small></div><div class="pvu">${pohMesto(p).cs.toUpperCase()}<b>${p.rok}</b></div>`;
/** Obrázek, který se teprve kreslí, si své místo podrží a dokreslí se, jakmile je hotový. */
export function obr(G: Hra, id: string, s: P.Snimek = 't', cls = ''): string {
  const u = P.hned(id, s);
  if (!u)
    void P.obrazS(G, id, s).then(v => {
      if (v) document.querySelectorAll<HTMLImageElement>(`img[data-ob="${s}${id}"]`).forEach(x => ((x.src = v), (x.style.visibility = '')));
    });
  return `<img class="${cls}" data-ob="${s}${id}" alt="" draggable="false" ${u ? `src="${u}"` : 'style="visibility:hidden"'}>`;
}
/** Co pověšená dvojice doma opravdu udělala, tak jak to je právě teď. */
export function efekt(G: Hra, p: Pohled): [string, string, boolean] {
  const n = S.poh?.[p.id]?.l;
  if (p.ef === 'lide')
    return n ? ['people', `${mn(n, 'člověk', 'lidé', 'lidí')} odtamtud čeká, až bude volný byt`, false] : ['people', 'Přijeli odtamtud lidé', true];
  if (p.ef === 'pisen') return ['music', `Kazeta: ${KRAJ[p.kraj].cs}${prehravac(G) ? '' : '. Chce to magneťák'}`, prehravac(G)];
  return ['heart', 'Doma je veseleji', true];
}

// ——— nález ———
/** Přilétne rubem nahoru, chvíli se dá číst a sama se otočí na obrázek. */
export function nalezOkno(ui: Ui, id: string) {
  const G = ui.G as any as Hra,
    p = POHLED[id],
    ho = ui.win(
      'pohled',
      `<div class="pvn"><div class="pvq"><div class="pvb pvp"><p>${p.v}</p><div>${znamka(p)}<i>${ctvrt(p)}</i><i></i><i></i></div></div><div class="pvf pvp"><div class="pvo">${obr(G, id)}</div></div></div>
      <div class="pvr"><b>${p.cs}<small>${p.rok}</small></b><button class="bt g" data-a="alb">${ic('foto')}Do alba<kbd>mezera</kbd></button><button class="bt" data-a="mapa">${ic('map')}Na mapě</button></div></div>`,
      { x: false, cls: 'pvw' }
    ),
    k = ho.querySelector('.pvq') as HTMLElement,
    otoc = () => {
      k.classList.toggle('ot');
      ho.querySelector('.pvr')!.classList.add('on');
      audio.sfx('paper', { vol: 0.6 });
      od = performance.now();
    },
    // dokud hráč neviděl obrázek, klávesy ji jen otočí, a hned po otočení ji nezavřou
    videl = () => ho.querySelector('.pvr')!.classList.contains('on');
  let od = performance.now(),
    mapa = false;
  P.drzel(id);
  const nove = P.odhal(id);
  if (nove) ui.toast('Nové na mapě: ' + nove, 'map', 1);
  audio.sfx('paper', { vol: 0.7 });
  const sam = setTimeout(() => k.isConnected && !videl() && otoc(), 2600),
    dal = () => {
      if (performance.now() - od < 600) return true;
      if (videl()) return false;
      otoc();
      return true;
    };
  ui.klav = x => {
    if (x !== ' ' && x !== 'enter') return performance.now() - od < 600;
    if (!dal()) ui.close();
    return true;
  };
  ui.zpet = dal;
  // ať okno zavře cokoli, je vidět, kam pohlednice putuje
  let r = new DOMRect();
  const mer = setInterval(() => k.isConnected && (r = k.getBoundingClientRect()), 120);
  ui.po = () => {
    clearTimeout(sam);
    clearInterval(mer);
    doAlba(ui, id, r, mapa);
  };
  ho.addEventListener('click', ev => {
    ev.stopPropagation();
    const a = ((ev.target as HTMLElement).closest('[data-a]') as HTMLElement | null)?.dataset.a;
    clearTimeout(sam);
    if (a === 'mapa') {
      mapa = true;
      return kMistu(ui, p);
    }
    if (a === 'alb') {
      audio.sfx('close');
      return ui.close();
    }
    if ((ev.target as HTMLElement).closest('.pvq')) otoc();
  });
}

/** Pohlednice odletí do zápisníku, kde má album. */
function doAlba(ui: Ui, id: string, r: DOMRect, tise: boolean) {
  const cil = ui.root.querySelector('[data-a=zapisnik].nb')?.getBoundingClientRect();
  if (!tise) ui.toast(`V albu: ${POHLED[id].cs} (V)`, 'foto', 1);
  if (!r.width || !cil?.width || SPD.sim) return;
  const e = el(
      `<div class="pvp pvlet" style="left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px"><span class="pvo">${obr(ui.G as any, id)}</span></div>`
    ),
    x = cil.x + cil.width / 2 - r.x - r.width / 2,
    y = cil.y + cil.height / 2 - r.y - r.height / 2,
    k = 40 / r.width;
  document.body.append(e);
  e.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${x * 0.35}px,${y * 0.2 - 40}px) rotate(-7deg) scale(.55)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${x}px,${y}px) rotate(5deg) scale(${k})`, opacity: 0.85 }
    ],
    { duration: 720, easing: 'cubic-bezier(.45,.1,.3,1)', fill: 'forwards' }
  ).onfinish = () => {
    e.remove();
    ui.hud();
  };
}

// ——— album ———
/** Všechny kraje vedle sebe. Prázdné místo nic neprozradí, jen že tam něco patří. */
export function pohAlbum(ui: Ui) {
  const G = ui.G as any as Hra,
    M = P.nalezene().length,
    KR = [...KRAJE.map(k => k.id).filter(k => k !== 'moskva'), 'moskva'].filter(k => POHLEDY.some(p => p.kraj === k && pohMesto(p))),
    maly = (p: Pohled) => {
      const q = S.poh?.[p.id];
      if (!q)
        return `<span class="pvm nic" ${T('Ještě ti nepřišla', '', [], 'bývají v cizích bytech, u lidí a na trhu')}><span class="pvo"></span></span>`;
      const dv = q.t != null;
      return `<button class="pvm ma ${dv ? 'par2' : ''} ${P.jeNova(p.id) ? 'nova' : ''}" data-p="${p.id}" ${T(p.cs, dv ? '' : 'Najdi to místo a vyfoť, jak vypadá teď.')}><span class="pvo">${obr(G, p.id, P.vlevo(p.id))}${
        dv ? obr(G, p.id, 'n', 'te') : ''
      }</span>${dv ? '' : ic('foto')}${P.jeNova(p.id) ? '<em>nová</em>' : ''}</button>`;
    },
    ho = ui.win(
      'album',
      `<div class="pva"><div class="hl"><h2>${ic('foto')} POHLEDNICE</h2><button class="tb on">${ic('pohlednice')}Pohlednice</button><button class="tb" data-moje>${ic('fotak')}Moje fotky</button>${S.sni ? `<button class="tb" data-sni>${ic('raketa')}Z družice</button>` : ''}<span ${T(
        'Nalezené a vyfocené',
        '',
        [
          ['pohlednic', `${M}/${POHLEDY.length}`],
          ['dvojic', P.dvojice().length]
        ]
      )}>${M}/${POHLEDY.length}</span></div><div class="pvag">${KR.map(x => {
        const L = POHLEDY.filter(p => p.kraj === x);
        return `<div class="pvak ${x === 'moskva' ? 'pmo' : ''} ${L.some(p => P.maPoh(p.id)) ? 'on' : ''} ${P.krajCely(x) ? 'cel' : ''}"><h3>${kraj(x)}</h3><div class="pvar">${L.map(maly).join('')}</div></div>`;
      }).join('')}</div></div>`
    );
  ho.querySelector('.nova')?.scrollIntoView({ block: 'center' });
  // jakmile hráč album zavře, nová už není
  ui.po = P.prohlednuto;
  ho.addEventListener('click', ev => {
    ev.stopPropagation();
    if ((ev.target as HTMLElement).closest('[data-moje]')) return void fotky(ui);
    if ((ev.target as HTMLElement).closest('[data-sni]')) return ui.snimek();
    const b = (ev.target as HTMLElement).closest('[data-p]') as HTMLElement | null;
    if (!b) return;
    audio.sfx('paper', { vol: 0.5 });
    pohDetail(ui, b.dataset.p!);
  });
}
/** Jedna pohlednice zblízka; dvojice se prolíná posuvníkem, protože na sebe sedí do posledního okna. */
export function pohDetail(ui: Ui, id: string) {
  const G = ui.G as any as Hra,
    p = POHLED[id],
    q = S.poh?.[id];
  if (!q) return pohAlbum(ui);
  delete q.n;
  const dv = q.t != null,
    e = efekt(G, p),
    ho = ui.win(
      'album',
      `<div class="pvd"><h2>${p.cs}<small>${ctvrt(p) ? ctvrt(p) + ' · ' : ''}${p.rok}</small></h2>
      <div class="pvv pvp ${dv ? 'par2' : ''}"><div class="pvo" style="--k:50">${dv ? obr(G, id, 'n') : ''}${obr(G, id, P.vlevo(id), dv ? 'ta' : '')}${dv ? '<u></u>' : ''}</div></div>${
        q.p != null
          ? `<div class="pvk">${[
              [0, `${p.rok} a teď`, 'Pohlednice a tvoje poslední fotka.'],
              [1, `den ${q.p} a ${q.t}`, 'Tvoje první fotka za tmy a ta, na které už město svítí.']
            ]
              .map(
                ([k, n, t]) =>
                  `<button class="tb ${!!q.m === !!k ? 'on' : ''}" data-par="${k}" ${T(n as string, t as string, q.v ? [['na zdi doma', 'visí tahle dvojice']] : [])}>${n}</button>`
              )
              .join('')}</div>`
          : ''
      }
      <div class="pvt"><p>${p.v}</p>${
        q.v
          ? `<span class="ef ${e[2] ? '' : 'cek'}">${ic(e[0])}${e[1]}</span>${p.ef === 'pisen' && e[2] ? `<button class="bt" data-a="pust">${ic('music')}Pustit</button>` : ''}`
          : dv
            ? `<span class="ef cek">${ic('home')}Doma ji pověs na zeď</span>`
            : `<button class="bt" data-a="mapa">${ic('map')}Na mapě</button>`
      }</div></div>`
    ),
    f = ho.querySelector('.par2 .pvo') as HTMLElement | null;
  ui.zpatky('Album', () => pohAlbum(ui));
  // posuvník jede za myší sám, prstem se táhne
  f?.addEventListener('pointermove', ev => {
    const r = f.getBoundingClientRect();
    f.style.setProperty('--k', Math.max(2, Math.min(98, ((ev.clientX - r.left) / r.width) * 100)) + '');
  });
  ho.addEventListener('click', ev => {
    const par = (ev.target as HTMLElement).closest<HTMLElement>('[data-par]');
    if (par) {
      ev.stopPropagation();
      if (par.dataset.par === '1') q.m = 1;
      else delete q.m;
      audio.sfx('paper', { vol: 0.5 });
      return pohDetail(ui, id);
    }
    if ((ev.target as HTMLElement).closest('[data-a=pust]')) return void (ev.stopPropagation(), G.hrajKazetu(p.kraj));
    if (!(ev.target as HTMLElement).closest('[data-a=mapa]')) return;
    ev.stopPropagation();
    P.odhal(p.id);
    kMistu(ui, p);
  });
}

// ——— hledání místa ———
let karta: HTMLElement | null = null,
  klid = 0;
/** Volá se několikrát za vteřinu: ukáže nově nalezenou pohlednici a v rohu drží tu, jejíž místo je někde poblízku. */
export function pohVedle(ui: Ui) {
  const G = ui.G as any as Hra & { rd?: unknown },
    volno = G.mode === 'volno' && !ui.cur && !G.lock && !ui.st.on && !ui.zar.on && !G.rd;
  if (SPD.sim) return;
  const nova = P.neukazana();
  if (!nova || !volno || uvodTicho(G as any) || !oddech()) klid = 0;
  else if (++klid > 4) {
    klid = 0;
    return nalezOkno(ui, nova);
  }
  const q = volno ? P.uPohledu(G) : null;
  if (!q || (q.znovu && !q.tady)) {
    karta?.remove();
    karta = null;
    return;
  }
  if (karta?.dataset.id !== q.p.id || !karta.isConnected) {
    karta?.remove();
    karta = el(
      `<button class="pvh" data-id="${q.p.id}" ${T(q.p.cs, 'Čím blíž tomu místu, tím teplejší okraj.')}><em>${ic('foto')}Tady to bylo <kbd>V</kbd></em><span class="pvo">${obr(G, q.p.id)}</span></button>`
    );
    karta.addEventListener('click', ev => {
      ev.stopPropagation();
      klavesaV(ui);
    });
    ui.root.append(karta);
  }
  if (q.tady && !karta.classList.contains('tady')) audio.sfx('light_on', { vol: 0.35, rate: 1.2 });
  karta.classList.toggle('tady', q.tady);
  karta.style.setProperty('--k', q.teplo.toFixed(2));
}
/** Klávesa V: na správném místě cvakne, jinak otevře album. */
export function klavesaV(ui: Ui) {
  const G = ui.G as any as Hra;
  if (ui.cur === 'album') return ui.close();
  if (ui.cur || G.mode !== 'volno' || G.lock) return;
  const q = P.uPohledu(G);
  if (q?.tady) return void vyfotScena(ui, q.p.id);
  audio.sfx('open');
  if (q && !q.znovu) pohDetail(ui, q.p.id);
  else pohAlbum(ui);
}
/** Značka na místě, odkud se fotilo. */
export function pohZnacky(ui: Ui) {
  const q = P.uPohledu(ui.G as any);
  return q?.tady
    ? [
        {
          k: 'poh' + q.p.id,
          p: [q.Z.x, 2.4, q.Z.z] as [number, number, number],
          ic: 'foto',
          c: 'p l',
          l: 'Tady to bylo',
          f: () => void vyfotScena(ui, q.p.id)
        }
      ]
    : [];
}

// ——— vlastní fotka ———
/** Stará fotka se položí přesně přes to, co je vidět, prolne se do dneška a cvakne spoušť. Klepnutí to urychlí. */
export async function vyfotScena(ui: Ui, id: string): Promise<void> {
  const G = ui.G as any as Hra,
    e = G.e,
    p = POHLED[id],
    Z = P.zaberPoh(id);
  if (!p || !Z || G.lock || G.mode !== 'volno' || G.floor) return;
  G.lock = true;
  G.me.path = [];
  G.me.face(Math.round(Z.x), Math.round(Z.z));
  karta?.remove();
  karta = null;
  const tehdy = await P.obrazTehdy(G, id),
    W = Math.min(e.w * 0.86, e.h * 0.74 * POMER),
    o = el(
      `<div class="pvs"><div class="pvx ta" style="width:${W}px;height:${W / POMER}px"><i></i><img src="${tehdy}" alt=""></div><div class="pvx te" style="width:${W}px;height:${W / POMER}px;opacity:0"><i></i><img class="on" alt=""></div><b>${p.cs}</b></div>`
    ),
    [ta, te] = [...o.querySelectorAll<HTMLElement>('.pvx')],
    [stara, nova] = [...o.querySelectorAll('img')];
  let spech = false;
  o.addEventListener('click', () => (spech = true));
  const cekej = async (ms: number) => {
    for (let t = 0; t < ms && !spech; t += 50) await wait(50);
  };
  try {
    document.body.append(o);
    document.body.classList.add('scena');
    G.scena = { x: Z.x, y: Z.y, z: Z.z, ppm: W / Z.w };
    // celé místo je na chvíli vidět, i kam se od hráče nedohlédne
    G.view.reveal(Z.x, Z.z, Z.w);
    G.view.see((x, z) => (Math.hypot(x - Z.x, z - Z.z) < Z.w * 0.9 ? 1 : 0));
    G.moodNow(0.5);
    audio.ztis(0.25);
    audio.sfx('paper', { vol: 0.7 });
    await wait(60);
    stara.classList.add('on');
    audio.sfx('deti', { vol: 0.9 });
    await cekej(2100);
    stara.classList.add('mizi');
    stara.classList.remove('on');
    audio.sfx('wind', { vol: 0.7 });
    await cekej(2100);
    // než cvakne, musí kamera stát přesně
    for (let i = 0; i < 30 && Math.abs(e.ppm - W / Z.w) > (W / Z.w) * 0.01; i++) await wait(50);
    audio.sfx('foto');
    nova.src = P.cvakni(G, id);
    // kdo už tu jednou fotil, ten uvidí vedle sebe svoje dva večery
    if (P.vlevo(id) === 'p') void P.obrazPred(G, id).then(v => v && (stara.src = v));
    e.flash = 0.9;
    await wait(120);
    // dvojice vedle sebe
    te.style.opacity = '1';
    stara.classList.remove('mizi');
    stara.classList.add('on');
    ta.style.zIndex = '1';
    o.classList.add('po');
    spech = false;
    await cekej(2900);
    o.classList.add('pryc');
    audio.sfx('paper', { vol: 0.5 });
    await wait(480);
  } finally {
    o.remove();
    audio.ztis(1);
    document.body.classList.remove('scena');
    G.scena = null;
    G.lock = false;
    G.moodNow(0.8);
    G.look2();
    ui.hud();
  }
}

// ——— doma ———
let zed: PohZed | null = null,
  zedK = '';
/** Zmenšeniny pro zeď; platí, dokud je hráč doma. */
const MALE = new Map<string, HTMLCanvasElement>();
/** Je to patro, kde hráč opravdu bydlí? Osady zeď s fotkami nemají. */
const mojePatro = (G: Hra) => {
  const F = G.floor,
    b = G.c.base;
  return !!F && F.b.id === b.b && F.sec === b.sec && F.f === b.floor && G.c.id === domov();
};
async function zmensi(k: string, u: Promise<string>) {
  const t = await u;
  if (!t || MALE.has(k)) return;
  const i = new Image();
  i.src = t;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 280;
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(i, 0, 0, 420, 280);
  MALE.set(k, c);
}
/** Zeď doma: vznikne, jakmile hráč vejde na své patro, a převěsí se, když na ní něco přibude. */
function zedDoma(G: Hra): PohZed | null {
  const F = G.floor;
  if (!F || !mojePatro(G)) {
    if (zed) {
      zed.dispose();
      zed = null;
      MALE.clear();
    }
    return null;
  }
  const L = P.naZdi(),
    vse = L.length + P.kPovesu().length,
    klic = [vse, ...L.map(p => p.id + S.poh![p.id].t + P.vlevo(p.id))].join();
  if (zed?.F === F && zedK === klic) return zed;
  const pred = zed?.F === F;
  zed?.dispose();
  zed = null;
  zedK = klic;
  if (!vse) return null;
  const Z = (zed = new PohZed(
      F,
      F.flats.map(f => f.n).filter(n => G.c.own.includes(fk(F.b.id, F.sec, F.f, n))),
      L.length,
      vse,
      pred
    )),
    I = L.slice(0, Z.mista.length).flatMap((p, i) =>
      [false, true].map(ted => ({ i, ted, id: p.id, k: p.id + (ted ? 'n' + S.poh![p.id].t : P.vlevo(p.id)) }))
    ),
    vlep = () => {
      if (zed !== Z) return;
      for (const q of I) if (MALE.has(q.k)) Z.vlep(q.i, q.ted, MALE.get(q.k)!);
      Z.hotovo();
    };
  vlep();
  // přibývají, jak se kreslí; na grafickou kartu ale nejvýš třikrát za vteřinu
  let ceka = 0;
  const pak = () => {
    ceka ||= window.setTimeout(() => {
      ceka = 0;
      vlep();
    }, 350);
  };
  for (const q of I) if (!MALE.has(q.k)) zmensi(q.k, P.obrazS(G, q.id, q.ted ? 'n' : P.vlevo(q.id))).then(pak, pak);
  return Z;
}
/** Odkud na rám dosáhne: nejbližší volné místo v té místnosti, kam se dá dojít. Přímo pod rámem může stát skříň nebo postel. */
export function kRamu(G: Hra, h: { x: number; z: number; room: number }): [number, number][] {
  const x = Math.floor(h.x),
    z = Math.floor(h.z),
    ja: [number, number] = [G.me.x, G.me.z],
    L = G.lvl;
  const M = (G.floor?.rooms.find(r => r.id === h.room)?.cells || [])
    .filter(p => L.free(...p) || (p[0] === ja[0] && p[1] === ja[1]))
    .sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
  const m = M.find(p => L.mine(() => L.path(ja, [p], { shut: true })));
  return [m || [x, z]];
}
/** Značka u zdi: pověsit, co hráč přivezl, nebo se na fotky podívat. */
export function pohDoma(ui: Ui) {
  const G = ui.G as any as Hra,
    Z = zedDoma(G),
    ceka = P.kPovesu().length,
    i = ceka ? P.naZdi().length : 0,
    h = Z?.mista[Math.min(i, Z.mista.length - 1)],
    p = Z?.bod(i, ceka ? 0 : P.naZdi().length);
  if (!Z || !h || !p || !G.visRooms.has(h.room)) return [];
  return [
    {
      k: 'pohz',
      p,
      ic: 'foto',
      c: ceka ? 'p l' : '',
      l: ceka ? 'Pověsit' : 'Fotky',
      f: () => (ceka ? G.act(kRamu(G, h), false, () => void povesVse(ui)) : pohAlbum(ui))
    }
  ];
}
/** Pověsí všechno, co čeká, jedno po druhém. */
async function povesVse(ui: Ui) {
  const G = ui.G as any as Hra,
    L = P.kPovesu();
  if (!L.length || G.lock) return;
  G.lock = true;
  G.me.play('search');
  const kraje = [...new Set(L.map(p => p.kraj))];
  for (const p of L) {
    const t = P.poves(G, p.id),
      m = zedDoma(G)?.bod(P.naZdi().length - 1);
    audio.sfx('build', { vol: 0.55, rate: 1.1 });
    if (m) ui.float(m, pohMesto(p).cs, '#ffe2b0', true);
    ui.toast(t, efekt(G, p)[0], 1);
    await wait(L.length > 6 ? 320 : 850);
  }
  G.me.play('idle');
  G.lock = false;
  const cely = kraje.filter(P.krajCely);
  if (P.naZdi().length === POHLEDY.filter(pohMesto).length) ui.banner('Celý Svaz na jedné zdi');
  else if (cely.length) ui.banner(kraj(cely[0]), 'celý kraj visí na zdi');
  G.save();
}
