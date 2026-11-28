const { strict } = require("./strict.js");

/** hs.ui.window() and hs.ui.webview(), without rendering anything. */
function createWindow() {
  const windows = [];
  const views = new Map();

  function webview() {
    const handlers = new Map();
    const state = {
      html: null,
      post: (name, body) => handlers.get(name)(body),
    };
    const view = strict("UIWebView", {
      loadHTML(html) {
        state.html = html;
        return view;
      },
      onMessage(name, callback) {
        handlers.set(name, callback);
        return view;
      },
    });
    views.set(view, state);
    return view;
  }

  function window(rect) {
    let onHide = null;
    const state = {
      rect,
      title: "",
      view: null,
      shown: false,
      shows: 0,
      destroyed: false,
      userClose() {
        state.shown = false;
        onHide?.();
      },
    };
    const chain = (apply) => (value) => {
      apply(value);
      return object;
    };
    const object = strict("HSUIWindow", {
      windowTitle: chain((title) => {
        state.title = title;
      }),
      allowResize: chain(() => {}),
      miniaturizable: chain(() => {}),
      webview: chain((view) => {
        state.view = views.get(view);
      }),
      onHide: chain((callback) => {
        onHide = callback;
      }),
      show: chain(() => {
        state.shown = true;
        state.shows++;
      }),
      destroy() {
        state.shown = false;
        state.destroyed = true;
      },
    });
    windows.push(state);
    return object;
  }

  return { module: { window, webview }, ctl: { windows } };
}

module.exports = { createWindow };
