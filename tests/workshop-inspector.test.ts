// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

test("fine adjustments validate bounds and the workshop pauses when hidden or when help opens", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  await import("../src/main");
  const get = (id: string) => document.getElementById(id)!;
  const click = (id: string) => get(id).click();
  const bench = document.querySelector<SVGSVGElement>("#bench")!;
  bench.hasPointerCapture = () => false;
  const enter = (id: string, value: string) => {
    (get(id) as HTMLInputElement).value = value;
  };
  const key = (
    key: string,
    target: Element = bench,
    options: KeyboardEventInit = {},
  ) =>
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, ...options }),
    );
  const saved = () =>
    JSON.parse(localStorage.getItem("copper-cogs-v1")!).designs.power;
  const status = () => get("status").textContent;

  document.querySelector<HTMLButtonElement>('[data-level="4"]')!.click();
  expect(get("objective").textContent).toMatch(/Switch on/);
  document.querySelector<HTMLButtonElement>('[data-kind="fan"]')!.click();
  click("place-center");
  enter("x", "180");
  enter("y", "300");
  enter("angle", "185");
  click("apply");
  expect(status()).toMatch(/blocked/);
  expect(saved()[0]).toMatchObject({ x: 200, y: 200, angle: 0 });
  enter("x", "180");
  enter("y", "300");
  enter("angle", "20");
  click("apply");
  expect(saved()[0]).toMatchObject({ x: 180, y: 300, angle: 20 });
  key("r", bench, { shiftKey: true });
  key("ArrowDown");
  expect(saved()[0]).toMatchObject({ x: 180, y: 310, angle: 15 });
  key("Delete", get("x"));
  expect(get("part-count").textContent).toBe("1 placed");
  key("Delete");
  expect(get("part-count").textContent).toBe("0 placed");

  const dialog = get("help-dialog") as HTMLDialogElement;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  click("run");
  click("help");
  expect(dialog.open).toBe(true);
  expect(get("mode-label").textContent).toMatch(/paused/i);
  key(" ", bench, { code: "Space" });
  expect(get("mode-label").textContent).toMatch(/paused/i);
  click("close-help");
  expect(dialog.open).toBe(false);
  click("run");
  expect(get("mode-label").textContent).toMatch(/running/i);
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: true,
  });
  document.dispatchEvent(new Event("visibilitychange"));
  expect(get("mode-label").textContent).toMatch(/paused/i);
  Reflect.deleteProperty(document, "hidden");
});
