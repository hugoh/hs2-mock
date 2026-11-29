const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("launching and quitting apps emits their events", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  hs.application.on("didLaunch", (app) => seen.push(["launch", app.bundleID]));
  hs.application.on("didTerminate", (app) => seen.push(["quit", app.bundleID]));
  const app = ctl.launch({ bundleID: "a", name: "A" });
  assert.equal(hs.application.matchingBundleID("a"), app);
  ctl.quit("a");
  assert.equal(hs.application.matchingBundleID("a"), null);
  assert.deepEqual(seen, [
    ["launch", "a"],
    ["quit", "a"],
  ]);
});

test("an app can have a given accessibility tree", () => {
  const { hs, ctl } = createHs();
  const tree = ctl.element({
    role: "AXApplication",
    title: "Dock",
    elementDescription: "d",
    position: { x: 1, y: 2 },
    size: { w: 3, h: 4 },
  });
  const dock = ctl.addApp({ bundleID: "com.apple.dock", axElement: tree });
  assert.equal(hs.ax.applicationElement(dock), tree);
  assert.deepEqual(
    [tree.title, tree.elementDescription, tree.position, tree.size],
    ["Dock", "d", { x: 1, y: 2 }, { w: 3, h: 4 }],
  );
});

test("app icons load unless marked missing", () => {
  const { ctl } = createHs();
  const icon = HSImage.fromAppBundle("a");
  icon.size = new HSSize(19, 19);
  assert.equal(icon.name, "a");
  ctl.missingIcons.add("b");
  assert.equal(HSImage.fromAppBundle("b"), null);
});

test("menu bar items keep a tooltip and can be clicked", () => {
  const { hs, ctl } = createHs();
  const item = hs.menubar.create();
  let clicks = 0;
  item.setTooltip("tip");
  item.setClickCallback(() => clicks++);
  const [record] = ctl.menubarItems;
  record.click();
  assert.equal(record.tooltip, "tip");
  assert.equal(clicks, 1);
  item.setClickCallback(null);
  assert.throws(() => record.click(), /no click callback/);
});
