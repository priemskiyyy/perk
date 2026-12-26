<script lang="ts">
  import { FILTER_IDS, FILTERS } from "examples/shared/lumen/constants/filters";
  import type { FilterId } from "examples/shared/lumen/types/FilterId";
  import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
  import { PILL_CLASS_NAME } from "examples/shared/ui/styles/pillStyles";
  import { segmentStyles } from "examples/shared/ui/styles/segmentStyles";
  import AccessIcon from "src/components/Badge/AccessIcon.svelte";
  import { createAccessStore } from "src/utilities/accessStore";

  type Props = {
    filter: FilterId;
    onFilterSelect: (filter: FilterId) => void;
  };

  let { filter, onFilterSelect }: Props = $props();

  const access = createAccessStore();
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
    <h3 class="text-sm font-semibold">Filters</h3>
    <p class="text-xs text-stone-500">Film and Noir need Lumen Pro.</p>
  </div>
  <div role="group" aria-label="Filters" class={PILL_CLASS_NAME}>
    {#each FILTER_IDS as id (id)}
      {@const featureAccess = getFeatureAccess($access, FILTERS[id].requires)}
      <button
        type="button"
        aria-pressed={id === filter}
        disabled={featureAccess !== "granted"}
        onclick={() => onFilterSelect(id)}
        class={segmentStyles({ selected: id === filter })}
      >
        {#if featureAccess !== "granted"}
          <AccessIcon access={featureAccess} />
        {/if}
        {FILTERS[id].label}
      </button>
    {/each}
  </div>
</div>
