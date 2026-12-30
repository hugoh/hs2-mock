const { createApplication } = require("./lib/application.js");
const { createAudiodevice } = require("./lib/audiodevice.js");
const { createAx } = require("./lib/ax.js");
const { createBluetooth } = require("./lib/bluetooth.js");
const { createChooser } = require("./lib/chooser.js");
const { createDialog } = require("./lib/dialog.js");
const {
  createDistributedNotifications,
} = require("./lib/distributednotifications.js");
const { createEventtap } = require("./lib/eventtap.js");
const { createFs } = require("./lib/fs.js");
const { createHostinfo } = require("./lib/hostinfo.js");
const { createHotkey } = require("./lib/hotkey.js");
const { createHttp } = require("./lib/http.js");
const { createImage } = require("./lib/image.js");
const { loadSpoon } = require("./lib/load.js");
const { createMenubar } = require("./lib/menubar.js");
const { createNotify } = require("./lib/notify.js");
const { createOcr } = require("./lib/ocr.js");
const { createPasteboard } = require("./lib/pasteboard.js");
const { createPower } = require("./lib/power.js");
const { createScreen } = require("./lib/screen.js");
const { strict } = require("./lib/strict.js");
const { createTask } = require("./lib/task.js");
const { createTimer } = require("./lib/timer.js");
const { createUi } = require("./lib/ui.js");
const { createUserdefaults } = require("./lib/userdefaults.js");
const { createWifi } = require("./lib/wifi.js");
const { createWindow } = require("./lib/window.js");

/** Copies controls, keeping getters and setters live. */
function merge(target, ...sources) {
  for (const source of sources) {
    Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
  }
  return target;
}

/**
 * A fresh strict mock of the Hammerspoon 2 `hs` global, and the test controls.
 * Also sets the HSColor, HSImage and HSSize globals.
 */
function createHs() {
  const application = createApplication();
  const audiodevice = createAudiodevice();
  const ax = createAx();
  const dialog = createDialog();
  const distributed = createDistributedNotifications();
  const fs = createFs();
  const hostinfo = createHostinfo(() => ctl.idleTime);
  const hotkey = createHotkey();
  const image = createImage(fs.module);
  const menubar = createMenubar();
  const notify = createNotify();
  const ocr = createOcr(fs.module);
  const pasteboard = createPasteboard();
  const power = createPower();
  const task = createTask();
  const timer = createTimer();
  const ui = createUi();
  const wifi = createWifi(() => ctl.ssid);
  const window = createWindow();
  const bluetooth = createBluetooth(timer.module);
  const chooser = createChooser();
  const eventtap = createEventtap();
  const http = createHttp();
  const userdefaults = createUserdefaults();
  Object.assign(globalThis, image.globals);

  const ctl = merge(
    {
      accessibility: true,
      eventPosting: true,
      eventPostingRequests: 0,
      idleTime: 0,
      bluetoothPermission: true,
      location: true,
      locationRequests: 0,
      notificationPermission: true,
      screenRecording: true,
      screenRecordingRequests: 0,
      ssid: null,
    },
    ...[
      application,
      audiodevice,
      ax,
      dialog,
      distributed,
      fs,
      hotkey,
      image,
    ].map((m) => m.ctl),
  );
  merge(
    ctl,
    ...[
      menubar,
      notify,
      ocr,
      pasteboard,
      power,
      task,
      timer,
      ui,
      wifi,
      window,
    ].map((m) => m.ctl),
  );

  merge(
    ctl,
    ...[bluetooth, chooser, eventtap, hostinfo, http, userdefaults].map(
      (m) => m.ctl,
    ),
  );

  const modules = {
    appinfo: application.appinfo,
    application: application.module,
    audiodevice: audiodevice.module,
    ax: ax.module,
    bluetooth: bluetooth.module,
    chooser: chooser.module,
    distributednotifications: distributed.module,
    eventtap: eventtap.eventtap,
    fs: fs.module,
    hostinfo: hostinfo.module,
    hotkey: hotkey.module,
    http: http.module,
    menubar: menubar.module,
    mouse: eventtap.mouse,
    notify: notify.module,
    ocr: ocr.module,
    pasteboard: pasteboard.module,
    permissions: {
      checkBluetooth: () => ctl.bluetoothPermission,
      requestBluetooth: async () => ctl.bluetoothPermission,
      checkAccessibility: () => ctl.accessibility,
      checkEventPosting: () => ctl.eventPosting,
      requestEventPosting: () => {
        ctl.eventPostingRequests++;
      },
      checkLocation: () => ctl.location,
      requestLocation: async () => {
        ctl.locationRequests++;
        return ctl.location;
      },
      requestNotifications: async () => ctl.notificationPermission,
      checkScreenRecording: () => ctl.screenRecording,
      requestScreenRecording: () => {
        ctl.screenRecordingRequests++;
      },
    },
    power: power.module,
    screen: createScreen().module,
    task: task.module,
    timer: timer.module,
    ui: { ...ui.ui, ...dialog.module, ...window.module },
    urlevent: ui.urlevent,
    userdefaults: userdefaults.module,
    wifi: wifi.module,
  };
  for (const [name, module] of Object.entries(modules)) {
    modules[name] = strict(`hs.${name}`, module);
  }
  return { hs: strict("hs", modules), ctl };
}

module.exports = { createHs, loadSpoon };
