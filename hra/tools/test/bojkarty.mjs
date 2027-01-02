// Boj na telefonu i na počítači: ke každé kartě soupeře se dá dojet, pod prstem je opravdu ona a lišta s lékárničkou ji nikdy nepřekryje.
//   node tools/build.mjs --robot && node tools/test/bojkarty.mjs [složka na obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2],
  DISPLEJE = [
    [844, 390, 1],
    [740, 360, 1.12],
    [915, 412, 1],
    [390, 844, 1],
    [360, 640, 1.12],
    [1280, 640, 1],
    [1512, 860, 1]
  ];
let vad = 0;
/** Běží ve stránce: kam přijde prst na každé kartě, když se k ní dojede, a co je přes co. */
function zmer() {
  const o = [],
    R = e => e.getBoundingClientRect(),
    lista = [...document.querySelectorAll('.cbb>*')].map(R).filter(r => r.height);
  for (const s of document.querySelectorAll('.fo,.mt2')) {
    const r = R(s);
    if (r.height && lista.some(l => l.right > r.left + 1 && l.left < r.right - 1 && l.top < r.bottom - 1))
      o.push(`${s.className}: seznam je přes lištu`);
    if (r.height && (r.bottom > innerHeight || r.right > innerWidth + 1)) o.push(`${s.className}: seznam přečuhuje z obrazovky`);
  }
  // popisek, kdo je na tahu, ukazatele hráče, parta a soupeři: každý má svoje místo
  const L = ['.trn', '.bars', '.mt2', '.fo'].map(q => [q, document.querySelector(q)]).filter(q => q[1]?.getClientRects().length);
  L.forEach(([a, x], i) =>
    L.slice(i + 1).forEach(([b, y]) => {
      const p = R(x),
        q = R(y),
        w = Math.min(p.right, q.right) - Math.max(p.left, q.left),
        h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (w > 3 && h > 3) o.push(`${a} leží přes ${b} o ${Math.round(w)}×${Math.round(h)}`);
    })
  );
  const K = [...document.querySelectorAll('.fo .fc, .mt2 .roz button')];
  for (const k of K) {
    const s = k.closest('.fo,.mt2');
    s.scrollTop = k.offsetTop + k.offsetHeight / 2 - s.clientHeight / 2;
    const r = R(k),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2,
      e = document.elementFromPoint(x, y);
    if (!k.contains(e))
      o.push(`${k.dataset.a}: pod středem je ${e?.closest('[data-a]')?.dataset.a || e?.className || 'nic'} [${Math.round(x)}, ${Math.round(y)}]`);
  }
  document.querySelectorAll('.fo,.mt2').forEach(s => (s.scrollTop = 0));
  return {
    o,
    n: document.querySelectorAll('.fo .fc').length,
    rol: !!document.querySelector('.fo.rol'),
    ven: lista.filter(l => l.left < -1 || l.right > innerWidth + 1).length
  };
}
const projdi = async ([w, h, pismo]) => {
  const jm = `${w}×${h}${pismo > 1 ? ' větší písmo' : ''}`,
    over = (ok, t) => ok || (vad++, console.log(`VADA ${jm}: ${t}`)),
    dotyk = w < 1000,
    p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
      w,
      h,
      dpr: 1,
      touch: dotyk,
      limit: 110000,
      jenTohle: true
    }),
    J = js => p.eval(`(() => { ${js} })()`),
    M = async () => JSON.parse(await p.eval(`JSON.stringify((${zmer})())`));
  try {
    await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
    await J(
      `se.S.goals.uvod = 1; window.bezOken = 1; se.G.rizika = () => {}; se.ui.situace = async () => {}; se.G.alarm = () => {}; window.bohaty(0.62); se.S.b = 0; se.S.body = 0; se.ui.close(); se.ui.menu(); document.querySelector('#wn [data-u="${pismo}"]').click(); se.ui.close();`
    );
    await J('if (se.G.floor) se.G.exit();');
    await p.until('!se.G.floor && !se.G.lock', 15000);
    await p.wait(300);
    // pět soupeřů na volných místech okolo, celá parta a v batohu všechno, co se dá v boji použít
    const n = await J(`
      const G = se.G, S = se.S, m = G.me;
      se.ui.close();
      while (S.parta.length && S.parta.length < 4) S.parta.push({ ...structuredClone(S.parta[0]), id: 'zk' + S.parta.length });
      // místo na ulici, odkud je vidět na pět volných dlaždic
      let M = [], L = G.lvl, naj = null;
      for (const e of G.city.entries) {
        G.naUlici(e.out, 0);
        L = G.lvl;
        M = [];
        for (let d = 2; d < 8 && M.length < 6; d++) for (let a = -d; a <= d && M.length < 6; a++) for (const b of [-d, d]) {
          const x = m.x + a, z = m.z + b;
          if (M.length < 6 && L.in(x, z) && L.free(x, z) && !G.occu(x, z) && L.los([m.x, m.z], [x, z]) && !M.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - z) < 2)) M.push([x, z]);
        }
        if (!naj || M.length > naj[1].length) naj = [e.out, M];
        if (M.length >= 6) break;
      }
      G.naUlici(naj[0], 0);
      M = naj[1];
      G.look2();
      const U = M.map((q, i) => G.foe(i % 2 ? 'lupic' : 'rvac', 'zkb' + i + ':0', q, G.units, L.y, 'bloudi'));
      for (const u of U) { u.vis = u.angry = true; u.hp = u.max = 400; }
      for (const i of ['obvaz', 'lekarnicka', 'granat', 'vodka', 'zelenka', 'adrenalin']) if (!S.inv.some(s => s.i === i)) S.inv.push({ i, n: 2, q: 0 });
      G.fight(true, U[0]);
      return G.F ? G.F.foes.length : 0;
    `);
    over(n >= 5, `v boji je jen ${n} soupeřů`);
    await p.until('se.G.F && se.G.F.my && !se.G.F.busy', 30000);
    await p.wait(300);
    await J(`for (const q of ['#ts', '#bn']) { const e = document.querySelector(q); if (e) e.innerHTML = ''; }`);
    const vic = async co => {
      const q = await M();
      for (const t of q.o) over(false, `${co}: ${t}`);
      over(!q.ven, `${co}: lišta přečuhuje do strany`);
      return q;
    };
    const q = await vic('začátek');
    if (kam) await p.shot(path.join(kam, `boj-${w}x${h}-${pismo}.png`), { scale: 1 });
    await J(`document.querySelector('.cbb [data-a="vic"]')?.click();`);
    await p.wait(120);
    await vic('rozbalené věci');
    await J(`document.querySelector('.cbb [data-a="vic"]')?.click();`);
    await p.wait(120);
    if (dotyk) {
      // tažení prstem po kartách jen posouvá, ťuknutí na poslední kartu míří na posledního soupeře
      const s0 = JSON.parse(
        await J(
          `const r = document.querySelector('.fo').getBoundingClientRect(); window.utok = []; se.G.F.attack = async u => void utok.push(se.G.F.foes.indexOf(u)); window.leky = se.S.inv.filter(s => s.i === 'lekarnicka' || s.i === 'obvaz').reduce((a, s) => a + s.n, 0); return JSON.stringify([r.left + r.width / 2, r.top, r.bottom]);`
        )
      );
      const [x, t, b] = s0;
      await p.cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: b - 24 }] });
      for (let i = 1; i <= 12; i++)
        await p.cmd('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: b - 24 - ((b - t - 40) * i) / 12 }] });
      await p.cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.wait(700);
      const po = JSON.parse(await J(`return JSON.stringify([document.querySelector('.fo').scrollTop, utok])`));
      over(!q.rol || po[0] > 10, `seznam se tažením neposunul (${po[0]})`);
      over(!po[1].length, `tažení vystřelilo: ${po[1]}`);
      const c = JSON.parse(
        await J(
          `const f = document.querySelector('.fo'); f.scrollTop = 1e4; const r = f.lastElementChild.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2, f.children.length - 1])`
        )
      );
      await p.tap(c[0], c[1]);
      await p.wait(250);
      const u = JSON.parse(
        await J(`return JSON.stringify([utok, leky - se.S.inv.filter(s => s.i === 'lekarnicka' || s.i === 'obvaz').reduce((a, s) => a + s.n, 0)])`)
      );
      over(u[0].join() === String(c[2]), `ťuknutí na poslední kartu zaútočilo na ${u[0].join() || 'nikoho'}`);
      over(!u[1], 'ťuknutí na kartu spotřebovalo lék');
      // posunutý seznam zůstane, kde byl, i když se lišta překreslí
      const d = JSON.parse(
        await J(
          `const f = () => document.querySelector('.fo'), a = f().scrollTop; se.ui.cb._v = ''; se.ui.cb.innerHTML += ''; f().scrollTop = a; se.ui.combat(true); return JSON.stringify([a, f().scrollTop])`
        )
      );
      over(Math.abs(d[0] - d[1]) < 3, `překreslení vrátilo seznam z ${d[0]} na ${d[1]}`);
      // otočený telefon
      await p.cmd('Emulation.setDeviceMetricsOverride', { width: h, height: w, deviceScaleFactor: 1, mobile: true });
      await p.wait(600);
      await vic('po otočení');
    }
  } catch (e) {
    vad++;
    console.log(`VADA ${jm}: běh ${String(e).slice(0, 200)}`);
  }
  await p.close();
};
// nejvýš tři prohlížeče najednou
const D = [...DISPLEJE];
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let d = D.shift(); d; d = D.shift()) await projdi(d);
  })
);
console.log(vad ? `${vad} vad v kartách boje` : `v pořádku: karty v boji na ${DISPLEJE.length} obrazovkách, 0 vad`);
process.exit(vad ? 1 : 0);
