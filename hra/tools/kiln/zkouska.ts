import * as THREE from 'three';
import { GB } from '../../src/render/geo';
import { wmat } from '../../src/render/materials';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(700, 460);
document.body.append(r.domElement);
r.shadowMap.enabled = true;
const s = new THREE.Scene();
s.background = new THREE.Color(0x14181b);
const c = new THREE.OrthographicCamera(-7, 7, 4.6, -4.6, 0.1, 200);
c.position.set(40, 34, 40);
c.lookAt(0, 1.5, 0);
const L = new THREE.DirectionalLight(0xffd9ae, 3);
L.position.set(-14, 20, 8);
L.castShadow = true;
s.add(L, new THREE.HemisphereLight(0x8fa6b8, 0x3a3128, 1.3));
const g = new GB(3);
g.box(14, 0.1, 14, '#5a5344')
  .at(-3, 0.1, 0, g => {
    g.box(3, 2.6, 3, '#8d8a7c');
    g.t(0, 1, 1.51).box(1.2, 1.1, 0.05, '#ffb35a', { e: 1 });
  })
  .at(1.4, 0.1, 0, g => g.cyl(0.5, 0.6, 1.2, '#7a3a22', { seg: 14 }))
  .at(3.4, 0.9, 0, g => g.sph(0.8, '#5b6b4a', { seg: 16 }))
  .at(2, 0.1, 3, g =>
    g.tube(
      [
        [0, 0, 0],
        [0, 2, 0],
        [1, 2.6, 0]
      ],
      0.06,
      '#333'
    )
  );
const m = new THREE.Mesh(g.build(), wmat({ snow: 1 }));
m.castShadow = m.receiveShadow = true;
s.add(m);
r.render(s, c);
(window as any).info = [
  r.info.render,
  r.getContext().getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL)
];
