<script lang="ts">
  import { ICONS } from "examples/shared/ui/constants/icons";
  import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
  import BaseIcon from "src/components/BaseIcon/BaseIcon.svelte";
  import IconTile from "src/components/IconTile/IconTile.svelte";

  type Props = { onBuyPress: () => void; onTrialPress: () => void };

  let { onBuyPress, onTrialPress }: Props = $props();
</script>

<div
  role="region"
  aria-label="Upgrade"
  class="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/60 dark:bg-teal-950/30"
>
  <div class="flex items-start gap-3">
    <IconTile icon={ICONS.crown} size="small" />
    <div class="flex flex-col gap-0.5">
      <p class="text-sm font-semibold">Unlock Film and Noir</p>
      <p class="text-sm text-stone-600 dark:text-stone-400">
        Your API says this account has no Lumen Pro. Buying it or starting a
        trial changes that answer, and Perk reads it again.
      </p>
    </div>
  </div>
  <div class="flex flex-wrap gap-2">
    <button
      type="button"
      onclick={onBuyPress}
      class={buttonStyles({ variant: "primary", size: "small" })}
    >
      <BaseIcon src={ICONS.shoppingCart} size="small" />
      Buy Lumen Pro
    </button>
    <button
      type="button"
      onclick={onTrialPress}
      class={buttonStyles({ size: "small" })}
    >
      <BaseIcon src={ICONS.hourglassMedium} size="small" />
      Start a 20 s trial
    </button>
  </div>
</div>
