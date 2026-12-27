import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ToothMap } from "@/components/tooth-map";
import { ChoiceChips, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useColors } from "@/hooks/use-colors";
import { SOFT_PLACES, type MouthPlace, type SoftPlace } from "@/lib/dental-notes";
import { fdiNumber, toothFromFdi, type Dentition } from "@/lib/learning/tooth-names";
import { placeLabel } from "@/lib/tooth-label";

type Area = "none" | "tooth" | SoftPlace;

/**
 * «Dove ti fa male?»: the parent hands over the phone and the child touches the tooth on the map.
 * The side is then said in words, since a child may take the map for a mirror.
 */
export function WhereItHurts({ place, onChange }: { place: MouthPlace | null; onChange: (place: MouthPlace | null) => void }) {
  const colors = useColors();
  const { t, locale } = useI18n();
  const { dentition } = useVillage().state;
  const [area, setArea] = useState<Area>("none");
  const [map, setMap] = useState<Dentition>(dentition);
  const tooth = typeof place === "number" ? toothFromFdi(place) : null;
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <View testID="where-it-hurts" style={styles.stack}>
      <Text style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{t("where.title")}</Text>
      <ChoiceChips<Area>
        label={t("where.title")}
        testIDPrefix="where"
        value={area}
        onChange={(next) => {
          setArea(next);
          onChange(next === "none" || next === "tooth" ? null : next);
        }}
        options={[
          { value: "none", label: t("where.none") },
          { value: "tooth", label: t("where.tooth") },
          ...SOFT_PLACES.map((value) => ({ value, label: t(`where.soft.${value}`) })),
        ]}
      />
      {area === "tooth" ? (
        <>
          <ChoiceChips<Dentition>
            label={t("teeth.mapLabel")}
            testIDPrefix="where-map"
            value={map}
            onChange={(next) => {
              setMap(next);
              onChange(null);
            }}
            options={[
              { value: "primary", label: t("teeth.baby") },
              { value: "permanent", label: t("toothNames.permanent") },
            ]}
          />
          <Text style={small}>{t("where.hint")}</Text>
          <ToothMap
            dentition={map}
            colored={false}
            marks={tooth ? { [tooth.tooth.id]: "selected" } : {}}
            onPress={(touched) => onChange(fdiNumber(touched, map))}
          />
          {place === null ? null : (
            <Text testID="where-chosen" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>
              {t("where.chosen", { place: placeLabel(place, locale, t) })}
            </Text>
          )}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: 10 } });
