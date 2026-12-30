import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function checkDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");

  await mongoose.connect(uri);
  try {
    const reels = await mongoose.connection.collection("reels").find().sort({ createdAt: -1 }).limit(5).toArray();
    const videos = await mongoose.connection.collection("videos").find().sort({ createdAt: -1 }).limit(5).toArray();
    console.log("Recent reels:", reels);
    console.log("Recent videos:", videos);
  } finally {
    await mongoose.disconnect();
  }
}

checkDatabase().catch((error) => {
  console.error("Database check failed:", error instanceof Error ? error.message : "unknown");
  process.exitCode = 1;
});
