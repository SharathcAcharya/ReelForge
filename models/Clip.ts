import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClip extends Document {
  videoId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  startTime: number;
  endTime: number;
  viralScore: number;
  reason: string;
  category: string;
  status: 'pending' | 'rendered' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

const ClipSchema = new Schema<IClip>(
  {
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startTime: { type: Number, required: true },
    endTime: { type: Number, required: true },
    viralScore: { type: Number, required: true },
    reason: { type: String },
    category: { type: String },
    status: { type: String, enum: ['pending', 'rendered', 'failed'], default: 'pending' }
  },
  { timestamps: true }
);

export const Clip: Model<IClip> = mongoose.models.Clip || mongoose.model<IClip>('Clip', ClipSchema);
