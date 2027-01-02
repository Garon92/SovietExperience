// Dvě kontroly otevřeného okna, které běží ve stránce. Berou si je zkoušky oken na počítači i na telefonu.
/**
 * Tlačítka, na která se nedá opravdu kliknout: každé se doveze do výřezu a pak se zkouší, co leží pod prstem v jeho středu.
 * Seznam nulové výšky, přilepená hlavička přes celý výřez i sousední panel přes tlačítko vypadají jinak v pořádku.
 */
export function neklikne() {
  const o = [],
    // přes mapu smí ležet rádio nebo obchod přes celou obrazovku, pod ně se nekliká
    pres = [...document.querySelectorAll('#wn :is(.nas, .nadm)')].filter(e => e.getBoundingClientRect().height > innerHeight * 0.9).pop(),
    V = [...document.querySelectorAll('#wn *')].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, e.scrollTop, e.scrollLeft]);
  for (const e of document.querySelectorAll('#wn :is(button,input,select,.it[data-k])')) {
    const c = getComputedStyle(e),
      b = e.getBoundingClientRect();
    if (pres && !pres.contains(e)) continue;
    if (e.disabled || b.width < 3 || b.height < 3 || c.visibility === 'hidden' || c.pointerEvents === 'none' || e.closest('.mv, svg')) continue;
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = e.getBoundingClientRect(),
      // uprostřed věci může ležet její vlastní malé tlačítko
      B = [0.5, 0.25, 0.75].map(k => document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2));
    if (B.some(h => h && (e.contains(h) || h.closest('button,label')?.contains(e)))) continue;
    o.push(
      `${(e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 26)} (přes ${String(B[0]?.className?.baseVal ?? B[0]?.className ?? 'nic').slice(0, 20) || B[0]?.tagName})`
    );
  }
  for (const e of document.querySelectorAll('#wn *')) if (e.scrollTop || e.scrollLeft) e.scrollTop = e.scrollLeft = 0;
  for (const [e, t, l] of V) ((e.scrollTop = t), (e.scrollLeft = l));
  return o;
}
/** Text stlačený do sloupce tak úzkého, že se čte po písmenkách shora dolů. */
export function poPismenkach() {
  const o = [],
    T = document.createTreeWalker(document.querySelector('#wn'), NodeFilter.SHOW_TEXT);
  for (let n = T.nextNode(); n; n = T.nextNode()) {
    const t = n.data.trim();
    if (t.length < 6 || n.parentElement.closest('svg, canvas')) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const radku = new Set([...r.getClientRects()].map(q => Math.round(q.top))).size;
    if (radku > 2 && t.length / radku < 4) o.push(`${t.slice(0, 24)} na ${radku} řádků`);
  }
  return o;
}
/** Texty, které leží přes sebe: hodnota přes název vedle, jméno přes cenu. Co je přilepené nebo plave, to přes jiné být smí. */
export function presSebe() {
  const L = [],
    o = new Set(),
    plave = new Map(),
    plove = e => {
      if (!e || e.id === 'wn') return false;
      if (!plave.has(e)) plave.set(e, /absolute|fixed|sticky/.test(getComputedStyle(e).position) || plove(e.parentElement));
      return plave.get(e);
    };
  const T = document.createTreeWalker(document.querySelector('#wn'), NodeFilter.SHOW_TEXT);
  for (let n = T.nextNode(); n; n = T.nextNode()) {
    const e = n.parentElement;
    if (!n.data.trim() || e.closest('.mv, svg, canvas') || getComputedStyle(e).visibility === 'hidden' || plove(e)) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    for (const q of r.getClientRects()) {
      let [x0, y0, x1, y1] = [q.left, q.top, q.right, q.bottom];
      // vidět je jen to, co neuřízne některý předek
      for (let a = e; a && a.id !== 'wn'; a = a.parentElement) {
        const c = getComputedStyle(a);
        if (c.overflowX === 'visible' && c.overflowY === 'visible') continue;
        const b = a.getBoundingClientRect();
        ((x0 = Math.max(x0, b.left)), (x1 = Math.min(x1, b.right)), (y0 = Math.max(y0, b.top)), (y1 = Math.min(y1, b.bottom)));
      }
      if (x1 - x0 > 3 && y1 - y0 > 5) L.push([x0, y0, x1, y1, n]);
    }
  }
  L.sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length && L[j][1] < L[i][3]; j++) {
      const a = L[i],
        b = L[j];
      if (a[4] === b[4]) continue;
      const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
        y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      // řádky těsně nad sebou se o kousek kryjí vždycky, písmena ne
      if (x > 2.5 && y > Math.min(a[3] - a[1], b[3] - b[1]) * 0.45)
        o.add(`„${a[4].data.trim().slice(0, 20)}“ a „${b[4].data.trim().slice(0, 20)}“ o ${Math.round(x)}`);
    }
  return [...o];
}
/** Stálé lišty kolem obrazu: každé tlačítko a ukazatel musí být na obrazovce celý. Značky ve světě smí ven, ty se hýbou s kamerou. */
export function listy() {
  return [...document.querySelectorAll('#ui :is(.nb, .ib, .sl, .clk, .bars, .mini, .gl)')]
    .filter(e => !e.closest('#wn, .mk') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
    .map(e => [e, e.getBoundingClientRect()])
    .filter(([, r]) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
    .map(([e, r]) => `${(e.textContent || e.className).trim().slice(0, 20)} ${[r.left, r.right, r.top, r.bottom].map(Math.round).join(' ')}`);
}
