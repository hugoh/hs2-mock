function createUserdefaults() {
  const defaults = new Map();
  const module = {
    get: (key) =>
      defaults.has(key) ? structuredClone(defaults.get(key)) : null,
    set(key, value) {
      defaults.set(key, structuredClone(value));
    },
    clear: (key) => defaults.delete(key),
  };
  return { module, ctl: { defaults } };
}

module.exports = { createUserdefaults };
