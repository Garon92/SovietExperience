// Okno rozhovoru: fotka, co o člověku vím, jeho věta a co s ním jde dělat.
import { sedne } from '../render/actors';
import { POMUZE, vNouzi } from '../game/civil';
import { jmeno, novyDen, znaJmeno } from '../game/people';
import { misto } from '../data/mista';
import type { Ui } from './ui';
import type { Unit } from '../game/units';
import type { Npc } from '../game/people';
import { S, St, add, it, clamp } from '../core/state';
import { ic, im, itm, por, pct, schovej, stestiR } from './kit';
import { sance } from '../core/stesti';
import { karty } from './karty';
import { audio } from '../audio/audio';
import { promluv } from './hlas';
import { moznosti, odpovez, osloveni, Moz, Odp, Sebrane } from '../game/rozhovor';
import { znovu } from '../game/vzpominky';
import { vetaTrhu } from '../game/vliv';
import { RYS, PRN } from '../data/lide';
import { rysJm, prace, praniJak, maRys, rekni, odOka, VZT, nalada, veta } from '../game/lide';
import { nesl, slyseno } from '../game/osudy';
import { NALADY } from '../data/minulost';
import { KRAJ } from '../data/kraje';
import { DOVCS } from '../data/postava';
const q = (s: string) => s.replace(/"/g, '&quot;');
/** Vysvětlivka v atributu: nadpis | věta | řádek=číslo;… | co s tím. Stejné znaky v samotném textu se schovají a bublina je vrátí. */
export const T = (h: string, p = '', r: [string, string | number, number?][] = [], k = '') =>
  `data-tip="${q([schovej(h), schovej(p), r.map(x => x.map(schovej).join('=')).join(';'), schovej(k)].join('|'))}"`;
const zn = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n));
/** Rozpis šance do vysvětlivky. */
export const rozpis = (h: string, p: number, z: [string, number][] = [], t = '', kl = '') =>
  T(`${h}: ${sance(p, kl).p} %`, t, [...z.filter(x => Math.round(x[1])).map(x => [x[0], zn(x[1])] as [string, string]), ...stestiR(p, kl)]);
export const ROZCSS = `
.rz{display:grid;grid-template-columns:264px 1fr;gap:18px;align-items:start;width:min(900px,calc(100vw - 44px))}.rz .rzl{display:flex;flex-direction:column;gap:8px}.rz .fo2{position:relative;padding:9px 9px 34px;background:var(--kar);box-shadow:0 6px 18px #000b,inset 0 0 0 1px #211d13;transform:rotate(-1.4deg)}.rz .fo2 .por{width:246px;height:306px;box-shadow:inset 0 0 0 1px #0008,inset 0 0 44px #000a}.rz .fo2 b{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:18px 'PT Mono';color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8px}
.rz .rvk{font:14px 'PT Mono';color:var(--t2);text-align:center;margin-top:3px}.rz .rch{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.rz .chp{display:inline-flex;gap:4px;align-items:center;font:14px 'PT Sans Narrow';padding:3px 9px;border-radius:10px;background:#0b0b08cc;color:var(--t1);box-shadow:inset 0 0 0 1px var(--l3)}.rz .chp svg{font-size:16px;color:var(--t2)}.rz .chp.no{color:var(--t3);box-shadow:inset 0 0 0 1px var(--l2)}.rz .chp.zl{box-shadow:inset 0 0 0 1px #8c4a34;color:var(--t2)}.rz .chp.nw{animation:chn 1.1s both}@keyframes chn{0%{transform:scale(0) rotate(-20deg);background:#d8a83a;color:#1a1200}55%{transform:scale(1.25)}100%{transform:none}}
.rz .vzt{position:relative;height:9px;background:linear-gradient(90deg,#8c2f1c,#4a4434 48%,#4a4434 52%,#4f7a24);box-shadow:0 0 0 1px #0009;border-radius:4px;margin:3px 4px 1px}.rz .vzt i{position:absolute;top:-4px;width:5px;height:17px;margin-left:-2px;background:var(--p4);box-shadow:0 0 6px #000,0 0 5px var(--l1);border-radius:2px;transition:left .5s cubic-bezier(.3,1.5,.5,1)}.rz .pam{display:flex;gap:4px;justify-content:center;height:26px;align-items:center;font-size:20px;color:#b9a76c}.rz .pam span{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#0b0b0899}.rz .pam .z{color:#d0765a}
.rz .sp{min-height:86px;font-size:20px;display:flex;flex-direction:column;gap:6px;justify-content:center}.rz .pz{font:15px 'PT Mono';color:var(--zar)}.rz .op{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start;min-height:206px}.rz .o{min-height:48px;position:relative;padding-left:32px}.rz .o .num{position:absolute;left:9px;top:50%;transform:translateY(-50%);font:14px 'PT Mono';color:var(--t3)}.rz .o.pr1{box-shadow:inset 0 0 0 2px #c9a24a;background:linear-gradient(#5a451a66,#2a261b66),var(--p2)}.rz .o.zl{color:var(--t2)}.rz .o.zl svg{color:#c97b5c}.rz .o small{display:block;line-height:1.1}.rz .o .tx{flex:1;min-width:0}.rz .o .ar{margin-left:auto;font-size:15px!important;opacity:.6}
.rz .o .it{width:38px;height:38px;margin:-5px 0;flex:none}.rz .o .por{width:42px;height:42px;margin:-3px 2px -3px 0;flex:none;border-radius:50%;box-shadow:inset 0 0 0 1px #000,0 0 0 1px var(--l3)}.rz .dl{grid-column:1/-1}.rz .ci{display:flex;align-items:center;gap:6px;font:14px 'PT Sans Narrow';color:var(--t3);text-transform:uppercase;letter-spacing:.08em;grid-column:1/-1;margin:2px 0 -1px}
@media(max-width:760px){.rz{grid-template-columns:1fr;gap:10px}.rz .fo2{display:none}.rz .op{grid-template-columns:1fr;min-height:0}}
`;
export const ZLE = ['videl', 'zabil', 'okradl', 'hrozil', 'bil', 'lhal', 'zradil', 'odmitl', 'nechal', 'slyselz'];
export const PAMCS: Record<string, string> = {
  dal: 'Jídlo od tebe',
  stul: 'Jedli jste spolu',
  vedl: 'Cesta pod městem',
  jeho: 'Jedli jste {jeho|její} jídlo',
  dar: 'Dárek od tebe',
  dopis: 'Dopis do ruky',
  splnil: 'Splněné přání',
  odvez: 'Cesta domů',
  pomohl: 'Pomoc v nouzi',
  zahral: 'Hráli jste spolu',
  caj: 'Čaj ve dvou',
  hudba: 'Tvoje písnička',
  sachy: 'Partie šachu',
  pil: 'Pili jste spolu',
  obchod: 'Dobrý obchod',
  okradl: 'Okradení',
  hrozil: 'Vyhrožování',
  bil: 'Rvačka',
  lhal: 'Nedodržené slovo',
  zradil: 'Zrada',
  odmitl: 'Odmítnutí',
  nechal: 'Tys nechal v nouzi',
  slysel: 'Slyšel{|a} o tobě dobré',
  slyselz: 'Slyšel{|a} o tobě zlé',
  bojoval: 'Bojovali jste spolu',
  zil: 'Že žije',
  videl: 'Viděl{|a} tě krást',
  videldat: 'Viděl{|a} tě rozdávat jídlo',
  ubranil: 'Ubránil{o} jsi ulici',
  rozsvitil: 'Světlo ve městě',
  pan: 'Pán kraje je pryč',
  zabil: 'Zabil{o} jsi někoho blízkého'
};
export const PAMIC: Record<string, string> = {
  dal: 'food',
  stul: 'pot',
  vedl: 'metro',
  jeho: 'pot',
  dar: 'gift',
  dopis: 'dopis',
  splnil: 'heart',
  odvez: 'home',
  pomohl: 'hand',
  zahral: 'dice',
  caj: 'cup',
  hudba: 'music',
  sachy: 'sach',
  pil: 'flask',
  obchod: 'scales',
  okradl: 'hand',
  hrozil: 'threat',
  bil: 'fist',
  lhal: 'mask',
  zradil: 'spy',
  odmitl: 'x',
  nechal: 'flee',
  slysel: 'ear',
  slyselz: 'ear',
  bojoval: 'swords',
  zil: 'hand',
  videl: 'eye',
  videldat: 'food',
  ubranil: 'swords',
  rozsvitil: 'bulb',
  pan: 'crown',
  zabil: 'hrob'
};
const vztah = (v: number) =>
  v > 60 ? 'jako rodina' : v > 30 ? 'přátelství' : v > 10 ? 'sympatie' : v > -10 ? 'cizí' : v > -35 ? 'nedůvěra' : v > -65 ? 'zášť' : 'nenávist';
/** Levý sloupec: kdo to je. */
export function karta(n: Npc, novy = ''): string {
  const c = n.c!,
    zna = znaJmeno(n),
    ch = c.rysy.map(r => {
      if (!c.zn.includes(r))
        return `<span class="chp no" ${T('Neznámá povaha', 'Poznáš ji řečí, u vodky nebo když na tebe něco zkusí.')}>${ic('dice')}?</span>`;
      const R = RYS[r],
        p = Object.values(R.p || {}).reduce((a: number, b) => a + (b as number), 0);
      return `<span class="chp ${p < -10 ? 'zl' : ''} ${r === novy ? 'nw' : ''}" ${T(rysJm(r, c.f)[0].toUpperCase() + rysJm(r, c.f).slice(1), veta(R.t, c.f))}>${ic(R.ic)}${rysJm(r, c.f)}</span>`;
    }),
    nej = Object.entries(c.dov)
      .sort((a, b) => b[1]! - a[1]!)
      .slice(0, 3),
    vz = Math.round(c.vz),
    nal = n.beaten ? '' : nalada(c),
    // příbuzní a známí, které hráč taky zná: co udělá jednomu, dozví se druhý
    svi = (c.rod || [])
      .map(q => [q.split(':')[0], S.lide[q.slice(q.indexOf(':') + 1)]] as const)
      .filter(([, k]) => k && !k.mrtvy && zna)
      .map(
        ([d, k]) =>
          `<span class="chp ${d === 'zast' ? 'zl' : ''}" ${T(`${VZT[d]}: ${k.name}`, d === 'zast' ? 'Co pomůže jednomu, naštve druhého.' : 'Co uděláš jednomu, dozví se i druhý.', [['místo', misto(k.mesto)?.cs || '?']])}>${ic(d === 'zast' ? 'swords' : d === 'dluh' ? 'coin' : 'people')}${VZT[d]}: ${k.name.split(' ')[0]}</span>`
      );
  // z tváře se pozná jen věk od oka; zbytek řekne, až dojde na řeč
  const kdo = zna
    ? `<div class="rvk" ${T(
        prace(c)[0].toUpperCase() + prace(c).slice(1),
        'Co umí nejlíp:',
        nej.map(([d, v]) => [DOVCS[d as 'mec'], Math.round(v!)])
      )}>${c.vek} let · ${prace(c)}${c.kraj !== (S.cities[S.city].kraj || '') ? ' · ' + (KRAJ[c.kraj]?.cs || '') : ''}</div>`
    : `<div class="rvk" ${T('Neznáte se', 'Kdo to je a co umí, se dozvíš, až si promluvíte.')}>${odOka(c.vek)}</div>`;
  return `<div class="rzl"><div class="fo2">${por(n.por)}<b>${jmeno(n)}</b></div>${kdo}<div class="rch">${ch.join('')}${nal ? `<span class="chp" ${T(NALADY[nal].cs[c.f ? 1 : 0], NALADY[nal].t)}>${ic(NALADY[nal].ic)}${NALADY[nal].cs[c.f ? 1 : 0]}</span>` : ''}${svi.join('')}</div><div><div class="vzt" ${T(
    'Vztah: ' + vztah(vz),
    'Mění ho každý čin. Pamatuje si posledních pět.',
    [
      ['teď', zn(vz)],
      ['v nouzi', { ano: 'postaví se za tebe', asi: 'nejspíš se postaví za tebe', ne: 'schová se', od: `pomůže od ${zn(POMUZE)}` }[vNouzi(c)]]
    ]
  )}><i style="left:${50 + clamp(vz, -100, 100) / 2}%"></i></div></div><div class="pam">${c.pam
    .slice(-5)
    .map(([x]) => `<span class="${ZLE.includes(x) ? 'z' : ''}" ${T('Pamatuje si', veta(PAMCS[x] || x, c.f))}>${ic(PAMIC[x] || 'note')}</span>`)
    .join('')}</div></div>`;
}
/** Do okna se vejde devět voleb, každá pod svou číslicí. Co se nevejde, je na další stránce, a po poslední jde zase první. */
export function strana(L: Moz[], n: number): Moz[] {
  if (L.length < 10) return L;
  const K = Math.ceil(L.length / 8),
    i = n % K;
  return [...L.slice(i * 8, i * 8 + 8), { id: 'dalsi', cs: 'Další', ic: 'end', pod: `${i + 1} z ${K}` }];
}
export const volba = (x: Moz, i: number, cls = '') =>
  `<button class="o ${cls} ${x.zl ? 'zl' : ''}" data-o="${x.id}" ${x.off ? 'aria-disabled="true" data-off="1" style="opacity:.42"' : ''} ${x.p != null && !x.off ? rozpis(x.cs, x.p, x.z, x.t, x.kl) : T(x.cs, x.off ? x.rada || 'Teď to nejde.' : x.t || '', x.off ? [['proč', x.off]] : [])}><span class="num">${i < 9 ? i + 1 : ''}</span>${x.por ? por(x.por, true) : x.im ? `<span class="it s">${im(x.im)}</span>` : ic(x.ic)}<span class="tx">${x.cs}${x.off || x.pod ? `<small>${x.off || x.pod}</small>` : ''}</span>${x.n && x.n > 1 ? `<small style="display:inline">${x.n}×</small>` : ''}${x.p != null && !x.off ? pct(x.p, x.kl) : ''}${x.sub ? ic('end').replace('class="i"', 'class="i ar"') : ''}</button>`;
export function rozhovor(ui: Ui, u: Unit) {
  const G = ui.G,
    n = u.npc!,
    c = n.c!;
  if (n.id === 'trh') n.line = vetaTrhu(G.night() > 0.5, n.line);
  let sub = '',
    line = n.line || '…',
    got: St[] = [],
    pozn: string[] = [],
    novy = '',
    konec = false;
  if (n.beaten) {
    got = n.goods.splice(0);
    (n as any).sebral = got.map((s): Sebrane => ({ s: add(S.inv, s), n: s.n, z: s.z || 0 }));
    n.beaten = false;
    n.known = true;
  } else {
    const r = osloveni(G, u),
      v = r.ev;
    if (v) {
      void ui.situace({ s: { id: 'vst', kde: ['ulice'], ic: v.ic, t: v.t, o: v.o as any }, k: { c, u, n } }, 'ulice').then(() => {
        if (n.gone || u.st === 'mrtvy' || G.mode === 'boj' || !G.units.includes(u)) return;
        n.line = rekni('dal', c.f);
        rozhovor(ui, u);
      });
      return;
    }
    line = r.line;
  }
  if (!(n as any).sebral) {
    // co si pro tebe schoval, to dá, ještě než se zeptáš. Co měl na jazyku, tím nezapadne: řekne to příště
    const d = nesl(n);
    if (d) {
      line = d.t;
      n.line ||= d.t;
      got = [{ ...d.s }];
      audio.sfx('loot');
    }
    slyseno(c);
  }
  const e = ui.win('talk', '', {});
  ui.kdo = n;
  ui.po = () => {
    if (n.gone && G.units.includes(u)) G.zmizi(u);
    // komu se bere, když už se vzdal: pobožný parťák si to pamatuje
    if ((n as any).sebral?.length && !(n as any).vycten) {
      (n as any).vycten = 1;
      for (const d of G.druzi)
        if (d.crew && maRys(d.crew, 'pobozny')) {
          d.crew.ver = Math.max(0, (d.crew.ver ?? 50) - 4);
          ui.float(d.head, 'Bezbrannému se nebere.', '#ffb4a0');
        }
    }
  };
  if (n.trader && !n.asked) audio.scene('trade');
  setTimeout(() => e.isConnected && promluv(c, line, c.vz / 60), 260);
  const zavri = () => ui.close();
  let str = 0;
  const draw = () => {
    const o = konec ? [] : strana(moznosti(G, u, sub), str),
      pr = !sub && o[0] && ['prani', 'slib', 'hotovo'].includes(o[0].id) ? 0 : -1;
    e.innerHTML = `<div class="rz">${karta(n, novy)}<div><div class="sp pp">${line ? `<div>${line}</div>` : ''}${pozn.map(x => `<div class="pz">${x}</div>`).join('')}${got.length ? `<div class="gr">${got.map((s, i) => itm(s, i, 'pop s')).join('')}</div>` : ''}</div><div class="op">${!sub && !konec && c.prani && !o.find(x => x.id === 'nic') ? `<div class="ci">${ic(PRN[c.prani]?.ic || 'quest')} ${praniJak(c)}</div>` : ''}${o.map((x, i) => volba(x, i, i === pr ? 'pr1' : '')).join('')}${sub ? `<button class="o" data-o="zpet"><span class="num">${o.length < 9 ? o.length + 1 : ''}</span>${ic('return')}Zpět</button>` : `<button class="o ${konec ? 'dl pr1' : ''}" data-o="jit" ${T(konec ? 'Dál' : 'Odejít', '', [], 'Klávesa Esc')}><span class="num">${o.length < 9 ? o.length + 1 : ''}</span>${ic('end')}<span class="tx">${konec ? 'Dál' : 'Odejít'}</span></button>`}</div></div></div>`;
    novy = '';
  };
  draw();
  ui.zpet = () => {
    if (!sub) return false;
    sub = '';
    draw();
    return true;
  };
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const t = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement;
    if (!t || t.dataset.off) return void (t && audio.sfx('locked', { vol: 0.35 }));
    const id = t.dataset.o!;
    audio.sfx('click');
    if (id === 'jit') return zavri();
    if (id === 'dalsi') {
      str++;
      return draw();
    }
    if (id === 'zpet' || id[0] === '>') {
      sub = id !== 'zpet' ? id.slice(1) : sub.startsWith('zas:dej:') ? 'dat' : '';
      str = 0;
      return draw();
    }
    if (id === 'mistoN') {
      znovu(G, u);
      return rozhovor(ui, u);
    }
    if (id === 'obchod') return ui.trade(u);
    if (id === 'trh') return ui.trh();
    if (id === 'durak') return karty(ui, u, () => !n.gone && G.units.includes(u) && rozhovor(ui, u));
    const r: Odp = odpovez(G, u, id);
    line = r.t;
    got = r.got || [];
    pozn = r.pozn || [];
    novy = r.rys || '';
    n.line = r.t;
    if (u.cin !== 'sit' && !sedne(u.cin)) u.play('talk');
    promluv(c, line, r.ok === false ? -0.6 : c.vz / 60);
    setTimeout(() => u.st !== 'mrtvy' && u.klidne(), 1100);
    if (got.length) audio.sfx(got.some(s => (s.q || 0) > 1 || it(s).q > 1) ? 'loot_rare' : 'loot');
    if (r.ev === 'pryc' || r.ev === 'nabor') {
      konec = true;
      n.gone = true;
    }
    if (n.gone) konec = true;
    // řeč se protáhla přes půlnoc: má nové věci a nové starosti, stejně jako kdyby se s ním hráč dal do řeči ráno
    else novyDen(n);
    // dokud je na co se ptát nebo co dát, nabídka zůstává otevřená
    if (konec || sub === 'tlak' || sub.startsWith('zas:') || !moznosti(G, u, sub).some(x => !x.off)) sub = '';
    draw();
    ui.hud();
    G.checkGoals();
    G.save();
    if (r.ev === 'boj') {
      e.querySelector('.op')!.innerHTML = '';
      setTimeout(() => {
        ui.close();
        G.fight(false);
      }, 900);
    }
  });
}
