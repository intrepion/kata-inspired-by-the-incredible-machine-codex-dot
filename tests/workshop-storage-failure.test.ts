// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("failure to archive leaves the current notebook intact", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  await import("../src/main");
  const bench = document.querySelector<SVGSVGElement>("#bench")!;
  bench.hasPointerCapture = () => false;
  const get = (id: string) => document.getElementById(id)!;
  (get("help-dialog") as HTMLDialogElement).showModal = () => {};
  get("inventory")
    .querySelector<HTMLButtonElement>("button:not([disabled])")!
    .click();
  get("place-center").click();
  const old = localStorage.getItem("copper-cogs-v1");
  expect(old).not.toBeNull();
  const write = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key,
    value,
  ) {
    if (key === "copper-cogs-archive-v1")
      throw new DOMException("Storage is full", "QuotaExceededError");
    write.call(this, key, value);
  });
  get("help").click();
  get("new-notebook").click();
  expect(get("status").textContent).toMatch(/Nothing was cleared/);
  expect(get("part-count").textContent).toBe("1 placed");
  expect(localStorage.getItem("copper-cogs-v1")).toBe(old);
  expect(localStorage.getItem("copper-cogs-archive-v1")).toBeNull();
});
