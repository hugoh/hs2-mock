const { strict } = require("./strict.js");

/**
 * The HSColor, HSImage and HSSize globals. fromName() only loads names in `images`;
 * fromAppBundle() loads any app not in `missingIcons`; fromPath() any file of the mock's `fs`.
 * @param {ReturnType<typeof import("./fs.js").createFs>["module"]} fs
 */
function createImage(fs) {
  const images = new Set();
  const missingIcons = new Set();
  class HSSize {
    constructor(w, h) {
      this.w = w;
      this.h = h;
    }
  }
  // HSColor.named() is left out: Hammerspoon 2 turns names it does not know,
  // "systemOrange" among them, into black, which a mock would hide.
  const HSColor = strict("HSColor", {
    hex: (hex) => ({ hex }),
  });
  const image = (name, content = name) =>
    strict("HSImage", {
      name,
      size: null,
      template: false,
      saveToFile: (path) => fs.write(path, content),
    });
  const HSImage = strict("HSImage", {
    fromName: (name) => (images.has(name) ? image(name) : null),
    fromSymbol: (name) => image(name),
    fromPath: (path) => (fs.exists(path) ? image(path, fs.read(path)) : null),
    fromAppBundle: (bundleID) =>
      missingIcons.has(bundleID) ? null : image(bundleID),
  });
  return {
    globals: { HSColor, HSImage, HSSize },
    ctl: { images, missingIcons },
  };
}

module.exports = { createImage };
