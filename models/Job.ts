import mongoose, { Schema, Document, Model } from 'mongoose';
import type { QuotaReservation } from '@/lib/billing/quota';
import type { ExportPresetId } from '@/lib/video/exportPresets';
import type { CaptionTemplateId, HookTemplateId } from '@/lib/ai/templates';

export interface IJob extends Document {
  userId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  type: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progress: number;
  currentStage: 'UPLOAD' | 'TRANSCRIPTION' | 'ANALYSIS' | 'CLIP_SELECTION' | 'REFRAMING' | 'CAPTIONS' | 'RENDERING' | 'COMPLETED' | 'FAILED';
  error?: string;
  attempts: number;
  availableAt: Date;
  leaseUntil?: Date;
  quotaReservation?: QuotaReservation;
  quotaRefunded: boolean;
  exportPreset: ExportPresetId;
  watermarkOnExport: boolean;
  hookTemplate: HookTemplateId;
  captionTemplate: CaptionTemplateId;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    type: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'], default: 'PENDING' },
    progress: { type: Number, default: 0 },
    currentStage: { 
      type: String, 
      enum: ['UPLOAD', 'TRANSCRIPTION', 'ANALYSIS', 'CLIP_SELECTION', 'REFRAMING', 'CAPTIONS', 'RENDERING', 'COMPLETED', 'FAILED'],
      default: 'UPLOAD' 
    },
    error: { type: String },
    attempts: { type: Number, default: 0 },
    availableAt: { type: Date, default: Date.now },
    leaseUntil: { type: Date },
    quotaReservation: { type: String, enum: ['FREE', 'CREDIT'] },
    quotaRefunded: { type: Boolean, default: false },
    exportPreset: { type: String, enum: ['REELS_9_16', 'SQUARE_1_1', 'LANDSCAPE_16_9'], default: 'REELS_9_16' },
    watermarkOnExport: { type: Boolean, default: false },
    hookTemplate: { type: String, enum: ['BALANCED', 'CURIOSITY', 'DIRECT'], default: 'BALANCED' },
    captionTemplate: { type: String, enum: ['SUMMARY', 'QUESTION', 'CTA'], default: 'SUMMARY' },
  },
  { timestamps: true }
);

JobSchema.index({ userId: 1 });
JobSchema.index({ status: 1 });
JobSchema.index({ status: 1, availableAt: 1, createdAt: 1 });
JobSchema.index({ createdAt: -1 });

export const Job: Model<IJob> = mongoose.models.Job || mongoose.model<IJob>('Job', JobSchema);
