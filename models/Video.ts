import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IVideo extends Document {
  userId: mongoose.Types.ObjectId;
  originalVideoUrl: string;
  duration?: number;
  status: 'processing' | 'done' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

const VideoSchema: Schema<IVideo> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalVideoUrl: { type: String, required: true },
    duration: { type: Number },
    status: { type: String, enum: ['processing', 'done', 'failed'], default: 'processing' },
  },
  {
    timestamps: true,
  }
);

export const Video: Model<IVideo> =
  mongoose.models.Video || mongoose.model<IVideo>('Video', VideoSchema);
