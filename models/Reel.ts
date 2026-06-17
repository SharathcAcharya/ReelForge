import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReel extends Document {
  userId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  hook?: string;
  caption?: string;
  hashtags: string[];
  emojis: string[];
  reelUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReelSchema: Schema<IReel> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    hook: { type: String },
    caption: { type: String },
    hashtags: [{ type: String }],
    emojis: [{ type: String }],
    reelUrl: { type: String },
  },
  {
    timestamps: true,
  }
);

export const Reel: Model<IReel> =
  mongoose.models.Reel || mongoose.model<IReel>('Reel', ReelSchema);
