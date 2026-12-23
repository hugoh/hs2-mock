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

| Module                        | Members                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `hs.appinfo`                  | `pid`                                                                                                                  |
| `hs.application`              | `frontmost`, `fromPID`, `launchOrFocus`, `matchingBundleID`, `on`, `off`                                               |
| `hs.audiodevice`              | `allInputDevices`, `allOutputDevices`, `defaultInputDevice`, `defaultOutputDevice`, `on`, `off`                        |
| `hs.bluetooth`                | `isScanning`, `on`, `off`, `scan`, `stopScan`                                                                          |
| `hs.chooser`                  | `create` (`setChoices`, `show`, `hide`, `onSelect`, `onHide`)                                                          |
| `hs.ax`                       | `applicationElement`, `windowElement`                                                                                  |
| `hs.distributednotifications` | `on`, `off`                                                                                                            |
| `hs.eventtap`                 | `keyStroke`, `leftClick`                                                                                               |
| `hs.fs` (in memory)           | `createPathWatcher`, `exists`, `homeDirectory`, `mkdir`, `read`, `urlFromPath`, `write`                                                     |
| `hs.hostinfo`                 | `idleTime`, `interfaceStyle`, `on`, `off`                                                                              |
| `hs.hotkey`                   | `bind`, `create`                                                                                                       |
| `hs.http`                     | `openWebSocket`                                                                                                        |
| `hs.menubar`                  | `create` (`title`, `titleColor`, `setIcon`, `setTooltip`, `setClickCallback`, `setMenu`, `hide`, `show`, `isVisible`, `destroy`)     |
| `hs.mouse`                    | `absolutePosition`, `setAbsolutePosition`                                                                              |
| `hs.notify`                   | `show`, `create` (`send`, `withdraw`, `identifier`)                                                                     |
| `hs.permissions`              | `checkAccessibility`, `checkEventPosting`, `requestEventPosting`, `checkBluetooth`, `requestBluetooth`, `checkLocation`, `requestLocation`, `requestNotifications` |
| `hs.power`                    | `currentAssertions`, `lockScreen`, `on`, `off`                                                                         |
| `hs.screen`                   | `main`                                                                                                                 |
| `hs.task`                     | `create`, `runAsync`                                                                                                   |
| `hs.timer`                    | `absoluteTime`, `create`, `doAfter`, `doEvery`, `secondsSinceEpoch`                                                    |
| `hs.ui`                       | `alert`, `dialog`, `webview`, `window`                                                                                 |
| `hs.urlevent`                 | `openURL`                                                                                                              |
| `hs.userdefaults`             | `get`, `set`, `clear`                                                                                                  |
| `hs.wifi`                     | `currentNetwork`, `on`, `off`                                                                                          |
| `HSColor`, `HSImage`, `HSSize` globals   | `hex`; `fromAppBundle`, `fromName`, `fromSymbol`                                                                              |

## Controls

`ctl` drives the mock and records what the spoon did: the clock (`ctl.advance()`), apps, windows and the
accessibility tree, the menu bar, alerts, choosers and dialogs, hotkeys, keystrokes and clicks, tasks,
websockets, Bluetooth, files, settings and permissions.

[`index.d.ts`](index.d.ts) documents every control. Editors show it as you type `ctl.`, with no setup.

## What belongs here, and what stays in a spoon's tests

Generic fakes belong here: ones that record calls or hold simple state, with no opinion about a particular
spoon. They follow what Hammerspoon 2 does, including the awkward parts, and a test fails if the mock has a
member the real API lacks.

A spoon's tests keep their own fake, with a comment saying why, when it is:

- **a test assertion** rather than a mock, such as counting how often an accessibility tree is walked;
- **deliberately unrealistic**, such as a call that throws, to test error handling;
- **particular to one spoon**, such as the Dock or Teams window trees built on `ctl.element()`.

## Types for spoons

To type-check a spoon against Hammerspoon 2, add `node_modules/hs2-mock/types/*.d.ts` to its `tsconfig.json`,
with `"types": []`. They come from Hammerspoon 2 `2.0.0-rc.3`, which is also `types/VERSION` and the `hs2` field of `package.json`
(`npm view hs2-mock hs2`). A scheduled workflow opens a PR when a newer release is out; refresh by hand with
`mise run vendor <tag>`.
`hammerspoon.d.ts` is MIT-licensed, copyright the Hammerspoon contributors.

## Development

`mise run test` type-checks the declarations and runs the tests. A new member goes in the table above, and a
new control in `index.d.ts`; tests fail otherwise.
