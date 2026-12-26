import type { KindeAnswerLike } from "src/types/KindeAnswerLike";

/**
 * The part of Kinde's library the adapter calls. The functions of
 * `@kinde/js-utils` satisfy it, and so does what `@kinde-oss/kinde-auth-react`
 * passes on in `/utils`, so the package imports no SDK. All of them read the
 * session that Kinde's provider keeps.
 *
 * @example
 * ```ts
 * import * as kindeUtils from "@kinde-oss/kinde-auth-react/utils";
 *
 * const sdk: KindeLike = kindeUtils;
 * ```
 */
export type KindeLike<TAnswer extends KindeAnswerLike = KindeAnswerLike> = {
  readonly getDecodedToken: () => Promise<{ readonly sub?: string } | null>;
  readonly getCurrentOrganization: () => Promise<string | null>;
  readonly getEntitlements: () => Promise<TAnswer>;
};
