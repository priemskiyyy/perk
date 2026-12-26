import type { ObservableValue } from "@priemskiyyy/perk";
import { PerkError } from "@priemskiyyy/perk";
import {
  computed,
  getCurrentInstance,
  onMounted,
  shallowRef,
  watchEffect,
} from "vue";
import type { ComputedRef, ShallowRef } from "vue";

export const useObservableValue = <TValue>(
  observable: () => ObservableValue<TValue>,
  initial: TValue,
): ComputedRef<TValue> => {
  if (getCurrentInstance() === null) {
    throw new PerkError({
      code: "INVALID_CONFIGURATION",
      message: "Perk composables must run during component setup.",
    });
  }

  const value: ShallowRef<TValue> = shallowRef(initial);

  onMounted(() => {
    watchEffect(
      (onCleanup) => {
        const current = observable();

        let active = true;

        const release = current.subscribe(() => {
          if (active) {
            value.value = current.get();
          }
        });

        onCleanup(() => {
          active = false;
          release();
        });
        value.value = current.get();
      },
      { flush: "sync" },
    );
  });

  return computed(() => value.value);
};
