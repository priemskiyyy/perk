import type React from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "src/components/Button/Button";
import { Card } from "src/components/Card/Card";

type UpgradeCardProps = { onBuyPress: () => void; onTrialPress: () => void };

export const UpgradeCard: React.FunctionComponent<UpgradeCardProps> = ({
  onBuyPress,
  onTrialPress,
}) => (
  <Card
    title="Unlock Film and Noir"
    description="Your API says this account has no Lumen Pro. Buying it or starting a trial changes that answer, and Perk reads it again."
  >
    <View style={styles.actions}>
      <Button label="Buy Lumen Pro" variant="primary" onPress={onBuyPress} />
      <Button
        label="Start a 20 s trial"
        variant="secondary"
        onPress={onTrialPress}
      />
    </View>
  </Card>
);

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
