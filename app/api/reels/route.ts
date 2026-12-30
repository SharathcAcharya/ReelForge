import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { Reel } from "@/models/Reel";
import { User } from "@/models/User";
import crypto from "node:crypto";

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);

    await dbConnect();
    
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "20", 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 50) : 20;
    const cursor = url.searchParams.get("cursor");
    let cursorDate: Date | undefined;
    let cursorId: string | undefined;
    if (cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { createdAt?: string; id?: string };
        const date = new Date(decoded.createdAt || "");
        if (Number.isNaN(date.getTime()) || !decoded.id || !/^[a-f\d]{24}$/i.test(decoded.id)) {
          return NextResponse.json({ error: "Invalid pagination cursor" }, { status: 400 });
        }
        cursorDate = date;
        cursorId = decoded.id;
      } catch {
        return NextResponse.json({ error: "Invalid pagination cursor" }, { status: 400 });
      }
    }

    const query = cursorDate && cursorId
      ? {
          userId: user._id,
          $or: [
            { createdAt: { $lt: cursorDate } },
            { createdAt: cursorDate, _id: { $lt: cursorId } },
          ],
        }
      : { userId: user._id };
    const [records, total] = await Promise.all([
      Reel.find(query)
        .select("videoId hook caption hashtags emojis style videoUrl thumbnailUrl status isFallback fallbackReason createdAt")
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1),
      Reel.countDocuments({ userId: user._id }),
    ]);
    const hasMore = records.length > limit;
    const reels = hasMore ? records.slice(0, limit) : records;
    const last = reels[reels.length - 1];
    const nextCursor = hasMore && last
      ? Buffer.from(JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last._id.toString() })).toString("base64url")
      : null;

    return NextResponse.json({ success: true, reels, nextCursor, total });

  } catch (error: unknown) {
    console.error(JSON.stringify({ event: "reels_fetch_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to fetch reels", requestId }, { status: 500 });
  }
}
