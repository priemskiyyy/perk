/**
 * The part of Clerk the adapter calls: the `Clerk` your application loaded
 * satisfies it, also as `useClerk()` hands it out, so the package imports no
 * SDK. `session` is `undefined` until Clerk has loaded, and while it goes from
 * one session to another. The adapter cannot sign anybody in or out, or open a
 * checkout.
 *
 * @example
 * ```ts
 * import { Clerk } from "@clerk/clerk-js";
 *
 * const sdk: ClerkLike = new Clerk(CLERK_PUBLISHABLE_KEY);
 * ```
 */
export type ClerkLike = {
  readonly session:
    | {
        readonly getToken: (options: {
          skipCache: boolean;
        }) => Promise<string | null>;
      }
    | null
    | undefined;
  readonly addListener: (listener: () => void) => () => void;
};
