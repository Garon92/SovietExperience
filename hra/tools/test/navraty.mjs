// Funkce, která umí jen říct „ne": všechny její návraty jsou false a na konci nevrací nic, takže `if (!(await f()))` neprojde nikdy.
// Přesně takhle se zasekly jiné začátky. Hlídá i čekání, které někdo zapomněl (podmínka na samotném slibu je vždycky pravda).
//   node tools/test/navraty.mjs
import ts from 'typescript';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  c = ts.parseJsonConfigFileContent(ts.readConfigFile(path.join(K, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, K),
  P = ts.createProgram(
    c.fileNames.filter(f => /\/src\//.test(f) && !/\.gen\.ts$/.test(f)),
    { ...c.options, incremental: false, tsBuildInfoFile: undefined, noEmit: true }
  ),
  T = P.getTypeChecker();
let vad = 0,
  fci = 0,
  podm = 0;
const kde = n => {
  const s = n.getSourceFile(),
    p = s.getLineAndCharacterOfPosition(n.getStart());
  return `${path.relative(K, s.fileName)}:${p.line + 1}`;
};
const zle = (n, t) => (vad++, console.log('CHYBA', kde(n), t));
const jenNe = new Map(),
  metody = new Map();
/** návraty jen z téhle funkce, ne z funkcí uvnitř */
const navraty = f => {
  const N = [];
  const jdi = n => {
    if (ts.isReturnStatement(n)) N.push(n);
    if (n !== f && ts.isFunctionLike(n)) return;
    ts.forEachChild(n, jdi);
  };
  if (f.body && ts.isBlock(f.body)) ts.forEachChild(f.body, jdi);
  return N;
};
const jeNe = e => !!e && (e.kind === ts.SyntaxKind.FalseKeyword || (ts.isNumericLiteral(e) && e.text === '0') || (ts.isStringLiteral(e) && !e.text));
const zdroje = P.getSourceFiles().filter(s => !s.isDeclarationFile && s.fileName.startsWith(path.join(K, 'src')));
const projdi = (s, f) => {
  const jdi = n => (f(n), ts.forEachChild(n, jdi));
  jdi(s);
};
for (const s of zdroje)
  projdi(s, n => {
    if (!ts.isFunctionLike(n) || !n.body) return;
    fci++;
    if (ts.isMethodDeclaration(n) && ts.isClassLike(n.parent)) metody.set(n.name.getText(), (metody.get(n.name.getText()) || 0) + 1);
    const N = navraty(n);
    if (N.length && N.some(r => r.expression) && N.every(r => !r.expression || jeNe(r.expression))) jenNe.set(n, 1);
  });
/** co se v podmínce opravdu zkouší, bez závorek a záporu */
const jadro = e => {
  while (ts.isParenthesizedExpression(e) || (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.ExclamationToken))
    e = ts.isParenthesizedExpression(e) ? e.expression : e.operand;
  return e;
};
const zkus = e => {
  e = jadro(e);
  if (ts.isBinaryExpression(e) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken].includes(e.operatorToken.kind))
    return (zkus(e.left), zkus(e.right));
  const ceka = ts.isAwaitExpression(e),
    v = ceka ? jadro(e.expression) : e;
  if (!ts.isCallExpression(v)) return;
  podm++;
  const d = T.getResolvedSignature(v)?.declaration;
  // prázdná metoda, kterou doplní až potomek, je v pořádku
  if (d && jenNe.has(d) && !(ts.isMethodDeclaration(d) && metody.get(d.name.getText()) > 1))
    zle(e, `podmínka volá ${v.expression.getText()}, a ta umí vrátit jen „ne" (${kde(d)})`);
  if (!ceka && T.getTypeAtLocation(v).symbol?.name === 'Promise') zle(e, `podmínka zkouší slib místo výsledku: ${v.expression.getText()}`);
};
for (const s of zdroje)
  projdi(s, n => {
    if (ts.isIfStatement(n) || ts.isWhileStatement(n)) zkus(n.expression);
    else if (ts.isConditionalExpression(n)) zkus(n.condition);
  });
if (fci < 3000 || podm < 1000) zle(zdroje[0], `zkouška skoro nic nenašla: ${fci} funkcí, ${podm} podmínek`);
console.log(vad ? `${vad} vad` : `v pořádku: ${fci} funkcí, ${podm} podmínek`);
process.exit(vad ? 1 : 0);
