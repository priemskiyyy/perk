<script lang="ts">
  import type { EntitlementAccess } from "@priemskiyyy/perk";
  import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
  import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
  import AccessIcon from "src/components/Badge/AccessIcon.svelte";
  import Badge from "src/components/Badge/Badge.svelte";

  type Props = { access: EntitlementAccess };

  let { access }: Props = $props();
</script>

<Badge tone={ACCESS_TONES[access]}>
  <AccessIcon {access} />
  {ACCESS_LABELS[access]}
</Badge>
