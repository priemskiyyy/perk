import type { ObservableValue } from "@priemskiyyy/perk";
import { writable } from "svelte/store";
import type { Readable } from "svelte/store";

const selectStore = <TValue, TSelection>(
  observable: ObservableValue<TValue>,
  select: (value: TValue) => TSelection,
): Readable<TSelection> => ({
  subscribe(run, invalidate) {
    let active = true;
    let current = select(observable.get());

    const store = writable({ value: current });

    const update = () => {
      if (!active) {
        return;
      }

      const next = select(observable.get());

      if (Object.is(current, next)) {
        return;
      }

      current = next;
      store.set({ value: next });
    };

    const unsubscribe = observable.subscribe(update);

    try {
      update();

      const stop = store.subscribe(
        (snapshot) => run(snapshot.value),
        () => invalidate?.(),
      );

      return () => {
        if (!active) {
          return;
        }

        active = false;
        stop();
        unsubscribe();
      };
    } catch (error) {
      active = false;
      unsubscribe();
      throw error;
    }
  },
});

export const observableStore = <TValue, TSelection>(
  observable: ObservableValue<TValue>,
  select?: (value: TValue) => TSelection,
): Readable<TValue> | Readable<TSelection> => {
  if (select === undefined) {
    return selectStore(observable, (value) => value);
  }

  return selectStore(observable, select);
};
