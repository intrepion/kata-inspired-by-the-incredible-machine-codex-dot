// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("the sound toggle reuses its audio context and a failed save leaves the workshop open", async () => {
  document.body.innerHTML = '<div id="app"></div>';
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  const oscillator = () => ({
    frequency: { value: 0 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    type: "",
  });
  const tones: ReturnType<typeof oscillator>[] = [];
  const gain = {
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  };
  const resume = vi.fn(async () => {});
  const destination = {};
  const create = vi.fn(function () {
    return {
      destination,
      currentTime: 2,
      resume,
      createOscillator() {
        const tone = oscillator();
        tones.push(tone);
        return tone;
      },
      createGain: () => gain,
    };
  });
  vi.stubGlobal("AudioContext", create);
  const read = vi
    .spyOn(Storage.prototype, "getItem")
    .mockImplementationOnce(() => {
      throw new DOMException("Storage disabled", "SecurityError");
    });
  await import("../src/main");
  expect(read).toHaveBeenCalled();
  const button = (id: string) => document.querySelector<HTMLButtonElement>(id)!;
  const bench = document.querySelector<SVGSVGElement>("#bench")!;
  bench.hasPointerCapture = () => false;
  expect(tones).toHaveLength(0);
  button("#mute").click();
  expect(tones).toHaveLength(0);
  button("#mute").click();
  expect(tones[0].frequency.value).toBe(440);
  expect(tones[0].type).toBe("sine");
  expect(tones[0].start).toHaveBeenCalledOnce();
  expect(tones[0].stop).toHaveBeenCalledWith(2.2);
  expect(gain.connect).toHaveBeenCalledWith(destination);
  expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.035, 2);
  expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
    0.001,
    2.18,
  );
  button("#run").click();
  expect(tones[1].frequency.value).toBe(220);
  expect(create).toHaveBeenCalledOnce();
  expect(resume).toHaveBeenCalledTimes(2);
  button("#reset").click();
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("Storage full", "QuotaExceededError");
  });
  button("#mute").click();
  expect(document.querySelector("#status")?.textContent).toMatch(
    /storage unavailable/i,
  );
  expect(tones).toHaveLength(2);
  expect(document.querySelector("#mode-label")?.textContent).toBe(
    "DESIGN MODE",
  );
});
