const { createApplication } = require("./lib/application.js");
const { createHotkey } = require("./lib/hotkey.js");
const { loadSpoon } = require("./lib/load.js");
const { strict } = require("./lib/strict.js");
const { createTimer } = require("./lib/timer.js");

/**
 * A fresh strict mock of the Hammerspoon 2 `hs` global, and the test controls.
 */
function createHs() {
  const timer = createTimer();
  const application = createApplication();
  const hotkey = createHotkey();
  const ctl = {
    ...timer.ctl,
    ...application.ctl,
    ...hotkey.ctl,
    accessibility: true,
  };
  const modules = {
    application: application.module,
    hotkey: hotkey.module,
    permissions: { checkAccessibility: () => ctl.accessibility },
    timer: timer.module,
  };
  for (const [name, module] of Object.entries(modules))
    modules[name] = strict(`hs.${name}`, module);
  return { hs: strict("hs", modules), ctl };
}

module.exports = { createHs, loadSpoon };
