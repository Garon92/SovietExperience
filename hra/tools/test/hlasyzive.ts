// POZOR, PROZRAZUJE: projde naživo hlasy z rádia. Ke každému dojede, dojde až k němu, vybere jednu z možností a podívá se, co po něm zbylo.
import { G as G0, ui as ui0, spi, nemackej } from './robot';
import { ITEMS } from '../../src/data/items';
import { SPD } from '../../src/game/units';
import { S, add, mk, maxHp, dayN } from '../../src/core/state';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { mistoHlasu, misto, okoli, hlasMista } from '../../src/data/mista';
import { hl, pridejHlas, rad, vel, klicHlasu, hlasTady, vyberHlas } from '../../src/game/hlasy';
import { prilet, otevriHlas, hlidejHlas } from '../../src/game/uhlasu';
import { prestup, dorazil } from '../../src/game/cestuj';
import { domov } from '../../src/game/svet';
import { volbyMoci } from '../../src/game/uhlasu-moc';
import { naProblem, trafa } from '../../src/game/moc';
import { HLAVNI } from '../../src/data/moc';
import { CITIES } from '../../src/data/cities';
import { kmM } from '../../src/game/doprava';
const G = G0 as any,
  ui = ui0 as any,
  w = window as any,
  VADA = /undefined|NaN|\[object|\{|\}|null|Infinity/;
const Z = {
  hotovo: 0,
  vady: [] as string[],
  ms: [] as number[],
  nej: ['', 0] as [string, number],
  boje: 0,
  zmeny: 0,
  darky: 0,
  konce: {} as Record<string, number>,
  texty: [] as string[]
};
w.Zh = Z;
const vada = (t: string) => Z.vady.push(t.slice(0, 300));
const cekej = async (f: () => any, ms = 4000) => {
  const t = performance.now();
  while (performance.now() - t < ms) {
    if (f()) return true;
    await spi(40);
  }
  return false;
};
async function klid() {
  if (G.F) G.F.end('zkouška', true);
  for (let j = 0; j < 6 && ui.cur; j++) ui.close();
  document.querySelectorAll('.pri').forEach(q => q.remove());
  G.poVyhre = undefined;
  G.lock = false;
  G.mode = 'volno';
  S.hp = maxHp();
  S.food = S.water = S.warm = S.nrg = 80;
  S.rad = 0;
}
async function jeden(id: string, vol: number) {
  await klid();
  const H = hl(),
    v = vel(id)!;
  H.L = H.L.filter(h => h.sl !== 2 && h.id !== id);
  const h = pridejHlas(2, id);
  if (!h) return vada(id + ': neozval se');
  const m = h.m,
    od = S.t,
    d0 = dayN(),
    pryc = S.city;
  if (v.trasa) h.tu = undefined;
  if (vol % 3 === 1) h.ver = 0;
  S.t += 900;
  const cil = v.trasa ? rad(v, 1)[0].m : m,
    t0 = performance.now();
  if (v.d === 'souper') h.r = vol % 2 ? S.t - 60 : S.t + 9000;
  const nov = prestup(G, cil, od);
  dorazil(G, { km: 300, auto: null }, pryc, d0, nov);
  const ms = Math.round(performance.now() - t0);
  Z.ms.push(ms);
  if (ms > Z.nej[1]) Z.nej = [id, ms];
  if (S.city !== cil) return vada(id + ': nedojel');
  const sp = G.city.spots.find((s: any) => s.t === 'hlas');
  if (!hlasTady()) return vada(id + ': na místě nikdo nevolá');
  if (!sp) return vada(id + ' v ' + cil + ': není místo');
  if (G.city.hl !== klicHlasu(S.city)) vada(id + ': klíč ' + G.city.hl + ' a ' + klicHlasu(S.city));
  const me = G.me,
    c = me && G.lvl.path([me.x, me.z], [sp.x, sp.z], { near: true, max: 90000 });
  if (!c) vada(id + ': od příjezdu se k hlasu nedá dojít');
  const L = () => G.street.filter((u: any) => u.hlas === id && u.st !== 'mrtvy');
  if (v.kdo && !L().some((u: any) => u.side === 'npc')) vada(id + ': ten, kdo volal, tu nestojí');
  if (v.d === 'past' && h.ver === 0 && !L().some((u: any) => u.side === 'zly')) vada(id + ': nevěřil, a nikoho nevidí');
  if (v.d === 'past' && h.ver !== 0 && L().length) vada(id + ': léčka je vidět předem');
  if (v.d === 'ticho' && !L().length) vada(id + ': vysílač nikdo nehlídá');
  if (v.d === 'souper' && vol % 2 && !L().length) vada(id + ': soupeři tu nejsou');
  // kousek od hlasu
  const kam = c && c.length > 8 ? c[c.length - 7] : c?.[c.length - 1];
  if (kam) me.at(kam[0], kam[1], 0);
  G.look2();
  hlidejHlas(G, 9);
  await spi(60);
  if (v.d === 'past') {
    if (h.ver !== 0) {
      if (c && c.length > 3) me.at(...(c[c.length - 3] as [number, number]), 0);
      await klid();
      hlidejHlas(G, 9);
      // ve hře se to hlídá pořád; tady se volá dokola, protože ještě může dobíhat příjezd
      if (!(await cekej(() => (hlidejHlas(G, 9), G.mode === 'boj'), 60000))) vada(id + ': léčka nesklapla');
      else Z.boje++;
      const n = G.F?.foes.length || 0;
      if (n < 2) vada(id + ': v léčce čekal jen ' + n);
    }
    if (G.F) G.F.end('zkouška', true);
    await spi(30);
  }
  // dál se jde, až když je po všem
  let j = 0;
  for (const [, n] of v.zli || []) for (let i = 0; i < n; i++) if (v.d !== 'souper') G.c.dead[`hl:${id}:${j++}`] = 1;
  for (const u of [...G.street]) if (u.side === 'zly') (u.dispose(), G.street.splice(G.street.indexOf(u), 1));
  G.units = G.street;
  await klid();
  if (h.kod) h.vi = h.kod;
  for (let krok = 0; krok < 4 && hlasTady()?.v.id === id; krok++) {
    const o = (v.maly?.moc ? volbyMoci(G, v) : v.o) as any[],
      volba = o.filter(x => x.ok?.hl || x.no?.hl)[vol % Math.max(1, o.filter(x => x.ok?.hl || x.no?.hl).length)] || o[0];
    for (const i of [...(volba.da || []).map((x: any) => x[0]), ...(volba.ma || [])]) if (!ITEMS[i]) vada(id + ': neznámá věc ' + i);
    for (const [i, n] of volba.da || []) add(S.inv, mk(i, n));
    for (const i of volba.ma || []) if (ITEMS[i]) add(S.inv, mk(i));
    if (volba.jid) add(S.inv, mk('tusonka', volba.jid));
    if (volba.a) S.a[volba.a[0] as 'sil'] = Math.max(S.a[volba.a[0] as 'sil'], volba.a[1]);
    if (volba.dov) (S.dov as any)[volba.dov[0]] = Math.max((S.dov as any)[volba.dov[0]] || 0, volba.dov[1]);
    S.rub = Math.max(S.rub, 900);
    await klid();
    // ranní přehled dne se může otevřít právě teď: zavřít a zkusit znovu, jako to udělá hráč
    let jde = false;
    for (let j = 0; j < 4 && !jde; j++) {
      if (j) await klid();
      void otevriHlas(G);
      await cekej(() => document.querySelector('.pri .o[data-v]') || ui.cur === 'zamek', 1500);
      // číslo už hráč slyšel celé: jen zatáhne za páku
      if (ui.cur === 'zamek') ui.klav?.('enter');
      jde = await cekej(() => document.querySelector('.pri .o[data-v]'), 6000);
    }
    if (!jde) {
      vada(id + ': okno se neotevřelo (' + G.mode + ', ' + ui.cur + ', zámek ' + G.lock + ')');
      break;
    }
    const e = document.querySelector('.pri') as HTMLElement,
      t = e.querySelector('.sp')!.textContent || '';
    if (VADA.test(e.textContent || '')) vada(id + ': text ' + (e.textContent || '').slice(0, 160));
    if (krok === 0 && t.length > 170) Z.texty.push(id + ' ' + t.length);
    const T = [...e.querySelectorAll('.o[data-v]')] as HTMLElement[],
      cs = volba.cs,
      b =
        T.find(x => (x.textContent || '').includes(cs) && !x.dataset.off) ||
        T.find(x => !x.dataset.off && !/Odejít|Nechat/.test(x.textContent || ''));
    if (!b) {
      vada(id + ': nejde nic vybrat: ' + T.map(x => (x.textContent || '').slice(0, 40) + (x.dataset.off ? ' ✗' : '')).join(' / '));
      break;
    }
    b.click();
    await spi(30);
    const po = e.textContent || '';
    if (VADA.test(po)) vada(id + ': výsledek ' + po.slice(0, 200));
    (e.querySelector('[data-e]') as HTMLElement)?.click();
    await cekej(() => !document.querySelector('.pri'), 1500);
    await spi(60);
    if (G.mode === 'boj') {
      Z.boje++;
      const F = G.F.foes.slice();
      for (const u of F) G.c.dead[u.id] = 1;
      G.F.end('zkouška', true);
      for (const u of F) (u.dispose(), G.street.splice(G.street.indexOf(u), 1));
      G.units = G.street;
      await klid();
    }
  }
  const konec = H.h[id] || (H.po?.id === id ? 3 : 0);
  Z.konce[konec] = (Z.konce[konec] || 0) + 1;
  if (!konec) vada(id + ': po čtyřech pokusech pořád volá');
  if (hlasMista(S.city) && konec) {
    G.lock = false;
    ui.close();
    G.mode = 'volno';
    hlidejHlas(G, 9);
    if (await cekej(() => !G.lock && G.city.hl === klicHlasu(S.city), 5000)) Z.zmeny++;
    else vada(id + ': místo se nezměnilo');
    if (!G.lvl.free(G.me.x, G.me.z)) vada(id + ': hráč po proměně stojí ve zdi');
  }
  G.save();
  Z.hotovo++;
}
/** Doma se podívá, jestli dárky stojí a dá se kolem nich projít. */
async function domaDarky(dom: string) {
  await klid();
  prestup(G, dom, S.t);
  const L = hl().dary,
    P = G.city.props.filter((p: any) => p.dar && !p.off);
  Z.darky = P.length;
  if (P.length < L.length)
    vada(
      `doma stojí ${P.length} dárků z ${L.length}: chybí ${L.filter(d => !P.some((p: any) => p.dar === d.id))
        .map(d => d.id + '=' + vel(d.id)?.dar[0])
        .join(' ')}`
    );
  const en = G.city.entries.find((e: any) => e.b === G.c.base.b && e.sec === G.c.base.sec);
  if (en)
    for (const e of G.city.entries.slice(0, 30))
      if (!G.city.lvl.path(en.out, e.out, { near: true, max: 90000 })) vada('od domu se nedá dojít k domu ' + e.b);
}
/** Dojede k hlasu v danou hodinu a postaví hráče kousek od něj. co: 'v' u vjezdu, 'u' u hlasu, 'o' s otevřeným oknem. */
w.hlasyFoto = async (id: string, hod: number, co: string) => {
  SPD.sim = false;
  nemackej();
  await klid();
  const H = hl(),
    v = vel(id)!;
  H.L = H.L.filter(h => h.sl !== 2 && h.id !== id);
  const h = pridejHlas(2, id)!,
    od = S.t;
  S.t = Math.floor(S.t / 1440 + 1) * 1440 + hod * 60;
  const cil = v.trasa ? rad(v, 1)[0].m : h.m;
  if (v.d === 'souper' && co === 's') h.r = S.t - 60;
  prestup(G, cil, od);
  if (co === 'p') {
    // jak to vypadá, když je po všem
    H.h[id] = 1;
    H.L = H.L.filter(q => q !== h);
    G.obnovVen();
  }
  const sp = G.city.spots.find((s: any) => s.t === 'hlas') || { x: G.city.w / 2, z: G.city.h / 2 },
    me = G.me,
    c = G.lvl.path([me.x, me.z], [sp.x, sp.z], { near: true, max: 90000 });
  if (co !== 'v' && c) me.at(...(c[Math.max(0, c.length - (co === 'l' ? 12 : 4))] as [number, number]), 0);
  G.e.snap(me.x, 0, me.z);
  G.look2();
  if (co === 'o') setTimeout(() => void otevriHlas(G), 500);
  if (co === 'v') void prilet(G);
  return cil + ' cesta ' + c?.length + ' lidí ' + G.street.length;
};
w.hlasyIx = (id: string) => VSECHNY.findIndex(v => v.id === id);
w.hlasyZkus = async (od: number, po: number, vol = 0, male = false) => {
  G.dim = async () => {};
  const puvodni = G.hurt.bind(G);
  G.hurt = (n: number, soft?: boolean) => puvodni(Math.min(n, Math.max(0, S.hp - 1)), soft);
  hl();
  nemackej();
  const dom = domov() || S.city;
  const L = male
    ? MALE.map((t, i) => {
        // každou předlohu na malém místě poblíž jiného města
        const U = VSECHNY.filter(v => !v.trasa).map(v => v.u),
          O = okoli(U[(i * 7) % U.length]).filter(x => !hlasMista(x.id) && (!t.kr || t.kr.includes(misto(x.id)!.kraj)));
        return O.length ? `m:${t.id}:${1000 + i * 13 + vol}:${O[i % O.length].id}:${vol % 2}` : '';
      }).filter(Boolean)
    : VSECHNY.map(v => v.id);
  // jen vyjmenované, když se zkouší znovu
  const T = w.jenTy?.length ? L.filter(id => w.jenTy.includes(id)) : L.slice(od, po);
  for (const id of T)
    try {
      await jeden(id, vol);
    } catch (e: any) {
      vada(
        id +
          ': PÁD ' +
          String(e?.stack || e)
            .split('\n')
            .slice(0, 5)
            .map((l: string) => l.replace(/\(?file:.*html[^:]*/, ''))
            .join(' < ')
      );
    }
  await domaDarky(dom);
  void mistoHlasu;
  void vyberHlas;
  return JSON.stringify({ ...Z, ms: Math.round(Z.ms.reduce((a, b) => a + b, 0) / Math.max(1, Z.ms.length)) });
};

/** Hlasy, které vedou k moci: každý druh a každá volba jednou, v malém městě poblíž. */
w.mocZkus = async (od = 0, po = 99) => {
  SPD.sim = true;
  const dom = S.city,
    k = G.c.kraj,
    M = CITIES.filter(c => c.id !== dom && c.id !== HLAVNI[k] && c.id !== 'moskva')
      .sort((a, b) => kmM(dom, a.id) - kmM(dom, b.id))
      .slice(0, 12),
    Q: [string, string, number][] = [
      ['potiz', 'krysy', 0],
      ['potiz', 'fronta', 1],
      ['potiz', 'zarovky', 2],
      ['potiz', 'vypalne', 1],
      ['svetlo', '0', 0],
      ['svetlo', '0', 1],
      ['dum', '0', 0],
      ['dum', '0', 1],
      ['pan', '0', 0],
      ['pan', '0', 1],
      ['pan', '0', 2]
    ];
  S.ukoly = [];
  for (const [i, [d, j, vol]] of Q.entries()) {
    if (i < od || i >= po) continue;
    const m = d === 'pan' ? HLAVNI[k] : M[i].id,
      id = `m:${d}:${100 + i}:${m}:${j}`;
    await klid();
    if (S.city === m) prestup(G, dom, S.t);
    const H = hl();
    H.L = H.L.filter(h => h.sl !== 2 && h.id !== id);
    const h = pridejHlas(2, id);
    if (!h) {
      vada(id + ': neozval se');
      continue;
    }
    const d0 = dayN(),
      cas = S.t,
      nov = prestup(G, m, cas);
    dorazil(G, { km: 200, auto: null }, dom, d0, nov);
    const v = vel(id)!,
      sp = G.city.spots.find((s: any) => s.t === 'hlas');
    if (!sp || !hlasTady()) {
      vada(id + ': není místo');
      continue;
    }
    if (!G.street.some((u: any) => u.hlas === id && u.side === 'npc')) vada(id + ': ten, kdo volal, tu nestojí');
    if (d === 'potiz' && naProblem(m)?.id !== j) vada(id + ': okno Moc o potíži neví');
    await klid();
    const L = volbyMoci(G, v) as any[],
      o = L[vol],
      tr = trafa(m).ma,
      su = S.ukoly!.length;
    for (const x of L) for (const [q, n] of x.da || []) add(S.inv, mk(q, n));
    S.rub += 900;
    let jde = false;
    for (let q = 0; q < 4 && !jde; q++) {
      if (q) await klid();
      void otevriHlas(G);
      jde = await cekej(() => document.querySelector('.pri .o[data-v]'), 5000);
    }
    const e = document.querySelector('.pri') as HTMLElement;
    if (!jde || !e) {
      vada(id + ': okno se neotevřelo');
      continue;
    }
    if (VADA.test(e.textContent || '')) vada(id + ': text ' + (e.textContent || '').slice(0, 160));
    const b = [...e.querySelectorAll<HTMLElement>('.o[data-v]')].find(x => (x.textContent || '').includes(o.cs));
    if (!b || b.dataset.off) {
      vada(id + ': nejde vybrat ' + o.cs + ' ' + b?.textContent);
      continue;
    }
    Z.texty.push(o.cs);
    b.click();
    await spi(40);
    if (e.isConnected) {
      if (VADA.test(e.textContent || '')) vada(id + ': výsledek ' + (e.textContent || '').slice(0, 200));
      (e.querySelector('[data-e]') as HTMLElement)?.click();
    }
    if (d === 'potiz' && !vol) {
      if (!(await cekej(() => G.mode === 'boj', 6000))) vada(id + ': boj nezačal');
      else {
        Z.boje++;
        // výhra se tu jen předstírá: konec boje by to, co po ní přijde, zahodil
        const f = G.poVyhre;
        G.F.end('zkouška', true);
        f?.();
      }
    }
    await spi(700);
    if (d === 'potiz' && o.p >= 100) {
      if (hlasTady()?.v.id === id) vada(id + ': vyřešená potíž pořád volá');
      if (trafa(m).ma <= tr) vada(id + ': město nespravilo trafostanici');
    }
    if (d !== 'potiz') {
      const u = S.ukoly!.find(q => q.hl === id),
        hned = d === 'dum' && !u;
      if (!u && !hned) vada(id + ': slib se nezapsal');
      if (hned && !Object.values(G.c.houses).some((q: any) => q.lide)) vada(id + ': vykoupení budovu nedalo');
      if (S.ukoly!.length < su) vada(id + ': zmizel jiný slib');
      ui.hud();
      if (u && !document.querySelector('[data-li]')) vada(id + ': slib není v rohu vidět');
    }
    G.save();
    Z.hotovo++;
  }
  return JSON.stringify(Z);
};
