import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
  words: { word: string; start: number; end: number }[];
}

export interface ITranscript extends Document {
  videoId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  language: string;
  segments: ITranscriptSegment[];
  duration: number;
  createdAt: Date;
  updatedAt: Date;
}

const TranscriptSchema = new Schema<ITranscript>(
  {
    videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    language: { type: String, default: 'en' },
    segments: { type: Schema.Types.Mixed, default: [] },
    duration: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Transcript: Model<ITranscript> = mongoose.models.Transcript || mongoose.model<ITranscript>('Transcript', TranscriptSchema);
