export const HOOK_TEMPLATES = {
  BALANCED: { id: "BALANCED", label: "Balanced", instruction: "Use a clear, concise hook that accurately reflects the clip." },
  CURIOSITY: { id: "CURIOSITY", label: "Curiosity", instruction: "Open with a specific curiosity gap, without making unsupported claims." },
  DIRECT: { id: "DIRECT", label: "Direct takeaway", instruction: "Lead with the most useful concrete takeaway from the clip." },
} as const;

export const CAPTION_TEMPLATES = {
  SUMMARY: { id: "SUMMARY", label: "Summary", instruction: "Summarize the clip accurately in one or two short sentences." },
  QUESTION: { id: "QUESTION", label: "Conversation starter", instruction: "Summarize accurately and end with a relevant, non-leading question." },
  CTA: { id: "CTA", label: "Call to action", instruction: "Summarize accurately and add a brief, relevant call to action." },
} as const;

export type HookTemplateId = keyof typeof HOOK_TEMPLATES;
export type CaptionTemplateId = keyof typeof CAPTION_TEMPLATES;

export function getHookTemplate(value: string | null | undefined) {
  return value && value in HOOK_TEMPLATES ? HOOK_TEMPLATES[value as HookTemplateId] : undefined;
}

export function getCaptionTemplate(value: string | null | undefined) {
  return value && value in CAPTION_TEMPLATES ? CAPTION_TEMPLATES[value as CaptionTemplateId] : undefined;
}
