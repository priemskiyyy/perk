import { useEntitlement, useNativeEntitlement } from "@priemskiyyy/perk-react";
import type React from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  ENTITLEMENT_NAMES,
  ENTITLEMENTS,
} from "examples/shared/lumen/constants/entitlements";
import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { formatRecord } from "examples/shared/lumen/formatting/formatRecord";
import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";
import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
import { Badge } from "src/components/Badge/Badge";
import { Card } from "src/components/Card/Card";
import { COLORS } from "src/utils/constants/colors";

const AccessRow: React.FunctionComponent<{ name: EntitlementName }> = ({
  name,
}) => {
  const access = useEntitlement(name);
  const record = useNativeEntitlement(name);

  return (
    <View
      role="listitem"
      accessibilityLabel={ENTITLEMENTS[name].label}
      style={styles.row}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{ENTITLEMENTS[name].label}</Text>
        <Text style={styles.record}>
          {record === null ? "no record from your API" : formatRecord(record)}
        </Text>
      </View>
      <View testID={`access-${name}`}>
        <Badge tone={ACCESS_TONES[access]} label={ACCESS_LABELS[access]} />
      </View>
    </View>
  );
};

export const AccessCard: React.FunctionComponent = () => (
  <Card
    title="Access"
    description="What Perk publishes for this account. While a switch runs, every entitlement is unknown, never denied."
  >
    <View role="list" style={styles.list}>
      {ENTITLEMENT_NAMES.map((name) => (
        <AccessRow key={name} name={name} />
      ))}
    </View>
  </Card>
);

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontWeight: "600", color: COLORS.text },
  record: { fontSize: 12, color: COLORS.muted },
});
