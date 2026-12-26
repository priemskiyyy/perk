import type { PersonId } from "src/types/PersonId";

export const PEOPLE: Readonly<
  Record<PersonId, { name: string; team: string }>
> = {
  ada: { name: "Ada Lovelace", team: "darkroom" },
  grace: { name: "Grace Hopper", team: "darkroom" },
};

export const isPersonId = (id: string): id is PersonId =>
  Object.hasOwn(PEOPLE, id);
