const { createEmitter } = require("./emitter.js");

const EVENTS = ["interfaceStyle", "memoryPressure"];

function createHostinfo(idleTime) {
  const events = createEmitter("hs.hostinfo", EVENTS);
  let style = "light";
  const module = {
    interfaceStyle: () => style,
    idleTime,
    on: events.on,
    off: events.off,
  };
  const setInterfaceStyle = (value) => {
    style = value;
    events.emit("interfaceStyle", value);
  };
  return { module, ctl: { setInterfaceStyle } };
}

module.exports = { createHostinfo };
