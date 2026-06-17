import { NextResponse } from "next/server";
import { auth } from "@/lib/firebaseAdmin";
import dbConnect from "@/lib/mongodb";
import { checkCreditLimit, deductCredit } from "@/lib/creditGuard";
import { Video } from "@/models/Video";
import { Reel } from "@/models/Reel";
import { transcribeAudio } from "@/lib/openai";
import { generateReelMetadata } from "@/lib/openrouter";
import { processVideo } from "@/lib/videoEditor";
import fs from "fs";
import path from "path";
import os from "os";

// Helper to save FormData file locally to public/uploads for local development
async function saveFileLocally(file: File): Promise<{ localPath: string, publicUrl: string }> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, buffer);

  return { localPath: filePath, publicUrl: `/uploads/${fileName}` };
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await auth.verifyIdToken(token);

    await dbConnect();

    // 1. Enforce Credit Restrictions
    const limitCheck = await checkCreditLimit(decodedToken.uid);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: "Forbidden", reason: limitCheck.reason },
        { status: limitCheck.status }
      );
    }

    const user = limitCheck.user;

    // 2. Parse File from FormData
    const formData = await request.formData();
    const file = formData.get("file") as File;
    if (!file) {
      return NextResponse.json({ error: "No video file provided" }, { status: 400 });
    }

    // 3. Save locally
    const { localPath, publicUrl } = await saveFileLocally(file);

    // Save initial video record
    const videoDoc = await Video.create({
      userId: user._id,
      originalVideoUrl: publicUrl,
      status: "processing",
    });
    
    // Save initial placeholder Reel record so frontend can track it
    const reelDoc = await Reel.create({
      userId: user._id,
      videoId: videoDoc._id,
      hook: "Processing...",
      caption: "Your reel is currently being forged by our AI. Please check back in a few minutes.",
      hashtags: [],
      emojis: [],
      reelUrl: publicUrl, // temporary, will be overwritten
    });

    // Deduct Credit safely on Backend
    await deductCredit(user);

    // --- BACKGROUND PROCESSING ---
    // We do NOT await this promise. We let it run in the background.
    // This prevents Vercel 10s/60s timeouts!
    Promise.resolve().then(async () => {
      try {
        console.log(`Starting background processing for Video ID: ${videoDoc._id}`);
        
        let transcriptObj: any = { 
          text: "",
          words: []
        };
        
        try {
          if (process.env.OPENAI_API_KEY) {
            transcriptObj = await transcribeAudio(localPath);
          }
        } catch (err: any) {
          console.warn("Transcription failed or skipped:", err.message);
        }

        let voiceoverPath: string | undefined = undefined;

        // If video is completely silent or transcription failed, generate an AI voiceover!
        if (!transcriptObj.words || transcriptObj.words.length === 0) {
          console.log(`Video is silent. Generating AI Voiceover...`);
          const aiScript = await generateVoiceoverScript();
          
          if (process.env.OPENAI_API_KEY) {
            const { generateVoiceover } = await import("@/lib/tts");
            voiceoverPath = await generateVoiceover(aiScript);
            // Re-transcribe the new AI audio to get perfect word-level timestamps for the captions
            transcriptObj = await transcribeAudio(voiceoverPath);
          } else {
            // Mock fallback if no API key
            transcriptObj = {
              text: aiScript,
              words: aiScript.split(" ").map((w, i) => ({ word: w, start: i*0.5, end: i*0.5+0.4 }))
            };
          }
        }

        let reelMeta = await generateReelMetadata(transcriptObj.text);

        const finalOutputPath = await processVideo(localPath, reelMeta.segments, transcriptObj.words, voiceoverPath);
        
        // Final public URL
        const finalUrl = `/uploads/${path.basename(finalOutputPath)}`;

        // Update DB
        videoDoc.status = "done";
        await videoDoc.save();

        reelDoc.hook = reelMeta.hook;
        reelDoc.caption = reelMeta.caption;
        reelDoc.hashtags = reelMeta.hashtags;
        reelDoc.emojis = reelMeta.emojis;
        reelDoc.reelUrl = finalUrl;
        await reelDoc.save();

        // Cleanup original local file (keep final)
        if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        
        console.log(`Background processing complete for Video ID: ${videoDoc._id}`);
      } catch (bgError) {
        console.error(`Background processing failed for Video ID: ${videoDoc._id}`, bgError);
        videoDoc.status = "failed";
        await videoDoc.save();
      }
    });
    // --- END BACKGROUND PROCESSING ---

    // Return immediately to frontend
    return NextResponse.json({
      success: true,
      reel: reelDoc,
      creditsRemaining: user.credits - 1,
      message: "Video is now processing in the background."
    });

  } catch (error: any) {
    console.error("Reel generation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
