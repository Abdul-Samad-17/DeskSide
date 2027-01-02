import { validateProfessionalFile } from "../files/professional-files";

export const DISPLAY_NAME_MAX = 80;

export function validateAvatar(file: { name: string; type: string; size: number }) {
  return validateProfessionalFile("photo", file);
}

/** Kept apart from the professional photo folder, so the two lists never mix. */
export const makeAvatarPath = (userId: string, id: string, extension: string) =>
  `${userId}/avatar/${id}.${extension}`;
