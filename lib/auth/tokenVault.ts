import crypto from "node:crypto";

function encryptionKey(): Buffer {
  const encoded = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;
  if (!encoded) throw new Error("YOUTUBE_TOKEN_ENCRYPTION_KEY is required to store YouTube credentials");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("YOUTUBE_TOKEN_ENCRYPTION_KEY must decode to 32 bytes");
  return key;
}

export function encryptToken(value: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function decryptToken(value: string): string {
  const [ivValue, tagValue, ciphertextValue, ...extra] = value.split(".");
  if (!ivValue || !tagValue || !ciphertextValue || extra.length > 0) throw new Error("Stored YouTube credential is malformed");
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
