import type React from "react";

import { PILL_CLASS_NAME } from "examples/shared/ui/styles/pillStyles";
import { segmentStyles } from "examples/shared/ui/styles/segmentStyles";
import { PEOPLE } from "src/people";
import type { PersonId } from "src/types/PersonId";

type PersonSwitchProps = {
  person: PersonId;
  onPersonSelect: (person: PersonId) => void;
};

const PERSON_IDS: PersonId[] = ["ada", "grace"];

export const PersonSwitch: React.FunctionComponent<PersonSwitchProps> = ({
  person,
  onPersonSelect,
}) => (
  <div role="group" aria-label="Who is signed in" className={PILL_CLASS_NAME}>
    {PERSON_IDS.map((id) => (
      <button
        key={id}
        type="button"
        aria-pressed={id === person}
        onClick={() => onPersonSelect(id)}
        className={segmentStyles({ selected: id === person })}
      >
        {PEOPLE[id].name}
      </button>
    ))}
  </div>
);
