/**
 * Somebody who can have a plan: a person, a team, or whatever the `owners` of
 * your server name.
 *
 * @example
 * ```ts
 * const ada: Owner<"user"> = { type: "user", id: "ada" };
 * ```
 */
export type Owner<TType extends string = string> = {
  readonly type: TType;
  readonly id: string;
};
