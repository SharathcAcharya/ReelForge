import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/firebaseAdmin";
import cloudinary from "@/lib/storage/cloudinary";
import { Video } from "@/models/Video";
import { Job } from "@/models/Job";
import { User } from "@/models/User";
import dbConnect from "@/lib/mongodb";

export const dynamic = 'force-dynamic';


export async function POST(req: Request) {
  try {
    // Auth
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);

    await dbConnect();
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Parse multipart form
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["video/mp4", "video/mov", "video/quicktime", "video/webm", "video/avi"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type. Please upload a video file." }, { status: 400 });
    }

    // Max file size check
    const maxMB = parseInt(process.env.MAX_VIDEO_SIZE_MB || "200");
    if (file.size > maxMB * 1024 * 1024) {
      return NextResponse.json({ error: `File too large. Max ${maxMB}MB allowed.` }, { status: 400 });
    }

    // Convert File to buffer and upload to Cloudinary
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult: any = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "reelforge/originals",
          chunk_size: 6000000, // 6MB chunks for large files
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(buffer);
    });

    const videoUrl = uploadResult.secure_url;
    const duration = uploadResult.duration || 0;

    // Save video record
    const video = await Video.create({
      userId: user._id,
      originalFileUrl: videoUrl,
      duration: duration,
      fileSize: file.size,
      status: "pending",
    });

    // Create processing job
    const job = await Job.create({
      userId: user._id,
      videoId: video._id,
      type: "VIDEO_PROCESSING",
      status: "PENDING",
      currentStage: "UPLOAD",
    });

    // Trigger video processing in background immediately
    const { processJobById } = await import("@/lib/pipeline/processor");
    processJobById(job._id.toString()).catch((err) => {
      console.error(`Background job processing error for ${job._id}:`, err);
    });

    return NextResponse.json({
      success: true,
      videoId: video._id.toString(),
      jobId: job._id.toString(),
      videoUrl,
      duration,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
  }
}
