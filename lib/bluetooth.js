const { createEmitter } = require("./emitter.js");
const { strict } = require("./strict.js");

const EVENTS = ["connected", "disconnected", "powerChanged", "discovered"];
const OFF = "hs.bluetooth.scan(): Bluetooth is turned off";

/** hs.bluetooth BLE scanning. A scan always ends: after `seconds`, 10 by default. */
function createBluetooth(timer) {
  const events = createEmitter("hs.bluetooth", EVENTS);
  const peripherals = new Map();
  const scans = [];
  let powered = true;
  let active = null;

  function end(error) {
    const scan = active;
    if (!scan) return;
    active = null;
    scan.timer.stop();
    scan.record.done = true;
    if (error) scan.reject(new Error(error));
    else scan.resolve([...scan.found.values()]);
  }

  const module = {
    scan({ seconds = 10, allowDuplicates = false } = {}) {
      if (active)
        return Promise.reject(
          new Error("hs.bluetooth.scan(): a scan is already running"),
        );
      if (!powered) return Promise.reject(new Error(OFF));
      const record = { seconds, allowDuplicates, done: false };
      scans.push(record);
      return new Promise((resolve, reject) => {
        active = { record, resolve, reject, found: new Map() };
        active.timer = timer.doAfter(seconds, () => end());
      });
    },
    stopScan: () => end(),
    get isScanning() {
      return active !== null;
    },
    on: events.on,
    off: events.off,
  };

  function peripheral(identifier) {
    let entry = peripherals.get(identifier);
    if (!entry) {
      const state = { name: null, rssi: null, advertisement: null };
      entry = {
        state,
        object: strict("HSBluetoothPeripheral", {
          identifier,
          get name() {
            return state.name;
          },
          get rssi() {
            return state.rssi;
          },
          get advertisement() {
            return state.advertisement;
          },
        }),
      };
      peripherals.set(identifier, entry);
    }
    return entry;
  }

  /** An advertisement. Returns false when no scan was there to hear it. */
  function discover({ identifier, name = null, localName = name, rssi }) {
    if (!active) return false;
    const { state, object } = peripheral(identifier);
    state.name = name;
    // 127 means CoreBluetooth has no reading: HS2 keeps the last one.
    if (rssi !== 127) state.rssi = rssi;
    state.advertisement = { localName };
    const repeat = active.found.has(identifier);
    active.found.set(identifier, object);
    if (!repeat || active.record.allowDuplicates)
      events.emit("discovered", object);
    return true;
  }

  function setBluetooth(on) {
    powered = on;
    if (!on) end(OFF);
    events.emit("powerChanged", on);
  }

  return { module, ctl: { scans, discover, setBluetooth } };
}

module.exports = { createBluetooth };
