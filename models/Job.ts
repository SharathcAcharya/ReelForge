import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJob extends Document {
  userId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  type: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progress: number;
  currentStage: 'UPLOAD' | 'TRANSCRIPTION' | 'ANALYSIS' | 'CLIP_SELECTION' | 'REFRAMING' | 'CAPTIONS' | 'RENDERING' | 'COMPLETED' | 'FAILED';
  error?: string;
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
    error: { type: String }
  },
  { timestamps: true }
);

JobSchema.index({ userId: 1 });
JobSchema.index({ status: 1 });
JobSchema.index({ createdAt: -1 });

export const Job: Model<IJob> = mongoose.models.Job || mongoose.model<IJob>('Job', JobSchema);
