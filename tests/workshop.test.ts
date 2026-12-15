// @vitest-environment jsdom
import { expect, test, vi } from "vitest";

test("workshop edits and restores a design across transport modes", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  Object.defineProperty(window.SVGElement.prototype, "hasPointerCapture", {
    configurable: true,
    value: () => false,
  });
  await import("../src/main");

  const el = <T extends HTMLElement = HTMLElement>(selector: string) => {
    const node = document.querySelector<T>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
  };
  const click = (selector: string) => el(selector).click();
  expect(el("#part-count").textContent).toBe("0 placed");
  expect(el<HTMLButtonElement>("#place-center").disabled).toBe(true);
  click("#inventory button:not([disabled])");
  click("#place-center");
  expect(el("#part-count").textContent).toBe("1 placed");
  const before = el<HTMLInputElement>("#angle").value;
  click("#rotate");
  expect(el<HTMLInputElement>("#angle").value).not.toBe(before);
  click("#remove");
  expect(el("#part-count").textContent).toBe("0 placed");
  click("#undo");
  expect(el("#part-count").textContent).toBe("1 placed");
  click("#redo");
  expect(el("#part-count").textContent).toBe("0 placed");
  click("#undo");

  click("#run");
  expect(el("#status").textContent).toMatch(/Gravity is on/);
  click("#run");
  expect(el("#status").textContent).toMatch(/Paused/);
  click("#run");
  expect(el("#status").textContent).toMatch(/Gravity is on/);
  click("#reset");
  expect(el("#part-count").textContent).toBe("1 placed");
  expect(el("#status").textContent).toMatch(/Exact design restored/);

  click("#hint");
  expect(el("#hint-text").hidden).toBe(false);
  click('[data-level="6"]');
  expect(el('[data-level="6"]').getAttribute("aria-current")).toBe("step");
  expect(el("#part-count").textContent).toBe("0 placed");
  click('[data-level="0"]');
  expect(el("#part-count").textContent).toBe("1 placed");
  click('[data-level="1"]');
  click('[data-kind="spring"]');
  click("#place-center");
  const spring = el("#bench").querySelector('g[data-id^="part-"]');
  expect(spring?.querySelector('path[stroke="#34515a"]')).not.toBeNull();
  expect(el("#part-count").textContent).toBe("1 placed");
  vi.unstubAllGlobals();
});
