export { useEntitlement } from "src/composables/useEntitlement";
export { useEntitlementStatus } from "src/composables/useEntitlementStatus";
export { useLimit } from "src/composables/useLimit";
export { useNativeEntitlement } from "src/composables/useNativeEntitlement";
export { usePerk } from "src/composables/usePerk";
export { usePerkStatus } from "src/composables/usePerkStatus";
export { PerkProvider } from "src/context/PerkProvider";

export type { PerkProviderProps } from "src/context/PerkProvider";
export type {
  Register,
  RegisteredKey,
  RegisteredLimitKey,
  RegisteredNativeEntitlement,
  RegisteredPerk,
  RegisteredSchema,
} from "src/types/Register";
