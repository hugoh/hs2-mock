// Reads member names from the vendored, generated hammerspoon.d.ts. A line
// parser is enough for its regular layout, and TypeScript 7 has no compiler API.
const fs = require("node:fs");
const path = require("node:path");

const OPEN = /^(?:declare )?(?:namespace|class|interface) ([\w.]+)/;
// A module the generator declares as `const appinfo: HSAppinfoModule` in `hs`.
const MODULE = /^ {4}const (\w+): (HS\w+Module);/;
const MEMBER = {
  namespace: /^ {4}(?:function|const|let|var) (\w+)/,
  type: /^ {4}(?:static )?(?:readonly )?(\w+)\??[(:<]/,
};

/** @returns {Map<string, Set<string>>} member names by namespace or class */
function declarations(
  file = path.join(__dirname, "..", "types", "hammerspoon.d.ts"),
) {
  const found = new Map();
  let members;
  let pattern;
  const modules = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const open = OPEN.exec(line);
    if (open) {
      members = found.get(open[1]) ?? new Set();
      found.set(open[1], members);
      pattern = line.startsWith("declare namespace")
        ? MEMBER.namespace
        : MEMBER.type;
    } else if (line.startsWith("}")) {
      members = undefined;
    } else if (members) {
      const module = MODULE.exec(line);
      if (module) modules.push(module);
      const member = pattern.exec(line);
      if (member) members.add(member[1]);
    }
  }
  for (const [, name, type] of modules)
    found.set(`hs.${name}`, found.get(type));
  return found;
}

module.exports = { declarations };
