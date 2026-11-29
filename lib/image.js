const { strict } = require("./strict.js");

/**
 * The HSImage and HSSize globals. fromName() only loads names in `images`;
 * fromAppBundle() loads any app not in `missingIcons`.
 */
function createImage() {
  const images = new Set();
  const missingIcons = new Set();
  class HSSize {
    constructor(w, h) {
      this.w = w;
      this.h = h;
    }
  }
  const image = (name) =>
    strict("HSImage", { name, size: null, template: false });
  const HSImage = strict("HSImage", {
    fromName: (name) => (images.has(name) ? image(name) : null),
    fromSymbol: image,
    fromAppBundle: (bundleID) =>
      missingIcons.has(bundleID) ? null : image(bundleID),
  });
  return { globals: { HSImage, HSSize }, ctl: { images, missingIcons } };
}

module.exports = { createImage };
