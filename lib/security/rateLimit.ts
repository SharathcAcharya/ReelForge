import crypto from "node:crypto";
import dbConnect from "@/lib/mongodb";
import { RateLimit } from "@/models/RateLimit";

interface LimitRule {
  scope: string;
  value: string;
  max: number;
  windowMs: number;
}

async function consume(rule: LimitRule): Promise<boolean> {
  const bucket = Math.floor(Date.now() / rule.windowMs);
  const rawKey = `${rule.scope}:${rule.value}:${bucket}`;
  const key = crypto.createHash("sha256").update(rawKey).digest("hex");
  const expiresAt = new Date((bucket + 2) * rule.windowMs);

  await dbConnect();
  try {
    const result = await RateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true }
    ).select("count");
    return (result?.count || 0) <= rule.max;
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    const result = await RateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 } },
      { new: true }
    ).select("count");
    return (result?.count || 0) <= rule.max;
  }
}

export async function enforceRequestLimits(
  request: Request,
  scope: string,
  firebaseUID: string,
  limits: { ip: number; user: number; windowMs: number }
): Promise<boolean> {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwardedFor || request.headers.get("x-real-ip") || "unknown";
  const ipAllowed = await consume({ scope: `${scope}:ip`, value: ip, max: limits.ip, windowMs: limits.windowMs });
  if (!ipAllowed) return false;
  return consume({ scope: `${scope}:user`, value: firebaseUID, max: limits.user, windowMs: limits.windowMs });
}
