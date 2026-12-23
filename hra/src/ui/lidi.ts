// Domov, záložka Lidé: kdo u mě žije, co umí, co dělá, co má na sobě a co by chtěl.
import type { Ui } from './ui';
import { S, St, Crew, it, take, add, has, spend, clamp } from '../core/state';
import { ic, im, itm, por } from './kit';
import { audio } from '../audio/audio';
import { DOVCS, DOV, Dov } from '../data/postava';
import { RYS } from '../data/lide';
import { JOBS } from '../data/rules';
import { rysJm, prace, praniJak, pamatuj } from '../game/lide';
import { platny, smir, PRACED } from '../game/domov';
import { vem, kolikParty, naUroven } from '../game/parta';
import { slib, ukolOd, hotovyUkol } from '../game/ukoly';
import { VYPRAVY, TypV, vypravy, kolikVyprav, nebezpeci, vysli } from '../game/vyprava';
import { dni } from './kit';
import { dayN } from '../core/state';
import { T } from './rozhovor';
import type { Slot } from '../data/items';
export const LIDCSS = `
.ld{display:grid;grid-template-columns:300px 1fr;gap:12px;height:min(66vh,580px)}.ld .ls{overflow:auto;display:flex;flex-direction:column;gap:5px;padding-right:3px}.ld .lr{display:grid;grid-template-columns:54px 1fr auto;gap:9px;align-items:center;padding:6px 9px 6px 6px;border-radius:4px;background:#14170fcc;box-shadow:inset 0 0 0 1px #4a5040;text-align:left;color:#e2d5aa}.ld .lr:hover{background:#2a2f24}.ld .lr.on{background:#3b3a24;box-shadow:inset 0 0 0 2px #c9a24a}.ld .lr .por{width:54px;height:54px;border-radius:50%}.ld .lr b{font:400 15px 'Russo One';display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ld .lr small{font:14px 'PT Sans Narrow';color:#b3a67f;display:flex;gap:5px;align-items:center}.ld .lr .vr{height:4px;border-radius:2px;background:#0008;margin-top:4px}.ld .lr .vr i{display:block;height:100%;border-radius:2px;background:#8fae4a}.ld .lr .st{display:flex;flex-direction:column;gap:2px;font-size:17px;color:#e0a25a}
.ld .dt{overflow:auto;padding:14px 16px;border-radius:4px;display:grid;grid-template-columns:172px 1fr;gap:12px 18px;align-content:start}.ld .dt .fo3 .por{width:172px;height:212px;box-shadow:0 0 0 6px #e6dbbb,0 5px 14px #0008}.ld .dt h3{font-size:22px;color:#2a1c0a;display:flex;gap:10px;align-items:baseline}.ld .dt h3 small{font:15px 'PT Mono';color:#6b5832}.ld .dvd{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin-top:8px}.ld .dvd div{display:grid;grid-template-columns:20px 108px 1fr 26px;gap:6px;align-items:center;font:15px 'PT Sans Narrow';color:#3a2b14}.ld .dvd svg{font-size:18px;color:#6b4a1c}.ld .dvd u{height:7px;background:#0002;box-shadow:inset 0 0 0 1px #6b572f66;display:block;text-decoration:none}.ld .dvd u i{display:block;height:100%;background:#7a5a24}.ld .dvd b{font:400 14px 'Russo One';text-align:right}
.ld .pj{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.ld .pj button{display:grid;grid-template-columns:30px 1fr;gap:2px 8px;align-items:center;text-align:left;padding:7px 9px;border-radius:3px;background:#e9dcb4a0;box-shadow:inset 0 0 0 1px #6b572f;color:#2a1c0a;font:400 14px 'Russo One'}.ld .pj button svg{font-size:27px;color:#6b4a1c;grid-row:1/3}.ld .pj button small{font:14px 'PT Sans Narrow';color:#5a4520}.ld .pj button:hover{background:#f5ecd0}.ld .pj button.on{background:#5a2a1c;color:#f1dfb0}.ld .pj button.on svg,.ld .pj button.on small{color:#f1c98a}.ld .pj button:disabled{opacity:.4}
.ld .vyb{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ld .vyb .sl{width:62px;height:62px;cursor:pointer}.ld .vyb .sl.on{box-shadow:0 0 0 3px #a3301c}.ld .vyb .gr{padding:6px;background:#0001;box-shadow:inset 0 0 0 1px #6b572f55;flex:1;min-height:62px}.ld .cn{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}.ld .cn .bt{min-height:40px}.ld .chp{display:inline-flex;gap:4px;align-items:center;font:15px 'PT Sans Narrow';padding:3px 9px;border-radius:10px;background:#2a1c0a;color:#f0e0b0}.ld .chp.no{background:#0002;color:#6b5832}.ld .chp svg{font-size:16px}.ld .rch{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ld .zv{display:flex;gap:8px;align-items:center;padding:7px 9px;font:15px 'PT Sans Narrow';color:#cdbf95}.ld .zv svg{font-size:24px;color:#c9a24a}
.ld .vpr{margin-top:8px;padding:9px 10px;border-radius:4px;background:#1a1d14cc;box-shadow:inset 0 0 0 1px #4a5040;display:grid;gap:6px}.ld .vpr h4{margin:0;font:400 15px 'Russo One';color:#e9dcae;display:flex;gap:7px;align-items:center}.ld .vpt{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ld .vpt button{display:grid;grid-template-columns:22px 1fr;gap:1px 6px;align-items:center;text-align:left;padding:6px 8px;border-radius:3px;background:#2d3322;box-shadow:inset 0 0 0 1px #5a6440;color:#e6dcb4}.ld .vpt button:hover{background:#3b4429}.ld .vpt .i{font-size:20px;grid-row:1/3}.ld .vpt b{font:400 14px 'Russo One'}.ld .vpt small{font:12px 'PT Mono';color:#b3a67f}
@media(max-width:760px){.ld{grid-template-columns:1fr;height:auto}.ld .ls{flex-direction:row}.ld .lr{min-width:200px}.ld .dt{grid-template-columns:1fr}.ld .pj{grid-template-columns:1fr 1fr}}
`;
const n1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Co z něj v té práci bude, jedním krátkým číslem. */
export const vynos = (G: any, q: Crew, j: string): string => {
  const k = platny(q, j);
  if (!k) return q.vyp ? 'je na cestě' : 'stůně';
  return (
    {
      hleda: `asi ${n1(1.15 * (1 + k))} věcí denně`,
      hlida: `obrana +${Math.round(11 * k)}`,
      pestuje: G.c.stations.truhlik ? `+${Math.max(1, Math.round(G.c.stations.truhlik * k))} jídla denně` : 'chybí zahrádka',
      leci: `+${Math.round(14 * k)} zdraví ráno`,
      opravuje: `spraví ${Math.ceil(2 * k)} věci denně`,
      vyrabi: `stroje +${Math.round(10 * k)} %`,
      vari: `jídla ubude o ${Math.min(50, Math.round(22 * k))} % míň`,
      prodava: `asi ${Math.round(6.5 * k * (0.6 + G.windows() * 0.06))} ₽ denně`
    } as Record<string, string>
  )[j];
};
const SLOTY: [Slot, string, string][] = [
  ['zbran', 'Zbraň', 'sword' as string],
  ['hlava', 'Hlava', 'head'],
  ['telo', 'Kabát', 'body'],
  ['vesta', 'Vesta', 'armor']
];
export function lideTab(ui: Ui, host: HTMLElement, sel = 0) {
  const G = ui.G,
    c = G.c;
  let i = sel,
    slot: Slot | '' = '',
    pryc = false;
  /** kdo půjde na výpravu */ const jdou = new Set<string>();
  const L = () => [...S.parta, ...c.crew],
    draw = () => {
      const A = L();
      i = clamp(i, 0, Math.max(0, A.length - 1));
      const q = A[i],
        zv = (S.zver || [])
          .map(
            z =>
              `<div class="zv" ${T(z === 'pes' ? 'Pes' : 'Kočka', z === 'pes' ? 'Štěká, než někdo přijde. Sní trochu masa.' : 'Chytá krysy a zlepšuje náladu.')}>${ic(z === 'pes' ? 'dog' : 'cat')}${z === 'pes' ? 'Pes hlídá dveře' : 'Kočka spí na kamnech'}</div>`
          )
          .join('');
      if (!q) {
        host.innerHTML = `<div class="cd pp" style="align-items:center;justify-content:center"><h3>${ic('people')}Zatím jsi ${S.zena ? 'sama' : 'sám'}</h3><p>Promluv si s lidmi u sudů a v bytech.</p></div>${zv}`;
        return;
      }
      const cl = S.lide[q.id],
        s1 = (q.ver ?? 50) | 0,
        ven = S.parta.includes(q),
        doma = G.isHome(),
        neh = A.filter(x => x !== q && smir(q, x));
      host.innerHTML = `<div class="ld"><div class="ls">${A.map((x, j) => {
        const v = x.ver ?? 50,
          st = [x.zran && x.zran > S.t ? 'bandage' : '', v < 20 ? 'exit' : '', x.prani ? 'heart' : ''].filter(Boolean);
        return `<button class="lr ${j === i ? 'on' : ''}" data-l="${j}">${por(x.por, true)}<span><b>${x.name}</b><small>${ic(x.vyp ? 'kompas' : S.parta.includes(x) ? 'walk' : JOBS[x.job]?.[1] || 'hand')}${x.vyp ? 'na výpravě' : S.parta.includes(x) ? 'jde s tebou' : JOBS[x.job]?.[0] || ''} · ${x.lvl}. úr.</small><div class="vr"><i style="width:${v}%;background:${v < 25 ? '#c0502e' : v < 50 ? '#c9a24a' : '#8fae4a'}"></i></div></span><span class="st">${st.map(k => ic(k)).join('')}</span></button>`;
      }).join(
        ''
      )}${zv}${vypr(q, ven)}</div><div class="dt pp"><div class="fo3">${por(q.por)}</div><div><h3>${q.name}<small>${cl ? prace(cl) + ', ' : ''}${q.vek ? q.vek + ' let' : ''}</small></h3><div class="rch">${(
        q.rysy || []
      )
        .map(r =>
          q.zn?.includes(r)
            ? `<span class="chp" ${T(rysJm(r, q.f), RYS[r].t)}>${ic(RYS[r].ic)}${rysJm(r, q.f)}</span>`
            : `<span class="chp no" ${T('Neznámá povaha', 'Časem vyjde najevo.')}>${ic('dice')}?</span>`
        )
        .join(
          ''
        )}</div><div class="rch"><span class="chp" ${T('Věrnost ' + s1, 'Pod 20 začne balit. Nad 80 tě nikdy nezradí.', [['jídlo a teplo', 'zvedá'], ['splněné přání', '+25'], ['výbava', '+6'], ...neh.map(x => ['nesnese: ' + x.name.split(' ')[0], '−1 denně'] as [string, string])])}>${ic('heart2')}věrnost ${s1}</span><span class="chp" ${T('Nálada', 'Mění, jak dobře pracuje.')}>${ic(q.mood < 0 ? 'vztek' : 'heart')}${q.mood < -1 ? 'chce pryč' : q.mood < 0 ? 'nespokojen' + (q.f ? 'á' : 'ý') : q.mood > 1.5 ? 'jako doma' : 'v pohodě'}</span><span class="chp" ${T(q.lvl + '. úroveň', 'Roste prací a bojem.', [['do další', Math.max(0, Math.round(naUroven(q.lvl) - (q.xp || 0)))]])}>${ic('star')}${q.lvl}. úroveň</span>${q.zran && q.zran > S.t ? `<span class="chp" style="background:#8c2f1c">${ic('bandage')}stůně ještě ${Math.ceil((q.zran - S.t) / 1440)} d</span>` : ''}</div><div class="dvd">${(
        Object.entries(q.dov || {}) as [Dov, number][]
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(
          ([d, v]) =>
            `<div ${T(
              DOVCS[d],
              'Hodí se na: ' +
                (Object.keys(PRACED)
                  .filter(k => PRACED[k] === d)
                  .map(k => JOBS[k][0].toLowerCase())
                  .join(', ') || 'výpravy') +
                '.'
            )}>${ic(DOV[d].ic)}<span>${DOVCS[d]}</span><u><i style="width:${v}%"></i></u><b>${Math.round(v)}</b></div>`
        )
        .join('')}</div></div>${
        ven
          ? ''
          : `<div class="pj">${Object.keys(JOBS)
              .map(
                j =>
                  `<button data-job="${j}" class="${q.job === j ? 'on' : ''}" ${doma ? '' : 'disabled'} ${T(JOBS[j][0], 'Rozhoduje: ' + DOVCS[PRACED[j]].toLowerCase() + '.', [['teď umí', Math.round(q.dov?.[PRACED[j]] || 0)]])}>${ic(JOBS[j][1])}<span>${JOBS[j][0]}</span><small>${vynos(G, q, j)}</small></button>`
              )
              .join('')}</div>`
      }<div class="vyb">${SLOTY.map(([sl, n, k]) => {
        const s = q.eq?.[sl];
        return `<div class="sl ${slot === sl ? 'on' : ''}" data-s="${sl}" ${s ? '' : T(n, 'Klikni a vyber, co má nosit.')}>${s ? itm(s, 'e' + sl) : `<span class="g">${ic(k === 'sword' ? 'swords' : k)}</span>`}</div>`;
      }).join('')}${
        slot
          ? `<div class="gr">${
              vhodne(slot)
                .map((s, j) => itm(s, 'v' + j, 's'))
                .join('') || '<span class="mono" style="color:#6b5832">Nic takového nemáš.</span>'
            }</div>`
          : ''
      }</div><div class="cn">${prani(q)}<button class="bt ${ven ? '' : 'g'}" data-c="ven" ${!ven && (S.parta.length >= kolikParty() || (q.zran || 0) > S.t) ? 'disabled' : ''} ${T(ven ? 'Nechat doma' : 'Vzít s sebou', ven ? 'Vrátí se ke své práci.' : 'Bojuje po tvém boku.', [['venku', `${S.parta.length} z ${kolikParty()}`]])}>${ic(ven ? 'home' : 'walk')}${ven ? 'Nechat doma' : 'Vzít s sebou'}</button><button class="bt r" data-c="pryc" style="margin-left:auto">${ic('exit')}${pryc ? 'Opravdu?' : 'Poslat pryč'}</button></div></div></div>`;
    },
    /** Kdo je venku a koho poslat dál. */
    vypr = (q: Crew, ven: boolean): string => {
      if (!kolikVyprav()) return '';
      const V = vypravy(),
        P = c.crew.filter(x => jdou.has(x.id) && !x.vyp),
        volno = V.length < kolikVyprav();
      return `<div class="vpr"><h4>${ic('kompas')}Výprava</h4>${V.map(v => `<div class="chp" ${T(VYPRAVY[v.typ].cs, 'Vrátí se ráno.')}>${ic(VYPRAVY[v.typ].ic)}${v.kdo.length}× · ${dni(Math.max(1, v.do - dayN()))}</div>`).join('')}${
        volno
          ? `${ven || q.vyp ? '' : `<button class="bt" data-vj="${q.id}">${ic(jdou.has(q.id) ? 'check' : 'hand')}${jdou.has(q.id) ? 'Jde' : 'Přidat: ' + q.name.split(' ')[0]}</button>`}${
              P.length
                ? `<div class="vpt">${(Object.keys(VYPRAVY) as TypV[])
                    .map(t => {
                      const D = VYPRAVY[t],
                        n = nebezpeci(c, t, P);
                      return `<button data-vt="${t}" ${T(D.cs, D.t, [
                        ['přinesou', D.co],
                        ['trvá', dni(D.dni)],
                        ['rozhoduje', DOVCS[D.dov].toLowerCase()],
                        ['nebezpečí', n + ' %', n > 25 ? -1 : 0],
                        ['jídlo s sebou', P.length * D.dni + '×']
                      ])}>${ic(D.ic)}<b>${D.cs}</b><small>${n} %</small></button>`;
                    })
                    .join('')}</div>`
                : ''
            }`
          : ''
      }</div>`;
    },
    vhodne = (sl: Slot) =>
      [...S.inv, ...S.store]
        .filter(s => it(s).slot === sl)
        .sort((a, b) => it(b).val - it(a).val)
        .slice(0, 12),
    prani = (q: Crew): string => {
      const k = S.lide[q.id];
      if (!k || !k.prani) return '';
      const u = ukolOd(k.id),
        p = k.prani;
      if (u && !u.hot) return `<span class="chp no">${ic(u.ic)}${u.cs}</span>`;
      if (u?.hot) return `<button class="bt g" data-c="hotovo">${ic('check')}Je to hotové</button>`;
      const vec = p === 'vec' || p === 'lek' ? k.pn! : p === 'spolecnost' ? 'caj' : '';
      const ma = vec ? has(S.inv, vec) + has(S.store, vec) > 0 : p === 'dluh' ? S.rub >= +k.pn! : true;
      return `<button class="bt" data-c="prani" ${ma ? '' : 'disabled'} ${T('Přání', praniJak(k), [], 'Splněné přání: věrnost +25')}>${vec ? `<span class="it s" style="width:30px;height:30px;margin:-4px 0">${im(vec)}</span>` : ic('heart')}${vec ? 'Dát: ' + it(vec).cs : p === 'dluh' ? `Zaplatit ${k.pn} ₽` : 'Slíbit'}</button>`;
    };
  host.onclick = ev => {
    const t = ev.target as HTMLElement,
      f = (s: string) => t.closest(s) as HTMLElement | null;
    let x = f('[data-l]');
    ev.stopPropagation();
    const q = L()[i];
    if (x) {
      i = +x.dataset.l!;
      slot = '';
      pryc = false;
      audio.sfx('paper', { vol: 0.35 });
      return draw();
    }
    if (!q) return;
    if ((x = f('[data-vj]'))) {
      const id = x.dataset.vj!;
      if (jdou.has(id)) jdou.delete(id);
      else if (jdou.size < 3) jdou.add(id);
      else ui.toast('Nejvýš tři', 'people', -1);
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-vt]'))) {
      const z = vysli(
        G as any,
        x.dataset.vt as TypV,
        c.crew.filter(y => jdou.has(y.id) && !y.vyp)
      );
      if (z) return ui.toast(z, 'x', -1);
      jdou.clear();
      audio.sfx('door');
      ui.toast('Vyrazili', 'kompas', 1);
      return draw();
    }
    if ((x = f('[data-job]'))) {
      if ((x as HTMLButtonElement).disabled) return;
      q.job = x.dataset.job!;
      // kdo jde jinam, ten už halu nevede
      for (const h of Object.values(G.c.haly || {})) if (h.mistr === q.id) h.mistr = undefined;
      audio.sfx('click');
      G.save();
      return draw();
    }
    if ((x = f('.gr .it[data-k]')) && slot) {
      const s = vhodne(slot)[+x.dataset.k!.slice(1)],
        z = S.inv.includes(s) ? S.inv : S.store,
        y = s && take(z, s, 1);
      if (y) {
        const o = (q.eq ||= {})[slot];
        if (o) add(S.store, o);
        else if (!(q.obl ||= []).includes(slot)) {
          // první kousek na každé místo potěší, převlékání už ne
          q.obl.push(slot);
          q.ver = clamp((q.ver ?? 50) + 6, 0, 100);
        }
        q.eq[slot] = y;
        audio.sfx('loot');
        G.oblecParty?.();
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-s]'))) {
      const sl = x.dataset.s as Slot;
      if (slot === sl && q.eq?.[sl]) {
        add(S.store, q.eq[sl]!);
        delete q.eq[sl];
        slot = '';
        G.oblecParty?.();
      } else slot = slot === sl ? '' : sl;
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-c]'))) {
      if ((x as HTMLButtonElement).disabled) return;
      const a = x.dataset.c;
      if (a === 'ven') {
        if (vem(q)) {
          audio.sfx('door', { vol: 0.5 });
          G.oblecParty?.();
          i = L().indexOf(q);
        }
      } else if (a === 'pryc') {
        if (!pryc) {
          pryc = true;
          return draw();
        }
        pryc = false;
        S.parta = S.parta.filter(y => y !== q);
        c.crew = c.crew.filter(y => y !== q);
        if (S.lide[q.id]) {
          pamatuj(S.lide[q.id], 'nechal');
          S.lide[q.id].mesto = S.city;
        }
        for (const s of Object.values(q.eq || {})) if (s) add(S.store, s as St);
        G.oblecParty?.();
      } else if (a === 'prani' || a === 'hotovo') {
        const k = S.lide[q.id],
          u = ukolOd(k.id);
        if (a === 'hotovo' && u) hotovyUkol(u);
        else if (['vec', 'lek'].includes(k.prani!)) {
          spend([S.inv, S.store], k.pn!, 1);
          k.prani = k.pn = undefined;
        } else if (k.prani === 'spolecnost') {
          spend([S.inv, S.store], 'caj', 1);
          G.pass(30);
          k.prani = undefined;
        } else if (k.prani === 'dluh') {
          S.rub -= +k.pn!;
          k.prani = k.pn = undefined;
        } else if (k.prani === 'hrob') {
          // krumpáč se půjčí ze skladu
          if (!['krumpac', 'lopatka'].some(i => [...S.inv, ...S.store, ...Object.values(S.eq)].some(s => s?.i === i))) {
            ui.toast('Chybí lopatka nebo krumpáč', 'hrob', -1);
            return;
          }
          G.pass(90);
          S.nrg = clamp(S.nrg - 14, 0, 100);
          k.prani = undefined;
        } else if (k.prani === 'prace') k.prani = undefined;
        else {
          slib(G, k);
          return draw();
        }
        q.prani = q.pn = undefined;
        q.ver = clamp((q.ver ?? 50) + 25, 0, 100);
        q.mood = Math.min(3, q.mood + 1.2);
        pamatuj(k, 'splnil');
        audio.sfx('level_up', { vol: 0.5 });
        ui.toast(q.name.split(' ')[0] + ': věrnost +25', 'heart', 1);
      }
      G.save();
      ui.hud();
      draw();
    }
  };
  draw();
}
