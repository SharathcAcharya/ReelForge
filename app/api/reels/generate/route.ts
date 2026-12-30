import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/firebaseAdmin';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Video } from '@/models/Video';
import { Job } from '@/models/Job';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { reserveQuota, releaseUnassignedQuota, type QuotaReservation } from '@/lib/billing/quota';
import { enforceRequestLimits } from '@/lib/security/rateLimit';

export async function POST(req: Request) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const allowed = await enforceRequestLimits(req, 'reel-job', decodedToken.uid, { ip: 30, user: 6, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: 'Generation rate limit reached. Try again later.' }, { status: 429 });
    
    await dbConnect();
    
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await req.json() as { videoId?: unknown };
    if (typeof body.videoId !== 'string' || !mongoose.isValidObjectId(body.videoId)) {
      return NextResponse.json({ error: 'A valid videoId is required' }, { status: 400 });
    }
    const video = await Video.findOne({ _id: body.videoId, userId: user._id });
    if (!video) return NextResponse.json({ error: 'Video not found' }, { status: 404 });

    const reservation = await reserveQuota(user._id);
    if (!reservation) return NextResponse.json({ error: 'No reel credits remain. Choose a credit pack to continue.' }, { status: 403 });

    let activeReservation: QuotaReservation | null = reservation;
    try {
      const job = await Job.create({
        userId: user._id,
        videoId: video._id,
        type: 'VIDEO_PROCESSING',
        status: 'PENDING',
        availableAt: new Date(),
        quotaReservation: reservation,
        quotaRefunded: false,
      });
      activeReservation = null;
      return NextResponse.json({ jobId: job._id.toString(), status: 'Generation queued' }, { status: 202 });
    } catch (error) {
      if (activeReservation) await releaseUnassignedQuota(user._id, activeReservation);
      throw error;
    }
  } catch (error) {
    console.error(JSON.stringify({ event: 'reel_job_enqueue_failed', requestId, error: error instanceof Error ? error.message : 'unknown' }));
    return NextResponse.json({ error: 'Unable to queue reel generation', requestId }, { status: 500 });
  }
}
