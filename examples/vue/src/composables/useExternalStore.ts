import { onScopeDispose, shallowRef } from "vue";

export const useExternalStore = <T>(
  subscribe: (listener: () => void) => () => void,
  getSnapshot: () => T,
) => {
  const value = shallowRef(getSnapshot());

  onScopeDispose(
    subscribe(() => {
      value.value = getSnapshot();
    }),
  );

  return value;
};
