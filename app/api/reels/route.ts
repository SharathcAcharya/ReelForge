import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { Reel } from "@/models/Reel";
import { User } from "@/models/User";

export async function GET(request: Request) {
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

    const reels = await Reel.find({ userId: user._id }).sort({ createdAt: -1 });

    return NextResponse.json({ success: true, reels });

  } catch (error: any) {
    console.error("Fetch reels error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
