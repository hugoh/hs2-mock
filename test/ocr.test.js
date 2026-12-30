const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

function setup() {
  const { hs, ctl } = createHs();
  ctl.files.set("/a.png", "pixels");
  return { hs, ctl };
}

test("an image has no text by default, and recognitions are recorded", async () => {
  const { hs, ctl } = setup();
  const result = await hs.ocr.recognizeText("/a.png", { languages: ["fr-FR"] });
  assert.equal(result.text, "");
  assert.deepEqual(result.observations, []);
  await hs.ocr.recognizeText("/a.png");
  assert.deepEqual(ctl.recognitions, [
    { path: "/a.png", options: { languages: ["fr-FR"] } },
    { path: "/a.png", options: null },
  ]);
});

test("a string answers with an observation per line", async () => {
  const { hs, ctl } = setup();
  ctl.respondToRecognitions(({ path }) => `text of\n${path}`);
  const result = await hs.ocr.recognizeText("/a.png");
  assert.equal(result.text, "text of\n/a.png");
  assert.deepEqual(
    result.observations.map((o) => [o.text, o.confidence]),
    [
      ["text of", 1],
      ["/a.png", 1],
    ],
  );
  assert.throws(() => result.observations[0].nope, /not mocked/);
});

test("minimumConfidence leaves out observations, and their text", async () => {
  const { hs, ctl } = setup();
  const bounds = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
  ctl.respondToRecognitions(() => [
    { text: "sure", confidence: 0.9, bounds },
    { text: "unsure", confidence: 0.3 },
  ]);
  const result = await hs.ocr.recognizeText("/a.png", {
    minimumConfidence: 0.5,
  });
  assert.equal(result.text, "sure");
  assert.deepEqual(result.observations[0].bounds, bounds);
});

test("recognition fails without the image, or when the answer throws", async () => {
  const { hs, ctl } = setup();
  await assert.rejects(hs.ocr.recognizeText("/nope.png"), /nope\.png/);
  ctl.respondToRecognitions(async () => {
    throw new Error("Vision failed");
  });
  await assert.rejects(hs.ocr.recognizeText("/a.png"), /Vision failed/);
});

test("supportedLanguages() lists language codes", () => {
  const { hs } = setup();
  assert.ok(hs.ocr.supportedLanguages().includes("en-US"));
});
