const { element } = require("./ax.js");
const { createEmitter } = require("./emitter.js");
const { strict } = require("./strict.js");

function createApplication() {
  const apps = new Map();
  const killed = [];
  const events = createEmitter();
  let frontmost = null;

  const module = {
    matchingBundleID: (bundleID) => apps.get(bundleID) ?? null,
    frontmost: () => frontmost,
    on: events.on,
    off: events.off,
  };

  function addApp({
    bundleID,
    name = bundleID,
    allWindows = [],
    focusedWindow = null,
    mainWindow = null,
  }) {
    const axElement = element({ role: "AXApplication" });
    const app = strict("HSApplication", {
      bundleID,
      name,
      allWindows,
      focusedWindow,
      mainWindow,
      axElement: () => axElement,
      get isActive() {
        return frontmost === app;
      },
      kill() {
        killed.push(bundleID);
        apps.delete(bundleID);
        return true;
      },
    });
    apps.set(bundleID, app);
    return app;
  }

  function activate(bundleID) {
    frontmost =
      apps.get(bundleID) ?? addApp({ bundleID, name: bundleID ?? "unbundled" });
    events.emit("didActivate", frontmost);
  }

  return { module, ctl: { addApp, activate, killed } };
}

module.exports = { createApplication };
