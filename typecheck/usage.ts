// Type-checked, never run: the declarations compile and read as tests use them.
import { createHs, loadSpoon } from "..";

export async function usage() {
  const { hs, ctl } = createHs();
  const spoon = loadSpoon(".", hs);
  ctl.addApp({ bundleID: "a" });
  ctl.respondToTasks((task) => ({ stdout: task.args }));
  await ctl.advance(1);
  ctl.menubarItems[0].click();
  ctl.discover({ identifier: "a", rssi: -50 });
  const root = ctl.element({ role: "AXWindow", children: [] });
  ctl.window(root, { isStandard: false });
  // @ts-expect-error a control that does not exist
  ctl.nope();
  // @ts-expect-error seconds are a number
  await ctl.advance("1");
  return spoon;
}
