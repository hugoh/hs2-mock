const { inspect } = require("node:util");
const { strict } = require("./strict.js");

function element({ role, children = [], attributes = {} }) {
  const values = { ...attributes };
  return strict("HSAXElement", {
    role,
    children: () => children,
    attributeValue: (name) => values[name] ?? null,
    setAttributeValue(name, value) {
      values[name] = value;
      return true;
    },
  });
}

/** hs.ax returns URL attributes as an NSURL that only util.inspect() reads. */
const url = (text) => ({
  toString: () => "[object NSURL]",
  [inspect.custom]: () => text,
});

function createAx() {
  const raised = [];
  const window = (axElement) => {
    const self = strict("HSWindow", {
      axElement: () => axElement,
      raise() {
        raised.push(self);
        return true;
      },
    });
    return self;
  };
  const module = {
    applicationElement: (app) => app.axElement(),
    windowElement: (w) => w.axElement(),
  };
  return { module, ctl: { element, raised, window, url } };
}

module.exports = { createAx, element };
