import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpRequest } from "src/types/HttpRequest";
import type { HttpSnapshot } from "src/types/HttpSnapshot";

/**
 * Options for `remembered()`. `storage` keeps one text, on the device and for
 * every user of it: Perk refuses an answer that belongs to another subject.
 * `longest` bounds an answer without an end, in milliseconds, and defaults to
 * 30 days.
 *
 * `patience` is how long a request may take before the kept answer comes
 * instead, in milliseconds. It defaults to 8 seconds, and has to be shorter
 * than the `timeout` of your Perk, which is 10 seconds by default. A shorter
 * one shows the plan sooner in a tunnel, and gives a slow answer less time.
 *
 * @example
 * ```ts
 * const options: RememberedOptions<HttpEntitlement> = {
 *   request: ({ signal }) => api.entitlements({ signal }),
 *   storage: {
 *     read: () => mmkv.getString("perk") ?? null,
 *     write: (text) => mmkv.set("perk", text),
 *   },
 * };
 * ```
 */
export type RememberedOptions<TEntitlement extends HttpEntitlement> = {
  request: (
    request: HttpRequest,
  ) => HttpSnapshot<TEntitlement> | Promise<HttpSnapshot<TEntitlement>>;
  storage: {
    read: () => string | null | Promise<string | null>;
    write: (text: string) => void | Promise<void>;
  };
  longest?: number;
  patience?: number;
  now?: () => number;
};
