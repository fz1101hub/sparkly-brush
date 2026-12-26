import { showCode } from "@/lib/backup-lock";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { escapeHtml, page } from "@/lib/reports";

/** The sheet to keep with the household papers: the recovery code and where to type it. */
export function recoverySheetHtml(code: string, date: string, t: (key: TranslationKey, params?: TranslationParams) => string): string {
  const where = t("lock.sheetText", { backup: t("family.nav.backup"), pick: t("familyBackup.pick"), forgot: t("unlock.forgot") });
  return page(t("lock.sheetTitle"), `
    <h1>Sparkly Brush</h1>
    <h2>${escapeHtml(t("lock.sheetTitle"))}</h2>
    <p dir="ltr" style="font-family: monospace; font-size: 26px; font-weight: bold; letter-spacing: 1px;">${escapeHtml(showCode(code))}</p>
    <p>${escapeHtml(where)}</p>
    <p class="muted">${escapeHtml(t("lock.sheetKeep", { date }))}</p>`, t("print.direction"));
}
