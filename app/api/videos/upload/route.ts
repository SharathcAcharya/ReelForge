import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import cloudinary from "@/lib/storage/cloudinary";
import { Video } from "@/models/Video";
import { Job } from "@/models/Job";
import { User } from "@/models/User";
import dbConnect from "@/lib/mongodb";
import { reserveQuota, releaseUnassignedQuota, type QuotaReservation } from "@/lib/billing/quota";
import { Readable, Transform } from "node:stream";
import crypto from "node:crypto";
import { enforceRequestLimits } from "@/lib/security/rateLimit";
import { validateVideoUpload } from "@/lib/video/uploadValidation";
import { getExportPreset } from "@/lib/video/exportPresets";
import { getCaptionTemplate, getHookTemplate } from "@/lib/ai/templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const requestId = crypto.randomUUID();
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const decodedToken = await auth.verifyIdToken(authHeader.slice(7));
    const allowed = await enforceRequestLimits(req, "video-upload", decodedToken.uid, { ip: 20, user: 6, windowMs: 60 * 60 * 1000 });
    if (!allowed) return NextResponse.json({ error: "Upload rate limit reached. Try again later." }, { status: 429 });

    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const maxMBValue = Number.parseInt(process.env.MAX_VIDEO_SIZE_MB || "200", 10);
    const maxMB = Number.isFinite(maxMBValue) && maxMBValue > 0 ? maxMBValue : 200;
    const maxBytes = maxMB * 1024 * 1024;
    const contentLength = Number(req.headers.get("content-length") || 0);
    if (contentLength > maxBytes + 1024 * 1024) {
      return NextResponse.json({ error: `File too large. Max ${maxMB}MB allowed.` }, { status: 413 });
    }

    const contentType = req.headers.get("content-type") || "";
    const declaredSize = Number(req.headers.get("x-upload-size") || 0);
    const exportPresetId = req.headers.get("x-export-preset") || "REELS_9_16";
    const exportPreset = getExportPreset(exportPresetId);
    if (!exportPreset) return NextResponse.json({ error: "Invalid export preset" }, { status: 400 });
    const hookTemplate = getHookTemplate(req.headers.get("x-hook-template") || "BALANCED");
    const captionTemplate = getCaptionTemplate(req.headers.get("x-caption-template") || "SUMMARY");
    if (!hookTemplate || !captionTemplate) return NextResponse.json({ error: "Invalid text template" }, { status: 400 });
    const watermarkOnExport = req.headers.get("x-watermark") === "true";
    const validationError = validateVideoUpload(contentType, declaredSize, maxBytes);
    if (validationError === "Invalid video type") {
      return NextResponse.json({ error: "Invalid file type. Please upload a video file." }, { status: 400 });
    }
    if (validationError) {
      return NextResponse.json({ error: `File must be between 1 byte and ${maxMB}MB.` }, { status: 413 });
    }

    const reservation = await reserveQuota(user._id);
    if (!reservation) {
      return NextResponse.json({ error: "No reel credits remain. Choose a credit pack to continue." }, { status: 403 });
    }

    let activeReservation: QuotaReservation | null = reservation;
    let cloudinaryPublicId: string | undefined;
    let videoId: string | undefined;
    try {
      if (!req.body) throw new Error("Upload body is empty");
      const uploadResult = await new Promise<{ secure_url: string; public_id: string; duration?: number; bytes?: number }>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { resource_type: "video", folder: "reelforge/originals", chunk_size: 6000000 },
          (error, result) => {
            if (error) reject(error);
            else if (!result?.secure_url || !result.public_id) reject(new Error("Cloudinary returned incomplete upload metadata"));
            else resolve(result as { secure_url: string; public_id: string; duration?: number; bytes?: number });
          }
        );
        let receivedBytes = 0;
        const byteLimit = new Transform({
          transform(chunk: Buffer, _encoding, callback) {
            receivedBytes += chunk.length;
            if (receivedBytes > maxBytes) callback(new Error("Video exceeds the configured upload limit"));
            else callback(null, chunk);
          },
        });
        byteLimit.on("error", reject);
        uploadStream.on("error", reject);
        const source = Readable.fromWeb(req.body as import("node:stream/web").ReadableStream<Uint8Array>);
        source.on("error", reject);
        source.pipe(byteLimit).pipe(uploadStream);
      });

      cloudinaryPublicId = uploadResult.public_id;
      const maxDuration = Number.parseInt(process.env.MAX_VIDEO_DURATION_SECONDS || "3600", 10);
      if (uploadResult.duration && uploadResult.duration > maxDuration) {
        throw new Error("Video exceeds the configured duration limit");
      }

      const video = await Video.create({
        userId: user._id,
        originalFileUrl: uploadResult.secure_url,
        duration: uploadResult.duration || 0,
        fileSize: uploadResult.bytes || declaredSize,
        status: "pending",
      });
      videoId = video._id.toString();

      const job = await Job.create({
        userId: user._id,
        videoId: video._id,
        type: "VIDEO_PROCESSING",
        status: "PENDING",
        currentStage: "UPLOAD",
        availableAt: new Date(),
        attempts: 0,
        quotaReservation: reservation,
        quotaRefunded: false,
        exportPreset: exportPreset.id,
        watermarkOnExport,
        hookTemplate: hookTemplate.id,
        captionTemplate: captionTemplate.id,
      });
      activeReservation = null;

      return NextResponse.json({
        success: true,
        videoId,
        jobId: job._id.toString(),
        duration: uploadResult.duration || 0,
        creditsRemaining: reservation === "CREDIT" ? Math.max(0, user.credits - 1) : user.credits,
      });
    } catch (error) {
      if (videoId) await Video.deleteOne({ _id: videoId, userId: user._id });
      if (cloudinaryPublicId) await cloudinary.uploader.destroy(cloudinaryPublicId, { resource_type: "video" });
      if (activeReservation) await releaseUnassignedQuota(user._id, activeReservation);
      throw error;
    }

  } catch (error) {
    console.error(JSON.stringify({ event: "video_upload_failed", requestId, error: error instanceof Error ? error.message : "unknown" }));
    return NextResponse.json({ error: "Upload could not be completed", requestId }, { status: 500 });
  }
}
