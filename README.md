# hs2-mock

A strict mock of the [Hammerspoon 2](https://github.com/Hammerspoon/Hammerspoon2) `hs` global, for testing
Spoons with `node:test`. It also ships the matching `hammerspoon.d.ts` for type checking.

```sh
npm install --save-dev hs2-mock
```

```js
const { createHs, loadSpoon } = require("hs2-mock");

const { hs, ctl } = createHs();
const spoon = loadSpoon(`${__dirname}/..`, hs);

ctl.addApp({ bundleID: "com.apple.Preview" });
spoon.monitor([{ bundleID: "com.apple.Preview", idleTime: 60 }]).start();
await ctl.advance(600);
assert.deepEqual(ctl.killed, ["com.apple.Preview"]);
```

Reading a member the mock lacks throws `hs2-mock: hs.x.y is not mocked`. Tests can add or replace anything.

## Mocked

| Module                        | Members                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `hs.appinfo`                  | `pid`                                                                                           |
| `hs.application`              | `frontmost`, `fromPID`, `launchOrFocus`, `matchingBundleID`, `on`, `off`                        |
| `hs.audiodevice`              | `allInputDevices`, `allOutputDevices`, `defaultInputDevice`, `defaultOutputDevice`, `on`, `off` |
| `hs.ax`                       | `applicationElement`, `windowElement`                                                           |
| `hs.distributednotifications` | `on`, `off`                                                                                     |
| `hs.fs` (in memory)           | `exists`, `homeDirectory`, `mkdir`, `read`, `urlFromPath`, `write`                              |
| `hs.hotkey`                   | `bind`, `create`                                                                                |
| `hs.menubar`                  | `create` (`title`, `setIcon`, `setMenu`, `destroy`)                                             |
| `hs.notify`                   | `show`, `create` (`send`)                                                                       |
| `hs.permissions`              | `checkAccessibility`, `checkLocation`, `requestLocation`, `requestNotifications`                |
| `hs.power`                    | `on`, `off`                                                                                     |
| `hs.screen`                   | `main`                                                                                          |
| `hs.task`                     | `create`, `runAsync`                                                                            |
| `hs.timer`                    | `absoluteTime`, `doAfter`, `doEvery`, `secondsSinceEpoch`                                       |
| `hs.ui`                       | `alert`, `dialog`, `webview`, `window`                                                          |
| `hs.urlevent`                 | `openURL`                                                                                       |
| `hs.wifi`                     | `currentNetwork`, `on`, `off`                                                                   |
| `HSImage`, `HSSize` globals   | `fromName`, `fromSymbol`                                                                        |

## Controls (`ctl`)

| Control                                                             | Does                                                                                                                                      |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `advance(seconds)`                                                  | Moves the clock, firing timers and settling promises between them                                                                         |
| `flush()`                                                           | Settles pending promises                                                                                                                  |
| `addApp({ bundleID, name, allWindows, focusedWindow, mainWindow })` | Adds a running app and returns it                                                                                                         |
| `activate(bundleID)`                                                | Brings an app to the front and emits `didActivate`; `null` for one without a bundle ID                                                    |
| `killed`, `launched`, `activations`, `raised`                       | Apps killed, launched and activated, and windows raised                                                                                   |
| `frontmostRequests`                                                 | Times Hammerspoon asked to be frontmost                                                                                                   |
| `element({ role, children, attributes })`                           | An accessibility element                                                                                                                  |
| `window(element)`                                                   | A window whose element it is                                                                                                              |
| `url(text)`                                                         | A URL attribute value, as `hs.ax` returns it                                                                                              |
| `hotkeys`                                                           | Created hotkeys that have not been destroyed                                                                                              |
| `tasks`                                                             | Started tasks: `launchPath`, `args`, `environment`, `running`, `terminated`, `inputClosed`, `finish({ stdout, exitCode, reason, error })` |
| `respondToTasks(handler)`                                           | Answers each task as it starts with what `finish()` takes, or `undefined` to leave it running                                             |
| `menubarItems`                                                      | Menu bar items: `item`, `icon`, `menu`, `destroyed`                                                                                       |
| `notifications`                                                     | `title`, `body`; `click()` for `show()` ones, `options` for `create()` ones                                                               |
| `dialogs`                                                           | `message`, `informativeText`, `buttons`, `open`, `press(label)`                                                                           |
| `windows`                                                           | `rect`, `title`, `view.html`, `view.post(name, body)`, `shown`, `userClose()`                                                             |
| `alerts`, `openedURLs`                                              | What was shown and opened                                                                                                                 |
| `files`, `dirs`, `home`, `writeFails`                               | The in-memory file system                                                                                                                 |
| `power(event)`, `notify(name)`                                      | Emits an `hs.power` event or a distributed notification                                                                                   |
| `ssid`, `wifi(event)`                                               | The current Wi-Fi network, and its events                                                                                                 |
| `addAudioDevice({ name, uid, input })`                              | Adds an audio device (emits `dev+`) and returns it                                                                                        |
| `removeAudioDevice(device)`                                         | Removes it (emits `dev-`)                                                                                                                 |
| `setDefaultAudioDevice(direction, device)`                          | Sets the default and emits `dOut` or `dIn`                                                                                                |
| `updateAudioDevice(device, changes)`                                | Sets `volume` or `muted` and emits the device event                                                                                       |
| `audioListeners()`                                                  | Number of audio listeners registered                                                                                                      |
| `images`                                                            | Add the names `HSImage.fromName` can load                                                                                                 |
| `accessibility`, `location`, `notificationPermission`               | Whether each permission is granted                                                                                                        |
| `locationRequests`                                                  | How often location permission was requested                                                                                               |

## Types

Add `node_modules/hs2-mock/types/*.d.ts` to your `tsconfig.json`, with `"types": []`. The version they come
from is in `types/VERSION`; refresh with `mise run vendor <tag>`. `hammerspoon.d.ts` is MIT-licensed,
copyright the Hammerspoon contributors.
