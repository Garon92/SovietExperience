// Kdo s hráčem jede a kdo zůstal doma. Koho není potřeba, tomu se dá odkudkoliv říct, ať jede domů, a uvolní místo někomu jinému.
import { kdyVstane } from '../game/domov';
import type { Hra } from '../game/base';
import { S, clamp, type Crew } from '../core/state';
import { mn } from '../core/rod';
import { AUT } from '../data/auta';
import { misto } from '../data/mista';
import { DOVCS, type Dov } from '../data/postava';
import { JOBS } from '../data/rules';
import type { Auto } from '../game/obchod';
import { RUCE, chybiRuce, samVlak } from '../game/doprava';
import { procNejde } from '../game/druh';
import { kdePryc, kolikParty, lezi, mistVeVlaku, stavZdravi, zdravy } from '../game/parta';
import { domov } from '../game/svet';
import { ic, por } from './kit';
import { T } from './rozhovor';

export const POSCSS = `
.psd{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:10px;min-height:0}.psd>div{display:flex;flex-direction:column;gap:9px;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent;border-radius:4px;padding:13px 15px;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2)}
.psd h4{margin:0;display:flex;align-items:baseline;gap:9px;font:400 16.5px 'Russo One';color:var(--zar2)}.psd h4 u{text-decoration:none;font:15.5px 'PT Mono';color:var(--t1);cursor:help}.psd>div>p{margin:0;font:17px/1.22 'PT Sans Narrow';color:var(--t2)}.psd>div>p.z{color:var(--zar)}
.psl{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px;align-content:start}
.psk{position:relative;display:flex;flex-direction:column;border-radius:4px;overflow:hidden;background:linear-gradient(#26221a,#16150f);box-shadow:inset 0 0 0 1px var(--l2)}.psk .por{height:206px;box-shadow:none;border-bottom:1px solid #000}.psk .por:after{content:'';position:absolute;left:0;right:0;top:120px;height:86px;background:linear-gradient(#16150f00,#16150fee)}.psk>b{position:absolute;left:12px;right:10px;top:176px;font:400 17.5px/1.1 'Russo One';color:var(--t0);text-shadow:0 2px 4px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.psk .psi{display:grid;gap:5px;padding:9px 12px 11px;flex:1;align-content:start}.psk .psi span{display:flex;gap:8px;align-items:center;font:16px 'PT Sans Narrow';color:var(--t2)}.psk .psi .i{color:var(--zar);font-size:17px}.psk .psi .z,.psk .psi .z .i{color:var(--zle)}.psk .zvt{height:5px;border-radius:3px;background:#0009;overflow:hidden;margin:1px 0 4px}.psk .zvt u{display:block;height:100%;background:#b3392c}
.psk .ptl{display:grid;gap:6px;padding:0 10px 10px}.psk .bt,.psr .bt{min-height:36px;padding:5px 10px;font-size:14px}.psk.ja{background:linear-gradient(#352c1b,#1a1811);box-shadow:inset 0 0 0 1px var(--zar)}
.psk.vol{background:#0b0b0855;box-shadow:none;border:1px dashed var(--l3);align-items:center;justify-content:center;gap:9px;padding:20px 16px;min-height:270px;text-align:center}.psk.vol .i{font-size:38px;color:var(--t3)}.psk.vol>b{position:static;color:var(--t2)}.psk.vol p{margin:0;font:16px/1.25 'PT Sans Narrow';color:var(--t3)}
.psr{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:1px 12px;align-items:center;padding:7px 10px 7px 7px;border-radius:4px;background:linear-gradient(#201d17,#16150f);box-shadow:inset 0 0 0 1px var(--l2)}.psr .por{grid-row:1/3;width:54px;height:54px;border-radius:3px;box-shadow:none}.psr b{grid-column:2;align-self:end;font:400 15.5px/1.1 'Russo One';color:var(--t1)}.psr p{grid-column:2;grid-row:2;align-self:start;margin:0;display:flex;gap:4px 12px;flex-wrap:wrap;font:15.5px 'PT Sans Narrow';color:var(--t2)}.psr p span{display:inline-flex;gap:6px;align-items:center}.psr p .i{color:var(--t3);font-size:15px}.psr p .z,.psr p .z .i{color:var(--zle)}.psr .bt{grid-column:3;grid-row:1/3}
@media(max-width:940px),(max-height:560px){.psd{grid-template-columns:1fr}.psd>div{overflow:visible}}@media(max-height:560px){.psl{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.psk .por{height:124px}.psk .por:after{top:60px;height:64px}.psk>b{top:98px;font-size:15px}.psk.vol{min-height:170px}}@media(max-width:560px){.psl{grid-template-columns:1fr 1fr}.psk .por{height:150px}.psk .por:after{top:80px;height:70px}.psk>b{top:122px;font-size:15px}.psk.vol{min-height:200px}}
`;
/** Co umí nejlíp. */
const nej = (q: Crew): string => {
  const [d, v] = (Object.entries(q.dov || {}) as [Dov, number][]).sort((a, b) => b[1] - a[1])[0] || [];
  return d ? `${DOVCS[d].toLowerCase()} ${Math.round(v!)}` : '';
};
/** Velká karta toho, kdo jede: tvář, co na palubě dělá, jak na tom je. */
const karta = (q: { por: string; name: string }, telo: string, tl = '', cls = '') =>
  `<div class="psk ${cls}">${por(q.por)}<b>${q.name}</b><div class="psi">${telo}</div>${tl ? `<div class="ptl">${tl}</div>` : ''}</div>`;
/** Kolik lidí stroj chce a co udělá, když jich je míň. */
export function posadkaVeta(a: Auto): { t: string; zle: boolean } {
  const chce = AUT[a.t].lidi || 1,
    ch = chybiRuce(a.t, a.vag),
    ted = 1 + S.parta.filter(zdravy).length;
  if (chce < 2) return { t: 'Tenhle stroj zvládneš řídit i bez pomoci.', zle: false };
  if (!ch)
    return {
      // kdo za chybějící lidi zaskočí, to se musí poznat: jednou hráč sám, jindy vagony
      t: `Stroj chce ${mn(chce, 'člověka', 'lidi', 'lidí')}${ted >= chce ? '' : samVlak() ? ', jako Strojvůdce ho zvládneš i bez nich' : ', chybějící ruce nahradí výbava vagonů'}. Jede naplno.`,
      zle: false
    };
  return {
    t: `Stroj chce ${mn(chce, 'člověka', 'lidi', 'lidí')}, ${ted > 1 ? `je vás ${ted}` : 'jedeš bez pomoci'}. Pojede, jen o ${Math.round((1 - RUCE[ch]) * 100)} % pomaleji.`,
    zle: true
  };
}
/** „1 další je na výpravě“, „2 další jsou v zajetí“. */
const kolikPryc = (k: string, n: number) =>
  `${mn(n, 'další', 'další', 'dalších')} ${n > 1 && n < 5 ? k.replace(/^je /, 'jsou ').replace('veze', 'vezou').replace('řídí vůz', 'řídí vozy') : k}.`;
/**
 * @param ptam koho se hráč chystá poslat domů: tlačítko se napřed zeptá
 */
export function htmlPosadka(G: Hra, a: Auto, ptam: string): string {
  const max = kolikParty(),
    chce = AUT[a.t].lidi || 1,
    v = posadkaVeta(a),
    kas = mistVeVlaku(),
    d = S.cities[domov()],
    doma = (d?.crew || []).filter(q => !q.vyp),
    /** Kdo doma není a proč, po skupinách: na výpravě, v zajetí, na trase, nebo se veze s hráčem. */ pryc = Object.entries(
      (d?.crew || []).reduce<Record<string, number>>((o, q) => (q.vyp && (o[kdePryc(q)] = (o[kdePryc(q)] || 0) + 1), o), {})
    ),
    lezici = (q: Crew) =>
      `<span class="z">${ic('bandage')}leží, ještě ${mn(Math.max(1, Math.ceil((kdyVstane(q) - S.t) / 60)), 'hodinu', 'hodiny', 'hodin')}</span>`,
    zdr = (q: Crew) => {
      const [h, m] = stavZdravi(G as any, q);
      return lezi(q) ? lezici(q) : `<div class="zvt" ${T('Životy', '', [['má', `${h} z ${m}`]])}><u style="width:${(h / m) * 100}%"></u></div>`;
    },
    /** co kdo na palubě dělá: kdo je potřeba u stroje, ten topí, ostatní drží hlídku */ role = (i: number) =>
      i + 1 < chce
        ? [a.t === 'parni' || a.t === 'kolos' || a.t === 'obrneny' ? 'topí v kotli' : 'pomáhá u stroje', 'fire']
        : ['hlídá, když někdo přepadne vlak', 'shield'],
    ne = domov() ? '' : 'Zatím nemáš domov, nemá kam jít',
    vezu = (S.vezu || []).filter(q => q.jede && !S.parta.some(p => p.id === q.id));
  return `<div class="psd"><div><h4>S tebou jede<u ${T('Kolik lidí jde s tebou', 'Místo přidá Velení a kasárenský vůz.', [
    ['jde s tebou', S.parta.length],
    ['vejde se', max],
    ...(kas ? [['z toho kasárna', '+' + kas] as [string, string]] : [])
  ])}>${S.parta.length} z ${max}</u></h4><p class="${v.zle ? 'z' : ''}">${v.t}</p><div class="psl">${karta({ por: 'ja', name: S.name || 'Ty' }, `<span>${ic('train')}řídí vlak</span>`, '', 'ja')}${S.parta
    .map((q, i) => {
      const [r, ri] = role(S.parta.slice(0, i).filter(zdravy).length),
        jm = q.name.split(' ')[0];
      return karta(
        q,
        `${zdr(q)}${lezi(q) ? '' : `<span>${ic(ri)}${r}</span>`}<span>${ic('star')}${nej(q) || q.lvl + '. úroveň'}</span>`,
        `<button class="bt" data-mluv="${q.id}" ${T('Promluvit', 'Zeptat se, dát dárek, zahrát karty.')}>${ic('talk')}Promluvit</button><button class="bt ${ptam === 'd' + q.id ? 'r' : ''}" data-domu="${q.id}" ${ne ? 'disabled' : ''} ${T('Poslat domů', ne ? ne + '.' : S.vlak?.j ? `${jm} vystoupí na nejbližší zastávce a vrátí se domů. Místo je volné hned.` : `${jm} se vrátí domů po svých, odkudkoliv. Uvolní místo někomu jinému.`)}>${ic('home')}${ptam === 'd' + q.id ? 'Opravdu?' : 'Poslat domů'}</button>`
      );
    })
    .join('')}${
    S.parta.length < max
      ? `<div class="psk vol">${ic('person')}<b>${mn(max - S.parta.length, 'volné místo', 'volná místa', 'volných míst')}</b><p>Oslov někoho v kterémkoliv městě, nebo si vezmi někoho z domova.</p></div>`
      : ''
  }</div>${vezu.length ? `<p>${ic('people')} Vezeš ještě: ${vezu.map(q => `${S.lide[q.id]?.name || 'někoho'} (${misto(q.kam)?.cs || '?'})`).join(', ')}. Místo v partě neberou.</p>` : ''}</div>
  <div class="dm"><h4>Doma${d ? `<u ${T('Doma', 'Kdo není s tebou, pracuje a hlídá doma.')}>${misto(d.id)?.cs || ''}</u>` : ''}</h4>${
    !d
      ? '<p>Domov zatím nemáš. Kdo se přidá, jede s tebou.</p>'
      : !doma.length
        ? `<p>Nikdo se jménem tam ${pryc.length ? 'zrovna není' : S.parta.length ? 'není, všichni jsou s tebou' : 'není'}.</p>`
        : doma
            .map(q => {
              const n = procNejde(G, q);
              return `<div class="psr">${por(q.por)}<b>${q.name}</b><p>${lezi(q) ? lezici(q) : `<span>${ic(JOBS[q.job]?.[1] || 'hand')}${nej(q)}</span>`}</p><button class="bt" data-vzit="${q.id}" ${n ? 'disabled' : ''} ${T('Vzít s sebou', n || 'Pojede s tebou a bude bojovat po tvém boku.')}>${ic('walk')}Vzít</button></div>`;
            })
            .join('')
  }${pryc.map(([k, n]) => `<p>${kolikPryc(k, n)}</p>`).join('')}</div></div>`;
}
/** Tváře těch, co jedou s hráčem, do pruhu nahoře. Klik otevře posádku. */
export const tvare = (co: string): string => {
  const n = S.parta.length;
  return `<button class="tvr" ${co} ${T(
    'Posádka',
    n ? 'Jede s tebou. Klik otevře, kdo to je a koho poslat domů.' : 'Nikdo s tebou nejede. Oslov někoho cestou, nebo si ho vezmi z domova.',
    S.parta.map(q => [q.name, lezi(q) ? 'leží' : nej(q)] as [string, string])
  )}>${
    n
      ? S.parta
          .slice(0, 5)
          .map(q => por(q.por, true))
          .join('')
      : ic('person')
  }<span>${n ? clamp(n, 1, 9) : 'bez party'}</span></button>`;
};
