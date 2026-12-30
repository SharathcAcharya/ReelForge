import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/firebaseAdmin';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Payment } from '@/models/Payment';
import { getRazorpay } from '@/lib/payments/razorpay';
import { getPurchasablePlan } from '@/lib/billing/plans';
import { enforceRequestLimits } from '@/lib/security/rateLimit';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const allowed = await enforceRequestLimits(req, 'payment-order', decodedToken.uid, { ip: 30, user: 5, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: 'Checkout rate limit reached. Try again later.' }, { status: 429 });
    
    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await req.json() as { planId?: unknown };
    if (typeof body.planId !== 'string') {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 });
    }
    const plan = getPurchasablePlan(body.planId);
    if (!plan) return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 });

    const options = {
      amount: plan.amountPaise,
      currency: plan.currency,
      receipt: `receipt_${user._id}_${Date.now()}`
    };

    const order = await getRazorpay().orders.create(options);

    await Payment.create({
      userId: user._id,
      razorpayOrderId: order.id,
      amount: Number(order.amount),
      currency: order.currency,
      plan: plan.id,
      status: 'created'
    });

    return NextResponse.json({
      orderId: order.id,
      currency: order.currency,
      amount: order.amount,
      plan,
    });
  } catch (error: unknown) {
    const requestId = crypto.randomUUID();
    console.error(JSON.stringify({ event: 'payment_order_failed', requestId, error: error instanceof Error ? error.message : 'unknown' }));
    return NextResponse.json({ error: 'Unable to create payment order', requestId }, { status: 500 });
  }
}
