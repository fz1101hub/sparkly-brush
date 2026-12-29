import AsyncStorage from "@react-native-async-storage/async-storage";
import { hkdf } from "@noble/hashes/hkdf.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { toByteArray } from "base64-js";
import { aesDecryptAsync, aesEncryptAsync, AESEncryptionKey, AESSealedData, getRandomBytes } from "expo-crypto";

/**
 * The optional password of the family file. A forgotten password must not cost the family its
 * data, so the file does not depend on it alone: it is encrypted with a random key, and the key is
 * in the file twice, closed once with the password and once with a recovery code. The phones that
 * made or opened a file keep the key as well, and open it without asking anything.
 *
 * The key on the phone protects nothing there (the data next to it is not encrypted): the password
 * is for the file once it leaves, in a chat, a mail or a cloud folder.
 */
export const LOCKED_FAMILY_FORMAT = "brushlings-family-locked";
export const BACKUP_LOCK_KEY = "brushlings.backup-lock.v1";
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 100;
export const MAX_HINT_LENGTH = 80;
/** The parent is asked to try the password again after this long. */
export const PASSWORD_CHECK_EVERY_MS = 60 * 86_400_000;
const MAX_KNOWN_KEYS = 20;

/** Written in the file, so it can grow with the phones without losing the older files. */
type Kdf = { name: "scrypt"; salt: string; N: number; r: number; p: number };
const KDF_COST = { N: 2 ** 15, r: 8, p: 1 } as const;

/** What travels in the file next to the encrypted data. */
export type LockEnvelope = { keyId: string; hint: string; kdf: Kdf; byPassword: string; byCode: string };
export type LockedFamilyFile = {
  format: typeof LOCKED_FAMILY_FORMAT;
  version: 1;
  createdAt: number;
  lock: LockEnvelope;
  data: string;
};

/** `code`: null when the lock came from another phone's file opened with the password. */
export type BackupLock = { key: string; code: string | null; envelope: LockEnvelope; checkedAt: number };
export type BackupLockRecord = {
  version: 1;
  current: BackupLock | null;
  /** The keys of the files made or opened here, newest last. */
  known: { id: string; key: string }[];
};
export const NO_BACKUP_LOCK: BackupLockRecord = { version: 1, current: null, known: [] };

export type Progress = (done: number) => void;
export type OpenedFile = { text: string; lock: BackupLock };

const HEX = /^[0-9a-f]+$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const isKey = (value: unknown): value is string => typeof value === "string" && value.length === 64 && HEX.test(value);

function parseEnvelope(raw: unknown): LockEnvelope | null {
  const value = raw as Partial<LockEnvelope> | null | undefined;
  const kdf = value?.kdf as Partial<Kdf> | undefined;
  const sealed = (text: unknown) => typeof text === "string" && text.length <= 200 && BASE64.test(text);
  if (
    !value || typeof value.keyId !== "string" || !/^[0-9a-f]{16}$/.test(value.keyId)
    || !sealed(value.byPassword) || !sealed(value.byCode)
    || kdf?.name !== "scrypt" || typeof kdf.salt !== "string" || !HEX.test(kdf.salt) || kdf.salt.length !== 32
    // A made-up cost would freeze the phone or fill its memory.
    || !Number.isInteger(kdf.N) || kdf.N! < 2 ** 10 || kdf.N! > 2 ** 17 || (kdf.N! & (kdf.N! - 1)) !== 0
    || kdf.r !== 8 || !Number.isInteger(kdf.p) || kdf.p! < 1 || kdf.p! > 4
  ) return null;
  return {
    keyId: value.keyId,
    hint: typeof value.hint === "string" ? value.hint.slice(0, MAX_HINT_LENGTH) : "",
    kdf: { name: "scrypt", salt: kdf.salt, N: kdf.N!, r: 8, p: kdf.p! },
    byPassword: value.byPassword!,
    byCode: value.byCode!,
  };
}

/** null: not a protected family file (it may be an open one). */
export function parseLockedFile(value: unknown): LockedFamilyFile | null {
  const file = value as Partial<LockedFamilyFile> | null;
  if (file?.format !== LOCKED_FAMILY_FORMAT) return null;
  const lock = parseEnvelope(file.lock);
  if (file.version !== 1 || !lock || typeof file.data !== "string" || !BASE64.test(file.data)) throw new Error("File protetto danneggiato");
  return { format: LOCKED_FAMILY_FORMAT, version: 1, createdAt: Number.isFinite(file.createdAt) ? Number(file.createdAt) : 0, lock, data: file.data };
}

/** Keyboards add a space at the end, and an accent can be written in two ways. */
export const cleanPassword = (password: string) => password.normalize("NFKC").trim();

export type PasswordProblem = "short" | "different" | "hint";
export function passwordProblem(password: string, repeated: string, hint: string): PasswordProblem | null {
  const clean = cleanPassword(password);
  if ([...clean].length < MIN_PASSWORD_LENGTH) return "short";
  if (clean !== cleanPassword(repeated)) return "different";
  return hint.toLocaleLowerCase().includes(clean.toLocaleLowerCase()) ? "hint" : null;
}

/** 32 signs without the ones that look alike (I, L, O, U): 100 random bits and 20 of control. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 20;
const CONTROL_LENGTH = 4;

const controlOf = (code: string) => [...sha256(utf8ToBytes(`sparkly-code:${code}`)).slice(0, CONTROL_LENGTH)].map((byte) => ALPHABET[byte & 31]).join("");

export function newRecoveryCode(random: (count: number) => Uint8Array = getRandomBytes): string {
  // 256 is a multiple of 32: every sign is equally likely.
  const code = [...random(CODE_LENGTH)].map((byte) => ALPHABET[byte & 31]).join("");
  return code + controlOf(code);
}

export const showCode = (code: string) => code.match(/.{1,4}/g)!.join("-");

/** The code as typed from paper; null when a sign is wrong or missing. */
export function readCode(typed: string): string | null {
  const clean = typed.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  if (clean.length !== CODE_LENGTH + CONTROL_LENGTH) return null;
  const code = clean.slice(0, CODE_LENGTH);
  return controlOf(code) === clean.slice(CODE_LENGTH) ? clean : null;
}

const keyFromPassword = (password: string, kdf: Kdf, onProgress?: Progress) => scryptAsync(
  utf8ToBytes(cleanPassword(password)),
  hexToBytes(kdf.salt),
  { N: kdf.N, r: kdf.r, p: kdf.p, dkLen: 32, onProgress, asyncTick: 16 },
);

/** The code is long and random: nothing to slow down, unlike a password. */
const keyFromCode = (code: string, keyId: string) => hkdf(sha256, utf8ToBytes(code), utf8ToBytes(keyId), utf8ToBytes("sparkly-recovery"), 32);

async function seal(bytes: Uint8Array, key: Uint8Array, purpose: string): Promise<string> {
  const sealed = await aesEncryptAsync(bytes, await AESEncryptionKey.import(key), { additionalData: utf8ToBytes(purpose) });
  return sealed.combined("base64");
}

async function unseal(sealed: string, key: Uint8Array, purpose: string): Promise<Uint8Array> {
  return aesDecryptAsync(AESSealedData.fromCombined(toByteArray(sealed)), await AESEncryptionKey.import(key), { output: "bytes", additionalData: utf8ToBytes(purpose) });
}

/** The wrong key, which AES-GCM recognises, is an answer and not a failure. */
const tryUnseal = (sealed: string, key: Uint8Array, purpose: string) => unseal(sealed, key, purpose).then((bytes) => bytes, () => null);

/** `code`: the one already written down stays good when only the password changes. */
export async function createBackupLock(password: string, hint: string, now: number, code: string | null, onProgress?: Progress): Promise<BackupLock> {
  const key = getRandomBytes(32);
  const keyId = bytesToHex(getRandomBytes(8));
  const kdf: Kdf = { name: "scrypt", salt: bytesToHex(getRandomBytes(16)), ...KDF_COST };
  const recovery = code ?? newRecoveryCode();
  const envelope: LockEnvelope = {
    keyId,
    hint: hint.trim().slice(0, MAX_HINT_LENGTH),
    kdf,
    byPassword: await seal(key, await keyFromPassword(password, kdf, onProgress), `password:${keyId}`),
    byCode: await seal(key, keyFromCode(recovery, keyId), `code:${keyId}`),
  };
  return { key: bytesToHex(key), code: recovery, envelope, checkedAt: now };
}

export async function lockText(text: string, lock: BackupLock, createdAt: number): Promise<string> {
  const file: LockedFamilyFile = {
    format: LOCKED_FAMILY_FORMAT,
    version: 1,
    createdAt,
    lock: lock.envelope,
    data: await seal(utf8ToBytes(text), hexToBytes(lock.key), `data:${lock.envelope.keyId}`),
  };
  return JSON.stringify(file);
}

async function openWithKey(file: LockedFamilyFile, key: Uint8Array): Promise<string> {
  return new TextDecoder().decode(await unseal(file.data, key, `data:${file.lock.keyId}`));
}

/** With what this phone remembers; null when it never saw this key. */
export async function openWithPhone(file: LockedFamilyFile, record: BackupLockRecord): Promise<string | null> {
  const known = record.known.find((item) => item.id === file.lock.keyId);
  return known ? openWithKey(file, hexToBytes(known.key)) : null;
}

/** null: wrong password. */
export async function openWithPassword(file: LockedFamilyFile, password: string, now: number, onProgress?: Progress): Promise<OpenedFile | null> {
  const { lock } = file;
  const key = await tryUnseal(lock.byPassword, await keyFromPassword(password, lock.kdf, onProgress), `password:${lock.keyId}`);
  return key ? { text: await openWithKey(file, key), lock: { key: bytesToHex(key), code: null, envelope: lock, checkedAt: now } } : null;
}

/** null: a well written code, of another file. */
export async function openWithCode(file: LockedFamilyFile, code: string, now: number): Promise<OpenedFile | null> {
  const { lock } = file;
  const key = await tryUnseal(lock.byCode, keyFromCode(code, lock.keyId), `code:${lock.keyId}`);
  return key ? { text: await openWithKey(file, key), lock: { key: bytesToHex(key), code, envelope: lock, checkedAt: now } } : null;
}

export async function isPasswordOf(lock: BackupLock, password: string, onProgress?: Progress): Promise<boolean> {
  const { envelope } = lock;
  return (await tryUnseal(envelope.byPassword, await keyFromPassword(password, envelope.kdf, onProgress), `password:${envelope.keyId}`)) !== null;
}

export function normalizeBackupLock(raw: unknown): BackupLockRecord {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<BackupLockRecord>;
  const envelope = parseEnvelope(value.current?.envelope);
  const known = (Array.isArray(value.known) ? value.known : [])
    .filter((item) => Boolean(item) && typeof item.id === "string" && /^[0-9a-f]{16}$/.test(item.id) && isKey(item.key))
    .map(({ id, key }) => ({ id, key }));
  return {
    version: 1,
    current: value.current && envelope && isKey(value.current.key)
      ? {
        key: value.current.key,
        code: typeof value.current.code === "string" ? readCode(value.current.code) : null,
        envelope,
        checkedAt: Number.isFinite(value.current.checkedAt) ? value.current.checkedAt : 0,
      }
      : null,
    known: [...new Map(known.map((item) => [item.id, item])).values()].slice(-MAX_KNOWN_KEYS),
  };
}

let writes: Promise<unknown> = Promise.resolve();

/** `damaged`: something is saved but not a password that can be used; the keys still readable stay. */
async function read(): Promise<{ record: BackupLockRecord; damaged: boolean }> {
  const raw = await AsyncStorage.getItem(BACKUP_LOCK_KEY);
  if (!raw) return { record: NO_BACKUP_LOCK, damaged: false };
  let value: Partial<BackupLockRecord> | null = null;
  try {
    value = JSON.parse(raw) as Partial<BackupLockRecord> | null;
  } catch {
    // Handled below, like a record of another shape.
  }
  const record = normalizeBackupLock(value);
  return { record, damaged: !value || typeof value !== "object" || (Boolean(value.current) && !record.current) };
}

const settled = () => writes.catch(() => undefined).then(read);

/** A damaged record is an error: a new file must not leave without the password by mistake. */
export const loadBackupLock = (): Promise<BackupLockRecord> => settled().then(({ record, damaged }) => {
  if (damaged) throw new Error("Password dei file illeggibile");
  return record;
});

/** The keys to open a file with; whatever is saved, a file can still be opened with its password. */
export const loadKnownKeys = (): Promise<BackupLockRecord> => settled().then(({ record }) => record, () => NO_BACKUP_LOCK);

/** `repair`: the parent chose what comes next, so it takes the place of a damaged record. */
function change(next: (record: BackupLockRecord) => BackupLockRecord, repair = false): Promise<BackupLockRecord> {
  const operation = writes.catch(() => undefined).then(async () => {
    const saved = await read();
    // Written as it is now, it would look like a family without a password.
    if (saved.damaged && !repair) return saved.record;
    const record = normalizeBackupLock(next(saved.record));
    await AsyncStorage.setItem(BACKUP_LOCK_KEY, JSON.stringify(record));
    return record;
  });
  writes = operation;
  return operation;
}

const remember = (record: BackupLockRecord, lock: BackupLock): BackupLockRecord => ({
  ...record,
  known: [...record.known.filter((item) => item.id !== lock.envelope.keyId), { id: lock.envelope.keyId, key: lock.key }],
});

/** The files made from now on; the older ones still open here, with the key that stays known. */
export const keepBackupLock = (lock: BackupLock) => change((record) => ({ ...remember(record, lock), current: lock }), true);
export const removeBackupLock = () => change((record) => ({ ...record, current: null }), true);
export const rememberKey = (lock: BackupLock) => change((record) => remember(record, lock));
export const passwordChecked = (now: number) => change((record) => ({ ...record, current: record.current && { ...record.current, checkedAt: now } }));

/** Also when the clock was ahead the last time. */
export const passwordCheckDue = (lock: BackupLock, now: number) => now - lock.checkedAt >= PASSWORD_CHECK_EVERY_MS || now < lock.checkedAt;
