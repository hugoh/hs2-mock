const { strict } = require("./strict.js");

function createDialog() {
  const dialogs = [];
  const module = {
    dialog(message) {
      let onButton;
      const record = {
        message,
        informativeText: null,
        buttons: ["OK"],
        style: "informational",
        open: false,
        press(label) {
          const index = record.buttons.indexOf(label);
          if (!record.open || index < 0)
            throw new Error(`hs2-mock: '${label}' is not open to be pressed`);
          onButton?.(index);
          record.open = false;
        },
      };
      const set = (key) => (value) => {
        record[key] = value;
        return dialog;
      };
      const dialog = strict("HSUIDialog", {
        informativeText: set("informativeText"),
        buttons: set("buttons"),
        style: set("style"),
        onButton(callback) {
          onButton = callback;
          return dialog;
        },
        show() {
          record.open = true;
          return dialog;
        },
        close() {
          record.open = false;
        },
      });
      dialogs.push(record);
      return dialog;
    },
  };
  return { module, ctl: { dialogs } };
}

module.exports = { createDialog };
