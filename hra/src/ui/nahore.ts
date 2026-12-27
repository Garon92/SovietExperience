// Horní okraj obrazovky: lišty a odznaky se skládají pod sebe, ať jedna nezakryje druhou.
const LISTY = ['#vjz', '#mdl', '#podp', '#vanp', '#mul', '#dum'],
  MEZERA = 6;
type Kus = { l: number; r: number; t: number; b: number };
/** Volá se po překreslení. Lišta, která by něco zakryla, sjede pod to. */
export function srovnejNahore(root: HTMLElement) {
  const L: Kus[] = [];
  const uc = root.querySelector('#uc')?.getBoundingClientRect();
  if (uc?.height) L.push({ l: uc.left, r: uc.right, t: uc.top, b: uc.bottom });
  for (const id of LISTY) {
    const e = document.querySelector(id) as HTMLElement | null;
    if (!e) continue;
    const m = parseFloat(e.style.marginTop) || 0,
      q = e.getBoundingClientRect(),
      t0 = q.top - m;
    let t = t0;
    // na telefonu bývá lišta dole, té se to netýká
    if (q.height && t0 < innerHeight / 3) {
      for (const k of L.sort((a, b) => a.t - b.t))
        if (k.l < q.right + MEZERA && k.r > q.left - MEZERA && k.t < t + q.height + MEZERA && k.b + MEZERA > t) t = k.b + MEZERA;
      L.push({ l: q.left, r: q.right, t, b: t + q.height });
    }
    if (Math.abs(t - t0 - m) > 0.5) e.style.marginTop = t > t0 ? Math.round(t - t0) + 'px' : '';
  }
}
