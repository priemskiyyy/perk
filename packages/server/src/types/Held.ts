import type { ActiveHeld } from "src/types/ActiveHeld";
import type { OverHeld } from "src/types/OverHeld";

/**
 * One plan of somebody, as a shop tells it. Every shop says it in these words.
 *
 * @example
 * ```ts
 * const isOpen = (held: Held) => held.status === "active";
 * ```
 */
export type Held<TPlan extends string = string> =
  ActiveHeld<TPlan> | OverHeld<TPlan>;
