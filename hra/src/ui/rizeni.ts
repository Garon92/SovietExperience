// Ovládání čidel, signálů a přednosti proudu: jeden kus pro okno stroje, pro halu i pro velín.
import type { Cidlo, Rizeni, Signal } from '../core/state';
import { S, it, has } from '../core/state';
import { ITEMS, ORDER } from '../data/items';
import { maVyz } from '../game/vyzkum';
import { CIDEL, CISLO, SIGNALY, cis, druha, noveCidlo, posun, slovy, slovyR, vychoziSignal } from '../game/rizeni';
export { slovyR };
import type { Yard } from '../game/yard';
import { ic, im } from './kit';
import { T } from './rozhovor';
import { Vyber } from './vyber';
export const RIZCSS = `
.cid{display:flex;align-items:center;gap:5px;margin-bottom:5px;min-height:42px}.cid .it{width:42px;height:42px;flex:none}.cid>i.ci{width:42px;height:42px;flex:none;display:flex;align-items:center;justify-content:center;font-size:25px;color:var(--t2);font-style:normal}.cid.ano>i.ci{color:var(--zar)}
.cid u{flex:1;text-decoration:none}.cid button.cb{height:34px;min-width:44px;padding:0 9px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:15px 'PT Sans Narrow';cursor:pointer;white-space:nowrap}.cid button.cb:hover{filter:brightness(1.25)}.cid button.cb.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.cid button.cb.sl0{color:var(--t2)}.cid .ck{color:var(--t2);font:15px 'PT Sans Narrow';padding:0 6px;cursor:help;white-space:nowrap}.cid .ck svg{display:inline-block;font-size:17px;vertical-align:-3px;margin-right:3px}.cid .kr0 button:disabled{opacity:.3;cursor:default}.cid button.cb svg{display:inline-block;font-size:17px;vertical-align:-3px;margin-right:3px}
.cid .kr0{display:inline-flex;align-items:center;gap:1px;font:16px 'PT Mono'}.cid .kr0 b{min-width:36px;text-align:center;font-weight:400}.cid .kr0 button{width:23px;height:34px;border-radius:3px;background:var(--p3);color:var(--t1);font:18px/1 'PT Mono';cursor:pointer}.cid .kr0 button:hover{filter:brightness(1.35)}.cid .kr0.zle b{color:var(--zle)}
.cid .led{width:12px;height:12px;border-radius:50%;flex:none;background:#2f2c22;box-shadow:inset 0 0 0 1px #0008}.cid.ano .led{background:var(--dobre);box-shadow:0 0 8px #b5d67699}.cid .kz{width:28px;height:34px;flex:none;background:none;color:var(--t3);font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer}.cid .kz:hover{color:var(--zle)}
.cid .zrs{display:flex;gap:4px}.zr{width:26px;height:26px;border-radius:50%;flex:none;background:radial-gradient(circle at 36% 30%,#ffffff40,transparent 46%),var(--c);opacity:.34;cursor:pointer;box-shadow:inset 0 0 0 1px #0007;border:0;padding:0}.zr.on{opacity:1;box-shadow:0 0 12px var(--c)}.zr.sel{outline:2px solid var(--zar2);outline-offset:2px}
.cad{display:flex;align-items:center;gap:4px;margin-bottom:7px;flex-wrap:wrap}.cad>small{color:var(--t2);font:14px 'PT Mono';margin-right:3px}.cad button{width:38px;height:36px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:20px;display:flex;align-items:center;justify-content:center;cursor:pointer}.cad button:hover{color:var(--zar2);filter:brightness(1.25)}
.ckd{border-top:1px solid #ffffff14;padding-top:7px;margin-bottom:4px}.ckd .rcs{max-width:none}.ckd .rcs .it{width:44px;height:44px}
`;
/** Co je v okně zrovna rozkliknuté. */
export interface Rozklik {
  /** kterému čidlu se vybírá věc */ vec?: number;
  /** ovládání je otevřené, i když žádné čidlo ještě není */ otev?: boolean;
  vyb?: Vyber;
}
const IKONA: Record<Cidlo['k'], string> = { z: 'krabice', a: 'battery', n: 'moon', r: 'skull', t: 'cold', k: 'komin', s: 'bulb' };
const NAZEV: Record<Cidlo['k'], [string, string]> = {
  z: ['Zásoba', 'Kolik je té věci ve skladu.'],
  a: ['Akumulátory', 'Na kolik procent jsou nabité.'],
  n: ['Noc', 'Je venku tma?'],
  r: ['Nájezd', 'Je někdo cizí na dvoře?'],
  t: ['Teplota', 'Kolik je venku stupňů.'],
  k: ['Kouř', 'Kolik dvůr kouří. Kouř přitahuje nájezdníky.'],
  s: ['Signál', 'Žárovka z velínu.']
};
/** Říká čidlo zrovna ano? */
const rika = (Y: Yard, c: Cidlo): boolean => {
  const H = Y.hodnoty;
  return CISLO.has(c.k) ? !!c.on : c.k === 'n' ? H.noc !== !!c.ne : c.k === 'r' ? H.najezd !== !!c.ne : H.signal(c.s || 0) !== !!c.ne;
};
/** Kolik čidlo právě měří. */
const zasob = (i: string) => has(S.store, i) + ' ks';
const meri = (Y: Yard, c: Cidlo) =>
  c.k === 'z' ? has(S.store, c.i!) : Math.round(c.k === 'a' ? Y.hodnoty.aku : c.k === 't' ? Y.hodnoty.T : Y.hodnoty.kour);
/** Na jaké věci se dá dívat: napřed co se týká stroje, pak co je ve skladu nebo prošlo dvorem. */
function veci(Y: Yard, blizke: string[]): string[] {
  const o = new Set(blizke);
  for (const i of ORDER) if (!ITEMS[i].slot && ((Y.y.made[i] || 0) > 0 || has(S.store, i) > 0)) o.add(i);
  return [...o].filter(i => ITEMS[i]);
}
/** Řádky čidel s přidáváním. d = jméno datového atributu, který okno poslouchá. */
export function htmlCidla(Y: Yard, q: Rizeni | undefined, R: Rozklik, d: string, blizke: string[], o: { bezS?: number } = {}): string {
  const L = q?.p || [],
    a = (s: string) => `data-${d}="ri:${s}"`,
    cislo = (c: Cidlo, j: number, kde: 'n' | 'm') => {
      const n = (kde === 'n' ? c.n : c.m) || 0,
        // „nad“ se splní, až je toho víc, takže na plný sklad by čekalo navždy
        moc = c.k === 'z' && (c.o || -1) > 0 ? kde === 'n' && n >= Y.vejde(c.i!) : c.k === 'z' && kde === 'm' && n > Y.vejde(c.i!),
        // na konci stupnice tlačítko zhasne, ať nejde mačkat naprázdno
        konec = (o: 1 | -1) => {
          const k = { ...c };
          posun(k, kde, o);
          return k.n === c.n && k.m === c.m ? 'disabled' : '';
        };
      return `<span class="kr0 ${moc ? 'zle' : ''}" ${moc ? T('Tolik se nevejde', `Stroje sklad naplní jen do ${Y.vejde(c.i!)} ks.`) : ''}><button ${konec(-1)} ${a(`-${kde}:${j}`)}>−</button><b>${cis(c, n)}</b><button ${konec(1)} ${a(`+${kde}:${j}`)}>+</button></span>`;
    };
  const radky = L.map((c, j) => {
    const telo =
      c.k === 's'
        ? `<span class="zrs">${SIGNALY.map((s, n) => (n === o.bezS ? '' : `<button class="zr ${(c.s || 0) === n ? 'on sel' : ''}" style="--c:${s.c}" ${a(`s${n}:${j}`)} ${T('Signál', s.cs[0].toUpperCase() + s.cs.slice(1) + '.')}></button>`)).join('')}</span><button class="cb" ${a('e:' + j)}>${c.ne ? 'nesvítí' : 'svítí'}</button>`
        : c.k === 'n' || c.k === 'r'
          ? `<button class="cb" ${a('e:' + j)}>${slovy(c)}</button>`
          : `<button class="cb" ${a('o:' + j)}>${(c.o || -1) < 0 ? 'pod' : 'nad'}</button>${cislo(c, j, 'n')}<button class="cb ${c.m != null ? '' : 'sl0'}" ${a('d:' + j)} ${T('Až do', (c.o || -1) < 0 ? 'Rozjede se pod první hranicí a jede, dokud nedojde na druhou.' : 'Rozjede se nad první hranicí a jede, dokud neklesne na druhou.', [], c.m != null ? 'Klik: zrušit.' : 'Klik: přidat.')}>až do</button>${c.m != null ? cislo(c, j, 'm') : ''}`;
    return (
      (j
        ? `<div class="cid" style="min-height:0"><button class="cb sl0" style="height:26px" ${a('a')} ${T(q!.a ? 'Stačí jedno' : 'Musí platit všechno', 'Klik přepne.')}>${q!.a ? 'nebo' : 'a zároveň'}</button></div>`
        : '') +
      `<div class="cid ${rika(Y, c) ? 'ano' : ''}">${
        c.k === 'z'
          ? `<button class="it s ${R.vec === j ? 'sel' : ''}" ${a('v:' + j)} ${T(it(c.i!).cs, 'Klik: jiná věc.', [['ve skladu', zasob(c.i!)]])}>${im(c.i!)}</button>`
          : `<i class="ci" ${CISLO.has(c.k) ? T(NAZEV[c.k][0], '', [['teď', cis(c, meri(Y, c))]]) : ''}>${ic(IKONA[c.k])}</i>`
      }${telo}<u></u><i class="led" ${T(rika(Y, c) ? 'Teď ano' : 'Teď ne', '', CISLO.has(c.k) ? [['měří', cis(c, meri(Y, c))]] : [])}></i><button class="kz" ${a('x:' + j)} ${T('Odebrat')}>${ic('x')}</button></div>` +
      (R.vec === j && c.k === 'z'
        ? (R.vyb ||= new Vyber(`data-${d}="ri:fi:`)).html(
            veci(Y, blizke),
            i => `<button class="it s ${i === c.i ? 'sel' : ''}" ${a(`i${i}:${j}`)} ${T(it(i).cs, '', [['ve skladu', zasob(i)]])}>${im(i)}</button>`
          )
        : '')
    );
  }).join('');
  const druhy = (['z', 'a', 'n', 'r', 't', 'k', 's'] as Cidlo['k'][]).filter(
    k => (k !== 's' || maVyz('velin')) && (k !== 'a' || maVyz('akumulator')) && (CISLO.has(k) || !L.some(c => c.k === k) || k === 's')
  );
  return (
    radky +
    (L.length < CIDEL
      ? `<div class="cad"><small>${L.length ? '+' : 'když'}</small>${druhy.map(k => `<button ${a('n' + k)} ${T(NAZEV[k][0], NAZEV[k][1])}>${ic(IKONA[k])}</button>`).join('')}</div>`
      : '')
  );
}
/** Kdy má stroj běžet a kdy dostane proud. */
export function htmlKdy(
  Y: Yard,
  m: { kdy?: Rizeni; pt?: 1 | -1 },
  R: Rozklik,
  d: string,
  blizke: string[],
  o: { slovo?: string; proud?: boolean } = {}
): string {
  const cid = maVyz('cidla'),
    pr = maVyz('prednost') && o.proud;
  if (!cid && !pr) return '';
  const a = (s: string) => `data-${d}="ri:${s}"`,
    ma = !!m.kdy?.p.length;
  return `<div class="ckd">${
    !cid
      ? ''
      : ma || R.otev
        ? `<div class="mono sm" style="margin:0 0 5px">${o.slovo || 'Jede, jen když'}</div>${htmlCidla(Y, m.kdy, R, d, blizke)}`
        : `<button class="bt" style="width:100%;margin-bottom:7px" ${a('otev')} ${T('Čidla', 'Řekneš, kdy to má běžet. Zbytek hlídá dvůr sám.')}>${ic('cidlo')}${o.slovo ? 'Dává pořád' : 'Jede pořád'}</button>`
  }${
    pr
      ? `<div class="cid"><i class="ci" ${T('Přednost', 'Když proud nestačí, dostanou ho napřed ti první.')}>${ic('bolt')}</i>${(
          [
            [1, 'první'],
            [0, 'běžně'],
            [-1, 'co zbude']
          ] as [number, string][]
        )
          .map(([n, cs]) => `<button class="cb ${(m.pt || 0) === n ? 'on' : ''}" ${a('p:' + n)}>${cs}</button>`)
          .join('')}</div>`
      : ''
  }</div>`;
}
/** Klik do ovládání. Vrací true, když se něco změnilo a má se uložit. */
export function klikRizeni(
  akce: string,
  m: { kdy?: Rizeni; pt?: 1 | -1 },
  R: Rozklik,
  blizke: string[],
  /** signály dvora a barva, která se právě nastavuje */ o: { sig?: Signal[]; bezS?: number } = {}
): boolean {
  if (akce === 'otev') return (void (R.otev = true), false);
  const [co, jj] = akce.split(':'),
    j = +jj,
    q = (m.kdy ||= { p: [] }),
    c = q.p[j],
    pod = (kde: 'n' | 'm', o: 1 | -1) => posun(c, kde, o);
  let zm = true;
  if (co === 'fi') return (void R.vyb?.klik(jj), false);
  if (co === 'p') m.pt = (j || undefined) as 1 | -1 | undefined;
  else if (co === 'a') q.a = q.a ? undefined : 1;
  else if (co.length === 2 && co[0] === 'n') {
    if (q.p.length < CIDEL) {
      const k = co[1] as Cidlo['k'];
      q.p.push(noveCidlo(k, blizke[0] || 'uhli', k === 's' ? vychoziSignal(o.sig, o.bezS) : 0));
      R.vec = k === 'z' ? q.p.length - 1 : undefined;
    }
  } else if (!c) zm = false;
  else if (co === 'v') {
    R.vec = R.vec === j ? undefined : j;
    zm = false;
  } else if (co === 'x') {
    q.p.splice(j, 1);
    R.vec = undefined;
  } else if (co === 'e') c.ne = c.ne ? undefined : 1;
  else if (co === 'o') {
    c.o = (c.o || -1) < 0 ? 1 : -1;
    delete c.m;
    delete c.on;
  } else if (co === 'd') druha(c);
  else if (co[0] === '+' || co[0] === '-') pod(co[1] as 'n' | 'm', co[0] === '+' ? 1 : -1);
  else if (co[0] === 's') c.s = +co.slice(1);
  else if (co[0] === 'i') {
    c.i = co.slice(1);
    delete c.on;
    R.vec = undefined;
  }
  if (!q.p.length) m.kdy = undefined;
  return zm;
}
