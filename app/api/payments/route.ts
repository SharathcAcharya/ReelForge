import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";
import { enforceRequestLimits } from "@/lib/security/rateLimit";

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const decodedToken = await auth.verifyIdToken(authHeader.slice(7));
    const allowed = await enforceRequestLimits(request, "payment-history", decodedToken.uid, { ip: 60, user: 30, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: "Payment history rate limit reached" }, { status: 429 });
    await dbConnect();

    const user = await User.findOne({ firebaseUID: decodedToken.uid }).select("_id");
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const payments = await Payment.find({ userId: user._id })
      .select("amount currency plan status razorpayOrderId razorpayPaymentId createdAt")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({ payments });
  } catch (error) {
    console.error(JSON.stringify({ event: "payment_history_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to load payment history", requestId }, { status: 500 });
  }
}
