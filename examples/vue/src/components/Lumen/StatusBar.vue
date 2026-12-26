<script setup lang="ts">
import { usePerk } from "@priemskiyyy/perk-vue";

import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import { useExternalStore } from "src/composables/useExternalStore";

const perk = usePerk();

const diagnostics = useExternalStore(
  perk.value.diagnostics.subscribe,
  perk.value.diagnostics.get,
);
</script>

<template>
  <footer
    aria-label="Session"
    class="flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200 px-4 py-2 font-mono text-xs text-stone-500 dark:border-stone-800"
  >
    <span class="font-semibold text-stone-600 dark:text-stone-300">
      Perk session
    </span>
    <span>adapter {{ diagnostics.adapter }}</span>
    <span>subject {{ diagnostics.identity?.kind ?? "none" }}</span>
    <span>
      recheck
      {{
        diagnostics.recheckAt === null
          ? "none"
          : formatClockTime(diagnostics.recheckAt)
      }}
    </span>
  </footer>
</template>
