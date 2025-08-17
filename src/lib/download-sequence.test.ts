import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { createImageSequenceZip } from "./download-sequence";

describe("createImageSequenceZip", () => {
  it("packages one image per step into a zip", async () => {
    const calls: number[] = [];
    const zip = await createImageSequenceZip(
      3,
      async (step) => {
        calls.push(step);
        return Buffer.from(`image-${step}`);
      },
      "image"
    );
    expect(calls).toEqual([0, 1, 2]);
    const content = await zip.generateAsync({ type: "nodebuffer" });
    const loaded = await JSZip.loadAsync(content);
    const files = Object.keys(loaded.files).filter((f) => !loaded.files[f].dir);
    expect(files).toEqual([
      "image-1.png",
      "image-2.png",
      "image-3.png",
    ]);
    const first = await loaded.file("image-1.png")!.async("nodebuffer");
    expect(first.toString()).toBe("image-0");
  });

  it("propagates capture errors", async () => {
    await expect(
      createImageSequenceZip(
        2,
        async (step) => {
          if (step === 1) throw new Error("boom");
          return Buffer.from("ok");
        },
        "img"
      )
    ).rejects.toThrow("boom");
  });

  it("throws if steps is not positive", async () => {
    await expect(
      createImageSequenceZip(0, async () => Buffer.from(""))
    ).rejects.toThrow("steps must be greater than 0");
  });
});

