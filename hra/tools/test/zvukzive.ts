// POZOR, PROZRAZUJE: čím je ve tmě slyšet, co ve městě ještě svítí, a kdy mlčí psi.
// Poslouchá běžící hru: hraje v každé chvíli to, co má? Nic nepřeskakuje, zvuk běží ve skutečném čase. Pouští ji zvukzive.mjs.
import { G as G0, ui as ui0 } from './robot';
import { peek, audio, bank } from '../../src/audio/audio';
import { S, maxHp } from '../../src/core/state';
import { hori } from '../../src/game/stanice';
import { VSECHNY } from '../../src/data/hlasy';
import { hl, pridejHlas } from '../../src/game/hlasy';
import { dorazil, prestup } from '../../src/game/cestuj';
import { hlidejHlas } from '../../src/game/uhlasu';
import { CITIES } from '../../src/data/cities';
import { naPx, PH, PW, SKLO } from '../../src/ui/pristroj';
const G = G0 as any,
  ui = ui0 as any,
  w = window as any,
  ceka = (ms: number) => new Promise(r => setTimeout(r, ms));
let chyby: string[] = [],
  popis: string[] = [];
const zle = (t: string) => chyby.push(t),
  ma = (co: unknown, t: string) => co || zle(t);

/** Co zrovna hraje: živé zdroje se počítají, ať je poznat, když se po něčem neuklidí. */
const zive = new Set<AudioScheduledSourceNode>();
for (const P of [AudioBufferSourceNode.prototype, OscillatorNode.prototype] as any[]) {
  const st = P.start;
  P.start = function (this: AudioScheduledSourceNode, ...a: number[]) {
    if (!(this.context instanceof OfflineAudioContext)) {
      zive.add(this);
      this.addEventListener('ended', () => zive.delete(this));
    }
    return st.apply(this, a);
  };
}
const SBER = ['mus', 'stah', 'okol', 'hlasy', 'fx'] as const,
  an: Partial<Record<(typeof SBER)[number], AnalyserNode>> = {};
/** Hlasitost jednotlivých sběrnic v dB za `ms`. */
async function hladiny(ms = 1500) {
  const { e, c } = peek(),
    x = new Float32Array(16384),
    q = { mus: 0, stah: 0, okol: 0, hlasy: 0, fx: 0 };
  for (const k of SBER)
    if (!an[k]) {
      an[k] = c.createAnalyser();
      an[k].fftSize = 16384;
      e[k].connect(an[k]);
    }
  await ceka(380);
  let n = 0;
  for (const t = performance.now(); performance.now() - t < ms; n++) {
    await ceka(170);
    for (const k of SBER) {
      an[k].getFloatTimeDomainData(x);
      q[k] += x.reduce((a, v) => a + v * v, 0) / x.length;
    }
  }
  for (const k of SBER) q[k] = Math.round(10 * Math.log10(q[k] / n + 1e-12));
  return q;
}
const okolo = () => [...((peek().okolo as any).m as Map<string, { k: string; konec: number; cil: number }>).values()].filter(x => !x.konec),
  scena = () => peek().klic,
  az = async (f: () => unknown, ms = 6000) => {
    for (const t = performance.now(); performance.now() - t < ms; await ceka(60)) if (f()) return true;
    return false;
  };
async function klid() {
  if (G.F) G.F.end('zkouška', true);
  for (let j = 0; j < 8 && ui.cur; j++) ui.close();
  document.querySelectorAll('.pri').forEach(q => q.remove());
  G.poVyhre = undefined;
  if (G.mode !== 'volno') await az(() => G.mode === 'volno', 3000);
  G.lock = false;
  G.mode = 'volno';
  S.hp = maxHp();
  S.food = S.water = S.warm = S.nrg = 85;
  S.rad = 0;
}
const naHodinu = (h: number) => (S.t = Math.floor(S.t / 1440) * 1440 + 1440 + h * 60),
  bezZlych = () => {
    for (const u of [...G.street]) if (u !== G.me && u.side === 'zly') (u.dispose(), G.street.splice(G.street.indexOf(u), 1));
  };
async function venku() {
  await klid();
  if (G.floor) {
    G.exit();
    await az(() => !G.floor && !G.lock);
  }
  bezZlych();
}
async function doma() {
  await klid();
  if (!G.isHome()) G.domu();
  await az(() => G.floor && !G.lock);
}
/** Hrát, dokud se neupeče, co je potřeba, a hudba neběží. */
async function rozjed() {
  audio.start();
  await az(() => peek().c?.state === 'running', 4000);
  ma(peek().c?.state === 'running', 'zvuk se nerozběhl');
}

const CASTI: Record<string, () => Promise<unknown>> = {
  /** První večer: v chladném bytě skoro ticho, s ohněm přijde píseň. */
  async vecer() {
    await doma();
    naHodinu(20);
    G.c.topi = 0;
    await ceka(1500);
    await az(() => scena() === 'home');
    ma(scena().startsWith('home'), 'doma hraje ' + scena());
    await ceka(5000);
    const a = await hladiny(3000);
    G.c.topi = S.t + 600;
    ma(hori(G), 'kamna nehoří');
    await ceka(6500);
    const b = await hladiny(3000);
    popis.push(`bez ohně ${a.mus} dB, s ohněm ${b.mus} dB`);
    ma(b.mus > a.mus + 1, 'oheň písni nic nepřidal');
    ma(peek().par.topi, 'hudba neví, že se topí');
  },
  /** Den a noc na ulici: v noci hudba skoro mizí a je slyšet, co je kolem. */
  async ulice() {
    await venku();
    naHodinu(12);
    await az(() => scena() === 'street');
    await ceka(9000);
    const den = await hladiny(4000);
    naHodinu(23);
    // dozní denní takty, teprve pak je slyšet noc
    await ceka(12000);
    const noc = await hladiny(7000);
    popis.push(`den ${den.mus}, noc ${noc.mus} dB, kolem ${okolo().length} věcí (${[...new Set(okolo().map(x => x.k))].join(' ')})`);
    ma(noc.mus < den.mus - 4, `v noci hraje ulice skoro jako ve dne (${den.mus} a ${noc.mus} dB)`);
    ma(peek().par.night, 'hudba neví, že je noc');
  },
  /** To jediné, co ve městě svítí: čím blíž, tím víc je slyšet, v boji nic. */
  async div() {
    await venku();
    const m = CITIES.find(c => c.id !== S.city && c.kraj && c.id !== 'moskva' && (c.pop || 1) > 1)!.id;
    prestup(G, m, 0);
    await ceka(900);
    await venku();
    const q = G.city.div;
    if (!q) return zle('město nemá co by svítilo: ' + m);
    naHodinu(22);
    // místa na spojnici, kde se dá stát, od nejdálšího
    const M: [number, number, number][] = [];
    for (let x = q.x - 30; x < q.x + 30; x++)
      for (let z = q.z - 30; z < q.z + 30; z++) if (G.lvl.in(x, z) && G.lvl.free(x, z)) M.push([x, z, Math.hypot(x - q.x, z - q.z)]);
    const H: number[] = [];
    for (const d of [40, 24, 12, 4]) {
      const p = M.sort((a, b) => Math.abs(a[2] - d) - Math.abs(b[2] - d))[0];
      if (!p) return zle('kolem světla se nedá stát');
      G.me.at(p[0], p[1], 0);
      G.look2();
      bezZlych();
      await ceka(3600);
      H.push(okolo().find(x => x.k.startsWith('div_'))?.cil || 0);
    }
    popis.push(`${q.k}: ${H.map(v => v.toFixed(2)).join(' → ')}`);
    ma(H[1] > 0 && H[1] < H[2] && H[2] < H[3], 'přibližování není slyšet: ' + H.map(v => v.toFixed(2)).join(' → '));
    G.jump('maroder', 2);
    await az(() => G.mode === 'boj');
    await ceka(1500);
    ma(!okolo().some(x => x.k.startsWith('div_')), 'v boji je pořád slyšet, co svítí');
    await klid();
    bezZlych();
  },
  /** Hlas na místě: ozve se, blíž je silnější, po odchodu zmlkne. */
  async hlas() {
    await venku();
    const v = VSECHNY.find(x => x.d === 'pisnicka' && !(x as any).trasa) || VSECHNY[0],
      H = hl();
    H.L = H.L.filter(h => h.sl !== 2 && h.id !== v.id);
    const h = pridejHlas(2, v.id);
    if (!h) return zle('hlas se neozval');
    const od = S.t;
    S.t += 600;
    dorazil(G, { km: 300, auto: null } as any, S.city, 1, prestup(G, h.m, od));
    await ceka(600);
    await venku();
    const sp = G.city.spots.find((s: any) => s.t === 'hlas');
    if (!sp) return zle('hlas nemá místo');
    const c = G.lvl.path([G.me.x, G.me.z], [sp.x, sp.z], { near: true, max: 90000 }),
      T: number[] = [];
    for (const k of [26, 7]) {
      const p = c?.[Math.max(0, c.length - k)];
      if (!p) return zle('k hlasu se nedá dojít');
      G.me.at(p[0], p[1], 0);
      G.look2();
      bezZlych();
      for (let i = 0; i < 24; i++) (hlidejHlas(G, 0.3), await ceka(250));
      // hlas na místě jde přes ozvěnu ulice, stejně jako efekty
      T.push((await hladiny(1500)).fx);
    }
    popis.push(`zdálky ${T[0]} dB, zblízka ${T[1]} dB`);
    ma((peek().vlny as any).zni, 'hlas na místě nezní');
    ma(T[1] > T[0] + 1, 'blíž není hlas silnější');
    const u = peek().ustup;
    ma(u < 0.75, `hudba hlasu neuhnula (${u.toFixed(2)})`);
    await venku();
    G.me.at(...((c[0] || [G.me.x, G.me.z]) as [number, number]), 0);
    for (let i = 0; i < 4; i++) (hlidejHlas(G, 0.3), await ceka(250));
    audio.vlna(null);
    ma(await az(() => peek().ustup === 1, 3000), 'po hlasu se hudba nevrátila');
    // stejně jí patří ustoupit, když někdo mluví přímo na hráče
    audio.hlas('zkouška', { n: 6 });
    ma(await az(() => peek().ustup < 0.7, 900), 'řeči hudba neuhnula');
    // volající je z dálky pořád trochu slyšet, a tak k plné hlasitosti kousek chybí
    ma(await az(() => peek().ustup > 0.9, 9000), 'po řeči se hudba nevrátila');
    popis.push(`hudba u hlasu na ${Math.round(u * 100)} %`);
  },
  /** Přijímač: mezi stanicemi jen éter, naladěná stanice hraje, po zavření se vrátí hudba místa. */
  async prijimac() {
    // první večer má rádio svoji chvíli: tady už je po něm; a robot nesmí okno hned zavřít
    delete S.uvod;
    w.bezOken = 1;
    await doma();
    naHodinu(21);
    w.radioNastav(['stred1'], true);
    ui.radio();
    await az(() => document.querySelector('.npr canvas'));
    await ceka(3500);
    const sum = await hladiny(2000),
      c = document.querySelector('.npr canvas'),
      r = c!.getBoundingClientRect(),
      // jméno města na skle: Tula
      [x, y] = [naPx(25), SKLO[1] + 54.6];
    for (const t of ['pointerdown', 'pointerup'])
      c!.dispatchEvent(
        new PointerEvent(t, {
          bubbles: true,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: r.left + (x / PW) * r.width,
          clientY: r.top + (y / PH) * r.height,
          buttons: t === 'pointerup' ? 0 : 1
        })
      );
    ma(await az(() => audio.nosic, 9000), 'stanice se nerozehrála: ' + scena());
    await ceka(4000);
    const st = await hladiny(2500);
    ui.close();
    audio.stanice(null);
    ma(await az(() => scena().startsWith('home'), 6000), 'po zavření přijímače hraje ' + scena());
    await ceka(2500);
    const po = await hladiny(2500);
    popis.push(`éter: hudba ${sum.stah}, šum ${sum.hlasy}; stanice ${st.stah}; po zavření ${po.stah} dB`);
    ma(sum.stah < -65, `v éteru je slyšet hudba (${sum.stah} dB)`);
    ma(sum.hlasy > -60, `éter nešumí (${sum.hlasy} dB)`);
    ma(st.stah > -42, `naladěná stanice není slyšet (${st.stah} dB)`);
    ma(po.stah > -48, `po zavření přijímače se hudba nevrátila (${po.stah} dB)`);
  },
  /** Napětí před nájezdem, nájezd, boj a návrat do ticha. */
  async boj() {
    await venku();
    naHodinu(23);
    audio.scene('street', { night: true });
    audio.napeti(1);
    await ceka(6500);
    const ticho = await hladiny(2500),
      s = peek().e.cur as any,
      zbyva = Math.max(...(s.mizi as string).split(/[ ,]/).map(n => s.np[n]?.gain.value ?? 0));
    ma(audio.napnuto > 0.95, 'napětí nedošlo na konec');
    audio.napeti(0);
    const S0: string[] = [],
      K: number[] = [];
    for (let i = 0; i < 3; i++) {
      G.jump('maroder', 2);
      ma(await az(() => scena().startsWith('combat'), 5000), 'v boji hraje ' + scena());
      await ceka(3500);
      const b = await hladiny(2000);
      K.push((peek().e.cur as any)?.k ?? -1);
      S0.push(String(b.mus));
      await klid();
      bezZlych();
      ma(await az(() => scena().startsWith('street'), 6000), 'po boji hraje ' + scena());
      await ceka(1500);
    }
    popis.push(`v napětí ${ticho.mus} dB, boje ${S0.join(', ')} dB, obměny ${K.join(', ')}`);
    // z ulice zbývá jen vítr a sníh, všechny nástroje musí být pryč
    ma(zbyva < 0.05, `v plném napětí hudba nezmlkla (${zbyva.toFixed(2)})`);
    ma(new Set(K).size === 3, 'tři boje po sobě hrají totéž: ' + K.join(', '));
  },
  /** Ostatní obrazovky: mapa, cesta, obchod a nakonec scény, které volá Moskva. */
  async okna() {
    await venku();
    const o: string[] = [];
    for (const [s, p] of [
      ['map', {}],
      ['cesta', {}],
      ['trade', {}],
      ['raid', { danger: 0.8 }],
      ['metro', {}],
      ['vez', { patro: 4 }],
      ['title', {}]
    ] as [any, any][]) {
      if (['metro', 'vez'].includes(s)) audio.kraj('moskva');
      const m = G.music;
      G.music = () => {};
      audio.scene(s, p);
      await ceka(s === 'raid' ? 9000 : 5500);
      const h = await hladiny(2000);
      G.music = m;
      o.push(`${s} ${h.mus}`);
      ma(scena().startsWith(s), `místo ${s} hraje ${scena()}`);
      ma(h.mus > -48, `scéna ${s} mlčí (${h.mus} dB)`);
    }
    audio.kraj('sever');
    popis.push(o.join(', ') + ' dB');
  },
  /** Nic se nehromadí: po mnoha změnách nesmí zůstat víc zdrojů než na začátku. */
  async uklid() {
    await venku();
    hl().L = [];
    audio.scene('street', {});
    await ceka(4000);
    const a = zive.size,
      b0 = bank.m.size,
      t0 = performance.now(),
      m = G.music;
    G.music = () => {};
    const ms = (w.zvukMin || 1) * 60000;
    let i = 0,
      nej = 0;
    for (; performance.now() - t0 < ms; i++) {
      audio.scene((['home', 'street', 'house', 'combat', 'street', 'map', 'raid', 'cesta'] as const)[i % 8], {
        night: i % 3 === 0,
        windows: 1 + (i % 9),
        danger: (i % 5) / 5
      });
      audio.kolem(i % 2 ? [{ id: 'a' + (i % 5), k: 'ohen', v: 0.8, pan: 0 }, { id: 'b', k: 'div_kino', v: 0.5, pan: 0.4 }] : []); // prettier-ignore
      audio.eter(i % 4 === 1, { x: i });
      audio.napeti(i % 6 === 2 ? 1 : 0);
      for (let k = 0; k < 6; k++) (audio.sfx((['click', 'paper', 'pistol', 'glass', 'step_floor', 'clank'] as const)[k]), await ceka(230));
      nej = Math.max(nej, zive.size);
    }
    audio.eter(false, { x: 0 });
    audio.kolem([]);
    audio.napeti(0);
    audio.scene('street', {});
    G.music = m;
    await ceka(9000);
    const b = zive.size,
      { e, vlny, okolo: ok, eter } = peek() as any;
    popis.push(
      `${i} změn za ${(ms / 60000).toFixed(1)} min, zdrojů ${a} → ${b} (nejvíc ${nej}), zvuků v bance ${b0} → ${bank.m.size}, opožděných ${e.late}`
    );
    ma(b < a + 25, `zůstaly viset zdroje: ${a} → ${b}`);
    ma(!e.old.length, 'staré scény neodešly: ' + e.old.length);
    // jeden hlas znít smí (hráč může stát u někoho, kdo volá), staré ale musí odejít
    ma(!vlny.old.length, 'hromadí se hlasy: ' + vlny.old.length);
    ma(!eter.zni, 'éter běží dál');
    ma(ok.m.size < 8, 'věci kolem se hromadí');
  }
};
w.zvukZkus = async (co: string) => {
  chyby = [];
  popis = [];
  try {
    await rozjed();
    await CASTI[co]();
  } catch (x: any) {
    zle('spadlo: ' + String(x?.stack || x).slice(0, 400));
  }
  return { chyby, popis: popis.join('; ') };
};
w.zvukCasti = Object.keys(CASTI);
