<script setup lang="ts">
import { FILTER_IDS, FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { PILL_CLASS_NAME } from "examples/shared/ui/styles/pillStyles";
import { segmentStyles } from "examples/shared/ui/styles/segmentStyles";
import AccessIcon from "src/components/Badge/AccessIcon.vue";
import { useAccess } from "src/composables/useAccess";

defineProps<{ filter: FilterId }>();

const emit = defineEmits<{ select: [filter: FilterId] }>();

const access = useAccess();
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
    >
      <h3 class="text-sm font-semibold">Filters</h3>
      <p class="text-xs text-stone-500">Film and Noir need Lumen Pro.</p>
    </div>
    <div role="group" aria-label="Filters" :class="PILL_CLASS_NAME">
      <button
        v-for="id in FILTER_IDS"
        :key="id"
        type="button"
        :aria-pressed="id === filter"
        :disabled="getFeatureAccess(access, FILTERS[id].requires) !== 'granted'"
        :class="segmentStyles({ selected: id === filter })"
        @click="emit('select', id)"
      >
        <AccessIcon
          v-if="getFeatureAccess(access, FILTERS[id].requires) !== 'granted'"
          :access="getFeatureAccess(access, FILTERS[id].requires)"
        />
        {{ FILTERS[id].label }}
      </button>
    </div>
  </div>
</template>
