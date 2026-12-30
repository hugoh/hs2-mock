// Counts the parameters of the functions in hammerspoon.d.ts, and of the mock's.
const fs = require("node:fs");
const ts = require("typescript");

const parse = (name, source) =>
  ts.createSourceFile(name, source, ts.ScriptTarget.ES2022, true);

/** @returns {Map<string, string[]>} parameter names by function, such as `hs.fs.read` */
function declaredParameters(file) {
  const found = new Map();
  const add = (owner, members) => {
    for (const member of members)
      if (ts.isFunctionDeclaration(member) || ts.isMethodDeclaration(member)) {
        const names = member.parameters.map((p) => p.name.getText());
        const name = `${owner}.${member.name.getText()}`;
        if (names.length >= (found.get(name)?.length ?? 0))
          found.set(name, names);
      }
  };
  for (const node of parse(file, fs.readFileSync(file, "utf8")).statements) {
    if (ts.isClassDeclaration(node)) add(node.name.text, node.members);
    if (!ts.isModuleDeclaration(node)) continue;
    const names = [node.name.text];
    let { body } = node;
    while (body && ts.isModuleDeclaration(body)) {
      names.push(body.name.text);
      body = body.body;
    }
    add(names.join("."), body?.statements ?? []);
  }
  return found;
}

/** Unlike `length`, this counts parameters with a default. */
function parameterCount(fn) {
  const asExpression = parse("f.js", `(${fn})`);
  const source = asExpression.parseDiagnostics.length
    ? parse("f.js", `({ ${fn} })`)
    : asExpression;
  const first = (node) =>
    ts.isFunctionLike(node) ? node : ts.forEachChild(node, first);
  return first(source).parameters.length;
}

module.exports = { declaredParameters, parameterCount };
