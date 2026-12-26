import { Data } from "effect";

/**
 * They have as many as they may. `plans` are those that allow more.
 *
 * @example
 * ```ts
 * Effect.catchTag("LimitReached", ({ limit }) => Effect.log(`only ${limit}`));
 * ```
 */
export class LimitReached extends Data.TaggedError("LimitReached")<{
  readonly feature: string;
  readonly limit: number;
  readonly used: number;
  readonly plans: readonly string[];
}> {}
