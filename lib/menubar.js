const { strict } = require("./strict.js");

function createMenubar() {
  const menubarItems = [];
  const module = {
    create() {
      const record = { icon: null, menu: null, destroyed: false };
      let title = null;
      record.item = strict("HSMenuBarItem", {
        get title() {
          return title;
        },
        // HS2 1.0.0-beta.4 shows a null title as the text "null".
        set title(value) {
          title = String(value);
        },
        setIcon(icon) {
          record.icon = icon;
        },
        setMenu(menu) {
          record.menu = menu;
        },
        destroy() {
          record.destroyed = true;
        },
      });
      menubarItems.push(record);
      return record.item;
    },
  };
  return { module, ctl: { menubarItems } };
}

module.exports = { createMenubar };
