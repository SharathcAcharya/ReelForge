import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { Reel } from "@/models/Reel";
import { User } from "@/models/User";
import { enforceRequestLimits } from "@/lib/security/rateLimit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const decodedToken = await auth.verifyIdToken(authHeader.slice(7));
    const allowed = await enforceRequestLimits(request, "reel-share", decodedToken.uid, { ip: 40, user: 20, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: "Share-link rate limit reached" }, { status: 429 });
    await dbConnect();

    const user = await User.findOne({ firebaseUID: decodedToken.uid }).select("_id");
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const { id } = await params;
    const reel = await Reel.findOne({ _id: id, userId: user._id, status: "completed", videoUrl: { $exists: true } }).select("_id");
    if (!reel) return NextResponse.json({ error: "Completed reel not found" }, { status: 404 });

    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await Reel.updateOne(
      { _id: reel._id, userId: user._id },
      { $set: { shareTokenHash: crypto.createHash("sha256").update(token).digest("hex"), shareExpiresAt: expiresAt } }
    );
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    return NextResponse.json({ shareUrl: new URL(`/share/${token}`, baseUrl).toString(), expiresAt });
  } catch (error) {
    console.error(JSON.stringify({ event: "reel_share_link_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to create preview link", requestId }, { status: 500 });
  }
}
