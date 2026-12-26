import { Data } from "effect";

/**
 * No plan of theirs has this. `plans` are those that would help.
 *
 * @example
 * ```ts
 * Effect.catchTag("NotIncluded", ({ plans }) => showPlans(plans));
 * ```
 */
export class NotIncluded extends Data.TaggedError("NotIncluded")<{
  readonly feature: string;
  readonly plans: readonly string[];
}> {}
