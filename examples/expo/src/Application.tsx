import { useEntitlement } from "@priemskiyyy/perk-react";
import type React from "react";
import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { INITIAL_ACCOUNT } from "examples/shared/lumen/constants/accounts";
import { FILTERS } from "examples/shared/lumen/constants/filters";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import { AccessCard } from "src/components/AccessCard/AccessCard";
import { AccountSwitcher } from "src/components/AccountSwitcher/AccountSwitcher";
import { FilterPicker } from "src/components/FilterPicker/FilterPicker";
import { Header } from "src/components/Header/Header";
import { PhotoPreview } from "src/components/PhotoPreview/PhotoPreview";
import { SessionFooter } from "src/components/SessionFooter/SessionFooter";
import { UpgradeCard } from "src/components/UpgradeCard/UpgradeCard";
import { COLORS } from "src/utils/constants/colors";

type ApplicationProps = {
  backend: EntitlementBackend;
  runtime: LumenRuntime;
};

export const Application: React.FunctionComponent<ApplicationProps> = ({
  backend,
  runtime,
}) => {
  const [account, setAccount] = useState<AccountId | null>(INITIAL_ACCOUNT);
  const [filter, setFilter] = useState<FilterId>("original");
  const pro = useEntitlement("pro");

  const shown =
    FILTERS[filter].requires === null || pro === "granted"
      ? filter
      : "original";

  const handleAccountSelect = (next: AccountId | null) => {
    setAccount(next);
    runtime.switchAccount(next);
  };

  const handleBuyPress = () => {
    backend.purchase("pro");
    runtime.refresh();
  };

  const handleTrialPress = () => {
    backend.startTrial("pro");
    runtime.refresh();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Header />
      <AccountSwitcher
        account={account}
        onAccountSelect={handleAccountSelect}
      />
      <PhotoPreview filter={shown} />
      <FilterPicker filter={shown} onFilterSelect={setFilter} />
      <AccessCard />
      {pro === "denied" ? (
        <UpgradeCard
          onBuyPress={handleBuyPress}
          onTrialPress={handleTrialPress}
        />
      ) : null}
      <SessionFooter />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { gap: 16, padding: 16, paddingTop: 64, paddingBottom: 40 },
});
