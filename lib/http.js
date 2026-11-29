const { strict } = require("./strict.js");

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;

/** hs.http websockets, as HS2 1.0.0-beta.4 calls their callbacks back. */
function createHttp() {
  const websockets = [];

  function openWebSocket(url) {
    const callbacks = {};
    let readyState = CONNECTING;
    const record = {
      url,
      sent: [],
      destroyed: false,
      get readyState() {
        return readyState;
      },
      open() {
        if (readyState !== CONNECTING) return;
        readyState = OPEN;
        callbacks.open?.();
      },
      message(text) {
        if (readyState === OPEN) callbacks.message?.(text);
      },
      remoteClose(code = 1001, reason = "") {
        if (readyState !== OPEN) return;
        readyState = CLOSED;
        callbacks.close?.(code, reason);
      },
      error(text) {
        if (readyState === CLOSED) return;
        readyState = CLOSED;
        callbacks.error?.(text);
      },
    };
    const set = (name) => (callback) => {
      callbacks[name] = callback;
      return socket;
    };
    const socket = strict("HSWebSocket", {
      get readyState() {
        return readyState;
      },
      setOpenCallback: set("open"),
      setMessageCallback: set("message"),
      setCloseCallback: set("close"),
      setErrorCallback: set("error"),
      send(message) {
        if (readyState === OPEN) record.sent.push(message);
        return socket;
      },
      close() {
        if (readyState === CLOSED) return;
        const wasOpen = readyState === OPEN;
        readyState = CLOSED;
        if (wasOpen) callbacks.close?.(1000, "Normal closure");
      },
      destroy() {
        readyState = CLOSED;
        record.destroyed = true;
        for (const name of Object.keys(callbacks)) delete callbacks[name];
      },
    });
    websockets.push(record);
    return socket;
  }

  return { module: { openWebSocket }, ctl: { websockets } };
}

module.exports = { createHttp };
