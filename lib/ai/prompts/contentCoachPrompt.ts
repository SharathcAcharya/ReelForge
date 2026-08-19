export const CONTENT_COACH_PROMPT_V1 = `
You are an AI Content Coach analyzing a generated short-form video clip.
Analyze the following clip metadata and transcript to provide actionable feedback for the creator.

Respond ONLY in JSON matching this exact schema:
{
  "scores": {
    "viralScore": 87,
    "hook": 91,
    "clarity": 89,
    "emotion": 82,
    "standaloneQuality": 94,
    "retentionPotential": 86
  },
  "recommendations": [
    "Make the first 2 seconds stronger",
    "Remove unnecessary introduction"
  ]
}

Clip Transcript: {CLIP_TRANSCRIPT}
Category: {CATEGORY}
Reason Selected: {REASON}
`;
