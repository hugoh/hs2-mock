const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("power events reach listeners until off()", () => {
  const { hs, ctl } = createHs();
  let count = 0;
  const listener = () => count++;
  hs.power.on("screensDidWake", listener);
  ctl.power("screensDidWake");
  hs.power.off("screensDidWake", listener);
  ctl.power("screensDidWake");
  assert.equal(count, 1);
  assert.throws(() => hs.power.on("didNap", listener), /didNap/);
  assert.throws(() => ctl.power("didNap"), /didNap/);
});

test("distributed notifications reach listeners until off()", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const listener = (object) => seen.push(object);
  hs.distributednotifications.on("com.example.n", listener);
  ctl.notify("com.example.n");
  ctl.notify("com.example.other");
  hs.distributednotifications.off("com.example.n", listener);
  ctl.notify("com.example.n");
  assert.deepEqual(seen, [null]);
});

test("wifi reports ctl.ssid and emits events", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.wifi.currentNetwork(), null);
  ctl.ssid = "Home";
  assert.equal(hs.wifi.currentNetwork(), "Home");
  const seen = [];
  const listener = (info) => seen.push(info.interface);
  hs.wifi.on("ssidChange", listener);
  ctl.wifi("ssidChange");
  hs.wifi.off("ssidChange", listener);
  ctl.wifi("ssidChange");
  assert.deepEqual(seen, ["en0"]);
  assert.throws(() => hs.wifi.on("nope", listener), /nope/);
});

test("location permission is granted unless a test revokes it", async () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.permissions.checkLocation(), true);
  ctl.location = false;
  assert.equal(hs.permissions.checkLocation(), false);
  assert.equal(await hs.permissions.requestLocation(), false);
  assert.equal(ctl.locationRequests, 1);
});

test("a task is recorded when started, and runs until finished", () => {
  const { hs, ctl } = createHs();
  const seen = [];
  const task = hs.task.create(
    "/bin/echo",
    ["hi"],
    (code, reason) => seen.push([code, reason]),
    null,
    (stream, data) => seen.push([stream, data]),
  );
  assert.deepEqual(ctl.tasks, []);
  assert.equal(task.start(), task);
  task.start();
  assert.equal(ctl.tasks.length, 1);
  const [record] = ctl.tasks;
  assert.deepEqual(
    [record.launchPath, record.args, record.environment, record.task],
    ["/bin/echo", ["hi"], null, task],
  );
  task.closeInput();
  assert.equal(record.inputClosed, true);
  task.terminate();
  assert.deepEqual([record.terminated, task.isRunning], [true, true]);
  record.finish({ stdout: "hi\n", exitCode: 15, reason: "uncaughtSignal" });
  record.finish();
  assert.equal(task.isRunning, false);
  assert.deepEqual(seen, [
    ["stdout", "hi\n"],
    [15, "uncaughtSignal"],
  ]);
});

test("a task can end as a launch failure", () => {
  const { hs, ctl } = createHs();
  const ended = [];
  hs.task
    .create("/nope", [], (...args) => ended.push(args), null, null)
    .start();
  ctl.tasks[0].finish({
    exitCode: -1,
    reason: "launchFailed",
    error: "no such file",
  });
  assert.deepEqual(ended, [[-1, "launchFailed", "no such file"]]);
});

test("runAsync() settles when the task is finished", async () => {
  const { hs, ctl } = createHs();
  const ok = hs.task.runAsync("/bin/a", ["x"]);
  const bad = hs.task.runAsync("/bin/b", []);
  assert.deepEqual(ctl.tasks[0].args, ["x"]);
  ctl.tasks[0].finish({ stdout: ["o", "ut"] });
  ctl.tasks[1].finish({ exitCode: 2 });
  assert.deepEqual(await ok, { exitCode: 0, stdout: "out", stderr: "" });
  await assert.rejects(bad, { exitCode: 2 });
});

test("hostinfo reports ctl.interfaceStyle and emits its changes", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.hostinfo.interfaceStyle(), "light");
  const seen = [];
  const listener = (style) => seen.push(style);
  hs.hostinfo.on("interfaceStyle", listener);
  ctl.setInterfaceStyle("dark");
  assert.equal(hs.hostinfo.interfaceStyle(), "dark");
  hs.hostinfo.off("interfaceStyle", listener);
  ctl.setInterfaceStyle("light");
  assert.deepEqual(seen, ["dark"]);
  assert.throws(() => hs.hostinfo.on("nope", listener), /nope/);
});

test("blockUntilExit() is recorded, and calls nothing back", () => {
  const { hs, ctl } = createHs();
  const exits = [];
  const task = hs.task.create("/bin/true", [], (code) => exits.push(code));
  task.start();
  assert.equal(ctl.tasks[0].blocked, false);
  assert.equal(task.blockUntilExit(1), false);
  assert.equal(ctl.tasks[0].blocked, true);
  assert.deepEqual(exits, []);
  ctl.tasks[0].finish();
  assert.equal(task.blockUntilExit(), true);
});

test("waitUntilExit() resolves once the task has exited, without blocking", async () => {
  const { hs, ctl } = createHs();
  const events = [];
  const task = hs.task.create("/bin/true", [], () => events.push("exit"));
  task.start();
  const done = task.waitUntilExit().then((exited) => events.push(exited));
  assert.equal(ctl.tasks[0].blocked, false);
  assert.deepEqual(events, []);
  ctl.tasks[0].finish();
  await done;
  assert.deepEqual(events, ["exit", true]);
  assert.equal(await task.waitUntilExit(), true);
});

test("waitUntilExit(0) does not wait for a running task", async () => {
  const { hs } = createHs();
  const task = hs.task.create("/bin/true", []);
  task.start();
  assert.equal(await task.waitUntilExit(0), false);
});

test("hs.power.currentAssertions() returns ctl.assertions", () => {
  const { hs, ctl } = createHs();
  assert.deepEqual(hs.power.currentAssertions(), []);
  ctl.assertions.push({ pid: 7, name: "Playing audio" });
  assert.deepEqual(hs.power.currentAssertions(), [
    { pid: 7, name: "Playing audio" },
  ]);
  ctl.assertions = [];
  assert.deepEqual(hs.power.currentAssertions(), []);
});

test("hs.power.isScreenLocked returns ctl.screenLocked", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.power.isScreenLocked, false);
  ctl.screenLocked = true;
  assert.equal(hs.power.isScreenLocked, true);
});

test("an app has a pid, its own by default, or the one given", () => {
  const { hs, ctl } = createHs();
  const first = ctl.addApp({ bundleID: "a" });
  const second = ctl.addApp({ bundleID: "b" });
  const given = ctl.addApp({ bundleID: "c", pid: 99 });
  assert.equal(typeof first.pid, "number");
  assert.notEqual(first.pid, second.pid);
  assert.equal(given.pid, 99);
  assert.equal(hs.application.fromPID(99), given);
  assert.equal(hs.application.fromPID(first.pid), first);
});

test("hostinfo reports ctl.idleTime", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.hostinfo.idleTime(), 0);
  ctl.idleTime = 42.5;
  assert.equal(hs.hostinfo.idleTime(), 42.5);
  ctl.idleTime = null;
  assert.equal(hs.hostinfo.idleTime(), null);
});

test("terminateProcessGroup() marks the task and its group terminated", () => {
  const { hs, ctl } = createHs();
  const one = hs.task.create("/bin/sh", [], null, null, null).start();
  const group = hs.task.create("/bin/sh", [], null, null, null).start();
  one.terminate();
  group.terminateProcessGroup();
  assert.deepEqual(
    ctl.tasks.map((t) => [t.terminated, t.groupTerminated]),
    [
      [true, false],
      [true, true],
    ],
  );
});

test("every module with fixed events refuses an unknown one", () => {
  const { hs, ctl } = createHs();
  for (const name of [
    "application",
    "audiodevice",
    "bluetooth",
    "hostinfo",
    "power",
    "wifi",
  ])
    assert.throws(
      () => hs[name].on("didLanch", () => {}),
      new RegExp(`hs\\.${name}\\.on\\(\\): unknown event 'didLanch'`),
    );
  const device = ctl.addAudioDevice({ name: "A" });
  assert.throws(() => device.on("nope", () => {}), /unknown event 'nope'/);
  hs.distributednotifications.on("any.name", () => {});
});
