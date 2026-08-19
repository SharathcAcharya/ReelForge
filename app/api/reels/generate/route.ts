import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/firebaseAdmin';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Reel } from '@/models/Reel';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    
    await dbConnect();
    
    // Check credit limits atomically
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Atomic credit check
    let updatedUser;
    if (user.plan === 'FREE') {
      if (user.lifetimeFreeReelsUsed >= 2) {
        return NextResponse.json({ error: 'Free limit reached. Please upgrade to Pro.' }, { status: 403 });
      }
      updatedUser = await User.findOneAndUpdate(
        { _id: user._id, lifetimeFreeReelsUsed: { $lt: 2 } },
        { $inc: { lifetimeFreeReelsUsed: 1 } },
        { new: true }
      );
    } else {
      if (user.credits <= 0) {
        return NextResponse.json({ error: 'Out of credits. Please purchase more.' }, { status: 403 });
      }
      updatedUser = await User.findOneAndUpdate(
        { _id: user._id, credits: { $gt: 0 } },
        { $inc: { credits: -1 } },
        { new: true }
      );
    }

    if (!updatedUser) {
      return NextResponse.json({ error: 'Insufficient credits or race condition detected.' }, { status: 403 });
    }

    const { videoId, clipId } = await req.json();

    const reel = await Reel.create({
      userId: user._id,
      videoId: videoId,
      clipId: clipId,
      status: 'pending'
    });

    return NextResponse.json({ reelId: reel._id, status: 'Generation started' });
  } catch (error: any) {
    console.error('Reel Generation Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
