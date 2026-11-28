const { createEmitter } = require("./emitter.js");

function createDistributedNotifications() {
  const events = createEmitter();
  const module = { on: events.on, off: events.off };
  const notify = (name, object = null, userInfo = {}) =>
    events.emit(name, object, userInfo);
  return { module, ctl: { notify } };
}

module.exports = { createDistributedNotifications };
