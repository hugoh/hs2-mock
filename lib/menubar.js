const { strict } = require("./strict.js");

/** HS2 takes a null or undefined string as none, and converts anything else. */
const optionalString = (value) => (value == null ? null : String(value));

function createMenubar() {
  const menubarItems = [];
  const module = {
    create(hidden = false, autosaveName = null) {
      let onClick = null;
      const record = {
        autosaveName: optionalString(autosaveName) || null,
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
        set title(value) {
          title = optionalString(value);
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
          record.tooltip = optionalString(tooltip);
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
