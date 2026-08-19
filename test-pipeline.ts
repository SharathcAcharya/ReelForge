import { transcribeAudio } from "./lib/openai";
import { generateVoiceoverScript, generateReelMetadata } from "./lib/ai/openrouter";
import { processVideo } from "./lib/video/ffmpeg";
import path from "path";

async function runFullPipeline() {
  const localPath = path.join(process.cwd(), "public", "uploads", "1782450581943_2.5_ವರ್ಷ..._ಒಂದೂ_ರೂಪಾಯಿ_ಲಾಭ_ಇಲ್ಲ!_FD_ಮಾಡಿದ್ದರೆ_ಚೆನ್ನಾಗಿತ್ತು!_😳_720p.mp4");
  
  console.log("Starting full pipeline test on:", localPath);
  try {
    let transcriptObj: any = { 
      text: "",
      words: []
    };
    
    try {
      if (process.env.OPENAI_API_KEY) {
        console.log("Transcribing original audio...");
        transcriptObj = await transcribeAudio(localPath);
      }
    } catch (err: any) {
      console.warn("Transcription failed or skipped:", err.message);
    }

    let voiceoverPath: string | undefined = undefined;

    if (!transcriptObj.words || transcriptObj.words.length === 0) {
      console.log(`Video is silent. Generating AI Voiceover...`);
      const aiScript = await generateVoiceoverScript();
      
      if (process.env.OPENAI_API_KEY) {
        console.log("Generating Voiceover audio via TTS...");
        const { generateVoiceover } = await import("./lib/tts");
        voiceoverPath = await generateVoiceover(aiScript);
        console.log("Re-transcribing TTS audio...");
        transcriptObj = await transcribeAudio(voiceoverPath);
      } else {
        transcriptObj = {
          text: aiScript,
          words: aiScript.split(" ").map((w, i) => ({ word: w, start: i*0.5, end: i*0.5+0.4 }))
        };
      }
    }

    console.log("Generating Reel Metadata...");
    let reelMeta = await generateReelMetadata(transcriptObj.text);
    console.log("Metadata generated:", reelMeta);

    console.log("Processing Video in FFmpeg...");
    const finalOutputPath = await processVideo(localPath, reelMeta.segments, transcriptObj.words, voiceoverPath);
    console.log("SUCCESS! Output at:", finalOutputPath);

  } catch (err) {
    console.error("PIPELINE ERROR:", err);
  }
}

runFullPipeline();
