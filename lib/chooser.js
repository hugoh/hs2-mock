const { strict } = require("./strict.js");

/** hs.chooser, without rendering. As in HS2, it hides before onSelect is called. */
function createChooser() {
  const choosers = [];

  function create() {
    let visible = false;
    const record = {
      choices: [],
      get visible() {
        return visible;
      },
      choose(text) {
        const item = record.choices.find((choice) => choice.text === text);
        if (!item) throw new Error(`hs2-mock: no choice '${text}'`);
        select(item);
      },
      dismiss: () => select(null),
    };
    function hide() {
      if (!visible) return chooser;
      visible = false;
      chooser.onHide?.();
      return chooser;
    }
    function select(item) {
      if (!visible) throw new Error("hs2-mock: the chooser is not showing");
      hide();
      chooser.onSelect?.(item);
    }
    const chooser = strict("HSChooser", {
      placeholder: "Search...",
      searchSubText: false,
      onSelect: null,
      onHide: null,
      get isVisible() {
        return visible;
      },
      setChoices(choices) {
        record.choices = choices;
        return chooser;
      },
      show() {
        visible = true;
        return chooser;
      },
      hide,
    });
    record.chooser = chooser;
    choosers.push(record);
    return chooser;
  }

  return { module: { create }, ctl: { choosers } };
}

module.exports = { createChooser };
