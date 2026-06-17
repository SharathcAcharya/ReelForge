import axios from "axios";
import fs from "fs";
import path from "path";

export async function generateVoiceover(text: string): Promise<string> {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  const response = await axios.post(
    "https://api.openai.com/v1/audio/speech",
    {
      model: "tts-1",
      voice: "onyx", // Onyx is a good deep, authoritative voice suitable for viral hooks
      input: text,
    },
    {
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      responseType: "arraybuffer", // Important to get the raw MP3 binary data
    }
  );

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `voiceover_${Date.now()}.mp3`;
  const filePath = path.join(uploadDir, fileName);
  
  fs.writeFileSync(filePath, response.data);

  return filePath;
}
