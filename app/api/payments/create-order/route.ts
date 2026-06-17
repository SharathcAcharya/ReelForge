import { NextResponse } from "next/server";
import { razorpay } from "@/lib/razorpay";
import { auth } from "@/lib/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Payment } from "@/models/Payment";

export async function POST(request: Request) {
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

    // Amount for PRO plan in INR (e.g., 999 INR -> 99900 paise)
    const amount = 99900; 

    const orderOptions = {
      amount,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(orderOptions);

    // Save payment record
    await Payment.create({
      userId: user._id,
      razorpayOrderId: order.id,
      amount: amount / 100, // store in INR
      status: "created",
    });

    return NextResponse.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error: any) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
