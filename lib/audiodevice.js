const { strict } = require("./strict.js");

const SYSTEM_EVENTS = ["dOut", "dIn", "dSErr", "dev+", "dev-"];
const DEVICE_EVENTS = [
  "vmout",
  "vmin",
  "mout",
  "min",
  "rate",
  "dsout",
  "dsin",
  "balance",
  "inUse",
  "jack",
  "config",
];
const DEFAULT_EVENTS = { output: "dOut", input: "dIn" };
const CHANGE_EVENTS = { volume: "vmout", muted: "mout", isInUse: "inUse" };

/** Listeners by event, as HS2's watcher emitters keep them. */
function createListeners(label, known) {
  const listeners = new Set();
  return {
    on(event, listener) {
      if (!known.includes(event))
        throw new Error(`${label}.on(): unknown event '${event}'`);
      listeners.add({ event, listener });
    },
    off(event, listener) {
      for (const entry of listeners)
        if (entry.event === event && entry.listener === listener)
          listeners.delete(entry);
    },
    emit(event, value) {
      for (const entry of [...listeners])
        if (entry.event === event) entry.listener(value);
    },
    count: () => listeners.size,
  };
}

function createAudiodevice() {
  const devices = [];
  const emitters = new Map();
  const states = new Map();
  const system = createListeners("hs.audiodevice", SYSTEM_EVENTS);
  const defaults = { output: null, input: null };
  let nextID = 1;

  const module = {
    allOutputDevices: () => devices.filter((d) => d.isOutput),
    allInputDevices: () => devices.filter((d) => d.isInput),
    defaultOutputDevice: () => defaults.output,
    defaultInputDevice: () => defaults.input,
    on: system.on,
    off: system.off,
  };

  function addAudioDevice({
    name,
    uid = name,
    input = false,
    output = !input,
    volume = 0.5,
    muted = false,
    isInUse = false,
  }) {
    const events = createListeners("HSAudioDevice", DEVICE_EVENTS);
    const state = { volume, muted };
    const change = (key, value) => {
      if (state[key] === value) return;
      state[key] = value;
      setImmediate(() => events.emit(CHANGE_EVENTS[key], value));
    };
    const device = strict("HSAudioDevice", {
      id: nextID++,
      name,
      uid,
      isInput: input,
      isOutput: output,
      get volume() {
        return state.volume;
      },
      set volume(value) {
        change("volume", value);
      },
      get muted() {
        return state.muted;
      },
      set muted(value) {
        change("muted", value);
      },
      isInUse,
      setDefaultOutputDevice() {
        return makeDefault("output", device);
      },
      setDefaultInputDevice() {
        return makeDefault("input", device);
      },
      on: events.on,
      off: events.off,
    });
    emitters.set(device, events);
    states.set(device, state);
    devices.push(device);
    system.emit("dev+", device);
    return device;
  }

  function removeAudioDevice(device) {
    const index = devices.indexOf(device);
    if (index < 0)
      throw new Error(`hs2-mock: '${device.name}' is not attached`);
    devices.splice(index, 1);
    for (const direction of ["output", "input"])
      if (defaults[direction] === device) defaults[direction] = null;
    system.emit("dev-", {
      id: device.id,
      uid: device.uid,
      name: device.name,
    });
  }

  function setDefaultAudioDevice(direction, device) {
    defaults[direction] = device;
    system.emit(DEFAULT_EVENTS[direction], device);
  }

  /** What a spoon asks of a device: the event comes once the call has returned. */
  function makeDefault(direction, device) {
    if (defaults[direction] !== device) {
      defaults[direction] = device;
      setImmediate(() => system.emit(DEFAULT_EVENTS[direction], device));
    }
    return true;
  }

  function updateAudioDevice(device, changes) {
    for (const [key, value] of Object.entries(changes)) {
      const state = states.get(device);
      if (Object.hasOwn(state, key)) state[key] = value;
      else device[key] = value;
      if (CHANGE_EVENTS[key])
        emitters.get(device).emit(CHANGE_EVENTS[key], value);
    }
  }

  const audioListeners = () =>
    [system, ...emitters.values()].reduce((n, e) => n + e.count(), 0);

  return {
    module,
    ctl: {
      addAudioDevice,
      removeAudioDevice,
      setDefaultAudioDevice,
      updateAudioDevice,
      audioListeners,
    },
  };
}

module.exports = { createAudiodevice };
