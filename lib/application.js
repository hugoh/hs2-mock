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
  const apps = new Set();
  const running = (matches) => [...apps].find(matches) ?? null;
  const withID = (bundleID) => running((app) => app.bundleID === bundleID);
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
      pid === ownPID ? self : running((app) => app.pid === pid),
    async launchOrFocus(bundleID) {
      launched.push(bundleID);
      return true;
    },
    matchingBundleID: withID,
    frontmost: () => frontmost,
    on: events.on,
    off: events.off,
  };

  function remove(app) {
    apps.delete(app);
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
        if (!apps.has(app)) return false;
        killed.push(bundleID);
        remove(app);
        setImmediate(() => events.emit("didTerminate", app));
        return true;
      },
    });
    apps.add(app);
    return app;
  }

  function launch(options) {
    const app = addApp(options);
    events.emit("didLaunch", app);
    return app;
  }

  function quit(bundleID) {
    const app = withID(bundleID);
    if (!app) throw new Error(`hs2-mock: ${bundleID} is not running`);
    remove(app);
    events.emit("didTerminate", app);
  }

  function activate(bundleID) {
    const previous = frontmost;
    frontmost =
      withID(bundleID) ?? addApp({ bundleID, name: bundleID ?? "unbundled" });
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
