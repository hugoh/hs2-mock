const { pathToFileURL } = require("node:url");

/** An in-memory hs.fs, so tests never touch real files. Paths are kept as given. */
function createFs() {
  const files = new Map();
  const dirs = [];
  let home = "/Users/mock";
  let writeFails = false;
  // Accessors, so createHs() can merge these controls and writes still arrive.
  const ctl = {
    files,
    dirs,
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
  const module = {
    homeDirectory: () => home,
    exists: (path) => files.has(path) || dirs.includes(path),
    read: (path) => files.get(path) ?? null,
    write(path, content) {
      if (writeFails) return false;
      files.set(path, content);
      return true;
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
