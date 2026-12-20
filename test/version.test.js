const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8").trim();

test("package.json names the Hammerspoon 2 release the types come from", () => {
  const { hs2 } = JSON.parse(read("package.json"));
  assert.equal(hs2, read("types/VERSION"));
});

test("the README names the Hammerspoon 2 release the types come from", () => {
  assert.ok(read("README.md").includes(`\`${read("types/VERSION")}\``));
});
