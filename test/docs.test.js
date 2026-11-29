// The documentation must keep up with the mock.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHs } = require("..");

const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8");

/** The members of `interface Controls`, and whether each has a doc comment. */
function declaredControls() {
  const body = /^export interface Controls \{\n(.*?)^\}/ms.exec(
    read("index.d.ts"),
  )[1];
  const found = new Map();
  let documented = false;
  for (const line of body.split("\n")) {
    const member = /^ {2}(?:readonly )?(\w+)[(:?]/.exec(line);
    if (member) found.set(member[1], documented);
    if (line.trim()) documented = line.trimEnd().endsWith("*/");
  }
  return found;
}

test("index.d.ts declares every control, and only those", () => {
  const { ctl } = createHs();
  assert.deepEqual(
    [...declaredControls().keys()].sort(),
    Object.keys(ctl).sort(),
  );
});

test("every declared control says what it does", () => {
  const silent = [...declaredControls()]
    .filter(([, documented]) => !documented)
    .map(([name]) => name);
  assert.deepEqual(silent, []);
});

test("the types are published", () => {
  const manifest = JSON.parse(read("package.json"));
  assert.equal(manifest.types, "index.d.ts");
  assert.ok(manifest.files.includes("index.d.ts"));
});

test("the README lists every mocked member under its module", () => {
  const rows = new Map();
  for (const [, name, members] of read("README.md").matchAll(
    /^\| `hs\.(\w+)`[^|]*\|(.*)\|$/gm,
  )) {
    rows.set(name, new Set(members.match(/\w+/g)));
  }
  const { hs } = createHs();
  const missing = [];
  for (const [name, module] of Object.entries(hs)) {
    for (const member of Object.keys(module)) {
      if (!rows.get(name)?.has(member)) missing.push(`hs.${name}.${member}`);
    }
  }
  assert.deepEqual(missing, []);
});
