import { usePerk } from "@priemskiyyy/perk-react";
import type React from "react";

import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import { useObservable } from "src/hooks/useObservable";

export const StatusBar: React.FunctionComponent = () => {
  const perk = usePerk();
  const diagnostics = useObservable(perk.diagnostics);

  return (
    <footer
      aria-label="Session"
      className="flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200 px-4 py-2 font-mono text-xs text-stone-500 dark:border-stone-800"
    >
      <span className="font-semibold text-stone-600 dark:text-stone-300">
        Perk session
      </span>
      <span>adapter {diagnostics.adapter}</span>
      <span>subject {diagnostics.identity?.kind ?? "none"}</span>
      <span>
        recheck{" "}
        {diagnostics.recheckAt === null
          ? "none"
          : formatClockTime(diagnostics.recheckAt)}
      </span>
    </footer>
  );
};
