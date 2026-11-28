const { strict } = require("./strict.js");

/**
 * show() notifications can be clicked. create() ones cannot: in HS2
 * 1.0.0-beta.4 their callbacks never fire:
 * https://github.com/Hammerspoon/Hammerspoon2/issues/515
 */
function createNotify() {
  const notifications = [];
  const module = {
    show(title, body, callback) {
      const notificationId = `mock-${notifications.length + 1}`;
      notifications.push({
        title,
        body,
        click() {
          callback({
            actionIdentifier: "DEFAULT",
            notificationId,
            userInfo: {},
          });
        },
      });
    },
    create(options) {
      const notification = strict("HSNotification", {
        send() {
          const { title, body } = options;
          notifications.push({ title, body, options });
          return notification;
        },
      });
      return notification;
    },
  };
  return { module, ctl: { notifications } };
}

module.exports = { createNotify };
