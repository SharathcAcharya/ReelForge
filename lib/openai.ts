import axios from "axios";
import FormData from "form-data";
import fs from "fs";

export interface TranscriptionResponse {
  text: string;
  words?: Array<{ word: string; start: number; end: number }>;
}

export async function transcribeAudio(filePath: string): Promise<TranscriptionResponse> {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  const formData = new FormData();
  formData.append("file", fs.createReadStream(filePath));
  formData.append("model", "whisper-1");
  formData.append("response_format", "verbose_json");
  formData.append("timestamp_granularities[]", "word");

  const response = await axios.post<TranscriptionResponse>("https://api.openai.com/v1/audio/transcriptions", formData, {
    headers: {
      ...formData.getHeaders(),
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
  });

  return response.data;
}
