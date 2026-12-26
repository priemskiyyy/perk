import type { HttpSnapshot } from "src/types/HttpSnapshot";
import { findSnapshotProblem } from "src/utils/internal/findSnapshotProblem";

const isSnapshot = (value: unknown): value is HttpSnapshot =>
  findSnapshotProblem(value) === null;

/**
 * Checks what your backend sent, and gives it back with its type. Whatever is
 * no answer throws and says which field is wrong, such as the page of a hotel
 * that wants you to sign in to its Wi-Fi. The read fails then, or `remembered`
 * answers. Fields that Perk does not know stay as they are.
 *
 * @example
 * ```ts
 * const response = await fetch(`/api/entitlements?mode=${mode}`, { signal });
 *
 * return parseSnapshot(await response.json());
 * ```
 */
export const parseSnapshot = (value: unknown): HttpSnapshot => {
  if (!isSnapshot(value)) {
    throw new Error(
      `The answer of the backend cannot be read: ${findSnapshotProblem(value)}.`,
    );
  }

  return value;
};
