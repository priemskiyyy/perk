import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { formatAmount } from "examples/shared/lumen/formatting/formatAmount";
import { formatPerkStatus } from "examples/shared/lumen/formatting/formatPerkStatus";
import type { TimelineEntry } from "examples/shared/lumen/types/TimelineEntry";
import { getLimitAccess } from "examples/shared/lumen/utils/getLimitAccess";
import {
  ACCESS_TONES,
  PERK_STATUS_TONES,
} from "examples/shared/ui/constants/tones";
import type { Tone } from "examples/shared/ui/types/Tone";

type TimelineDescription = { source: string; text: string; tone: Tone };

export const describeTimelineEntry = (
  entry: TimelineEntry,
): TimelineDescription => {
  if (entry.kind === "status") {
    return {
      source: "status",
      text: formatPerkStatus(entry.status),
      tone: PERK_STATUS_TONES[entry.status.state],
    };
  }

  if (entry.kind === "subject") {
    return {
      source: "subject",
      text:
        entry.identity === null
          ? "No subject: access is unknown until a read proves one"
          : `Bound to an ${entry.identity.kind} subject`,
      tone: entry.identity === null ? "warning" : "info",
    };
  }

  if (entry.kind === "amount") {
    return {
      source: entry.name,
      text: `${formatAmount(entry.amount.from)} → ${formatAmount(entry.amount.to)}`,
      tone: ACCESS_TONES[getLimitAccess(0, entry.amount.to)],
    };
  }

  return {
    source: entry.name,
    text: `${ACCESS_LABELS[entry.access.from]} → ${ACCESS_LABELS[entry.access.to]}`,
    tone: ACCESS_TONES[entry.access.to],
  };
};
