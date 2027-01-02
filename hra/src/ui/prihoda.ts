// Okno příhody: obrázek nebo tvář, jedna věta, volby a co z nich vyšlo.
import { mn } from '../core/rod';
import type { Ui } from './ui';
import type { Fx, Vol } from '../data/events';
import type { Sit, Kde } from '../data/situace';
import { S, clamp, temp } from '../core/state';
import { el, ic, im, itm, por, pct } from './kit';
import { audio } from '../audio/audio';
import { Kdo, type Smi, dilJidla, smi, sanceV, text, ucin, zaplat, povCs, naSvych, doKdy, vSazce } from '../game/rezie';
import { hod } from '../core/stesti';
import { cvic } from '../game/vyvoj';
import { T, rozpis } from './rozhovor';
import { UCINKY } from '../data/ucinky';
import { it } from '../core/state';
export const PRICSS = `
.pri .dalj{margin-left:-34px;box-shadow:-3px 0 6px #000a}.pri{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,94vw);padding:0!important;overflow:visible}.pri .hl{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;padding:16px 18px 12px}.pri .obr{width:118px;height:118px;border-radius:50%;display:grid;place-items:center;font-size:70px;color:var(--zar);background:radial-gradient(circle at 40% 30%,var(--p4),var(--p1) 72%);box-shadow:inset 0 0 0 2px #000,0 0 0 2px var(--l3),inset 0 0 30px #000}.pri .obr svg{filter:drop-shadow(0 3px 5px #000)}.pri .por{width:118px;height:118px;border-radius:50%;box-shadow:inset 0 0 0 2px #000,0 0 0 2px var(--l3)}.pri .dva{display:flex}.pri .dva .por+.por{margin-left:-44px;margin-top:26px}
.pri .sp{margin:0;min-height:96px;font-size:20px;display:flex;flex-direction:column;justify-content:center;gap:7px}.pri .op{padding:0 18px 18px;gap:7px}.pri .o{min-height:50px;position:relative;padding-left:34px;font-size:16px}.pri .o .num{position:absolute;left:11px;font:14px 'PT Mono';color:var(--t3)}.pri .o .it{width:40px;height:40px;margin:-4px 0;flex:none}.pri .o .tx{flex:1}.pri .o small{display:block;line-height:1.15}.pri .o .pcz{color:var(--zle)}.pri .o .rb+.p{margin-left:10px}.pri .o .dik{margin-left:auto;font:14px 'PT Sans Narrow';color:var(--zar2);display:flex;gap:4px;align-items:center}.pri .o .dik+.p{margin-left:10px}.pri .o .rb{margin-left:auto;font:15px 'PT Mono';color:var(--zar)}
.pri .pas3{display:flex;gap:7px;padding:0 18px 12px;flex-wrap:wrap}.pri .pas3>span{flex:1;min-width:104px;display:flex;align-items:center;gap:9px;padding:7px 11px;border-radius:5px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l1);font:16px 'Russo One';color:var(--t1)}.pri .zt3>span{box-shadow:inset 0 0 0 1px #b2584a88,inset 3px 0 0 #b2584a}.pri .pas3 svg{font-size:20px;color:var(--t2);flex:none}.pri .zt3 svg{color:#d98a7a}.pri .pas3 small{display:block;font:13px 'PT Mono';color:var(--t3)}.pri .pas3 .zle{color:var(--zle)}.pri .pas3 .dob{color:var(--dobre)}
.pri .vys{display:flex;flex-wrap:wrap;gap:4px 14px;font:15px 'Russo One'}.pri .vys span{display:inline-flex;gap:4px;align-items:center}.pri .vys svg{font-size:17px}.pri .vys .d{color:var(--dobre)}.pri .vys .z{color:var(--zle)}.pri .pz{font:15px 'PT Mono';color:var(--t2)}.pri .kos{position:absolute;right:18px;top:-26px;width:52px;height:52px;border-radius:8px;display:grid;place-items:center;font:20px 'Russo One';background:var(--kar);color:var(--t1);box-shadow:0 5px 14px #000a,inset 0 0 0 2px #211d13;animation:kos .5s cubic-bezier(.2,1.5,.4,1) both}.pri .kos.z{background:linear-gradient(145deg,#d8866a,#8c3a24);color:#fff0dc}@keyframes kos{0%{transform:translateY(-70px) rotate(-260deg) scale(.4);opacity:0}100%{transform:rotate(-7deg)}}
`;
const STAV: [keyof Fx, string, string][] = [
  ['hp', 'zdraví', 'heart'],
  ['warm', 'teplo', 'warm'],
  ['food', 'jídlo', 'food'],
  ['water', 'voda', 'water'],
  ['rad', 'záření', 'rad'],
  ['nrg', 'odpočinek', 'nrg'],
  ['calm', 'klid domu', 'quiet'],
  ['h', 'h', 'clock'],
  ['vz', 'vztah', 'heart2'],
  ['ver', 'věrnost', 'hand'],
  ['nal', 'nálada doma', 'people'],
  ['xp', 'zkušenosti', 'star']
];
/** Kdo nemá co dát, nikoho neodmítl: pověst ani vztahy tím netrpí. */
const bezViny = (f: Fx): Fx => {
  const o: Fx = { ...f };
  if (o.pov) o.pov = Object.fromEntries(Object.entries(o.pov).filter(x => x[1] > 0));
  for (const q of ['vz', 'ver', 'nal'] as const) if ((o[q] || 0) < 0) delete o[q];
  return o;
};
/** Prochladnout se dá jen v zimě. Čím tepleji je, tím míň teplo ubývá; ve vedru dá stejná dřina místo toho žízeň. */
export function podlePocasi(f: Fx, T = temp()): Fx {
  if ((f.warm || 0) >= 0) return f;
  const w = Math.round(f.warm! * clamp((18 - T) / 22, 0, 1)),
    o: Fx = { ...f, warm: w };
  if (!w) delete o.warm;
  if (T > 25 && !f.water) o.water = Math.round(f.warm! * 0.4);
  return o;
}
const pm = (n: number) => (n > 0 ? '+' : '−') + String(Math.abs(Math.round(n * 10) / 10)).replace('.', ',');
/** Řádek s čísly, co se změnilo. */
export function vysledek(f: Fx): string {
  const o = STAV.filter(x => f[x[0]]).map(([k, cs, i]) => {
    const v = f[k] as number,
      d = k === 'rad' || k === 'h' ? v < 0 : v > 0;
    return `<span class="${d ? 'd' : 'z'}">${ic(i)}${k === 'h' ? pm(v) + ' h' : cs + ' ' + pm(v)}</span>`;
  });
  for (const [p, n] of Object.entries(f.pov || {})) if (n) o.push(`<span class="${n > 0 ? 'd' : 'z'}">${ic('flag')}${povCs(p)} ${pm(n)}</span>`);
  if (f.uc && UCINKY[f.uc[0]]) o.push(`<span class="${UCINKY[f.uc[0]].dob ? 'd' : 'z'}">${ic(UCINKY[f.uc[0]].ic)}${UCINKY[f.uc[0]].cs}</span>`);
  return o.length ? `<div class="vys">${o.join('')}</div>` : '';
}
/** Co volba stojí, jednou větou. */
const seznam = (L: [string, number][]) => L.map(([i, n]) => it(i).cs.toLowerCase() + (n > 1 ? ' ' + n + '×' : '')).join(', ');
export const stoji = (o: Vol, { im: i, jid = [], cizi }: Pick<Smi, 'im' | 'jid' | 'cizi'>) =>
  o.da
    ? 'Dáš: ' + seznam([...o.da, ...(o.jid ? jid : [])])
    : o.jid
      ? `Dáš nejlevnější jídlo: ${seznam(jid)}`
      : o.jidD
        ? `Dáš ${mn(dilJidla(o), 'kus', 'kusy', 'kusů')} jídla ze skladu: ${seznam(jid.slice(0, 5))}${jid.length > 5 ? ' a další' : ''}. Zamčené ti zůstane.`
        : o.strel
          ? `${it(i!).cs}, ${o.strel === 1 ? 'padne' : o.strel < 5 ? 'padnou' : 'padne'} ${mn(o.strel, 'náboj', 'náboje', 'nábojů')}${cizi ? '. Vlastní nemáš, zásilce bude chybět ' + cizi : ''}`
          : o.cepice
            ? `Dáš: ${it(i!).cs.toLowerCase()}${S.inv.some(s => s.i === i) ? ' z batohu' : ' z hlavy'}`
            : vSazce(o)
              ? `Když prohraješ, přijdeš o ${vSazce(o)} ₽`
              : '';
/** Situace do okna. Navíc smí mít vlastní obrázek místo ikony a řádek s čísly mezi větou a volbami. */
export type Vjev = Pick<Sit, 't' | 'ic' | 'o' | 'plati'> & {
  obr?: string;
  pas?: string;
  /** co hráč dohodou ztratí: musí to vědět dřív, než klikne */ ztrata?: { ic: string; t: string; m: string };
};
/** Ukáže situaci v daném hostiteli a počká, až ji hráč dohraje. Vrací boj, když z ní vznikl. */
export function prihoda(
  ui: Ui,
  host: HTMLElement,
  v: { s: Vjev; k: Kdo; probehla?: () => void },
  kde: Kde,
  /** volba skončí bojem: volá se dřív, než se uloží její následky */ boj?: (b: [string, number]) => void
): Promise<{ boj?: [string, number]; po?: () => void }> {
  return new Promise(done => {
    const G = ui.G,
      { s, k } = v,
      p = k.q || k.c,
      V = (s.o as Vol[]).map((o, i) => ({ o, i, m: smi(o, G, kde), s: sanceV(o) })).filter(x => x.m.vid),
      tx = (t: string) => text(kde === 'cesta' ? naSvych(t) : t, k),
      obr = p
        ? k.q2
          ? `<div class="dva">${por(p.por, true)}${por(k.q2.por, true)}</div>`
          : por(p.por, true)
        : s.obr || `<div class="obr">${ic(s.ic)}</div>`,
      e = el(
        `<div class="w pl pri"><div class="hl">${obr}<div class="sp pp"><div>${tx(s.t)}</div></div></div>${s.pas ? `<div class="pas3">${s.pas}</div>` : ''}${s.ztrata ? `<div class="pas3 zt3"><span>${ic(s.ztrata.ic)}<b>${s.ztrata.t}<small>${s.ztrata.m}</small></b></span></div>` : ''}<div class="op">${V.map(
          ({ o, i, m, s: q }, j) => {
            const cs = tx(o.cs);
            return `<button class="o" data-v="${i}" ${m.ok ? '' : 'data-off="1" style="opacity:.42"'} ${m.ok ? (q.p < 100 ? rozpis(cs, q.p, q.z, stoji(o, m) || 'Co se stane, uvidíš až potom.', 'prihoda') : T(cs, [o.co ? o.co[0].toUpperCase() + o.co.slice(1) : '', m.dik ? 'Můžeš díky: ' + m.dik : '', stoji(o, m)].filter(Boolean).join('. '))) : T(cs, 'Teď to nejde.', [['proč', m.proc || '']])}><span class="num">${j + 1}</span>${
              m.im
                ? `<span class="it s">${im(m.im)}</span>${
                    m.ok && m.jid && !o.da
                      ? m.jid
                          .slice(1, 3)
                          .map(q => `<span class="it s dalj">${im(q[0])}</span>`)
                          .join('')
                      : ''
                  }`
                : ic(o.ic)
            }<span class="tx">${cs}${m.ok ? (m.cizi ? '<small class="pcz">náboji ze zásilky</small>' : '') : `<small>${m.proc}</small>`}${o.co ? `<small class="co2">${o.co}</small>` : ''}</span>${m.ok && m.dik ? `<span class="dik">${ic('star')}${m.dik}</span>` : ''}${o.rub ? `<span class="rb">${o.rub} ₽</span>` : ''}${m.ok && o.jidD ? `<span class="rb">${dilJidla(o)}×</span>` : ''}${o.vp ? `<span class="rb">${o.vp}</span>` : m.ok && vSazce(o) ? `<span class="rb">v sázce ${vSazce(o)} ₽</span>` : ''}${m.ok && q.p < 100 ? pct(q.p, 'prihoda') : ''}</button>`;
          }
        ).join('')}${
          // komu u hlasu něco chybí, ten pro to může odejít a vrátit se
          kde === 'hlas' && V.some(x => !x.m.ok)
            ? `<button class="o" data-e="0" ${T('Zatím to nechat', 'Nic se nestane. Můžeš se sem vrátit.')}><span class="num">${V.length + 1}</span>${ic('zpet')}Zatím to nechat</button>`
            : ''
        }</div></div>`
      );
    let vys: { boj?: [string, number]; po?: () => void } = {},
      hotovo = false;
    audio.sfx('paper');
    host.append(e);
    // kdyby okno něco smetlo, hra na něj nesmí čekat navěky
    const hlid = setInterval(() => {
      if (e.isConnected) return;
      clearInterval(hlid);
      done(vys);
    }, 400);
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const t = ev.target as HTMLElement,
        b = t.closest('[data-v]') as HTMLElement;
      if (b && !hotovo) {
        if (b.dataset.off) return void audio.sfx('locked', { vol: 0.35 });
        const x = V.find(y => y.i === +b.dataset.v!)!,
          h = x.s.p >= 100 ? { ok: true, znovu: false } : hod(x.s.p, 'prihoda'),
          nemel = V.length > 1 && V.every(y => y === x || (!y.m.ok && !!(y.o.da || y.o.ma || y.o.jid || y.o.rub || y.o.az || y.o.strel))),
          f0 = h.ok ? x.o.ok : x.o.no || x.o.ok,
          f = doKdy(podlePocasi(nemel ? bezViny(f0) : f0));
        // o co šlo, už mezitím neplatí: nic se nezaplatí a okno zmizí
        if (s.plati && !s.plati()) {
          clearInterval(hlid);
          e.remove();
          return done(vys);
        }
        // co stálo na tlačítku, muselo platit i teď: bez zaplacení se nestane nic
        if (!smi(x.o, G, kde).ok) return void ((b.dataset.off = '1'), (b.style.opacity = '.42'), audio.sfx('locked', { vol: 0.35 }));
        hotovo = true;
        // teprve teď se opravdu stala
        v.probehla?.();
        zaplat(x.o, kde, G, v.k);
        if (x.o.dov) cvic(x.o.dov[0], 22, 'prih');
        else if (x.o.m === 'talk') cvic('rec', 18, 'prih');
        if (f.boj) boj?.(f.boj);
        const r = ucin(G, f, k, kde);
        vys = { boj: r.boj, po: f.po };
        if (x.o.hned) {
          clearInterval(hlid);
          e.remove();
          return done(vys);
        }
        audio.sfx(r.got.some(s => (s.q || 0) > 1 || it(s).q > 1) ? 'loot_rare' : h.ok ? 'loot' : 'hit');
        e.querySelector('.sp')!.innerHTML =
          `<div>${tx(r.f.t)}</div>${r.got.length ? `<div class="gr">${r.got.map((s, j) => itm(s, j, 'pop s')).join('')}</div>` : ''}${r.pozn.map(z => `<div class="pz">${z}</div>`).join('')}${vysledek(r.f)}`;
        if (x.s.p < 100)
          e.append(
            el(
              `<div class="kos ${h.ok ? '' : 'z'}" ${T(h.ok ? 'Vyšlo to' : 'Nevyšlo to', 'Šance byla ' + x.s.p + ' %.' + (h.znovu ? ' Napodruhé, díky štěstí.' : ''))}>${ic(h.ok ? 'check' : 'x')}</div>`
            )
          );
        e.querySelector('.pas3')?.remove();
        e.querySelector('.op')!.innerHTML =
          `<button class="o pr1" data-e="1"><span class="num">1</span>${ic(r.boj ? 'swords' : 'end')}${r.boj ? 'Do boje' : 'Dál'}</button>`;
        ui.hud();
      } else if (t.closest('[data-e]')) {
        clearInterval(hlid);
        e.remove();
        S.hp = clamp(S.hp, 1, 999);
        done(vys);
      }
    });
  });
}
