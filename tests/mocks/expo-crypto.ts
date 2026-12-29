/** The part of expo-crypto the app uses, on Node's WebCrypto (as the module itself does on the web). */
import { webcrypto } from "node:crypto";

type Bytes = Uint8Array<ArrayBuffer>;
const TAG = 16;
const IV = 12;
const plain = (bytes: Uint8Array): Bytes => new Uint8Array(bytes);

export const getRandomBytes = (count: number): Uint8Array => webcrypto.getRandomValues(new Uint8Array(count));

export class AESEncryptionKey {
  private constructor(readonly key: webcrypto.CryptoKey) {}
  static async import(bytes: Uint8Array): Promise<AESEncryptionKey> {
    return new AESEncryptionKey(await webcrypto.subtle.importKey("raw", plain(bytes), "AES-GCM", true, ["encrypt", "decrypt"]));
  }
}

export class AESSealedData {
  private constructor(readonly bytes: Uint8Array) {}
  static fromCombined(bytes: Uint8Array): AESSealedData {
    if (bytes.byteLength < IV + TAG) throw new Error("ERR_INVALID_SEALED_DATA_CONFIG");
    return new AESSealedData(bytes);
  }
  async combined(encoding: "base64"): Promise<string> {
    return Buffer.from(this.bytes).toString(encoding);
  }
}

type Options = { additionalData?: Uint8Array };
const params = (iv: Uint8Array, { additionalData }: Options) => ({ name: "AES-GCM", iv: plain(iv), tagLength: TAG * 8, ...(additionalData ? { additionalData: plain(additionalData) } : {}) });

export async function aesEncryptAsync(bytes: Uint8Array, key: AESEncryptionKey, options: Options = {}): Promise<AESSealedData> {
  const iv = getRandomBytes(IV);
  const sealed = new Uint8Array(await webcrypto.subtle.encrypt(params(iv, options), key.key, plain(bytes)));
  return AESSealedData.fromCombined(Uint8Array.from([...iv, ...sealed]));
}

export async function aesDecryptAsync(sealed: AESSealedData, key: AESEncryptionKey, options: Options = {}): Promise<Uint8Array> {
  return new Uint8Array(await webcrypto.subtle.decrypt(params(sealed.bytes.subarray(0, IV), options), key.key, plain(sealed.bytes.subarray(IV))));
}
