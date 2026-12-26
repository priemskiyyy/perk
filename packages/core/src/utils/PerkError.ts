import type { PerkErrorCode } from "src/types/PerkErrorCode";

const getErrorOptions = (cause: unknown): ErrorOptions | undefined => {
  if (cause === undefined) {
    return undefined;
  }

  return { cause };
};

/**
 * An error Perk created, with a code to branch on. The same object rejects
 * the operation that failed and appears on `perk.status`. An error that the
 * provider SDK or the adapter threw is kept, as it was thrown, as the `cause`.
 *
 * @example
 * ```ts
 * try {
 *   await perk.refresh();
 * } catch (error) {
 *   if (error instanceof PerkError && error.code === "SUPERSEDED") return;
 *   throw error;
 * }
 * ```
 */
export class PerkError extends Error {
  readonly code: PerkErrorCode;

  constructor({
    code,
    message,
    cause,
  }: {
    code: PerkErrorCode;
    message: string;
    cause?: unknown;
  }) {
    super(message, getErrorOptions(cause));
    this.name = "PerkError";
    this.code = code;
  }
}
