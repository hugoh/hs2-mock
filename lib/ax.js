const { inspect } = require("node:util");
const { strict } = require("./strict.js");

function element({
  role,
  title = null,
  elementDescription = null,
  position = null,
  size = null,
  children = [],
  attributes = {},
}) {
  const values = { ...attributes };
  return strict("HSAXElement", {
    role,
    title,
    elementDescription,
    position,
    size,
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
  let nextID = 1;
  const window = (axElement, { id = nextID++, isStandard = true } = {}) => {
    const self = strict("HSWindow", {
      id,
      isStandard,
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
