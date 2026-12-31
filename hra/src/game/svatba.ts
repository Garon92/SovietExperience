// Svatba na dvoře: soumrak, prostřený stůl, girlandy a harmonika. Kamera si obejde hosty a hra počká, až se dotančí.
import type { Hra } from './base';
import { S, cityS, type Crew } from '../core/state';
import { hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { SPD, Unit } from './units';
import { podobaParty, podobaVenku } from './podoba';
import { objednany } from './people';
import { naMisto } from './pult';
import { zdravy } from './parta';
import { TANCI, doSoumraku, dotanceno, jakSlavi, mistaSvatby, vsichni } from './vztahy';
const jm = (q: Crew) => q.name.split(' ')[0];
export function pripravSvatbu(G: Hra) {
  jakSlavi((a, b) => void slavnost(G, a, b));
}
export async function slavnost(G: Hra, a: Crew, b: Crew) {
  const c = cityS();
  if (G.lock || G.rd || !c.base) return;
  // čeká se do soumraku a pak se tančí. Ten čas uběhne celému domu i dvoru, ať se na obřad někdo dívá, nebo ne
  const slavi = (S.slavi ||= { a: a.id, b: b.id, m: S.city, do: S.t + doSoumraku() + TANCI }),
    // kdo hru zavřel uprostřed, tomu večer pokračuje tam, kde byl
    doTmy = Math.min(doSoumraku(), slavi.do - S.t),
    cekani = () => doTmy > 0 && S.slavi === slavi && G.pass(doTmy),
    // čas se počítá jen té hře, která svatbu slaví
    konec = () => S.slavi === slavi && dotanceno(G);
  if (SPD.sim) return (cekani(), void konec());
  G.lock = true;
  await G.dim(1, 500);
  document.body.classList.add('scena');
  const en = G.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec);
  if (G.floor && en) G.naUlici([en.out[0], en.out[1] + 1], 0);
  cekani();
  // kdo se soumraku nedožil, tomu už nikdo nehraje: večer končí a dál mluví okno porážky
  if (G.poSmrti()) {
    delete S.slavi;
    document.body.classList.remove('scena');
    return void G.dim(0, 900);
  }
  // stůl, girlandy a lucerny mají stát, než přijde první host
  G.floor ? G.prekresli() : G.obnovVen();
  (G as any).smenaUlice?.();
  const n = Math.min(13, 6 + Math.round((c.lidi || 0) / 5)),
    r = rng(hash('sv' + S.t)),
    M = mistaSvatby(G.city, c.svm || (en ? [en.out[0], en.out[1] + 4] : [G.me.x, G.me.z]), n, r);
  // na dvoře není kde stát: oslaví se to potichu u stolu
  if (!M) {
    G.lock = false;
    document.body.classList.remove('scena');
    konec();
    void G.dim(0, 900);
    return void G.save();
  }
  const [x, z0] = M.par,
    U: Unit[] = [],
    host = (id: string, look: any, px: number, pz: number, ry: number, co: string) => {
      const u = new Unit('sv:' + id, look, Math.floor(px), Math.floor(pz), 0, 'npc');
      G.e.scene.add(u.a.root);
      naMisto(u, [px, pz], ry, 0);
      u.play(co as any);
      U.push(u);
      return u;
    },
    // novomanželé tančí před stolem
    A = host('a', podobaParty(a), x - 0.42, z0, Math.PI / 2, 'talk'),
    B = host('b', podobaParty(b), x + 0.42, z0, -Math.PI / 2, 'talk'),
    dalsi = vsichni()
      // hosté jsou jen ti, kdo jsou opravdu doma a na nohou
      .filter(q => q !== a && q !== b && zdravy(q))
      .slice(0, 5);
  G.me.at(M.hrac[0], M.hrac[1], 0);
  G.me.ry = G.me.tr = Math.atan2(x - M.hrac[0], z0 - M.hrac[1]);
  G.me.play('mava' as any);
  M.hoste.forEach(([px, pz], i) => {
    const q = dalsi[i],
      np = q ? null : objednany('sh' + i, hash('sh' + i + S.t), '', { vek: i % 5 === 4 ? 3 : r.int(0, 2) });
    host(
      'h' + i,
      q ? podobaParty(q) : podobaVenku(np!.por, i + 7, c.kraj),
      px,
      pz,
      Math.atan2(x - px, z0 - pz),
      r.ch(0.42) ? 'tanci' : r.ch(0.5) ? 'talk' : 'idle'
    );
  });
  let bezi = true,
    t0 = performance.now(),
    stop = () => {};
  const krok = () => {
    if (!bezi) return;
    const t = performance.now(),
      dt = Math.min(0.05, (t - t0) / 1000);
    t0 = t;
    for (const u of U) u.a.update(dt);
    // dvojice se pomalu otáčí kolem společného středu
    if (tanec) {
      uh += dt * 0.7;
      for (const [u, s] of [
        [A, 0],
        [B, Math.PI]
      ] as [Unit, number][])
        naMisto(u, [x + Math.cos(uh + s) * 0.44, z0 + Math.sin(uh + s) * 0.44], Math.atan2(-Math.cos(uh + s), -Math.sin(uh + s)));
    }
    requestAnimationFrame(krok);
  };
  let uh = Math.PI,
    tanec = false;
  krok();
  const el = document.createElement('div'),
    kl = (e: Event) => (e.stopPropagation(), e.preventDefault(), stop()),
    cekej = (ms: number) =>
      new Promise<void>(r => {
        const t = setTimeout(r, ms);
        stop = () => (clearTimeout(t), r());
      });
  el.style.cssText = 'position:fixed;inset:0;z-index:61;cursor:pointer';
  el.onpointerdown = kl;
  addEventListener('keydown', kl, true);
  document.body.append(el);
  try {
    G.scena = { x, z: z0 - 1, ppm: G.basePpm() * 1.5, y: 1 };
    G.e.snap(x, 0, z0);
    G.e.ppm = G.scena.ppm;
    G.view.reveal(x, z0, 26);
    G.outLamps();
    audio.sfx('zvon', { vol: 0.35 });
    await G.dim(0, 1300);
    await cekej(1500);
    G.ui.banner('Hořko!', `${jm(a)} a ${jm(b)}`);
    audio.sfx('gong', { vol: 0.25 });
    await cekej(2500);
    tanec = true;
    for (const u of [A, B]) u.play('tanci' as any);
    G.scena = { x: x + 1, z: z0 + 1, ppm: G.basePpm() * 1.05, y: 1.4 };
    for (let i = 0; i < 3; i++) {
      audio.sfx(i === 1 ? 'kytara' : 'harmonika', { vol: 0.55 });
      await cekej(3100);
    }
    await G.dim(1, 900);
  } finally {
    bezi = false;
    for (const u of U) u.dispose();
    removeEventListener('keydown', kl, true);
    el.remove();
    G.scena = null;
    G.lock = false;
    document.body.classList.remove('scena');
    G.me.klidne();
    konec();
    void G.dim(0, 900);
    if (!G.poSmrti()) G.music();
    G.save();
  }
}
