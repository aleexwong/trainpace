import { describe, it, expect } from "vitest";
import manifest from "@/data/course-elevation.json";
import marathonData from "@/data/marathon-data.json";
import { courseGainLoss, isMeasuredCourse } from "../courseElevation";
import { elevationSourceNote } from "../courseFormat";
import { profileGainLoss } from "../utils";

const prof = (ele: number[], stepKm = 0.1) =>
  ele.map((elevation, i) => ({ distanceKm: i * stepKm, elevation }));

describe("profileGainLoss (the one course method)", () => {
  it("flat is 0/0", () => {
    expect(profileGainLoss(prof([10, 10, 10, 10]))).toEqual({ gain: 0, loss: 0 });
  });
  it("counts a known climb and descent", () => {
    expect(profileGainLoss(prof([0, 25, 50, 35, 20]))).toEqual({ gain: 50, loss: 30 });
  });
  it("ignores ±1 m jitter on flat ground", () => {
    const noisy = Array.from({ length: 200 }, (_, i) => 10 + (i % 2 ? 1 : -1));
    expect(profileGainLoss(prof(noisy))).toEqual({ gain: 0, loss: 0 });
  });
});

describe("course elevation manifest", () => {
  const data = marathonData as Record<string, { elevationGain: number; elevationLoss: number; faq?: { answer: string }[] }>;

  it.each(Object.entries(manifest.courses))("%s: marathon-data and FAQ match the manifest", (key, c) => {
    expect(data[key].elevationGain).toBe(c.gainM);
    expect(data[key].elevationLoss).toBe(c.lossM);
    const gainClaims = (data[key].faq ?? [])
      .flatMap((f) => [...f.answer.matchAll(/(\d+)m \(\d+ft\) of elevation gain/g)])
      .map((m) => Number(m[1]));
    for (const g of gainClaims) expect(g).toBe(c.gainM);
  });

  it("every course names its elevation source, and only measured ones say GPX", () => {
    for (const [key, course] of Object.entries(marathonData)) {
      expect(elevationSourceNote(course.elevationSource), key).toBeTruthy();
      expect(course.elevationSource === "gpx", key).toBe(isMeasuredCourse(key));
    }
  });

  it("the FAQ quotes the same gain as the course facts", () => {
    for (const [key, course] of Object.entries(marathonData)) {
      for (const { answer } of course.faq) {
        for (const [, gain] of answer.matchAll(/(\d+)m (?:\(\d[\d,]*ft\) )?of elevation gain/g)) {
          expect(Number(gain), key).toBe(course.elevationGain);
        }
      }
    }
  });

  it("uses the manifest for its own route doc", () => {
    const b = manifest.courses.boston;
    expect(courseGainLoss("boston", b.docId)).toEqual({ gain: b.gainM, loss: b.lossM });
    expect(courseGainLoss("boston")).toEqual({ gain: b.gainM, loss: b.lossM });
  });

  it("a different route doc (new edition) is measured, not given Boston's numbers", () => {
    expect(courseGainLoss("boston", "someOtherDoc", prof([0, 25, 50, 35, 20]))).toEqual({ gain: 50, loss: 30 });
    expect(courseGainLoss("boston", "someOtherDoc")).toBeNull();
  });

  it("unmeasured courses return null so pages keep their old source", () => {
    expect(isMeasuredCourse("tokyo")).toBe(false);
    expect(courseGainLoss("tokyo", "x", prof([0, 50]))).toBeNull();
  });
});
