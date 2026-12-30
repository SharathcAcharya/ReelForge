import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  firebaseUID: string;
  email: string;
  name?: string;
  avatar?: string;
  plan: 'FREE' | 'PRO' | 'CREATOR' | 'AGENCY';
  credits: number;
  lifetimeFreeReelsUsed: number;
  monthlyReelsUsed: number;
  activeJobs: number;
  billingCycleStart?: Date;
  role: 'USER' | 'ADMIN';
  youtubeTokens?: {
    accessTokenEncrypted?: string;
    refreshTokenEncrypted?: string;
    expiresAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    firebaseUID: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    name: { type: String },
    avatar: { type: String },
    plan: { type: String, enum: ['FREE', 'PRO', 'CREATOR', 'AGENCY'], default: 'FREE' },
    credits: { type: Number, default: 0 },
    lifetimeFreeReelsUsed: { type: Number, default: 0 },
    monthlyReelsUsed: { type: Number, default: 0 },
    activeJobs: { type: Number, default: 0 },
    billingCycleStart: { type: Date },
    role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
    youtubeTokens: {
      type: new Schema({
        accessTokenEncrypted: { type: String },
        refreshTokenEncrypted: { type: String },
        expiresAt: { type: Date },
      }, { _id: false }),
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
