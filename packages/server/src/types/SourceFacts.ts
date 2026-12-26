import type { Held } from "src/types/Held";

/**
 * What one shop said about an owner. `asked` is when the question was asked,
 * so a slower answer never replaces a newer one. `sold` marks the plans the
 * shop was asked with: with other plans the facts are old.
 *
 * @example
 * ```ts
 * const facts: SourceFacts = { held: [], asked: Date.now(), sold: "1x2y3z" };
 * ```
 */
export type SourceFacts = {
  readonly held: readonly Held[];
  readonly asked: number;
  readonly sold: string;
};
