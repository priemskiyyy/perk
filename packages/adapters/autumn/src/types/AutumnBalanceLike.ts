/**
 * The fields of an Autumn `Balance` the adapter reads. Without `unlimited`,
 * the `granted` amount is the limit. Usage and what is left stay on the native
 * record.
 *
 * @example
 * ```ts
 * const messages: AutumnBalanceLike = {
 *   featureId: "messages",
 *   granted: 100,
 *   unlimited: false,
 *   nextResetAt: null,
 * };
 * ```
 */
export type AutumnBalanceLike = {
  readonly featureId: string;
  readonly granted: number;
  readonly unlimited: boolean;
  readonly nextResetAt: number | null;
};
