const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("launchOrFocus records the bundle ID and resolves true", async () => {
  const { hs, ctl } = createHs();
  assert.equal(await hs.application.launchOrFocus("com.example.a"), true);
  assert.deepEqual(ctl.launched, ["com.example.a"]);
});

test("activate() and raise() are recorded", () => {
  const { ctl } = createHs();
  const win = ctl.window(ctl.element({ role: "AXWindow" }));
  const app = ctl.addApp({ bundleID: "a", allWindows: [win] });
  assert.equal(app.activate(true), true);
  assert.equal(app.allWindows[0].raise(), true);
  assert.deepEqual(ctl.activations, [{ bundleID: "a", allWindows: true }]);
  assert.deepEqual(ctl.raised, [win]);
});

test("absoluteTime() counts nanoseconds with the clock", async () => {
  const { hs, ctl } = createHs();
  const start = hs.timer.absoluteTime();
  await ctl.advance(0.15);
  assert.equal(Math.round((hs.timer.absoluteTime() - start) / 1e6), 150);
});

test("a hotkey has a settable message", () => {
  const { hs } = createHs();
  const hotkey = hs.hotkey.create([], "a", () => {}, null, null);
  assert.equal(hotkey.message, null);
  hotkey.message = "hi";
  assert.equal(hotkey.message, "hi");
});
