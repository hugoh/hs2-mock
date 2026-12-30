const { dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { strict } = require("./strict.js");

const TEMP = "/private/tmp/mock";

const isWithin = (dir) => (path) => path === dir || path.startsWith(`${dir}/`);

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
        if (watcher.running && isWithin(watcher.path)(path))
          watcher.callback?.([path], [flags]);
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

  /** Takes a file, or a folder with all it holds, out of the mock. */
  function take(path) {
    const inside = isWithin(path);
    const taken = {
      dirs: dirs.filter(inside),
      files: [...files].filter(([file]) => inside(file)),
    };
    dirs.splice(0, dirs.length, ...dirs.filter((dir) => !inside(dir)));
    for (const [file] of taken.files) files.delete(file);
    return taken;
  }

  /** Whether a folder is there: made, holding something, or one that every Mac has. */
  const isFolder = (path) =>
    ["/", "~", "/tmp"].includes(path) ||
    [home, TEMP].some(isWithin(path)) ||
    (!files.has(path) && module.exists(path));

  const module = {
    createPathWatcher,
    homeDirectory: () => home,
    tempDirectory: () => `${TEMP}/`,
    exists: (path) => [...dirs, ...files.keys()].some(isWithin(path)),
    read(path, offset = 0, length = 0) {
      if (!files.has(path)) return null;
      if (!offset && !length) return files.get(path);
      return Buffer.from(files.get(path))
        .subarray(offset, length ? offset + length : undefined)
        .toString();
    },
    write(path, content) {
      if (writeFails || !isFolder(dirname(path))) return false;
      files.set(path, content);
      return true;
    },
    deletePath(path) {
      const existed = module.exists(path);
      take(path);
      return existed;
    },
    move(source, destination) {
      if (!module.exists(source) || module.exists(destination)) return false;
      if (isWithin(source)(destination)) return false;
      const moved = (path) => destination + path.slice(source.length);
      const taken = take(source);
      dirs.push(...taken.dirs.map(moved));
      for (const [file, content] of taken.files)
        files.set(moved(file), content);
      return true;
    },
    mkdir(path) {
      if (!dirs.includes(path)) dirs.push(path);
      return true;
    },
    urlFromPath: (path) => pathToFileURL(path).href,
  };
  return { module, ctl };
}

module.exports = { createFs };
