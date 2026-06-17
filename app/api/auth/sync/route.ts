import { NextResponse } from "next/server";
import { auth } from "@/lib/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);
    const { uid, email, name } = decodedToken;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await dbConnect();

    // Check if user exists in DB
    let user = await User.findOne({ firebaseUID: uid });

    if (!user) {
      // Create new user if they don't exist
      user = await User.create({
        firebaseUID: uid,
        email: email,
        name: name || email.split("@")[0],
        plan: "FREE",
        credits: 2,
        reelsGenerated: 0,
      });
    }

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("Auth sync error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
