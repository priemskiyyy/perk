import { Data } from "effect";

/**
 * Nobody could be asked, and that is no "no". Try again soon.
 *
 * @example
 * ```ts
 * Effect.retry({ while: ({ _tag }) => _tag === "AccessUnknown", times: 3 });
 * ```
 */
export class AccessUnknown extends Data.TaggedError("AccessUnknown")<{
  readonly feature: string;
}> {}
