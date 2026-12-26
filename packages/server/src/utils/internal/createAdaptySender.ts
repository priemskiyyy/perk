import {
  pick,
  sender,
  toDate,
  toFields,
  toText,
  token,
} from "@priemskiyyy/dock";

export const createAdaptySender = sender({
  proof: token({ header: "authorization" }),
  greet: ({ json }) => {
    if (json === null || toText(pick(json, "event_type")) !== null) {
      return null;
    }

    return Response.json(toFields(json));
  },
  read: ({ json }) => {
    const type = toText(pick(json, "event_type"));

    if (type === null) {
      return [];
    }

    return [
      {
        id: toText(pick(json, "event_properties", "profile_event_id")),
        type,
        at: toDate(pick(json, "event_datetime")),
        data: json,
      },
    ];
  },
  write: ({ id, type, at, data }) => ({
    json: {
      ...toFields(data),
      event_type: type,
      event_datetime: at.toISOString(),
      event_properties: { profile_event_id: id },
    },
  }),
});
