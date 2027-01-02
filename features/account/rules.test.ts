import { describe, expect, it } from "vitest";
import { makeAvatarPath, validateAvatar } from "./rules";

describe("avatar rules", () => {
  it("accepts images only and keeps them in their own folder", () => {
    expect(validateAvatar({ name: "me.png", type: "image/png", size: 10 }).ok).toBe(true);
    expect(validateAvatar({ name: "me.pdf", type: "application/pdf", size: 10 }).ok).toBe(false);
    expect(makeAvatarPath("u", "i", "png")).toBe("u/avatar/i.png");
  });
});
