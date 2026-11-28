const { strict } = require("./strict.js");

function createMenubar() {
  const menubarItems = [];
  const module = {
    create() {
      const record = { icon: null, menu: null, destroyed: false };
      record.item = strict("HSMenuBarItem", {
        title: null,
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
