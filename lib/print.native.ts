import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

/** Native: the system print dialog, or a PDF handed to the share sheet (mail, chat, files). */
export const canSharePdf = true;

/** iOS says it with an error when the parent closes the print window: nothing went wrong. */
async function print(options: Print.PrintOptions): Promise<void> {
  try {
    await Print.printAsync(options);
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== "ERR_PRINT_INCOMPLETE") throw error;
  }
}

export const printHtml = (html: string): Promise<void> => print({ html });

/** A4 in points, without margins: for a sheet that fills the page to its edges. */
const A4_SHEET = { width: 595, height: 842, margins: { top: 0, right: 0, bottom: 0, left: 0 } };

export async function printSheet(html: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, ...A4_SHEET });
  // The print window reads the file after this returns; the next start clears the folder.
  await print({ uri });
}

/**
 * Shared files keep the SHARE_FILE_PREFIX: the receiving app may still be reading them after the
 * share sheet closes, so they are removed at the next start (initializeHistoryStorage), as backups are.
 */
export const SHARE_FILE_PREFIX = "sparkly-share-";

async function shareFile(file: File, mimeType: string, UTI: string, dialogTitle: string): Promise<void> {
  let handed = false;
  try {
    await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle });
    handed = true;
  } finally {
    if (!handed && file.exists) file.delete();
  }
}

export const sharePdf = (html: string, fileName: string, dialogTitle: string): Promise<void> => sharePrinted({ html }, fileName, dialogTitle);
export const shareSheet = (html: string, fileName: string, dialogTitle: string): Promise<void> => sharePrinted({ html, ...A4_SHEET }, fileName, dialogTitle);

async function sharePrinted(options: Print.FilePrintOptions, fileName: string, dialogTitle: string): Promise<void> {
  const { uri } = await Print.printToFileAsync(options);
  const target = new File(Paths.cache, `${SHARE_FILE_PREFIX}${fileName}`);
  if (target.exists) target.delete();
  await new File(uri).move(target);
  await shareFile(target, "application/pdf", "com.adobe.pdf", dialogTitle);
}

export async function shareTextFile(text: string, fileName: string, mimeType: string, dialogTitle: string, UTI = "public.comma-separated-values-text"): Promise<void> {
  const file = new File(Paths.cache, `${SHARE_FILE_PREFIX}${fileName}`);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await shareFile(file, mimeType, UTI, dialogTitle);
}
