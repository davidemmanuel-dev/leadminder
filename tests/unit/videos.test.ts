import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VIDEOS } from "@/lib/help/videos";

describe("how-to videos", () => {
  it("has a file for every page that offers one", () => {
    for (const { file } of Object.values(VIDEOS)) expect(existsSync(`public/howto/${file}.mp4`), file).toBe(true);
  });
});
