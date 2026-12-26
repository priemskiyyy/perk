import { ArrowsClockwise, SealCheck } from "@phosphor-icons/react";
import { usePerk, usePerkStatus } from "@priemskiyyy/perk-react";
import type React from "react";

import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import { formatCountdown } from "examples/shared/lumen/formatting/formatCountdown";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { Fact } from "src/components/Fact/Fact";
import { Panel } from "src/components/Panel/Panel";
import { useNow } from "src/hooks/useNow";
import { useObservable } from "src/hooks/useObservable";

type EvidencePanelProps = { now: () => number; onRefreshPress: () => void };

export const EvidencePanel: React.FunctionComponent<EvidencePanelProps> = ({
  now,
  onRefreshPress,
}) => {
  const perk = usePerk();
  const status = usePerkStatus();
  const { recheckAt } = useObservable(perk.diagnostics);
  const time = useNow(now);

  const evidence =
    status.state === "ready" || status.state === "error"
      ? status.evidence
      : null;

  return (
    <Panel
      title="Evidence"
      icon={SealCheck}
      shows="What Perk can prove about the answer it accepted. Nothing is upgraded because a promise resolved."
      aside={
        <button
          type="button"
          onClick={onRefreshPress}
          className={buttonStyles({ size: "small" })}
        >
          <ArrowsClockwise aria-hidden="true" size={14} weight="bold" />
          Refresh
        </button>
      }
    >
      <dl className="grid gap-2 sm:grid-cols-2">
        <Fact term="Source" hint="Where the adapter says the answer came from.">
          {evidence?.source ?? "none yet"}
        </Fact>
        <Fact term="Issued" hint="Your API's own timestamp for the answer.">
          {evidence === null || evidence.issuedAt === null
            ? "none"
            : formatClockTime(evidence.issuedAt)}
        </Fact>
        <Fact term="Observed" hint="When Perk accepted it, on Perk's clock.">
          {evidence === null ? "none" : formatClockTime(evidence.observedAt)}
        </Fact>
        <Fact
          term="Revalidated"
          hint="Set only when a fresh remote read is proven."
        >
          {evidence === null || evidence.revalidatedAt === null
            ? "not proven"
            : formatClockTime(evidence.revalidatedAt)}
        </Fact>
        <Fact term="Integrity" hint="The provider's own verification verdict.">
          {evidence?.integrity ?? "unknown"}
        </Fact>
        <Fact
          term="Next recheck"
          hint="The earliest expiry your API sent. Perk reads again then."
        >
          {recheckAt === null
            ? "none scheduled"
            : `${formatClockTime(recheckAt)}, ${formatCountdown(recheckAt, time)}`}
        </Fact>
      </dl>
    </Panel>
  );
};
