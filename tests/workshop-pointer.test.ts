// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

test("scaled bench placement, capture cancellation and drag commit preserve the saved position", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  await import("../src/main");
  const bench = document.querySelector<SVGSVGElement>("#bench")!;
  bench.getBoundingClientRect = () => new DOMRect(34, 20, 480, 300);
  let capture: number | undefined;
  bench.setPointerCapture = (id) => {
    capture = id;
  };
  bench.hasPointerCapture = (id) => capture === id;
  bench.releasePointerCapture = (id) => {
    expect(capture).toBe(id);
    capture = undefined;
  };
  const send = (
    kind: string,
    x: number,
    y: number,
    target: Element = bench,
    pointerId = 1,
    isPrimary = true,
  ) => {
    const event = new MouseEvent(kind, {
      bubbles: true,
      cancelable: true,
      clientX: 34 + x / 2,
      clientY: 20 + y / 2,
    });
    Object.defineProperties(event, {
      pointerId: { value: pointerId },
      isPrimary: { value: isPrimary },
    });
    target.dispatchEvent(event);
  };
  const savedX = () =>
    JSON.parse(localStorage.getItem("copper-cogs-v1")!).designs.first[0].x;
  const part = () =>
    bench.querySelector<SVGGElement>('g[data-id]:not([data-id^="fixed-"])')!;
  document.querySelector<HTMLButtonElement>('[data-kind="ramp"]')!.click();
  send("pointerdown", 270, 290, bench, 2, false);
  expect(part()).toBeNull();
  send("pointerdown", 0, 0);
  expect(document.querySelector("#status")!.textContent).toMatch(
    /blocked|outside/,
  );
  send("pointerdown", 273, 292);
  expect(part().getAttribute("transform")).toMatch(/translate\(270 290\)/);
  expect(savedX()).toBe(270);
  send("pointerdown", 270, 290, part());
  expect(capture).toBe(1);
  send("pointermove", 375, 290, bench, 2);
  expect(part().getAttribute("transform")).toMatch(/translate\(270 290\)/);
  send("pointermove", 376, 290);
  expect(part().getAttribute("transform")).toMatch(/translate\(380 290\)/);
  expect(savedX()).toBe(270);
  send("pointercancel", 376, 290);
  expect(capture).toBeUndefined();
  expect(part().getAttribute("transform")).toMatch(/translate\(270 290\)/);
  send("pointerdown", 270, 290, part());
  send("pointermove", 376, 290);
  capture = undefined;
  send("lostpointercapture", 376, 290);
  expect(part().getAttribute("transform")).toMatch(/translate\(270 290\)/);
  send("pointerdown", 270, 290, part());
  send("pointermove", 376, 290);
  send("pointerup", 376, 290);
  expect(capture).toBeUndefined();
  expect(savedX()).toBe(380);
  // A tap selects without changing the design, and stale events are ignored.
  send("pointerdown", 380, 290, part());
  send("pointerup", 380, 290, bench, 2);
  send("pointercancel", 380, 290, bench, 2);
  send("lostpointercapture", 380, 290, bench, 2);
  expect(capture).toBe(1);
  send("pointerup", 380, 290);
  expect(capture).toBeUndefined();
  expect(savedX()).toBe(380);
  send("pointerdown", 380, 290, part());
  send("pointermove", 420, 290);
  document.querySelector<HTMLButtonElement>("#reset")!.click();
  expect(capture).toBeUndefined();
  expect(part().getAttribute("transform")).toMatch(/translate\(380 290\)/);
  expect(savedX()).toBe(380);
  send("pointerdown", 30, 30);
  expect(document.querySelector("#selection")!.textContent).toMatch(
    /select a placed part/i,
  );
  expect(savedX()).toBe(380);
});
