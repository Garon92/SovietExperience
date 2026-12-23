// Okno Dílna. Vyrobit: místa vlevo, výrobky uprostřed, detail vpravo. Výbava: věc rozebraná na díly, suroviny pod ní, výsledek vpravo.
import type { Ui } from './ui';
import { S, St, it, clamp } from '../core/state';
import { ITEMS, QN } from '../data/items';
import { ic, im, itm } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { MISTA, Misto, RECEPTY, Recept } from '../data/kraft';
import { DILY, druhVeci, hodiSe, MAT, MISTDALSICH, puvodni, slozeny, UPR } from '../data/dilna';
import { JM } from '../data/pojmenovane';
import * as D from '../game/dilna';
export const DILCSS = `
.dw{width:min(1180px,calc(100vw - 60px));height:min(720px,calc(100vh - 110px));display:grid;grid-template-rows:auto 1fr;gap:10px}.dw .hl{display:flex;gap:8px;align-items:center}.dw .hl h2{margin-right:10px}.dw .te{display:grid;grid-template-columns:196px 1fr 306px;gap:12px;min-height:0}.dw .sl1{overflow:auto;display:flex;flex-direction:column;gap:5px}.dw .mi{display:grid;grid-template-columns:30px 1fr auto;gap:8px;align-items:center;padding:9px 10px;border-radius:4px;background:#14170fcc;box-shadow:inset 0 0 0 1px #4a5040;color:#e2d5aa;font:400 15px 'Russo One';text-align:left}.dw .mi svg{font-size:26px;color:#c9a24a}.dw .mi small{font:14px 'PT Sans Narrow';color:#b3a67f;display:block}.dw .mi.on{background:#5a2a1c;box-shadow:inset 0 0 0 1px #c9a24a}.dw .mi u{font:400 13px 'Russo One';text-decoration:none;background:#4b6b26;color:#eef5d5;border-radius:9px;padding:1px 7px}.dw .mi:hover{filter:brightness(1.25)}
.dw .vy{overflow:auto;padding:10px;border-radius:4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px;align-content:start}.dw .vr{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 4px 6px;border-radius:4px;background:#e9dcb4a0;box-shadow:inset 0 0 0 1px #6b572f;color:#2a1c0a}.dw .vr .im{width:62px;height:62px}.dw .vr b{font:400 13px/1.05 'Russo One';text-align:center;min-height:27px;display:flex;align-items:center}.dw .vr.ne{background:#cdbf9850;color:#5a4a2c}.dw .vr.ne .im{filter:grayscale(.7) opacity(.62)}.dw .vr.ta .im{filter:brightness(0) opacity(.42)}.dw .vr.on{box-shadow:inset 0 0 0 3px #a3301c}.dw .vr:hover{background:#f7efd6}.dw .vr .zm{position:absolute;right:5px;top:5px;font-size:18px;color:#6b2418}.dw .vr .ks{position:absolute;left:6px;top:4px;font:400 14px 'Russo One';color:#6b2418}
.dw .de{border-radius:4px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;overflow:auto;background:#0f1216e8;box-shadow:inset 0 0 0 1px #3b4035;color:#e8dcb4}.dw .de .nz{display:grid;grid-template-columns:78px 1fr;gap:12px;align-items:center}.dw .de .nz .it{width:78px;height:78px}.dw .de .nz b{font:400 20px/1.1 'Russo One';color:#f1e2b0;display:block}.dw .de .nz small{font:15px 'PT Sans Narrow';color:#b3a67f}.dw .de .rs{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;font:16px 'PT Sans Narrow'}.dw .de .rs .it{width:34px;height:34px}.dw .de .rs i{font:400 15px 'Russo One';color:#a8d060}.dw .de .rs.ne i{color:#e8705a}.dw .de .st{display:grid;grid-template-columns:1fr auto 52px;gap:8px;align-items:baseline;font:17px/1.15 'PT Sans Narrow';color:#c9bd95;border-bottom:1px solid #ffffff14;padding-bottom:2px}.dw .de .st b{font:400 18px 'Russo One';color:#f1e2b0}.dw .de .st i{font:400 15px 'Russo One';text-align:right}.dw .de .st i.ok{color:#a8d060}.dw .de .st i.no{color:#e8705a}.dw .de .bt{width:100%;justify-content:center;min-height:42px}.dw .de .du{color:#e8a05a;font:16px 'PT Sans Narrow';text-align:center}.dw .de .dol{margin:auto -16px -14px;padding:8px 16px 14px;position:sticky;bottom:-14px;background:#0f1216;box-shadow:0 -10px 12px -4px #0f1216;display:grid;gap:8px}.dw .de .r2{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.dw .ob{display:grid;grid-template-rows:1fr auto;gap:10px;min-height:0}.dw .vk{position:relative;border-radius:4px;overflow:hidden;min-height:260px}.dw .vk .vel{position:absolute;left:50%;top:50%;width:min(46%,300px);aspect-ratio:1;transform:translate(-50%,-50%);filter:drop-shadow(0 12px 12px #0006)}.dw .vk .vel .im{width:100%;height:100%}.dw .vk h3{position:absolute;left:18px;top:12px;font-size:24px;color:#3a1c10}.dw .vk h3 small{display:block;font:15px 'PT Mono';color:#7a6236}.dw .vk svg.ca{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.dw .dl{position:absolute;display:flex;gap:9px;align-items:center;width:206px;padding:6px;border-radius:4px;background:#e9dcb4e8;box-shadow:0 0 0 1px #6b572f,0 2px 8px #0005;text-align:left;color:#2a1c0a}.dw .dl .it{width:48px;height:48px;flex:none}.dw .dl small{display:block;font:13px 'PT Mono';color:#7a6236}.dw .dl b{font:400 16px/1.1 'Russo One';display:block}.dw .dl i{font:15px 'PT Sans Narrow';font-style:normal;color:#5a4a2c}.dw .dl.on{box-shadow:0 0 0 3px #a3301c,0 2px 8px #0005}.dw .dl:hover{background:#fbf4dd}
.dw .su{border-radius:4px;padding:8px 12px;max-height:214px;overflow:auto}.dw .su .mt{display:grid;grid-template-columns:42px 1fr 74px 74px 74px 74px 62px;gap:8px;align-items:center;padding:3px 6px;border-radius:3px;width:100%;color:#2a1c0a;text-align:left}.dw .su .mt.zh{font:14px 'PT Mono';color:#7a6236}.dw .su .mt.zh span{text-align:center}.dw .su .mt .it{width:38px;height:38px}.dw .su .mt b{font:400 16px 'Russo One'}.dw .su .mt span{display:flex;gap:3px;justify-content:center}.dw .su .mt u{width:10px;height:10px;border-radius:50%;box-shadow:inset 0 0 0 1px #6b2418}.dw .su .mt u.on{background:#6b2418}.dw .su button.mt:hover{background:#fbf4dd80}.dw .su .mt.on{background:#a3301c40;box-shadow:inset 0 0 0 2px #a3301c}.dw .su .mt.ne{opacity:.45}.dw .su .mt i{font:400 14px 'Russo One';text-align:right}.dw .su .up{display:grid;grid-template-columns:34px 1fr auto;gap:9px;align-items:center;width:100%;padding:6px 8px;border-radius:3px;color:#2a1c0a;text-align:left}.dw .su .up svg{font-size:28px;color:#6b4a1c}.dw .su .up b{font:400 16px 'Russo One';display:block}.dw .su .up small{font:15px 'PT Sans Narrow';color:#4a3b20}.dw .su .up:hover{background:#fbf4dd80}.dw .su .up.on{background:#a3301c40;box-shadow:inset 0 0 0 2px #a3301c}.dw .su .up.ne{opacity:.55}.dw .su .up em{font:15px 'PT Sans Narrow';color:#8c2f1c}
.dw .vb{display:grid;grid-template-columns:44px 1fr;gap:8px;align-items:center;padding:4px 8px 4px 4px;border-radius:4px;background:#14170fcc;box-shadow:inset 0 0 0 1px #4a5040;color:#e2d5aa;text-align:left}.dw .vb .it{width:44px;height:44px}.dw .vb b{font:400 14px/1.1 'Russo One'}.dw .vb .op{height:4px;border-radius:2px;background:#000a;margin-top:4px}.dw .vb .op i{display:block;height:100%;border-radius:2px}.dw .vb.on{background:#5a2a1c;box-shadow:inset 0 0 0 1px #c9a24a}.dw .vb:hover{filter:brightness(1.25)}.dw .mo{display:flex;gap:7px}.dw .mo button{width:52px;height:52px;border-radius:4px;background:#1b1e19;box-shadow:inset 0 0 0 1px #4a5040;color:#e0b04a;font-size:28px;display:grid;place-items:center}.dw .mo button.pr{color:#5a5f50}.dw .mo button.za{opacity:.3}
@media(max-width:900px){.dw .te{grid-template-columns:1fr;overflow:auto}.dw{height:auto;max-height:calc(100vh - 90px)}.dw .sl1{flex-direction:row}}
`;
const tecky = (v: number) => `<span>${[2, 4, 6, 8, 10].map(k => `<u class="${v >= k - 0.9 ? 'on' : ''}"></u>`).join('')}</span>`;
const dvoj = (v: number, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');
/** Řádky „co věc umí“ a o kolik se změní. */
function radky(a: any, b: any): string {
  const R: string[] = [],
    ra = (n: string, x: string, dl: number, dobre: number, t = '') =>
      R.push(
        `<div class="st"><span>${n}</span><b>${x}</b><i class="${dl * dobre > 0 ? 'ok' : dl * dobre < 0 ? 'no' : ''}">${dl ? (dl > 0 ? '+' : '−') + dvoj(Math.abs(dl), Math.abs(dl) < 10 && dl % 1 ? 1 : 0) : t}</i></div>`
      ),
    n = (v: any) => v || 0;
  if (b.dmg) ra('rána', `${b.dmg[0]}–${b.dmg[1]}`, Math.round((b.dmg[0] + b.dmg[1] - a.dmg[0] - a.dmg[1]) / 2), 1);
  if (b.ap && b.slot) ra('akce', '' + b.ap, b.ap - a.ap, -1);
  if (b.rng > 2) ra('dostřel', b.rng + ' m', b.rng - a.rng, 1);
  if (b.dmg) {
    ra('přesnost', (n(b.hit) >= 0 ? '+' : '−') + Math.abs(n(b.hit)) + ' %', n(b.hit) - n(a.hit), 1);
    ra('kritická', n(b.crit) + ' %', n(b.crit) - n(a.crit), 1);
  }
  if (b.mag) ra('zásobník', '' + b.mag, b.mag - a.mag, 1);
  if (n(b.arm) || n(a.arm)) ra('ochrana', '' + n(b.arm), n(b.arm) - n(a.arm), 1);
  if (n(b.heat) || n(a.heat)) ra('teplo', '' + n(b.heat), n(b.heat) - n(a.heat), 1);
  if (n(b.cap) || n(a.cap)) ra('unese', n(b.cap) + ' kg', n(b.cap) - n(a.cap), 1);
  if (n(b.quiet) || n(a.quiet)) ra('tichost', '' + n(b.quiet), n(b.quiet) - n(a.quiet), 1);
  if (n(b.ochr) || n(a.ochr)) ra('proti záření', n(b.ochr) + ' %', n(b.ochr) - n(a.ochr), 1);
  if (b.dmg && b.noise) ra('hluk', b.noise < 5 ? 'tichý' : b.noise < 12 ? 'střední' : 'velký', b.noise - a.noise, -1);
  if (b.ammo) {
    const z = b.mz ?? 5;
    ra('v mrazu', z > 7 ? 'střílí' : z > 4 ? 'občas se zasekne' : 'mrzne', Math.round((z - (a.mz ?? 5)) * 10) / 10, 1);
  }
  ra('váha', dvoj(b.kg, 1) + ' kg', Math.round((b.kg - a.kg) * 10) / 10, -1);
  const w = 100 / (b.ot ?? 1),
    w0 = 100 / (a.ot ?? 1);
  ra('výdrž', Math.round(w) + ' %', Math.round(w - w0), 1);
  return R.join('');
}
export function oknoDilna(ui: Ui, zal: 'vyrob' | 'vybava' = 'vyrob', vec?: St, kde?: Misto) {
  const G = ui.G,
    ho = ui.win('dilna', '<div class="dw"></div>').firstElementChild as HTMLElement;
  let mi: Misto = kde || (G.isHome() && G.c.stations.ponk ? 'ponk' : 'ruce'),
    rec: Recept | null = null,
    s: St | null = vec || null,
    dil = 0,
    mat = '',
    upr = '',
    rezim: 'dil' | 'uprava' = 'dil';
  const L = () => RECEPTY.filter(r => r.st === mi),
    vyb = () => [...Object.values(S.eq), ...S.inv, ...(G.isHome() ? S.store : [])].filter((x): x is St => !!x && !!druhVeci(ITEMS[x.i])),
    jakost = (x: St) =>
      `<i style="width:${100 - (x.o || 0)}%;background:${(x.o || 0) > 60 ? '#c0502e' : (x.o || 0) > 35 ? '#c9a24a' : '#8fae4a'}"></i>`,
    cena = (c: [string, number][]) =>
      c
        .map(([i, n]) => {
          const m = D.kolik(G, i);
          return `<div class="rs ${m >= n ? '' : 'ne'}"><span class="it s">${im(i)}</span><span>${ITEMS[i].cs}</span><i>${m}/${n}</i></div>`;
        })
        .join(''),
    vyrobit = () => {
      const X = L();
      if (!rec || rec.st !== mi) rec = X.find(r => !D.brani(G, r)) || X.find(r => D.znaPlan(r)) || X[0];
      const zn = D.znaPlan(rec),
        p = D.kPlanu(rec.out),
        b1 = D.brani(G, rec),
        b5 = D.brani(G, rec, 5),
        d = ITEMS[rec.out];
      return `<div class="sl1">${(Object.keys(MISTA) as Misto[])
        .map(k => {
          const u = D.uroven(G, k),
            c = RECEPTY.filter(r => r.st === k && !D.brani(G, r)).length;
          return `<button class="mi ${k === mi ? 'on' : ''}" data-mi="${k}" ${T(MISTA[k][0], MISTA[k][2])}>${ic(MISTA[k][1])}<span>${MISTA[k][0]}<small>${k === 'ruce' ? 'kdekoliv' : u ? '★'.repeat(Math.min(3, u)) : G.c.stations[k] ? 'jen doma' : 'nemáš'}</small></span>${c ? `<u>${c}</u>` : ''}</button>`;
        })
        .join(
          ''
        )}<button class="mi" data-hrnec="1" ${T('Hrnec', 'Tři suroviny, jeden výsledek.')}>${ic('kotlik')}<span>Hrnec<small>vaření</small></span></button></div><div class="vy pp">${X.map(
        (r, i) => {
          const z = D.znaPlan(r),
            b = D.brani(G, r),
            q = D.kPlanu(r.out);
          return `<button class="vr ${b ? 'ne' : ''} ${z ? '' : 'ta'} ${r === rec ? 'on' : ''}" data-r="${i}">${im(r.out)}${r.n > 1 && z ? `<span class="ks">${r.n}×</span>` : ''}${z ? '' : `<span class="zm">${ic('lock')}</span>`}<b>${z ? ITEMS[r.out].cs : q ? `${q[0]}/${q[1]}` : '?'}</b></button>`;
        }
      ).join(
        ''
      )}</div><div class="de"><div class="nz"><div class="it q${Math.min(3, d.q)} ${zn ? '' : 'ta'}">${im(rec.out)}</div><div><b>${zn ? d.cs : 'Neznámý plán'}</b><small>${zn ? (rec.n > 1 ? rec.n + ' kusů · ' : '') + rec.min + ' min' : 'Tři rozebrané kusy prozradí, jak se dělá.'}</small></div></div>${
        zn
          ? cena(D.nutne(rec)) + (d.slot && druhVeci(d) ? radky(d, d) : '')
          : p
            ? `<div class="st"><span>rozebráno</span><b>${p[0]} z ${p[1]}</b><i></i></div>`
            : ''
      }<div class="dol">${b1 && b1 !== 'chybí suroviny' ? `<div class="du">${ic('lock')} ${b1}</div>` : ''}<button class="bt ${b1 ? '' : 'g'}" data-vy="1" ${b1 ? 'disabled' : ''}>${ic('hammer')}Vyrobit</button>${rec.n && !d.slot ? `<button class="bt" data-vy="5" ${b5 ? 'disabled' : ''}>5× najednou</button>` : ''}</div></div>`;
    },
    vybava = () => {
      const V = vyb();
      if (!s || !V.includes(s)) s = V[0] || null;
      if (!s)
        return `<div></div><div class="pp" style="display:grid;place-items:center;border-radius:4px"><h3>Nic, co by šlo upravit</h3></div><div></div>`;
      const d0 = ITEMS[s.i],
        k = druhVeci(d0)!,
        P = DILY[k],
        X = D.dily(s),
        a = it(s),
        nove =
          rezim === 'dil' && mat
            ? { ...s, mt: X.map((x, j) => (j === dil ? mat : x)) }
            : rezim === 'uprava' && upr && !(s.up || []).includes(upr)
              ? { ...s, up: [...(s.up || []), upr] }
              : s,
        b = nove === s ? a : slozeny(d0, nove),
        XY = [
          [16, 74],
          [-222, 74],
          [16, -84],
          [-222, -84]
        ],
        H = hodiSe(d0),
        mist = MISTDALSICH(s.q),
        op = D.braniOprave(G, s),
        zb = D.jdeRozebrat(s) ? D.zbytky(s) : null,
        kp = D.kPlanu(s.i);
      const suroviny =
        rezim === 'dil'
          ? `<div class="mt zh"><span></span><b style="font:inherit;color:inherit">na ${P[dil].cs}: ${P[dil].k}</b><span>pevnost</span><span>váha</span><span>mráz</span><span>proud</span><span></span></div>${P[
              dil
            ].na
              .map(m => {
                const v = MAT[m],
                  mam = D.kolik(G, m),
                  ted = X[dil] === m;
                return `<button class="mt ${mat === m ? 'on' : ''} ${mam >= P[dil].n || ted ? '' : 'ne'}" data-m="${m}"><span class="it s">${im(m)}</span><b>${ITEMS[m].cs}</b>${v.map(tecky).join('')}<i>${ted ? 'teď' : `${mam}/${P[dil].n}`}</i></button>`;
              })
              .join('')}`
          : H.map(u => {
              const je = (s!.up || []).includes(u.id),
                x = je ? '' : D.braniUprave(G, s!, u.id);
              return `<button class="up ${upr === u.id ? 'on' : ''} ${x && !je ? 'ne' : ''}" data-u="${u.id}">${ic(u.ic)}<span><b>${u.cs}</b><small>${u.t}</small></span><em>${je ? 'nasazeno' : x}</em></button>`;
            }).join('');
      let akce = '';
      if (rezim === 'dil' && mat && mat !== X[dil]) {
        const c = D.cenaDilu(s, dil, mat),
          ok = D.mamSur(G, c) && D.dosah(G, s);
        akce =
          cena(c) +
          (D.dosah(G, s) ? '' : `<div class="du">chybí ${MISTA[D.kdeSe(s)][0].toLowerCase()}</div>`) +
          `<button class="bt ${ok ? 'g' : ''}" data-a="dil" ${ok ? '' : 'disabled'}>${ic('swap')}Vyměnit ${P[dil].cs}</button>`;
      } else if (rezim === 'uprava' && upr) {
        const je = (s.up || []).includes(upr),
          x = D.braniUprave(G, s, upr);
        akce = je
          ? `<button class="bt" data-a="sundat">${ic('recycle')}Sundat</button>`
          : cena(UPR[upr].need) +
            (x && x !== 'chybí suroviny' ? `<div class="du">${x}</div>` : '') +
            `<button class="bt ${x ? '' : 'g'}" data-a="uprava" ${x ? 'disabled' : ''}>${ic(UPR[upr].ic)}Přidat</button>`;
      } else {
        const z = G.upCost(s),
          q = s.q || 0,
          uz = q >= Math.min(4, (G.c.stations.ponk || 0) * 2 - 2) || !G.isHome();
        akce = `<div class="r2"><button class="bt ${op ? '' : 'g'}" data-a="oprav" ${op ? 'disabled' : ''} ${T(
          'Opravit',
          op ||
            'Za: ' +
              D.cenaOpravy(s)
                .map(([i, n]) => n + '× ' + ITEMS[i].cs.toLowerCase())
                .join(', '),
          [['opotřebení', `${Math.round(s.o || 0)} % → ${D.dnoOpravy(G)} %`]]
        )}>${ic('wrench')}Opravit</button><button class="bt r" data-a="roz" ${zb ? '' : 'disabled'} ${T('Rozebrat', zb ? 'Zbude: ' + zb.map(([i, n]) => n + '× ' + ITEMS[i].cs.toLowerCase()).join(', ') : 'Tohle rozebrat nejde.', kp ? [['k plánu', `${kp[0]} z ${kp[1]}`]] : [])}>${ic('recycle')}Rozebrat</button></div><button class="bt" data-a="zdok" ${!uz && G.can(z) ? '' : 'disabled'} ${T('Zdokonalit', uz ? 'Chce to lepší ponk.' : 'Za: ' + z.map(([i, n]) => n + '× ' + ITEMS[i].cs.toLowerCase()).join(', '), [['jakost', QN[q] + ' → ' + (QN[q + 1] || '–')]])}>${ic('star')}Zdokonalit</button>`;
      }
      return `<div class="sl1">${V.map((x, i) => `<button class="vb ${x === s ? 'on' : ''}" data-v="${i}"><span class="it q${x.q || 0}">${im(x.i)}</span><span><b>${it(x).cs}</b><div class="op">${jakost(x)}</div></span></button>`).join('')}</div><div class="ob"><div class="vk pp"><h3>${a.cs}<small>${s.jm ? JM[s.jm].t : (QN[s.q || 0] || '') + (s.o ? ` · opotřebení ${Math.round(s.o)} %` : '')}</small></h3><svg class="ca" viewBox="0 0 100 100" preserveAspectRatio="none" stroke="#6b2418" stroke-width="1.4" fill="none">${[
        [30, 30, 43, 42],
        [70, 30, 58, 40],
        [30, 80, 42, 62],
        [70, 80, 57, 60]
      ]
        .map(q => `<path vector-effect="non-scaling-stroke" d="M${q[0]} ${q[1]}L${q[2]} ${q[3]}"/>`)
        .join('')}</svg><div class="vel">${im(s.i)}</div>${P.map((x, j) => {
        const [l, t] = XY[j],
          m = X[j];
        return `<button class="dl ${rezim === 'dil' && j === dil ? 'on' : ''}" data-d="${j}" style="${l > 0 ? `left:${l}px` : `right:16px`};${t > 0 ? `top:${t}px` : `bottom:16px`}"><span class="it s">${im(ITEMS[m] ? m : 'latka')}</span><span><small>${x.cs}</small><b>${ITEMS[m]?.cs || ''}</b><i>${x.k}</i></span></button>`;
      }).join(
        ''
      )}</div><div class="su pp">${suroviny}</div></div><div class="de"><div class="nz"><div class="it q${s.q || 0}">${im(s.i)}</div><div><b>${a.cs}</b><small>${nove === s ? 'jak je teď' : 'jaká bude'}</small></div></div>${radky(a, b)}<small style="font:15px 'PT Mono';color:#b3a67f">úpravy ${(s.up || []).length} z ${mist}</small><div class="mo">${[
        0, 1, 2
      ]
        .map(j => {
          const u = s!.up?.[j];
          return `<button class="${u ? '' : 'pr'} ${j >= mist ? 'za' : ''}" data-mo="${u || ''}" ${u ? T(UPR[u].cs, UPR[u].t) : T(j >= mist ? 'Zamčené místo' : 'Volné místo', j >= mist ? 'Otevře ho lepší jakost.' : 'Klikni a vyber úpravu.')}>${ic(u ? UPR[u].ic : j >= mist ? 'lock' : 'plus')}</button>`;
        })
        .join('')}</div><div class="dol">${akce}</div></div>`;
    },
    kresli = () => {
      ho.innerHTML = `<div class="hl"><h2>${ic('hammer').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} DÍLNA</h2><button class="tb ${zal === 'vyrob' ? 'on' : ''}" data-t="vyrob">${ic('gears')}Vyrobit</button><button class="tb ${zal === 'vybava' ? 'on' : ''}" data-t="vybava">${ic('swords')}Upravit výbavu</button></div><div class="te">${zal === 'vyrob' ? vyrobit() : vybava()}</div>`;
    };
  ho.onclick = ev => {
    ev.stopPropagation();
    const f = (q: string) => (ev.target as HTMLElement).closest(q) as HTMLButtonElement | null,
      posun = ho.querySelector('.vy,.su') as HTMLElement | null,
      y = posun?.scrollTop || 0,
      yl = ho.querySelector('.sl1')?.scrollTop || 0;
    let x = f('[data-t]'),
      nic = false;
    if (x) {
      zal = x.dataset.t as 'vyrob';
      audio.sfx('paper', { vol: 0.4 });
    } else if (f('[data-hrnec]')) return ui.hrnec();
    else if ((x = f('[data-mi]'))) {
      mi = x.dataset.mi as Misto;
      rec = null;
      audio.sfx('click');
    } else if ((x = f('[data-r]'))) {
      rec = L()[+x.dataset.r!];
      audio.sfx('click');
    } else if ((x = f('[data-vy]')) && !x.disabled && rec) {
      const n = +x.dataset.vy!;
      if (D.vyrob(G, rec, n)) ui.toast(`+${rec.n * n} ${ITEMS[rec.out].cs}`, 'crate', 1);
    } else if ((x = f('[data-v]'))) {
      s = vyb()[+x.dataset.v!];
      mat = upr = '';
      dil = 0;
      audio.sfx('click');
    } else if ((x = f('[data-d]'))) {
      dil = +x.dataset.d!;
      rezim = 'dil';
      mat = '';
      audio.sfx('click');
    } else if ((x = f('[data-mo]'))) {
      rezim = 'uprava';
      upr = x.dataset.mo || '';
      audio.sfx('click');
    } else if ((x = f('[data-m]'))) {
      mat = x.dataset.m === mat ? '' : x.dataset.m!;
      audio.sfx('click');
    } else if ((x = f('[data-u]'))) {
      upr = x.dataset.u === upr ? '' : x.dataset.u!;
      audio.sfx('click');
    } else if ((x = f('[data-a]')) && !x.disabled && s) {
      const a = x.dataset.a;
      if (a === 'dil' && D.vymen(G, s, dil, mat)) mat = '';
      else if (a === 'uprava' && D.uprav(G, s, upr)) upr = '';
      else if (a === 'sundat') {
        D.sundej(G, s, upr);
        upr = '';
      } else if (a === 'oprav' && D.oprav(G, s)) ui.toast('Opraveno', 'wrench', 1);
      else if (a === 'zdok') {
        if (G.upgrade(s)) ui.toast(it(s).cs + ': ' + QN[s.q!], 'star', 2);
      } else if (a === 'roz') {
        const z = D.rozeber(G, s);
        if (z) ui.toast(z.map(([i, n]) => `+${n} ${ITEMS[i].cs}`).join(', '), 'recycle', 1);
        s = null;
      }
      ui.hud();
      G.save();
    } else nic = true;
    if (nic) return;
    kresli();
    const p2 = ho.querySelector('.vy,.su') as HTMLElement | null;
    if (p2) p2.scrollTop = y;
    const l2 = ho.querySelector('.sl1');
    if (l2) l2.scrollTop = clamp(yl, 0, 9999);
  };
  kresli();
}
export { itm, puvodni };
