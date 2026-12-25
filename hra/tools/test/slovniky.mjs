// Hledá v kódu sáhnutí do slovníku pro něco, co v něm není: hlášku, ikonu, věc nebo schopnost.
// Typ Record<string, …> takový překlep nepozná a hra by na něm spadla, nebo ukázala lupu místo ikony.
import { build } from 'esbuild';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
const K = path.join(import.meta.dirname, '../..');

const b = await build({
    stdin: {
      contents: `export { IC } from './src/ui/icons.gen';
export { ITEMS } from './src/data/items';
export { SCHOP } from './src/data/postava';`,
      resolveDir: K,
      loader: 'ts'
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'error',
    loader: { '.woff2': 'empty', '.webp': 'empty' }
  }),
  ven = path.join(tmpdir(), `se-slovniky-${process.pid}.mjs`);
writeFileSync(ven, b.outputFiles[0].text);
let D;
try {
  D = await import(pathToFileURL(ven).href);
} finally {
  rmSync(ven, { force: true });
}
const IKONY = new Set(Object.keys(D.IC)),
  VECI = new Set(Object.keys(D.ITEMS)),
  UMI = new Set(D.SCHOP.map(s => s.id));

const cfg = ts.getParsedCommandLineOfConfigFile(path.join(K, 'tsconfig.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic() {} }),
  prog = ts.createProgram(cfg.fileNames, cfg.options),
  ch = prog.getTypeChecker(),
  SOUBORY = prog
    .getSourceFiles()
    .filter(f => f.fileName.includes('/src/') && !f.fileName.includes('node_modules') && !f.fileName.endsWith('icons.gen.ts')),
  symbol = e => {
    const s = ch.getSymbolAtLocation(e);
    return s && s.flags & ts.SymbolFlags.Alias ? ch.getAliasedSymbol(s) : s;
  },
  /** `X.klic` nebo `X['klic']` */
  sahnuti = x =>
    ts.isPropertyAccessExpression(x)
      ? [x.expression, x.name.text]
      : ts.isElementAccessExpression(x) && ts.isStringLiteralLike(x.argumentExpression)
        ? [x.expression, x.argumentExpression.text]
        : null,
  projdi = (f, co) => {
    const jdi = x => (co(x), ts.forEachChild(x, jdi));
    jdi(f);
  };

// klíče dopsané až za slovníkem; kdo se plní za běhu, ten se nehlídá
const DOPSANE = new Map(),
  ZA_BEHU = new Set();
for (const f of SOUBORY)
  projdi(f, x => {
    if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const q = sahnuti(x.left);
      if (q) {
        const s = symbol(q[0]);
        if (s) DOPSANE.set(s, (DOPSANE.get(s) || new Set()).add(q[1]));
      } else if (ts.isElementAccessExpression(x.left)) ZA_BEHU.add(symbol(x.left.expression));
    }
    if (ts.isCallExpression(x) && x.expression.getText() === 'Object.assign' && x.arguments.length) ZA_BEHU.add(symbol(x.arguments[0]));
  });
const slovnik = e => {
  const s = symbol(e),
    d = s?.valueDeclaration;
  if (!s || ZA_BEHU.has(s) || !d || !ts.isVariableDeclaration(d) || !d.initializer) return null;
  let o = d.initializer;
  while (ts.isAsExpression(o) || ts.isSatisfiesExpression(o) || ts.isParenthesizedExpression(o)) o = o.expression;
  if (!ts.isObjectLiteralExpression(o) || !o.properties.length) return null;
  if (o.properties.some(p => ts.isSpreadAssignment(p) || (p.name && ts.isComputedPropertyName(p.name)))) return null;
  return new Set([...o.properties.map(p => p.name.text), ...(DOPSANE.get(s) || [])]);
};

let n = 0,
  hlidano = 0;
const pis = (f, x, t) => {
    n++;
    console.log(`  ${path.relative(K, f.fileName)}:${f.getLineAndCharacterOfPosition(x.getStart()).line + 1}  ${t}`);
  },
  /** funkce → [kolikátý parametr, co v něm má být, jak se to jmenuje] */
  FUNKCE = {
    ic: [0, IKONY, 'ikona'],
    toast: [1, IKONY, 'ikona'],
    zapis: [0, IKONY, 'ikona'],
    um: [0, UMI, 'schopnost'],
    it: [0, VECI, 'věc'],
    mk: [0, VECI, 'věc'],
    im: [0, VECI, 'věc'],
    has: [1, VECI, 'věc'],
    spend: [1, VECI, 'věc'],
    count: [0, VECI, 'věc']
  },
  /** všechny texty, které výraz může vrátit: 'a', x ? 'a' : 'b', y || 'c' */
  texty = e =>
    !e
      ? []
      : ts.isStringLiteralLike(e)
        ? [e]
        : ts.isConditionalExpression(e)
          ? [...texty(e.whenTrue), ...texty(e.whenFalse)]
          : ts.isParenthesizedExpression(e)
            ? texty(e.expression)
            : ts.isBinaryExpression(e) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(e.operatorToken.kind)
              ? [...texty(e.left), ...texty(e.right)]
              : [];
for (const f of SOUBORY)
  projdi(f, x => {
    const q = sahnuti(x);
    if (q && !(ts.isBinaryExpression(x.parent) && x.parent.left === x && x.parent.operatorToken.kind === ts.SyntaxKind.EqualsToken)) {
      const S = slovnik(q[0]);
      if (S && ch.getTypeAtLocation(q[0]).getStringIndexType()) {
        hlidano++;
        if (!S.has(q[1])) pis(f, x, `${q[0].getText()} nemá „${q[1]}“`);
      }
    }
    if (ts.isCallExpression(x)) {
      const jm = ts.isPropertyAccessExpression(x.expression) ? x.expression.name.text : x.expression.getText(),
        F = Object.hasOwn(FUNKCE, jm) && FUNKCE[jm];
      if (F)
        for (const t of texty(x.arguments[F[0]])) {
          hlidano++;
          if (t.text && !F[1].has(t.text)) pis(f, x, `${jm}: ${F[2]} „${t.text}“ neexistuje`);
        }
    }
    if (ts.isPropertyAssignment(x) && x.name.getText() === 'ic')
      for (const t of texty(x.initializer)) {
        hlidano++;
        if (t.text && !IKONY.has(t.text)) pis(f, x, `ic: ikona „${t.text}“ neexistuje`);
      }
  });
console.log(`slovníky: ${hlidano} míst, chybí ${n}`);
process.exit(n ? 1 : 0);
