import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { enforceRequestLimits } from "@/lib/security/rateLimit";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);
    const allowed = await enforceRequestLimits(request, "auth-sync", decodedToken.uid, { ip: 60, user: 30, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: "Account sync rate limit reached" }, { status: 429 });
    const { uid, email, name, picture } = decodedToken;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await dbConnect();

    // Upsert user — create if not found, otherwise return existing
    let user = await User.findOne({ firebaseUID: uid });

    if (!user) {
      user = await User.create({
        firebaseUID: uid,
        email: email,
        name: name || email.split("@")[0],
        avatar: picture || "",
        plan: "FREE",
        credits: 0,
        lifetimeFreeReelsUsed: 0,
        monthlyReelsUsed: 0,
        role: "USER",
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        firebaseUID: user.firebaseUID,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        plan: user.plan,
        credits: user.credits,
        lifetimeFreeReelsUsed: user.lifetimeFreeReelsUsed,
        monthlyReelsUsed: user.monthlyReelsUsed,
      },
    });
  } catch (error) {
    console.error(JSON.stringify({ event: "auth_sync_failed", error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to sync account" }, { status: 500 });
  }
}

