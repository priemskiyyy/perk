import type { Change } from "src/types/Change";

/**
 * Options of `createTestPerk()`. `changed` is your own handler, to see what it
 * does. It hears each change after the test has written it down.
 *
 * @example
 * ```ts
 * const options: TestPerkOptions = { changed: createChangeHandler({ mail }) };
 * ```
 */
export type TestPerkOptions<
  TType extends string = string,
  TPlan extends string = string,
  TSource extends string = string,
> = {
  changed?: (
    change: Change<TType, TPlan, TSource | "gift">,
    tools: { job: { id: string } },
  ) => Promise<void>;
};
