import type React from "react";

import { SWITCH_LABELS } from "examples/shared/lumen/constants/labels";
import { formatAccount } from "examples/shared/lumen/formatting/formatAccount";
import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import type { SwitchAttempt } from "examples/shared/lumen/types/SwitchAttempt";
import { SWITCH_TONES } from "examples/shared/ui/constants/tones";
import { Badge } from "src/components/Badge/Badge";

type SwitchRowProps = { attempt: SwitchAttempt };

export const SwitchRow: React.FunctionComponent<SwitchRowProps> = ({
  attempt,
}) => {
  const { result } = attempt;

  return (
    <li
      aria-label={`Switch to ${formatAccount(attempt.account)}`}
      className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 py-2"
    >
      <time
        dateTime={new Date(attempt.at).toISOString()}
        className="font-mono text-xs text-stone-500 tabular-nums"
      >
        {formatClockTime(attempt.at)}
      </time>
      <span className="text-sm wrap-anywhere">
        perk.identity(
        {attempt.account === null ? "null" : `"${attempt.account}"`})
      </span>
      <Badge tone={SWITCH_TONES[result.state]}>
        {result.state === "failed" ? result.code : SWITCH_LABELS[result.state]}
      </Badge>
    </li>
  );
};
