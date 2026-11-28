const { strict } = require("./strict.js");

/** The HSImage and HSSize globals. fromName() only loads names in `images`. */
function createImage() {
  const images = new Set();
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
  });
  return { globals: { HSImage, HSSize }, ctl: { images } };
}

module.exports = { createImage };
