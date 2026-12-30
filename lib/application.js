const { element } = require("./ax.js");
const { createEmitter } = require("./emitter.js");
const { strict } = require("./strict.js");

const EVENTS = [
  "willLaunch",
  "didLaunch",
  "didTerminate",
  "didHide",
  "didUnhide",
  "didActivate",
  "didDeactivate",
  "didChangeActivationPolicy",
];

function createApplication() {
  const apps = new Map();
  const killed = [];
  const launched = [];
  const activations = [];
  const ownPID = 4242;
  let nextPID = ownPID + 1;
  let frontmostRequests = 0;
  const events = createEmitter("hs.application", EVENTS);
  let frontmost = null;

  const self = strict("HSApplication", {
    setFrontmost() {
      frontmostRequests++;
      return true;
    },
  });

  const module = {
    fromPID: (pid) =>
      pid === ownPID
        ? self
        : ([...apps.values()].find((app) => app.pid === pid) ?? null),
    async launchOrFocus(bundleID) {
      launched.push(bundleID);
      return true;
    },
    matchingBundleID: (bundleID) => apps.get(bundleID) ?? null,
    frontmost: () => frontmost,
    on: events.on,
    off: events.off,
  };

  function remove(app) {
    apps.delete(app.bundleID);
    if (frontmost === app) frontmost = null;
  }

  function addApp({
    bundleID,
    pid = nextPID++,
    name = bundleID,
    allWindows = [],
    focusedWindow = null,
    mainWindow = null,
    axElement = element({ role: "AXApplication" }),
  }) {
    const app = strict("HSApplication", {
      bundleID,
      pid,
      name,
      allWindows,
      focusedWindow,
      mainWindow,
      axElement: () => axElement,
      get isActive() {
        return frontmost === app;
      },
      activate(allWindows = false) {
        activations.push({ bundleID, allWindows });
        return true;
      },
      kill() {
        if (apps.get(bundleID) !== app) return false;
        killed.push(bundleID);
        remove(app);
        setImmediate(() => events.emit("didTerminate", app));
        return true;
      },
    });
    apps.set(bundleID, app);
    return app;
  }

  function launch(options) {
    const app = addApp(options);
    events.emit("didLaunch", app);
    return app;
  }

  function quit(bundleID) {
    const app = apps.get(bundleID);
    if (!app) throw new Error(`hs2-mock: ${bundleID} is not running`);
    remove(app);
    events.emit("didTerminate", app);
  }

  function activate(bundleID) {
    const previous = frontmost;
    frontmost =
      apps.get(bundleID) ?? addApp({ bundleID, name: bundleID ?? "unbundled" });
    if (previous && previous !== frontmost)
      events.emit("didDeactivate", previous);
    events.emit("didActivate", frontmost);
  }

  const ctl = {
    addApp,
    launch,
    quit,
    activate,
    activations,
    killed,
    launched,
    get frontmostRequests() {
      return frontmostRequests;
    },
  };
  return { module, appinfo: { pid: ownPID }, ctl };
}

module.exports = { createApplication };
