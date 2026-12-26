<script lang="ts">
  import { perkStatusStore } from "@priemskiyyy/perk-svelte";
  import { formatPerkStatus } from "examples/shared/lumen/formatting/formatPerkStatus";
  import { PERK_STATUS_TONES } from "examples/shared/ui/constants/tones";
  import { dotStyles } from "examples/shared/ui/styles/dotStyles";
  import Badge from "src/components/Badge/Badge.svelte";

  const status = perkStatusStore();
  const tone = $derived(PERK_STATUS_TONES[$status.state]);
</script>

<Badge {tone}>
  <span aria-hidden="true" class={dotStyles({ tone })}></span>
  {formatPerkStatus($status)}
</Badge>
