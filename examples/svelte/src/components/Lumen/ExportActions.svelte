<script lang="ts">
  import { EXPORT_FORMATS } from "examples/shared/lumen/constants/exportFormats";
  import type { ExportFormat } from "examples/shared/lumen/types/ExportFormat";
  import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
  import { ICONS } from "examples/shared/ui/constants/icons";
  import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
  import AccessIcon from "src/components/Badge/AccessIcon.svelte";
  import BaseIcon from "src/components/BaseIcon/BaseIcon.svelte";
  import { createAccessStore } from "src/utilities/accessStore";

  const access = createAccessStore();

  let exported = $state.raw<ExportFormat | null>(null);
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
    <h3 class="text-sm font-semibold">Export</h3>
    <p class="text-xs text-stone-500">HD needs HD exports.</p>
  </div>
  <div class="flex flex-wrap gap-2">
    {#each EXPORT_FORMATS as format (format.label)}
      {@const featureAccess = getFeatureAccess($access, format.requires)}
      <button
        type="button"
        disabled={featureAccess !== "granted"}
        onclick={() => (exported = format)}
        class={buttonStyles({ size: "small" })}
      >
        {#if featureAccess === "granted"}
          <BaseIcon src={ICONS.downloadSimple} size="small" />
        {:else}
          <AccessIcon access={featureAccess} />
        {/if}
        {format.label}
      </button>
    {/each}
  </div>
  <p role="status" class="min-h-5 text-xs text-stone-500">
    {exported === null ? "" : `Exported sunrise.jpg at ${exported.resolution}.`}
  </p>
</div>
