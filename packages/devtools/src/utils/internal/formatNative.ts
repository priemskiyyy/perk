export const formatNative = (value: unknown) => {
  const ancestors: unknown[] = [];

  try {
    return JSON.stringify(
      value,
      function (this: unknown, _key: string, current: unknown) {
        if (typeof current !== "object" || current === null) {
          return current;
        }

        while (ancestors.length > 0 && ancestors.at(-1) !== this) {
          ancestors.pop();
        }

        if (ancestors.includes(current)) {
          return "[Circular]";
        }

        ancestors.push(current);

        return current;
      },
      2,
    );
  } catch (cause) {
    return `The snapshot cannot be shown as JSON: ${cause instanceof Error ? cause.message : String(cause)}`;
  }
};
