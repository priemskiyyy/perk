import {
  bare,
  pick,
  sender,
  toDate,
  toFields,
  toText,
} from "@priemskiyyy/dock";
import type { Proof } from "@priemskiyyy/dock";
import { standard } from "@priemskiyyy/dock/standard";

const signed = bare({ header: "creem-signature", as: "hex" });
const { proof: stamped } = standard({ secrets: [] }).spec;

const proof: Proof = {
  complain: signed.complain,
  sign: signed.sign,
  refuse: (delivery, secrets) => {
    if (!delivery.headers.has("webhook-signature")) {
      return signed.refuse(delivery, secrets);
    }

    return stamped.refuse(
      delivery,
      secrets.filter((secret) => stamped.complain(secret) === null),
    );
  },
};

export const createCreemSender = sender({
  proof,
  read: ({ json }) => {
    const type = toText(pick(json, "eventType") ?? pick(json, "type"));

    if (type === null) {
      return [];
    }

    return [
      {
        id: toText(pick(json, "id")),
        type,
        at: toDate(pick(json, "created_at")),
        data: pick(json, "object") ?? pick(json, "data"),
      },
    ];
  },
  write: ({ id, type, at, data }) => ({
    json: {
      id,
      eventType: type,
      created_at: at.getTime(),
      object: toFields(data),
    },
  }),
});
