export const VIRAL_CLIP_PROMPT_V1 = `
You are an expert TikTok/Reels strategist. Analyze this transcript and suggest the most viral, high-retention clips.
Identify the strongest candidate clips (15-60 seconds long).
Generate a score from 0-100 based on:
- Strong opening
- Curiosity
- Emotional intensity
- Useful information
- Clear takeaway
- Standalone context
- Sentence completeness

Respond ONLY in JSON matching this exact schema:
{
  "clips": [
    {
      "clipStart": 135.2,
      "clipEnd": 188.7,
      "viralScore": 91,
      "reason": "Strong curiosity hook followed by a practical insight.",
      "category": "Educational",
      "hookStrength": 94,
      "emotionScore": 81,
      "standaloneScore": 95
    }
  ]
}

Transcript:
{TRANSCRIPT}
`;
