function createEventtap() {
  const keystrokes = [];
  const clicks = [];
  let mouse = { x: 0, y: 0 };
  let onKeystroke;
  let onClick;

  const eventtap = {
    keyStroke(mods, key, app = null) {
      const keystroke = { mods, key, app };
      keystrokes.push(keystroke);
      onKeystroke?.(keystroke);
    },
    leftClick(x, y) {
      clicks.push({ x, y });
      onClick?.({ x, y });
    },
  };
  const mouseModule = {
    absolutePosition: () => ({ ...mouse }),
    setAbsolutePosition(x, y) {
      mouse = { x, y };
    },
  };
  const ctl = {
    keystrokes,
    clicks,
    get mouse() {
      return { ...mouse };
    },
    set mouse(position) {
      mouse = { ...position };
    },
    respondToKeystrokes(handler) {
      onKeystroke = handler;
    },
    respondToClicks(handler) {
      onClick = handler;
    },
  };
  return { eventtap, mouse: mouseModule, ctl };
}

module.exports = { createEventtap };
