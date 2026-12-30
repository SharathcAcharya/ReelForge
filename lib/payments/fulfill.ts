import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import { getPurchasablePlan } from "@/lib/billing/plans";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";

interface CapturedPayment {
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  firebaseUID?: string;
}

export function getPaymentFulfillmentDecision(status: string): "already-fulfilled" | "fulfill" | "reject" {
  if (status === "successful") return "already-fulfilled";
  if (status === "created") return "fulfill";
  return "reject";
}

export async function fulfillCapturedPayment(input: CapturedPayment): Promise<boolean> {
  await dbConnect();
  const session = await mongoose.startSession();
  let fulfilled = false;

  try {
    await session.withTransaction(async () => {
      const payment = await Payment.findOne({ razorpayOrderId: input.orderId }).session(session);
      if (!payment) throw new Error("Payment record not found");

      const decision = getPaymentFulfillmentDecision(payment.status);
      if (decision === "already-fulfilled") return;
      if (decision === "reject") throw new Error("Payment is not fulfillable");
      if (payment.amount !== input.amount || payment.currency !== input.currency) {
        throw new Error("Payment amount or currency does not match the order");
      }

      const plan = getPurchasablePlan(payment.plan);
      if (!plan || plan.amountPaise !== input.amount || plan.currency !== input.currency) {
        throw new Error("Payment plan does not match the order");
      }

      if (input.firebaseUID) {
        const owner = await User.findById(payment.userId).select("firebaseUID").session(session);
        if (!owner || owner.firebaseUID !== input.firebaseUID) {
          throw new Error("Payment does not belong to the authenticated user");
        }
      }

      const claimed = await Payment.findOneAndUpdate(
        { _id: payment._id, status: "created" },
        {
          $set: {
            status: "successful",
            razorpayPaymentId: input.paymentId,
          },
        },
        { new: true, session }
      );
      if (!claimed) return;

      const updatedUser = await User.findByIdAndUpdate(
        payment.userId,
        { $inc: { credits: plan.credits }, $set: { plan: "PRO" } },
        { new: true, session }
      );
      if (!updatedUser) throw new Error("Payment owner no longer exists");

      fulfilled = true;
    });

    return fulfilled;
  } finally {
    await session.endSession();
  }
}
