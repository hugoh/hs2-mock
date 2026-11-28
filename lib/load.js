const fs = require("node:fs");
const path = require("node:path");

/**
 * Loads a spoon the way hs.spoons.load() does: its modules run afresh, spoon.json
 * metadata is set on the export, then init() is called.
 * @param {string} dir the spoon's directory
 * @param {object} hs the mock to install as the `hs` global
 */
function loadSpoon(dir, hs) {
  const root = fs.realpathSync(dir);
  for (const file of Object.keys(require.cache)) {
    if (file.startsWith(root + path.sep)) delete require.cache[file];
  }
  Object.assign(globalThis, { hs });
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "spoon.json"), "utf8"),
  );
  const spoon = require(path.join(root, "init.js"));
  const { name, author, version, description } = manifest;
  Object.assign(spoon, { name, author, version, description });
  spoon.init?.();
  return spoon;
}

module.exports = { loadSpoon };
