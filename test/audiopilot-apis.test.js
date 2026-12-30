// The modules added for the AudioPilot spoon.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHs } = require("..");

test("audio devices are listed by direction and can be made default", () => {
  const { hs, ctl } = createHs();
  const speakers = ctl.addAudioDevice({ name: "Speakers", uid: "spk" });
  const mic = ctl.addAudioDevice({ name: "Mic", uid: "mic", input: true });
  assert.deepEqual(hs.audiodevice.allOutputDevices(), [speakers]);
  assert.deepEqual(hs.audiodevice.allInputDevices(), [mic]);
  assert.equal(hs.audiodevice.defaultOutputDevice(), null);
  assert.equal(speakers.setDefaultOutputDevice(), true);
  assert.equal(mic.setDefaultInputDevice(), true);
  assert.equal(hs.audiodevice.defaultOutputDevice(), speakers);
  assert.equal(hs.audiodevice.defaultInputDevice(), mic);
  assert.throws(() => speakers.watcherStart, /not mocked/);
});

test("adding, removing and switching devices emits events", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  for (const event of ["dev+", "dev-", "dOut", "dIn"])
    hs.audiodevice.on(event, () => seen.push(event));
  const device = ctl.addAudioDevice({ name: "A", uid: "a" });
  ctl.setDefaultAudioDevice("output", device);
  ctl.setDefaultAudioDevice("input", null);
  ctl.removeAudioDevice(device);
  assert.deepEqual(seen, ["dev+", "dOut", "dIn", "dev-"]);
  assert.deepEqual(hs.audiodevice.allOutputDevices(), []);
  assert.equal(ctl.audioListeners(), 4);
  assert.throws(() => hs.audiodevice.on("dev#", () => {}), /unknown event/);
});

test("changing a device's volume or mute emits its events", () => {
  const { ctl } = createHs();
  const device = ctl.addAudioDevice({ name: "A", uid: "a" });
  const seen = [];
  const listener = (value) => seen.push(value);
  device.on("vmout", listener);
  device.on("mout", listener);
  ctl.updateAudioDevice(device, { volume: 0 });
  ctl.updateAudioDevice(device, { muted: true });
  device.off("vmout", listener);
  device.off("mout", listener);
  ctl.updateAudioDevice(device, { volume: 1 });
  assert.deepEqual(seen, [0, true]);
  assert.equal(device.volume, 1);
  assert.equal(ctl.audioListeners(), 0);
});

test("menu bar items keep their title, icon and menu until destroyed", () => {
  const { hs, ctl } = createHs();
  ctl.images.add("Icon");
  const item = hs.menubar.create();
  const image = globalThis.HSImage.fromName("Icon");
  image.size = new globalThis.HSSize(18, 18);
  image.template = true;
  item.setIcon(image);
  item.setMenu([{ title: "A" }]);
  item.title = "T";
  const [state] = ctl.menubarItems;
  assert.equal(state.icon, image);
  assert.deepEqual(state.menu, [{ title: "A" }]);
  assert.equal(state.item.title, "T");
  item.destroy();
  assert.equal(state.destroyed, true);
  assert.equal(globalThis.HSImage.fromName("Nope"), null);
});

test("notifications are recorded when sent", () => {
  const { hs, ctl } = createHs();
  const notification = hs.notify.create({ title: "T", body: "B" });
  assert.deepEqual(ctl.notifications, []);
  notification.send();
  const [record] = ctl.notifications;
  assert.deepEqual(record.options, { title: "T", body: "B" });
  assert.deepEqual([record.title, record.body], ["T", "B"]);
  assert.equal(typeof record.click, "function");
});

test("files live in memory", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.fs.exists("/a/b"), false);
  assert.equal(hs.fs.read("/a/b", 0, 0), null);
  assert.equal(hs.fs.mkdir("/a"), true);
  assert.equal(hs.fs.write("/a/b", "hi"), true);
  assert.equal(hs.fs.read("/a/b", 0, 0), "hi");
  assert.equal(ctl.files.get("/a/b"), "hi");
  assert.deepEqual(ctl.dirs, ["/a"]);
  assert.equal(hs.fs.exists("/a"), true);
  ctl.home = "/elsewhere";
  assert.equal(hs.fs.homeDirectory(), "/elsewhere");
  assert.equal(hs.fs.urlFromPath("/a b"), "file:///a%20b");
  ctl.writeFails = true;
  assert.equal(hs.fs.write("/a/b", "no"), false);
  assert.equal(ctl.files.get("/a/b"), "hi");
});

test("a window shows a web view, relays messages and can be closed", () => {
  const { hs, ctl } = createHs();
  const got = [];
  let hidden = 0;
  const view = hs.ui
    .webview()
    .onMessage("name", (body) => got.push(body))
    .loadHTML("<p>");
  const window = hs.ui
    .window({ x: 0, y: 0, w: 1, h: 1 })
    .windowTitle("T")
    .allowResize(false)
    .miniaturizable(false)
    .webview(view)
    .onHide(() => hidden++);
  window.show();
  const [state] = ctl.windows;
  assert.equal(state.shown, true);
  assert.equal(state.view.html, "<p>");
  state.view.post("name", { a: 1 });
  assert.deepEqual(got, [{ a: 1 }]);
  state.userClose();
  assert.equal(hidden, 1);
  window.destroy();
  assert.equal(state.destroyed, true);
});

test("the screen and Hammerspoon's own app are available", () => {
  const { hs, ctl } = createHs();
  assert.ok(hs.screen.main().frame.w > 0);
  const own = hs.application.fromPID(hs.appinfo.pid);
  assert.equal(own.setFrontmost(false), true);
  assert.equal(ctl.frontmostRequests, 1);
});

test("removing a device that is not there throws, and leaves the others", () => {
  const { hs, ctl } = createHs();
  const gone = ctl.addAudioDevice({ name: "A" });
  const kept = ctl.addAudioDevice({ name: "B" });
  ctl.removeAudioDevice(gone);
  assert.throws(() => ctl.removeAudioDevice(gone), /'A' is not attached/);
  assert.deepEqual(hs.audiodevice.allOutputDevices(), [kept]);
});

test("what a spoon changes on a device emits events too, after the call", async () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const device = ctl.addAudioDevice({ name: "A", input: true, output: true });
  for (const event of ["dOut", "dIn"])
    hs.audiodevice.on(event, (d) => seen.push([event, d.name]));
  for (const event of ["vmout", "mout"])
    device.on(event, (value) => seen.push([event, value]));
  device.setDefaultOutputDevice();
  device.setDefaultInputDevice();
  device.volume = 0.2;
  device.muted = true;
  assert.deepEqual([device.volume, device.muted], [0.2, true]);
  assert.deepEqual(seen, []);
  await ctl.flush();
  const events = [
    ["dOut", "A"],
    ["dIn", "A"],
    ["vmout", 0.2],
    ["mout", true],
  ];
  assert.deepEqual(seen, events);

  device.setDefaultOutputDevice();
  device.volume = 0.2;
  await ctl.flush();
  assert.deepEqual(seen, events, "nothing changed, so nothing is emitted");
});

test("a device takes every event Hammerspoon 2 has, and tells when it is in use", () => {
  const { ctl } = createHs();
  const device = ctl.addAudioDevice({ name: "Mic", input: true });
  const types = fs.readFileSync(
    path.join(__dirname, "..", "types", "hammerspoon.d.ts"),
    "utf8",
  );
  const [, union] = /^type HSAudioDevicePropertyEvent = (.*);$/m.exec(types);
  for (const [, event] of union.matchAll(/"(\w+)"/g))
    device.on(event, () => {});
  const seen = [];
  device.on("inUse", (inUse) => seen.push(inUse));
  ctl.updateAudioDevice(device, { isInUse: true });
  assert.deepEqual(seen, [true]);
  assert.equal(device.isInUse, true);
});
