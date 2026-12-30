const { createEmitter } = require("./emitter.js");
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

function createAudiodevice() {
  const devices = [];
  const emitters = new Map();
  const states = new Map();
  const system = createEmitter("hs.audiodevice", SYSTEM_EVENTS);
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
    const events = createEmitter("HSAudioDevice", DEVICE_EVENTS);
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
