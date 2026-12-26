<script setup lang="ts">
import type { EntitlementAccess } from "@priemskiyyy/perk";

import { ACCESS_ICONS } from "examples/shared/ui/constants/icons";
import BaseIcon from "src/components/BaseIcon/BaseIcon.vue";

defineProps<{ access: EntitlementAccess }>();
</script>

<template>
  <BaseIcon
    :src="ACCESS_ICONS[access]"
    size="xsmall"
    :class="{ 'animate-spin': access === 'unknown' }"
  />
</template>
