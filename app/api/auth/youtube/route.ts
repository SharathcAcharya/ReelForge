import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { OAuthState } from "@/models/OAuthState";
import { oauth2Client, YOUTUBE_SCOPES } from "@/lib/youtube";
import { signYouTubeOAuthState } from "@/lib/auth/youtubeState";
import { enforceRequestLimits } from "@/lib/security/rateLimit";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const decodedToken = await auth.verifyIdToken(authHeader.slice(7));
    const allowed = await enforceRequestLimits(request, "youtube-oauth", decodedToken.uid, { ip: 20, user: 5, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: "Authorization attempt limit reached" }, { status: 429 });
    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid }).select("_id firebaseUID");
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const nonce = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await OAuthState.create({
      firebaseUID: decodedToken.uid,
      nonceHash: crypto.createHash("sha256").update(nonce).digest("hex"),
      expiresAt,
    });
    const state = signYouTubeOAuthState({ firebaseUID: decodedToken.uid, nonce, expiresAt: expiresAt.getTime() });
    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: YOUTUBE_SCOPES,
      include_granted_scopes: true,
      prompt: "consent",
      state,
    });
    const response = NextResponse.json({ authorizationUrl });
    response.cookies.set("youtube_oauth_nonce", nonce, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/youtube/callback",
      maxAge: 300,
    });
    return response;
  } catch (error) {
    console.error(JSON.stringify({ event: "youtube_oauth_start_failed", error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to start YouTube authorization" }, { status: 500 });
  }
}
