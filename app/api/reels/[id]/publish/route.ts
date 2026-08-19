import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Reel } from "@/models/Reel";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

    const reel = await Reel.findOne({ _id: id, userId: user._id });
    if (!reel) {
      return NextResponse.json({ error: "Reel not found" }, { status: 404 });
    }

    if (!reel.videoUrl || reel.status !== "completed") {
      return NextResponse.json({ error: "Reel is not ready yet" }, { status: 400 });
    }

    // YouTube publishing is a future feature — return the video URL for now
    return NextResponse.json({ success: true, videoId: null, videoUrl: reel.videoUrl });
  } catch (error: any) {
    console.error("Failed to publish reel:", error.message);
    return NextResponse.json(
      { error: "Failed to publish reel", details: error.message },
      { status: 500 }
    );
  }
}
