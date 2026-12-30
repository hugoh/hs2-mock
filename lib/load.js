const fs = require("node:fs");
const path = require("node:path");

/** Stands in for the bindHotkeys() that hs.spoons.load() makes from `bindings`. */
function installBindHotkeys(spoon, name) {
  const bound = new Map();
  const release = (action) => {
    bound.get(action)?.destroy();
    bound.delete(action);
  };
  spoon.bindHotkeys = (mapping) => {
    for (const [action, spec] of Object.entries(mapping)) {
      if (!Object.hasOwn(spoon.bindings, action)) {
        throw new Error(`${name}.bindHotkeys(): no action '${action}'`);
      }
      release(action);
      if (!spec) continue;
      const [mods, key, message] = Array.isArray(spec)
        ? spec
        : [spec.mods, spec.key, spec.message];
      const binding = spoon.bindings[action];
      const callbacks =
        typeof binding === "function" ? { pressed: binding } : binding;
      const { pressed = null, released = null, repeat = null } = callbacks;
      const hotkey = globalThis.hs.hotkey.bind(
        mods,
        key,
        pressed,
        released,
        repeat,
      );
      if (typeof message === "string") hotkey.message = message;
      else if (message && callbacks.message)
        hotkey.message = `${name}: ${callbacks.message}`;
      bound.set(action, hotkey);
    }
    return spoon;
  };
  spoon.unbindHotkeys = (actions = [...bound.keys()]) => {
    for (const action of actions) release(action);
    return spoon;
  };
}

/**
 * Loads a spoon the way hs.spoons.load() does: its modules run afresh, spoon.json
 * metadata is set on the export, bindHotkeys() is made from `bindings`, then
 * init() is called.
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
  if (spoon.bindings) installBindHotkeys(spoon, name);
  spoon.init?.();
  return spoon;
}

module.exports = { loadSpoon };
