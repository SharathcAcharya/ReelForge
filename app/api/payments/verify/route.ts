import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { auth } from '@/lib/auth/firebaseAdmin';
import dbConnect from '@/lib/mongodb';
import { getRazorpay, verifyRazorpaySignature } from '@/lib/payments/razorpay';
import { fulfillCapturedPayment } from '@/lib/payments/fulfill';
import { User } from '@/models/User';
import { enforceRequestLimits } from '@/lib/security/rateLimit';

export async function POST(req: Request) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const decodedToken = await auth.verifyIdToken(authHeader.slice(7));
    const allowed = await enforceRequestLimits(req, 'payment-verify', decodedToken.uid, { ip: 40, user: 20, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: 'Verification rate limit reached. Try again later.' }, { status: 429 });
    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid }).select('_id');
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await req.json() as {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    };
    if (typeof body.razorpay_order_id !== 'string' || typeof body.razorpay_payment_id !== 'string' || typeof body.razorpay_signature !== 'string') {
      return NextResponse.json({ error: 'Invalid payment details' }, { status: 400 });
    }
    if (!verifyRazorpaySignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const providerPayment = await getRazorpay().payments.fetch(body.razorpay_payment_id) as {
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
    };
    if (providerPayment.order_id !== body.razorpay_order_id || providerPayment.status !== 'captured' || !providerPayment.amount || !providerPayment.currency) {
      return NextResponse.json({ error: 'Payment is not captured for this order' }, { status: 400 });
    }

    const fulfilled = await fulfillCapturedPayment({
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
      amount: providerPayment.amount,
      currency: providerPayment.currency,
      firebaseUID: decodedToken.uid,
    });
    return NextResponse.json({ success: true, alreadyProcessed: !fulfilled });
  } catch (error) {
    console.error(JSON.stringify({ event: 'payment_verification_failed', requestId, error: error instanceof Error ? error.message : 'unknown' }));
    return NextResponse.json({ error: 'Unable to verify payment', requestId }, { status: 500 });
  }
}
