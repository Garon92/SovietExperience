// Start: titul s vypínačem, výběr postavy, ovládání a hlavní smyčka.
import { adresa } from './game/adresa';
import { Engine, MOODS } from './render/engine';
import { WU } from './render/materials';
import { Hra } from './game/base';
import { doNich } from './game/misto';
import { Ui, cityName } from './ui/ui';
import { CSS, textures } from './ui/css';
import { FONTS, el, ic } from './ui/kit';
import { audio } from './audio/audio';
import { POV } from './data/postava';
import { KRAJ } from './data/kraje';
import { VYVCSS } from './ui/vyvoj';
import { PASCSS, pasOkno } from './ui/pas';
import { BOJCSS, bojKlavesa } from './ui/boj';
import { VCHCSS } from './ui/vchod';
import { ROZCSS } from './ui/rozhovor';
import { makeNpc } from './game/people';
import { vyber } from './game/rezie';
import * as MOC from './game/moc';
import * as MISTA from './data/mista';
import * as OBCH from './game/obchod';
import * as VYPR from './game/vyprava';
import { novyClovek } from './game/lide';
import { SITM } from './data/situace';
import { odpovez, moznosti } from './game/rozhovor';
import { PRICSS } from './ui/prihoda';
import { LIDCSS } from './ui/lidi';
import { ZPRCSS } from './ui/noviny';
import { DILCSS } from './ui/dilna';
import { HRNCSS } from './ui/hrnec';
import { RADCSS } from './ui/radio';
import { ZAPCSS } from './ui/zapisnik';
import { TOVCSS } from './ui/tovarna';
import { PRECSS } from './ui/prehled';
import { RAKCSS } from './ui/raketa';
import { FILMCSS } from './world/film';
import { Orbita } from './world/orbita';
import { VYZKUM } from './data/vyroba';
import { vyzkumHotov } from './game/tovarna';
import { udalost } from './game/vyzkum';
import { TRHCSS } from './ui/trh';
import { MAPCSS } from './ui/mapa';
import { GARCSS } from './ui/garaz';
import { MOCCSS } from './ui/moc';
import { BATCSS } from './ui/batoh';
import { MENCSS, meritko, volby, klavesyOkno, vyberHru, vyberOdlozenou, prevezmi } from './ui/menu';
import { Ukazatel, naCo } from './ui/ukazatel';
import { jed, klavesa } from './ui/kit';
import { prepniSam } from './game/samo';
import { semeno, misto } from './data/mista';
import { velikost, zapomen } from './game/mesto';
import { ulozSvaz } from './game/obchod';
import { dojdi } from './game/misto';
import { prestup, dorazil } from './game/cestuj';
import * as PRAV from './game/pravidla';
import { okolo, pouzijVenku } from './game/venku';
import { kmM } from './game/doprava';
import { naladaVenku, mokro } from './game/nebe';
import { kdeBydli } from './game/dluznik';
import { loadIdb, obdobi, odloz, odlozene } from './core/state';
import { cloud, cloudOpen, cloudTake, cloudHold } from './core/cloud';
import { hook, S, setS, setRaw, Save, Pas, newSave, loadRaw, save, dayN, cityS, it, kg, maxKg, pocasi } from './core/state';
import { Game } from './game/game';
import { lerp, clamp } from './core/rng';
import { wait, SPD } from './game/units';
import * as EV from './data/events';
const st = document.createElement('style');
st.textContent =
  FONTS +
  jed(
    CSS +
      PASCSS +
      VYVCSS +
      BOJCSS +
      VCHCSS +
      ROZCSS +
      PRICSS +
      LIDCSS +
      ZPRCSS +
      DILCSS +
      HRNCSS +
      TOVCSS +
      PRECSS +
      RAKCSS +
      FILMCSS +
      TRHCSS +
      MAPCSS +
      GARCSS +
      MOCCSS +
      BATCSS +
      MENCSS +
      RADCSS +
      ZAPCSS
  );
meritko();
addEventListener('resize', meritko);
hook.pred = () => {
  G.yard?.naloz();
  if (!title) G.zapisKde();
  ulozSvaz();
};
udalost.hotovo = u => vyzkumHotov(G, u);
kdeBydli.byt = () => G.volnyByt() || '';
kdeBydli.kde = k => adresa(G, k);
hook.nacteno = () => {
  semeno(S.seed);
  for (const id of Object.keys(S.cities)) misto(id);
};
zapomen.nove = (id, seed, danger, m) => {
  return Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 });
};
document.head.append(st);
textures();
const app = document.getElementById('app')!,
  uiEl = el('<div id="ui"></div>');
app.append(uiEl);
const P = new URLSearchParams(location.search);
/** Bez WebGL 2 hra nejde spustit. Řekne to, ať nezůstane jen blikat tečka. */
const obraz = () => {
  try {
    return new Engine(app, P.has('q') ? (+P.get('q')! as any) : undefined);
  } catch (x) {
    document.getElementById('nac')?.remove();
    app.append(
      el(
        `<div style="position:fixed;inset:0;display:grid;place-content:center;gap:10px;text-align:center;font:18px 'PT Mono',monospace;color:#b3a67f"><b style="font:28px 'Russo One',sans-serif;color:#e6d8ae">Hra potřebuje WebGL 2</b>Zapni v prohlížeči hardwarovou akceleraci.</div>`
      )
    );
    throw x;
  }
};
const e = obraz();
e.jas = volby.jas;
if (volby.q != null && !P.has('q')) {
  e.setQ(volby.q);
  (e as any).userQ = true;
}
app.append(uiEl);
const ui = new Ui(uiEl),
  G = new Hra(e, ui);
ui.G = G;
(window as any).se = {
  EV,
  cloud,
  e,
  ui,
  G,
  audio,
  SPD,
  IT: it,
  kg,
  maxKg,
  T: {
    VYZKUM,
    orbita: (druz: any, delka?: number) =>
      new Orbita(
        { sviti: x => !!S.svit?.[x], osady: Object.keys(S.moc.osady), ved: S.moc.ved, kde: S.city.split('#')[0], zima: obdobi() === 0, druz },
        delka
      ),
    prestup,
    dorazil,
    PRAV,
    okolo,
    pouzijVenku,
    pocasi,
    mokro,
    naladaVenku,
    makeNpc,
    vyber,
    SITM,
    novyClovek,
    odpovez,
    moznosti,
    MOC,
    MISTA,
    OBCH,
    VYPR
  },
  get S() {
    return S;
  }
};
/** Postava pro pozadí titulu a pro zkoušky. */
const vychozi = (cls: string): Pas => ({
  cls,
  name: 'Viktor Sokolov',
  zena: cls === 'doktorka' || cls === 'zlodejka',
  tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
  rod: P.get('kraj') || 'sever',
  str: [],
  a: { ...POV[cls].a }
});
try {
  const v = JSON.parse(localStorage.getItem('se.vol') || 'null');
  if (v) {
    ui.vol = v;
    audio.setMusic(v.m);
    audio.setSfx(v.s);
  }
} catch {}
// ——— titul ———
let title = true,
  camT = 0;
ui.show(false);
e.fade.value = 1;
if (!P.has('auto')) audio.prep();
/** Pozadí titulu: vlastní město v noci, z oken svítí jen to tvoje. */
function backdrop() {
  const old = loadRaw();
  if (old) setS(old);
  else fresh(vychozi('hornik'), 777);
  G.load();
  G.view.cut(null);
  G.podzem(false);
  // hra se načetla doma v bytě: na titulu je dům celý, ne otevřený
  WU.uRez.value.set(0, 0, -1, -1);
  if (G.floor) G.floor.root.visible = false;
  G.me.a.root.visible = false;
  for (const u of G.units) u.a.root.visible = false;
  e.snowRect.value.set(0, 0, -1, -1);
  G.view.revealAll();
  G.view.setLit(new Map([...G.view.lit].filter(([k, c], i) => G.c.own.includes(k) || (c === 0x7db8ff ? i % 3 === 0 : i % 4 === 0))));
  // kde někdo svítí, tam se i topí
  G.view.kour.topi(
    [...G.view.lit.keys()].map(k => [+k.split('/')[0], +k.split('/')[1], 1]),
    true
  );
  G.view.kour.jas = 5;
  e.lamps = G.city.lamps.slice();
  e.setMood({ ...MOODS.noc, sunI: 2.1, hemI: 1.5, vig: 0.7, snow: 1 }, 0.01);
  const b = G.city.blds[G.c.base.b] || G.city.blds[0];
  e.snap(b.x + (b.dir ? b.D : b.L) / 2 + 6, 5, b.z + (b.dir ? b.L : b.D) + 6);
}
function fresh(p: Pas, seed: number) {
  const k = KRAJ[p.rod];
  newSave(p, seed, k.start, Game.fresh(k.start, seed, 1, k.biome, { kraj: k.id, vel: velikost(misto(k.start)!), prvni: true }));
  // rodák z Uralu zná jedno město, které na mapě není
  if (p.rod === 'ural') PRAV.prozrad(k.start, kmM);
}
async function titleScreen() {
  title = true;
  ui.show(false);
  ui.close();
  document.getElementById('ti')?.remove();
  const t = el(`<div id="ti"><div class="sw"><i></i><i></i></div><div class="hn">ROZSVIŤ</div></div>`);
  await document.fonts.ready;
  document.getElementById('nac')?.remove();
  uiEl.append(t);
  const sw = t.querySelector('.sw') as HTMLElement;
  await new Promise<void>(r => {
    const f = () => {
      sw.classList.add('on');
      r();
    };
    sw.addEventListener('click', f, { once: true });
    addEventListener('keydown', f, { once: true });
  });
  audio.start();
  audio.sfx('light_on');
  await wait(260);
  sw.style.transition = 'opacity .5s';
  sw.style.opacity = '0';
  t.querySelector('.hn')!.remove();
  audio.scene('title');
  const t0 = performance.now();
  const s = () => {
    const k = Math.min(1, (performance.now() - t0) / 2600);
    e.fade.value = 1 - k * k * (3 - 2 * k);
    if (k < 1 && title) requestAnimationFrame(s);
  };
  s();
  await wait(900);
  sw.remove();
  const loc = loadRaw(),
    cs = await Promise.race([sky, wait(4500).then(() => undefined)]);
  if (cs && cs.last > (loc?.last || 0) + 3000) {
    // na jiném zařízení běží jiný svět: ten zdejší se neztratí
    if (loc && loc.seed !== cs.seed) await odloz(loc);
    setRaw(cs);
  }
  // prohlížeč smazal běžné úložiště: zkus zálohu
  if (!loadRaw()) {
    const z = await Promise.race([loadIdb(), wait(1500).then(() => null)]);
    if (z) setRaw(z);
  }
  const old = loadRaw(),
    jine = (await Promise.race([odlozene(old?.seed), wait(1500).then(() => [])])).length,
    L = 'SOVIET',
    M = 'EXPERIENCE';
  t.append(
    el(
      `<div class="lg"><h1><b>${[...L].map((c, i) => `<span class="fz" style="animation-delay:${(0.1 + ((i * 7) % 6) * 0.13).toFixed(2)}s">${c}</span>`).join('')}</b><br>${[...M].map((c, i) => `<span class="fz" style="animation-delay:${(0.5 + ((i * 7) % 10) * 0.11).toFixed(2)}s">${c}</span>`).join('')}</h1><p>Rozsviť okno. Pak dům. Pak celou zemi.</p></div>`
    )
  );
  for (let i = 0; i < 4; i++) setTimeout(() => audio.sfx('static', { vol: 0.12, rate: 1.6 }), 200 + i * 330);
  await wait(1500);
  const m = el(
    `<div class="mn">${old ? `<button class="bt g" data-g="go">${ic('bulb')}Pokračovat · den ${dayN(old.t)}</button>` : ''}<button class="bt ${old ? '' : 'g'}" data-g="new">${ic(old ? 'boots' : 'bulb')}Nová hra</button>${jine ? `<button class="bt" data-g="hry">${ic('book')}Odložené hry · ${jine}</button>` : ''}${old ? '' : `<button class="bt" data-g="soubor">${ic('nahrat')}Nahrát ze souboru</button>`}</div>`
  );
  m.style.animation = 'fd .8s both';
  t.append(m);
  m.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('[data-g]') as HTMLElement;
    if (!b) return;
    audio.sfx('clank');
    if (b.dataset.g === 'go') {
      setS(loadRaw()!);
      start(t, false);
    } else if (b.dataset.g === 'soubor') nahraj(t, vyberHru);
    else if (b.dataset.g === 'hry') nahraj(t, vyberOdlozenou);
    else choose(t);
  });
}
/** Hra uložená na claude.ai z jiného zařízení. */
const sky = cloudOpen();
let started = false,
  late: Save | null = null;
sky.then(s => {
  if (s && started && s.last > cloud.seen) {
    cloudHold();
    late = s;
  }
});
cloud.newer = s => {
  late = s;
};
cloud.velka = () => ui.toast('Na přenos mezi počítači je hra moc velká. V prohlížeči se ukládá dál', 'save', -1);
setInterval(() => {
  if (!late || title || G.mode !== 'volno' || G.lock || ui.cur) return;
  const s = late;
  late = null;
  ui.newer(
    s,
    async () => {
      if (S && S.seed !== s.seed) await odloz(S);
      setRaw(s);
      setS(s);
      cloudTake(s.last);
      void start(document.createElement('i'), false);
    },
    () => cloudTake(s.last)
  );
}, 700);
/** Hra ze souboru rovnou z titulu: pro toho, kdo přichází z jiné adresy nebo z jiného počítače. */
function nahraj(t: HTMLElement, vyber: (e: HTMLElement, hotovo: (s: Save) => void, krome?: number) => void) {
  const V = [...t.querySelectorAll('.lg,.mn')] as HTMLElement[],
    o = el(`<div class="chs"><div class="w pl"><button class="ib x">${ic('x')}</button><div class="in"></div></div></div>`),
    zpet = () => {
      removeEventListener('keydown', esc);
      o.remove();
      for (const v of V) v.style.display = '';
    },
    esc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') zpet();
    };
  for (const v of V) v.style.display = 'none';
  t.append(o);
  addEventListener('keydown', esc);
  o.addEventListener('click', ev => {
    if (ev.target !== o && !(ev.target as HTMLElement).closest('.x')) return;
    audio.sfx('close');
    zpet();
  });
  vyber(
    o.querySelector('.in')!,
    s => {
      removeEventListener('keydown', esc);
      void prevezmi(s).then(() => start(t, false));
    },
    loadRaw()?.seed
  );
}
/** Nová hra: nejdřív pas. */
function choose(t: HTMLElement) {
  const lg = t.querySelector('.lg') as HTMLElement,
    mn = t.querySelector('.mn') as HTMLElement;
  lg.style.display = mn.style.display = 'none';
  pasOkno(t, {
    seed: Math.floor(Math.random() * 1e9),
    zpet: () => {
      lg.style.display = mn.style.display = '';
    },
    hotovo: async p => {
      // rozehraná hra se odloží, nová ji nesmí přepsat
      await odloz(loadRaw());
      fresh(p, P.has('seed') ? +P.get('seed')! : Math.floor(Math.random() * 1e6));
      void start(t, true);
    }
  });
}
/** Ve stejném světě začne někdo nový. Kdo žil, zůstane jako náčelník; kdo zemřel, má hrob. */
const SVET = [
  'cities',
  'city',
  'store',
  't',
  'cenik',
  'krivky',
  'zpr',
  'smenky',
  'dluhy',
  'pevna',
  'trate',
  'prace',
  'zna',
  'koupA',
  'dodavky',
  'seed',
  'lide',
  'pov',
  'mapy',
  'pasky',
  'stanice',
  'album',
  'svaz',
  'svit',
  'moc',
  'vyz',
  'sablony',
  'auta',
  'trasy',
  'zak',
  'frakce',
  'vid',
  'evs',
  'dif',
  'plany',
  'vypravy',
  'zver',
  'hrnec'
];
/** Co si z počítadel svět nepamatuje: vousy, cigarety, léky. */
const MOJE = ['holeni', 'kour', 'kourdo', 'morfium'];
ui.stafeta = () => {
  const old: any = S,
    zije = !old.tvrdy || old.hp > 0,
    t = el('<div id="ti"></div>');
  uiEl.append(t);
  ui.show(false);
  pasOkno(t, {
    seed: Math.floor(Math.random() * 1e9),
    zpet: () => {
      if (!zije) return;
      t.remove();
      ui.show(true);
    },
    hotovo: p => {
      const n: any = newSave(p, old.seed, old.city, old.cities[old.city]),
        auta = n.auta || [],
        dluhy = n.dluhy || [];
      for (const k of SVET) if (old[k] !== undefined) n[k] = old[k];
      // co si nový člověk přinesl s sebou, nesmí přepsat svět
      for (const a of auta) (n.auta ||= []).push({ ...a, id: 'a' + Date.now().toString(36) });
      for (const d of dluhy) (n.dluhy ||= []).push({ ...d, do: d.do + dayN(old.t) - 1 });
      n.stats = { ...old.stats, stafeta: (old.stats.stafeta || 0) + 1 };
      for (const k of MOJE) delete n.stats[k];
      for (const [k, v] of Object.entries({ prohledano: 2, mluvil: 1, byty: 1, prihody: 1, spal: 1 })) n.stats[k] = Math.max(n.stats[k] || 0, v);
      n.goals = { ...old.goals };
      // parta zůstává doma, ať velel kdokoli
      n.cities[n.city].crew.push(...(old.parta || []).filter((q: any) => q.hp === undefined || q.hp > 0));
      if (zije) {
        const c = n.cities[n.city];
        if (c.base?.b >= 0) n.store.push(...(old.inv || []));
        c.crew.push({
          id: 'nac' + Date.now(),
          name: old.name,
          f: !!old.zena,
          por: 'l1',
          job: 'hlida',
          lvl: Math.min(10, Math.ceil(old.lvl / 3)),
          mood: 3,
          ver: 100,
          dov: old.dov,
          eq: old.eq
        });
      }
      start(t, false);
    }
  });
};
async function start(t: HTMLElement, neu: boolean) {
  started = true;
  if (cloud.on) cloudTake(Math.max(cloud.seen, ((await Promise.race([sky, wait(1)])) as Save | null)?.last || 0));
  else if (!neu) cloud.seen = S.last || 0;
  t.style.pointerEvents = 'none';
  t.style.transition = 'opacity .5s';
  t.style.opacity = '0';
  await G.fade(() => {
    title = false;
    t.remove();
    G.view?.dispose();
    (G as any).view = undefined;
    G.load(neu);
    const off = neu ? [] : G.offline();
    G.mode = 'volno';
    G.lock = false;
    ui.show(true);
    ui.hud();
    if (off.length) ui.news(off, 'Mezitím');
  }, 520);
  if (neu) {
    ui.banner(cityName(G.c.id), 'Válka skončila. Topení taky.');
    save();
  }
  G.music();
}
ui.odZnova = () => void start(document.createElement('i'), false);
ui.onNew = () => {
  backdrop();
  e.fade.value = 1;
  titleScreen();
};
// ——— ovládání ———
let down: { x: number; y: number; t: number; ox: number; oy: number; m: boolean; p: boolean } | null = null,
  lastT = 0,
  lastX = 0,
  lastY = 0;
const pts = new Map<number, [number, number]>();
let pinch = 0;
const cv = e.r.domElement,
  mys = new Ukazatel(ui, cv);
cv.addEventListener('pointerdown', ev => {
  if (!title && ui.st.on) {
    cv.setPointerCapture?.(ev.pointerId);
    ui.st.down(ev);
    return;
  }
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  cv.setPointerCapture?.(ev.pointerId);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
    down = null;
  } else down = { x: ev.clientX, y: ev.clientY, t: performance.now(), ox: e.offset.x, oy: e.offset.y, m: false, p: ev.button === 2 };
});
cv.addEventListener('pointermove', ev => {
  if (!title && ui.st.on) return ui.st.move(ev);
  if (ev.pointerType === 'mouse' && !title) down?.m ? mys.pryc() : mys.pohyb(ev.clientX, ev.clientY);
  if (!pts.has(ev.pointerId)) return;
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  if (pts.size === 2 && pinch) {
    const [a, b] = [...pts.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    G.zoom = clamp((G.zoom * d) / pinch, 0.55, 2.2);
    pinch = d;
  } else if (down) {
    const dx = ev.clientX - down.x,
      dy = ev.clientY - down.y;
    if (Math.hypot(dx, dy) > 9) down.m = true;
    if (down.m) {
      e.offset.set(clamp(down.ox - dx, -innerWidth * 0.6, innerWidth * 0.6), clamp(down.oy + dy, -innerHeight * 0.6, innerHeight * 0.6));
    }
  }
});
const up = (ev: PointerEvent) => {
  if (!title && ui.st.on) {
    pts.clear();
    down = null;
    return ui.st.up(ev);
  }
  pts.delete(ev.pointerId);
  if (pts.size < 2) pinch = 0;
  if (!down || title) {
    down = null;
    return;
  }
  const d = down;
  down = null;
  if (d.m || ev.type === 'pointercancel') return;
  const now = performance.now(),
    dbl = now - lastT < 320 && Math.hypot(ev.clientX - lastX, ev.clientY - lastY) < 30;
  lastT = now;
  lastX = ev.clientX;
  lastY = ev.clientY;
  if (d.p && G.mode === 'boj') return pravyBoj(ev.clientX, ev.clientY);
  tap(ev.clientX, ev.clientY, dbl || ev.shiftKey || d.p);
};
/** Pravé tlačítko v boji: vybere soupeře, podruhé přehodí, kam se míří. Jinde zruší hod. */
function pravyBoj(sx: number, sy: number) {
  const u = naCo(ui, sx, sy).u,
    F = G.F;
  if (!F) return;
  if (u && F.foes.includes(u)) {
    if (F.cil === u) bojKlavesa(ui, 'q');
    F.cil = u;
    ui.combat(true);
    audio.sfx('click', { vol: 0.4 });
  } else bojKlavesa(ui, 'escape');
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', ev => ev.preventDefault());
// v oknech: pravé tlačítko vedle okna ho zavře, nabídka prohlížeče se objeví jen u textu
uiEl.addEventListener('contextmenu', ev => {
  const t = ev.target as HTMLElement;
  if (t.closest('input,textarea')) return;
  ev.preventDefault();
  const li = t.closest<HTMLElement>('#gl [data-li]');
  if (li) return ui.kListku(+li.dataset.li!);
  if (t.id === 'wn' && ui.cur && !['captured', 'dead', 'event'].includes(ui.cur)) {
    audio.sfx('close', { vol: 0.5 });
    ui.close();
  }
});
cv.addEventListener('pointerleave', () => mys.pryc());
cv.addEventListener(
  'wheel',
  ev => {
    ev.preventDefault();
    if (!title) G.zoom = clamp(G.zoom * Math.exp(-ev.deltaY * 0.0012), ui.st.on ? 0.45 : 0.55, 2.2);
  },
  { passive: false }
);
/** Klepnutí do světa: postava, schránka, dveře, nebo místo na zemi. */
function tap(sx: number, sy: number, run: boolean) {
  if (!G.me || G.mode === 'konec' || G.mode === 'okno') return;
  ui.cancel = true;
  const { u: bu, m, h, b: box, x, z } = naCo(ui, sx, sy);
  if (G.mode === 'boj') {
    if (G.F?.sam) return prepniSam(G.F, false);
    if (bu && G.F?.foes.includes(bu)) G.F.attack(bu);
    else G.F?.click(x, z);
    return;
  }
  if (bu) {
    if (bu.side === 'npc') return G.talk(bu);
    if (bu.side === 'zly') {
      if (bu.a.look.kind === 'najemnik' && !bu.angry) {
        if (bu.greet < 2) G.greet(bu);
        return;
      }
      return G.fight(true);
    }
  }
  if (m)
    return void G.act(
      G.yard.cells(m),
      true,
      () => {
        const [a, b] = G.yard.mid(m);
        G.me.face(a - 0.5, b - 0.5);
        ui.st.machine(m);
      },
      run
    );
  if (h) return G.dig(h as any);
  if (box) return void G.search(box, run);
  ui.close();
  G.walk(x, z, run);
}
const keys = new Set<string>();
addEventListener('keydown', ev => {
  if (title || !G.me) return;
  const k = klavesa(ev);
  keys.add(k);
  if (ev.repeat) return;
  if (k === 'f1' || k === '?') {
    ev.preventDefault();
    if (ui.cur === 'klavesy') ui.close();
    else if (!['event', 'dead', 'captured'].includes(ui.cur)) klavesyOkno(ui);
    return;
  }
  // příhoda nebo zprávy nad stavěním se ovládají stejně jako jindy
  if (ui.st.on && !(G.mode === 'okno' && !['vyzkum', 'prehled'].includes(ui.cur))) {
    if (ui.st.keydown(k, ev)) ev.preventDefault();
    return;
  }
  if (G.mode === 'boj' && !ui.cur && bojKlavesa(ui, k)) {
    ev.preventDefault();
    return;
  }
  // výsledek příhody má jediné tlačítko: zavře ho Escape, mezerník i Enter
  const dal = ui.cur === 'event' ? uiEl.querySelectorAll<HTMLElement>('#wn [data-e]') : null;
  if (k === 'escape' && dal?.length === 1) return dal[0].click();
  if (k === 'escape') {
    if (ui.cur && ui.zpet?.()) return void audio.sfx('close', { vol: 0.5 });
    if (ui.cur && !['captured', 'dead', 'event'].includes(ui.cur)) ui.close();
    else if (!ui.cur) ui.menu();
    return;
  }
  if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    if (ui.cur === 'event') {
      // rozhodnutí se nesmí odkliknout omylem při sbírání: jen když je co jediné
      if (dal?.length === 1) dal[0].click();
      return;
    }
    const b = uiEl.querySelector('#wn [data-l=all], #wn .bt:not(:disabled)') as HTMLElement;
    if (b && ['loot', 'rules', 'news', 'dead', 'settle'].includes(ui.cur)) {
      b.click();
      return;
    }
    // při nájezdu je nejbližší věc ten, kdo na dvoře krade
    if (G.rd && !G.floor && G.mode === 'volno') doNich(G);
    else ui.nejblizsi()?.f(false);
    return;
  }
  const a = (
    {
      i: 'bag',
      k: 'postava',
      b: 'stavba',
      h: 'base',
      m: 'map',
      n: 'rest',
      l: 'moc',
      p: 'radio',
      j: 'zapisnik',
      t: 'torch',
      f: 'torch',
      x: 'boots',
      '1': 'w1',
      '2': 'w2'
    } as any
  )[k];
  if (ui.cur && k >= '1' && k <= '9') {
    const n = [...uiEl.querySelectorAll('#wn .o .num, #wn .pk .num')].find(x => x.textContent === k);
    if (n) return void (n.closest('.o,[data-p]') as HTMLElement).click();
    if (ui.cur !== 'loot' && ui.cur !== 'door') return;
  }
  if (k === 'o' && !ui.cur && G.mode === 'volno') return void dojdi(G, 'trh');
  if (a) ui.cmd(a);
});
addEventListener('keyup', ev => keys.delete(klavesa(ev)));
addEventListener('blur', () => keys.clear());
function wasd() {
  if (ui.st.on) {
    const q = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    ui.st.pan = G.mode === 'okno' ? [0, 0] : [q('d', 'arrowright') - q('a', 'arrowleft'), q('w', 'arrowup') - q('s', 'arrowdown')];
    return;
  }
  if (G.mode !== 'volno' || G.lock || G.me.path.length || (ui.cur && ui.cur !== 'loot' && ui.cur !== 'door')) return;
  let u = 0,
    r = 0;
  if (keys.has('w') || keys.has('arrowup')) u++;
  if (keys.has('s') || keys.has('arrowdown')) u--;
  if (keys.has('d') || keys.has('arrowright')) r++;
  if (keys.has('a') || keys.has('arrowleft')) r--;
  if (!u && !r) return;
  const dx = clamp(-u + r, -1, 1),
    dz = clamp(-u - r, -1, 1),
    run = keys.has('shift'),
    T: [number, number][] = [
      [dx, dz],
      [dx, 0],
      [0, dz]
    ];
  for (const [a, b] of T)
    if ((a || b) && G.lvl.mine(() => G.lvl.step(G.me.x, G.me.z, a, b, !a || !b)) && !G.occu(G.me.x + a, G.me.z + b)) {
      ui.close();
      G.goalAct = null;
      G.me.run = run;
      G.me.spd = G.speed(run);
      G.me.goto([[G.me.x + a, G.me.z + b]]);
      return;
    }
}
// ——— smyčka ———
let last = performance.now(),
  slow = 0,
  lag = 0,
  cnt = 0,
  acc = 0,
  /** vteřiny od posledního nakresleného snímku */ odKresby = 0;
function loop(now: number) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000,
    dt = Math.min(0.05, raw);
  last = now;
  if (document.hidden) return;
  if (title) {
    camT += dt;
    const m = Math.min(innerWidth, innerHeight * 1.6);
    e.ppmGoal = clamp(m / 46, 13, 30);
    e.ppm = e.ppmGoal;
    e.offset.set(Math.sin(camT * 0.06) * 60, Math.cos(camT * 0.05) * 20 + innerHeight * 0.1);
    G.view?.tick(dt);
  } else if (G.me) {
    wasd();
    G.update(dt);
    if (G.me.path.length && !down) {
      const k = 1 - Math.exp(-dt * 4);
      e.offset.x = lerp(e.offset.x, 0, k);
      e.offset.y = lerp(e.offset.y, 0, k);
    }
    ui.frame(dt);
    mys.tik();
  }
  // mapa zakryje celou obrazovku a město za ní se nekreslí; za oknem mu stačí 30 snímků a s klidnou kamerou 60 i na rychlejší obrazovce
  odKresby += raw;
  const okno = !title && !!ui.cur && ui.wn.classList.contains('dim');
  if (okno && ui.cur === 'map') return void (odKresby = 0);
  if (!title && e.klidna && odKresby < (okno ? 0.028 : 0.0095)) return;
  const od = odKresby;
  odKresby = 0;
  e.frame(Math.min(0.05, od));
  if (okno) return;
  // hlídání plynulosti: když nestíhá, ubere kvalitu
  if (od < 0.4) {
    acc += od;
    cnt++;
  }
  if (cnt >= 70) {
    const f = acc / cnt;
    acc = cnt = 0;
    (window as any).se.ms = Math.round(f * 1000);
    if (f > 0.0188 && e.res > 0.65) {
      if (++lag >= 3) {
        lag = 0;
        e.setRes(e.res - 0.12);
      }
    } else lag = 0;
    if (!(e as any).userQ && f > 0.034 && e.q > 0) {
      if (++slow >= 3) {
        slow = 0;
        e.setQ((e.q - 1) as any);
      }
    } else slow = 0;
  }
}
addEventListener('pagehide', () => {
  if (!title) G.save();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !title) G.save();
});
setInterval(() => {
  if (!title && G.mode === 'volno') G.save();
}, 20000);
if (P.has('auto')) {
  document.getElementById('nac')?.remove();
  fresh(vychozi(P.get('auto') || 'hornik'), +(P.get('seed') || 777));
  title = false;
  G.load(true);
  G.mode = 'volno';
  e.fade.value = 0;
  ui.show(true);
  ui.hud();
  requestAnimationFrame(loop);
} else {
  backdrop();
  requestAnimationFrame(loop);
  titleScreen();
}
export { cityS };
