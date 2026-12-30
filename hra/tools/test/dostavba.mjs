// Dům dostavěný, zatímco hráč stojí venku: jakmile se zastaví, stojí tam i s vchodem. A co k hotovému domu na ulici
// přidá, to tam po načtení zůstane.
//   node tools/build.mjs --robot && node tools/test/dostavba.mjs
import { open } from '../drive.mjs';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  F = path.join(K, `.tmp/dostavba-${process.pid}.html`);
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const HRA = fs.readFileSync(path.join(K, '.tmp/robot.html'), 'utf8'),
  STAVI = [...HRA.matchAll(/function (zacniStavbu\d*)\([^)]*\) \{([\s\S]{0,120})/g)].find(q => q[2].includes('stavetNejde'))[1];
fs.writeFileSync(
  F,
  HRA
    // „zacniStavbu“ jsou ve hře dvě a sestavení jim jména přečísluje: bere se ta, která chce parcelu
    .replace('window.se = {', () => `window.zk={DRUHS,pozemky,zacniStavbu:${STAVI},kusy,dvereU,dayN};window.se = {`)
);
const p = await open(`file://${F}?auto=hornik&seed=4242&kraj=sever&q=0`, { w: 1280, h: 760, dpr: 1, limit: 300000, jenTohle: true });
try {
  await p.until('!!(window.zk && window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await p.eval(
    'window.bezOken=1;delete se.S.uvod;se.S.goals.uvod=1;window.bohaty(0.5);se.ui.cur&&se.ui.close(true);se.G.ui.situace=()=>Promise.resolve();se.G.ui.level=()=>{};1'
  );
  await p.wait(500);
  const venku = '(()=>{const{G,ui}=se;ui.cur&&ui.close(true);G.mode="volno";G.lock=false;G.naUlici(zk.dvereU(G.c,G.city),0);return !G.floor})()';
  ok('hráč stojí venku', await p.eval(venku));
  // chalupa na první volné parcele, dvě minuty před tím, než je hotová
  const zal = await p.eval(`(()=>{const{G,S}=se,d=zk.DRUHS.chalupa;S.store.push(...d.cena.map(([i,n])=>zk.kusy(i,n)));
    const q=zk.pozemky(G,d)[0],ok=q&&zk.zacniStavbu(G,d,q),P=G.c.pristav?.at(-1);if(P)S.t=(P.do-1)*1440-2;return {ok:!!ok,q}})()`);
  ok('stavba začala', zal.ok, zal);
  await p.eval(venku);
  const vchod = 'se.G.city.entries.filter(e=>e.b===se.G.c.pristav.at(-1).b).length';
  await p.eval('window.kdeByl=[se.G.me.x,se.G.me.z];se.G.pass(4);1');
  await p.until(`${vchod}>0`, 20000).catch(() => {});
  const st = await p.eval(
    `(()=>{const{G}=se,P=G.c.pristav.at(-1);return {hotovo:!!P.ok,vchod:${vchod},venku:!G.floor,kde:[G.me.x,G.me.z],byl:kdeByl,okno:se.ui.cur}})()`
  );
  ok('dům je hotový a má vchod', st.hotovo && st.vchod > 0, st);
  ok('hráč zůstal, kde stál', st.venku && String(st.kde) === String(st.byl), st);
  // lucerna před hotovým domem
  await p.eval(
    `(()=>{const{G}=se,q=G.c.pristav.at(-1),z=${JSON.stringify(zal.q)};(G.c.ulice||=[]).push(['lucerna',z.x+0.5,z.z+z.h+1.5,0]);G.load();return 1})()`
  );
  await p.wait(400);
  ok('lucerna u hotového domu zůstala', await p.eval("se.G.c.ulice.some(u=>u[0]==='lucerna')"));
  const v = p.logs.filter(x => /CHYBA|Uncaught|TypeError/.test(x));
  ok('bez chyb v konzoli', !v.length, v.slice(0, 3));
} catch (e) {
  ok('doběhlo', false, String(e).slice(0, 300));
} finally {
  await p.close();
  fs.rmSync(F, { force: true });
}
console.log(zle ? `${zle} vad` : 'dostavba v pořádku');
process.exit(zle ? 1 : 0);
