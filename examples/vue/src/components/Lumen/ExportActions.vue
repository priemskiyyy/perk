<script setup lang="ts">
import { shallowRef } from "vue";

import { EXPORT_FORMATS } from "examples/shared/lumen/constants/exportFormats";
import type { ExportFormat } from "examples/shared/lumen/types/ExportFormat";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { ICONS } from "examples/shared/ui/constants/icons";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import AccessIcon from "src/components/Badge/AccessIcon.vue";
import BaseIcon from "src/components/BaseIcon/BaseIcon.vue";
import { useAccess } from "src/composables/useAccess";

const access = useAccess();
const exported = shallowRef<ExportFormat | null>(null);
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
    >
      <h3 class="text-sm font-semibold">Export</h3>
      <p class="text-xs text-stone-500">HD needs HD exports.</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <button
        v-for="format in EXPORT_FORMATS"
        :key="format.label"
        type="button"
        :disabled="getFeatureAccess(access, format.requires) !== 'granted'"
        :class="buttonStyles({ size: 'small' })"
        @click="exported = format"
      >
        <BaseIcon
          v-if="getFeatureAccess(access, format.requires) === 'granted'"
          :src="ICONS.downloadSimple"
          size="small"
        />
        <AccessIcon
          v-else
          :access="getFeatureAccess(access, format.requires)"
        />
        {{ format.label }}
      </button>
    </div>
    <p role="status" class="min-h-5 text-xs text-stone-500">
      {{
        exported === null
          ? ""
          : `Exported sunrise.jpg at ${exported.resolution}.`
      }}
    </p>
  </div>
</template>
