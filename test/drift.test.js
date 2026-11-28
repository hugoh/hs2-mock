// The mock must not offer anything the real API lacks.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");
const { declarations } = require("../lib/dts.js");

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
  const { hs, ctl } = createHs();
  assertDeclared(ctl.addApp({ bundleID: "a" }), "HSApplication");
  assertDeclared(
    hs.timer.doEvery(1, () => {}),
    "HSTimer",
  );
  assertDeclared(
    hs.hotkey.create([], "a", () => {}, null, null),
    "HSHotkey",
  );
  const element = ctl.element({ role: "AXWindow" });
  assertDeclared(element, "HSAXElement");
  assertDeclared(ctl.window(element), "HSWindow");
  assertDeclared(hs.ui.alert("a"), "HSUIAlert");
});
