import { GRANT_SOURCE_LABELS } from "examples/shared/lumen/constants/labels";
import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import type { RememberedRecord } from "examples/shared/lumen/types/RememberedRecord";

export const formatRecord = (record: RememberedRecord) => {
  if (record.access === "unknown") {
    return "the last answer cannot tell";
  }

  const source = GRANT_SOURCE_LABELS[record.source];

  return record.recheckAt === null
    ? source
    : `${source} until ${formatClockTime(record.recheckAt)}`;
};
