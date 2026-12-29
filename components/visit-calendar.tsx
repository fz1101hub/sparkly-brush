import { useState } from "react";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { canOpenCalendar, openInCalendar } from "@/lib/phone-calendar";
import { shareTextFile } from "@/lib/print";
import { visitEvent, visitIcs } from "@/lib/visit-event";

/** The saved visit in the phone's calendar, and in a file for the other parent. */
export function VisitCalendar() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras } = useExtras();
  const family = useOptionalFamily();
  const name = useChildName();
  const [opening, setOpening] = useState(false);
  const { dentistVisit, clinic } = extras;
  if (!dentistVisit) return null;
  const event = () => visitEvent(dentistVisit, clinic, name ? t("visitCalendar.event", { name }) : t("visitCalendar.eventAlone"));
  const send = () => shareTextFile(
    visitIcs(event(), `${dentistVisit.day}-${family?.active.id ?? "child"}@sparkly-brush`, Date.now()),
    `${t("visitCalendar.fileName")}-${dentistVisit.day}.ics`,
    "text/calendar",
    t("visitCalendar.share"),
    "com.apple.ical.ics",
  );
  return (
    <>
      {canOpenCalendar ? (
        <VillageButton
          testID="visit-calendar-open"
          secondary
          icon="calendar-month"
          label={t("visitCalendar.open")}
          disabled={opening}
          onPress={() => {
            setOpening(true);
            runAction(openInCalendar(event()).then((opened) => (opened ? undefined : send())).finally(() => setOpening(false)));
          }}
        />
      ) : null}
      <VillageButton testID="visit-calendar-share" secondary icon="share" label={t(canOpenCalendar ? "visitCalendar.share" : "visitCalendar.download")} onPress={() => runAction(send())} />
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("visitCalendar.text")}</Text>
    </>
  );
}
