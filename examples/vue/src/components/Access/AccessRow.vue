<script setup lang="ts">
import { useEntitlement, useNativeEntitlement } from "@priemskiyyy/perk-vue";

import { ENTITLEMENTS } from "examples/shared/lumen/constants/entitlements";
import { formatRecord } from "examples/shared/lumen/formatting/formatRecord";
import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";
import { CODE_CLASS_NAME } from "examples/shared/ui/styles/codeStyles";
import AccessBadge from "src/components/Badge/AccessBadge.vue";

const props = defineProps<{ name: EntitlementName }>();

const access = useEntitlement(() => props.name);
const record = useNativeEntitlement(() => props.name);
</script>

<template>
  <li
    :aria-label="ENTITLEMENTS[name].label"
    class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3"
  >
    <span class="flex min-w-0 flex-col">
      <span class="text-sm font-semibold">{{ ENTITLEMENTS[name].label }}</span>
      <span class="text-xs text-stone-500">
        {{ ENTITLEMENTS[name].description }}
      </span>
    </span>
    <span :key="access" class="animate-flash justify-self-end rounded-full">
      <AccessBadge :access="access" />
    </span>
    <span
      class="col-span-2 flex flex-wrap items-center gap-2 text-xs text-stone-500"
    >
      <code :class="CODE_CLASS_NAME">{{ ENTITLEMENTS[name].providerKey }}</code>
      {{ record === null ? "no record from your API" : formatRecord(record) }}
    </span>
  </li>
</template>
