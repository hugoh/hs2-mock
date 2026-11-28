const { createApplication } = require("./lib/application.js");
const { createAx } = require("./lib/ax.js");
const { createHotkey } = require("./lib/hotkey.js");
const { loadSpoon } = require("./lib/load.js");
const { strict } = require("./lib/strict.js");
const { createTimer } = require("./lib/timer.js");
const { createUi } = require("./lib/ui.js");

/**
 * A fresh strict mock of the Hammerspoon 2 `hs` global, and the test controls.
 */
function createHs() {
  const timer = createTimer();
  const application = createApplication();
  const hotkey = createHotkey();
  const ax = createAx();
  const ui = createUi();
  const ctl = {
    ...timer.ctl,
    ...application.ctl,
    ...hotkey.ctl,
    ...ax.ctl,
    ...ui.ctl,
    accessibility: true,
  };
  const modules = {
    application: application.module,
    ax: ax.module,
    hotkey: hotkey.module,
    permissions: { checkAccessibility: () => ctl.accessibility },
    timer: timer.module,
    ui: ui.ui,
    urlevent: ui.urlevent,
  };
  for (const [name, module] of Object.entries(modules))
    modules[name] = strict(`hs.${name}`, module);
  return { hs: strict("hs", modules), ctl };
}

module.exports = { createHs, loadSpoon };
