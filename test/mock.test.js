const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHs, loadSpoon } = require("..");

test("an unmocked module or member throws", () => {
  const { hs } = createHs();
  assert.throws(() => hs.canvas, /hs\.canvas is not mocked/);
  assert.throws(() => hs.timer.doAt, /hs\.timer\.doAt is not mocked/);
});

test("tests can add or replace members", () => {
  const { hs } = createHs();
  hs.timer.doAt = () => "mine";
  assert.equal(hs.timer.doAt(), "mine");
});

test("advance() fires timers in order and moves the clock", async () => {
  const { hs, ctl } = createHs();
  const start = hs.timer.secondsSinceEpoch();
  const fired = [];
  hs.timer.doEvery(10, () =>
    fired.push(["every", hs.timer.secondsSinceEpoch() - start]),
  );
  hs.timer.doAfter(15, () =>
    fired.push(["after", hs.timer.secondsSinceEpoch() - start]),
  );
  await ctl.advance(25);
  assert.deepEqual(fired, [
    ["every", 10],
    ["after", 15],
    ["every", 20],
  ]);
  assert.equal(hs.timer.secondsSinceEpoch() - start, 25);
});

test("a stopped timer does not fire", async () => {
  const { hs, ctl } = createHs();
  let count = 0;
  const timer = hs.timer.doEvery(1, () => count++);
  assert.equal(timer.running(), true);
  timer.stop();
  await ctl.advance(5);
  assert.equal(count, 0);
  assert.equal(timer.running(), false);
});

test("advance() settles promises between timers", async () => {
  const { hs, ctl } = createHs();
  const seen = [];
  hs.timer.doAfter(1, () => Promise.resolve().then(() => seen.push("first")));
  hs.timer.doAfter(2, () => seen.push("second"));
  await ctl.advance(2);
  assert.deepEqual(seen, ["first", "second"]);
});

test("applications are found by bundle ID and can be killed", () => {
  const { hs, ctl } = createHs();
  const app = ctl.addApp({ bundleID: "com.example.a" });
  assert.equal(hs.application.matchingBundleID("com.example.a"), app);
  assert.equal(hs.application.matchingBundleID("com.example.b"), null);
  assert.equal(app.isActive, false);
  assert.deepEqual(app.allWindows, []);
  assert.equal(app.kill(), true);
  assert.deepEqual(ctl.killed, ["com.example.a"]);
  assert.equal(hs.application.matchingBundleID("com.example.a"), null);
});

test("activate() makes an app active and tells listeners until off()", () => {
  const { hs, ctl } = createHs();
  const a = ctl.addApp({ bundleID: "a" });
  const b = ctl.addApp({ bundleID: "b" });
  const seen = [];
  const listener = (app) => seen.push(app.bundleID);
  hs.application.on("didActivate", listener);
  ctl.activate("a");
  ctl.activate("b");
  assert.deepEqual([a.isActive, b.isActive], [false, true]);
  hs.application.off("didActivate", listener);
  ctl.activate("a");
  assert.deepEqual(seen, ["a", "b"]);
});

test("accessibility is granted unless a test revokes it", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.permissions.checkAccessibility(), true);
  ctl.accessibility = false;
  assert.equal(hs.permissions.checkAccessibility(), false);
});

test("event posting is granted unless a test revokes it, and requests count", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.permissions.checkEventPosting(), true);
  ctl.eventPosting = false;
  assert.equal(hs.permissions.checkEventPosting(), false);
  hs.permissions.requestEventPosting();
  assert.equal(ctl.eventPostingRequests, 1);
});

test("loadSpoon() loads like hs.spoons.load()", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spoon-"));
  fs.mkdirSync(path.join(dir, "lib"));
  fs.writeFileSync(
    path.join(dir, "spoon.json"),
    JSON.stringify({
      name: "T",
      author: "a",
      version: "1.2.3",
      description: "d",
    }),
  );
  fs.writeFileSync(
    path.join(dir, "lib", "state.js"),
    "module.exports = { inits: 0 };",
  );
  fs.writeFileSync(
    path.join(dir, "init.js"),
    'const state = require("./lib/state.js"); module.exports = { state, init() { state.inits++; this.seen = this.version + hs.timer.secondsSinceEpoch(); } };',
  );
  try {
    const { hs } = createHs();
    const first = loadSpoon(dir, hs);
    assert.equal(first.name, "T");
    assert.match(first.seen, /^1\.2\.3\d+/);
    const second = loadSpoon(dir, createHs().hs);
    assert.notEqual(second, first);
    assert.equal(second.state.inits, 1, "each load starts from fresh modules");
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test("frontmost() is the activated app, or null", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.application.frontmost(), null);
  const app = ctl.addApp({ bundleID: "a" });
  ctl.activate("a");
  assert.equal(hs.application.frontmost(), app);
});

test("activate(null) brings an app without a bundle ID to the front", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  hs.application.on("didActivate", (app) => seen.push(app.bundleID));
  ctl.activate(null);
  assert.deepEqual(seen, [null]);
  assert.equal(hs.application.frontmost().bundleID, null);
});

test("created hotkeys start disabled and are listed until destroyed", () => {
  const { hs, ctl } = createHs();
  const pressed = [];
  const hotkey = hs.hotkey.create(
    ["cmd"],
    "t",
    () => pressed.push("t"),
    null,
    null,
  );
  assert.deepEqual(ctl.hotkeys, [hotkey]);
  assert.deepEqual(
    [hotkey.mods, hotkey.key, hotkey.isEnabled()],
    [["cmd"], "t", false],
  );
  assert.equal(hotkey.enable(), true);
  assert.equal(hotkey.isEnabled(), true);
  hotkey.onPressed();
  assert.deepEqual(pressed, ["t"]);
  hotkey.disable();
  assert.equal(hotkey.isEnabled(), false);
  hotkey.destroy();
  assert.deepEqual(ctl.hotkeys, []);
});

test("accessibility elements form a tree and record attributes set on them", () => {
  const { hs, ctl } = createHs();
  const leaf = ctl.element({
    role: "AXWebArea",
    attributes: { AXTitle: "Hi" },
  });
  const window = ctl.window(
    ctl.element({ role: "AXWindow", children: [leaf] }),
  );
  const app = ctl.addApp({ bundleID: "a", focusedWindow: window });
  const root = hs.ax.windowElement(app.focusedWindow);
  assert.equal(root.role, "AXWindow");
  assert.equal(root.children()[0].attributeValue("AXTitle"), "Hi");
  assert.equal(leaf.attributeValue("AXURL"), null);
  assert.equal(app.mainWindow, null);
  assert.equal(
    hs.ax
      .applicationElement(app)
      .setAttributeValue("AXManualAccessibility", true),
    true,
  );
  assert.equal(app.axElement().attributeValue("AXManualAccessibility"), true);
});

test("url() behaves like the NSURL that hs.ax returns", () => {
  const url = createHs().ctl.url("https://example.com/a");
  assert.equal(String(url), "[object NSURL]");
  assert.equal(require("node:util").inspect(url), "https://example.com/a");
});

test("opened URLs and shown alerts are recorded", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.urlevent.openURL("todoist://x"), true);
  hs.ui.alert("built but not shown");
  hs.ui.alert("hello").show();
  assert.deepEqual(ctl.openedURLs, ["todoist://x"]);
  assert.deepEqual(ctl.alerts, ["hello"]);
});

test("bind() creates an enabled hotkey", () => {
  const { hs, ctl } = createHs();
  const hotkey = hs.hotkey.bind(["cmd"], "t", () => {}, null, null);
  assert.equal(hotkey.isEnabled(), true);
  assert.deepEqual(ctl.hotkeys, [hotkey]);
});

test("loadSpoon() makes bindHotkeys() from a spoon's bindings", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spoon-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.writeFileSync(
    path.join(dir, "spoon.json"),
    JSON.stringify({ name: "T", author: "a", version: "1", description: "d" }),
  );
  fs.writeFileSync(
    path.join(dir, "init.js"),
    "const T = { count: 0, bindings: { go: () => T.count++ } }; module.exports = T;",
  );
  const { hs, ctl } = createHs();
  const spoon = loadSpoon(dir, hs);
  assert.equal(spoon.bindHotkeys({ go: [["cmd"], "g"] }), spoon);
  ctl.hotkeys[0].onPressed();
  assert.equal(spoon.count, 1);
  spoon.bindHotkeys({ go: { mods: ["alt"], key: "h" } });
  assert.deepEqual(
    ctl.hotkeys.map((h) => [h.mods, h.key]),
    [[["alt"], "h"]],
  );
  spoon.unbindHotkeys();
  assert.deepEqual(ctl.hotkeys, []);
  assert.throws(() => spoon.bindHotkeys({ nope: [["cmd"], "g"] }), /nope/);
});

test("activating an app emits didDeactivate for the one it replaces", () => {
  const { hs, ctl } = createHs();
  const events = [];
  for (const event of ["didActivate", "didDeactivate"])
    hs.application.on(event, (app) => events.push([event, app.bundleID]));
  ctl.activate("a");
  ctl.activate("b");
  ctl.activate("b");
  assert.deepEqual(events, [
    ["didActivate", "a"],
    ["didDeactivate", "a"],
    ["didActivate", "b"],
    ["didActivate", "b"],
  ]);
});

test("hs.timer.create() makes a repeating timer that waits for start()", async () => {
  const { hs, ctl } = createHs();
  let count = 0;
  const timer = hs.timer.create(2, () => count++);
  assert.equal(timer.running(), false);
  assert.equal(timer.repeats, true);
  await ctl.advance(10);
  assert.equal(count, 0);
  assert.equal(timer.start(), timer);
  await ctl.advance(6);
  assert.equal(count, 3);
});

test("a repeating timer stops for good when its callback throws", async () => {
  const { hs, ctl } = createHs();
  let count = 0;
  const timer = hs.timer.doEvery(1, () => {
    count++;
    throw new Error("boom");
  });
  await ctl.advance(5);
  assert.equal(count, 1);
  assert.equal(timer.running(), false);
  assert.deepEqual(
    ctl.timerErrors.map((e) => e.message),
    ["boom"],
  );
});

test("continueOnError keeps a repeating timer going after a throw", async () => {
  const { hs, ctl } = createHs();
  let count = 0;
  hs.timer
    .create(
      1,
      () => {
        count++;
        throw new Error("boom");
      },
      true,
    )
    .start();
  await ctl.advance(3);
  assert.equal(count, 3);
  assert.equal(ctl.timerErrors.length, 3);
});

test("a one-shot timer that throws does not break advance()", async () => {
  const { hs, ctl } = createHs();
  let later = false;
  hs.timer.doAfter(1, () => {
    throw new Error("boom");
  });
  hs.timer.doAfter(2, () => {
    later = true;
  });
  await ctl.advance(3);
  assert.equal(later, true);
  assert.equal(ctl.timerErrors.length, 1);
});

test("fractional intervals fire as often as they fit", async () => {
  for (const interval of [0.1, 0.15, 0.2, 0.4, 0.7]) {
    const { hs, ctl } = createHs();
    let count = 0;
    hs.timer.doEvery(interval, () => count++);
    await ctl.advance(interval * 10);
    assert.equal(count, 10, `every ${interval} s`);
  }
});

test("small steps add up to a timer's delay", async () => {
  const { hs, ctl } = createHs();
  let fired = false;
  hs.timer.doAfter(0.3, () => {
    fired = true;
  });
  await ctl.advance(0.1);
  await ctl.advance(0.1);
  assert.equal(fired, false);
  await ctl.advance(0.1);
  assert.equal(fired, true);
});

test("killing an app takes it from the front, then emits didTerminate", async () => {
  const { hs, ctl } = createHs();
  const app = ctl.addApp({ bundleID: "a" });
  ctl.activate("a");
  const quits = [];
  hs.application.on("didTerminate", (quit) => quits.push(quit));
  assert.equal(app.kill(), true);
  assert.equal(hs.application.frontmost(), null);
  assert.equal(app.isActive, false);
  assert.deepEqual(quits, [], "the event comes after kill() has returned");
  await ctl.flush();
  assert.deepEqual(quits, [app]);
  assert.equal(app.kill(), false);
  assert.deepEqual(ctl.killed, ["a"]);
});

test("a repeating timer needs an interval, as advance() would never end", () => {
  const { hs } = createHs();
  for (const interval of [0, -1, Number.NaN, undefined]) {
    assert.throws(() => hs.timer.doEvery(interval, () => {}), /interval/);
    assert.throws(() => hs.timer.create(interval, () => {}), /interval/);
  }
  assert.equal(hs.timer.doAfter(0, () => {}).running(), true);
});

test("a hotkey keeps its release and repeat callbacks", () => {
  const { hs } = createHs();
  const [pressed, released, repeated] = [() => {}, () => {}, () => {}];
  for (const make of [hs.hotkey.create, hs.hotkey.bind]) {
    const hotkey = make(["cmd"], "t", pressed, released, repeated);
    assert.equal(hotkey.onPressed, pressed);
    assert.equal(hotkey.onReleased, released);
    assert.equal(hotkey.onRepeat, repeated);
    assert.equal(make(["cmd"], "t", pressed).onReleased, null);
  }
});

test("bindHotkeys() binds release, repeat and the message", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spoon-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.writeFileSync(path.join(dir, "spoon.json"), JSON.stringify({ name: "T" }));
  fs.writeFileSync(
    path.join(dir, "init.js"),
    `const log = [];
    const talk = {
      pressed: () => log.push("pressed"),
      released: () => log.push("released"),
      repeat: () => log.push("repeat"),
      message: "Talk",
    };
    module.exports = { log, bindings: { talk, go: () => log.push("go") } };`,
  );
  const { hs, ctl } = createHs();
  const spoon = loadSpoon(dir, hs);
  spoon.bindHotkeys({
    talk: [["cmd"], "t", true],
    go: { mods: ["cmd"], key: "g", message: "Go" },
  });
  const [talk, go] = ctl.hotkeys;
  talk.onPressed();
  talk.onRepeat();
  talk.onReleased();
  assert.deepEqual(spoon.log, ["pressed", "repeat", "released"]);
  assert.deepEqual([talk.message, go.message], ["T: Talk", "Go"]);
  assert.equal(go.onReleased, null);
  spoon.bindHotkeys({ go: [["cmd"], "g"] });
  assert.equal(ctl.hotkeys[1].message, null);
});

test("apps can share a bundle ID, or have none", () => {
  const { hs, ctl } = createHs();
  for (const bundleID of ["a", null]) {
    const first = ctl.addApp({ bundleID });
    const second = ctl.addApp({ bundleID });
    assert.equal(hs.application.fromPID(first.pid), first);
    assert.equal(hs.application.fromPID(second.pid), second);
    assert.equal(hs.application.matchingBundleID(bundleID), first);
    first.kill();
    assert.equal(hs.application.matchingBundleID(bundleID), second);
  }
});
