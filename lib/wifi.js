const { createEmitter } = require("./emitter.js");

const EVENTS = [
  "powerChange",
  "ssidChange",
  "bssidChange",
  "countryCodeChange",
  "linkChange",
  "linkQualityChange",
  "modeChange",
  "scanCacheUpdated",
];

/** @param {() => string | null} ssid the current network */
function createWifi(ssid) {
  const events = createEmitter("hs.wifi", EVENTS);
  const module = {
    currentNetwork: () => ssid(),
    on: events.on,
    off: events.off,
  };
  const wifi = (event) => events.emit(event, { interface: "en0" });
  return { module, ctl: { wifi } };
}

module.exports = { createWifi };
