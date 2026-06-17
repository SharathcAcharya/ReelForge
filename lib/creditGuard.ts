import { User } from "@/models/User";
import { NextResponse } from "next/server";

export async function checkCreditLimit(firebaseUID: string) {
  const user = await User.findOne({ firebaseUID });

  if (!user) {
    return { allowed: false, reason: "User not found", status: 404 };
  }

  // Free User Logic
  if (user.plan === "FREE") {
    if (user.reelsGenerated >= 2 || user.credits <= 0) {
      return { allowed: false, reason: "Free limit reached. Upgrade to Pro.", status: 403 };
    }
  }

  // Pro User Logic
  if (user.plan === "PRO") {
    if (user.credits <= 0) {
      return { allowed: false, reason: "Out of credits. Top up required.", status: 403 };
    }
  }

  return { allowed: true, user };
}

export async function deductCredit(user: any) {
  user.credits -= 1;
  user.reelsGenerated += 1;
  await user.save();
}
