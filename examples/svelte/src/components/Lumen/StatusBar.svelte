<script lang="ts">
  import { getPerk } from "@priemskiyyy/perk-svelte";
  import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
  import { useExternalStore } from "src/utilities/useExternalStore";

  const perk = getPerk();

  const diagnostics = useExternalStore(
    (listener) => perk.diagnostics.subscribe(listener),
    () => perk.diagnostics.get(),
  );
</script>

<footer
  aria-label="Session"
  class="flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200 px-4 py-2 font-mono text-xs text-stone-500 dark:border-stone-800"
>
  <span class="font-semibold text-stone-600 dark:text-stone-300">
    Perk session
  </span>
  <span>adapter {diagnostics.current.adapter}</span>
  <span>subject {diagnostics.current.identity?.kind ?? "none"}</span>
  <span>
    recheck {diagnostics.current.recheckAt === null
      ? "none"
      : formatClockTime(diagnostics.current.recheckAt)}
  </span>
</footer>
