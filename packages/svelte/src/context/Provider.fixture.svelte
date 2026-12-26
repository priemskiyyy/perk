<script lang="ts">
  import Probe from "src/context/Probe.fixture.svelte";
  import { setPerk } from "src/context/setPerk";
  import type { RegisteredPerk } from "src/types/Register";

  let { perk }: { perk: RegisteredPerk } = $props();

  setPerk(() => perk);
</script>

<Probe expected={perk} />
