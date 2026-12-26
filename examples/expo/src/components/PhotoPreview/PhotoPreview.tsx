import type React from "react";
import { StyleSheet, Text, View } from "react-native";

import { FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { COLORS, FILTER_SKIES } from "src/utils/constants/colors";

type PhotoPreviewProps = { filter: FilterId };

export const PhotoPreview: React.FunctionComponent<PhotoPreviewProps> = ({
  filter,
}) => (
  <View style={styles.preview}>
    <View
      role="img"
      accessibilityLabel={`sunrise.jpg with the ${FILTERS[filter].label} filter`}
      style={[styles.photo, { backgroundColor: FILTER_SKIES[filter] }]}
    >
      <View style={styles.sun} />
      <View style={[styles.mountain, styles.left]} />
      <View style={[styles.mountain, styles.right]} />
      <View style={styles.valley} />
    </View>
    <View style={styles.caption}>
      <Text style={styles.captionText}>sunrise.jpg</Text>
      <Text style={styles.captionText}>{FILTERS[filter].label}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  preview: { gap: 6 },
  photo: {
    height: 180,
    overflow: "hidden",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sun: {
    position: "absolute",
    top: 28,
    left: "58%",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.sun,
  },
  mountain: {
    position: "absolute",
    bottom: -90,
    width: 200,
    height: 200,
    backgroundColor: COLORS.mountain,
    transform: [{ rotate: "45deg" }],
  },
  left: { left: -40 },
  right: { right: -50 },
  valley: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    height: 36,
    backgroundColor: COLORS.valley,
  },
  caption: { flexDirection: "row", justifyContent: "space-between" },
  captionText: { fontFamily: "Menlo", fontSize: 12, color: COLORS.muted },
});
