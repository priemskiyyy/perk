import type { ClerkFeature } from "src/types/ClerkFeature";

export const listFeatures = (claim: string): ClerkFeature[] =>
  claim
    .split(",")
    .map((element) => element.trim())
    .map((element) => {
      const [scopes = "", slug = ""] = element.split(":");

      return {
        slug,
        user: scopes.includes("u"),
        organization: scopes.includes("o"),
      };
    });
