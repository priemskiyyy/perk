import type { AdapterEvidence } from "@priemskiyyy/perk";

import type { SnapshotEntitlement } from "src/types/SnapshotEntitlement";

/**
 * What the app's Perk reads through `@priemskiyyy/perk-http`. It is plain
 * JSON, by the provider keys of the schema.
 *
 * @example
 * ```ts
 * const snapshot: Snapshot = await perk.for(ada).snapshot();
 *
 * return Response.json(snapshot);
 * ```
 */
export type Snapshot = {
  readonly identity: { readonly id: string; readonly key: string };
  readonly entitlements: { readonly [key: string]: SnapshotEntitlement };
  readonly evidence: AdapterEvidence;
};
