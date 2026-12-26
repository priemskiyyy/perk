export type CreemPage<TItem> = {
  items: readonly TItem[];
  pagination: { nextPage: number | null };
};
