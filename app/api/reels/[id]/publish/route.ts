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

    return NextResponse.json(
      { error: "YouTube publishing is not enabled yet", capability: "youtubePublish", enabled: false },
      { status: 501 }
    );
  } catch (error: unknown) {
    console.error(JSON.stringify({ event: "reel_publish_unavailable", error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json(
      { error: "Unable to publish reel" },
      { status: 500 }
    );
  }
}
