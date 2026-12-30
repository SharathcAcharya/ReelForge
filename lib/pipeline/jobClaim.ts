import dbConnect from "@/lib/mongodb";
import { Job, type IJob } from "@/models/Job";

export function createJobClaimFilter(jobId: string, now: Date, maxAttempts: number) {
  return {
    _id: jobId,
    $or: [
      { status: "PENDING" as const, availableAt: { $lte: now } },
      { status: "PROCESSING" as const, leaseUntil: { $lt: now }, attempts: { $lt: maxAttempts } },
    ],
  };
}

export async function claimProcessingJob(jobId: string, maxAttempts: number, leaseMs: number): Promise<IJob | null> {
  await dbConnect();
  const now = new Date();
  return Job.findOneAndUpdate(
    createJobClaimFilter(jobId, now, maxAttempts),
    {
      $set: { status: "PROCESSING", currentStage: "UPLOAD", leaseUntil: new Date(now.getTime() + leaseMs) },
      $unset: { error: 1 },
      $inc: { attempts: 1 },
    },
    { new: true }
  );
}
