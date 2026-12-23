const { strict } = require("./strict.js");

function createMenubar() {
  const menubarItems = [];
  const module = {
    create(hidden = false) {
      let onClick = null;
      const record = {
        icon: null,
        titleColor: null,
        menu: null,
        tooltip: null,
        destroyed: false,
        visible: !hidden,
        click(button = "left") {
          if (!onClick) throw new Error("hs2-mock: no click callback is set");
          onClick(button, []);
        },
      };
      let title = null;
      record.item = strict("HSMenuBarItem", {
        get title() {
          return title;
        },
        // HS2 1.0.0-beta.4 shows a null title as the text "null".
        set title(value) {
          title = String(value);
        },
        get titleColor() {
          return record.titleColor;
        },
        set titleColor(color) {
          record.titleColor = color;
        },
        setIcon(icon) {
          record.icon = icon;
        },
        setTooltip(tooltip) {
          record.tooltip = tooltip;
        },
        setClickCallback(callback) {
          onClick = callback;
        },
        setMenu(menu) {
          record.menu = menu;
        },
        hide() {
          record.visible = false;
        },
        show() {
          record.visible = true;
        },
        isVisible() {
          return record.visible;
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
