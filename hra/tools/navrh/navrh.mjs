// Vyfotí návrhy obrazovek: node tools/navrh/navrh.mjs <co> [šířka] [výška] [hustota]  → .tmp/navrh_<co>.jpg (vývojový server musí běžet)
import { open } from '../drive.mjs';
const [, , co, w = 1600, h = 1000, dpr = 1] = process.argv,
  D = new URL('../../.tmp/', import.meta.url).pathname,
  p = await open(`http://localhost:${process.env.PORT || 5183}/tools/navrh/navrh.html?co=` + co, { w: +w, h: +h, dpr: +dpr, limit: 60000 });
try {
  await p.until('window.hotovo', 40000);
  await p.shot(D + 'navrh_' + co + '.jpg');
  const l = p.logs.filter(x => /SPADL|error|CHYBA/i.test(x));
  console.log(co, l.length ? l.slice(0, 3).join('\n').slice(0, 1200) : 'ok');
} catch (e) {
  console.log(co, String(e).slice(0, 300), p.logs.slice(0, 5).join('\n').slice(0, 900));
} finally {
  await p.close();
}
