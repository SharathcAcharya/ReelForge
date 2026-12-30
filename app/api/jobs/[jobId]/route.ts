import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import { Job } from "@/models/Job";
import { User } from "@/models/User";
import dbConnect from "@/lib/mongodb";
import crypto from "node:crypto";

export async function GET(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const requestId = crypto.randomUUID();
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
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" && error.code.startsWith('auth/')) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }
    console.error(JSON.stringify({ event: "job_status_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to read job status", requestId }, { status: 500 });
  }
}

