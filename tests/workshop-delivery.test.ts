// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("a settled delivery is awarded once, while a missed experiment times out", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.setItem(
    "copper-cogs-v1",
    JSON.stringify({
      version: 1,
      muted: true,
      completed: [],
      designs: {
        first: [
          { id: "winning-ramp", kind: "ramp", x: 270, y: 290, angle: 25 },
        ],
      },
    }),
  );
  vi.useFakeTimers();
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) =>
    frames.push(frame),
  );

  let now = performance.now();
  await import("../src/main");
  document.querySelector<SVGSVGElement>("#bench")!.hasPointerCapture = () =>
    false;
  const get = (id: string) => document.getElementById(id)!;
  const click = (id: string) => get(id).click();
  const status = () => get("status").textContent!;
  const advance = (until: RegExp) => {
    for (let i = 0; i < 650 && !until.test(status()); i++) {
      now += 50;
      frames.shift()!(now);
    }
  };
  click("run");
  advance(/Delivered!/);
  expect(status()).toMatch(/Delivered!/);
  expect(get("progress").textContent).toBe("1 / 6 delivered");
  expect(get("mode-label").textContent).toMatch(/paused/i);
  vi.advanceTimersByTime(150);
  expect(JSON.parse(localStorage.getItem("copper-cogs-v1")!).completed).toEqual(
    ["first"],
  );
  click("reset");
  click("run");
  advance(/Delivered!/);
  expect(status()).toMatch(/Delivered!/);
  expect(get("progress").textContent).toBe("1 / 6 delivered");

  document.querySelector<HTMLButtonElement>('[data-level="1"]')!.click();
  click("run");
  advance(/Experiment complete/);
  expect(status()).toMatch(/Experiment complete/);
  expect(get("mode-label").textContent).toMatch(/paused/i);
  expect(get("progress").textContent).toBe("1 / 6 delivered");

  document.querySelector<HTMLButtonElement>('[data-level="4"]')!.click();
  expect(get("bench").querySelector('[fill="#d6dfc8"]')).not.toBeNull();
  click("run");
  for (
    let i = 0;
    i < 60 && !get("bench").querySelector('[fill="#75ac78"]');
    i++
  ) {
    now += 50;
    frames.shift()!(now);
  }
  expect(get("bench").querySelector('[fill="#75ac78"]')).not.toBeNull();
});
