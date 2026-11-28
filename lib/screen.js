const { strict } = require("./strict.js");

function createScreen() {
  const main = strict("HSScreen", {
    frame: { x: 0, y: 25, w: 1440, h: 875 },
  });
  return { module: { main: () => main } };
}

module.exports = { createScreen };
