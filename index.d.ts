// Types of the mock and its test controls. The `hs` it mocks is typed by
// types/hammerspoon.d.ts.

// Hammerspoon objects and the mock's stand-ins for them. Left open, so tests can
// replace anything, and so these types need no other declarations.
// biome-ignore lint/suspicious/noExplicitAny: see above
type Mocked = any;

export interface AppOptions {
  bundleID: string | null;
  /** Defaults to a number of its own. */
  pid?: number;
  /** Defaults to the bundle ID. */
  name?: string;
  allWindows?: Mocked[];
  focusedWindow?: Mocked;
  mainWindow?: Mocked;
  /** The app's accessibility tree, from `ctl.element()`. */
  axElement?: Mocked;
}

export interface ElementOptions {
  role: string;
  title?: string | null;
  elementDescription?: string | null;
  position?: { x: number; y: number } | null;
  size?: { w: number; h: number } | null;
  children?: Mocked[];
  /** What `attributeValue()` returns, by attribute name. */
  attributes?: Record<string, unknown>;
}

export interface AudioDeviceOptions {
  name: string;
  /** Defaults to the name. */
  uid?: string;
  input?: boolean;
  /** Defaults to the opposite of `input`. */
  output?: boolean;
  volume?: number;
  muted?: boolean;
  isInUse?: boolean;
}

export interface Recognition {
  path: string;
  options: Record<string, unknown> | null;
}

/** Lines of text, or observations; `confidence` defaults to 1 and `bounds` to the whole image. */
export type RecognizedText =
  | string
  | {
      text: string;
      confidence?: number;
      bounds?: { x: number; y: number; w: number; h: number };
    }[];

export interface TaskResult {
  /** One chunk, or several, passed to the output callback in turn. */
  stdout?: string | string[];
  stderr?: string;
  exitCode?: number;
  reason?: string;
  error?: string;
}

export interface Task {
  launchPath: string;
  args: string[];
  environment: Record<string, string> | null;
  inputClosed: boolean;
  terminated: boolean;
  /** Whether it was `terminateProcessGroup()` that terminated it. */
  groupTerminated: boolean;
  /** Whether `blockUntilExit()` was called; it ends nothing and calls nothing back. */
  blocked: boolean;
  /** Resolves to true once `finish()` has ended the task. */
  readonly exited: Promise<boolean>;
  readonly running: boolean;
  /** The HSTask, when made with `hs.task.create()`. */
  task?: Mocked;
  /**
   * What `runAsync()` was given, or null. A `timeout` never runs out: only
   * `finish()` ends a task.
   */
  options?: Record<string, unknown> | null;
  /** Ends the task, calling its output and termination callbacks. */
  finish(result?: TaskResult): void;
}

export interface Hotkey {
  mods: string[];
  key: string;
  onPressed: (() => void) | null;
  onReleased: (() => void) | null;
  onRepeat: (() => void) | null;
  message: string | null;
  isEnabled(): boolean;
  enable(): boolean;
  disable(): void;
  destroy(): void;
}

export interface PathWatcher {
  /** The watched path, with `~` expanded. */
  path: string;
  running: boolean;
}

export interface MenubarItem {
  /** The HSMenuBarItem, for its `title`. */
  item: Mocked;
  /** The name `create()` was given to save the item's position under; null if none, or empty. */
  autosaveName: string | null;
  icon: Mocked;
  /** The `HSColor` of the title, whose `hex` is what `HSColor.hex()` was given. */
  titleColor: { hex: string } | null;
  tooltip: string | null;
  /** What `setMenu()` was given: an array, or a function returning one. */
  menu: Mocked;
  destroyed: boolean;
  /** Whether the item is shown: `create(true)` and `hide()` clear it, `show()` sets it. */
  visible: boolean;
  /** Calls the click callback; throws if none is set. */
  click(button?: string): void;
}

export interface Notification {
  title: string;
  body: string;
  /**
   * Clicks the notification, or one of its action buttons by identifier, as
   * its callback sees it. Throws for an unknown action or once withdrawn.
   */
  click(actionIdentifier?: string): void;
  /** Whether `withdraw()` removed it. */
  withdrawn: boolean;
  /** What a notification made with `create()` was given. */
  options?: Mocked;
}

export interface Dialog {
  message: string;
  informativeText: string | null;
  buttons: string[];
  style: string;
  open: boolean;
  /** Presses a button of an open dialog. */
  press(label: string): void;
}

export interface Window {
  rect: Mocked;
  title: string;
  /** The web view's HTML, and `post()` to send what its page would. */
  view: { html: string | null; post(name: string, body: unknown): void } | null;
  shown: boolean;
  shows: number;
  destroyed: boolean;
  /** Closes the window as the user would. */
  userClose(): void;
}

export interface Alert {
  message: string;
  duration: number;
  closed: boolean;
}

export interface Chooser {
  /** The HSChooser. */
  chooser: Mocked;
  choices: Mocked[];
  readonly visible: boolean;
  /** Selects the choice with this text: the chooser hides, then `onSelect`. */
  choose(text: string): void;
  /** Dismisses it as Escape does: `onSelect(null)`. */
  dismiss(): void;
}

export interface Scan {
  seconds: number;
  allowDuplicates: boolean;
  done: boolean;
}

export interface Advertisement {
  identifier: string;
  name?: string | null;
  /** Defaults to the name. */
  localName?: string | null;
  /** 127 means no reading, which keeps the last one. */
  rssi: number;
}

export interface Keystroke {
  mods: string[];
  key: string | number;
  app: Mocked;
}

export interface WebSocket {
  url: string;
  /** Messages sent while open. */
  sent: string[];
  destroyed: boolean;
  readonly readyState: number;
  /** The connection succeeds. */
  open(): void;
  /** The server sends a message. */
  message(text: string): void;
  /** The server closes an open connection. */
  remoteClose(code?: number, reason?: string): void;
  /** The connection fails, as when it is refused. */
  error(text: string): void;
}

export interface Controls {
  /** Moves the clock, firing timers and settling promises between them. */
  advance(seconds: number): Promise<void>;
  /** Settles pending promises. */
  flush(): Promise<void>;
  /**
   * Errors thrown by timer callbacks. As in Hammerspoon 2 they do not reach
   * `advance()`; a repeating timer stops after one unless made with
   * `continueOnError`.
   */
  timerErrors: unknown[];

  /** Adds a running app, without an event, and returns it. */
  addApp(options: AppOptions): Mocked;
  /** Adds an app and emits `didLaunch`. */
  launch(options: AppOptions): Mocked;
  /** Ends a running app and emits `didTerminate`. */
  quit(bundleID: string): void;
  /**
   * Brings an app to the front, adding it if needed, and emits `didDeactivate`
   * for the app it replaces, then `didActivate`.
   */
  activate(bundleID: string | null): void;
  /** Each time an app was activated. */
  activations: { bundleID: string | null; allWindows: boolean }[];
  /** Bundle IDs of the apps killed. `kill()` emits `didTerminate` once it has returned: `flush()` waits for it. */
  killed: (string | null)[];
  /** Bundle IDs passed to `hs.application.launchOrFocus()`. */
  launched: string[];
  /** Times Hammerspoon asked to be frontmost. */
  readonly frontmostRequests: number;

  /** An accessibility element. */
  element(options: ElementOptions): Mocked;
  /** A window whose accessibility element this is. */
  window(
    element: Mocked,
    options?: { id?: number; isStandard?: boolean },
  ): Mocked;
  /** A URL attribute value, as `hs.ax` returns it. */
  url(text: string): Mocked;
  /** Windows raised. */
  raised: Mocked[];

  /**
   * Adds an audio device, emitting `dev+`, and returns it. What a spoon changes on
   * it emits events once the call has returned: `flush()` waits for them.
   */
  addAudioDevice(options: AudioDeviceOptions): Mocked;
  /** Removes a device, emitting `dev-`. */
  removeAudioDevice(device: Mocked): void;
  /** Sets the default device and emits `dOut` or `dIn`. */
  setDefaultAudioDevice(direction: "output" | "input", device: Mocked): void;
  /** Changes a device, emitting its event for `volume`, `muted` or `isInUse`. */
  updateAudioDevice(device: Mocked, changes: Record<string, unknown>): void;
  /** Number of audio listeners registered. */
  audioListeners(): number;

  /** BLE scans started. */
  scans: Scan[];
  /** An advertisement. Returns false when no scan was there to hear it. */
  discover(advertisement: Advertisement): boolean;
  /** Turns Bluetooth on or off; off fails the running scan and later ones. */
  setBluetooth(on: boolean): void;

  /** Choosers created. */
  choosers: Chooser[];
  /** Dialogs created. */
  dialogs: Dialog[];
  /** Windows created with `hs.ui.window()`. */
  windows: Window[];
  /** Messages of the alerts shown. */
  alerts: string[];
  /** The alerts shown, with their duration and whether they were closed. */
  shownAlerts: Alert[];
  /** Menu bar items created, destroyed ones included. */
  menubarItems: MenubarItem[];
  /** Notifications shown. */
  notifications: Notification[];
  /** Add the names `HSImage.fromName()` can load. */
  images: Set<string>;
  /** Add the apps `HSImage.fromAppBundle()` cannot load. */
  missingIcons: Set<string>;

  /**
   * Copies as another app would, replacing what `hs.pasteboard` holds. `types`
   * defaults to those of an image or a string.
   */
  copy(content: { image?: Mocked; string?: string; types?: string[] }): void;

  /** What `hs.ocr` was asked to read. */
  recognitions: Recognition[];
  /**
   * Answers each text recognition, with the text or with observations; throw to
   * fail it. Images have no text by default.
   */
  respondToRecognitions(
    handler: (
      recognition: Recognition,
    ) => RecognizedText | Promise<RecognizedText>,
  ): void;

  /** Created hotkeys that have not been destroyed. */
  hotkeys: Hotkey[];
  /** Keystrokes `hs.eventtap` sent. */
  keystrokes: Keystroke[];
  /** Clicks `hs.eventtap` made. */
  clicks: { x: number; y: number }[];
  /** Where the mouse is. */
  mouse: { x: number; y: number };
  /** Runs as each keystroke is sent. */
  respondToKeystrokes(handler: (keystroke: Keystroke) => void): void;
  /** Runs as each click is made. */
  respondToClicks(handler: (point: { x: number; y: number }) => void): void;

  /** Tasks started. Nothing runs until the test ends one. */
  tasks: Task[];
  /** Answers each task as it starts; return `undefined` to leave it running. */
  respondToTasks(handler: (task: Task) => TaskResult | undefined): void;
  /** Websockets opened. */
  websockets: WebSocket[];
  /** URLs passed to `hs.urlevent.openURL()`. */
  openedURLs: string[];

  /**
   * The in-memory file system: contents by path. As in Hammerspoon 2,
   * `hs.fs.write()` fails in a folder that is not there: use `hs.fs.mkdir()`, or
   * put a file in it.
   */
  files: Map<string, string>;
  /** Directories made. */
  dirs: string[];
  /** Path watchers created, destroyed ones included. */
  pathWatchers: PathWatcher[];
  /** Tells the running path watchers over `path` that it changed. The flags default to `["itemModified"]`. */
  changePath(path: string, flags?: string[]): void;
  /** What `hs.fs.homeDirectory()` returns. */
  home: string;
  /** Makes `hs.fs.write()` fail. */
  writeFails: boolean;
  /** What `hs.userdefaults` holds. */
  defaults: Map<string, unknown>;

  /** Emits an `hs.power` event. */
  power(event: string): void;
  /**
   * What `hs.power.currentAssertions()` returns: the power assertions held,
   * by process.
   */
  assertions: { pid: number; name?: string; type?: string }[];
  /**
   * What `hs.power.isScreenLocked` returns. Setting it emits nothing, and
   * `hs.power.lockScreen()` leaves it alone.
   */
  screenLocked: boolean;
  /** Times the screen was locked. */
  readonly locks: number;
  /** Emits a distributed notification. */
  notify(name: string, object?: unknown, userInfo?: object): void;
  /** The current Wi-Fi network. */
  ssid: string | null;
  /** Changes what `hs.hostinfo.interfaceStyle()` returns, and emits the event. */
  setInterfaceStyle(style: "light" | "dark"): void;
  /** What `hs.hostinfo.idleTime()` returns. */
  idleTime: number | null;
  /** Emits an `hs.wifi` event. */
  wifi(event: string): void;

  /** Whether Accessibility is granted. */
  accessibility: boolean;
  /** Whether keystrokes and clicks may be sent; the mock records them either way. */
  eventPosting: boolean;
  /** How often event-posting permission was requested. */
  eventPostingRequests: number;
  /** Whether Bluetooth access is granted. */
  bluetoothPermission: boolean;
  /** Whether Location is granted. */
  location: boolean;
  /** How often Location permission was requested. */
  locationRequests: number;
  /** Whether notifications are allowed. */
  notificationPermission: boolean;
  /** Whether Screen Recording is granted. */
  screenRecording: boolean;
  /** How often Screen Recording permission was requested. */
  screenRecordingRequests: number;
}

/**
 * A fresh strict mock of the Hammerspoon 2 `hs` global, and the test controls.
 * Also sets the HSColor, HSImage and HSSize globals.
 */
export function createHs(): { hs: Mocked; ctl: Controls };

/**
 * Loads a spoon the way `hs.spoons.load()` does, installing `hs` as the global.
 * @param dir the spoon's directory
 */
export function loadSpoon(dir: string, hs: Mocked): Mocked;
