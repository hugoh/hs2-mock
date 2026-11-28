// Keys that Node and promise resolution probe on any object.
const PROBED = new Set(["then", "toJSON", "inspect", "constructor"]);

/** Makes reading a member the mock lacks an error instead of undefined. */
function strict(name, object) {
  return new Proxy(object, {
    get(target, key, receiver) {
      if (typeof key === "symbol" || key in target || PROBED.has(key))
        return Reflect.get(target, key, receiver);
      throw new Error(`hs2-mock: ${name}.${key} is not mocked`);
    },
  });
}

module.exports = { strict };
