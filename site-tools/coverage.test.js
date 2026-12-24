const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHs } = require("..");
const { coverage, mockedObjects } = require("./coverage.js");

const { modules, objects } = coverage();
const find = (list, name) => list.find((item) => item.name === name);
const mocked = (item) =>
  item.members.filter((m) => m.mocked).map((m) => m.name);

test("a module lists its mocked and missing members", () => {
  const power = find(modules, "hs.power");
  assert.ok(mocked(power).includes("lockScreen"));
  assert.ok(power.members.some((m) => m.name === "thermalState" && !m.mocked));
});

test("every mocked module member is counted", () => {
  const { hs } = createHs();
  for (const [name, module] of Object.entries(hs))
    assert.deepEqual(
      mocked(find(modules, `hs.${name}`)),
      Object.keys(module).sort(),
    );
});

test("a module the mock lacks is listed with nothing mocked", () => {
  const pasteboard = find(modules, "hs.pasteboard");
  assert.ok(pasteboard.members.length > 0);
  assert.deepEqual(mocked(pasteboard), []);
});

test("hs lists its own members, not its modules", () => {
  const names = find(modules, "hs").members.map((m) => m.name);
  assert.ok(names.includes("reload"));
  assert.ok(!names.includes("appinfo"));
});

test("an object lists its mocked and missing members", () => {
  const item = find(objects, "HSMenuBarItem");
  assert.ok(mocked(item).includes("setMenu"));
  assert.ok(mocked(item).length < item.members.length);
});

test("static and instance members count towards the same object", () => {
  const names = mocked(find(objects, "HSImage"));
  assert.ok(names.includes("fromName"));
  assert.ok(names.includes("template"));
});

test("objects are Hammerspoon's classes, without option bags or Node's", () => {
  assert.deepEqual(mocked(find(objects, "HSCanvas")), []);
  for (const name of ["HSNotificationOptions", "DatabaseSync", "hs.power"])
    assert.equal(find(objects, name), undefined);
});

test("mockedObjects() has a sample of every object the mock creates", () => {
  const lib = path.join(__dirname, "..", "lib");
  const created = fs
    .readdirSync(lib)
    .flatMap((file) => [
      ...fs
        .readFileSync(path.join(lib, file), "utf8")
        .matchAll(/\bstrict\(\s*"(\w+)"/g),
    ])
    .map(([, name]) => name);
  assert.ok(created.includes("HSMenuBarItem"));
  const sampled = new Set(mockedObjects().map(([name]) => name));
  assert.deepEqual(
    created.filter((name) => !sampled.has(name)),
    [],
  );
});
