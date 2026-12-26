import { Database, HourglassMedium } from "@phosphor-icons/react";
import type React from "react";

import { GRANT_SOURCE_LABELS } from "examples/shared/lumen/constants/labels";
import { formatCountdown } from "examples/shared/lumen/formatting/formatCountdown";
import { formatSubject } from "examples/shared/lumen/formatting/formatSubject";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { CODE_CLASS_NAME } from "examples/shared/ui/styles/codeStyles";
import { Badge } from "src/components/Badge/Badge";
import { EmptyState } from "src/components/EmptyState/EmptyState";
import { Panel } from "src/components/Panel/Panel";
import { useNow } from "src/hooks/useNow";
import { useObservable } from "src/hooks/useObservable";

type GrantsPanelProps = {
  backend: EntitlementBackend;
  now: () => number;
  onTrialPress: () => void;
};

export const GrantsPanel: React.FunctionComponent<GrantsPanelProps> = ({
  backend,
  now,
  onTrialPress,
}) => {
  const session = useObservable(backend.session);
  const grants = useObservable(backend.grants);
  const time = useNow(now);
  const held = [...(grants.get(session.key) ?? [])];

  return (
    <Panel
      title="Your API holds"
      icon={Database}
      shows={`The decision itself, for ${formatSubject(session.key)}. Perk never computes access from an expiry; it asks again when one passes.`}
      aside={
        <button
          type="button"
          onClick={onTrialPress}
          className={buttonStyles({ size: "small" })}
        >
          <HourglassMedium aria-hidden="true" size={14} weight="bold" />
          Start a 20 s trial
        </button>
      }
    >
      {held.length === 0 ? (
        <EmptyState
          icon={Database}
          title="Nothing granted"
          description="This subject holds no entitlement, so every one is denied. Start a trial, or buy Lumen Pro in the app."
        />
      ) : (
        <ul
          aria-label="Grants"
          className="flex flex-col divide-y divide-stone-200/70 dark:divide-stone-800"
        >
          {held.map(([key, grant]) => {
            const expired = grant.expiresAt !== null && grant.expiresAt <= time;

            return (
              <li
                key={key}
                className="flex flex-wrap items-center gap-2 py-2.5 text-sm"
              >
                <code className={CODE_CLASS_NAME}>{key}</code>
                <span>{GRANT_SOURCE_LABELS[grant.source]}</span>
                <span className="ml-auto">
                  {grant.expiresAt === null ? (
                    <Badge tone="positive">No expiry</Badge>
                  ) : (
                    <Badge tone={expired ? "neutral" : "info"}>
                      {expired
                        ? "Ended"
                        : `Ends ${formatCountdown(grant.expiresAt, time)}`}
                    </Badge>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};
