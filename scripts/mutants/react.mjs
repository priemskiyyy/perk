export const REACT_MUTANTS = [
  {
    file: "packages/react/src/hooks/internal/useNamedHandle.ts",
    find: "throw getMissingProviderError();",
    replace: "return Reflect.get({}, source);",
    describes: "no word about the missing provider",
  },
  {
    file: "packages/react/src/hooks/internal/useNamedHandle.ts",
    find: 'typeof source !== "string"',
    replace: 'typeof source === "string"',
    describes: "a name is taken for a handle",
  },
  {
    file: "packages/react/src/hooks/useLimit.ts",
    find: '"unknown" => "unknown";',
    replace: '"unknown" => 0;',
    describes: "nothing is allowed on the server, instead of unknown",
  },
  {
    file: "packages/react/src/hooks/useLimit.ts",
    find: "useObservableValue(\n    useNamedHandle(source, (perk, name) => perk.limit(name)),\n    getServerAmount,\n  )",
    replace: "useNamedHandle(source, (perk, name) => perk.limit(name)).get()",
    describes: "the amount is read once and never observed",
  },
  {
    file: "packages/devtools/src/utils/PerkDevtools.ts",
    find: 'statusNote.hidden = status.state !== "idle";',
    replace: "statusNote.hidden = true;",
    describes: "the devtools keep quiet about a Perk that nobody started",
  },
];
