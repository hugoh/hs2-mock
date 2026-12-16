const { strict } = require("./strict.js");

function createNotify() {
  const notifications = [];
  const nextId = () => `mock-${notifications.length + 1}`;

  const record = (title, body, callback, { identifier, actions, ...rest }) => {
    const known = new Set(["DEFAULT", ...actions.map((a) => a.identifier)]);
    const note = {
      title,
      body,
      withdrawn: false,
      click(actionIdentifier = "DEFAULT") {
        if (note.withdrawn)
          throw new Error("hs2-mock: the notification was withdrawn");
        if (!known.has(actionIdentifier))
          throw new Error(
            `hs2-mock: '${actionIdentifier}' is not an action of this notification`,
          );
        callback?.({
          actionIdentifier,
          notificationId: identifier,
          userInfo: rest.userInfo ?? {},
        });
      },
      ...(rest.options && { options: rest.options }),
    };
    notifications.push(note);
    return note;
  };

  const module = {
    show(title, body, callback) {
      record(title, body, callback, { identifier: nextId(), actions: [] });
    },
    create(options) {
      const identifier = `mock-${notifications.length + 1}`;
      let sent = null;
      const notification = strict("HSNotification", {
        identifier,
        send() {
          sent = record(options.title, options.body, options.callback, {
            identifier,
            actions: options.actions ?? [],
            userInfo: options.userInfo,
            options,
          });
          return notification;
        },
        withdraw() {
          if (sent) sent.withdrawn = true;
        },
      });
      return notification;
    },
  };
  return { module, ctl: { notifications } };
}

module.exports = { createNotify };
