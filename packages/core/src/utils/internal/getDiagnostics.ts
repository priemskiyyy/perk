import type { RuntimeState } from "src/types/internal/RuntimeState";
import type { PerkDiagnostics } from "src/types/PerkDiagnostics";
import { getLimitAmount } from "src/utils/internal/getLimitAmount";
import { getRecheckAt } from "src/utils/internal/getRecheckAt";

export const getDiagnostics = (
  { status, snapshot }: RuntimeState<unknown, unknown, unknown>,
  {
    adapter,
    entitlements,
    limits,
  }: {
    adapter: string;
    entitlements: ReadonlyMap<string, string>;
    limits: ReadonlyMap<string, string>;
  },
): PerkDiagnostics =>
  Object.freeze({
    adapter,
    status:
      status.state === "error"
        ? Object.freeze({
            state: status.state,
            error: Object.freeze({
              code: status.error.code,
              message: status.error.message,
            }),
            evidence: status.evidence,
          })
        : status,
    identity:
      snapshot === null
        ? null
        : Object.freeze({
            kind: snapshot.identity.id === null ? "anonymous" : "identified",
          }),
    recheckAt: snapshot === null ? null : getRecheckAt(snapshot),
    entitlements: Object.freeze(
      [...entitlements].map(([name, key]) => {
        const record = snapshot?.entitlements.get(key);

        return Object.freeze({
          name,
          key,
          access: record?.access ?? "unknown",
          recheckAt: record?.recheckAt ?? null,
        });
      }),
    ),
    limits: Object.freeze(
      [...limits].map(([name, key]) => {
        const record = snapshot?.entitlements.get(key);

        return Object.freeze({
          name,
          key,
          limit: getLimitAmount(record),
          recheckAt: record?.recheckAt ?? null,
        });
      }),
    ),
  });
