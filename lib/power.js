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
  const module = {
    on: (event, listener) => events.on(known(event), listener),
    off: events.off,
  };
  return { module, ctl: { power: (event) => events.emit(known(event)) } };
}

module.exports = { createPower };
