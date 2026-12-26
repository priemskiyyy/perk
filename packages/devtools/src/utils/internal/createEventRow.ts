import type { DevtoolsEvent } from "src/types/internal/DevtoolsEvent";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { createElement } from "src/utils/common/createElement";
import { formatStatus } from "src/utils/internal/formatStatus";
import { formatTime } from "src/utils/internal/formatTime";
import { getAmountAccess } from "src/utils/internal/getAmountAccess";

const getEventText = (event: DevtoolsEvent) => {
  if (event.kind === "STATUS") {
    return `status ${formatStatus(event.status)}`;
  }

  if (event.kind === "SUBJECT") {
    return `subject ${event.identity?.kind ?? "none"}`;
  }

  if (event.kind === "ACCESS") {
    return `${event.name} ${event.access.from} → ${event.access.to}`;
  }

  if (event.kind === "AMOUNT") {
    return `${event.name} ${event.amount.from} → ${event.amount.to}`;
  }

  return assertUnreachable(event);
};

export const createEventRow = (event: DevtoolsEvent) => {
  const description = getEventText(event);
  const time = createElement("time", "", [formatTime(event.at)]);
  const text = createElement("span", "event-text", [description]);
  const element = createElement("li", "event", [time, text]);

  time.dateTime = new Date(event.at).toISOString();
  text.title = description;
  element.dataset["kind"] = event.kind;

  if (event.kind === "ACCESS") {
    element.dataset["access"] = event.access.to;
  }

  if (event.kind === "AMOUNT") {
    element.dataset["access"] = getAmountAccess(event.amount.to);
  }

  if (event.kind === "STATUS") {
    element.dataset["state"] = event.status.state;
  }

  return element;
};
