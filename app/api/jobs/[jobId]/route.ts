import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import { Job } from "@/models/Job";
import { User } from "@/models/User";
import dbConnect from "@/lib/mongodb";

export async function GET(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);

    await dbConnect();

    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const job = await Job.findById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    // Ownership check
    if (job.userId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      status: job.status,
      currentStage: job.currentStage,
      progress: job.progress,
      error: job.error,
    });
  } catch (error: any) {
    if (error.code?.startsWith('auth/')) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }
    console.error("Job Route Error:", error);
    try {
      require('fs').writeFileSync(require('path').join(process.cwd(), 'job-error.log'), error.stack || error.message);
    } catch(e) {}
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}

