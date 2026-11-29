const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("keystrokes and clicks are recorded and can be answered", () => {
  const { hs, ctl } = createHs();
  const app = ctl.addApp({ bundleID: "a" });
  const answered = [];
  ctl.respondToKeystrokes(({ key }) => answered.push(key));
  ctl.respondToClicks(({ x }) => answered.push(x));
  hs.eventtap.keyStroke(["cmd"], "m", app);
  hs.eventtap.leftClick(10, 20);
  assert.deepEqual(ctl.keystrokes, [{ mods: ["cmd"], key: "m", app }]);
  assert.deepEqual(ctl.clicks, [{ x: 10, y: 20 }]);
  assert.deepEqual(answered, ["m", 10]);
});

test("the mouse can be read and moved", () => {
  const { hs, ctl } = createHs();
  ctl.mouse = { x: 1, y: 2 };
  const saved = hs.mouse.absolutePosition();
  hs.mouse.setAbsolutePosition(5, 6);
  assert.deepEqual(saved, { x: 1, y: 2 });
  assert.deepEqual(ctl.mouse, { x: 5, y: 6 });
});

test("a websocket reports what the test makes happen", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const socket = hs.http
    .openWebSocket("ws://localhost:1")
    .setOpenCallback(() => seen.push("open"))
    .setMessageCallback((text) => seen.push(text))
    .setCloseCallback((code) => seen.push(code))
    .setErrorCallback((error) => seen.push(error));
  socket.send("too early");
  const [record] = ctl.websockets;
  record.open();
  socket.send("hello");
  record.message("hi");
  socket.close();
  record.message("late");
  assert.deepEqual(seen, ["open", "hi", 1000]);
  assert.deepEqual(record.sent, ["hello"]);
  assert.equal(record.url, "ws://localhost:1");
  assert.equal(socket.readyState, 3);
});

test("closing a websocket that never opened calls nothing back", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const socket = hs.http.openWebSocket("ws://x");
  socket.setCloseCallback(() => seen.push("closed"));
  socket.close();
  assert.deepEqual(seen, []);
  assert.equal(ctl.websockets[0].readyState, 3);
});

test("a refused websocket reports an error, and destroy() silences one", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  hs.http.openWebSocket("ws://a").setErrorCallback((e) => seen.push(e));
  const quiet = hs.http
    .openWebSocket("ws://b")
    .setErrorCallback(() => seen.push("b"));
  quiet.destroy();
  ctl.websockets[0].error("refused");
  ctl.websockets[1].error("refused");
  assert.deepEqual(seen, ["refused"]);
});

test("settings are stored by value", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.userdefaults.get("k"), null);
  const value = [{ a: 1 }];
  hs.userdefaults.set("k", value);
  value[0].a = 2;
  assert.deepEqual(hs.userdefaults.get("k"), [{ a: 1 }]);
  assert.deepEqual(ctl.defaults.get("k"), [{ a: 1 }]);
  assert.equal(hs.userdefaults.clear("k"), true);
  assert.equal(hs.userdefaults.clear("k"), false);
});

test("windows have an ID and a kind, and microphones can be in use", () => {
  const { ctl } = createHs();
  const element = ctl.element({ role: "AXWindow" });
  const plain = ctl.window(element);
  const floating = ctl.window(element, { id: 9, isStandard: false });
  assert.equal(plain.isStandard, true);
  assert.notEqual(plain.id, floating.id);
  assert.equal(floating.id, 9);
  assert.equal(floating.isStandard, false);
  const mic = ctl.addAudioDevice({ name: "m", input: true });
  assert.equal(mic.isInUse, false);
});

test("alerts record their duration and closing", () => {
  const { hs, ctl } = createHs();
  const alert = hs.ui.alert("a").duration(3).show();
  assert.deepEqual(ctl.alerts, ["a"]);
  assert.equal(ctl.shownAlerts[0].duration, 3);
  assert.equal(ctl.shownAlerts[0].closed, false);
  alert.close();
  assert.equal(ctl.shownAlerts[0].closed, true);
});
