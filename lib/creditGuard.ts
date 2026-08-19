import { User } from "@/models/User";

export async function checkCreditLimit(firebaseUID: string) {
  const user = await User.findOne({ firebaseUID });

  if (!user) {
    return { allowed: false, reason: "User not found. Please log in.", status: 401 };
  }

  // Free User Logic — uses lifetimeFreeReelsUsed
  if (user.plan === "FREE") {
    const maxFree = parseInt(process.env.MAX_FREE_REELS || "2");
    if (user.lifetimeFreeReelsUsed >= maxFree) {
      return { allowed: false, reason: "Free limit reached. Upgrade to Pro.", status: 403 };
    }
  }

  // Pro User Logic — uses credits
  if (user.plan === "PRO") {
    if (user.credits <= 0) {
      return { allowed: false, reason: "Out of credits. Please purchase more.", status: 403 };
    }
  }

  return { allowed: true, user };
}

export async function deductCredit(firebaseUID: string) {
  const user = await User.findOne({ firebaseUID });
  if (!user) return;

  if (user.plan === "FREE") {
    await User.findOneAndUpdate(
      { _id: user._id, lifetimeFreeReelsUsed: { $lt: parseInt(process.env.MAX_FREE_REELS || "2") } },
      { $inc: { lifetimeFreeReelsUsed: 1 } }
    );
  } else {
    await User.findOneAndUpdate(
      { _id: user._id, credits: { $gt: 0 } },
      { $inc: { credits: -1 } }
    );
  }
}
