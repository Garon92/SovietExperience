// Okno rozhovoru s vlastním člověkem: fotka, věrnost, jeho věta a co s ním jde dělat.
import { audio } from '../audio/audio';
import { S, clamp, type Crew } from '../core/state';
import { JOBS } from '../data/rules';
import { RYS } from '../data/lide';
import { coChce, doRana, moznostiDruh, naladaCs, odpovezDruh, osloven, sKym, vedeKudy, verNavic } from '../game/druh';
import { smir } from '../game/domov';
import { prace, rysJm, veta } from '../game/lide';
import { jeMuj, lezi, mujClovek, stavZdravi } from '../game/parta';
import type { Unit } from '../game/units';
import { sedne } from '../render/actors';
import { promluv } from './hlas';
import { karty } from './karty';
import { ic, por } from './kit';
import { PAMCS, PAMIC, T, ZLE, strana, volba } from './rozhovor';
import type { Ui } from './ui';

/** Co věrnost znamená a co ji zvedá. Stejně na kartě i v rozhovoru. */
export function vernostTip(ui: Ui, q: Crew, vedleNej: Crew[] = []): string {
  const r = doRana(ui.G as any, q),
    uStolu = sKym(ui.G as any, q);
  return T('Věrnost ' + Math.round(q.ver ?? 50), 'Pod 20 začne balit. Nad 80 tě nikdy nezradí.', [
    ['do rána', r.t, Math.sign(r.v)],
    ['splněné přání', verNavic(q) ? '+' + verNavic(q) : 'potěší'],
    ['dárek, posezení', 'až +9'],
    ['výbava', '+6'],
    ...vedleNej
      .filter(x => x !== q && smir(q, x))
      .map(x => ['nesnese: ' + x.name.split(' ')[0], uStolu.includes(x) ? '−1 denně' : 'teď tu není, nic neubírá'] as [string, string])
  ]);
}
/** Levý sloupec: kdo to je a jak na tom je. */
function karta(ui: Ui, q: Crew, novy: string): string {
  const c = S.lide[q.id],
    ver = Math.round(q.ver ?? 50),
    [h, max] = stavZdravi(ui.G, q),
    [nal, nic] = naladaCs(q),
    ch = (q.rysy || []).map(r =>
      q.zn?.includes(r)
        ? `<span class="chp ${r === novy ? 'nw' : ''}" ${T(rysJm(r, q.f)[0].toUpperCase() + rysJm(r, q.f).slice(1), veta(RYS[r].t, q.f))}>${ic(RYS[r].ic)}${rysJm(r, q.f)}</span>`
        : `<span class="chp no" ${T('Neznámá povaha', 'Poznáš ji, když se budete víc bavit.')}>${ic('dice')}?</span>`
    );
  return `<div class="rzl"><div class="fo2">${por(q.por)}<b>${q.name}</b></div><div class="rvk">${[q.vek ? q.vek + ' let' : '', c ? prace(c) : ''].filter(Boolean).join(' · ')}</div><div class="rch">${ch.join('')}<span class="chp" ${T('Nálada', 'Mění, jak dobře pracuje. Když je dlouho špatná, klesá i věrnost.')}>${ic(nic)}${nal}</span><span class="chp" ${S.parta.includes(q) ? T('S tebou', 'Jde s tebou a bojuje po tvém boku.') : T(JOBS[q.job]?.[0] || 'Doma', JOBS[q.job]?.[2] || 'Doma si práci najde.')}>${ic(lezi(q) ? 'bandage' : S.parta.includes(q) ? 'walk' : JOBS[q.job]?.[1] || 'hand')}${lezi(q) ? 'stůně' : S.parta.includes(q) ? 'jde s tebou' : JOBS[q.job]?.[0].toLowerCase() || 'doma'}</span>${lezi(q) || h >= max ? '' : `<span class="chp zl">${ic('heart')}${h} z ${max}</span>`}</div><div><div class="vzt" ${vernostTip(ui, q, [...S.parta, ...ui.G.c.crew])}><i style="left:${clamp(ver, 1, 99)}%"></i></div><div class="rvk">věrnost ${ver}</div></div>${
    c?.pam.length
      ? `<div class="pam">${c.pam
          .slice(-5)
          .map(([x]) => `<span class="${ZLE.includes(x) ? 'z' : ''}" ${T('Pamatuje si', veta(PAMCS[x] || x, q.f))}>${ic(PAMIC[x] || 'note')}</span>`)
          .join('')}</div>`
      : ''
  }</div>`;
}
/** Otevře rozhovor. Postava u toho být nemusí: z karty se dá mluvit i s tím, kdo stojí za dveřmi, a `kam` tam pak vrátí. */
export function druhOkno(ui: Ui, q: Crew, u0?: Unit, kam?: () => void) {
  const G = ui.G as any,
    e = ui.win('talk', '', {}),
    /** Kdo si vyšel s hráčem, má ve světě novou postavu. */
    telo = (): Unit | undefined => (u0 && G.units.includes(u0) ? u0 : G.units.find((x: Unit) => mujClovek(x) === q)),
    znovu = () => (S.parta.includes(q) || G.c.crew.includes(q)) && druhOkno(ui, q, telo(), kam);
  let sub = '',
    line = osloven(G, q),
    pozn: string[] = [],
    novy = '',
    konec = false;
  setTimeout(() => e.isConnected && promluv({ id: q.id, f: q.f, vek: q.vek }, line, q.mood / 3), 260);
  /** Mezi dvěma větami uběhl čas a on se sbalil: rozhovor tím končí. */
  const odesel = () => {
    if (konec || jeMuj(q)) return false;
    line = '';
    pozn = [`${q.name.split(' ')[0]} ${q.f ? 'odešla' : 'odešel'}. Už se nevrátí.`];
    sub = '';
    return (konec = true);
  };
  let str = 0;
  const draw = () => {
    const o = konec ? [] : strana(moznostiDruh(G, q, sub), str),
      chce = sub || konec || !o[0] || !['prani', '>zas:prani', 'slib', '>spolu'].includes(o[0].id) ? null : coChce(q),
      n = o.length < 9 ? o.length + 1 : '';
    e.innerHTML = `<div class="rz">${karta(ui, q, novy)}<div><div class="sp pp">${line ? `<div>${line}</div>` : ''}${pozn.map(x => `<div class="pz">${x}</div>`).join('')}</div><div class="op">${chce ? `<div class="ci">${ic(chce[0])} ${chce[1]}</div>` : ''}${o
      .map((x, i) => volba(x, i, chce && !i ? 'pr1' : ''))
      .join(
        ''
      )}${sub ? `<button class="o" data-o="zpet"><span class="num">${n}</span>${ic('return')}Zpět</button>` : `<button class="o ${konec ? 'dl pr1' : ''}" data-o="jit" ${T(konec ? 'Dál' : 'Odejít', '', [], 'Klávesa Esc')}><span class="num">${n}</span>${ic('end')}<span class="tx">${konec ? 'Dál' : 'Odejít'}</span></button>`}</div></div></div>`;
    novy = '';
  };
  draw();
  if (kam) ui.zpatky('Karta', kam);
  const odkud = ui.zpet;
  ui.zpet = () => {
    if (!sub) return (kam && odkud?.()) || false;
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
    if (id === 'jit') return ui.close();
    if (odesel()) return draw();
    if (id === 'dalsi') {
      str++;
      return draw();
    }
    if (id === 'zpet' || id[0] === '>') {
      str = 0;
      sub = id !== 'zpet' ? id.slice(1) : sub.startsWith('zas:dej:') ? 'dat' : '';
      return draw();
    }
    if (id === 'durak') return karty(ui, undefined, znovu, q.id);
    if (id === 'karta') {
      ui.base('lide', q.id);
      return ui.zpatky('K rozhovoru', znovu);
    }
    const r = odpovezDruh(G, q, id, line);
    // jde napřed a hráč za ním: okno by překáželo
    if (r.ev === 'vede') {
      ui.close();
      return vedeKudy(G, q);
    }
    line = r.t;
    pozn = r.pozn || [];
    novy = r.rys || '';
    // kdo šel z cizího města domů, ten už tu nestojí
    if (r.ev === 'pryc') konec = true;
    if (odesel()) {
      draw();
      ui.hud();
      return G.save();
    }
    const u = telo();
    if (u && !u.stune && u.cin !== 'sit' && !sedne(u.cin)) {
      u.play('talk');
      setTimeout(() => u.st !== 'mrtvy' && u.klidne(), 1100);
    }
    promluv({ id: q.id, f: q.f, vek: q.vek }, line, r.ok === false ? -0.6 : q.mood / 3);
    // dokud je na co se ptát nebo co dát, nabídka zůstává otevřená
    if (konec || sub.startsWith('zas:') || !moznostiDruh(G, q, sub).some(x => !x.off)) sub = '';
    draw();
    ui.hud();
    G.checkGoals();
    G.save();
  });
}
