import mongoose from "mongoose";
import { BILLING_PLANS } from "@/lib/billing/plans";
import { User } from "@/models/User";

export type QuotaReservation = "FREE" | "CREDIT";

function maxActiveJobs(): number {
  const parsed = Number.parseInt(process.env.MAX_ACTIVE_JOBS_PER_USER || "2", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2;
}

export async function reserveQuota(userId: mongoose.Types.ObjectId): Promise<QuotaReservation | null> {
  const capacity = { $or: [{ activeJobs: { $lt: maxActiveJobs() } }, { activeJobs: { $exists: false } }] };
  const free = await User.findOneAndUpdate(
    { _id: userId, plan: "FREE", lifetimeFreeReelsUsed: { $lt: BILLING_PLANS.FREE.credits }, ...capacity },
    { $inc: { lifetimeFreeReelsUsed: 1, activeJobs: 1 } },
    { new: true, projection: { _id: 1 } }
  );
  if (free) return "FREE";

  const paid = await User.findOneAndUpdate(
    { _id: userId, plan: { $in: ["PRO", "CREATOR", "AGENCY"] }, credits: { $gt: 0 }, ...capacity },
    { $inc: { credits: -1, activeJobs: 1 } },
    { new: true, projection: { _id: 1 } }
  );
  return paid ? "CREDIT" : null;
}

export async function refundQuota(
  userId: mongoose.Types.ObjectId,
  reservation: QuotaReservation,
  session: mongoose.ClientSession
): Promise<void> {
  const filter = reservation === "FREE"
    ? { _id: userId, lifetimeFreeReelsUsed: { $gt: 0 }, activeJobs: { $gt: 0 } }
    : { _id: userId, activeJobs: { $gt: 0 } };
  const update = reservation === "FREE"
    ? { $inc: { lifetimeFreeReelsUsed: -1, activeJobs: -1 } }
    : { $inc: { credits: 1, activeJobs: -1 } };
  const result = await User.updateOne(filter, update, { session });
  if (result.modifiedCount !== 1) throw new Error("Unable to refund reserved quota");
}

export async function releaseUnassignedQuota(
  userId: mongoose.Types.ObjectId,
  reservation: QuotaReservation
): Promise<void> {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await refundQuota(userId, reservation, session);
    });
  } finally {
    await session.endSession();
  }
}
