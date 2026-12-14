const { createEmitter } = require("./emitter.js");

const EVENTS = new Set(["interfaceStyle", "memoryPressure"]);

function createHostinfo(idleTime) {
  const events = createEmitter();
  const known = (event) => {
    if (!EVENTS.has(event))
      throw new Error(`hs2-mock: unknown hs.hostinfo event '${event}'`);
    return event;
  };
  let style = "light";
  const module = {
    interfaceStyle: () => style,
    idleTime,
    on: (event, listener) => events.on(known(event), listener),
    off: events.off,
  };
  const setInterfaceStyle = (value) => {
    style = value;
    events.emit("interfaceStyle", value);
  };
  return { module, ctl: { setInterfaceStyle } };
}

module.exports = { createHostinfo };
