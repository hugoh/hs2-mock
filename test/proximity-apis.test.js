const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

function scanning() {
  const { hs, ctl } = createHs();
  const seen = [];
  hs.bluetooth.on("discovered", (p) => seen.push([p.identifier, p.rssi]));
  return { hs, ctl, seen };
}

test("a scan delivers what is discovered, and ends after its seconds", async () => {
  const { hs, ctl, seen } = scanning();
  assert.equal(ctl.discover({ identifier: "A", rssi: -50 }), false);
  let done;
  hs.bluetooth
    .scan({ seconds: 5, allowDuplicates: true })
    .then((found) => (done = found.map((p) => p.identifier)));
  assert.equal(hs.bluetooth.isScanning, true);
  ctl.discover({ identifier: "A", name: "Phone", rssi: -50 });
  ctl.discover({ identifier: "A", name: "Phone", rssi: -60 });
  await ctl.advance(5);
  assert.deepEqual(seen, [
    ["A", -50],
    ["A", -60],
  ]);
  assert.deepEqual(done, ["A"]);
  assert.equal(hs.bluetooth.isScanning, false);
  assert.equal(ctl.scans[0].seconds, 5);
  assert.equal(ctl.scans[0].allowDuplicates, true);
});

test("without duplicates a peripheral is delivered once", () => {
  const { hs, ctl, seen } = scanning();
  hs.bluetooth.scan();
  ctl.discover({ identifier: "A", rssi: -50 });
  ctl.discover({ identifier: "A", rssi: -51 });
  assert.equal(seen.length, 1);
  assert.equal(ctl.scans[0].seconds, 10);
  hs.bluetooth.stopScan();
});

test("only one scan runs at a time, and stopScan() ends it", async () => {
  const { hs } = scanning();
  const first = hs.bluetooth.scan();
  await assert.rejects(hs.bluetooth.scan(), /already running/);
  hs.bluetooth.stopScan();
  assert.deepEqual(await first, []);
});

test("turning Bluetooth off rejects the scan and later ones", async () => {
  const { hs, ctl } = scanning();
  const power = [];
  hs.bluetooth.on("powerChanged", (on) => power.push(on));
  const running = assert.rejects(hs.bluetooth.scan(), /turned off/);
  ctl.setBluetooth(false);
  await running;
  await assert.rejects(hs.bluetooth.scan(), /turned off/);
  ctl.setBluetooth(true);
  assert.equal(hs.bluetooth.isScanning, false);
  assert.deepEqual(power, [false, true]);
});

test("a chooser hides before it reports a choice", () => {
  const { hs, ctl } = createHs();
  const chooser = hs.chooser.create();
  const seen = [];
  chooser.placeholder = "Pick";
  chooser.searchSubText = true;
  chooser.onHide = () => seen.push(["hide", chooser.isVisible]);
  chooser.onSelect = (item) => seen.push(["select", item?.text ?? null]);
  chooser.setChoices([{ text: "one" }, { text: "two" }]);
  chooser.show();
  const [record] = ctl.choosers;
  record.choose("two");
  chooser.show();
  record.dismiss();
  assert.deepEqual(seen, [
    ["hide", false],
    ["select", "two"],
    ["hide", false],
    ["select", null],
  ]);
  assert.equal(record.chooser, chooser);
  assert.equal(record.choices.length, 2);
  assert.throws(() => record.choose("one"), /not showing/);
});

test("the screen can be locked, and Bluetooth permission asked for", async () => {
  const { hs, ctl } = createHs();
  hs.power.lockScreen();
  assert.equal(ctl.locks, 1);
  ctl.bluetoothPermission = false;
  assert.equal(hs.permissions.checkBluetooth(), false);
  assert.equal(await hs.permissions.requestBluetooth(), false);
});
