import crypto from "node:crypto";

export interface YouTubeOAuthPayload {
  firebaseUID: string;
  nonce: string;
  expiresAt: number;
}

function stateSecret(): string {
  const secret = process.env.OAUTH_STATE_SECRET;
  if (!secret) throw new Error("OAUTH_STATE_SECRET is required for YouTube OAuth");
  return secret;
}

export function signYouTubeOAuthState(payload: YouTubeOAuthPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", stateSecret()).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyYouTubeOAuthState(state: string): YouTubeOAuthPayload | null {
  const [encoded, receivedSignature, ...extra] = state.split(".");
  if (!encoded || !receivedSignature || extra.length > 0) return null;

  const expected = crypto.createHmac("sha256", stateSecret()).update(encoded).digest();
  const received = Buffer.from(receivedSignature, "base64url");
  if (received.length !== expected.length || !crypto.timingSafeEqual(expected, received)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as YouTubeOAuthPayload;
    if (!payload.firebaseUID || !payload.nonce || !Number.isFinite(payload.expiresAt) || payload.expiresAt <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
