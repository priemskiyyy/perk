<script lang="ts">
  import { createDevtools } from "@priemskiyyy/perk-devtools/svelte";
  import type { LumenPerk } from "examples/shared/lumen/types/LumenPerk";

  type Props = { perk: LumenPerk };

  let { perk }: Props = $props();
</script>

<div {@attach createDevtools({ perk })}></div>
