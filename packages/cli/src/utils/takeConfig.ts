import { CommandError } from "src/utils/CommandError";

const FLAG = "--config";

const readName = (name: string | undefined) => {
  if (name === undefined || name === "" || name.startsWith("--")) {
    throw new CommandError(
      `${FLAG} needs a file, such as ${FLAG} perk.production.ts.`,
    );
  }

  return name;
};

export const takeConfig = (
  words: readonly string[],
): { config: string | null; words: string[] } => {
  const at = words.findIndex(
    (word) => word === FLAG || word.startsWith(`${FLAG}=`),
  );

  if (at === -1) {
    return { config: null, words: [...words] };
  }

  const isApart = words[at] === FLAG;

  const config = readName(
    isApart ? words[at + 1] : words[at]?.slice(FLAG.length + 1),
  );

  return {
    config,
    words: [...words.slice(0, at), ...words.slice(at + (isApart ? 2 : 1))],
  };
};
