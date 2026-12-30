import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReel extends Document {
  userId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  clipId?: mongoose.Types.ObjectId;
  hook?: string;
  caption?: string;
  hashtags: string[];
  emojis: string[];
  style?: string;
  videoUrl?: string; // final URL
  thumbnailUrl?: string;
  status: 'pending' | 'rendering' | 'completed' | 'failed';
  isFallback: boolean;
  fallbackReason?: string;
  shareTokenHash?: string;
  shareExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReelSchema: Schema<IReel> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    clipId: { type: Schema.Types.ObjectId, ref: 'Clip' },
    hook: { type: String },
    caption: { type: String },
    hashtags: [{ type: String }],
    emojis: [{ type: String }],
    style: { type: String, default: 'classic' },
    videoUrl: { type: String },
    thumbnailUrl: { type: String },
    status: { type: String, enum: ['pending', 'rendering', 'completed', 'failed'], default: 'pending' },
    isFallback: { type: Boolean, default: false },
    fallbackReason: { type: String },
    shareTokenHash: { type: String },
    shareExpiresAt: { type: Date }
  },
  {
    timestamps: true,
  }
);

ReelSchema.index({ jobId: 1 }, { unique: true, sparse: true });
ReelSchema.index({ userId: 1, createdAt: -1 });
ReelSchema.index({ shareTokenHash: 1 }, { sparse: true, unique: true });

export const Reel: Model<IReel> =
  mongoose.models.Reel || mongoose.model<IReel>('Reel', ReelSchema);
