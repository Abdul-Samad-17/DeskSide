export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const USER_FILES_LIMIT = 20;
export const FILE_URL_SECONDS = 60;

export type ProfessionalFileKind = "cv" | "photo";
export type FileExtension = "pdf" | "png" | "jpg" | "webp";
type FileDetails = { name: string; type: string; size: number };

const formats: Record<ProfessionalFileKind, Record<string, { extension: FileExtension; suffixes: string[] }>> = {
  cv: { "application/pdf": { extension: "pdf", suffixes: ["pdf"] } },
  photo: {
    "image/png": { extension: "png", suffixes: ["png"] },
    "image/jpeg": { extension: "jpg", suffixes: ["jpg", "jpeg"] },
    "image/webp": { extension: "webp", suffixes: ["webp"] },
  },
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateProfessionalFile(kind: ProfessionalFileKind, file: FileDetails) {
  if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_FILE_BYTES) {
    return { ok: false, message: "Choose a non-empty file no larger than 5 MB." } as const;
  }
  const format = formats[kind][file.type];
  const suffix = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : "";
  if (!format || !suffix || !format.suffixes.includes(suffix)) {
    return {
      ok: false,
      message: kind === "cv" ? "Choose a PDF file for your CV." : "Choose a PNG, JPEG or WebP photo.",
    } as const;
  }
  return { ok: true, extension: format.extension } as const;
}

export function makeProfessionalFilePath(userId: string, kind: ProfessionalFileKind, id: string, extension: FileExtension) {
  const allowed = kind === "cv" ? extension === "pdf" : ["png", "jpg", "webp"].includes(extension);
  if (!uuidPattern.test(userId) || !uuidPattern.test(id) || !allowed) {
    throw new Error("Invalid file path.");
  }
  return `${userId}/${kind}/${id}.${extension}`;
}

export function professionalFileKind(path: string, userId: string): ProfessionalFileKind | null {
  const parts = path.split("/");
  if (parts.length !== 3 || parts[0] !== userId || !uuidPattern.test(userId)) return null;
  const kind = parts[1];
  if (kind !== "cv" && kind !== "photo") return null;
  const [id, extension, extra] = parts[2].split(".");
  if (extra !== undefined || !uuidPattern.test(id)) return null;
  if (kind === "cv" ? extension !== "pdf" : !["png", "jpg", "webp"].includes(extension)) return null;
  return kind;
}
