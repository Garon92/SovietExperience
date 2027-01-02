// Přenos rozehrané hry na jiné zařízení. Jedno ji promítá jako běžící kód, druhé ho čte kamerou; jinak souborem. Nic nejde přes server.
import { audio } from '../audio/audio';
import { Prijem, roztahni, stlac, zabal, type Zasilka } from '../core/prenos';
import { qr, verzePro, type Qr } from '../core/qr';
import { S, dayN, hodCs, loadRaw, naText, staraHra, stejnyStav, zTextu, type Save } from '../core/state';
import { CITIES } from '../data/cities';
import { azbuka } from '../data/tuning';
import { el, ic } from './kit';
import { T } from './rozhovor';
import type { Prevzeti } from './menu';
import type { Ui } from './ui';

const VEREJNA = 'https://garon.cz/sovietexperience/';
/** Adresa, kterou otevře foťák telefonu. Kousek zásilky je za ní, takže na hru vede i velký kód. */
const adresa = () => (/(^|\.)(github\.io|garon\.cz)$/.test(location.hostname) ? location.origin + location.pathname : VEREJNA);
/** Hru otevřel odkaz z druhého zařízení: hned se nabídne příjem. */
export const zOdkazu = () => /^#(p=|prenos)/.test(location.hash);
export const zahodOdkaz = () => {
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {}
};
/** Jak hustý kód se promítá: na monitoru jemný, na displeji telefonu hrubý, protože ho čte horší kamera z větší dálky. */
const HUSTOTA: [string, number][] = [
  ['malé', 22],
  ['střední', 16],
  ['velké', 11]
];
const prst = () => matchMedia('(pointer:coarse)').matches;
const TAKT = 125;

export const PRENOSCSS = `
.pre{width:min(960px,calc(100vw - 44px));max-height:calc(var(--vh)*100 - 42px);overflow:auto;display:flex;flex-direction:column;gap:12px}.pre .hl{display:flex;align-items:center;gap:8px;padding-right:44px;flex-wrap:wrap}.pre .hl h2{margin-right:6px}
.pre .ps{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:20px;align-items:start}
.pst{position:relative;padding:12px 16px 10px;background:radial-gradient(120% 90% at 30% 10%,#fbf4e0,#eee2c2);border:11px solid;border-image:repeating-linear-gradient(-45deg,#a8402f 0 13px,#f1e7cc 13px 21px,#2d557f 21px 34px,#f1e7cc 34px 42px) 11;box-shadow:0 10px 30px #000a,0 0 0 1px #0006;color:#2b3350}
.pst .cel{display:flex;justify-content:space-between;align-items:center;font:13px 'Russo One';letter-spacing:.14em;color:#2d557f;height:26px}.pst .cel svg{width:20px;height:20px}
.pst canvas{display:block;width:100%;image-rendering:pixelated;aspect-ratio:1}
.pst .kdo{font:italic 21px 'Bradley Hand','Segoe Print','Marck Script',cursive;line-height:1.15;padding:2px 64px 0 4px;height:40px;display:flex;align-items:center;white-space:nowrap;overflow:hidden}
.pst .raz{position:absolute;right:8px;bottom:0;width:54px;height:54px;transform:rotate(-14deg);opacity:.62;pointer-events:none}
.pre ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}.pre li{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start;font:16px/1.35 'PT Sans Narrow';color:var(--t1)}
.pre li>b{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;box-shadow:inset 0 0 0 2px var(--zar);color:var(--zar);font:16px 'Russo One'}
.pre li canvas{display:block;width:132px;margin-top:9px;image-rendering:pixelated;border-radius:3px}
.pre .dal{display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--l2);padding-top:11px;margin-top:14px}.pre .dal>span{font:13px 'PT Mono';color:var(--t3)}.pre .rad{display:flex;gap:7px;flex-wrap:wrap}
.hle{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:radial-gradient(#16201c,#070a09);box-shadow:inset 0 0 0 2px var(--l2),inset 0 0 60px #000;display:grid;place-items:center;text-align:center}
.hle video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.75) contrast(1.05)}.hle video.zrc{transform:scaleX(-1)}
.hle:after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(#0000 0 3px,#0002 3px 4px),radial-gradient(#0000 58%,#000a)}
.hle .roh{position:absolute;inset:11%;pointer-events:none;z-index:1;--c:#e9dfc0;background:linear-gradient(var(--c) 0 0) 0 0/34px 3px,linear-gradient(var(--c) 0 0) 0 0/3px 34px,linear-gradient(var(--c) 0 0) 100% 0/34px 3px,linear-gradient(var(--c) 0 0) 100% 0/3px 34px,linear-gradient(var(--c) 0 0) 0 100%/34px 3px,linear-gradient(var(--c) 0 0) 0 100%/3px 34px,linear-gradient(var(--c) 0 0) 100% 100%/34px 3px,linear-gradient(var(--c) 0 0) 100% 100%/3px 34px;background-repeat:no-repeat;opacity:.75;transition:inset .25s,opacity .25s}.hle.ma .roh{--c:var(--zar);inset:8%;opacity:1}
.hle .zap{position:relative;z-index:2;max-width:86%;display:flex;flex-direction:column;align-items:center;gap:10px;font:16px/1.35 'PT Sans Narrow';color:var(--t2)}
.pdu{position:relative;aspect-ratio:1.18;border-radius:6px;overflow:hidden;background:linear-gradient(#0b1220,#1d2a3c 72%,#c9d3dc 72.5%,#8d9aa8);display:grid;place-items:end center;padding:0 7% 7.5%}
.pdu:before{content:'';position:absolute;inset:0;background:radial-gradient(1px 1px at 12% 18%,#fff,#0000),radial-gradient(1px 1px at 31% 9%,#fff9,#0000),radial-gradient(1.4px 1.4px at 58% 14%,#fffc,#0000),radial-gradient(1px 1px at 78% 7%,#fff,#0000),radial-gradient(1px 1px at 91% 23%,#fff9,#0000),radial-gradient(60% 40% at 50% 100%,rgba(255,176,84,calc(var(--sv,0)*.55)),#0000)}
.pdu .bud{position:relative;width:100%;height:84%;background:linear-gradient(90deg,#0004,#0000 12% 88%,#0005),repeating-linear-gradient(90deg,#2f4654 0 calc(25% - 1px),#1c2c36 calc(25% - 1px) 25%),#2f4654;box-shadow:0 -5px 0 #dfe6ea,0 -8px 0 #1a252d;display:grid;grid-template-columns:repeat(8,1fr);grid-auto-rows:1fr;gap:6.5% 4%;padding:4.5% 3.5% 11%;align-content:stretch}
.pdu .bud:before{content:'';position:absolute;left:18%;bottom:calc(100% + 8px);width:2px;height:20px;background:#1a252d;box-shadow:-7px 5px 0 -.5px #1a252d,7px 5px 0 -.5px #1a252d}.pdu .bud:after{content:'';position:absolute;left:50%;bottom:0;width:9%;height:8.5%;transform:translateX(-50%);background:linear-gradient(90deg,#5b2f22 48%,#2a1712 48% 52%,#5b2f22 52%);box-shadow:0 -4px 0 1px #dfe6ea}
.pdu i{background:linear-gradient(135deg,#131d26,#0b1218);box-shadow:inset 0 0 0 1.5px #a9b4b9,inset 0 0 0 2px #0006;transition:background .3s;position:relative}.pdu i:after{content:'';position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:#a9b4b9}
.pdu i.sv{background:linear-gradient(#ffd98a,#f09a3e);box-shadow:inset 0 0 0 1.5px #ded3b6,0 0 12px 1px #ffae4a99;animation:prsv .5s steps(5)}.pdu i.sv.z{background:linear-gradient(#ffe9b8,#ffc062)}.pdu i.sv.m{background:linear-gradient(#bcd6e8,#6f9cc0);box-shadow:inset 0 0 0 1.5px #ded3b6,0 0 12px 1px #8cc3ff77}.pdu i.sv.c{background:linear-gradient(90deg,#d9663d 28%,#ffc062 28% 72%,#d9663d 72%)}
@keyframes prsv{0%{opacity:.3}30%{opacity:1}45%{opacity:.4}70%{opacity:.95}80%{opacity:.6}}
.pre .poc{display:flex;justify-content:space-between;font:15px 'PT Mono';color:var(--t2);margin-top:8px}.pre .poc b{color:var(--zar);font-weight:400}
.dor{display:flex;flex-direction:column;gap:12px;align-items:stretch}.dor .pst .kdo{font-size:30px;white-space:normal;height:auto}.dor .pst .raz{width:92px;height:92px;right:10px;bottom:4px}.dor .pst .kde{font:15px 'PT Mono';padding:4px 4px 34px}.dor p{margin:0;font:16px/1.4 'PT Sans Narrow';color:var(--t2)}.dor p.zl{color:var(--zar2)}
.pre textarea{height:64px;border:0;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:13px 'PT Mono';padding:9px;resize:none;user-select:text}.pre .hla{font:14px 'PT Mono';color:var(--zar2);min-height:1em}.pre.pada .hle{box-shadow:inset 0 0 0 3px var(--zar)}
@media(max-width:720px) and (orientation:portrait){.pre{width:calc(100vw - 36px)}.chs .pre{width:calc(100vw - 44px)}.pre .ps{grid-template-columns:minmax(0,1fr);gap:14px}.pst{padding:6px 8px 6px}.pdu{aspect-ratio:1.7}.pre .hl h2{width:100%}}
@media(max-height:520px){.pre .ps{grid-template-columns:min(46%,calc(100vh - 96px)) 1fr;gap:16px}.pst{padding:4px 8px;border-width:8px}.pst .cel{height:18px}.pst .kdo{font-size:17px}.pre ol{gap:7px}.pre li canvas{width:92px}.pre .hl h2{font-size:18px}.pre .dal{margin-top:8px}}`;

const kresliQr = (c: HTMLCanvasElement, q: Qr) => {
  // čtverečky jsou celé body a kolem zůstává předepsaný světlý okraj
  const z = Math.max(2, Math.ceil(1000 / (q.n + 8))),
    W = (q.n + 8) * z,
    g = c.getContext('2d')!;
  if (c.width !== W) c.width = c.height = W;
  g.fillStyle = '#f6efda';
  g.fillRect(0, 0, W, W);
  g.fillStyle = '#17120e';
  for (let y = 0; y < q.n; y++)
    for (let x = 0; x < q.n; x++) {
      if (!q.d[y * q.n + x]) continue;
      let l = 1;
      while (x + l < q.n && q.d[y * q.n + x + l]) l++;
      g.fillRect((x + 4) * z, (y + 4) * z, l * z, z);
      x += l;
    }
};
const mesto = (id: string) => CITIES.find(c => c.id === id)?.cs || '';
/** Poštovní razítko s městem, odkud zásilka jde. */
const razitko = (s: Save) =>
  `<svg class="raz" viewBox="0 0 100 100" fill="none" stroke="#2b3350" stroke-width="2.4"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="31" stroke-width="1.6"/><path id="rzo" d="M50 88a38 38 0 1 1 .1 0" stroke="none"/><text font-family="Russo One" font-size="11" fill="#2b3350" stroke="none" letter-spacing="1.4"><textPath href="#rzo" startOffset="50%" text-anchor="middle">${azbuka(mesto(s.city) || 'Почта').toUpperCase()}</textPath></text><text x="50" y="48" font-family="Russo One" font-size="12" fill="#2b3350" stroke="none" text-anchor="middle">ДЕНЬ</text><text x="50" y="65" font-family="Russo One" font-size="17" fill="#2b3350" stroke="none" text-anchor="middle">${dayN(s.t)}</text></svg>`;
/** Až když se obálka kreslí: při načítání modulů ještě nemusí být obrázky po ruce. */
const celo = () => `<div class="cel"><span>АВИА</span>${ic('letadlo')}<span>ПОСЫЛКА</span></div>`;
const jmSoub = () => `SovietExperience-den-${dayN()}`;
/** Ať telefon během přenosu nezhasne. */
const nezhasni = (zije: () => boolean) => {
  void (navigator as any).wakeLock?.request('screen').then(
    (z: any) => {
      const t = setInterval(() => {
        if (zije()) return;
        clearInterval(t);
        void z.release();
      }, 1000);
    },
    () => {}
  );
};

/** Uloží soubor do počítače a řekne, jestli to vyšlo. Na claude.ai to smí jen okolní stránka (`okoli`), jinde stačí obyčejný odkaz. */
async function stahni(okoli: Promise<any> | null, jm: string, t: string): Promise<'ano' | 'nechtel' | 'nejde'> {
  if (okoli) {
    const d = await okoli;
    if (!d) return 'nejde';
    try {
      await d.save({ filename: jm, data: t });
      return 'ano';
    } catch (e: any) {
      return e?.code === 'declined' ? 'nechtel' : 'nejde';
    }
  }
  const u = URL.createObjectURL(new Blob([t], { type: 'application/json' })),
    l = el(`<a download="${jm}" href="${u}"></a>`) as HTMLAnchorElement;
  document.body.append(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
  return 'ano';
}

// ——— poslat ———
let hust = -1;
function poslat(ui: Ui, h: HTMLElement) {
  const t = naText(),
    mobil = prst(),
    C = (globalThis as any).claude,
    okoli = C?.use ? Promise.race([C.use('downloads').catch(() => null), new Promise(r => setTimeout(() => r(null), 9000))]) : null,
    soubor = () => new File([t], jmSoub() + '.txt', { type: 'text/plain' }),
    sdilet = (() => {
      try {
        return !!navigator.canShare?.({ files: [soubor()] });
      } catch {
        return false;
      }
    })();
  if (hust < 0) hust = mobil ? 2 : 0;
  h.innerHTML = `<div class="ps"><div class="pst">${celo()}<canvas></canvas><div class="kdo">${S.name || 'Bez jména'}, den ${dayN()}</div>${razitko(S)}</div>
  <div><ol>${
    mobil
      ? `<li><b>1</b><span>Na druhém zařízení otevři hru a dej <b>Přinést hru odjinud</b>.</span></li><li><b>2</b><span>Ukaž tenhle kód jeho kameře, asi na délku dlaně.</span></li>`
      : `<li><b>1</b><span>Namiř foťák telefonu sem. Otevře se hra.<canvas class="mal"></canvas></span></li><li><b>2</b><span>Rozsviť ji a namiř telefon na velký kód vlevo.</span></li>`
  }<li><b>3</b><span>Drž ho v klidu, než se rozsvítí celý dům.</span></li></ol>
  <div class="dal"><span>Kód nejde přečíst? Zvětši čtverečky</span><div class="rad hus"></div></div>
  <div class="dal"><span>Nebo ji vezmi jako soubor</span><div class="rad"><button class="bt sm" data-a="s">${ic('disketa')}Stáhnout</button>${sdilet ? `<button class="bt sm" data-a="d">${ic('mobil')}Sdílet</button>` : ''}<button class="bt sm" data-a="k">${ic('papir')}Zkopírovat</button></div></div></div></div>`;
  const c = h.querySelector('.pst canvas') as HTMLCanvasElement,
    m = h.querySelector('.mal') as HTMLCanvasElement | null,
    hs = h.querySelector('.hus') as HTMLElement,
    adr = adresa();
  if (m) {
    const o = adr + '#prenos';
    kresliQr(m, qr([['b', o]], verzePro(o)));
  }
  let Z: Zasilka | null = null,
    data: Uint8Array | null = null,
    n = 0,
    kdy = -1e9;
  const zabalit = () => {
    hs.innerHTML = HUSTOTA.map(([cs], i) => `<button class="bt sm ${i === hust ? 'g' : ''}" data-h="${i}">${cs}</button>`).join('');
    if (!data) return;
    Z = zabal(data, HUSTOTA[hust][1], adr.length + 3);
    n = 0;
  };
  zabalit();
  // portrét si druhé zařízení vyfotí samo, zásilka je bez něj o pětinu menší
  void stlac(JSON.stringify({ ...JSON.parse(t), foto: undefined, fotoK: undefined })).then(d => ((data = d), zabalit()));
  const tik = (cas: number) => {
    if (!c.isConnected) return;
    requestAnimationFrame(tik);
    if (!Z || cas - kdy < TAKT) return;
    kdy = cas;
    kresliQr(c, qr([['b', adr + '#p='], ['a', Z.kus(n++)]], HUSTOTA[hust][1], n & 7)); // prettier-ignore
  };
  requestAnimationFrame(tik);
  nezhasni(() => c.isConnected);
  h.onclick = ev => {
    const q = (ev.target as HTMLElement).closest('[data-a],[data-h]') as HTMLElement | null;
    if (!q) return;
    ev.stopPropagation();
    const { a, h: hu } = q.dataset;
    if (hu) {
      hust = +hu;
      audio.sfx('click');
      return zabalit();
    }
    if (a === 's')
      void stahni(okoli, jmSoub() + '.json', t).then(v => {
        if (v === 'ano') ui.toast('Uloženo jako ' + jmSoub() + '.json', 'disketa', 1);
        else if (v === 'nejde') ui.toast('Tady to nejde. Zkopíruj ji', 'papir', -1);
      });
    else if (a === 'd') void navigator.share({ files: [soubor()] }).catch(() => {});
    else {
      const ok = () => ui.toast('Zkopírováno. Vlož to třeba do poznámek', 'papir', 1),
        jinak = () => {
          const ta = el('<textarea style="position:fixed;opacity:0"></textarea>') as HTMLTextAreaElement;
          ta.value = t;
          document.body.append(ta);
          ta.select();
          if (document.execCommand('copy')) ok();
          ta.remove();
        };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, jinak);
      else jinak();
    }
  };
}

// ——— přijmout ———
const OKEN = 56;
/** Umí tenhle prohlížeč číst kódy z kamery? */
const umiCist = async () => {
  const B = (globalThis as any).BarcodeDetector;
  try {
    return !!B && !!navigator.mediaDevices?.getUserMedia && (await B.getSupportedFormats()).includes('qr_code');
  } catch {
    return false;
  }
};
/** Nakreslí příjem do `h`. `hned` = přišlo se z odkazu, kamera se zapne sama. */
export function prijmout(h: HTMLElement, hotovo: Prevzeti, hned = false) {
  h.innerHTML = `<div class="ps"><div class="hle"><div class="roh"></div><div class="zap"></div></div><div><div class="pdu"><div class="bud">${'<i></i>'.repeat(OKEN)}</div></div><div class="poc"><span class="kol">Čeká na zásilku</span><b></b></div>
  <div class="dal"><span>Nebo ze souboru</span><div class="rad"><button class="bt sm" data-a="f">${ic('nahrat')}Vybrat soubor</button><button class="bt sm" data-a="t">${ic('papir')}Vložit text</button></div><textarea hidden placeholder="Sem vlož zkopírovanou hru"></textarea><span class="hla"></span></div>
  <input type="file" accept=".json,.txt,application/json,text/plain" hidden></div></div>`;
  const q = <E extends HTMLElement>(s: string) => h.querySelector(s) as E,
    hle = q('.hle'),
    zap = q('.zap'),
    kol = q('.kol'),
    pct = q('.poc b'),
    dum = q('.pdu'),
    hla = q('.hla'),
    ta = q<HTMLTextAreaElement>('textarea'),
    f = q<HTMLInputElement>('input'),
    okna = [...h.querySelectorAll('.pdu i')] as HTMLElement[],
    // okna se rozsvěcují napřeskáčku, ne po řadách
    poradi = okna.map((_, i) => i).sort((a, b) => ((a * 37 + 11) % 59) - ((b * 37 + 11) % 59)),
    P = new Prijem();
  let proud: MediaStream | null = null,
    konec = false,
    sviti = 0;
  const vypni = () => {
      konec = true;
      proud?.getTracks().forEach(x => x.stop());
      proud = null;
    },
    svit = (k: number) => {
      const c = Math.round(k * OKEN);
      for (; sviti < c; sviti++) okna[poradi[sviti]].className = 'sv ' + ['', 'z', '', 'c', '', 'm', 'z'][(poradi[sviti] * 5) % 7];
      for (; sviti > c; sviti--) okna[poradi[sviti - 1]].className = '';
      dum.style.setProperty('--sv', k.toFixed(2));
    },
    zkus = (t: string) => {
      const s = t.trim() ? zTextu(t) : null;
      if (s) return (vypni(), dorazila(h, s, hotovo));
      hla.textContent = !t.trim() ? '' : staraHra(t) ? 'Tahle hra je ze staršího světa. Do nového se nevejde.' : 'Tohle není uložená hra.';
    },
    rekni = (t: string, knoflik = '') => {
      zap.innerHTML = `<span>${t}</span>${knoflik}`;
    },
    ZAPNI = `<button class="bt g" data-a="kam">${ic('fotak')}Zapnout kameru</button>`;
  const kamera = async () => {
    rekni('Povol kameru. Obraz nikam neodchází.');
    try {
      proud = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
    } catch (e: any) {
      return rekni(
        e?.name === 'NotAllowedError' ? 'Kamera je zakázaná. Povol ji u adresy nahoře, nebo vezmi soubor.' : 'Kamera tu není. Vezmi soubor.',
        ZAPNI
      );
    }
    if (!h.isConnected || konec) return vypni();
    const v = el('<video playsinline muted></video>') as HTMLVideoElement,
      B = new (globalThis as any).BarcodeDetector({ formats: ['qr_code'] });
    v.srcObject = proud;
    v.muted = true;
    // kamera nad displejem zrcadlí, ať se s kódem míří stejně jako v zrcadle
    if (proud.getVideoTracks()[0]?.getSettings().facingMode !== 'environment') v.className = 'zrc';
    hle.prepend(v);
    zap.innerHTML = '';
    kol.textContent = 'Namiř na velký kód';
    await v.play().catch(() => {});
    nezhasni(() => h.isConnected && !konec);
    let videl = 0;
    while (!konec) {
      if (!h.isConnected || !v.isConnected) return vypni();
      if (v.readyState >= 2) {
        let L: { rawValue: string }[] = [];
        try {
          L = await B.detect(v);
        } catch {}
        for (const { rawValue: r } of L) {
          const i = r.indexOf('#p=');
          if (i < 0) continue;
          videl = performance.now();
          const x = P.dej(r.slice(i + 3));
          if (x === true) {
            if (P.mam % 3 === 1) audio.sfx('click', { vol: 0.25, rate: 1.1 + (P.mam / P.k) * 0.7 });
            kol.textContent = `Díl ${P.mam} z ${P.k}`;
            pct.textContent = Math.round((P.mam / P.k) * 100) + ' %';
            svit(P.mam / P.k);
          } else if (x instanceof Uint8Array) {
            vypni();
            svit(1);
            kol.textContent = 'Všechno dorazilo';
            pct.textContent = '100 %';
            audio.sfx('light_on');
            const t = await roztahni(x).catch(() => '');
            return void setTimeout(() => h.isConnected && zkus(t), 1100);
          } else if (!P.mam) svit(0);
        }
        hle.classList.toggle('ma', performance.now() - videl < 700);
      }
      await new Promise<void>(r => setTimeout(r, 15));
    }
  };
  void umiCist().then(async umi => {
    if (!umi) return rekni('Tenhle prohlížeč kód z kamery nepřečte. Pošli si hru jako soubor.');
    const smi = hned || (await navigator.permissions?.query({ name: 'camera' as any }).then(p => p.state === 'granted', () => false)); // prettier-ignore
    if (smi && h.isConnected) return void kamera();
    rekni('Na druhém zařízení otevři hru, nastavení a <b>Přenést hru</b>.', ZAPNI);
  });
  ta.addEventListener('input', () => zkus(ta.value));
  ta.addEventListener('keydown', ev => ev.stopPropagation());
  f.addEventListener('change', async () => {
    if (f.files?.[0]) zkus(await f.files[0].text());
  });
  // soubor jde do okna i hodit myší
  const okno = (h.closest('.pre') || h) as HTMLElement;
  okno.ondragover = ev => (ev.preventDefault(), okno.classList.add('pada'));
  okno.ondragleave = () => okno.classList.remove('pada');
  okno.ondrop = async ev => {
    ev.preventDefault();
    okno.classList.remove('pada');
    const s = ev.dataTransfer?.files[0];
    if (s && h.isConnected) zkus(await s.text());
  };
  h.onclick = ev => {
    const a = ((ev.target as HTMLElement).closest('[data-a]') as HTMLElement)?.dataset.a;
    if (!a) return;
    ev.stopPropagation();
    audio.sfx('click');
    if (a === 'f') f.click();
    else if (a === 'kam') void kamera();
    else if (a === 't') {
      ta.hidden = !ta.hidden;
      if (!ta.hidden) ta.focus();
    }
  };
}
/** Zásilka je tu: kdo přišel a co bude s hrou, která tu už je. */
function dorazila(h: HTMLElement, s: Save, hotovo: Prevzeti) {
  const tu = loadRaw(),
    stejna = !!tu && tu.seed === s.seed,
    tataz = stejna && stejnyStav(tu!, s),
    dal = stejna && !tataz && (tu!.t > s.t || (tu!.t === s.t && (tu!.last || 0) > (s.last || 0))),
    kdy = (q: Save) => `den ${dayN(q.t)}${dayN(q.t) === dayN(s.t) && dayN(tu!.t) === dayN(s.t) ? ', ' + hodCs(q.t) : ''}`;
  audio.sfx('razitko');
  h.innerHTML = `<div class="ps"><div class="dor"><div class="pst">${celo()}<div class="kdo">${s.name || 'Bez jména'}</div><div class="kde">den ${dayN(s.t)} · úroveň ${s.lvl}${mesto(s.city) ? '<br>' + mesto(s.city) : ''}</div>${razitko(s)}</div></div>
  <div class="dor">${
    dal
      ? `<p class="zl">Tady jsi v téhle hře dál, je tu ${kdy(tu!)}. Zásilka tě vrátí zpátky. Co máš teď, najdeš v nastavení pod Vrátit se o den.</p>`
      : stejna
        ? tataz
          ? '<p>Je to přesně ta hra, kterou tu máš.</p>'
          : `<p>Je to pokračování hry, kterou tu máš (${kdy(tu!)}).</p>`
        : tu
          ? `<p>Hra, kterou tu máš (${tu.name || 'Bez jména'}, den ${dayN(tu.t)}), se odloží. Najdeš ji v odložených hrách.</p>`
          : '<p>Všechno je tu. Můžeš pokračovat přesně tam, kde to skončilo.</p>'
  }<button class="bt g" data-a="jo">${ic(dal ? 'zpet' : 'boots')}${dal ? `Vrátit se na ${kdy(s)}` : 'Pokračovat tady'}</button></div></div>`;
  h.onclick = ev => {
    const b = (ev.target as HTMLElement).closest('[data-a]') as HTMLButtonElement | null;
    if (!b) return;
    ev.stopPropagation();
    if (b.disabled) return;
    b.disabled = true;
    // když zdejší hru není kam schovat, zůstane všechno, jak bylo
    void Promise.resolve(hotovo(s)).then(ok => {
      if (ok === false) b.disabled = false;
    });
  };
}

/** Okno ve hře: poslat odsud, nebo přijmout sem. */
export function prenosOkno(ui: Ui, hotovo: Prevzeti, zal: 'ven' | 'sem' = 'ven') {
  // porovnává se s tím, co hráč opravdu má, ne s posledním uložením
  if (ui.G?.me) ui.G.save();
  const e = ui.win(
      'soubor',
      `<div class="pre"><div class="hl"><h2>PŘENÉST HRU</h2><button class="tb" data-z="ven" ${T('Poslat odsud', 'Tahle hra tu zůstane a na druhém zařízení bude taky.')}>${ic('mobil')}Poslat odsud</button><button class="tb" data-z="sem" ${T('Přijmout sem', 'Hra z telefonu, z počítače nebo ze souboru.')}>${ic('nahrat')}Přijmout sem</button></div><div class="tel"></div></div>`,
      { cls: 'pp' } as any
    ),
    kresli = () => {
      e.querySelectorAll<HTMLElement>('[data-z]').forEach(b => b.classList.toggle('on', b.dataset.z === zal));
      // nový podklad: starý obraz i kamera se tím samy vypnou
      const h = el('<div class="tel"></div>');
      e.querySelector('.tel')!.replaceWith(h);
      if (zal === 'ven') poslat(ui, h);
      else prijmout(h, hotovo);
    };
  e.querySelector('.hl')!.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('[data-z]') as HTMLElement | null;
    if (!b || b.dataset.z === zal) return;
    ev.stopPropagation();
    zal = b.dataset.z as 'ven';
    audio.sfx('click');
    kresli();
  });
  kresli();
}
/** Příjem na titulu, kde ještě žádná hra neběží. */
export const prijemTitul = (e: HTMLElement, hotovo: Prevzeti) => {
  e.innerHTML = `<div class="pre"><div class="hl"><h2>PŘINÉST HRU ODJINUD</h2></div><div class="tel"></div></div>`;
  const hned = zOdkazu();
  if (hned) zahodOdkaz();
  prijmout(e.querySelector('.tel')!, hotovo, hned);
};
