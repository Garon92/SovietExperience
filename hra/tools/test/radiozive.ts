// POZOR, PROZRAZUJE: naživo vyzkouší přijímač a mapu. Ladí na každý hlas knoflíkem i kliknutím, hledá, co přetéká z obrazovky, a jestli po zavření nic nezní.
import { G as G0, ui as ui0, spi } from './robot';
import { S } from '../../src/core/state';
import { audio } from '../../src/audio/audio';
import { cilH, hl, kruh, pridejHlas, slys, vel } from '../../src/game/hlasy';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { SKLO, KNOF, PACKA, naPx, PW, PH } from '../../src/ui/pristroj';
import { bod, mistoH } from '../../src/map/kresba';
import { AUT } from '../../src/data/auta';
import * as TR from '../../src/game/trasy';
import { klicTrati, sousedi } from '../../src/game/koleje';
import { chteji } from '../../src/game/radio';
import { nocT } from '../../src/game/tma';
import { pouzijVenku } from '../../src/game/venku';
import { novaIdA } from '../../src/game/doprava';
import { hlasMer } from '../../src/ui/mer';
import { zamekOkno } from '../../src/ui/zamek';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any;
const cekej = async (f: () => any, ms = 4000) => {
  const t = performance.now();
  while (performance.now() - t < ms) {
    if (f()) return true;
    await spi(30);
  }
  return false;
};
/** Postaví na stupnici právě tyhle hlasy; `slysel` = už je hráč jednou chytil. */
w.radioNastav = (ids: string[], slysel = true, den = 0) => {
  const H = hl();
  H.L = [];
  ids.forEach((id, i) => {
    const h = pridejHlas((i % 3) as 0, id);
    if (h) h.sl = (i % 3) as 0;
    if (h && slysel) slys(G, h);
    if (h && den) h.od -= den;
  });
  return H.L.map(h => h.id + '@' + h.x);
};
/** Kdo volá, něco potřebuje: u sebe nic, doma n kusů od každého. */
w.radioChce = (id: string, n: number) => {
  const C = vel(id)?.chce || [];
  S.inv = S.inv.filter(s => !C.some(c => c[0] === s.i));
  S.store = [...S.store.filter(s => !C.some(c => c[0] === s.i)), ...C.map(([i]) => ({ i, n }))];
  return C;
};
w.bodM = bod;
w.radioTrasa = (b: string) => {
  const a = S.auta.find(q => !q.trasa && AUT[q.t].kudy === 'silnice');
  if (!a) return 'bez auta';
  a.kde = S.city;
  a.st = 90;
  a.nak = [];
  return TR.zalozTrasu(G, a, S.city, b, TR.SAM, TR.SAM, 0);
};
/** Trať z města, kde hráč stojí: dva úseky hotové, třetí rozbitý, v depu drezína a na ni materiál. Vrátí města po řadě. */
w.radioTrat = (tma = false): string[] => {
  const L = [S.city];
  while (L.length < 4) L.push(sousedi(L[L.length - 1]).find(m => !L.includes(m) && (L.length < 2 || !sousedi(S.city).includes(m)))!);
  S.trate = [klicTrati(L[0], L[1]), klicTrati(L[1], L[2])];
  S.prace = [];
  S.auta = [{ id: novaIdA(), t: 'drezina', kde: S.city, st: 90, nak: [], up: [] }];
  for (const [i, n] of [
    ['ocel', 90],
    ['prkna', 90],
    ['hrebiky', 90]
  ] as [string, number][])
    S.store.push({ i, n } as any);
  S.rub = 900;
  // tma sahá jen na město, ve kterém se svítí a u kterého už někde zhaslo
  if (tma) S.svit = { ...S.svit, [L[2]]: 1 };
  if (tma) S.tma = { m: { [L[1]]: { n: nocT(), k: 'ural', zp: nocT() + 5 } }, hr: { m: L[2], n: nocT() + 1, k: 'ural' }, od: 0, st: {}, la: {} };
  return L;
};
w.radioMer = (v: number | null) => hlasMer(ui, v, { ic: 'komin', t: 'Zkouška' });
w.radioZamek = (kod: string, znam: string) => zamekOkno(ui, kod, znam);
w.radioStav = () => ({ cur: ui.cur, L: hl().L.map(h => [h.id, h.st, h.x, h.s]) });

// ——— zkouška ———
const Q = (s: string) => document.querySelector(s) as HTMLElement | null,
  QA = (s: string) => [...document.querySelectorAll<HTMLElement>(s)],
  Z = { vady: [] as string[], karet: 0, naladeno: 0, otevreno: 0, dopisu: 0, vzato: 0 };
w.Zr = Z;
const vada = (t: string) => Z.vady.length < 60 && Z.vady.push(t.slice(0, 220));
/** Co audio dostalo naposled: po zavření okna musí být ticho. */
const zvuk = { eter: false, vlna: null as any };
for (const k of ['eter', 'vlna'] as const) {
  const f = (audio as any)[k].bind(audio);
  (audio as any)[k] = (a: any, ...b: any[]) => ((zvuk[k] = a), f(a, ...b));
}
let snimku = 0;
const raf0 = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = f => (snimku++, raf0(f));
const mys = (t: string, e: EventTarget, x: number, y: number, o: any = {}) =>
    e.dispatchEvent(
      new PointerEvent(t, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        buttons: t === 'pointerup' ? 0 : 1,
        ...o
      })
    ),
  klavesa = async (key: string, ms = 0) => {
    const e = document.activeElement || document.body;
    e.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    if (ms) await spi(ms);
    e.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
  },
  platno = () => Q('.npr canvas')!,
  /** bod přijímače v pixelech obrazovky */ naP = (x: number, y: number): [number, number] => {
    const r = platno().getBoundingClientRect();
    return [r.left + (x / PW) * r.width, r.top + (y / PH) * r.height];
  },
  chyceny = () => Q('.nkc.on')?.dataset.h || (Q('.nmo.on') ? 'moskva' : '');
/** Nic nesmí čouhat z okna, z karty ani přetékat. */
function preteka(kde: string) {
  for (const e of QA('.nas *, .cesp, .cesp *, .mpt *, .mdk *, .npv *')) {
    if (e.closest('svg') && e.tagName !== 'svg') continue;
    const b = e.getBoundingClientRect(),
      c = getComputedStyle(e);
    if (b.width < 2 || b.height < 2 || c.visibility === 'hidden' || e.closest('.nvm, .nlz, .hlv')) continue;
    const roluje = e.closest('.nka, .cim, .cesp'),
      jm = (e.className?.toString?.() || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 30);
    if (b.left < -2 || b.right > innerWidth + 2 || (!roluje && (b.top < -2 || b.bottom > innerHeight + 2))) vada(`${kde}: mimo obrazovku ${jm}`);
    const k = e.closest('.nkc') as HTMLElement | null;
    if (k && k !== e) {
      const r = k.getBoundingClientRect();
      if (b.right > r.right + 1.5 || b.bottom > r.bottom + 1.5 || b.left < r.left - 1.5) vada(`${kde}: čouhá z karty ${jm}`);
    }
    if (!e.children.length && /hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1) vada(`${kde}: useknuté ${jm}`);
  }
  // text ve sloupci nesmí ležet přes sebe
  const L = ['.npr canvas', '.nsl', '.nka', '.ndo'].map(q => Q(q)!.getBoundingClientRect());
  for (let i = 1; i < 4; i++) if (L[i].top < L[i - 1].bottom - 3) vada(`${kde}: části sloupce leží přes sebe (${i})`);
  if (Q('.nas')!.innerText.match(/undefined|NaN|\[object|\{|\}|null|Infinity/)) vada(`${kde}: nesmysl v textu`);
}
const zavri = async () => {
  for (let j = 0; j < 8 && ui.cur; j++) ui.close();
  await spi(60);
  if (zvuk.eter || zvuk.vlna) vada('po zavření pořád zní ' + JSON.stringify(zvuk).slice(0, 80));
};
async function otevri(prvni = false) {
  ui.radio(prvni);
  Z.otevreno++;
  if (ui.cur !== 'radio' || !Q('.nas')) vada('rádio se neotevřelo');
  await spi(80);
}
/** Doma leží, co potřebují: karta cesty to řekne, jedním klikem se to vezme a karta hlasu to hned ví. */
async function vzit(id: string, chce: [string, number][]) {
  // za tím, co chtějí, může ještě stát, co přivézt na lepší odměnu: to se tu nezkouší
  const st = (kde: string) =>
      QA(kde + ' .chc')
        .slice(0, chce.length)
        .map(q => q.querySelector('b')!.textContent + (q.classList.contains('d') ? '+' : '-')),
    plno = chce.map(([, n]) => `${n}/${n}+`).join(),
    nic = chce.map(([, n]) => `0/${n}-`).join(),
    puv = { inv: S.inv, store: S.store, auta: S.auta, h: hl().L.find(h => h.id === id)!.s };
  Object.assign(S, { inv: [], store: chce.map(([i, n]) => ({ i, n: n + 2 })), auta: [] });
  ui.wmPick(cilH(hl().L.find(h => h.id === id)!));
  await spi(40);
  if (st('.cesp .cht').join() !== nic) vada(`${id}: karta cesty neříká, že nic nemá: ${st('.cesp .cht')} místo ${nic}`);
  if (!/Ve skladu máš/.test(Q('.cesp .chc')?.dataset.tip || '')) vada(id + ': bublina neříká, co je ve skladu');
  Q('.cesp [data-vzit]')?.click();
  await spi(40);
  if (st('.cesp .cht').join() !== plno) vada(`${id}: po vzetí ze skladu je na kartě cesty ${st('.cesp .cht')} místo ${plno}`);
  if (st('.nkc.on .nob').join() !== plno) vada(`${id}: karta hlasu po vzetí neví nic nového: ${st('.nkc.on .nob')}`);
  if (Q('.cesp [data-vzit]')) vada(id + ': bere se, i když už nic nechybí');
  if (S.store.some(s => s.n !== 2)) vada(id + ': ze skladu zmizelo něco jiného, než mělo');
  Z.vzato++;
  // přes šum se neví, co potřebují
  const h = hl().L.find(h => h.id === id)!;
  h.s = 0.1;
  if (chteji(h).length && h.st !== 2) vada(id + ': co potřebují, je vidět i přes šum');
  h.s = puv.h;
  Object.assign(S, { inv: puv.inv, store: puv.store, auta: puv.auta });
}
/** Každý hlas hry na kartě: ukázaná, vybraná, s cestou. */
async function karty(od: number, po: number) {
  const V = [...VSECHNY.map(v => v.id), ...MALE.map((m, i) => `m:${m.id}:${i * 13 + 5}:${['kaluga', 'tambov', 'rjazan'][i % 3]}:0`)].slice(od, po);
  for (let i = 0; i < V.length; i += 3) {
    const T = V.slice(i, i + 3);
    w.radioNastav(T, true);
    // kdo něco potřebuje, toho je slyšet dobře, jinak by to karta tajila
    for (const h of hl().L) if (vel(h.id)!.chce) h.s = 1;
    await otevri();
    await spi(420);
    for (const id of T) {
      const k = () => Q(`.nkc[data-h="${id}"]`);
      if (!k()) {
        vada(id + ': karta chybí');
        continue;
      }
      k()!.click();
      if (!(await cekej(() => chyceny() === id, 4500))) {
        vada(id + ': klik na kartu nenaladil');
        continue;
      }
      Z.karet++;
      await spi(60);
      preteka(id);
      const h = hl().L.find(h => h.id === id)!,
        m = mistoH(id);
      if (!!Q('.nkc.on [data-jet]') !== (!!m && m !== S.city)) vada(id + ': cesta tam ' + (m ? 'chybí' : 'je, i když se neví kam'));
      const chce = vel(id)!.chce || [];
      if (!!Q('.nkc.on .nob .chc') !== (!!chce.length && !kruh(h) && m !== S.city))
        vada(id + ': co potřebují, ' + (chce.length ? 'chybí' : 'přebývá'));
      if (m && m !== S.city && kruh(h) == null && cilH(h) === m) {
        Q('.nkc.on [data-jet]')!.click();
        await spi(60);
        if (!Q('.cesp')) vada(id + ': karta cesty se neotevřela');
        else preteka(id + ' cesta');
        if (chce.length) await vzit(id, chce);
        await klavesa('Escape');
        await spi(40);
        if (Q('.cesp')) vada(id + ': Esc kartu cesty nezavřel');
        if (ui.cur !== 'radio') vada(id + ': Esc zavřel víc než kartu');
      }
    }
    await zavri();
  }
}
/** Ladění rukou: tažením po skle, knoflíkem, kolečkem, šipkami a klávesami nahoru a dolů. */
async function rukou() {
  const T = ['stred1', 'ural2', 'asie3'];
  w.radioNastav(T, true);
  await otevri();
  await cekej(() => Q('.nas .ndo .ib'), 800);
  await spi(900);
  const y = SKLO[1] + 100;
  for (const h of hl().L) {
    const [a, b] = naP(naPx(h.x) - 60, y),
      [c] = naP(naPx(h.x), y);
    mys('pointerdown', platno(), a, b);
    for (let i = 1; i <= 8; i++) {
      mys('pointermove', platno(), a + ((c - a) * i) / 8, b);
      await spi(16);
    }
    mys('pointerup', platno(), c, b);
    if (await cekej(() => chyceny() === h.id, 2500)) Z.naladeno++;
    else vada(`tažením po skle se na ${h.id} (${h.x}) nedalo naladit, je ${chyceny()}`);
  }
  // knoflík: čtvrt otáčky musí jehlu odladit
  const byl = chyceny(),
    K = (u: number) => naP(KNOF[0] + Math.cos(u) * 28, KNOF[1] + Math.sin(u) * 28);
  mys('pointerdown', platno(), ...K(-1.5));
  for (let i = 1; i <= 10; i++) {
    mys('pointermove', platno(), ...K(-1.5 - i * 0.16));
    await spi(16);
  }
  mys('pointerup', platno(), ...K(-3));
  await spi(350);
  if (chyceny() === byl) vada('knoflík jehlou nehnul');
  // kolečko a šipky dojedou k nejbližšímu hlasu
  const h = hl().L[0];
  Q(`.nkc[data-h="${h.id}"]`)!.click();
  await cekej(() => chyceny() === h.id, 3000);
  const W = (d: number) => platno().dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  for (let i = 0; i < 6; i++) (W(70), await spi(40));
  await spi(250);
  if (chyceny() === h.id) vada('kolečko jehlou nehnulo');
  for (let i = 0; i < 40 && chyceny() !== h.id; i++) (W(-24), await spi(70));
  if (chyceny() !== h.id) vada('kolečkem se nedá vrátit na hlas');
  await klavesa('ArrowRight', 500);
  await spi(200);
  if (chyceny() === h.id) vada('šipka jehlou nehnula');
  let nasel = false;
  for (let i = 0; i < 30 && !nasel; i++) {
    await klavesa('ArrowLeft', 90);
    await spi(330);
    nasel = chyceny() === h.id;
  }
  if (!nasel) vada('šipkou se nedá vrátit na hlas');
  const po = new Set<string>();
  for (let i = 0; i < 5; i++) {
    await klavesa('ArrowDown');
    await spi(1700);
    po.add(chyceny());
  }
  for (const id of [...T, 'moskva']) if (!po.has(id)) vada('šipkou dolů se nedá dojít na ' + id);
  // Enter otevře cestu, Esc ji zavře, a teprve další Esc zavře okno
  Q(`.nkc[data-h="${h.id}"]`)!.click();
  await cekej(() => chyceny() === h.id, 3000);
  await klavesa('Enter');
  await spi(80);
  if (mistoH(h.id) && !Q('.cesp')) vada('Enter neotevřel cestu');
  await klavesa('Escape');
  await spi(60);
  if (Q('.cesp') || ui.cur !== 'radio') vada('Esc nezavřel jen kartu cesty');
  // vypínač
  const [px, py] = naP(PACKA[0] + PACKA[2] / 2, PACKA[1] + PACKA[3] / 2);
  mys('pointerdown', platno(), px, py);
  mys('pointerup', platno(), px, py);
  await spi(200);
  if (zvuk.eter) vada('vypnuté rádio šumí');
  mys('pointerdown', platno(), px, py);
  mys('pointerup', platno(), px, py);
  await cekej(() => zvuk.eter, 1500);
  if (!zvuk.eter) vada('zapnuté rádio mlčí');
  // M rádio odebere a mapu nechá, P ho vrátí
  await klavesa('m');
  await spi(800);
  if (ui.cur !== 'map' || Q('.nas')) vada('M neschoval přijímač: ' + ui.cur);
  if (zvuk.eter || zvuk.vlna) vada('na mapě bez přijímače pořád zní éter');
  await klavesa('p');
  await spi(800);
  if (ui.cur !== 'radio' || !Q('.nas')) vada('P přijímač nevrátil: ' + ui.cur);
  await klavesa('Escape');
  await spi(120);
  if (ui.cur) vada('Esc okno nezavřel: ' + ui.cur);
  await zavri();
}
/** Samo hledá, nikdo mu nepomáhá: všechny tři hlasy se musí chytit a dopsat. */
async function samo(ids: string[]) {
  w.radioNastav(ids, false);
  await otevri();
  if (!(await cekej(() => hl().L.every(h => h.st > 0), 45000)))
    vada(
      'hledání nenašlo ' +
        hl()
          .L.filter(h => !h.st)
          .map(h => h.id)
    );
  if (!(await cekej(() => QA('.nsl .rec span').length > 1, 9000))) vada('věta se nedopsala');
  Z.dopisu++;
  await spi(300);
  preteka('hledání ' + ids);
  await zavri();
}
/** Stanice, zprávy, kazety a Moskva: všechno, co na přijímači není hlas. */
async function stanice() {
  w.radioNastav(['stred1'], true);
  S.dnes = {} as any;
  await otevri();
  await spi(900);
  // jména měst na skle jdou kliknout; Tula hraje čistě
  const jm = (x: number, r: number) => naP(naPx(x), SKLO[1] + 6 + 14.2 * r + 6);
  const klik = (x: number, y: number) => (mys('pointerdown', platno(), x, y), mys('pointerup', platno(), x, y));
  klik(...jm(25, 3));
  if (!(await cekej(() => /Tula/.test(Q('.nsl')!.innerText), 4000))) vada('klik na jméno na stupnici nenaladil stanici: ' + Q('.nsl')!.innerText);
  await spi(300);
  const zp = () => Q('[data-zp]') as HTMLButtonElement;
  if (zp().disabled) vada('zprávy z čisté stanice nejdou pustit');
  const t = S.t;
  zp().click();
  await spi(900);
  if (S.t <= t) vada('zprávy nic nestály');
  if (!Q('.nsl .rec')?.innerText.trim()) vada('zprávy nic neřekly');
  if (!zp().disabled) vada('tytéž zprávy jdou poslouchat znovu');
  preteka('zprávy');
  // kazety: zásuvka se otevře, Esc ji zavře, a teprve pak okno
  S.pasky = ['sever', 'jih', 'dalny'];
  Q('[data-ka]')!.click();
  await spi(120);
  if (QA('.nkz button').length !== 3 || QA('.nkz i.nch').length !== 11) vada(`v zásuvce ${QA('.nkz button').length} kazet, má být 3 a 11 mezer`);
  preteka('kazety');
  Q('.nkz button')!.click();
  await spi(120);
  await klavesa('Escape');
  await spi(80);
  if (Q('.nkz') || ui.cur !== 'radio') vada('Esc nezavřel jen zásuvku');
  audio.kazeta(null);
  // Moskva: první klik naladí, druhý ukáže cestu
  Q('[data-mo]')!.click();
  if (!(await cekej(() => chyceny() === 'moskva', 4500))) vada('Moskva nejde naladit');
  await cekej(() => QA('.nsl .rec span').length > 1, 4000);
  await spi(200);
  Q('[data-mo]')!.click();
  await spi(120);
  if (!Q('.cesp')) vada('druhý klik na Moskvu neukázal cestu');
  else preteka('cesta do Moskvy');
  await klavesa('Escape');
  await spi(60);
  // nedůvěra: přepne se tam a zpátky
  Q('.nkc[data-h="stred1"]')!.click();
  await cekej(() => chyceny() === 'stred1', 4000);
  Q('[data-ver]')!.click();
  await spi(60);
  if (hl().L[0].ver !== 0 || !Q('[data-ver].on')) vada('nedůvěra se nezapsala');
  Q('[data-ver]')!.click();
  await spi(60);
  if (hl().L[0].ver !== undefined || Q('[data-ver].on')) vada('nedůvěra nejde vzít zpátky');
  await zavri();
}
/** Mapa: myš nad městem i nad hlasem, hledání, ceny, domů, klik na hlas. */
async function mapa() {
  w.radioNastav(['stred1', 'stred3', 'jih2'], true);
  ui.map('zeme');
  await spi(900);
  if (Q('.nas')) vada('mapa otevřela i přijímač');
  const R = () => Q('.wmr')!,
    kde = (P: number[]): [number, number] => {
      const v = ui.wm.view,
        r = R().getBoundingClientRect(),
        k = r.width / v.W;
      return [r.left + v.X(P[0]) * k, r.top + v.Y(P[1]) * k];
    },
    najed = async (P: number[]) => {
      const [x, y] = kde(P);
      mys('pointermove', R(), x - 2, y, { buttons: 0 });
      mys('pointermove', R(), x, y, { buttons: 0 });
      await spi(120);
    },
    tip = () => Q('#tip.on')?.innerText || '';
  await najed(bod('voronez'));
  if (!/Voroněž/.test(tip())) vada('nad městem není cedulka: ' + tip());
  if (!Q('.ntr.on')) vada('nad městem se neukázala cesta');
  await najed(bod(hl().L[0].m));
  if (!tip().includes(vel(hl().L[0].id)!.cs)) vada('nad hlasem není cedulka: ' + tip());
  const [x, y] = kde(bod('orel'));
  mys('pointerdown', R(), x, y);
  mys('pointerup', R(), x, y);
  await spi(150);
  if (!/Orel/.test(Q('.cesp h3')?.innerText || '')) vada('klik na město neotevřel cestu');
  preteka2('cesta z mapy');
  await klavesa('Escape');
  await spi(60);
  const i = Q('.hlm input') as HTMLInputElement;
  i.focus();
  i.value = 'kali';
  i.dispatchEvent(new Event('input'));
  await spi(60);
  if (!/Kalinin/.test(Q('.hlv')!.innerText)) vada('hledání nenašlo Kalinin');
  await klavesa('Escape');
  await spi(60);
  if (Q('.hlv')!.innerText || ui.cur !== 'map') vada('Esc nezavřel jen hledání');
  Q('[data-cn]')!.click();
  Q('[data-zb]')!.click();
  await spi(200);
  preteka2('ceny');
  if (!Q('.mp.cen')) vada('ceny se nezapnuly');
  Q('[data-cn]')!.click();
  ui.wm.whole(0);
  await spi(200);
  await klavesa(' ');
  await spi(1200);
  if (Math.hypot(ui.wm.view.x - bod(S.city)[0], ui.wm.view.y - bod(S.city)[1]) > 90) vada('mezerník nevrátil mapu domů');
  // klik na hlas přímo v mapě ho v rádiu naladí
  await klavesa('p');
  await spi(1200);
  const h = hl().L[1];
  ui.wm.focus(h.m, 0);
  await spi(250);
  const [a, b] = kde(bod(h.m));
  mys('pointerdown', R(), a, b);
  mys('pointerup', R(), a, b);
  if (!(await cekej(() => chyceny() === h.id, 4500))) vada('klik na hlas v mapě ho nenaladil');
  await zavri();
}
/** Koleje a tma na mapě: vlak s jízdenkou, oprava cestou, kterou jde vypnout, a co se děje se světlem. */
async function koleje() {
  const puv = { trate: S.trate, prace: S.prace, auta: S.auta, tma: S.tma, rub: S.rub, store: S.store };
  S.store = [...S.store];
  const [, a, b, c] = w.radioTrat() as string[],
    karta = () => Q('.cesp')?.innerText || '',
    cim = (re: RegExp) => QA('.cesp .cim button').find(q => re.test(q.innerText)),
    /** doba cesty z karty, v hodinách; delší cesty karta zaokrouhlí na dny */ doba = () => {
      const t = Q('.cesp .uk b')?.innerText || '',
        n = parseFloat(t.replace(',', '.'));
      return /h/.test(t) ? n : n * 24;
    };
  ui.map('zeme');
  await spi(700);
  ui.wmPick(b);
  await spi(80);
  const vl = cim(/vlak/i);
  if (!vl) vada('po hotové trati se nenabízí vlak');
  else {
    vl.click();
    await spi(80);
    if (!/jízdenka/.test(karta())) vada('u vlaku není jízdenka');
    if ((Q('.cesp [data-jed]') as HTMLButtonElement)?.disabled) vada('vlakem se nedá vyrazit: ' + karta().slice(0, 120));
    if (Q('.cesp [data-tr]')) vada('cizímu vlaku se nabízí stálá trasa');
    preteka2('vlak');
  }
  ui.wmPick(c);
  await spi(80);
  if (cim(/osobní/i)) vada('osobní vlak se nabízí po rozbité trati');
  cim(/drez/i)?.click();
  await spi(80);
  const d1 = doba();
  if (!Q('.cesp [data-opr].on')) vada('drezíně se nenabízí oprava cestou: ' + karta().slice(0, 160));
  else {
    preteka2('oprava cestou');
    Q('.cesp [data-opr]')!.click();
    await spi(80);
    if (!Q('.cesp [data-opr]') || Q('.cesp [data-opr].on')) vada('oprava cestou nejde vypnout');
    if (doba() > d1 || (doba() === d1 && d1 < 24)) vada(`bez opravy cesta netrvá míň: ${d1} → ${doba()} h`);
    Q('.cesp [data-opr]')?.click();
    await spi(80);
    if (!Q('.cesp [data-opr].on')) vada('oprava cestou nejde zase zapnout');
  }
  await klavesa('Escape');
  await spi(60);
  // tma: na cedulce stojí, co se děje, a z karty se s tím dá něco dělat
  w.radioTrat(true);
  ui.mapaS?.obnov();
  await spi(120);
  for (const [id, re] of [
    [a, /zhaslo tu/],
    [b, /sahá sem tma|lampy tu cukají/]
  ] as const) {
    ui.wmPick(id);
    await spi(80);
    if (!re.test(karta())) vada(`karta neříká, co je se světlem (${re})`);
    preteka2('tma');
  }
  Q('.cesp [data-tma]')?.click();
  await spi(150);
  if (ui.cur !== 'event') vada('z karty se nedá dostat k tomu, co s tmou: ' + ui.cur);
  await zavri();
  Object.assign(S, puv);
}
/** Totéž co preteka, jen bez sloupce s přijímačem. */
function preteka2(kde: string) {
  for (const e of QA('.cesp, .cesp *, .mpt *, .mdk *, .mzb *')) {
    const b = e.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || getComputedStyle(e).visibility === 'hidden' || e.closest('svg, .hlv')) continue;
    if (b.left < -2 || b.right > innerWidth + 2 || (!e.closest('.cesp') && (b.top < -2 || b.bottom > innerHeight + 2)))
      vada(`${kde}: mimo obrazovku ${e.className} ${(e.textContent || '').trim().slice(0, 30)}`);
  }
}
/** První večer: ať hráč zmáčkne cokoliv kdykoliv, skončí u rozsvíceného přijímače s kartou. */
async function vecer(ms: number, jak: 'klávesa' | 'klik' | 'klik do tmy' | 'Esc' | 'nic') {
  w.radioNastav(['stred0', 'stred1'], false);
  await otevri(true);
  if (!Q('.mp.prv')) vada('první večer nezačal');
  const zasah = async () => {
    if (jak === 'klávesa') await klavesa('Enter');
    if (jak === 'Esc') await klavesa('Escape');
    if (jak === 'klik') Q('.mp')!.querySelector<HTMLElement>('.nas')!.click();
    if (jak === 'klik do tmy') mys('pointerdown', Q('.mp .hst')!, innerWidth * 0.8, innerHeight * 0.7);
    if (jak === 'klik do tmy') mys('pointerup', Q('.mp .hst')!, innerWidth * 0.8, innerHeight * 0.7);
  };
  // kdo zrovna klikal nebo běžel, nesmí si večer vzít omylem
  if (jak !== 'nic') await zasah();
  await klavesa('w');
  await spi(ms);
  if (!Q('.mp.prv')) vada(`první večer se dal omylem přeskočit (${jak})`);
  if (jak !== 'nic' && ms < 2600) return void (await zavri());
  await zasah();
  if (!(await cekej(() => !Q('.mp.prv') && !!Q('.nkc'), jak === 'nic' ? 40000 : 900))) vada(`první večer po ${ms} ms (${jak}) neskončil`);
  if (ui.cur !== 'radio') vada(`první večer: ${jak} zavřelo rádio`);
  await cekej(() => chyceny() === 'stred0', 3000);
  if (chyceny() !== 'stred0') vada(`první večer po ${ms} ms (${jak}): nehraje první hlas, ale ${chyceny()}`);
  await spi(1700);
  preteka('první večer');
  await zavri();
}
/** Bez přijímače: okno se otevře, řekne proč mlčí, a co hráč ví, to mu nesebere. */
async function bezRadia() {
  w.radioNastav(['stred1', 'stred3'], true);
  const f = G.isHome;
  G.isHome = () => false;
  const inv = S.inv;
  S.inv = S.inv.filter(x => x.i !== 'radio');
  const auta = S.auta;
  S.auta = [];
  await otevri();
  await spi(500);
  if (zvuk.eter) vada('bez přijímače to šumí');
  if (!Q('.nsl')!.innerText.trim()) vada('bez přijímače neřekne proč');
  // co se na stupnici teprve ozvalo a nikdo to ještě nenaladil, to svoji kartu mít nemá
  const zname = hl().L.filter(h => h.st).length;
  if (QA('.nkc').length !== zname)
    vada(
      `bez přijímače zmizely karty: ${QA('.nkc').length} z ${zname} ${hl()
        .L.map(h => h.id + h.st)
        .join()} ${ui.cur}`
    );
  Q('.nkc')!.click();
  await spi(200);
  preteka('bez přijímače');
  await zavri();
  G.isHome = f;
  S.inv = inv;
  S.auta = auta;
}
/** Studio: najde se v okně Rádio i u vlastního talíře, každý list jde vyslat, přeskočit i zavřít uprostřed a nic po něm nezní. */
async function studio() {
  const doma = S.city,
    den = Math.floor(S.t / 1440) + 2,
    vecer = (d: number, h = 19) => (S.t = (den + d) * 1440 + h * 60),
    listy = (kde: string) => {
      for (const e of QA('.sdi, .sdi *, .sdt *')) {
        const b = e.getBoundingClientRect(),
          k = e.closest('.sdi')?.getBoundingClientRect();
        if (e.closest('svg') || b.width < 2) continue;
        if (b.left < -2 || b.right > innerWidth + 2 || b.bottom > innerHeight + 8)
          vada(`${kde}: mimo obrazovku ${e.className} ${e.textContent?.slice(0, 30)}`);
        if (k && (b.right > k.right + 4 || b.bottom > k.bottom + 4)) vada(`${kde}: čouhá z listu ${e.textContent?.slice(0, 40)}`);
      }
      if (/undefined|NaN|\{|null/.test(Q('.sdo')!.innerText)) vada(`${kde}: nesmysl v textu`);
    },
    pryc = async (kde: string) => {
      for (let j = 0; j < 8 && ui.cur; j++) ui.close();
      await spi(120);
      if (zvuk.eter || zvuk.vlna) vada(`${kde}: po zavření pořád zní ${JSON.stringify(zvuk).slice(0, 80)}`);
      if (Q('.sdo')) vada(`${kde}: studio zůstalo na obrazovce`);
      if (G.mode !== 'volno') vada(`${kde}: hra zůstala stát (${G.mode})`);
    };
  S.moc.st.push({ id: 'vysilac', m: doma, hotovo: true, f: 5 } as any);
  S.pasky = ['sever', 'jih', 'stred'];
  S.svit = { ...S.svit, [doma]: 1 };
  vecer(0);
  // talíř na dvoře
  G.stavbaVeMeste(doma, 'antena_talir', '');
  const i = G.city.props.findIndex((p: any) => p.k === 'antena_talir' && G.c.nove?.some((q: any) => q[1] === p.x && q[2] === p.z));
  if (i < 0) vada('po stavbě u domu nestojí talíř');
  else {
    await pouzijVenku(G, i);
    if (!Q('.sdo')) vada('talířem u domu se nedá vysílat');
    await pryc('talíř');
  }
  // ve dne se doma nevysílá, ale okno řekne kdy
  vecer(0, 11);
  ui.studio('doma');
  await spi(200);
  if (QA('[data-r]:not(:disabled)').length || !Q('.sdt .ne')) vada('ve dne jde doma vysílat');
  await pryc('ve dne');
  for (const [d, r] of ['ceny', 'tma', 'ruce', 'hudba', 'kdo', 'smir', 'lide'].entries()) {
    vecer(d + 1);
    S.moc.st.length || vada('zmizel vysílač');
    await otevri();
    const b = Q('[data-vy]');
    if (!b) {
      vada('v okně Rádio není vysílání');
      break;
    }
    b.click();
    await spi(900);
    listy(r);
    const q = Q(`[data-r="${r}"]`) as HTMLButtonElement | null;
    if (!q || q.disabled) {
      if (r !== 'lide') vada(`${r}: list nejde vybrat: ${QA('.sdi')[d]?.innerText.slice(0, 80)}`);
      await pryc(r);
      continue;
    }
    q.click();
    // první dvě v klidu do konce, další přeskakovat, jednu zavřít uprostřed
    if (r === 'smir') {
      await spi(2600);
      await pryc(r + ' uprostřed');
      if (S.vys?.noc !== den + d + 1) vada('zavřené vysílání se nepočítá');
      continue;
    }
    const t0 = performance.now();
    while (!Q('.sdv') && performance.now() - t0 < 45000) {
      if (d > 1) Q('.sdc')!.click();
      await spi(d > 1 ? 120 : 200);
    }
    const s = (performance.now() - t0) / 1000;
    if (!Q('.sdv')) vada(`${r}: vysílání neskončilo`);
    else if (d < 2 && (s < 8 || s > 34)) vada(`${r}: trvá ${s.toFixed(0)} s`);
    const m = Q('.sdv')?.getBoundingClientRect();
    if (m && (m.left < 0 || m.right > innerWidth || m.bottom > innerHeight)) vada(`${r}: výsledek je mimo obrazovku`);
    if (r === 'kdo') {
      (Q('.sdv [data-nal]') || Q('.sdv [data-dost]'))!.click();
      await spi(300);
      if (!Q('.nas')) vada('nový hlas nejde naladit');
    }
    await pryc(r);
    Z.naladeno++;
  }
}
/** Třicet otevření: nesmí po nich zůstat uzly, smyčky ani posluchače. */
async function stokrat(n = 30) {
  w.radioNastav(['stred1', 'stred3', 'jih2'], true);
  await otevri();
  await spi(500);
  await zavri();
  await spi(400);
  const mer = async () => {
      const a = snimku;
      await spi(1000);
      return snimku - a;
    },
    uzlu = document.querySelectorAll('*').length,
    f0 = await mer(),
    pam = () => Math.round(((performance as any).memory?.usedJSHeapSize || 0) / 1e6),
    m0 = pam();
  for (let i = 0; i < n; i++) {
    await otevri();
    await spi(i % 5 ? 120 : 600);
    await zavri();
  }
  await spi(600);
  const u2 = document.querySelectorAll('*').length,
    f2 = await mer();
  if (u2 > uzlu + 12) vada(`po ${n} otevřeních přibylo ${u2 - uzlu} uzlů`);
  if (f2 > f0 * 1.6 + 20) vada(`po ${n} otevřeních běží smyčky navíc: ${f0} → ${f2} za vteřinu`);
  return { uzlu: [uzlu, u2], snimku: [f0, f2], pamet: [m0, pam()] };
}
/** Zámek: klávesy, tažení, kolečko, páka; jeden pokus na jedno otevření. */
async function zamek() {
  const zkus = async (kod: string, znam: string, co: () => Promise<void>, cekam: string) => {
    let v = '';
    void zamekOkno(ui, kod, znam).then(q => (v = q));
    await spi(250);
    if (!Q('.zmk canvas')) return vada('zámek se neotevřel');
    await co();
    await cekej(() => v, 3000);
    if (v !== cekam) vada(`zámek ${kod} (${znam}): čekal jsem ${cekam}, je „${v}“`);
    if (ui.cur) vada('zámek zůstal otevřený');
  };
  const na = (x: number, y: number): [number, number] => {
    const r = Q('.zmk canvas')!.getBoundingClientRect();
    return [r.left + (x / 600) * r.width, r.top + (y / 356) * r.height];
  };
  await zkus('357', '3?7', async () => (await klavesa('5'), await klavesa('Enter')), 'ok');
  await zkus('918', '???', async () => (await klavesa('9'), await klavesa('1'), await klavesa('8'), await klavesa('Enter')), 'ok');
  await zkus('918', '???', async () => klavesa('Enter'), 'zle');
  await zkus('918', '9?8', async () => klavesa('Escape'), 'pryc');
  await zkus(
    '242',
    '2?2',
    async () => {
      const c = Q('.zmk canvas')!;
      for (let i = 0; i < 4; i++)
        c.dispatchEvent(
          new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true, clientX: na(216, 186)[0], clientY: na(216, 186)[1] })
        );
      await spi(100);
      mys('pointerdown', c, ...na(410, 135));
      mys('pointerup', c, ...na(410, 135));
    },
    'ok'
  );
}
w.radioZkus = async (cast: string, od = 0, po = 999) => {
  await zavri();
  S.stats.mapa = 1;
  w.bezOken = 1;
  let r: any = {};
  const t0 = performance.now();
  try {
    if (cast === 'karty') await karty(od, po);
    else if (cast === 'rukou') await rukou();
    else if (cast === 'stanice') await stanice();
    else if (cast === 'mapa') (await mapa(), await koleje());
    else if (cast === 'studio') await studio();
    else if (cast === 'samo') {
      await samo(['stred1', 'stred3', 'jih2']);
      await samo(['ural2', 'dalny4', 'stred5']);
      await bezRadia();
      await zamek();
    } else if (cast === 'vecer') {
      for (const [ms, j] of [
        [300, 'klávesa'],
        [2800, 'Esc'],
        [3600, 'klik'],
        [5000, 'klik do tmy'],
        [6500, 'klávesa'],
        [9500, 'Esc'],
        [0, 'nic']
      ] as [number, any][])
        await vecer(ms, j);
    } else r = await stokrat();
  } catch (e) {
    vada(cast + ': ' + ((e as Error).stack || e));
  }
  return JSON.stringify({ ...Z, ...r, s: Math.round((performance.now() - t0) / 1000) });
};
