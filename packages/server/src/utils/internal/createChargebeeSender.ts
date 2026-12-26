import {
  basic,
  pick,
  sender,
  toDate,
  toFields,
  toText,
} from "@priemskiyyy/dock";

export const createChargebeeSender = sender({
  proof: basic(),
  read: ({ json }) => {
    const type = toText(pick(json, "event_type"));

    if (type === null) {
      return [];
    }

    return [
      {
        id: toText(pick(json, "id")),
        type,
        at: toDate(pick(json, "occurred_at")),
        data: pick(json, "content"),
      },
    ];
  },
  write: ({ id, type, at, data }) => ({
    json: {
      id,
      event_type: type,
      occurred_at: Math.floor(at.getTime() / 1_000),
      content: toFields(data),
    },
  }),
});
