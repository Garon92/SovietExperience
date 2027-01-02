// Obchod po rádiu: nákup a prodej na dálku, nad mapou. Co stojí na tlačítku, to se zaplatí a pošle.
import type { Ui } from './ui';
import { S } from '../core/state';
import { ZBOZI } from '../data/zbozi';
import { misto, odVlaku } from '../data/mista';
import * as O from '../game/obchod';
import { cz } from '../game/obchod';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { dni, el, ic, im } from './kit';
import { nadMapou } from './nadmapou';
import { T } from './rozhovor';

export const BURZACSS = `
.burz{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;width:min(680px,calc(var(--vw)*94));max-height:calc(var(--vh)*96);padding:12px 16px;border-radius:5px}
.burz .burl{flex:0 1 auto;min-height:0;overflow:auto;padding:2px 10px;margin:8px 0;overscroll-behavior:contain}
.burz .burr{display:grid;grid-template-columns:38px minmax(0,1fr) 168px 138px;gap:3px 9px;align-items:center;padding:3px 0;border-bottom:1px solid #5d4d2c55}.burz .burr:last-child{border:0}
.burz .burr .im{width:36px;height:36px}.burz .burr>span{min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 9px}.burz .burr b{font:400 16px 'Russo One';color:var(--t1)}.burz .burr em{font:15px 'PT Mono';font-style:normal;color:var(--t2);white-space:nowrap;cursor:help}
.burz .burr .bt{min-height:36px;padding:4px 8px;white-space:nowrap}
.burz .burp{display:flex;gap:10px;align-items:center;flex:0 0 auto}.burz .burp span{flex:1;font:15px 'PT Mono';color:var(--t2)}
@media(max-width:620px){.burz{padding:10px}.burz .burr{grid-template-columns:38px 1fr 1fr}.burz .burr>span{grid-column:2/4}.burz .burr .bt{grid-row:2;min-height:40px}.burz .burr .bt[data-k]{grid-column:1/3}.burz .burr .bt[data-p]{grid-column:3}}
@media(max-height:480px){.burz{padding:7px 12px}.burz .burl{margin:5px 0}.burz .burp span{font-size:14px}}
`;
/** Po deseti bednách: tolik se po rádiu objednává i posílá najednou. */
const DAVKA = 10;
export function burza(ui: Ui, host: HTMLElement, id: string, hotovo: () => void) {
  const w = el('<div class="w pl burz"><div class="plate"></div><div class="pp burl"></div><div class="burp"></div></div>'),
    [hlava, seznam, pata] = [...w.children] as HTMLElement[],
    /** co je právě napsané na tlačítkách: nic jiného se klikem nepotvrdí */ psano = new Map<string, string>(),
    nab = (i: number, koupe: boolean) => O.nabidkaRadia(id, ZBOZI[i].i, ZBOZI[i].ks * DAVKA, koupe),
    otisk = (k: { n: number; c: number }) => k.n + '/' + k.c,
    radek = (z: (typeof ZBOZI)[number], i: number) => {
      const n = z.ks * DAVKA,
        k = nab(i, true),
        v = nab(i, false),
        vse = Math.floor(O.poRuce(z.i)),
        // kdo nemá dost, vidí aspoň, kolik by za plných deset beden dostal
        p = v.n < n ? O.cenaProdeje({ i: z.i, n } as any, n, id) * (1 - O.PRES_RADIO) : v.c,
        // zdejší trh účtuje stejně: s přirážkou a tím dráž, čím víc se bere
        zde = Math.min(n, O.naSklade(z.i, odVlaku(S.city))),
        tu = (q: number) => O.naCenu(O.cenaKoupe(z.i, q, odVlaku(S.city))),
        stejne = Math.min(k.n, zde);
      psano.set('k' + i, otisk(k));
      psano.set('p' + i, otisk(v));
      return `<div class="burr">${im(z.i)}<span><b>${z.cs}</b><em ${T(
        'Tady',
        !zde ? 'Na zdejším trhu to teď nemají.' : zde < n ? `Víc než ${zde} kusů tu teď nemají.` : 'Kolik by stálo deset beden tady.'
      )}>${zde ? `tady ${zde < n ? zde + '× ' : ''}${cz(tu(zde))} ₽` : 'tady nemají'}</em></span><button class="bt" data-k="${i}" ${k.ne ? 'disabled' : ''} ${T(
        k.n && k.n < n ? `Koupit ${mn(k.n, 'kus', 'kusy', 'kusů')}` : 'Koupit deset beden',
        k.ne ? k.ne + '.' : k.n < n ? 'Víc tam nemají. I s dopravou.' : 'I s dopravou.',
        k.n
          ? [
              ['kusů', k.n],
              ['zaplatíš', cz(k.c) + ' ₽', k.ne ? -1 : 0],
              ['dorazí', `${misto(O.kamRadio())!.cs}, za ${dni(O.dnyRadio(id, true))}`],
              ...(stejne ? [[stejne < k.n ? `tady jen ${stejne} za` : 'tady by stálo', cz(tu(stejne)) + ' ₽', 0] as [string, string, number]] : [])
            ]
          : []
      )}>${k.n ? `Koupit ${k.n < n ? k.n + '× ' : ''}${cz(k.c)}` : 'Nemají'}</button><button class="bt" data-p="${i}" ${v.n < n ? 'disabled' : ''} ${T(
        'Prodat deset beden',
        v.n < n && vse > v.n ? 'Zbytek máš zamčený, svěřený, nebo si ho necháváš doma či ve voze.' : 'Peníze přijdou, až to dojede.',
        [
          ['třeba', n],
          [vse > v.n ? 'můžeš poslat' : 'máš', O.poslu(z.i), v.n < n ? -1 : 0],
          ['peníze', 'za ' + dni(O.dnyRadio(id, false))]
        ]
      )}>Prodat ${cz(p)}</button></div>`;
    },
    kresli = () => {
      hlava.innerHTML = `<b>Rádiem: ${misto(id)!.cs}</b><span ${T('Rubly v kapse', 'Po rádiu se platí jen rubly, hned.')}>${O.hotove(S.rub)} ₽</span>`;
      // posuv zůstává: překreslí se jen řádky
      seznam.innerHTML = ZBOZI.map(radek).join('');
      pata.innerHTML = `<span>koupené: ${misto(O.kamRadio())!.cs}, za ${dni(O.dnyRadio(id, true))} · peníze za ${dni(O.dnyRadio(id, false))}${(S.dodavky || []).length ? ` · na cestě: ${S.dodavky!.length}` : ''}</span><button class="bt" data-ne>${ic('x')}Zpět</button>`;
    };
  kresli();
  const zavri = nadMapou(ui, host, w, hotovo);
  w.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    if (b.dataset.ne !== undefined) return void (audio.sfx('close'), zavri());
    const koupe = b.dataset.k !== undefined,
      i = +(b.dataset.k ?? b.dataset.p)!,
      z = ZBOZI[i],
      co = nab(i, koupe);
    // nabídka se mezitím změnila: ukáže se nová a potvrdí se znovu
    if (psano.get((koupe ? 'k' : 'p') + i) !== otisk(co)) {
      kresli();
      return ui.toast('Nabídka se změnila. Podívej se znovu', 'radio', -1);
    }
    const r = O.radiem(ui.G as any, id, z.i, z.ks * DAVKA, koupe);
    if (r !== 'ok') return ui.toast(r, 'radio', -1);
    audio.sfx('radio', { vol: 0.5 });
    const kam = koupe && O.kamRadio() !== odVlaku(S.city) ? `. ${misto(O.kamRadio())!.cs}, tvůj sklad` : '';
    ui.toast(`${koupe ? `${z.cs} ${co.n}×` : cz(co.c) + ' ₽'} dorazí za ${dni(O.dnyRadio(id, koupe))}${kam}`, 'karavana', 1);
    ui.G.save();
    kresli();
  });
}
