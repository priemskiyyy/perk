const createHash = (text: string, seed: number, factor: number) => {
  let hash = seed;

  for (const letter of text) {
    hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), factor);
  }

  return (hash >>> 0).toString(36);
};

export const createMark = (plans: object): string => {
  const text = JSON.stringify(
    Object.entries(plans).sort(([one], [other]) => (one < other ? -1 : 1)),
  );

  return `${createHash(text, 0xdeadbeef, 2654435761)}${createHash(text, 0x41c6ce57, 1597334677)}`;
};
