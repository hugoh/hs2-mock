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

test("a null menu bar title becomes the text null, as in HS2", () => {
  const item = createHs().hs.menubar.create();
  item.title = null;
  assert.equal(item.title, "null");
  item.title = "";
  assert.equal(item.title, "");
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
