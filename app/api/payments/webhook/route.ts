import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fulfillCapturedPayment } from "@/lib/payments/fulfill";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as RazorpayWebhookEvent;
    if (event.event !== "payment.captured") {
      return NextResponse.json({ received: true, ignored: true });
    }

    const payment = event.payload?.payment?.entity;
    if (!payment?.id || !payment.order_id || !payment.amount || !payment.currency || payment.status !== "captured") {
      return NextResponse.json({ error: "Invalid captured-payment event" }, { status: 400 });
    }

    await fulfillCapturedPayment({
      orderId: payment.order_id,
      paymentId: payment.id,
      amount: payment.amount,
      currency: payment.currency,
    });
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(JSON.stringify({ event: "razorpay_webhook_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Unable to process payment event", requestId }, { status: 500 });
  }
}
