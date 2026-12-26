import { usePerk } from "@priemskiyyy/perk-solid";
import type { Component } from "solid-js";

import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import { useExternalStore } from "src/primitives/useExternalStore";

export const StatusBar: Component = () => {
  const perk = usePerk();
  const { diagnostics } = perk();
  const snapshot = useExternalStore(diagnostics.subscribe, diagnostics.get);

  const recheck = () => {
    const { recheckAt } = snapshot();

    return recheckAt === null ? "none" : formatClockTime(recheckAt);
  };

  return (
    <footer
      aria-label="Session"
      class="flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200 px-4 py-2 font-mono text-xs text-stone-500 dark:border-stone-800"
    >
      <span class="font-semibold text-stone-600 dark:text-stone-300">
        Perk session
      </span>
      <span>adapter {snapshot().adapter}</span>
      <span>subject {snapshot().identity?.kind ?? "none"}</span>
      <span>recheck {recheck()}</span>
    </footer>
  );
};
