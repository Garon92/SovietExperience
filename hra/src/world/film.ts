// Film ze startu: odpočet a zážeh na rampě ve městě, pak oběžná dráha. Klepnutím se dá přeskočit na další záběr.
import * as THREE from 'three';
import type { Hra } from '../game/base';
import { S, obdobi } from '../core/state';
import { jeVidet } from '../game/svet';
import { rng, hash, clamp } from '../core/rng';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { Castice } from '../render/castice';
import { raketa } from './dominanty';
import { Orbita } from './orbita';
import { ukazRaketu } from '../game/raketa';
import { DRUZICE } from '../data/raketa';
import type { DruzId } from '../data/raketa';
import { CITIES } from '../data/cities';
import { obecM } from '../data/mista';
import { audio } from '../audio/audio';
import { SPD } from '../game/units';
export const FILMCSS = `
#ui{transition:opacity .5s}.kino #ui{opacity:0;pointer-events:none}.film{position:fixed;inset:0;z-index:70;cursor:pointer;overflow:hidden;color:#f4ead0;font-family:'Russo One'}.film:before,.film:after{content:'';position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .7s}.film:before{top:0;transform:translateY(-100%)}.film:after{bottom:0;transform:translateY(100%)}.film.jo:before,.film.jo:after{transform:none}
.film .od{position:absolute;left:0;right:0;top:12vh;text-align:center;text-shadow:0 3px 22px #000a}.film .od b{display:block;font-size:min(17vh,150px);line-height:1;font-weight:400}.film .od span{font-size:min(4vh,32px);letter-spacing:.42em;margin-left:.42em;color:#ffb84a}.film .od.ted{animation:fod .9s ease-out forwards}@keyframes fod{0%{opacity:0;transform:scale(1.35)}22%{opacity:1;transform:none}80%{opacity:1}100%{opacity:.0}}
.film .tx{position:absolute;left:6vw;bottom:14vh;display:flex;flex-direction:column;gap:10px;align-items:flex-start;text-shadow:0 2px 14px #000c}.film .tx>*{opacity:0;transform:translateY(14px);transition:opacity .9s,transform .9s}.film .tx>.jo{opacity:1;transform:none}.film .tx small{font:20px 'PT Mono';color:#ffce7a;letter-spacing:.06em}.film .tx h2{font-size:min(8vh,64px);line-height:1;font-weight:400}.film .tx p{margin:0;font:26px 'PT Sans Narrow';font-weight:700;color:#e9e4d2}.film .tx p b{color:#ffcf6e;font-weight:700}
.film .dl{position:absolute;right:26px;bottom:calc(9vh + 14px);font:15px 'PT Mono';color:#ffffff80}
`;
const OHEN = `varying vec2 q; uniform float t,k; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float y=1.-q.y, x=abs(q.x-.5)*2.; float w=mix(.46,.86,pow(y,.6))*(.86+.28*n(vec2(t*8.,y*7.-t*14.))); float f=n(vec2(q.x*7.,y*5.-t*15.))*.6+n(vec2(q.x*15.,y*12.-t*27.))*.4;
  float a=smoothstep(w,w*.2,x)*smoothstep(1.,.12,y+f*.42)*smoothstep(0.,.025,y); vec3 c=mix(vec3(4.4,3.5,2.2),vec3(3.2,.95,.16),smoothstep(0.,.62,y+x*.42)); gl_FragColor=vec4(c*a*k,1.); }`;
const SLOVA = ['ПЯТЬ', 'ЧЕТЫРЕ', 'ТРИ', 'ДВА', 'ОДИН'];
export async function filmStartu(G: Hra, id: DruzId, n: number, zisk: string[]) {
  // roboti hrají bez obrazu, film by je jen zdržel
  if (SPD.sim) return ukazRaketu(G);
  const e = G.e,
    p = G.city.props.find(p => (p.k as string) === 'rampa' && !p.off),
    d = DRUZICE.find(x => x.id === id)!,
    el = document.createElement('div');
  el.className = 'film';
  el.innerHTML = `<div class="od"></div><div class="tx"><small>START ${n} · НА ОРБИТЕ</small><h2>${d.cs}</h2></div><div class="dl">klik: dál</div>`;
  document.body.append(el);
  document.body.classList.add('kino');
  const zamek = G.lock,
    // každé klepnutí ukončí záběr, který zrovna běží
    kl = { f: () => {}, n: 0 };
  let zaber = 0;
  const cekej = (ms: number, z: number) =>
      new Promise<void>(r => {
        if (kl.n > z) return r();
        const t = setTimeout(r, ms);
        kl.f = () => {
          clearTimeout(t);
          r();
        };
      }),
    klik = (ev: Event) => {
      if ((ev as KeyboardEvent).type === 'keydown' && !['Escape', ' ', 'Enter'].includes((ev as KeyboardEvent).key)) return;
      ev.stopPropagation();
      ev.preventDefault();
      kl.n = zaber + 1;
      kl.f();
    };
  el.addEventListener('pointerdown', klik);
  addEventListener('keydown', klik, true);
  G.lock = true;
  G.me.path = [];
  requestAnimationFrame(() => el.classList.add('jo'));
  const O = (() => {
    const kde = obecM(S.city);
    return new Orbita({ sviti: jeVidet, osady: Object.keys(S.moc.osady), ved: S.moc.ved, kde, zima: obdobi() === 0, druz: id });
  })();
  let jede = true;
  try {
    if (p) await rampaZaber(p, () => (zaber = 0));
    // ——— oběžná dráha ———
    zaber = 1;
    kl.n = Math.min(kl.n, 1);
    e.fade.value = 1;
    e.film = O;
    const od = el.querySelector('.od') as HTMLElement,
      tx = el.querySelector('.tx') as HTMLElement;
    od.textContent = '';
    od.className = 'od';
    audio.slavnost('petiletka');
    plynule(1, 0, 1600);
    const N = CITIES.length,
      R = [`Svítí ti <b>${O.svitiMest}</b> z ${N} měst`, ...zisk];
    for (const h of R) tx.insertAdjacentHTML('beforeend', `<p>${h}</p>`);
    for (let i = 0; i < 4; i++) setTimeout(() => jede && audio.sfx('pipnuti', { vol: 0.5, rate: 0.82 }), 1500 + i * 620);
    const X = [...tx.children];
    await cekej(1300, 1);
    X[0].classList.add('jo');
    X[1].classList.add('jo');
    await cekej(3000, 1);
    X[2].classList.add('jo');
    for (const x of X.slice(3)) {
      await cekej(1500, 1);
      x.classList.add('jo');
    }
    X.forEach(x => x.classList.add('jo'));
    await cekej(O.delka * 1000 - 5800 - 1500 * zisk.length, 1);
    await plynule(0, 1, kl.n > 1 ? 350 : 1400);
  } finally {
    jede = false;
    e.film = null;
    O.dispose();
    G.scena = null;
    G.lock = zamek;
    ukazRaketu(G);
    removeEventListener('keydown', klik, true);
    document.body.classList.remove('kino');
    el.remove();
    plynule(1, 0, 900);
    G.outLamps();
  }
  /** Plynulé zatmění nebo roztmění celého obrazu. */
  function plynule(a: number, b: number, ms: number) {
    return new Promise<void>(r => {
      const t0 = performance.now(),
        f = () => {
          const k = clamp((performance.now() - t0) / ms);
          e.fade.value = a + (b - a) * k;
          k < 1 ? requestAnimationFrame(f) : r();
        };
      f();
    });
  }
  async function rampaZaber(p: { x: number; z: number; seed: number }, _z: () => void) {
    const x = p.x + 1.75,
      z = p.z - 1.75,
      s = rng((((p.seed ^ hash('rampa')) >>> 0) + 1) >>> 0).f(0, 40),
      g = new GB(p.seed),
      kour = new Castice(e, 1500, true),
      od = el.querySelector('.od') as HTMLElement;
    raketa(g, s, true);
    const mat = wmat({ grunge: 1 }),
      R = new THREE.Group(),
      telo = new THREE.Mesh(g.build(), mat),
      U = { t: { value: 0 }, k: { value: 0 } },
      oh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: U,
          vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
          fragmentShader: OHEN
        })
      );
    telo.castShadow = true;
    oh.position.y = 1.9;
    oh.rotation.y = Math.PI / 4;
    oh.renderOrder = 44;
    R.add(telo, oh);
    R.position.set(x, 0, z);
    const L: any = { x, y: 1.2, z, color: 0xffa648, int: 0, dist: 58, flicker: 0.22, prio: 200 },
      blizko = Math.min(e.h / 34, e.w / 30),
      daleko = Math.min(e.h / 62, e.w / 52);
    G.scena = { x: p.x, z: p.z, ppm: blizko, y: 9 };
    ukazRaketu(G, 10);
    G.view.reveal(p.x, p.z, 90);
    let T = -1,
      last = performance.now(),
      bezi = true;
    const tik = () => {
      if (!bezi) return;
      requestAnimationFrame(tik);
      const now = performance.now(),
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      U.t.value += dt;
      kour.tick(dt);
      if (!e.lamps.includes(L)) e.lamps.push(L);
      if (T < 0) {
        // před startem z ní jde jen pára
        if (Math.random() < dt * 9) kour.dej('para', x + 1.1, 5 + Math.random() * 9, z + 0.6, { v: [0.6, -0.5, 0.4], s: 1.5, d: 2.2, rv: 0.3 });
        return;
      }
      T += dt;
      const let_ = Math.max(0, T - 1.7),
        y = 0.9 * let_ ** 2 + 0.34 * let_ ** 3,
        sila = clamp(T / 0.9);
      R.position.y = y;
      U.k.value = sila * (0.86 + Math.random() * 0.2);
      const dl = 5 + 8 * clamp(let_ / 1.6);
      oh.scale.set(4.1 + 1.4 * clamp(let_ / 2), dl, 1);
      L.y = Math.max(1, y + 0.4);
      L.int = 150 * sila * clamp(1 - (y - 45) / 60);
      e.shake = Math.max(e.shake, 0.55 * sila * clamp(1 - y / 70) + 0.05);
      // kouř se nejdřív valí po zemi do stran, pak zůstává sloup
      if (y < 26) {
        const k = Math.round(dt * 210 * sila * clamp(1.2 - y / 26));
        for (let i = 0; i < k; i++) {
          const a = Math.random() * 6.283,
            v = 7 + Math.random() * 9;
          kour.dej(Math.random() < 0.7 ? 'para' : 'dym', x + Math.cos(a) * 1.8, 1, z + Math.sin(a) * 1.8, {
            v: [Math.cos(a) * v, 0.6, Math.sin(a) * v],
            rv: 0.8,
            s: 3.4 + Math.random() * 2.4,
            d: 4.6
          });
        }
      }
      if (y > 1 && y < 90)
        for (let i = 0; i < Math.round(dt * 90); i++)
          kour.dej(Math.random() < 0.6 ? 'para' : 'dym', x, y - dl * 0.55 - Math.random() * 2, z, {
            roz: 0.7,
            v: [0, -3, 0],
            rv: 0.8,
            s: 2.6 + Math.random() * 1.6,
            d: 4.4
          });
      if (Math.random() < dt * 40 && y < 30) kour.dej('jiskra', x, Math.max(1, y - 2), z, { roz: 1.4, v: [0, 2, 0], rv: 9, s: 2.4, d: 1.1, n: 3 });
      if (G.scena) {
        G.scena.y = 9 + Math.min(17, y * 0.42);
        G.scena.ppm = blizko + (daleko - blizko) * clamp(y / 34);
      }
    };
    requestAnimationFrame(tik);
    try {
      audio.sfx('start', { vol: 0.001 });
      await cekej(1500, 0);
      for (let i = 0; i < 5; i++) {
        if (kl.n > 0) break;
        od.classList.remove('ted');
        void od.offsetWidth;
        od.innerHTML = `<b>${5 - i}</b><span>${SLOVA[i]}</span>`;
        od.classList.add('ted');
        audio.sfx('pipnuti', { vol: 0.9, rate: i === 4 ? 1.12 : 1 });
        if (i === 3) audio.sfx('steam', { vol: 0.8 });
        await cekej(900, 0);
      }
      if (kl.n > 0) return;
      od.classList.remove('ted');
      void od.offsetWidth;
      od.innerHTML = `<b style="color:#ffb84a">ПУСК</b>`;
      od.classList.add('ted');
      ukazRaketu(G, 0);
      e.scene.add(R);
      e.flash = 0.8;
      T = 0;
      audio.sfx('start');
      await cekej(7400, 0);
    } finally {
      // přeskočený odpočet končí stejně: raketa je pryč
      ukazRaketu(G, 0);
      await plynule(0, 1, kl.n > 0 ? 260 : 900);
      bezi = false;
      e.lamps = e.lamps.filter(l => l !== L);
      R.removeFromParent();
      telo.geometry.dispose();
      oh.geometry.dispose();
      (oh.material as THREE.Material).dispose();
      mat.dispose();
      kour.dispose();
    }
  }
}
