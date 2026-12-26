/**
 * What Perk hands an adapter when it opens a session: the provider keys the
 * schema declares, deduplicated; `invalidate`, which asks Perk to read again
 * and is safe to call at any time, as often as the provider likes; and `now`,
 * Perk's clock, for the times an adapter stamps itself, such as when a
 * network answer arrived.
 *
 * @example
 * ```ts
 * const open = ({ invalidate }: AdapterOpenRequest) => {
 *   sdk.onChange(invalidate);
 * };
 * ```
 */
export type AdapterOpenRequest = {
  readonly keys: readonly string[];
  readonly invalidate: () => void;
  readonly now: () => number;
};
