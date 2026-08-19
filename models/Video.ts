import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IVideo extends Document {
  userId: mongoose.Types.ObjectId;
  originalFileUrl: string;
  duration?: number;
  fileSize?: number;
  status: 'uploading' | 'pending' | 'processing' | 'done' | 'failed';
  transcriptionStatus: 'pending' | 'processing' | 'done' | 'failed';
  processingStatus: 'pending' | 'processing' | 'done' | 'failed';
  language?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VideoSchema: Schema<IVideo> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalFileUrl: { type: String, required: true },
    duration: { type: Number },
    fileSize: { type: Number },
    status: { type: String, enum: ['uploading', 'pending', 'processing', 'done', 'failed'], default: 'pending' },
    transcriptionStatus: { type: String, enum: ['pending', 'processing', 'done', 'failed'], default: 'pending' },
    processingStatus: { type: String, enum: ['pending', 'processing', 'done', 'failed'], default: 'pending' },
    language: { type: String, default: 'en' }
  },
  {
    timestamps: true,
  }
);

VideoSchema.index({ userId: 1 });
VideoSchema.index({ createdAt: -1 });

export const Video: Model<IVideo> =
  mongoose.models.Video || mongoose.model<IVideo>('Video', VideoSchema);
