import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/firebaseAdmin';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Payment } from '@/models/Payment';
import { razorpay } from '@/lib/payments/razorpay';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    
    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { plan } = await req.json();
    let amount = 0;

    if (plan === 'PRO') {
      amount = 1999 * 100; // 1999 INR in paise
    } else {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 });
    }

    const options = {
      amount: amount as number,
      currency: "INR" as string,
      receipt: `receipt_${user._id}_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);

    await Payment.create({
      userId: user._id,
      razorpayOrderId: order.id,
      amount: Number(order.amount),
      currency: order.currency,
      plan: plan,
      status: 'created'
    });

    return NextResponse.json({
      id: order.id,
      currency: order.currency,
      amount: order.amount
    });
  } catch (error: any) {
    console.error('Payment Create Order Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
