const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("a task reports its output, then its exit, after start() returns", async () => {
  const { hs, ctl } = createHs();
  const seen = [];
  ctl.respondToTasks(() => ({ stdout: ["a", "b"] }));
  hs.task
    .create(
      "/bin/echo",
      ["ab"],
      (code, reason) => seen.push([code, reason]),
      { LC_ALL: "C" },
      (stream, data) => seen.push([stream, data]),
    )
    .start();
  assert.deepEqual(seen, []);
  await ctl.flush();
  assert.deepEqual(seen, [
    ["stdout", "a"],
    ["stdout", "b"],
    [0, "exit"],
  ]);
  assert.equal(ctl.tasks[0].launchPath, "/bin/echo");
  assert.deepEqual(ctl.tasks[0].args, ["ab"]);
  assert.deepEqual(ctl.tasks[0].environment, { LC_ALL: "C" });
});

test("menu bar items record their icon, menu and destruction", () => {
  const { hs, ctl } = createHs();
  const item = hs.menubar.create();
  const icon = HSImage.fromSymbol("star.fill");
  item.setIcon(icon);
  item.setMenu([{ title: "A" }]);
  item.title = "T";
  const [record] = ctl.menubarItems;
  assert.equal(record.icon, icon);
  assert.deepEqual(record.menu, [{ title: "A" }]);
  assert.equal(record.item.title, "T");
  item.destroy();
  assert.equal(record.destroyed, true);
});

test("a shown notification passes a click to its callback", () => {
  const { hs, ctl } = createHs();
  const actions = [];
  const returned = hs.notify.show("Hi", "There", (response) =>
    actions.push(response.actionIdentifier),
  );
  assert.equal(returned, undefined);
  assert.equal(ctl.notifications[0].title, "Hi");
  assert.equal(ctl.notifications[0].body, "There");
  ctl.notifications[0].click();
  assert.deepEqual(actions, ["DEFAULT"]);
});

test("a created notification passes a click or a button to its callback", () => {
  const { hs, ctl } = createHs();
  const responses = [];
  hs.notify
    .create({
      title: "Hog",
      actions: [{ identifier: "KILL", title: "Kill" }],
      userInfo: { pid: 7 },
      callback: (response) => responses.push(response),
    })
    .send();
  const [note] = ctl.notifications;
  note.click();
  note.click("KILL");
  assert.deepEqual(
    responses.map((r) => [r.actionIdentifier, r.userInfo]),
    [
      ["DEFAULT", { pid: 7 }],
      ["KILL", { pid: 7 }],
    ],
  );
  assert.equal(responses[0].notificationId, responses[1].notificationId);
});

test("a created notification refuses a button it was not given", () => {
  const { hs, ctl } = createHs();
  hs.notify.create({ title: "T", callback() {} }).send();
  assert.throws(() => ctl.notifications[0].click("KILL"), /KILL/);
});

test("a withdrawn notification can no longer be clicked", () => {
  const { hs, ctl } = createHs();
  let clicks = 0;
  const notification = hs.notify.create({
    title: "T",
    callback: () => clicks++,
  });
  notification.send();
  assert.equal(ctl.notifications[0].withdrawn, false);
  notification.withdraw();
  assert.equal(ctl.notifications[0].withdrawn, true);
  assert.throws(() => ctl.notifications[0].click(), /withdrawn/);
  assert.equal(clicks, 0);
});

test("a dialog records its buttons and closes after one is pressed", () => {
  const { hs, ctl } = createHs();
  const pressed = [];
  hs.ui
    .dialog("Sure?")
    .informativeText("Really")
    .buttons(["No", "Yes"])
    .style("warning")
    .onButton((index) => pressed.push(index))
    .show();
  const [dialog] = ctl.dialogs;
  assert.equal(dialog.message, "Sure?");
  assert.equal(dialog.informativeText, "Really");
  assert.deepEqual(dialog.buttons, ["No", "Yes"]);
  assert.equal(dialog.open, true);
  dialog.press("Yes");
  assert.deepEqual(pressed, [1]);
  assert.equal(dialog.open, false);
  assert.throws(() => dialog.press("Yes"), /not open/);
});

test("requestNotifications() resolves with the permission", async () => {
  const { hs, ctl } = createHs();
  assert.equal(await hs.permissions.requestNotifications(), true);
  ctl.notificationPermission = false;
  assert.equal(await hs.permissions.requestNotifications(), false);
});

test("a null or undefined menu bar title clears it, as in HS2", () => {
  const item = createHs().hs.menubar.create();
  for (const empty of [null, undefined]) {
    item.title = "x";
    item.title = empty;
    assert.equal(item.title, null);
  }
});

test("a null menu bar tooltip clears it", () => {
  const { hs, ctl } = createHs();
  const item = hs.menubar.create();
  item.setTooltip("tip");
  item.setTooltip(null);
  assert.equal(ctl.menubarItems[0].tooltip, null);
});

test("menu bar items record their autosave name", () => {
  const { hs, ctl } = createHs();
  hs.menubar.create(true, "MySpoon");
  hs.menubar.create();
  hs.menubar.create(false, null);
  hs.menubar.create(false, "");
  assert.deepEqual(
    ctl.menubarItems.map((record) => record.autosaveName),
    ["MySpoon", null, null, null],
  );
});

test("menu bar items can be created hidden, hidden and shown", () => {
  const { hs, ctl } = createHs();
  const shown = hs.menubar.create();
  const hidden = hs.menubar.create(true);
  const [first, second] = ctl.menubarItems;
  assert.equal(shown.isVisible(), true);
  assert.equal(first.visible, true);
  assert.equal(hidden.isVisible(), false);
  assert.equal(second.visible, false);
  hidden.show();
  assert.equal(second.visible, true);
  shown.hide();
  assert.equal(shown.isVisible(), false);
  assert.equal(first.visible, false);
});

test("notifications have their own identifiers, sent or not", () => {
  const { hs, ctl } = createHs();
  const first = hs.notify.create({ title: "1" });
  const second = hs.notify.create({ title: "2" });
  assert.notEqual(first.identifier, second.identifier);
  const clicked = [];
  hs.notify.show("3", "", (r) => clicked.push(r.notificationId));
  ctl.notifications[0].click();
  assert.ok(![first.identifier, second.identifier].includes(clicked[0]));
});

test("a dialog can be shown again from its own button", () => {
  const { hs, ctl } = createHs();
  const dialog = hs.ui.dialog("Again?").onButton(() => dialog.show());
  dialog.show();
  ctl.dialogs[0].press("OK");
  assert.equal(ctl.dialogs[0].open, true);
});

test("runAsync() keeps its options, and streams output to onOutput", async () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const options = {
    environment: { LC_ALL: "C" },
    timeout: 5,
    onOutput: (stream, data) => seen.push([stream, data]),
  };
  const done = hs.task.runAsync("/bin/a", [], options);
  hs.task.runAsync("/bin/b", []);
  const [first, second] = ctl.tasks;
  assert.equal(first.options, options);
  assert.deepEqual(first.environment, { LC_ALL: "C" });
  assert.deepEqual([second.options, second.environment], [null, null]);
  first.finish({ stdout: ["a", "b"], stderr: "c" });
  assert.equal((await done).stdout, "ab");
  assert.deepEqual(seen, [
    ["stdout", "a"],
    ["stdout", "b"],
    ["stderr", "c"],
  ]);
});
