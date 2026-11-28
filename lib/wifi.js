const { createEmitter } = require("./emitter.js");

const EVENTS = new Set([
  "powerChange",
  "ssidChange",
  "bssidChange",
  "countryCodeChange",
  "linkChange",
  "linkQualityChange",
  "modeChange",
  "scanCacheUpdated",
]);

/** @param {() => string | null} ssid the current network */
function createWifi(ssid) {
  const events = createEmitter();
  const known = (event) => {
    if (!EVENTS.has(event))
      throw new Error(`hs2-mock: unknown hs.wifi event '${event}'`);
    return event;
  };
  const module = {
    currentNetwork: () => ssid(),
    on: (event, listener) => events.on(known(event), listener),
    off: events.off,
  };
  const wifi = (event) => events.emit(known(event), { interface: "en0" });
  return { module, ctl: { wifi } };
}

module.exports = { createWifi };
