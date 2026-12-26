import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpRequest } from "src/types/HttpRequest";
import type { HttpSnapshot } from "src/types/HttpSnapshot";

/**
 * Options for `http()`. `request` is the application's own client call,
 * which owns the transport, authentication, retries and response
 * validation. `identify`, when given, changes which user the backend answers
 * for, such as a sign-in. When that user is already signed in it must do
 * nothing, and above all ask no server: it runs before the first read, so a
 * start without internet would fail there. Leave it out when the request's
 * credentials decide the subject.
 * `watch` runs while Perk is started: call `invalidate` when the answer may
 * have changed, such as when the app comes to the front, and return how to
 * stop.
 *
 * @example
 * ```ts
 * http({
 *   request: ({ signal }) => api.entitlements({ signal }),
 *   identify: (id) => session.switchTo(id),
 *   watch: (invalidate) => pulse.on("foreground", invalidate),
 * });
 * ```
 */
export type HttpAdapterOptions<
  TSnapshot extends HttpSnapshot<TEntitlement>,
  TEntitlement extends HttpEntitlement,
> = {
  request: (
    request: HttpRequest,
  ) =>
    | (TSnapshot & HttpSnapshot<TEntitlement>)
    | Promise<TSnapshot & HttpSnapshot<TEntitlement>>;
  identify?: (
    id: string | null,
    options: { readonly signal: AbortSignal },
  ) => void | Promise<void>;
  watch?: (invalidate: () => void) => () => void;
};
