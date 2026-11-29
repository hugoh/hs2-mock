const { strict } = require("./strict.js");

function createUi() {
  const alerts = [];
  const shownAlerts = [];
  const openedURLs = [];
  const ui = {
    alert(message) {
      const record = { message, duration: 5, closed: false };
      const alert = strict("HSUIAlert", {
        duration(seconds) {
          record.duration = seconds;
          return alert;
        },
        show() {
          alerts.push(message);
          shownAlerts.push(record);
          return alert;
        },
        close() {
          record.closed = true;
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
  return { ui, urlevent, ctl: { alerts, shownAlerts, openedURLs } };
}

module.exports = { createUi };
