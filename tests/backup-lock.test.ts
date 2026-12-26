import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => void store.set(key, value),
  },
}));

import {
  BACKUP_LOCK_KEY, createBackupLock, isPasswordOf, keepBackupLock, loadBackupLock, loadKnownKeys, lockText, newRecoveryCode, normalizeBackupLock,
  openWithCode, openWithPassword, openWithPhone, parseLockedFile, passwordCheckDue, passwordProblem, readCode, rememberKey, removeBackupLock, showCode,
} from "@/lib/backup-lock";

const NOW = new Date(2026, 11, 26, 12).getTime();
const TEXT = JSON.stringify({ name: "Zoë, Łucja e Андрій", database: "QUJD".repeat(2_000) });

async function lockedFile(password = "tre gatti rossi", code: string | null = null) {
  const lock = await createBackupLock(password, "gli animali di zia", NOW, code);
  return { lock, file: parseLockedFile(JSON.parse(await lockText(TEXT, lock, NOW)))! };
}

describe("password del file di famiglia", () => {
  beforeEach(() => store.clear());

  it("il file si apre con la password e non lascia leggere nulla senza", async () => {
    const { file } = await lockedFile();
    expect(JSON.stringify(file)).not.toContain("QUJDQUJD");
    expect(file.lock.hint).toBe("gli animali di zia");
    expect((await openWithPassword(file, "tre gatti rossi", NOW))?.text).toBe(TEXT);
    // A space added by the keyboard does not lock the family out.
    expect((await openWithPassword(file, " tre gatti rossi ", NOW))?.text).toBe(TEXT);
    expect(await openWithPassword(file, "tre gatti neri", NOW)).toBeNull();
  });

  it("con la password dimenticata bastano il codice di recupero o un telefono che ha già aperto il file", async () => {
    const { lock, file } = await lockedFile();
    const typed = readCode(` ${showCode(lock.code!).toLowerCase().replace(/0/g, "o").replace(/1/g, "l")} `);
    expect(typed).toBe(lock.code);
    expect((await openWithCode(file, typed!, NOW))?.text).toBe(TEXT);
    expect(await openWithCode(file, newRecoveryCode(), NOW)).toBeNull();

    expect(await openWithPhone(file, await loadBackupLock())).toBeNull();
    await rememberKey((await openWithPassword(file, "tre gatti rossi", NOW))!.lock);
    expect(await openWithPhone(file, await loadBackupLock())).toBe(TEXT);
  });

  it("cambiare la password lascia buono il codice già stampato e apribili i file di prima", async () => {
    const first = await lockedFile();
    await keepBackupLock(first.lock);
    const second = await lockedFile("quattro cani blu", first.lock.code);
    await keepBackupLock(second.lock);
    expect(second.lock.key).not.toBe(first.lock.key);
    expect((await openWithCode(second.file, first.lock.code!, NOW))?.text).toBe(TEXT);
    expect(await openWithPassword(second.file, "tre gatti rossi", NOW)).toBeNull();
    await removeBackupLock();
    const record = await loadBackupLock();
    expect(record.current).toBeNull();
    expect(await openWithPhone(first.file, record)).toBe(TEXT);
    expect(await openWithPhone(second.file, record)).toBe(TEXT);
  });

  it("dice se il codice è scritto male o è di un altro file", () => {
    const code = newRecoveryCode();
    expect(showCode(code)).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){5}[0-9A-HJKMNP-TV-Z]{4}$/);
    const wrong = (code[0] === "A" ? "B" : "A") + code.slice(1);
    expect(readCode(wrong)).toBeNull();
    expect(readCode(code.slice(1))).toBeNull();
  });

  it("controlla la password scelta", () => {
    expect(passwordProblem("corta", "corta", "")).toBe("short");
    expect(passwordProblem("tre gatti rossi", "tre gatti", "")).toBe("different");
    expect(passwordProblem("tre gatti rossi", "tre gatti rossi", "è Tre Gatti Rossi")).toBe("hint");
    expect(passwordProblem("tre gatti rossi", "tre gatti rossi ", "zia")).toBeNull();
  });

  it("ogni tanto chiede se la password è ancora in mente", async () => {
    const { lock } = await lockedFile();
    expect(passwordCheckDue(lock, NOW + 59 * 86_400_000)).toBe(false);
    expect(passwordCheckDue(lock, NOW + 60 * 86_400_000)).toBe(true);
    expect(await isPasswordOf(lock, "tre gatti rossi")).toBe(true);
    expect(await isPasswordOf(lock, "altro altro")).toBe(false);
  });

  it("un file toccato o inventato non si apre e non blocca il telefono", async () => {
    const { lock, file } = await lockedFile();
    await keepBackupLock(lock);
    const data = file.data.slice(0, 200) + (file.data[200] === "A" ? "B" : "A") + file.data.slice(201);
    await expect(openWithPhone({ ...file, data }, await loadBackupLock())).rejects.toThrow();
    expect(parseLockedFile({ format: "brushlings-family" })).toBeNull();
    const heavy = { ...file, lock: { ...file.lock, kdf: { ...file.lock.kdf, N: 2 ** 24 } } };
    expect(() => parseLockedFile(heavy)).toThrow("danneggiato");
  });

  it("un segreto illeggibile ferma il backup invece di farlo uscire aperto", async () => {
    store.set(BACKUP_LOCK_KEY, "{");
    await expect(loadBackupLock()).rejects.toThrow();
    expect(normalizeBackupLock({ current: { key: "x" }, known: [{ id: "1", key: 2 }] })).toEqual({ version: 1, current: null, known: [] });
  });

  it("da un segreto rovinato si esce con una password nuova, senza perdere le chiavi ancora leggibili", async () => {
    const { lock, file } = await lockedFile();
    await keepBackupLock(lock);
    const saved = JSON.parse(store.get(BACKUP_LOCK_KEY)!);
    store.set(BACKUP_LOCK_KEY, JSON.stringify({ ...saved, current: { ...saved.current, envelope: null } }));
    await expect(loadBackupLock()).rejects.toThrow();
    // The files made before still open here…
    expect(await openWithPhone(file, await loadKnownKeys())).toBe(TEXT);
    // …opening another one does not turn the damaged password into «no password»…
    await rememberKey(lock);
    await expect(loadBackupLock()).rejects.toThrow();
    // …and the parent's new choice does.
    const next = await createBackupLock("quattro cani blu", "", 1, null);
    await keepBackupLock(next);
    const record = await loadBackupLock();
    expect(record.current?.envelope.keyId).toBe(next.envelope.keyId);
    expect(record.known.map((item) => item.id)).toEqual([lock.envelope.keyId, next.envelope.keyId]);
    store.set(BACKUP_LOCK_KEY, "{");
    await removeBackupLock();
    expect((await loadBackupLock()).current).toBeNull();
  }, 20_000);
});
