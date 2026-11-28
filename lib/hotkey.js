const { strict } = require("./strict.js");

function createHotkey() {
  const hotkeys = [];

  const module = {
    create(mods, key, onPressed) {
      let enabled = false;
      const hotkey = strict("HSHotkey", {
        mods,
        key,
        onPressed,
        message: null,
        enable() {
          enabled = true;
          return true;
        },
        disable() {
          enabled = false;
        },
        isEnabled: () => enabled,
        destroy() {
          enabled = false;
          const index = hotkeys.indexOf(hotkey);
          if (index >= 0) hotkeys.splice(index, 1);
        },
      });
      hotkeys.push(hotkey);
      return hotkey;
    },
  };

  module.bind = (mods, key, onPressed) => {
    const hotkey = module.create(mods, key, onPressed);
    hotkey.enable();
    return hotkey;
  };

  return { module, ctl: { hotkeys } };
}

module.exports = { createHotkey };
