import mongoose, { Schema, type Document, type Model } from "mongoose";

interface IOAuthState extends Document {
  firebaseUID: string;
  nonceHash: string;
  expiresAt: Date;
}

const OAuthStateSchema = new Schema<IOAuthState>({
  firebaseUID: { type: String, required: true },
  nonceHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const OAuthState: Model<IOAuthState> = mongoose.models.OAuthState || mongoose.model<IOAuthState>("OAuthState", OAuthStateSchema);
