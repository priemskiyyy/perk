import type { ObservableValue } from "src/types/ObservableValue";
import { isolate } from "src/utils/common/isolate";

export class ValueStore<TValue> {
  #snapshot: { value: TValue };
  #listeners = new Set<() => void>();
  #closed = false;

  constructor(initialValue: TValue) {
    this.#snapshot = { value: initialValue };
  }

  get = () => this.#snapshot.value;

  subscribe = (notify: () => void) => {
    const listener = () => notify();

    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  };

  select<TSelected>(
    project: (value: TValue) => TSelected,
  ): ObservableValue<TSelected> {
    return {
      get: () => project(this.#snapshot.value),
      subscribe: (notify) => {
        let previous = project(this.#snapshot.value);

        return this.subscribe(() => {
          const next = project(this.#snapshot.value);

          if (Object.is(next, previous)) {
            return;
          }

          previous = next;
          notify();
        });
      },
    };
  }

  set(nextValue: TValue) {
    if (this.#closed || Object.is(nextValue, this.#snapshot.value)) {
      return;
    }

    const snapshot = { value: nextValue };

    this.#snapshot = snapshot;

    for (const listener of [...this.#listeners]) {
      if (snapshot !== this.#snapshot) {
        return;
      }

      if (!this.#listeners.has(listener)) {
        continue;
      }

      isolate(listener);
    }
  }

  close() {
    this.#closed = true;
    this.#listeners.clear();
  }
}
