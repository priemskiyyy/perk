import type { ObservableValue } from "@priemskiyyy/perk";
import { PerkError } from "@priemskiyyy/perk";
import {
  createEffect,
  createSignal,
  getOwner,
  onCleanup,
  onMount,
  untrack,
} from "solid-js";
import type { Accessor } from "solid-js";

export const useObservableValue = <TValue>(
  observable: Accessor<ObservableValue<TValue>>,
  initial: TValue,
): Accessor<TValue> => {
  if (getOwner() === null) {
    throw new PerkError({
      code: "INVALID_CONFIGURATION",
      message: "Perk primitives must run within a reactive owner.",
    });
  }

  const [value, setValue] = createSignal(initial);

  onMount(() => {
    createEffect(() => {
      const current = observable();

      untrack(() => {
        let active = true;

        const release = current.subscribe(() => {
          if (active) {
            setValue(() => current.get());
          }
        });

        onCleanup(() => {
          active = false;
          release();
        });
        setValue(() => current.get());
      });
    });
  });

  return value;
};
