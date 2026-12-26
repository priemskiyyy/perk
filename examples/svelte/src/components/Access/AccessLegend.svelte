<script lang="ts">
  import {
    ACCESS_MEANINGS,
    ACCESS_ORDER,
  } from "examples/shared/lumen/constants/labels";
  import AccessBadge from "src/components/Badge/AccessBadge.svelte";
</script>

<div
  class="flex flex-col gap-2 border-t border-stone-200 pt-4 dark:border-stone-800"
>
  <h4 class="text-sm font-semibold">What each answer means</h4>
  <dl class="flex flex-col gap-2.5">
    {#each ACCESS_ORDER as access (access)}
      <div class="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-3">
        <dt><AccessBadge {access} /></dt>
        <dd class="text-sm text-stone-600 dark:text-stone-400">
          {ACCESS_MEANINGS[access]}
        </dd>
      </div>
    {/each}
  </dl>
</div>
