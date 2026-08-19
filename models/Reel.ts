import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReel extends Document {
  userId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  clipId?: mongoose.Types.ObjectId;
  hook?: string;
  caption?: string;
  hashtags: string[];
  emojis: string[];
  style?: string;
  videoUrl?: string; // final URL
  thumbnailUrl?: string;
  status: 'pending' | 'rendering' | 'completed' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

const ReelSchema: Schema<IReel> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    clipId: { type: Schema.Types.ObjectId, ref: 'Clip' },
    hook: { type: String },
    caption: { type: String },
    hashtags: [{ type: String }],
    emojis: [{ type: String }],
    style: { type: String, default: 'classic' },
    videoUrl: { type: String },
    thumbnailUrl: { type: String },
    status: { type: String, enum: ['pending', 'rendering', 'completed', 'failed'], default: 'pending' }
  },
  {
    timestamps: true,
  }
);

export const Reel: Model<IReel> =
  mongoose.models.Reel || mongoose.model<IReel>('Reel', ReelSchema);
