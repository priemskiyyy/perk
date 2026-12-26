import { createSubscriber } from "svelte/reactivity";

export const useExternalStore = <T>(
  subscribe: (listener: () => void) => () => void,
  getSnapshot: () => T,
): { readonly current: T } => {
  const track = createSubscriber(subscribe);

  return {
    get current() {
      track();

      return getSnapshot();
    },
  };
};
