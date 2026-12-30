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

The [coverage page](https://hs2-mock.larve.net/coverage/) lists every module and object of the Hammerspoon 2 API,
with the members that are mocked and those that are not.

## Controls

`ctl` drives the mock and records what the spoon did: the clock (`ctl.advance()`), apps, windows and the
accessibility tree, the menu bar, alerts, choosers and dialogs, hotkeys, keystrokes and clicks, tasks,
websockets, Bluetooth, files, settings and permissions.

[`index.d.ts`](index.d.ts) documents every control. Editors show it as you type `ctl.`, with no setup.

## What belongs here, and what stays in a spoon's tests

Generic fakes belong here: ones that record calls or hold simple state, with no opinion about a particular
spoon. They follow what Hammerspoon 2 does, including the awkward parts, and a test fails if the mock has a
member the real API lacks, or ignores a parameter that `test/drift.test.js` does not list.

A spoon's tests keep their own fake, with a comment saying why, when it is:

- **a test assertion** rather than a mock, such as counting how often an accessibility tree is walked;
- **deliberately unrealistic**, such as a call that throws, to test error handling;
- **particular to one spoon**, such as the Dock or Teams window trees built on `ctl.element()`.

## Types for spoons

To type-check a spoon against Hammerspoon 2, add `node_modules/hs2-mock/types/*.d.ts` to its `tsconfig.json`,
with `"types": []`. They come from Hammerspoon 2 `2.0.1`, which is also `types/VERSION` and the `hs2` field of `package.json`
(`npm view hs2-mock hs2`). A scheduled workflow opens a PR when a newer release is out; refresh by hand with
`mise run vendor <tag>`.
`hammerspoon.d.ts` is MIT-licensed, copyright the Hammerspoon contributors.

## Development

`mise run test` type-checks the declarations and runs the tests, which fail unless a new control is in `index.d.ts`,
and a new kind of object has a sample in `mockedObjects()` in `site-tools/coverage.js`. The coverage page and the drift
test both use those samples.
