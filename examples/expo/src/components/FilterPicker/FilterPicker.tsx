import { useEntitlement } from "@priemskiyyy/perk-react";
import type React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { FILTER_IDS, FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { COLORS } from "src/utils/constants/colors";

type FilterPickerProps = {
  filter: FilterId;
  onFilterSelect: (filter: FilterId) => void;
};

export const FilterPicker: React.FunctionComponent<FilterPickerProps> = ({
  filter,
  onFilterSelect,
}) => {
  const access = {
    pro: useEntitlement("pro"),
    exports: useEntitlement("exports"),
  };

  return (
    <View role="group" accessibilityLabel="Filters" style={styles.picker}>
      {FILTER_IDS.map((id) => {
        const featureAccess = getFeatureAccess(access, FILTERS[id].requires);
        const selected = id === filter;
        const disabled = featureAccess !== "granted";

        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onFilterSelect(id)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[styles.label, disabled && styles.disabled]}>
              {FILTERS[id].label}
            </Text>
            {disabled ? (
              <Text style={styles.hint}>{ACCESS_LABELS[featureAccess]}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  picker: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.border,
  },
  option: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 999,
  },
  selected: { backgroundColor: COLORS.surface },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  disabled: { color: COLORS.faint },
  hint: { fontSize: 10, color: COLORS.muted },
});
