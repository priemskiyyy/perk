import {
  bare,
  pick,
  sender,
  toDate,
  toFields,
  toText,
} from "@priemskiyyy/dock";

export const createLemonSqueezySender = sender({
  proof: bare({ header: "x-signature", as: "hex" }),
  read: ({ json }) => {
    const type = toText(pick(json, "meta", "event_name"));

    if (type === null) {
      return [];
    }

    return [
      {
        id: null,
        type,
        at: toDate(pick(json, "data", "attributes", "updated_at")),
        data: pick(json, "data"),
      },
    ];
  },
  write: ({ id, type, at, data }) => ({
    json: {
      meta: { event_name: type, delivery: id },
      data: {
        ...toFields(data),
        attributes: {
          ...toFields(pick(data, "attributes")),
          updated_at: at.toISOString(),
        },
      },
    },
  }),
});
