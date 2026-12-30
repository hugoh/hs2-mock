const { createEmitter } = require("./emitter.js");

const EVENTS = [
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
];

function createPower() {
  const events = createEmitter("hs.power", EVENTS);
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
    on: events.on,
    off: events.off,
  };
  const ctl = {
    power: (event) => events.emit(event),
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
