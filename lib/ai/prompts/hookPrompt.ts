export const HOOK_GENERATOR_V1 = `
Based on the provided viral clip transcript, generate engaging metadata optimized for TikTok/Instagram Reels algorithms.
Generate:
- 3 to 5 highly engaging, curiosity-inducing hook options (1 short sentence each).
- A short, engaging caption.
- A call to action (CTA) to drive engagement.
- 5 highly relevant viral hashtags.
- 3 relevant emojis.
- Hook style: {HOOK_STYLE}
- Caption style: {CAPTION_STYLE}

Respond ONLY in JSON matching this exact schema:
{
  "hooks": ["hook 1", "hook 2", "hook 3"],
  "caption": "caption text",
  "cta": "Follow for more",
  "hashtags": ["#tag1", "#tag2"],
  "emojis": ["🔥", "🚀"]
}

Clip Transcript:
{CLIP_TRANSCRIPT}
`;
