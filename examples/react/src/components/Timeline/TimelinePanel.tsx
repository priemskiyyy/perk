import {
  ArrowsClockwise,
  ClockCounterClockwise,
  Power,
  Prohibit,
} from "@phosphor-icons/react";
import { usePerkStatus } from "@priemskiyyy/perk-react";
import type React from "react";

import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { EmptyState } from "src/components/EmptyState/EmptyState";
import { Panel } from "src/components/Panel/Panel";
import { TimelineRow } from "src/components/Timeline/TimelineRow";
import { useEventLog } from "src/hooks/useEventLog";

type TimelinePanelProps = {
  runtime: LumenRuntime;
  onRefreshPress: () => void;
  onRestartPress: () => void;
  onDisposePress: () => void;
};

export const TimelinePanel: React.FunctionComponent<TimelinePanelProps> = ({
  runtime,
  onRefreshPress,
  onRestartPress,
  onDisposePress,
}) => {
  const status = usePerkStatus();
  const entries = useEventLog(runtime.timeline);
  const disposed = status.state === "disposed";

  return (
    <Panel
      title="Timeline"
      icon={ClockCounterClockwise}
      shows="What perk.diagnostics said, newest first: the status, whether the subject is anonymous, and each access change. It names no user."
      aside={
        <>
          <button
            type="button"
            disabled={disposed}
            onClick={onRefreshPress}
            className={buttonStyles({ size: "small" })}
          >
            <ArrowsClockwise aria-hidden="true" size={14} weight="bold" />
            Refresh
          </button>
          <button
            type="button"
            onClick={onRestartPress}
            className={buttonStyles({ size: "small" })}
          >
            <Power aria-hidden="true" size={14} weight="bold" />
            Restart
          </button>
          <button
            type="button"
            disabled={disposed}
            onClick={onDisposePress}
            className={buttonStyles({ size: "small" })}
          >
            <Prohibit aria-hidden="true" size={14} weight="bold" />
            Dispose
          </button>
        </>
      }
    >
      {entries.length === 0 ? (
        <EmptyState
          icon={ClockCounterClockwise}
          title="Nothing recorded yet"
          description="Status changes, subject changes and access changes appear here."
        />
      ) : (
        <ol
          aria-label="Timeline events"
          className="flex max-h-[28rem] flex-col divide-y divide-stone-200/70 overflow-y-auto text-sm dark:divide-stone-800"
        >
          {entries.map((entry) => (
            <TimelineRow key={entry.id} entry={entry} />
          ))}
        </ol>
      )}
    </Panel>
  );
};
