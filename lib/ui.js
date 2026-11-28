const { strict } = require("./strict.js");

function createUi() {
  const alerts = [];
  const openedURLs = [];
  const ui = {
    alert(message) {
      const alert = strict("HSUIAlert", {
        show() {
          alerts.push(message);
          return alert;
        },
      });
      return alert;
    },
  };
  const urlevent = {
    openURL(url) {
      openedURLs.push(url);
      return true;
    },
  };
  return { ui, urlevent, ctl: { alerts, openedURLs } };
}

module.exports = { createUi };
