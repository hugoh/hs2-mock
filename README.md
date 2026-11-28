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

| Module           | Members                                      |
| ---------------- | -------------------------------------------- |
| `hs.application` | `frontmost`, `matchingBundleID`, `on`, `off` |
| `hs.ax`          | `applicationElement`, `windowElement`        |
| `hs.hotkey`      | `bind`, `create`                             |
| `hs.permissions` | `checkAccessibility`                         |
| `hs.timer`       | `doAfter`, `doEvery`, `secondsSinceEpoch`    |
| `hs.ui`          | `alert` (`show`)                             |
| `hs.urlevent`    | `openURL`                                    |

## Controls (`ctl`)

| Control                                   | Does                                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------------------- |
| `advance(seconds)`                        | Moves the clock, firing timers and settling promises between them                      |
| `flush()`                                 | Settles pending promises                                                               |
| `addApp({ bundleID, name, allWindows })`  | Adds a running app and returns it                                                      |
| `activate(bundleID)`                      | Brings an app to the front and emits `didActivate`; `null` for one without a bundle ID |
| `hotkeys`                                 | Created hotkeys that have not been destroyed                                           |
| `element({ role, children, attributes })` | An accessibility element                                                               |
| `window(element)`                         | A window whose element it is, for `addApp`'s `focusedWindow` or `mainWindow`           |
| `url(text)`                               | A URL attribute value, as `hs.ax` returns it                                           |
| `alerts`, `openedURLs`                    | What was shown and opened                                                              |
| `killed`                                  | Bundle IDs of killed apps                                                              |
| `accessibility`                           | Whether Accessibility permission is granted                                            |

## Types

Add `node_modules/hs2-mock/types/*.d.ts` to your `tsconfig.json`, with `"types": []`. The version they come
from is in `types/VERSION`; refresh with `mise run vendor <tag>`. `hammerspoon.d.ts` is MIT-licensed,
copyright the Hammerspoon contributors.
