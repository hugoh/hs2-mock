const test = require("node:test");
const assert = require("node:assert/strict");
const { createHs } = require("..");

test("fs deletes and moves files, and has a temporary directory", () => {
  const { hs, ctl } = createHs();
  assert.match(hs.fs.tempDirectory(), /^\/.*\/$/);
  ctl.files.set("/a", "1");
  assert.equal(hs.fs.move("/a", "/b"), true);
  assert.deepEqual([...ctl.files], [["/b", "1"]]);
  ctl.files.set("/a", "2");
  assert.equal(hs.fs.move("/a", "/b"), false);
  assert.equal(hs.fs.move("/nope", "/c"), false);
  assert.equal(hs.fs.deletePath("/b"), true);
  assert.equal(hs.fs.deletePath("/b"), false);
  assert.deepEqual([...ctl.files.keys()], ["/a"]);
});

test("HSImage loads from the mock's files, and saves to them", () => {
  const { ctl } = createHs();
  assert.equal(HSImage.fromPath("/a.png"), null);
  ctl.files.set("/a.png", "pixels");
  const image = HSImage.fromPath("/a.png");
  assert.equal(image.saveToFile("/b.png"), true);
  assert.equal(ctl.files.get("/b.png"), "pixels");
  ctl.writeFails = true;
  assert.equal(image.saveToFile("/c.png"), false);
});

test("the pasteboard holds an image or a string, and counts changes", () => {
  const { hs, ctl } = createHs();
  const { pasteboard } = hs;
  assert.deepEqual([pasteboard.types(), pasteboard.readImage()], [[], null]);
  const start = pasteboard.changeCount;

  ctl.files.set("/a.png", "pixels");
  const image = HSImage.fromPath("/a.png");
  assert.equal(pasteboard.writeImage(image), true);
  assert.equal(pasteboard.changeCount, start + 1);
  assert.equal(pasteboard.readImage(), image);
  assert.equal(pasteboard.readString(), null);
  assert.equal(pasteboard.hasType("public.tiff"), true);

  assert.equal(pasteboard.writeString("text"), true);
  assert.equal(pasteboard.changeCount, start + 2);
  assert.equal(pasteboard.readString(), "text");
  assert.equal(pasteboard.readImage(), null);
  assert.equal(pasteboard.hasType("public.utf8-plain-text"), true);
});

test("ctl.copy() is another app copying", () => {
  const { hs, ctl } = createHs();
  const start = hs.pasteboard.changeCount;
  ctl.files.set("/a.png", "pixels");
  const image = HSImage.fromPath("/a.png");
  ctl.copy({ image, types: ["public.file-url", "public.tiff"] });
  assert.equal(hs.pasteboard.changeCount, start + 1);
  assert.equal(hs.pasteboard.readImage(), image);
  assert.deepEqual(hs.pasteboard.types(), ["public.file-url", "public.tiff"]);
  ctl.copy({ string: "text" });
  assert.equal(hs.pasteboard.readString(), "text");
  assert.equal(hs.pasteboard.readImage(), null);
});

test("Screen Recording is granted unless a test revokes it", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.permissions.checkScreenRecording(), true);
  ctl.screenRecording = false;
  assert.equal(hs.permissions.checkScreenRecording(), false);
  hs.permissions.requestScreenRecording();
  assert.equal(ctl.screenRecordingRequests, 1);
});

test("runAsync() passes on what the task wrote to stderr", async () => {
  const { hs, ctl } = createHs();
  const ok = hs.task.runAsync("/bin/a", []);
  const bad = hs.task.runAsync("/bin/b", []);
  ctl.tasks[0].finish({ stderr: "warning" });
  ctl.tasks[1].finish({ stdout: "part", stderr: "broken", exitCode: 1 });
  assert.equal((await ok).stderr, "warning");
  await assert.rejects(bad, {
    exitCode: 1,
    stdout: "part",
    stderr: "broken",
    reason: "exit",
  });
});

test("folders are deleted and moved with what is inside them", () => {
  const { hs, ctl } = createHs();
  hs.fs.mkdir("/a");
  hs.fs.mkdir("/a");
  hs.fs.mkdir("/a/sub");
  hs.fs.mkdir("/ab");
  assert.deepEqual(ctl.dirs, ["/a", "/a/sub", "/ab"]);
  ctl.files.set("/a/sub/f", "1");
  ctl.files.set("/ab/f", "2");

  assert.equal(hs.fs.move("/a", "/ab"), false, "the destination exists");
  assert.equal(hs.fs.move("/a", "/a/sub/inside"), false);
  assert.equal(hs.fs.move("/a", "/b"), true);
  assert.deepEqual(ctl.dirs, ["/ab", "/b", "/b/sub"]);
  assert.deepEqual(
    [...ctl.files],
    [
      ["/ab/f", "2"],
      ["/b/sub/f", "1"],
    ],
  );

  assert.equal(hs.fs.deletePath("/b"), true);
  assert.equal(hs.fs.exists("/b"), false);
  assert.deepEqual(ctl.dirs, ["/ab"]);
  assert.deepEqual([...ctl.files.keys()], ["/ab/f"]);
  assert.equal(hs.fs.deletePath("/b"), false);
});

test("a folder exists once a file is in it", () => {
  const { hs, ctl } = createHs();
  ctl.files.set("/a/b/c", "1");
  assert.equal(hs.fs.exists("/a/b"), true);
  assert.equal(hs.fs.exists("/a/bc"), false);
  assert.equal(hs.fs.deletePath("/a"), true);
  assert.equal(ctl.files.size, 0);
});

test("read() takes an offset and a length in bytes, 0 being all", () => {
  const { hs, ctl } = createHs();
  ctl.files.set("/f", "é-abcdef");
  assert.equal(hs.fs.read("/f"), "é-abcdef");
  assert.equal(hs.fs.read("/f", 0, 0), "é-abcdef");
  assert.equal(hs.fs.read("/f", 3), "abcdef");
  assert.equal(hs.fs.read("/f", 3, 2), "ab");
  assert.equal(hs.fs.read("/f", 0, 2), "é");
});

test("write() needs the folder to be there", () => {
  const { hs, ctl } = createHs();
  assert.equal(hs.fs.write("/a/b/f", "1"), false);
  assert.equal(ctl.files.size, 0);
  hs.fs.mkdir("/a/b");
  assert.equal(hs.fs.write("/a/b/f", "1"), true);
  assert.equal(hs.fs.write("/a/f", "1"), true, "mkdir() made its parents");
  ctl.files.set("/seeded/f", "1");
  assert.equal(hs.fs.write("/seeded/g", "1"), true);
  for (const dir of ["", ctl.home, "~", "/tmp", "/private/tmp"])
    assert.equal(hs.fs.write(`${dir}/f`, "1"), true, `${dir}/f`);
  assert.equal(hs.fs.write(`${hs.fs.tempDirectory()}f`, "1"), true);
  assert.equal(hs.fs.write(`${ctl.home}/new/f`, "1"), false);
});
