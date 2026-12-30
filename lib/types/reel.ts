export interface ReelView {
  _id: string;
  videoUrl?: string;
  createdAt: string;
  hook?: string;
  caption?: string;
  hashtags: string[];
  emojis: string[];
  status: "pending" | "rendering" | "completed" | "failed";
  isFallback: boolean;
  fallbackReason?: string;
}
