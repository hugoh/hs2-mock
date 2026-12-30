// Compares the mock with the vendored hammerspoon.d.ts, member by member.
const fs = require("node:fs");
const path = require("node:path");
const { createHs } = require("..");
const { declarations } = require("../lib/dts.js");
const { recognized } = require("../lib/ocr.js");

const TYPES = path.join(__dirname, "..", "types", "hammerspoon.d.ts");
// Classes of node:sqlite, which hammerspoon.d.ts also declares.
const NODE_CLASSES = new Set([
  "DatabaseSync",
  "StatementSync",
  "StatementSyncIterator",
]);

/** @returns {[string, object][]} one or more samples of each object mocked, by type */
function mockedObjects() {
  const { hs, ctl } = createHs();
  const { HSColor, HSImage, HSSize } = globalThis;
  ctl.images.add("a");
  let peripheral;
  hs.bluetooth.on("discovered", (found) => {
    peripheral = found;
  });
  hs.bluetooth.scan();
  ctl.discover({ identifier: "a", rssi: -1 });
  hs.bluetooth.stopScan();
  const element = ctl.element({ role: "AXWindow" });
  const text = recognized([{ text: "a" }]);
  return [
    ["HSApplication", ctl.addApp({ bundleID: "a" })],
    ["HSApplication", hs.application.fromPID(hs.appinfo.pid)],
    ["HSAudioDevice", ctl.addAudioDevice({ name: "a" })],
    ["HSAXElement", element],
    ["HSBluetoothPeripheral", peripheral],
    ["HSChooser", hs.chooser.create()],
    ["HSColor", HSColor],
    ["HSHotkey", hs.hotkey.create([], "a", () => {}, null, null)],
    ["HSImage", HSImage],
    ["HSImage", HSImage.fromName("a")],
    ["HSImage", HSImage.fromSymbol("a")],
    ["HSImage", HSImage.fromAppBundle("a")],
    ["HSMenuBarItem", hs.menubar.create()],
    ["HSNotification", hs.notify.create({ title: "a" })],
    ["HSOCRObservation", text.observations[0]],
    ["HSOCRResult", text],
    ["HSPathWatcher", hs.fs.createPathWatcher("/a")],
    ["HSScreen", hs.screen.main()],
    ["HSSize", new HSSize(1, 1)],
    ["HSTask", hs.task.create("/bin/true", [], null, null, null)],
    ["HSTimer", hs.timer.doEvery(1, () => {})],
    ["HSUIAlert", hs.ui.alert("a")],
    ["HSUIDialog", hs.ui.dialog("a")],
    ["HSUIWindow", hs.ui.window({})],
    ["HSWebSocket", hs.http.openWebSocket("ws://a")],
    ["HSWindow", ctl.window(element)],
    ["UIWebView", hs.ui.webview()],
  ];
}

/**
 * @typedef {{ name: string, members: { name: string, mocked: boolean }[] }} Item
 * @returns {{ modules: Item[], objects: Item[] }} sorted by name, as are the members
 */
function coverage() {
  const api = declarations(TYPES);
  const mocked = new Map();
  const add = (name, object) => {
    const members = mocked.get(name) ?? new Set();
    for (const key of Object.keys(object)) members.add(key);
    mocked.set(name, members);
  };
  const { hs } = createHs();
  for (const [name, module] of Object.entries(hs)) add(`hs.${name}`, module);
  for (const [name, object] of mockedObjects()) add(name, object);

  const items = (names) =>
    names.sort().map((name) => ({
      name,
      members: [...api.get(name)]
        .filter((member) => !api.has(`${name}.${member}`))
        .sort()
        .map((member) => ({
          name: member,
          mocked: mocked.get(name)?.has(member) ?? false,
        })),
    }));
  const classes = [
    ...fs.readFileSync(TYPES, "utf8").matchAll(/^declare class (\w+)/gm),
  ].map(([, name]) => name);
  return {
    modules: items([...api.keys()].filter((name) => /^hs(\.|$)/.test(name))),
    objects: items(classes.filter((name) => !NODE_CLASSES.has(name))),
  };
}

module.exports = { coverage, mockedObjects };
