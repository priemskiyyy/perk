export type ShopProduct = {
  readonly name: string;
  readonly isActive: boolean;
  readonly isRecurring: boolean | null;
  readonly isOnce: boolean | null;
};
