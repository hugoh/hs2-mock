/**
 * @param {string} [label] whose events they are, for errors
 * @param {string[]} [known] the only events there are; any name will do without it
 */
function createEmitter(label, known) {
  const listeners = new Map();
  const of = (event) => listeners.get(event) ?? [];
  const check = (method, event) => {
    if (known && !known.includes(event))
      throw new Error(`${label}.${method}(): unknown event '${event}'`);
  };
  return {
    on(event, listener) {
      check("on", event);
      listeners.set(event, [...of(event), listener]);
    },
    off(event, listener) {
      listeners.set(
        event,
        of(event).filter((l) => l !== listener),
      );
    },
    emit(event, ...args) {
      check("emit", event);
      for (const listener of of(event)) listener(...args);
    },
    count: () => [...listeners.values()].flat().length,
  };
}

module.exports = { createEmitter };
