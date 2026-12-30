const { pathToFileURL } = require("node:url");
const { strict } = require("./strict.js");

/** An in-memory hs.fs, so tests never touch real files. Paths are kept as given. */
function createFs() {
  const files = new Map();
  const dirs = [];
  const pathWatchers = [];
  let home = "/Users/mock";
  let writeFails = false;
  // Accessors, so createHs() can merge these controls and writes still arrive.
  const ctl = {
    files,
    dirs,
    pathWatchers,
    changePath(path, flags = ["itemModified"]) {
      for (const watcher of pathWatchers) {
        const inside =
          path === watcher.path || path.startsWith(`${watcher.path}/`);
        if (watcher.running && inside) watcher.callback?.([path], [flags]);
      }
    },
    get home() {
      return home;
    },
    set home(value) {
      home = value;
    },
    get writeFails() {
      return writeFails;
    },
    set writeFails(value) {
      writeFails = value;
    },
  };
  function createPathWatcher(path) {
    const record = {
      path: path.replace(/^~(?=\/|$)/, home),
      running: false,
      callback: null,
    };
    let destroyed = false;
    const watcher = strict("HSPathWatcher", {
      setCallback(callback) {
        record.callback = callback;
        return watcher;
      },
      start() {
        if (destroyed)
          throw new Error("hs2-mock: the path watcher was destroyed");
        record.running = true;
        return watcher;
      },
      stop() {
        record.running = false;
        return watcher;
      },
      destroy() {
        destroyed = true;
        record.running = false;
      },
    });
    pathWatchers.push(record);
    return watcher;
  }

  const module = {
    createPathWatcher,
    homeDirectory: () => home,
    tempDirectory: () => "/private/tmp/mock/",
    exists: (path) => files.has(path) || dirs.includes(path),
    read: (path) => files.get(path) ?? null,
    write(path, content) {
      if (writeFails) return false;
      files.set(path, content);
      return true;
    },
    deletePath: (path) => files.delete(path),
    move(source, destination) {
      if (!files.has(source) || module.exists(destination)) return false;
      files.set(destination, files.get(source));
      return files.delete(source);
    },
    mkdir(path) {
      dirs.push(path);
      return true;
    },
    urlFromPath: (path) => pathToFileURL(path).href,
  };
  return { module, ctl };
}

module.exports = { createFs };
