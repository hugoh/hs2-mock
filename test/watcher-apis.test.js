const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("a started path watcher hears changes under its path", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const watcher = hs.fs.createPathWatcher("/dir");
  assert.equal(
    watcher.setCallback((paths, flags) => seen.push([paths, flags])),
    watcher,
  );
  ctl.changePath("/dir/a");
  assert.equal(watcher.start(), watcher);
  ctl.changePath("/dir/a", ["itemCreated"]);
  ctl.changePath("/dir");
  ctl.changePath("/directory/a");
  watcher.stop();
  ctl.changePath("/dir/b");
  assert.deepEqual(seen, [
    [["/dir/a"], [["itemCreated"]]],
    [["/dir"], [["itemModified"]]],
  ]);
});

test("a path watcher expands ~ and can be destroyed", () => {
  const { hs, ctl } = createHs();
  let calls = 0;
  const watcher = hs.fs
    .createPathWatcher("~/dir")
    .setCallback(() => calls++)
    .start();
  ctl.changePath(`${ctl.home}/dir/a`);
  assert.equal(calls, 1);
  assert.deepEqual(
    ctl.pathWatchers.map(({ path, running }) => ({ path, running })),
    [{ path: "/Users/mock/dir", running: true }],
  );
  watcher.destroy();
  ctl.changePath("/Users/mock/dir/a");
  assert.equal(calls, 1);
  assert.equal(ctl.pathWatchers[0].running, false);
  assert.throws(() => watcher.start(), /destroyed/);
});

test("a menu bar item's title can have a colour", () => {
  const { hs, ctl } = createHs();
  const item = hs.menubar.create();
  assert.equal(item.titleColor, null);
  item.titleColor = HSColor.hex("#FF9500");
  assert.equal(ctl.menubarItems[0].titleColor.hex, "#FF9500");
});
