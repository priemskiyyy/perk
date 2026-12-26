/**
 * What Schematic says about one flag, as its API sends it. The amount of a
 * feature stands in `entitlement`, or in the `feature_` fields where Schematic
 * leaves that out.
 *
 * @example
 * ```ts
 * const getRest = ({ entitlement }: SchematicCheck) =>
 *   (entitlement?.allocation ?? 0) - (entitlement?.usage ?? 0);
 * ```
 */
export type SchematicCheck = {
  readonly flag: string;
  readonly value: boolean;
  readonly flag_id?: string | null;
  readonly reason?: string;
  readonly error?: string | null;
  readonly rule_type?: string | null;
  readonly feature_allocation?: number | null;
  readonly feature_usage?: number | null;
  readonly feature_usage_reset_at?: string | null;
  readonly entitlement?: {
    readonly value_type?: string;
    readonly allocation?: number | null;
    readonly usage?: number | null;
    readonly metric_reset_at?: string | null;
    readonly soft_limit?: number | null;
    readonly credit_remaining?: number | null;
  } | null;
};
