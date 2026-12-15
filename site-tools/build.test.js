const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const SITE = path.join(__dirname, "..", "site");

test("builds the guide from the README and the API from index.d.ts", () => {
  execFileSync(process.execPath, [path.join(__dirname, "build.js")], {
    stdio: "pipe",
  });
  const read = (file) => fs.readFileSync(path.join(SITE, file), "utf8");
  const guide = read("index.html");
  const api = read("api/index.html");

  assert.ok(guide.includes("A strict mock of the"));
  assert.match(guide, /href="?(\.\/)?api\/"?/);
  assert.ok(!guide.includes('href="index.d.ts"'));

  for (const [kind, id] of [
    ["func", "createHs"],
    ["func", "loadSpoon"],
    ["meth", "advance"],
    ["var", "killed"],
    ["type", "AppOptions"],
  ]) {
    assert.match(
      api,
      new RegExp(`<h3 id="?${id}"?><span class="badge badge-${kind}">`),
    );
  }
  assert.match(api, /<a href="#AppOptions">AppOptions<\/a>/);
  assert.match(api, /class="language-ts highlight"/);
});
