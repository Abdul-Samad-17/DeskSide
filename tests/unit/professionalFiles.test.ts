import { describe, expect, it } from "vitest";
import {
  makeProfessionalFilePath,
  MAX_FILE_BYTES,
  professionalFileKind,
  validateProfessionalFile,
} from "../../features/files/professional-files";

const userId = "11111111-1111-4111-8111-111111111111";
const fileId = "22222222-2222-4222-8222-222222222222";
const otherId = "33333333-3333-4333-8333-333333333333";

describe("professional files", () => {
  it("accepts the supported types and normalizes JPEG paths to jpg", () => {
    expect(validateProfessionalFile("cv", { name: "cv.pdf", type: "application/pdf", size: 1 }))
      .toEqual({ ok: true, extension: "pdf" });
    for (const [name, type, extension] of [
      ["photo.png", "image/png", "png"],
      ["photo.jpeg", "image/jpeg", "jpg"],
      ["photo.JPG", "image/jpeg", "jpg"],
      ["photo.webp", "image/webp", "webp"],
    ]) {
      expect(validateProfessionalFile("photo", { name, type, size: 1 })).toEqual({ ok: true, extension });
    }
  });

  it("rejects mismatched types, extensions and unsupported formats", () => {
    expect(validateProfessionalFile("cv", { name: "cv.png", type: "image/png", size: 1 }).ok).toBe(false);
    expect(validateProfessionalFile("photo", { name: "photo.pdf", type: "application/pdf", size: 1 }).ok).toBe(false);
    expect(validateProfessionalFile("photo", { name: "photo.png", type: "image/jpeg", size: 1 }).ok).toBe(false);
    expect(validateProfessionalFile("photo", { name: "photo.gif", type: "image/gif", size: 1 }).ok).toBe(false);
    expect(validateProfessionalFile("cv", { name: "cv.pdf", type: "", size: 1 }).ok).toBe(false);
  });

  it("enforces a non-empty file of at most 5 MB", () => {
    const file = { name: "cv.pdf", type: "application/pdf" };
    expect(validateProfessionalFile("cv", { ...file, size: 0 }).ok).toBe(false);
    expect(validateProfessionalFile("cv", { ...file, size: MAX_FILE_BYTES }).ok).toBe(true);
    expect(validateProfessionalFile("cv", { ...file, size: MAX_FILE_BYTES + 1 }).ok).toBe(false);
  });

  it("builds and recognizes paths for each kind", () => {
    const cv = makeProfessionalFilePath(userId, "cv", fileId, "pdf");
    const photo = makeProfessionalFilePath(userId, "photo", fileId, "jpg");
    expect(cv).toBe(`${userId}/cv/${fileId}.pdf`);
    expect(photo).toBe(`${userId}/photo/${fileId}.jpg`);
    expect(professionalFileKind(cv, userId)).toBe("cv");
    expect(professionalFileKind(photo, userId)).toBe("photo");
  });

  it("rejects mismatched kinds, malformed IDs and other paths", () => {
    expect(() => makeProfessionalFilePath(userId, "cv", fileId, "png")).toThrow();
    expect(() => makeProfessionalFilePath(userId, "photo", fileId, "pdf")).toThrow();
    expect(() => makeProfessionalFilePath("../other", "cv", fileId, "pdf")).toThrow();
    expect(() => makeProfessionalFilePath(userId, "cv", "../file", "pdf")).toThrow();
    expect(professionalFileKind(`${userId}/cv/${fileId}.pdf`, otherId)).toBeNull();
    expect(professionalFileKind(`${userId}/photo/${fileId}.pdf`, userId)).toBeNull();
    expect(professionalFileKind(`${userId}/cv/../${fileId}.pdf`, userId)).toBeNull();
  });
});
