import { usePerk } from "@priemskiyyy/perk-react";
import type React from "react";
import { StyleSheet, Text, View } from "react-native";

import { formatClockTime } from "examples/shared/lumen/formatting/formatClockTime";
import { useObservable } from "src/hooks/useObservable";
import { COLORS } from "src/utils/constants/colors";

export const SessionFooter: React.FunctionComponent = () => {
  const perk = usePerk();
  const diagnostics = useObservable(perk.diagnostics);

  return (
    <View role="contentinfo" accessibilityLabel="Session" style={styles.footer}>
      <Text style={[styles.text, styles.label]}>Perk session</Text>
      <Text style={styles.text}>adapter {diagnostics.adapter}</Text>
      <Text style={styles.text}>
        subject {diagnostics.identity?.kind ?? "none"}
      </Text>
      <Text style={styles.text}>
        recheck{" "}
        {diagnostics.recheckAt === null
          ? "none"
          : formatClockTime(diagnostics.recheckAt)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: 4,
  },
  text: { fontFamily: "Menlo", fontSize: 12, color: COLORS.muted },
  label: { fontWeight: "600", color: COLORS.body },
});
