// @vitest-environment jsdom
import { expect, test, vi } from "vitest";

test("keyboard edits, focus loss and notebook restoration preserve the design", async () => {
  vi.resetModules();
  localStorage.clear();
  document.body.innerHTML = '<div id="app"></div>';
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) =>
    frames.push(fn),
  );
  Object.defineProperty(window.SVGElement.prototype, "hasPointerCapture", {
    configurable: true,
    value: () => false,
  });
  await import("../src/main");
  const get = (id: string) => document.getElementById(id)!;
  const dialog = get("help-dialog") as HTMLDialogElement;
  dialog.close = () => {
    dialog.open = false;
  };
  dialog.showModal = () => {
    dialog.open = true;
  };
  const click = (id: string) => get(id).click();
  const key = (name: string, extra: KeyboardEventInit = {}) =>
    get("bench").dispatchEvent(
      new KeyboardEvent("keydown", { key: name, bubbles: true, ...extra }),
    );
  const x = () => Number((get("x") as HTMLInputElement).value);
  get("inventory")
    .querySelector<HTMLButtonElement>("button:not([disabled])")!
    .click();
  key("Escape");
  expect((get("place-center") as HTMLButtonElement).disabled).toBe(true);
  get("inventory")
    .querySelector<HTMLButtonElement>("button:not([disabled])")!
    .click();
  click("place-center");
  const reselect = () => {
    const select = get("placed") as HTMLSelectElement;
    select.selectedIndex = 1;
    select.dispatchEvent(new Event("change"));
  };
  const start = x();
  key("ArrowRight");
  expect(x()).toBe(start + 10);
  key("ArrowLeft", { shiftKey: true });
  expect(x()).toBe(start + 9);
  key("z", { ctrlKey: true });
  reselect();
  expect(x()).toBe(start + 10);
  key("z", { ctrlKey: true, shiftKey: true });
  reselect();
  expect(x()).toBe(start + 9);
  key(" ", { code: "Space" });
  frames.shift()!(performance.now() + 100);
  expect(get("timer").textContent).not.toBe("00.0s");
  window.dispatchEvent(new Event("blur"));
  expect(get("mode-label").textContent).toMatch(/paused/i);
  click("reset");
  click("help");
  expect(dialog.open).toBe(true);
  click("new-notebook");
  expect(dialog.open).toBe(false);
  expect(get("part-count").textContent).toBe("0 placed");
  click("help");
  click("restore-notebook");
  expect(dialog.open).toBe(false);
  expect(get("part-count").textContent).toBe("1 placed");
  vi.unstubAllGlobals();
});
