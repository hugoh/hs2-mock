const { strict } = require("./strict.js");

const WHOLE_IMAGE = { x: 0, y: 0, w: 1, h: 1 };

function recognized(found, minimumConfidence = 0) {
  const observations = found
    .map(({ text, confidence = 1, bounds = WHOLE_IMAGE }) =>
      strict("HSOCRObservation", { text, confidence, bounds }),
    )
    .filter((o) => o.confidence >= minimumConfidence);
  const text = observations.map((o) => o.text).join("\n");
  return strict("HSOCRResult", { text, observations });
}

/** Text recognition in the mock's files, which `ctl.respondToRecognitions()` answers. */
function createOcr(fs) {
  const recognitions = [];
  let respond = () => "";

  const observe = (answer) => {
    if (typeof answer !== "string") return answer;
    return answer ? answer.split("\n").map((text) => ({ text })) : [];
  };

  const module = {
    async recognizeText(path, options = null) {
      const recognition = { path, options };
      recognitions.push(recognition);
      if (!fs.exists(path)) throw new Error(`No image at ${path}`);
      const found = observe(await respond(recognition));
      return recognized(found, options?.minimumConfidence);
    },
    supportedLanguages: () => ["en-US", "fr-FR"],
  };
  const ctl = {
    recognitions,
    respondToRecognitions(handler) {
      respond = handler;
    },
  };
  return { module, ctl };
}

module.exports = { createOcr, recognized };
