// The mock must not offer anything the real API lacks.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createHs } = require("..");
const { declarations } = require("../site-tools/dts.js");
const { mockedObjects } = require("../site-tools/coverage.js");
const {
  declaredParameters,
  parameterCount,
} = require("../site-tools/parameters.js");

const api = declarations();

function assertDeclared(object, name) {
  const members = api.get(name);
  assert.ok(members, `${name} is not declared in hammerspoon.d.ts`);
  for (const key of Object.keys(object))
    assert.ok(members.has(key), `${name}.${key} is not in hammerspoon.d.ts`);
}

test("the parser reads namespaces and classes", () => {
  assert.ok(api.get("hs.timer").has("doEvery"));
  assert.ok(api.get("HSApplication").has("allWindows"));
  assert.ok(api.get("HSTimer").has("running"));
  assert.ok(!api.get("HSApplication").has("isFrontmost"));
});

test("every mocked module member exists", () => {
  const { hs } = createHs();
  for (const [name, module] of Object.entries(hs))
    assertDeclared(module, `hs.${name}`);
});

test("every member of a mocked object exists", () => {
  for (const [name, object] of mockedObjects()) assertDeclared(object, name);
});

// What the mock leaves out on purpose. Anything else must be taken, not dropped
// without a word.
const IGNORED = {
  "hs.fs.write": ["inPlace"],
  "hs.task.runAsync": ["legacyStreamCallback"],
  "hs.wifi.currentNetwork": ["interface"],
  "HSApplication.setFrontmost": ["allWindows"],
  "HSImage.fromAppBundle": ["withFallbackSymbol"],
  "HSTask.blockUntilExit": ["timeout"],
};

test("mocked functions take the parameters of the real ones", () => {
  const declared = declaredParameters(
    path.join(__dirname, "..", "types", "hammerspoon.d.ts"),
  );
  assert.deepEqual(declared.get("hs.fs.read"), ["path", "offset", "length"]);
  assert.equal(
    parameterCount((a, b = 1) => [a, b]),
    2,
  );
  const { hs } = createHs();
  const mocked = [
    ...Object.entries(hs).map(([name, module]) => [`hs.${name}`, module]),
    ...mockedObjects(),
  ];
  const ignored = {};
  for (const [owner, object] of mocked)
    for (const [key, value] of Object.entries(object)) {
      const names = declared.get(`${owner}.${key}`);
      if (typeof value !== "function" || !names) continue;
      const missing = names.slice(parameterCount(value));
      if (missing.length) ignored[`${owner}.${key}`] = missing;
    }
  assert.deepEqual(ignored, IGNORED);
});
