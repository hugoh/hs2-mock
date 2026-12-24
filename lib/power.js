const { createEmitter } = require("./emitter.js");

const EVENTS = new Set([
  "screensDidSleep",
  "screensDidWake",
  "screensDidLock",
  "screensDidUnlock",
  "screensaverDidStart",
  "screensaverDidStop",
  "screensaverWillStop",
  "systemWillSleep",
  "systemDidWake",
  "systemWillPowerOff",
  "sessionDidBecomeActive",
  "sessionDidResignActive",
  "change",
]);

function createPower() {
  const events = createEmitter();
  const known = (event) => {
    if (!EVENTS.has(event))
      throw new Error(`hs2-mock: unknown hs.power event '${event}'`);
    return event;
  };
  let locks = 0;
  let assertions = [];
  let screenLocked = false;
  const module = {
    currentAssertions: () => [...assertions],
    get isScreenLocked() {
      return screenLocked;
    },
    lockScreen() {
      locks++;
    },
    on: (event, listener) => events.on(known(event), listener),
    off: events.off,
  };
  const ctl = {
    power: (event) => events.emit(known(event)),
    get assertions() {
      return assertions;
    },
    set assertions(value) {
      assertions = value;
    },
    get screenLocked() {
      return screenLocked;
    },
    set screenLocked(value) {
      screenLocked = value;
    },
    get locks() {
      return locks;
    },
  };
  return { module, ctl };
}

module.exports = { createPower };
