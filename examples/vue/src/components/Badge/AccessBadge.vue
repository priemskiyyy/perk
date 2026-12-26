<script setup lang="ts">
import type { EntitlementAccess } from "@priemskiyyy/perk";

import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
import AccessIcon from "src/components/Badge/AccessIcon.vue";
import ToneBadge from "src/components/Badge/ToneBadge.vue";

defineProps<{ access: EntitlementAccess }>();
</script>

<template>
  <ToneBadge :tone="ACCESS_TONES[access]">
    <AccessIcon :access="access" />
    {{ ACCESS_LABELS[access] }}
  </ToneBadge>
</template>
