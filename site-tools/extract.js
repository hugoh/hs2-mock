// Reads the API of index.d.ts with the TypeScript compiler: its functions, and
// its interfaces with their members, in source order, with their doc comments.
const path = require("node:path");
const ts = require("typescript");

/**
 * @typedef {object} Parameter
 * @property {string} name
 * @property {boolean} optional
 * @property {string} type
 * @property {string} summary
 */

/**
 * @typedef {object} Callable
 * @property {string} name
 * @property {string} summary
 * @property {Parameter[]} parameters
 * @property {string} returns the return type
 */

/**
 * @typedef {object} Property
 * @property {string} name
 * @property {string} type
 * @property {string} summary
 */

/**
 * @typedef {object} Declared
 * @property {string} name
 * @property {string} summary
 * @property {Callable[]} methods
 * @property {Property[]} properties
 * @property {Array<Callable | Property>} members in source order
 */

/**
 * @typedef {object} Api
 * @property {Callable[]} functions
 * @property {Declared[]} interfaces
 */

const text = (parts) => ts.displayPartsToString(parts ?? []).trim();

/** The description of a `@param name - text` tag. */
function paramText(tags, name) {
  const tag = tags.find(
    ({ name: tagName, text: parts }) =>
      tagName === "param" && parts?.[0]?.text === name,
  );
  return tag
    ? text(tag.text.slice(1))
        .replace(/^\s*-?\s*/, "")
        .trim()
    : "";
}

/**
 * @param {string} file the declaration file
 * @returns {Api}
 */
function extractApi(file) {
  const program = ts.createProgram([path.resolve(file)], {
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    types: [],
    noEmit: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const sf = program.getSourceFile(path.resolve(file));
  const moduleSymbol = checker.getSymbolAtLocation(sf);
  // Aliases of `any` that the file does not document, such as Mocked: shown as `any`.
  const opaque = new Set(
    sf.statements
      .filter(
        (node) =>
          ts.isTypeAliasDeclaration(node) &&
          node.type.kind === ts.SyntaxKind.AnyKeyword,
      )
      .map((node) => node.name.text),
  );
  const oneLine = (type) =>
    type
      .replace(/\s+/g, " ")
      .replace(/[;,]\s*\}/g, " }")
      .replace(/[\w$]+/g, (word) => (opaque.has(word) ? "any" : word));
  /** A type as it is written, which keeps `Record<…>` and `string | null`. */
  const typeText = (node, type, location) =>
    oneLine(
      node
        ? node.getText()
        : checker.typeToString(
            type,
            location,
            ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias,
          ),
    );

  /** @returns {Callable} */
  const callable = (name, declaration, summary) => {
    const signature = checker.getSignatureFromDeclaration(declaration);
    const tags = signature.getJsDocTags();
    return {
      name,
      summary: summary ?? text(signature.getDocumentationComment(checker)),
      returns: typeText(
        declaration.type,
        signature.getReturnType(),
        declaration,
      ),
      parameters: signature.getParameters().map((parameter) => {
        const node = parameter.valueDeclaration;
        return {
          name: parameter.name,
          optional: !!node.questionToken || !!node.initializer,
          type: typeText(
            node.type,
            checker.getTypeOfSymbolAtLocation(parameter, node),
            node,
          ),
          summary: paramText(tags, parameter.name),
        };
      }),
    };
  };

  const functions = [];
  const interfaces = [];
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const declaration = symbol.declarations?.[0];
    if (declaration && ts.isFunctionDeclaration(declaration)) {
      functions.push(callable(symbol.name, declaration));
    } else if (declaration && ts.isInterfaceDeclaration(declaration)) {
      const members = declaration.members.flatMap((member) => {
        if (!member.name) return [];
        const name = member.name.getText();
        const own = checker.getSymbolAtLocation(member.name);
        const summary = text(own?.getDocumentationComment(checker));
        if (ts.isMethodSignature(member)) {
          return [{ ...callable(name, member), summary }];
        }
        return [
          {
            name,
            summary,
            type: typeText(
              member.type,
              checker.getTypeAtLocation(member),
              member,
            ),
          },
        ];
      });
      interfaces.push({
        name: symbol.name,
        summary: text(symbol.getDocumentationComment(checker)),
        members,
      });
    }
  }
  return { functions, interfaces };
}

module.exports = { extractApi };
