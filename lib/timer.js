const { strict } = require("./strict.js");

const EPOCH = 1_800_000_000;
// Sums of fractions are inexact: a timer due this close to the end still fires.
const TOLERANCE = 1e-6;
const flush = () => new Promise((resolve) => setImmediate(resolve));

function createTimer() {
  let now = 0;
  const active = new Set();
  const errors = [];

  function schedule(interval, callback, repeats, continueOnError = false) {
    if (repeats && !(interval > 0))
      throw new Error(
        `hs2-mock: a repeating timer needs an interval above 0, not ${interval}`,
      );
    const state = { due: now + interval };
    const timer = {
      interval,
      repeats,
      start() {
        state.due = now + interval;
        active.add(state);
        return proxy;
      },
      stop() {
        active.delete(state);
        return proxy;
      },
      running: () => active.has(state),
    };
    // As in Hammerspoon 2: an error in a callback is logged, not thrown to
    // whoever drives the run loop, and ends a repeating timer unless told not to.
    state.fire = () => {
      if (repeats) state.due += interval;
      else active.delete(state);
      try {
        callback();
      } catch (error) {
        errors.push(error);
        if (repeats && !continueOnError) active.delete(state);
      }
    };
    const proxy = strict("HSTimer", timer);
    return proxy;
  }

  const module = {
    secondsSinceEpoch: () => EPOCH + now,
    absoluteTime: () => Math.round(now * 1e9),
    create: (interval, callback, continueOnError = false) =>
      schedule(interval, callback, true, continueOnError),
    doAfter: (seconds, callback) => schedule(seconds, callback, false).start(),
    doEvery: (interval, callback) => schedule(interval, callback, true).start(),
  };

  async function advance(seconds) {
    const end = now + seconds;
    await flush();
    for (;;) {
      const next = [...active]
        .filter((t) => t.due <= end + TOLERANCE)
        .sort((a, b) => a.due - b.due)[0];
      if (!next) break;
      now = Math.max(now, Math.min(next.due, end));
      next.fire();
      await flush();
    }
    now = end;
  }

  return { module, ctl: { advance, flush, timerErrors: errors } };
}

module.exports = { createTimer };
