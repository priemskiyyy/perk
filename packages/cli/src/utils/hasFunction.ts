export const hasFunction = (value: unknown, name: string): value is object =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, name) === "function";
