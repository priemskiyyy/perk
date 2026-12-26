export const toKnownId = (id: string | null | undefined) =>
  id === undefined || id === "" ? null : id;
