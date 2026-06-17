import axios from "axios";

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
        "HTTP-Referer": "https://reelforge.ai", 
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
  } catch (error) {
    throw new Error("Failed to parse JSON from LLM: " + raw);
  }
}

export async function generateReelMetadata(transcript: string) {
  // Step 1: Qwen (closest available is qwen-2.5-72b-instruct) to find viral segments
  const qwenKey = process.env.OPENROUTER_API_KEY_Qwen3_Next_80B || "";
  const viralConcept = await callOpenRouter(
    "qwen/qwen-2.5-72b-instruct",
    `You are an expert TikTok/Reels strategist. Analyze this transcript and suggest an incredibly viral, high-retention hook concept. Make it highly engaging and emotionally compelling. Transcript: ${transcript}`,
    qwenKey
  );

  // Step 2: Llama 3.3 70B to write the actual hook text, caption, and extract video clip segments
  const llamaKey = process.env.OPENROUTER_API_KEY_Llama_3_3_70B || "";
  const hookAndCaptionRaw = await callOpenRouter(
    "meta-llama/llama-3.3-70b-instruct",
    `Based on this viral concept: "${viralConcept}", and the transcript: "${transcript}", write a very creative 1-sentence catchy hook and a short, engaging caption optimized for social media algorithms. Also, assume the video is about 15 seconds long. Suggest 2 non-overlapping high-impact clips to extract from the raw video, defined by start and end seconds. Return ONLY JSON in this exact format: {"hook": "the viral hook", "caption": "the caption text", "segments": [{"start": 0, "end": 4}, {"start": 6, "end": 9}]}. Do not include any other text.`,
    llamaKey,
    true
  );

  const hookAndCaption = parseJSONRobust(hookAndCaptionRaw);

  // Step 3: Gemma (closest available is gemma-2-27b-it) for hashtags and emojis
  const gemmaKey = process.env.OPENROUTER_API_KEY_Gemma_4_27B || "";
  const tagsAndEmojisRaw = await callOpenRouter(
    "google/gemma-2-27b-it",
    `Generate exactly 5 highly viral and relevant hashtags, and exactly 3 relevant emojis for this caption: "${hookAndCaption.caption}". Return ONLY JSON in this format: {"hashtags": ["#tag1"], "emojis": ["🔥"]}. Do not include any other text.`,
    gemmaKey,
    true
  );

  const tagsAndEmojis = parseJSONRobust(tagsAndEmojisRaw);

  // Fallback options for when API keys are missing or failing
  const fallbacks = [
    {
      hook: "Wait until the end... 🤯",
      caption: "This changes everything! Drop a 🔥 if you agree. #viral #trending #fyp",
      hashtags: ["#viral", "#trending", "#fyp", "#mindblown", "#tech"],
      emojis: ["🤯", "🔥", "🚀"]
    },
    {
      hook: "You won't believe this actually works 😱",
      caption: "I had to try this myself and the results are insane. Tag a friend who needs to see this! 👇",
      hashtags: ["#lifehack", "#insane", "#mustwatch", "#trending", "#omg"],
      emojis: ["😱", "👇", "✨"]
    },
    {
      hook: "The secret they don't want you to know 🤫",
      caption: "Stop scrolling! This 30-second clip will literally blow your mind. Share this before it gets taken down!",
      hashtags: ["#secret", "#mindblown", "#explorepage", "#viralvideo", "#wow"],
      emojis: ["🤫", "🤯", "👀"]
    },
    {
      hook: "Is this the best trick of 2026? 🏆",
      caption: "Watch closely! I've been doing this wrong my whole life. What do you guys think? 🤔",
      hashtags: ["#tipsandtricks", "#2026", "#gamechanger", "#viral", "#foryou"],
      emojis: ["🏆", "🤔", "💡"]
    }
  ];
  
  const randomFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];

  return {
    hook: hookAndCaption?.hook || randomFallback.hook,
    caption: hookAndCaption?.caption || randomFallback.caption,
    segments: hookAndCaption?.segments || null, // Pass null so videoEditor can dynamically choose 30s based on duration
    hashtags: tagsAndEmojis?.hashtags || randomFallback.hashtags,
    emojis: tagsAndEmojis?.emojis || randomFallback.emojis,
  };
}

export async function generateVoiceoverScript(): Promise<string> {
  const llamaKey = process.env.OPENROUTER_API_KEY_Llama_3_3_70B || "";
  if (!llamaKey) {
    return "Stop scrolling. If you want to change your life this year, you need to hear this. The biggest mistake people make is waiting for the perfect moment. But the truth is, the perfect moment never comes. You just have to start now. Save this video to remind yourself, and follow for more daily motivation.";
  }
  
  const script = await callOpenRouter(
    "meta-llama/llama-3.3-70b-instruct",
    "Write a powerful, highly engaging, fast-paced 15-second motivational hook for a viral TikTok/Instagram Reel. It should sound like Alex Hormozi. Return ONLY the spoken text, nothing else. No quotation marks, no emojis.",
    llamaKey
  );
  
  return script.trim();
}
