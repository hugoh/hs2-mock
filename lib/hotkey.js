const { strict } = require("./strict.js");

function createHotkey() {
  const hotkeys = [];

  const module = {
    create(mods, key, onPressed, onReleased = null, onRepeat = null) {
      let enabled = false;
      const hotkey = strict("HSHotkey", {
        mods,
        key,
        onPressed,
        onReleased,
        onRepeat,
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

  module.bind = (mods, key, onPressed, onReleased, onRepeat) => {
    const hotkey = module.create(mods, key, onPressed, onReleased, onRepeat);
    hotkey.enable();
    return hotkey;
  };

  return { module, ctl: { hotkeys } };
}

module.exports = { createHotkey };
