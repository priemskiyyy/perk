import { entitlementStore } from "@priemskiyyy/perk-svelte";
import { derived } from "svelte/store";

export const createAccessStore = () =>
  derived(
    [entitlementStore("pro"), entitlementStore("exports")],
    ([pro, exports]) => ({ pro, exports }),
  );
