import axios from "axios";
import { VIRAL_CLIP_PROMPT_V1 } from "./prompts/viralClipPrompt";
import { HOOK_GENERATOR_V1 } from "./prompts/hookPrompt";
import { CONTENT_COACH_PROMPT_V1 } from "./prompts/contentCoachPrompt";
import { CAPTION_TEMPLATES, HOOK_TEMPLATES, type CaptionTemplateId, type HookTemplateId } from "./templates";

export async function callOpenRouter(model: string, prompt: string, apiKey: string, isJson: boolean = false) {
  if (!apiKey) {
    throw new Error(`API Key for model ${model} is missing`);
  }

  const response = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      model: model,
      messages: [{ role: "user", content: prompt }],
      response_format: isJson ? { type: "json_object" } : undefined,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://reelforge.ai", 
        "X-Title": "ReelForge AI", 
      },
    }
  );

  return response.data.choices[0].message.content;
}

function parseJSONRobust(raw: string) {
  try {
    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error("Failed to parse JSON from LLM: " + raw);
  }
}

// Staged Pipeline Implementation
export async function detectViralMoments(transcriptText: string) {
  const genericKey = process.env.OPENROUTER_API_KEY || "";
  const analysisModel = process.env.OPENROUTER_ANALYSIS_MODEL || "qwen/qwen-2.5-72b-instruct";
  
  const prompt = VIRAL_CLIP_PROMPT_V1.replace("{TRANSCRIPT}", transcriptText);
  
  const rawResponse = await callOpenRouter(analysisModel, prompt, genericKey, true);
  return parseJSONRobust(rawResponse);
}

export async function generateHooksAndCaption(
  clipTranscript: string,
  hookTemplate: HookTemplateId = "BALANCED",
  captionTemplate: CaptionTemplateId = "SUMMARY"
) {
  const genericKey = process.env.OPENROUTER_API_KEY || "";
  const primaryModel = process.env.OPENROUTER_PRIMARY_MODEL || "meta-llama/llama-3.3-70b-instruct";
  
  const prompt = HOOK_GENERATOR_V1
    .replace("{CLIP_TRANSCRIPT}", clipTranscript)
    .replace("{HOOK_STYLE}", HOOK_TEMPLATES[hookTemplate].instruction)
    .replace("{CAPTION_STYLE}", CAPTION_TEMPLATES[captionTemplate].instruction);
  
  const rawResponse = await callOpenRouter(primaryModel, prompt, genericKey, true);
  return parseJSONRobust(rawResponse);
}

export async function generateContentCoachFeedback(clipTranscript: string, category: string, reason: string) {
  const genericKey = process.env.OPENROUTER_API_KEY || "";
  const primaryModel = process.env.OPENROUTER_PRIMARY_MODEL || "meta-llama/llama-3.3-70b-instruct";
  
  const prompt = CONTENT_COACH_PROMPT_V1
    .replace("{CLIP_TRANSCRIPT}", clipTranscript)
    .replace("{CATEGORY}", category)
    .replace("{REASON}", reason);
  
  const rawResponse = await callOpenRouter(primaryModel, prompt, genericKey, true);
  return parseJSONRobust(rawResponse);
}
