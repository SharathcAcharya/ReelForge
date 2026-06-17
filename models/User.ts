import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  firebaseUID: string;
  email: string;
  name?: string;
  plan: 'FREE' | 'PRO';
  credits: number;
  reelsGenerated: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    firebaseUID: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    name: { type: String },
    plan: { type: String, enum: ['FREE', 'PRO'], default: 'FREE' },
    credits: { type: Number, default: 2 },
    reelsGenerated: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Prevent mongoose from recompiling the model upon HMR in development
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
