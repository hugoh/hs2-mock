const { strict } = require("./strict.js");

const EPOCH = 1_800_000_000;
const flush = () => new Promise((resolve) => setImmediate(resolve));

function createTimer() {
  let now = EPOCH;
  const active = new Set();

  function schedule(interval, callback, repeats) {
    const state = { due: now + interval };
    const timer = {
      interval,
      repeats,
      start() {
        state.due = now + interval;
        active.add(state);
        return timer;
      },
      stop() {
        active.delete(state);
        return timer;
      },
      running: () => active.has(state),
    };
    state.fire = () => {
      if (repeats) state.due += interval;
      else active.delete(state);
      callback();
    };
    return strict("HSTimer", timer).start();
  }

  const module = {
    secondsSinceEpoch: () => now,
    absoluteTime: () => Math.round((now - EPOCH) * 1e9),
    doAfter: (seconds, callback) => schedule(seconds, callback, false),
    doEvery: (interval, callback) => schedule(interval, callback, true),
  };

  async function advance(seconds) {
    const end = now + seconds;
    await flush();
    for (;;) {
      const next = [...active]
        .filter((t) => t.due <= end)
        .sort((a, b) => a.due - b.due)[0];
      if (!next) break;
      now = next.due;
      next.fire();
      await flush();
    }
    now = end;
  }

  return { module, ctl: { advance, flush } };
}

module.exports = { createTimer };
