export const EXPORT_PRESETS = {
  REELS_9_16: { id: "REELS_9_16", label: "Reels / Shorts · 9:16", width: 1080, height: 1920 },
  SQUARE_1_1: { id: "SQUARE_1_1", label: "Square · 1:1", width: 1080, height: 1080 },
  LANDSCAPE_16_9: { id: "LANDSCAPE_16_9", label: "Landscape · 16:9", width: 1920, height: 1080 },
} as const;

export type ExportPresetId = keyof typeof EXPORT_PRESETS;

export function getExportPreset(value: string | null | undefined) {
  return value && value in EXPORT_PRESETS
    ? EXPORT_PRESETS[value as ExportPresetId]
    : undefined;
}
