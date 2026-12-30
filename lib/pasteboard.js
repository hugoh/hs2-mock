const IMAGE_TYPES = ["public.png", "public.tiff"];
const STRING_TYPES = ["public.utf8-plain-text"];

/** A pasteboard holding one image or string, which `ctl.copy()` sets as another app would. */
function createPasteboard() {
  let changeCount = 0;
  let content = { image: null, string: null, types: [] };

  function copy({ image = null, string = null, types }) {
    changeCount++;
    const defaults = image ? IMAGE_TYPES : STRING_TYPES;
    content = { image, string, types: types ?? defaults };
  }

  const module = {
    get changeCount() {
      return changeCount;
    },
    types: () => [...content.types],
    hasType: (uti) => content.types.includes(uti),
    readImage: () => content.image,
    readString: () => content.string,
    writeImage(image) {
      copy({ image });
      return true;
    },
    writeString(string) {
      copy({ string });
      return true;
    },
  };
  return { module, ctl: { copy } };
}

module.exports = { createPasteboard };
