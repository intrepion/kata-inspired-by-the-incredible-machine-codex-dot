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
  const y = () => Number((get("y") as HTMLInputElement).value);
  const angle = () => Number((get("angle") as HTMLInputElement).value);
  const startY = y();
  key("ArrowUp");
  expect(y()).toBe(startY - 10);
  key("r");
  expect(angle()).toBe(5);
  key("r", { shiftKey: true });
  expect(angle()).toBe(0);
  const select = get("placed") as HTMLSelectElement;
  select.value = "";
  select.dispatchEvent(new Event("change"));
  key("Delete");
  expect(get("part-count").textContent).toBe("1 placed");
  const parts = localStorage.getItem("copper-cogs-v1");
  get("levels").click();
  get("inventory").click();
  expect(localStorage.getItem("copper-cogs-v1")).toBe(parts);
  key(" ", { code: "Space" });
  key("Delete");
  expect(get("part-count").textContent).toBe("1 placed");
  frames.shift()!(performance.now() + 100);
  expect(get("timer").textContent).not.toBe("00.0s");
  window.dispatchEvent(new Event("blur"));
  expect(get("mode-label").textContent).toMatch(/paused/i);
  key(" ", { code: "Space" });
  const hidden = vi.spyOn(document, "hidden", "get");
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(get("mode-label").textContent).toMatch(/running/i);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(get("mode-label").textContent).toMatch(/paused/i);
  hidden.mockRestore();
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
