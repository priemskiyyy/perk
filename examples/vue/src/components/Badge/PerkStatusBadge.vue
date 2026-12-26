<script setup lang="ts">
import { usePerkStatus } from "@priemskiyyy/perk-vue";
import { computed } from "vue";

import { formatPerkStatus } from "examples/shared/lumen/formatting/formatPerkStatus";
import { PERK_STATUS_TONES } from "examples/shared/ui/constants/tones";
import { dotStyles } from "examples/shared/ui/styles/dotStyles";
import ToneBadge from "src/components/Badge/ToneBadge.vue";

const status = usePerkStatus();
const tone = computed(() => PERK_STATUS_TONES[status.value.state]);
</script>

<template>
  <ToneBadge :tone="tone">
    <span aria-hidden="true" :class="dotStyles({ tone })" />
    {{ formatPerkStatus(status) }}
  </ToneBadge>
</template>
