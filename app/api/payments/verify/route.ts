import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Payment } from '@/models/Payment';
import { verifyRazorpaySignature } from '@/lib/payments/razorpay';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    await dbConnect();
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    
    if (!payment) {
      return NextResponse.json({ error: 'Payment record not found' }, { status: 404 });
    }

    // Idempotency check
    if (payment.status === 'successful') {
      return NextResponse.json({ success: true, message: 'Already processed' });
    }

    // Update payment
    payment.status = 'successful';
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    await payment.save();

    // Upgrade user plan and allocate credits
    const user = await User.findById(payment.userId);
    if (user) {
      user.plan = payment.plan as any;
      if (payment.plan === 'PRO') {
        user.credits += 20;
      }
      await user.save();
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Payment Verification Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
