import dbConnect from "@/lib/mongodb";
import mongoose from "mongoose";
import { Job, type IJob } from "@/models/Job";
import { Video } from "@/models/Video";
import { User } from "@/models/User";
import { Reel } from "@/models/Reel";
import { downloadVideo, getVideoDuration, processVideo } from "@/lib/video/ffmpeg";
import { uploadToCloudinary } from "@/lib/storage/cloudinary";
import { detectViralMoments, generateHooksAndCaption } from "@/lib/ai/openrouter";
import { transcribeAudio } from "@/lib/openai";
import { refundQuota } from "@/lib/billing/quota";
import { BILLING_PLANS } from "@/lib/billing/plans";
import { claimProcessingJob } from "@/lib/pipeline/jobClaim";
import path from "path";
import os from "os";
import fs from "fs";
import crypto from "node:crypto";

function readLimit(name: string, fallback: number): number {
  const parsed = Number.parseInt(process.env[name] || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function finalizeJobFailure(job: IJob, maxAttempts: number, forceFinal = false, staleOnly = false): Promise<boolean> {
  if (!forceFinal && job.attempts < maxAttempts) {
    const delayMs = Math.min(300000, 30000 * (2 ** Math.max(0, job.attempts - 1)));
    await Job.updateOne(
      { _id: job._id, status: "PROCESSING" },
      {
        $set: {
          status: "PENDING",
          currentStage: "UPLOAD",
          progress: 0,
          error: "Temporary processing issue. A retry has been scheduled.",
          availableAt: new Date(Date.now() + delayMs),
        },
        $unset: { leaseUntil: 1 },
      }
    );
    return false;
  }

  const session = await mongoose.startSession();
  let failed = false;
  try {
    await session.withTransaction(async () => {
      const filter = {
        _id: job._id,
        status: "PROCESSING" as const,
        quotaRefunded: false,
      };
      const update = {
          $set: {
            status: "FAILED",
            currentStage: "FAILED",
            progress: 0,
            error: "Processing failed after the configured retry limit.",
            quotaRefunded: true,
          },
          $unset: { leaseUntil: 1 },
        };
      const transitionedResult = staleOnly
        ? await Job.findOneAndUpdate({ ...filter, leaseUntil: { $lt: new Date() } }, update, { new: true, session })
        : await Job.findOneAndUpdate(filter, update, { new: true, session });
      const transitioned = transitionedResult;
      if (!transitioned) return;
      if (transitioned.quotaReservation) {
        await refundQuota(transitioned.userId, transitioned.quotaReservation, session);
      }
      failed = true;
    });
  } finally {
    await session.endSession();
  }
  return failed;
}

export async function reapExhaustedJobs(): Promise<void> {
  await dbConnect();
  const maxAttempts = readLimit("WORKER_MAX_ATTEMPTS", 3);
  const expiredJobs = await Job.find({
    status: "PROCESSING",
    leaseUntil: { $lt: new Date() },
    attempts: { $gte: maxAttempts },
  }).limit(50);

  for (const job of expiredJobs) {
    const failed = await finalizeJobFailure(job, maxAttempts, true, true);
    if (failed) {
      await Video.updateOne(
        { _id: job.videoId },
        { $set: { status: "failed", processingStatus: "failed", transcriptionStatus: "failed" } }
      );
    }
  }
}

export async function processJobById(jobId: string): Promise<void> {
  await dbConnect();
  const maxAttempts = readLimit("WORKER_MAX_ATTEMPTS", 3);
  const leaseMs = readLimit("JOB_LEASE_MS", 900000);
  const job = await claimProcessingJob(jobId, maxAttempts, leaseMs);
  if (!job) return;
  job.progress = 10;
  await job.save();

  const video = await Video.findById(job.videoId);
  if (!video) {
    await finalizeJobFailure(job, maxAttempts, true);
    return;
  }

  video.status = "processing";
  video.transcriptionStatus = "processing";
  video.processingStatus = "processing";
  await video.save();

  let localInputPath = "";
  let finalOutputPath = "";

  const updateStage = async (stage: IJob["currentStage"], progress: number) => {
    job.currentStage = stage;
    job.progress = progress;
    job.leaseUntil = new Date(Date.now() + leaseMs);
    await job.save();
    console.log(`[Job ${job._id}] -> Stage: ${stage} (${progress}%)`);
  };

  const heartbeat = setInterval(() => {
    Job.updateOne(
      { _id: job._id, status: "PROCESSING" },
      { $set: { leaseUntil: new Date(Date.now() + leaseMs) } }
    ).catch((error: unknown) => console.error(JSON.stringify({ event: "job_lease_renewal_failed", jobId: job._id.toString(), error: error instanceof Error ? error.message : "unknown" })));
  }, Math.max(10000, Math.floor(leaseMs / 3)));
  heartbeat.unref();

  try {
    // 1. TRANSCRIPTION
    await updateStage("TRANSCRIPTION", 20);
    localInputPath = path.join(os.tmpdir(), `input_${crypto.randomUUID()}.mp4`);
    console.log(`[Job ${job._id}] Downloading original video to ${localInputPath}...`);
    const maxBytes = readLimit("MAX_VIDEO_SIZE_MB", 200) * 1024 * 1024;
    await downloadVideo(video.originalFileUrl, localInputPath, maxBytes);
    const duration = await getVideoDuration(localInputPath);
    if (duration > readLimit("MAX_VIDEO_DURATION_SECONDS", 3600)) {
      throw new Error("Video exceeds the configured duration limit");
    }

    let words: { word: string; start: number; end: number }[] = [];
    let transcriptText = "";
    const fallbackReasons: string[] = [];

    if (process.env.OPENAI_API_KEY) {
      try {
        const transcription = await transcribeAudio(localInputPath) as {
          text?: string;
          words?: Array<{ word: string; start: number; end: number }>;
        };
        transcriptText = transcription.text?.trim() || "";
        words = transcription.words?.filter((word) => Number.isFinite(word.start) && Number.isFinite(word.end)) || [];
        if (!transcriptText) fallbackReasons.push("No speech transcript was available");
      } catch (error) {
        fallbackReasons.push("Transcription service was unavailable");
        console.warn(JSON.stringify({ event: "transcription_fallback", jobId: job._id.toString(), error: error instanceof Error ? error.message : "unknown" }));
      }
    } else {
      fallbackReasons.push("Transcription is not configured");
    }
    if (transcriptText && words.length === 0) {
      fallbackReasons.push("Word-level timestamps were unavailable; captions may be omitted");
    }

    await updateStage("ANALYSIS", 40);
    await updateStage("CLIP_SELECTION", 55);
    let segments: Array<{ start: number; end: number }> | null = null;
    let clipTranscript = transcriptText;
    let metadata: { hook: string; caption: string; hashtags: string[]; emojis: string[] } | null = null;

    if (transcriptText && process.env.OPENROUTER_API_KEY) {
      try {
        const analysis = await detectViralMoments(transcriptText) as {
          clips?: Array<{ clipStart?: number; clipEnd?: number; viralScore?: number }>;
        };
        const candidate = analysis.clips
          ?.filter((clip) => Number.isFinite(clip.clipStart) && Number.isFinite(clip.clipEnd) && (clip.clipEnd || 0) > (clip.clipStart || 0))
          .sort((left, right) => (right.viralScore || 0) - (left.viralScore || 0))[0];

        if (candidate?.clipStart !== undefined && candidate.clipEnd !== undefined) {
          const start = Math.min(Math.max(0, candidate.clipStart), Math.max(0, duration - 1));
          const end = Math.min(duration, candidate.clipEnd, start + 60);
          if (end > start) {
            segments = [{ start, end }];
            const clipWords = words.filter((word) => word.start >= start && word.end <= end);
            clipTranscript = clipWords.map((word) => word.word).join(" ") || transcriptText;
            words = clipWords.map((word) => ({ ...word, start: word.start - start, end: word.end - start }));
          }
        }
      } catch (error) {
        console.warn(JSON.stringify({ event: "clip_analysis_fallback", jobId: job._id.toString(), error: error instanceof Error ? error.message : "unknown" }));
      }
    }

    if (!segments) fallbackReasons.push("AI clip selection was unavailable; used a duration-based segment");
    if (transcriptText && process.env.OPENROUTER_API_KEY) {
      try {
        const generated = await generateHooksAndCaption(clipTranscript, job.hookTemplate, job.captionTemplate) as {
          hooks?: unknown;
          caption?: unknown;
          hashtags?: unknown;
          emojis?: unknown;
        };
        const hook = Array.isArray(generated.hooks) ? generated.hooks.find((value): value is string => typeof value === "string" && value.trim().length > 0) : undefined;
        if (hook && typeof generated.caption === "string") {
          metadata = {
            hook,
            caption: generated.caption,
            hashtags: Array.isArray(generated.hashtags) ? generated.hashtags.filter((tag): tag is string => typeof tag === "string") : [],
            emojis: Array.isArray(generated.emojis) ? generated.emojis.filter((emoji): emoji is string => typeof emoji === "string") : [],
          };
        }
      } catch (error) {
        console.warn(JSON.stringify({ event: "metadata_fallback", jobId: job._id.toString(), error: error instanceof Error ? error.message : "unknown" }));
      }
    }

    if (!metadata) {
      fallbackReasons.push("AI hook generation was unavailable");
      metadata = {
        hook: "Basic video export",
        caption: "This reel was exported without AI-generated hook or caption text.",
        hashtags: [],
        emojis: [],
      };
    }

    await updateStage("REFRAMING", 70);

    // 4. CAPTIONS & RENDERING
    await updateStage("CAPTIONS", 80);
    await updateStage("RENDERING", 85);
    console.log(`[Job ${job._id}] Running FFmpeg render pipeline...`);
    finalOutputPath = await processVideo(
      localInputPath,
      segments,
      words,
      undefined,
      undefined,
      false,
      job.exportPreset,
      job.watermarkOnExport
    );

    // 5. UPLOAD TO CLOUDINARY
    console.log(`[Job ${job._id}] Uploading rendered video to Cloudinary...`);
    const finalCloudinaryUrl = await uploadToCloudinary(finalOutputPath, "reelforge/final");

    // 6. CREATE REEL RECORD
    const reel = await Reel.findOneAndUpdate(
      { jobId: job._id },
      { $setOnInsert: {
      jobId: job._id,
      userId: job.userId,
      videoId: job.videoId,
      hook: metadata.hook,
      caption: metadata.caption,
      hashtags: metadata.hashtags,
      emojis: metadata.emojis,
      style: "hormozi",
      videoUrl: finalCloudinaryUrl,
      status: "completed",
      isFallback: fallbackReasons.length > 0,
      fallbackReason: fallbackReasons.length > 0 ? fallbackReasons.join("; ") : undefined,
      } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // 8. FINALIZE
    video.status = "done";
    video.transcriptionStatus = "done";
    video.processingStatus = "done";
    await video.save();

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const completedJob = await Job.findOneAndUpdate(
          { _id: job._id, status: "PROCESSING" },
          { $set: { status: "COMPLETED", currentStage: "COMPLETED", progress: 100 }, $unset: { leaseUntil: 1 } },
          { new: true, session }
        );
        if (!completedJob) return;
        if (completedJob.quotaReservation) {
          const released = await User.updateOne(
            { _id: job.userId, activeJobs: { $gt: 0 } },
            { $inc: { activeJobs: -1 } },
            { session }
          );
          if (released.modifiedCount !== 1) throw new Error("Unable to release active job capacity");
        } else {
          const legacyUser = await User.findById(job.userId).select("plan").session(session);
          if (!legacyUser) throw new Error("Legacy job owner no longer exists");
          const legacyCharge = legacyUser.plan === "FREE"
            ? await User.updateOne(
                { _id: job.userId, lifetimeFreeReelsUsed: { $lt: BILLING_PLANS.FREE.credits } },
                { $inc: { lifetimeFreeReelsUsed: 1 } },
                { session }
              )
            : await User.updateOne(
                { _id: job.userId, credits: { $gt: 0 } },
                { $inc: { credits: -1, monthlyReelsUsed: 1 } },
                { session }
              );
          if (legacyCharge.modifiedCount !== 1) throw new Error("Legacy job has no available quota");
        }
      });
    } finally {
      await session.endSession();
    }
    job.status = "COMPLETED";
    job.currentStage = "COMPLETED";
    job.progress = 100;
    job.leaseUntil = undefined;

    console.log(`[Job ${job._id}] Successfully completed! Reel ID: ${reel._id}`);
  } catch (error) {
    console.error(JSON.stringify({ event: "job_processing_failed", jobId: job._id.toString(), attempt: job.attempts, error: error instanceof Error ? error.message : "unknown" }));
    const failed = await finalizeJobFailure(job, maxAttempts);
    video.status = failed ? "failed" : "pending";
    video.transcriptionStatus = failed ? "failed" : "pending";
    video.processingStatus = failed ? "failed" : "pending";
    await video.save();
  } finally {
    clearInterval(heartbeat);
    try {
      if (localInputPath && fs.existsSync(localInputPath)) fs.unlinkSync(localInputPath);
      if (finalOutputPath && fs.existsSync(finalOutputPath)) fs.unlinkSync(finalOutputPath);
    } catch (error) {
      console.warn(JSON.stringify({ event: "job_cleanup_failed", jobId: job._id.toString(), error: error instanceof Error ? error.message : "unknown" }));
    }
  }
}
