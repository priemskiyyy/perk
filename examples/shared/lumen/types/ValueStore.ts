import type { ObservableValue } from "@priemskiyyy/perk";

export type ValueStore<T> = ObservableValue<T> & { set: (next: T) => void };
